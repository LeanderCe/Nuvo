// Wearable sign-in on the visitor's phone: the iPad shows a QR code, the phone signs in, the iPad fills in the numbers.
// Also: "Email me the link". Runs against scripts/fake-junction.ts. See docs/IPAD-SETUP.md.
import { chromium, devices, type Page } from 'playwright-core';
import { answerScreen } from './lib/answer';
import { readdirSync, readFileSync, existsSync } from 'node:fs';

const BASE = process.env.APP_URL || 'http://localhost:8787/';
const ok = (c: boolean, m: string) => { console.log(`${c ? 'OK  ' : 'FAIL'} ${m}`); if (!c) process.exitCode = 1; };
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome' });
const ipad = await b.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 });
ipad.on('pageerror', (e) => console.log('iPad error:', e.message));

async function toTracker(p: Page) {
  await p.goto(BASE); await p.click('.consent-tick'); await p.click('button:has-text("Start")');
  // the email is asked at the end now, so the tracker screen comes before it (code page and covers are answered by answerScreen)
  for (let i = 0; i < 40 && !(await p.locator('text=Do you wear a tracker').count()); i++) await answerScreen(p);
}

// 1. QR code on the iPad, sign-in on the phone
await toTracker(ipad);
await ipad.click('button.cc:has-text("Garmin")');
await ipad.waitForSelector('.qr.big svg', { timeout: 10000 });
ok(true, 'iPad shows a QR code after tapping Garmin');
await ipad.screenshot({ path: 'out/phone-connect-qr.png' });
// the QR holds the sign-in link; the test asks the server for the same kind of link (a real phone would scan it)
const pass = JSON.parse((await ipad.evaluate(() => sessionStorage.getItem('nuvo.resume.all'))) || '{}').pass;
const link = await (await fetch(`${BASE}api/session/${pass}/junction/link`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ provider: 'garmin', phone: true, returnUrl: BASE }) })).json() as { url: string; qr: string };
ok(link.qr.includes('<svg'), 'server returns the QR as SVG');
const phone = await (await b.newContext({ ...devices['iPhone 13'] })).newPage();
await phone.goto(link.url);
await phone.click('button:has-text("Sign in")');
await phone.waitForLoadState();
ok((await phone.locator('text=Go back to the iPad').count()) > 0, 'phone ends on "Connected. Go back to the iPad"');
await ipad.waitForSelector('.connected', { timeout: 20000 }).catch(() => {});
ok((await ipad.locator('.connected').count()) > 0, 'iPad switches to "Connected" by itself');
ok(((await ipad.locator('.connected').textContent()) ?? '').includes('7,300'), 'iPad shows the steps from the watch');
await ipad.screenshot({ path: 'out/phone-connect-done.png' });

// 2. email link
const ipad2 = await b.newPage({ viewport: { width: 1180, height: 820 } });
await toTracker(ipad2);
await ipad2.click('button.cc:has-text("Oura")');
await ipad2.waitForSelector('text=Email me the link instead', { timeout: 10000 });
await ipad2.click('text=Email me the link instead');
// no email yet: a small field opens on the tracker screen
await ipad2.waitForSelector('.mail-link input', { timeout: 5000 });
ok(true, 'a small email field opens');
await ipad2.fill('.mail-link input', 'mia@nuvo-test.de');
await ipad2.click('.mail-link button');
await ipad2.waitForSelector('text=Link sent to', { timeout: 10000 }).catch(() => {});
ok((await ipad2.locator('text=Link sent to mia@nuvo-test.de').count()) > 0, 'iPad says the link was emailed');
const dir = 'data/mail';
const eml = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('-link.eml')).map((f) => readFileSync(`${dir}/${f}`, 'utf8')).pop() : undefined;
ok(!!eml && /Connect Oura to Nuvo/.test(eml) && /\/link\?token=/.test(eml), 'the email holds the sign-in link');
const plain = eml?.replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))); // quoted-printable
const mailLink = plain?.match(/https?:\/\/\S+\/link\?token=\S+/)?.[0];
if (mailLink) {
  const p2 = await (await b.newContext({ ...devices['iPhone 13'] })).newPage();
  await p2.goto(mailLink); await p2.click('button:has-text("Sign in")');
  await ipad2.waitForSelector('.connected', { timeout: 20000 }).catch(() => {});
  ok((await ipad2.locator('.connected').count()) > 0, 'after signing in from the email, the iPad shows "Connected"');
}
// the email typed here fills in the sign-up screen at the end
const pass2 = JSON.parse((await ipad2.evaluate(() => sessionStorage.getItem('nuvo.resume.all'))) || '{}').pass;
const saved = await (await fetch(`${BASE}api/session/${pass2}`)).json() as { answers: { S1?: string } };
ok(saved.answers.S1 === 'mia@nuvo-test.de', 'the email is saved for the sign-up screen later');
await b.close();
