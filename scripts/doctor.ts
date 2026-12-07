// One command to check the stand setup: npm run doctor
// Checks .env, Claude key, Junction key, Gmail login, Chrome (PDF), printer and the running server.
// Sends no email, prints nothing, costs nothing.
import { SHELL_HAD } from '../server/env';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import Anthropic from '@anthropic-ai/sdk';
import nodemailer from 'nodemailer';
import { htmlToPdf, closeBrowser } from '../server/pdf';

const run = promisify(execFile);
const env = process.env;
let bad = 0;
const ok = (m: string) => console.log(`  OK    ${m}`);
const warn = (m: string) => console.log(`  WARN  ${m}`);
const fail = (m: string) => { bad++; console.log(`  FAIL  ${m}`); };
const t = <T>(p: Promise<T>, ms = 15000) => Promise.race([p, new Promise<never>((_, r) => setTimeout(() => r(new Error('timeout')), ms))]);

console.log('\nNuvo check\n');

// 1. Claude
if (SHELL_HAD.ANTHROPIC_API_KEY || SHELL_HAD.ANTHROPIC_AUTH_TOKEN)
  warn('Your Terminal also has an Anthropic key set (for example in ~/.zshrc). Nuvo now ignores it and uses the key in .env.');
if (!env.ANTHROPIC_API_KEY) warn('No ANTHROPIC_API_KEY in .env: the app runs with rule texts only.');
else {
  console.log(`        Claude key in .env ends with ...${env.ANTHROPIC_API_KEY.trim().slice(-4)} (compare with the list on platform.claude.com)`);
  try {
    await t(new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, authToken: null }).models.list({ limit: 1 }));
    ok('Claude key works');
  } catch (e) { fail(`Claude key rejected or no internet: ${(e as Error).message.slice(0, 100)}`); }
}

// 2. Junction
if (!env.JUNCTION_API_KEY) warn('No JUNCTION_API_KEY: wearables off, visitors type their numbers.');
else {
  const base = (env.JUNCTION_BASE_URL || 'https://api.sandbox.eu.junction.com').replace(/\/$/, '');
  try {
    const r = await t(fetch(`${base}/v2/providers`, { headers: { 'x-vital-api-key': env.JUNCTION_API_KEY } }));
    r.ok ? ok(`Junction key works (${base.includes('sandbox') ? 'sandbox' : 'live'})`) : fail(`Junction answered ${r.status}: check JUNCTION_API_KEY and JUNCTION_BASE_URL`);
  } catch (e) { fail(`Junction not reachable: ${(e as Error).message}`); }
}
env.JUNCTION_WHOOP === '1' ? ok('WHOOP connect is switched on') : warn('WHOOP connect is off (visitors type their WHOOP numbers)');

// 3. Gmail
if (!env.GMAIL_USER || !env.GMAIL_APP_PASSWORD) warn('No Gmail in .env: "Email me my plan" is hidden.');
else {
  try {
    await t(nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: env.GMAIL_USER, pass: env.GMAIL_APP_PASSWORD.replace(/\s+/g, '') } }).verify());
    ok(`Gmail login works (${env.GMAIL_USER})`);
  } catch (e) { fail(`Gmail login failed: ${(e as Error).message.slice(0, 100)}. Check GMAIL_USER and the app password.`); }
}

// 4. Chrome for the PDF
try {
  const { pdf } = await t(htmlToPdf('<html><body><h1>Nuvo test</h1></body></html>'), 30000);
  pdf.length > 1000 ? ok('Chrome makes PDFs') : fail('Chrome made an empty PDF');
} catch (e) { fail(`Chrome not found or PDF failed: ${(e as Error).message.slice(0, 100)}. Install Google Chrome.`); }
await closeBrowser().catch(() => {});

// 5. Printer
try {
  const { stdout } = await run('lpstat', ['-d']);
  const name = env.PRINTER || stdout.split(':')[1]?.trim();
  if (!name || /no system default/i.test(stdout)) warn('No default printer. Set one in System Settings > Printers, or PRINTER= in .env.');
  else {
    const { stdout: st } = await run('lpstat', ['-p', name]).catch(() => ({ stdout: '' }));
    /idle|enabled|printing/i.test(st) ? ok(`Printer ready: ${name}`) : warn(`Printer "${name}" found but not ready: ${st.trim().slice(0, 80) || 'no status'}`);
  }
} catch { warn('No printer set up yet (lpstat found nothing).'); }

// 6. Server
const port = env.PORT || '8787';
try {
  const r = await t(fetch(`http://localhost:${port}/api/health`), 3000);
  const h = (await r.json()) as { ai: boolean; junction: boolean; mail?: boolean };
  ok(`Server runs on http://localhost:${port} (AI ${h.ai ? 'on' : 'off'}, wearables ${h.junction ? 'on' : 'off'}, email ${h.mail ? 'on' : 'off'})`);
} catch { warn(`Server not running. Start it with: npm start`); }

console.log(bad ? `\n${bad} problem(s) above.\n` : '\nAll good.\n');
process.exit(bad ? 1 : 0);
