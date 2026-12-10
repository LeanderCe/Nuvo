import './env';
import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import Database from 'better-sqlite3';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import type { Answers, PlanData } from '../src/types';
import { buildPlan } from '../src/rules/plan';
import { sampleAlex } from '../fixtures/personas';
import { AI_ENABLED, checkAiKey, personalisePlan, applyTexts, coachReply, fallbackWelcome, offlineReply, type ChatMsg } from './ai';
import * as junction from './junction';
import { MAIL_ENABLED, isEmail, sendPlanMail, sendLinkMail } from './mail';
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
CREATE TABLE IF NOT EXISTS contacts (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT, waitlist INTEGER, beta INTEGER, phone TEXT, tracker TEXT, research INTEGER, at INTEGER);
CREATE TABLE IF NOT EXISTS feedback (id INTEGER PRIMARY KEY AUTOINCREMENT, recommend INTEGER, price TEXT, at INTEGER);
CREATE TABLE IF NOT EXISTS mails (id INTEGER PRIMARY KEY AUTOINCREMENT, pass TEXT, email TEXT, status TEXT, error TEXT, at INTEGER);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);`);
try { db.exec('ALTER TABLE contacts ADD COLUMN pass TEXT'); } catch { /* column exists */ }
try { db.exec('ALTER TABLE contacts ADD COLUMN name TEXT'); } catch { /* column exists */ }
try { db.exec('ALTER TABLE contacts ADD COLUMN beta_at INTEGER'); } catch { /* column exists */ }
const setting = (k: string) => (db.prepare('SELECT value FROM settings WHERE key = ?').get(k) as { value: string } | undefined)?.value;
/** Auto-print is ON by default (David, 9 Dec: the plan goes straight to the printer on iPad 3). Staff can switch it off; test runs keep it off. */
const autoPrintOn = () => (setting('autoPrint') ?? (process.env.NUVO_TEST ? '0' : '1')) === '1';
const setSetting = (k: string, v: string) => db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(k, v);

/** Lead capture: keep one row per visitor, updated whenever their email or ticks change (also if they leave early). */
function saveContact(pass: string, a: Answers) {
  if (!isEmail(a.S1)) return;
  // keep the moment someone first said yes to beta, so their beta number never changes
  const prev = db.prepare('SELECT beta_at FROM contacts WHERE pass = ?').get(pass) as { beta_at: number | null } | undefined;
  const betaAt = a.S4 ? (prev?.beta_at ?? Date.now()) : null;
  db.prepare('DELETE FROM contacts WHERE pass = ?').run(pass);
  db.prepare('INSERT INTO contacts (pass, name, email, waitlist, beta, phone, tracker, research, at, beta_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
    pass, a.C3 ?? null, a.S1.trim(), a.S3 ? 1 : 0, a.S4 ? 1 : 0, null, a.C9 ?? null, a.S5 ? 1 : 0, Date.now(), betaAt,
  );
}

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
/** Beta spots (David, 9 Dec): a real cap of 50. Counts real yeses only (test addresses @example.com are left out). */
const BETA_CAP = 50;
app.get('/api/beta', async (req) => {
  const pass = String((req.query as { pass?: string }).pass ?? '');
  return betaStatus(pass);
});
function betaStatus(pass: string) {
  const real = "beta = 1 AND beta_at IS NOT NULL AND email NOT LIKE '%@example.com'";
  const taken = (db.prepare(`SELECT COUNT(*) AS n FROM contacts WHERE ${real}`).get() as { n: number }).n;
  const me = pass ? db.prepare(`SELECT beta_at FROM contacts WHERE pass = ? AND ${real}`).get(pass) as { beta_at: number } | undefined : undefined;
  const mine = me ? (db.prepare(`SELECT COUNT(*) AS n FROM contacts WHERE ${real} AND beta_at <= ?`).get(me.beta_at) as { n: number }).n : null;
  return { cap: BETA_CAP, taken, mine };
}
app.get('/api/health', async () => ({ ok: true, ai: AI_ENABLED, junction: junction.JUNCTION_ENABLED, whoop: process.env.JUNCTION_WHOOP === '1', mail: MAIL_ENABLED, model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5' }));

// ---------- sessions ----------
app.post<{ Body: { pass?: string; mustExist?: boolean } }>('/api/session', async (req, reply) => {
  let pass = (req.body?.pass ?? '').toString().replace(/\D/g, '').slice(0, 4);
  if (req.body?.mustExist && (!pass || !getRow(pass))) return reply.code(404).send({ error: `We can't find code ${pass || '…'}. Please check the number from iPad 1.` });
  if (!pass) {
    do pass = String(100 + Math.floor(Math.random() * 900));
    while (getRow(pass));
  }
  const row = getRow(pass);
  if (row?.finished_at) return reply.code(409).send({ error: 'This code is finished. Start a new plan at iPad 1 with Marcus.' });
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
  saveContact(r.pass, merged);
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
  // plan ready: email it to the address from the sign-up screen, and print it (auto-print, on unless staff switched it off)
  let mailed = false;
  // test addresses (@example.com, used by the screenshot and test scripts) never get mail
  if (MAIL_ENABLED && isEmail(a.S1) && !/@example\.com$/i.test(a.S1.trim()) && !db.prepare('SELECT 1 FROM mails WHERE pass = ?').get(r.pass)) {
    const id = db.prepare('INSERT INTO mails (pass, email, status, at) VALUES (?, ?, ?, ?)').run(r.pass, a.S1.trim(), 'sending', Date.now()).lastInsertRowid;
    void mailPlan(Number(id));
    mailed = true;
  }
  const autoPrint = autoPrintOn();
  if (autoPrint) void printPlan(r.pass).catch((e) => req.log.warn(`auto-print failed: ${(e as Error).message}`));
  return { plan, chat, sample, mailed: mailed ? a.S1!.trim() : null, printing: autoPrint };
});

