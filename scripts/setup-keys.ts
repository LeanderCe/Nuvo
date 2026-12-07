// npm run keys: paste the Claude key and the Gmail login here, they go into .env and get tested right away.
// No editor needed. Press Enter on a question to keep what is already in .env.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import Anthropic from '@anthropic-ai/sdk';
import nodemailer from 'nodemailer';

const FILE = '.env';
let text = existsSync(FILE) ? readFileSync(FILE, 'utf8') : readFileSync('.env.example', 'utf8');
const get = (k: string) => text.match(new RegExp(`^${k}=(.*)$`, 'm'))?.[1]?.trim() ?? '';
const set = (k: string, v: string) => {
  const lines = text.split('\n').filter((l) => !l.startsWith(`${k}=`)); // drops duplicates too
  lines.push(`${k}=${v}`);
  text = lines.join('\n').replace(/\n{3,}/g, '\n\n');
};
const clean = (s: string) => s.trim().replace(/^["']|["']$/g, '').trim();
const tail = (s: string) => (s ? `...${s.slice(-4)}` : 'empty');

const rl = createInterface({ input: process.stdin });
const lines = rl[Symbol.asyncIterator]();
const ask = async (q: string) => { process.stdout.write(q); const r = await lines.next(); return r.done ? '' : r.value; };
console.log('\nPaste each value and press Enter. Just Enter keeps the current one.\n');

const k = clean(await ask(`Claude API key (now ${tail(get('ANTHROPIC_API_KEY'))}): `));
if (k) set('ANTHROPIC_API_KEY', k);
const u = clean(await ask(`Gmail address (now ${get('GMAIL_USER') || 'empty'}): `));
if (u) set('GMAIL_USER', u);
const p = clean(await ask(`Gmail app password, 16 letters (now ${tail(get('GMAIL_APP_PASSWORD'))}): `)).replace(/\s+/g, '');
if (p) set('GMAIL_APP_PASSWORD', p);
rl.close();
writeFileSync(FILE, text.endsWith('\n') ? text : text + '\n');
console.log('\nSaved to .env. Testing...\n');

const key = get('ANTHROPIC_API_KEY');
try {
  await new Anthropic({ apiKey: key, authToken: null }).models.list({ limit: 1 });
  console.log(`  OK    Claude key ${tail(key)} works`);
} catch (e) {
  console.log(`  FAIL  Claude key ${tail(key)} (${key.length} characters) rejected: ${(e as Error).message.slice(0, 80)}`);
  console.log('        Create a new key on platform.claude.com > API keys and copy it with the copy button.');
}
const user = get('GMAIL_USER'), pass = get('GMAIL_APP_PASSWORD');
if (user && pass) {
  try {
    await nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user, pass } }).verify();
    console.log(`  OK    Gmail login works (${user})`);
  } catch {
    console.log(`  FAIL  Gmail login for ${user} rejected${pass.length !== 16 ? ` (password has ${pass.length} letters, an app password has 16)` : ''}.`);
    console.log('        Check: 2-Step Verification on, address correct, a fresh app password.');
    console.log('        Use an app password from myaccount.google.com/apppasswords, not your normal password.');
  }
}
console.log('\nRestart the server after this: Ctrl + C, then npm start.\n');
