import 'dotenv/config';
import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import Database from 'better-sqlite3';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import type { Answers, PlanData } from '../src/types';
import { buildPlan } from '../src/rules/plan';
import { sampleAlex } from '../fixtures/personas';
import { AI_ENABLED, personalisePlan, applyTexts, coachReply, fallbackWelcome, offlineReply, type ChatMsg } from './ai';
import * as junction from './junction';
import { renderPlanHtml } from './template';
import { renderFitted } from './pdf';

const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '0.0.0.0';
const DATA = join(process.cwd(), 'data');
mkdirSync(join(DATA, 'pdf'), { recursive: true });

// ---------- storage ----------
const db = new Database(join(DATA, 'nuvo.db'));
db.pragma('journal_mode = WAL');
db.exec(`CREATE TABLE IF NOT EXISTS sessions (
  pass TEXT PRIMARY KEY, answers TEXT NOT NULL DEFAULT '{}', plan TEXT, chat TEXT NOT NULL DEFAULT '[]',
  junction_user TEXT, created_at INTEGER, updated_at INTEGER, finished_at INTEGER
);
CREATE TABLE IF NOT EXISTS stats (id INTEGER PRIMARY KEY AUTOINCREMENT, goals TEXT, tracker TEXT, price TEXT, flags INTEGER, minutes REAL, at INTEGER);
CREATE TABLE IF NOT EXISTS contacts (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT, waitlist INTEGER, beta INTEGER, phone TEXT, tracker TEXT, research INTEGER, at INTEGER);`);

interface Row { pass: string; answers: string; plan: string | null; chat: string; junction_user: string | null; created_at: number; updated_at: number; finished_at: number | null }
const getRow = (pass: string) => db.prepare('SELECT * FROM sessions WHERE pass = ?').get(pass) as Row | undefined;
const save = (pass: string, fields: Partial<Record<'answers' | 'plan' | 'chat' | 'junction_user' | 'finished_at', unknown>>) => {
  const keys = Object.keys(fields);
  db.prepare(`UPDATE sessions SET ${keys.map((k) => `${k} = @${k}`).join(', ')}, updated_at = @now WHERE pass = @pass`).run({
    ...Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, typeof v === 'object' && v !== null ? JSON.stringify(v) : v])),
    now: Date.now(),
    pass,
  });
};

const app = Fastify({ logger: { level: 'warn' }, bodyLimit: 1_000_000 });