// "Before you go" (after the plan): anonymous feedback + optional sign-up
app.post<{ Params: { pass: string }; Body: Partial<Answers> }>('/api/session/:pass/feedback', async (req, reply) => {
  const r = getRow(req.params.pass);
  if (!r) return reply.code(404).send({ error: 'unknown pass' });
  const b = req.body ?? {};
  const pick: Partial<Answers> = { S1: b.S1, S2: b.S2, S3: b.S3, S4: b.S4, S4phone: b.S4phone, S5: b.S5, S6: b.S6, S7: b.S7 };
  const a = { ...(JSON.parse(r.answers || '{}') as Answers), ...pick };
  save(r.pass, { answers: a });
  const recommend = typeof a.S7 === 'number' && a.S7 >= 0 && a.S7 <= 10 ? Math.round(a.S7) : null;
  if (recommend !== null || a.S6) db.prepare('INSERT INTO feedback (recommend, price, at) VALUES (?, ?, ?)').run(recommend, a.S6 ?? null, Date.now());
  saveContact(r.pass, a);
  // "Email me my plan": sent in the background; staff page shows failures and can retry
  const sample = a.C2 === 'decline' || a.C4 === 'under16';
  if (a.S2 && isEmail(a.S1) && MAIL_ENABLED && !sample && r.plan) {
    const id = db.prepare('INSERT INTO mails (pass, email, status, at) VALUES (?, ?, ?, ?)').run(r.pass, a.S1.trim(), 'sending', Date.now()).lastInsertRowid;
    void mailPlan(Number(id));
    return { ok: true, mail: 'sending' };
  }
  return { ok: true };
});

