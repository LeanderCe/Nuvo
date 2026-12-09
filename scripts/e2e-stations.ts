// Three iPads, one visitor: iPad 1 gives a code, iPad 2 and 3 continue with it, iPad 3 shows the plan.
// Also checks: a wrong code, and a visitor who skips iPad 2.  Needs: npm start
import { chromium, type Page } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { answerScreen } from './lib/answer';

const BASE = process.env.APP_URL || 'http://localhost:8787/';
const DIR = process.env.PORTRAIT ? 'out/stations-portrait' : 'out/stations';
mkdirSync(DIR, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome' });
const errors: string[] = [];
const ipad = async (n: number) => {
  // iPad Air landscape; PORTRAIT=1 holds the iPads upright
  const p = await browser.newPage({ viewport: process.env.PORTRAIT ? { width: 820, height: 1180 } : { width: 1180, height: 820 } });
  p.on('pageerror', (e) => errors.push(`iPad ${n}: ${e.message}`));
  await p.goto(`${BASE}?station=${n}`);
  return p;
};
const shot = (p: Page, name: string) => p.screenshot({ path: `${DIR}/${name}.png` });
const ok = (cond: boolean, msg: string) => { console.log(`${cond ? 'OK  ' : 'FAIL'} ${msg}`); if (!cond) process.exitCode = 1; };

async function runUntil(p: Page, done: () => Promise<boolean>, tag: string) {
  for (let i = 0; i < 60; i++) {
    await p.waitForTimeout(200);
    if (await done()) return true;
    if (i === 2) await shot(p, `${tag}-q`);
    await answerScreen(p);
  }
  return false;
}
// end-of-section page (SectionEnd): "Please move on to iPad N" with the code and a Next visitor button
const atHandover = (p: Page) => async () => (await p.locator('.cv-next').count()) > 0;
const codeOn = async (p: Page) => ((await p.locator('.cv-code').first().getAttribute('aria-label')) ?? '').replace(/\D/g, '');
const atResult = (p: Page) => async () => {
  if (await p.locator('text=putting your plan together').count()) await p.waitForSelector('.result', { timeout: 60000 }).catch(() => {});
  return (await p.locator('.result').count()) > 0;
};

// ---- 1. happy path
const p1 = await ipad(1);
await shot(p1, '1-idle');
await p1.click('.consent-tick'); await p1.click('button:has-text("Start")');
await p1.waitForSelector('.cv-code');
const code = await codeOn(p1);
await shot(p1, '1-code');
ok(/^\d{3}$/.test(code), `iPad 1 shows a 3-digit code (${code})`);
await p1.click('text=Got it');
ok(await runUntil(p1, atHandover(p1), '1'), 'iPad 1 ends with "now go to iPad 2"');
await shot(p1, '1-handover');
ok((await codeOn(p1)) === code, 'handover repeats the code');
await p1.waitForTimeout(1200); await shot(p1, '1-handover-settled');
ok((await p1.locator('text=iPad 2').count()) > 0, 'handover names iPad 2');

const p2 = await ipad(2);
await shot(p2, '2-idle');
await p2.fill('input[aria-label="Your code"]', '000'); // codes go from 100 to 999, so 000 never exists
await p2.click('button:has-text("Continue")');
await p2.waitForTimeout(500);
ok((await p2.locator('.err').count()) > 0, 'a wrong code shows an error on iPad 2');
await shot(p2, '2-wrong-code');
await p2.fill('input[aria-label="Your code"]', code);
await p2.click('button:has-text("Continue")');
await p2.waitForTimeout(500);
ok((await p2.locator('.qtitle').count()) > 0 && !(await p2.locator('text=You haven’t done').count()), 'iPad 2 continues straight into Nutrition');
ok(await runUntil(p2, atHandover(p2), '2'), 'iPad 2 ends with "now go to iPad 3"');
await p2.waitForTimeout(1200); await shot(p2, '2-handover');

const p3 = await ipad(3);
await p3.fill('input[aria-label="Your code"]', code);
await p3.click('button:has-text("Continue")');
await p3.waitForTimeout(500);
ok(await runUntil(p3, atResult(p3), '3'), 'iPad 3 ends with the plan and the chat');
await p3.waitForTimeout(2000);
await shot(p3, '3-result');
const s = await (await fetch(`${BASE}api/session/${code}`)).json() as { answers: Record<string, unknown>; plan: unknown; finished: boolean };
ok(!!s.answers.F1 && !!s.answers.N1 && !!s.answers.B2, 'one session holds Fitness, Nutrition and Wellbeing answers');
ok(!!s.plan && s.finished, 'one combined plan was built');
ok(Array.isArray(s.answers.N8) && (s.answers.N8 as string[]).includes('mushrooms'), 'foods to avoid from the new diet screen are saved');
ok(JSON.stringify(s.plan).toLowerCase().includes('mushroom') === false, 'the plan leaves out mushrooms');
const pdf = await fetch(`${BASE}api/session/${code}/plan.pdf`);
ok(pdf.ok && (await pdf.arrayBuffer()).byteLength > 20000, 'the PDF downloads');

// ---- 2. visitor skips iPad 2
const q1 = await ipad(1);
await q1.click('.consent-tick'); await q1.click('button:has-text("Start")');
await q1.waitForSelector('.cv-code');
const code2 = await codeOn(q1);
await q1.click('text=Got it');
await runUntil(q1, atHandover(q1), 'x1');
const q3 = await ipad(3);
await q3.fill('input[aria-label="Your code"]', code2);
await q3.click('button:has-text("Continue")');
await q3.waitForTimeout(500);
ok((await q3.locator('text=You haven’t done Nutrition').count()) > 0, 'iPad 3 notices that Nutrition is missing');
await shot(q3, 'x3-missing');
await q3.click('text=Answer them here');
await q3.waitForTimeout(400);
const firstTitle = (await q3.locator('.qtitle').first().textContent()) ?? '';
ok(/height and weight|food/i.test(firstTitle), `then asks Nutrition first ("${firstTitle.trim()}")`);
ok(await runUntil(q3, atResult(q3), 'x3'), 'and still ends with one plan');

console.log(errors.length ? `page errors: ${errors.join(' | ')}` : 'no page errors');
await browser.close();