// ---------- health ----------
app.get('/api/health', async () => ({ ok: true, ai: AI_ENABLED, junction: junction.JUNCTION_ENABLED, model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5' }));

// ---------- sessions ----------
app.post<{ Body: { pass?: string } }>('/api/session', async (req, reply) => {
  let pass = (req.body?.pass ?? '').toString().replace(/\D/g, '').slice(0, 4);
  if (!pass) {
    do pass = String(100 + Math.floor(Math.random() * 900));
    while (getRow(pass));
  }
  const row = getRow(pass);
  if (row?.finished_at) return reply.code(409).send({ error: 'This pass is already finished. Please take a new card.' });
  if (!row) db.prepare('INSERT INTO sessions (pass, created_at, updated_at) VALUES (?, ?, ?)').run(pass, Date.now(), Date.now());
  const r = getRow(pass)!;
  return { pass, answers: JSON.parse(r.answers) };
});

app.get<{ Params: { pass: string } }>('/api/session/:pass', async (req, reply) => {
  const r = getRow(req.params.pass);
  if (!r) return reply.code(404).send({ error: 'not found' });
  return { pass: r.pass, answers: JSON.parse(r.answers), plan: r.plan ? JSON.parse(r.plan) : null, chat: JSON.parse(r.chat), finished: !!r.finished_at };
});

app.put<{ Params: { pass: string }; Body: Partial<Answers> }>('/api/session/:pass/answers', async (req, reply) => {
  const r = getRow(req.params.pass);
  if (!r) return reply.code(404).send({ error: 'not found' });
  const merged = { ...JSON.parse(r.answers), ...(req.body ?? {}) };
  save(r.pass, { answers: merged });
  return { ok: true };
});

/** Build the plan with the rules, then let the AI personalise the texts (with a hard timeout and fallback). */
app.post<{ Params: { pass: string } }>('/api/session/:pass/finish', async (req, reply) => {
  const r = getRow(req.params.pass);
  if (!r) return reply.code(404).send({ error: 'not found' });
  const a: Answers = JSON.parse(r.answers);
  const sample = a.C2 === 'decline' || a.C4 === 'under16';
  let plan: PlanData = buildPlan(sample ? sampleAlex : a);
  let chat: ChatMsg[] = fallbackWelcome(plan);
  if (!sample && AI_ENABLED) {
    try {
      const texts = await Promise.race([
        personalisePlan(plan, a),
        new Promise<never>((_, rej) => setTimeout(() => rej(new Error('AI timeout')), Number(process.env.AI_TIMEOUT_MS || 20000))),
      ]);
      plan = applyTexts(plan, texts);
      chat = [
        { from: 'fitness', text: texts.welcome?.fitness ?? chat[0].text },
        { from: 'wellbeing', text: texts.welcome?.wellbeing ?? chat[1].text },
        { from: 'nutrition', text: texts.welcome?.nutrition ?? chat[2].text },
      ];
    } catch (e) {
      req.log.warn(`AI personalisation failed, using rule texts: ${(e as Error).message}`);
    }
  }
  save(r.pass, { plan, chat, finished_at: Date.now() });
  // anonymous stats + contacts (only what the visitor ticked)
  db.prepare('INSERT INTO stats (goals, tracker, price, flags, minutes, at) VALUES (?, ?, ?, ?, ?, ?)').run(
    JSON.stringify(a.C7 ?? []), a.C9 ?? null, a.S6 ?? null,
    Object.values(plan.flags).filter((x) => x === true || (Array.isArray(x) && x.length)).length,
    (Date.now() - r.created_at) / 60000, Date.now(),
  );
  if (a.S1 && (a.S3 || a.S4 || a.S5)) {
    db.prepare('INSERT INTO contacts (email, waitlist, beta, phone, tracker, research, at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
      a.S1, a.S3 ? 1 : 0, a.S4 ? 1 : 0, a.S4 ? a.S4phone ?? null : null, a.S4 ? a.C9 ?? null : null, a.S5 ? 1 : 0, Date.now(),
    );
  }
  return { plan, chat, sample };
});

// ---------- plan output ----------
async function pdfFor(pass: string, preview = false) {
  const r = getRow(pass);
  if (!r?.plan) throw new Error('no plan');
  const plan: PlanData = JSON.parse(r.plan);
  const a: Answers = JSON.parse(r.answers);
  const sample = a.C2 === 'decline' || a.C4 === 'under16';
  const fitted = await renderFitted((cut, trackerFront) => renderPlanHtml(plan, { cut, trackerFront, sample, waitlistUrl: process.env.WAITLIST_URL }));
  if (!preview) return fitted;
  // same cut level as the print, but styled for the screen
  return { ...fitted, html: await renderPlanHtml(plan, { cut: fitted.cut, trackerFront: fitted.trackerFront, sample, waitlistUrl: process.env.WAITLIST_URL, preview: true }) };
}

app.get<{ Params: { pass: string } }>('/api/session/:pass/plan.html', async (req, reply) => {
  const { html } = await pdfFor(req.params.pass, true);
  reply.type('text/html').send(html);
});

app.get<{ Params: { pass: string } }>('/api/session/:pass/plan.pdf', async (req, reply) => {
  const { pdf } = await pdfFor(req.params.pass);
  reply.type('application/pdf').header('Content-Disposition', `inline; filename="nuvo-plan-${req.params.pass}.pdf"`).send(pdf);
});

/** Silent print through CUPS (macOS/Linux). Printer name from PRINTER env, else the default printer. */
app.post<{ Params: { pass: string } }>('/api/session/:pass/print', async (req, reply) => {
  const { pdf } = await pdfFor(req.params.pass);
  const file = join(DATA, 'pdf', `plan-${req.params.pass}.pdf`);
  writeFileSync(file, pdf);
  const args = [...(process.env.PRINTER ? ['-d', process.env.PRINTER] : []), '-o', 'sides=two-sided-long-edge', '-o', 'media=A4', file];
  return new Promise((resolve) =>
    execFile('lp', args, (err, stdout) => resolve(err ? reply.code(500).send({ ok: false, error: err.message }) : { ok: true, job: stdout.trim() })),
  );
});

app.get('/api/sample.pdf', async (_req, reply) => {
  const plan = buildPlan(sampleAlex);
  const { pdf } = await renderFitted((cut, trackerFront) => renderPlanHtml(plan, { cut, trackerFront, sample: true, waitlistUrl: process.env.WAITLIST_URL }));
  reply.type('application/pdf').send(pdf);
});

// small QR codes for the kiosk (only a fixed allow-list of targets)
const QR_TARGETS: Record<string, string> = { 'vital-connect': 'https://apps.apple.com/app/vital-connect/id6444167196' };
app.get<{ Params: { id: string } }>('/api/qr/:id', async (req, reply) => {
  const url = QR_TARGETS[req.params.id];
  if (!url) return reply.code(404).send();
  const QRCode = (await import('qrcode')).default;
  reply.type('image/svg+xml').send(await QRCode.toString(url, { type: 'svg', margin: 1, color: { dark: '#3B2A20', light: '#FFFFFF' } }));
});

// ---------- coach chat ----------
app.post<{ Params: { pass: string }; Body: { message: string } }>('/api/session/:pass/chat', async (req, reply) => {
  const r = getRow(req.params.pass);
  if (!r?.plan) return reply.code(404).send({ error: 'no plan yet' });
  const message = String(req.body?.message ?? '').trim().slice(0, 600);
  if (!message) return reply.code(400).send({ error: 'empty' });
  const history: ChatMsg[] = JSON.parse(r.chat);
  const plan: PlanData = JSON.parse(r.plan);
  const replies = AI_ENABLED
    ? await coachReply(plan, JSON.parse(r.answers), history, message)
    : [offlineReply(plan, message)];
  const next = [...history, { from: 'user' as const, text: message }, ...replies];
  save(r.pass, { chat: next });
  return { replies };
});

// ---------- wearables via Junction ----------
async function junctionUser(pass: string): Promise<string> {
  const r = getRow(pass)!;
  if (r.junction_user) return r.junction_user;
  const id = await junction.createUser(pass);
  save(pass, { junction_user: id });
  return id;
}

app.post<{ Params: { pass: string }; Body: { provider?: string; returnUrl?: string } }>('/api/session/:pass/junction/link', async (req, reply) => {
  if (!junction.JUNCTION_ENABLED) return reply.code(503).send({ error: 'Junction not configured' });
  try {
    const uid = await junctionUser(req.params.pass);
    const origin = req.body?.returnUrl || `${req.protocol}://${req.headers.host}`;
    const { url } = await junction.linkUrl(uid, `${origin.replace(/\/$/, '')}/api/junction/done?pass=${req.params.pass}`, req.body?.provider);
    return { url };
  } catch (e) {
    return reply.code(502).send({ error: (e as Error).message });
  }
});

app.post<{ Params: { pass: string } }>('/api/session/:pass/junction/code', async (req, reply) => {
  try {
    const uid = await junctionUser(req.params.pass);
    return await junction.appCode(uid);
  } catch (e) {
    return reply.code(502).send({ error: (e as Error).message });
  }
});

app.post<{ Params: { pass: string }; Body: { provider?: string } }>('/api/session/:pass/junction/demo', async (req, reply) => {
  try {
    const uid = await junctionUser(req.params.pass);
    await junction.connectDemo(uid, req.body?.provider || 'whoop_v2');
    return { ok: true };
  } catch (e) {
    return reply.code(502).send({ error: (e as Error).message });
  }
});

app.get<{ Params: { pass: string } }>('/api/session/:pass/junction/status', async (req, reply) => {
  const r = getRow(req.params.pass);
  if (!r?.junction_user) return { connected: [], numbers: null };
  try {
    const [connected, numbers] = await Promise.all([junction.connections(r.junction_user), junction.weekNumbers(r.junction_user)]);
    return { connected, numbers };
  } catch (e) {
    return reply.code(502).send({ error: (e as Error).message });
  }
});

/** Junction redirects here after the provider login. Tell the opener window and close. */
app.get('/api/junction/done', async (req, reply) => {
  const q = req.query as Record<string, string>;
  const ok = !q.error;
  reply.type('text/html').send(`<!doctype html><meta name="viewport" content="width=device-width"><body style="font-family:system-ui;padding:40px;text-align:center;color:#3B2A20">
<h2>${ok ? 'Connected' : 'Not connected'}</h2><p>${ok ? 'Your data is on its way. You can close this window.' : 'You can close this window and try again.'}</p>
<script>try{window.opener&&window.opener.postMessage({nuvoJunction:${ok ? 'true' : 'false'}},'*')}catch(e){};setTimeout(()=>window.close(),900)</script></body>`);
});

// ---------- admin ----------
app.post('/api/admin/wipe', async () => {
  const users = db.prepare('SELECT junction_user FROM sessions WHERE junction_user IS NOT NULL').all() as { junction_user: string }[];
  await Promise.allSettled(users.map((u) => junction.deleteUser(u.junction_user)));
  db.exec('DELETE FROM sessions;');
  return { ok: true, deletedJunctionUsers: users.length };
});

app.get('/api/staff', async () => {
  const counts = db.prepare('SELECT COUNT(*) AS total, SUM(finished_at IS NOT NULL) AS finished FROM sessions').get();
  const stats = db.prepare('SELECT COUNT(*) AS plans, AVG(minutes) AS avgMinutes FROM stats').get();
  return { counts, stats, ai: AI_ENABLED, junction: junction.JUNCTION_ENABLED };
});

// ---------- web app (production build) ----------
const dist = join(process.cwd(), 'dist');
if (existsSync(dist)) {
  app.register(fastifyStatic, { root: dist });
  app.setNotFoundHandler((req, reply) => (req.url.startsWith('/api') ? reply.code(404).send({ error: 'not found' }) : reply.sendFile('index.html')));
}

app.listen({ port: PORT, host: HOST }).then(() => {
  console.log(`Nuvo server on http://localhost:${PORT}  (AI ${AI_ENABLED ? 'on' : 'off'}, Junction ${junction.JUNCTION_ENABLED ? 'on' : 'off'})`);
});