async function mailPlan(id: number) {
  const m = db.prepare('SELECT * FROM mails WHERE id = ?').get(id) as { pass: string; email: string } | undefined;
  if (!m) return;
  try {
    const r = getRow(m.pass);
    const { pdf } = await pdfFor(m.pass);
    const a = r ? (JSON.parse(r.answers || '{}') as Answers) : ({} as Answers);
    const b = betaStatus(m.pass);
    await sendPlanMail(m.email, { name: a.C3, betaNo: a.S4 === true ? b.mine : null, betaTaken: b.taken, betaCap: b.cap, waitlist: a.S3 === true, research: a.S5 === true }, pdf, DATA);
    db.prepare("UPDATE mails SET status = 'sent', error = NULL, at = ? WHERE id = ?").run(Date.now(), id);
  } catch (e) {
    db.prepare("UPDATE mails SET status = 'failed', error = ?, at = ? WHERE id = ?").run(String((e as Error).message).slice(0, 200), Date.now(), id);
    console.warn('mail failed', id, (e as Error).message);
  }
}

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
async function printPlan(pass: string): Promise<string> {
  const { pdf } = await pdfFor(pass);
  const file = join(DATA, 'pdf', `plan-${pass}.pdf`);
  writeFileSync(file, pdf);
  const args = [...(process.env.PRINTER ? ['-d', process.env.PRINTER] : []), '-o', 'sides=two-sided-long-edge', '-o', 'media=A4', file];
  return new Promise((resolve, reject) => execFile('lp', args, (err, stdout) => (err ? reject(err) : resolve(stdout.trim()))));
}
app.post<{ Params: { pass: string } }>('/api/session/:pass/print', async (req, reply) => {
  try {
    return { ok: true, job: await printPlan(req.params.pass) };
  } catch (e) {
    return reply.code(500).send({ ok: false, error: (e as Error).message });
  }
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
app.post<{ Body: { message?: string; stack?: string; url?: string; ua?: string } }>('/api/client-error', async (req) => {
  const b = req.body ?? {};
  req.log.error(`SCREEN ERROR on ${String(b.url).slice(0, 80)}: ${String(b.message).slice(0, 300)} | ${String(b.stack).slice(0, 600)} | ${String(b.ua).slice(0, 160)}`);
  return { ok: true };
});

app.post<{ Params: { pass: string }; Body: { message: string; to?: string } }>('/api/session/:pass/chat', async (req, reply) => {
  const r = getRow(req.params.pass);
  if (!r?.plan) return reply.code(404).send({ error: 'no plan yet' });
  const message = String(req.body?.message ?? '').trim().slice(0, 600);
  if (!message) return reply.code(400).send({ error: 'empty' });
  const history: ChatMsg[] = JSON.parse(r.chat);
  const plan: PlanData = JSON.parse(r.plan);
  const to = (['fitness', 'nutrition', 'wellbeing'] as const).find((c) => c === req.body?.to);
  const replies = AI_ENABLED
    ? await coachReply(plan, JSON.parse(r.answers), history, message, to)
    : [offlineReply(plan, message, to)];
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

/** Junction's sign-in page for one provider. phone=true: it will open on the visitor's own phone (QR or email). */
async function junctionLinkFor(pass: string, origin: string, provider?: string, phone = false) {
  const uid = await junctionUser(pass);
  return junction.linkUrl(uid, `${origin.replace(/\/$/, '')}/api/junction/done?pass=${pass}${phone ? '&phone=1' : ''}`, provider);
}
const originOf = (req: { protocol: string; headers: Record<string, unknown> }, given?: string) => given || `${req.protocol}://${req.headers.host}`;

app.post<{ Params: { pass: string }; Body: { provider?: string; returnUrl?: string; phone?: boolean } }>('/api/session/:pass/junction/link', async (req, reply) => {
  if (!junction.JUNCTION_ENABLED) return reply.code(503).send({ error: 'Junction not configured' });
  try {
    const { url } = await junctionLinkFor(req.params.pass, originOf(req, req.body?.returnUrl), req.body?.provider, !!req.body?.phone);
    if (!req.body?.phone) return { url };
    // QR code for the visitor's phone: they sign in there, where their password is saved
    const QRCode = (await import('qrcode')).default;
    const qr = await QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#2B211B', light: '#FFFFFF' } });
    return { url, qr };
  } catch (e) {
    return reply.code(502).send({ error: (e as Error).message });
  }
});

/** Same sign-in page, sent by email: to the address typed on the tracker screen, or the one already saved (S1). */
app.post<{ Params: { pass: string }; Body: { provider?: string; returnUrl?: string; label?: string; email?: string } }>('/api/session/:pass/junction/email', async (req, reply) => {
  if (!junction.JUNCTION_ENABLED || !MAIL_ENABLED) return reply.code(503).send({ error: 'Email or wearables not set up' });
  const r = getRow(req.params.pass);
  const a = (r ? JSON.parse(r.answers || '{}') : {}) as Answers;
  const to = isEmail(req.body?.email) ? req.body!.email!.trim() : isEmail(a.S1) ? a.S1.trim() : '';
  if (!to) return reply.code(400).send({ error: 'No email address yet' });
  try {
    const { url } = await junctionLinkFor(req.params.pass, originOf(req, req.body?.returnUrl), req.body?.provider, true);
    await sendLinkMail(to, a.C3, String(req.body?.label || 'your watch').slice(0, 40), url, DATA);
    // keep the address so the sign-up screen at the end is already filled in (opt-ins are still asked there)
    if (r && to !== a.S1) save(r.pass, { answers: { ...a, S1: to } });
    return { sentTo: to };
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
  const phone = q.phone === '1';
  const msg = ok
    ? (phone ? 'Done. Go back to the iPad: it fills in your numbers by itself. You can close this page.' : 'Your data is on its way. You can close this window.')
    : (phone ? 'That did not work. Go back to the iPad and try again, or type your numbers there.' : 'You can close this window and try again.');
  reply.type('text/html').send(`<!doctype html><meta name="viewport" content="width=device-width"><body style="font-family:system-ui;padding:40px;text-align:center;color:#3B2A20;background:#F8F2EA">
<div style="font-size:56px">${ok ? '✓' : '✕'}</div><h2>${ok ? 'Connected' : 'Not connected'}</h2><p style="font-size:18px;line-height:1.5">${msg}</p>
<script>try{window.opener&&window.opener.postMessage({nuvoJunction:${ok ? 'true' : 'false'}},'*')}catch(e){};setTimeout(()=>window.close(),900)</script></body>`);
});

// ---------- admin ----------
// ---------- staff (PIN protected; set STAFF_PIN in .env) ----------
const STAFF_PIN = process.env.STAFF_PIN || '2580';
const pinOk = (req: { headers: Record<string, unknown>; query: unknown }) =>
  String(req.headers['x-staff-pin'] ?? (req.query as { pin?: string })?.pin ?? '') === STAFF_PIN;

app.post<{ Querystring: { all?: string } }>('/api/admin/wipe', async (req, reply) => {
  if (!pinOk(req)) return reply.code(403).send({ error: 'wrong PIN' });
  const users = db.prepare('SELECT junction_user FROM sessions WHERE junction_user IS NOT NULL').all() as { junction_user: string }[];
  await Promise.allSettled(users.map((u) => junction.deleteUser(u.junction_user)));
  db.exec('DELETE FROM sessions;');
  db.exec("DELETE FROM mails WHERE status != 'failed';");
  // emails only given to receive the plan go too; people who ticked beta, waitlist or more questions stay
  db.exec('DELETE FROM contacts WHERE beta = 0 AND waitlist = 0 AND research = 0;');
  if (req.query.all === '1') db.exec('DELETE FROM stats; DELETE FROM contacts; DELETE FROM feedback; DELETE FROM mails;');
  return { ok: true, deletedJunctionUsers: users.length, clearedStats: req.query.all === '1' };
});
app.get('/api/staff', async (req, reply) => {
  if (!pinOk(req)) return reply.code(403).send({ error: 'wrong PIN' });
  const counts = db.prepare('SELECT COUNT(*) AS total, SUM(finished_at IS NOT NULL) AS finished FROM sessions').get();
  const stats = db.prepare('SELECT COUNT(*) AS plans, AVG(minutes) AS avgMinutes FROM stats').get();
  const contacts = db.prepare('SELECT COUNT(*) AS n FROM contacts').get();
  const feedback = db.prepare('SELECT COUNT(recommend) AS n, ROUND(AVG(recommend), 1) AS avg FROM feedback').get() as { n: number; avg: number | null };
  const recent = (db.prepare('SELECT pass, created_at, finished_at, answers, plan FROM sessions ORDER BY updated_at DESC LIMIT 30').all() as any[]).map((r) => {
    const a = JSON.parse(r.answers || '{}');
    const plan = r.plan ? JSON.parse(r.plan) : null;
    return { pass: r.pass, name: a.C3 ?? null, tracker: a.C9 ?? null, started: r.created_at, finished: r.finished_at, ai: plan?.ai?.used ?? null };
  });
  const mails = db.prepare("SELECT SUM(status = 'sent') AS sent, SUM(status = 'failed') AS failed, SUM(status = 'sending') AS sending FROM mails").get();
  const failedMails = db.prepare("SELECT id, pass, email, error FROM mails WHERE status = 'failed' ORDER BY at DESC LIMIT 20").all();
  return { counts, stats, contacts, feedback, recent, mails, failedMails, ai: AI_ENABLED, junction: junction.JUNCTION_ENABLED, mail: MAIL_ENABLED, autoPrint: autoPrintOn() };
});
app.post<{ Body: { on?: boolean } }>('/api/admin/autoprint', async (req, reply) => {
  if (!pinOk(req)) return reply.code(403).send({ error: 'wrong PIN' });
  setSetting('autoPrint', req.body?.on ? '1' : '0');
  return { ok: true, autoPrint: req.body?.on === true };
});
app.get('/api/admin/contacts.csv', async (req, reply) => {
  if (!pinOk(req)) return reply.code(403).send('wrong PIN');
  const rows = db.prepare('SELECT at, pass, name, email, beta, waitlist, research AS more_questions, tracker FROM contacts ORDER BY at').all() as Record<string, unknown>[];
  const cols = ['date', 'code', 'name', 'email', 'beta', 'waitlist', 'more_questions', 'tracker'];
  const cell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = rows.map((r) => [new Date(Number(r.at)).toISOString().slice(0, 16).replace('T', ' '), r.pass, r.name, r.email, r.beta ? 'yes' : 'no', r.waitlist ? 'yes' : 'no', r.more_questions ? 'yes' : 'no', r.tracker].map(cell).join(','));
  reply.type('text/csv; charset=utf-8').header('Content-Disposition', 'attachment; filename="nuvo-contacts.csv"').send('\ufeff' + [cols.join(','), ...lines].join('\n'));
});
app.post('/api/admin/mail/retry', async (req, reply) => {
  if (!pinOk(req)) return reply.code(403).send({ error: 'wrong PIN' });
  const ids = (db.prepare("SELECT id FROM mails WHERE status = 'failed'").all() as { id: number }[]).map((x) => x.id);
  for (const id of ids) { db.prepare("UPDATE mails SET status = 'sending' WHERE id = ?").run(id); await mailPlan(id); }
  return { ok: true, retried: ids.length };
});
app.get('/staff', async (_req, reply) => reply.type('text/html').send(STAFF_HTML));

// ---------- web app (production build) ----------
const dist = join(process.cwd(), 'dist');
if (existsSync(dist)) {
  app.register(fastifyStatic, {
    root: dist,
    setHeaders: (res, path) => {
      // assets have hashed names and may be cached; the page itself never, so iPads get the newest version
      if (path.endsWith('.html')) { const r = res as unknown as { setHeader?: (k: string, v: string) => void; header?: (k: string, v: string) => void }; (r.setHeader ?? r.header)?.call(r, 'Cache-Control', 'no-store'); }
    },
  });
  app.setNotFoundHandler((req, reply) => (req.url.startsWith('/api') ? reply.code(404).send({ error: 'not found' }) : reply.sendFile('index.html')));
}

const STAFF_HTML = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nuvo staff</title>
<style>body{font-family:Inter,system-ui,sans-serif;background:#FBF8F4;color:#3B2A20;margin:0;padding:32px;max-width:1000px}h1{font-size:28px}
.row{display:flex;gap:12px;flex-wrap:wrap;margin:16px 0}.k{background:#fff;border:1px solid #E4D8C9;border-radius:14px;padding:14px 18px;min-width:150px}.k b{display:block;font-size:26px}
table{width:100%;border-collapse:collapse;background:#fff;border-radius:14px;overflow:hidden}td,th{padding:10px 12px;border-bottom:1px solid #F1EBE3;text-align:left;font-size:15px}
button,a.b{font:inherit;padding:8px 14px;border-radius:10px;border:1px solid #E4D8C9;background:#fff;cursor:pointer;color:#3B2A20;text-decoration:none}button.danger{border-color:#C0563B;color:#C0563B}
input{font:inherit;padding:10px;border-radius:10px;border:1px solid #E4D8C9}.muted{color:#85705F}</style></head><body>
<h1>Nuvo staff</h1><div id="login"><input id="pin" type="password" inputmode="numeric" placeholder="Staff PIN"> <button onclick="go()">Open</button> <span id="err" class="muted"></span></div>
<div id="app" hidden><div class="row" id="kpis"></div><div class="row"><button onclick="load()">Refresh</button>
<button id="ap" onclick="autoprint()">Auto-print: …</button><a class="b" id="csv" href="#">Download sign-ups (CSV)</a>
<button class="danger" onclick="wipe(false)">Delete all visitor sessions</button><button class="danger" onclick="wipe(true)">Delete sessions, stats, feedback and sign-ups</button></div>
<div id="mailfail"></div><table><thead><tr><th>Pass</th><th>Name</th><th>Tracker</th><th>Status</th><th>AI texts</th><th></th></tr></thead><tbody id="rows"></tbody></table>
<p class="muted">Press the first button at the end of each expo day: the printed plan promises that answers are deleted then. Emails of people who ticked beta, waitlist or more questions are kept until you press the second button. Download them as CSV first.</p></div>
<script>
let PIN=sessionStorage.getItem('pin')||'';
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(u,o={}){const r=await fetch(u,{...o,headers:{'x-staff-pin':PIN}});if(r.status===403)throw new Error('Wrong PIN');return r.json()}
async function go(){PIN=document.getElementById('pin').value;try{await load();sessionStorage.setItem('pin',PIN)}catch(e){document.getElementById('err').textContent=e.message}}
async function load(){const d=await api('/api/staff');document.getElementById('login').hidden=true;document.getElementById('app').hidden=false;
document.getElementById('kpis').innerHTML=[['Visitors',d.counts.total],['Plans',d.counts.finished||0],['Emails collected',d.contacts.n],['AI',d.ai?'on':'off'],['Wearables',d.junction?'on':'off'],['Emails sent',d.mail?(d.mails.sent||0):'off'],['Emails failed',d.mails.failed||0]].map(([k,v])=>'<div class="k">'+k+'<b>'+h(v)+'</b></div>').join('');
AP=d.autoPrint;document.getElementById('ap').textContent='Auto-print: '+(AP?'ON':'off');document.getElementById('csv').href='/api/admin/contacts.csv?pin='+encodeURIComponent(PIN);
document.getElementById('mailfail').innerHTML=d.failedMails.length?'<p><b>Emails that failed</b> (check the internet, then retry): '+d.failedMails.map(m=>h(m.email)+' ('+h(m.pass)+')').join(', ')+' <button onclick="retry()">Retry</button></p>':'';
document.getElementById('rows').innerHTML=d.recent.map(r=>'<tr><td>'+h(r.pass)+'</td><td>'+h(r.name||'')+'</td><td>'+h(r.tracker||'')+'</td><td>'+(r.finished?'Plan ready':'In progress')+'</td><td>'+(r.ai===null?'':r.ai?'yes':'rules only')+'</td><td>'+(r.finished?'<a class="b" target="_blank" href="/api/session/'+encodeURIComponent(r.pass)+'/plan.pdf">PDF</a> <button onclick="pr(\\''+h(r.pass)+'\\')">Print</button>':'')+'</td></tr>').join('')}
async function pr(p){const r=await fetch('/api/session/'+encodeURIComponent(p)+'/print',{method:'POST'});alert(r.ok?'Sent to printer':'Printer did not answer')}
let AP=false;
async function autoprint(){if(!AP&&!confirm('Print every finished plan automatically on the default printer (A4, double-sided)? Check that the right printer is the default.'))return;await fetch('/api/admin/autoprint',{method:'POST',headers:{'x-staff-pin':PIN,'content-type':'application/json'},body:JSON.stringify({on:!AP})});load()}
async function retry(){const d=await api('/api/admin/mail/retry',{method:'POST'});alert('Retried '+d.retried);load()}
async function wipe(all){if(!confirm(all?'Delete ALL sessions, stats and waitlist sign-ups? This cannot be undone.':'Delete all visitor sessions? This cannot be undone.'))return;const d=await api('/api/admin/wipe'+(all?'?all=1':''),{method:'POST'});alert('Done');load()}
if(PIN)load().catch(()=>{document.getElementById('login').hidden=false});
</script></body></html>`;

app.listen({ port: PORT, host: HOST }).then(async () => {
  console.log(`Nuvo server on http://localhost:${PORT}  (AI ${AI_ENABLED ? 'on' : 'off'}, Junction ${junction.JUNCTION_ENABLED ? 'on' : 'off'}, Email ${MAIL_ENABLED ? 'on' : 'off'})`);
  // print the addresses the iPads need (same Wi-Fi as this laptop)
  const { networkInterfaces } = await import('node:os');
  const ips = Object.values(networkInterfaces()).flat().filter((n) => n && n.family === 'IPv4' && !n.internal).map((n) => n!.address);
  console.log(await checkAiKey());
  for (const ip of ips) {
    console.log(`iPads on the same Wi-Fi: one device http://${ip}:${PORT}  |  stations http://${ip}:${PORT}/?station=1  ?station=2  ?station=3`);
  }
});
