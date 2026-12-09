// Reload in the middle of the questions and on the result: the visitor must not lose anything.
import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome' });
const p = await b.newPage({ viewport: { width: 1180, height: 820 } });
const errors: string[] = []; p.on('pageerror', (e) => errors.push(e.message));
const title = async () => ((await p.locator('.qtitle, .hero, .planbar h1').first().textContent().catch(() => '')) ?? '').trim();
await p.goto('http://localhost:8787/');
await p.click('.consent-tick'); await p.click('button:has-text("Start")'); await p.waitForTimeout(1300);
await p.click('.cv-go'); // the code page ("Got it, let's start")
for (let i = 0; i < 4; i++) {
  await p.waitForTimeout(700); // Continue ignores a second tap within 600 ms
  if (await p.locator('.agedial:not(.numdial)').count()) { await p.click('.agedial .cur .ad-num'); await p.keyboard.press('ArrowUp'); }
  else if (await p.locator('input.text').count() && !(await p.locator('.cards, .chips').count())) await p.fill('input.text', 'Reload');
  else if (await p.locator('.cards, .chips').count()) await p.locator('.cards, .chips').first().locator('button').first().click();
  await p.waitForTimeout(300);
  const btn = p.locator('footer.nav button.primary');
  if (await btn.count() && (await btn.isEnabled())) await btn.click();
}
await p.waitForTimeout(400);
const before = await title();
await p.reload(); await p.waitForTimeout(1500);
const after = await title();
console.log('mid-flow:', JSON.stringify(before), '->', JSON.stringify(after), before === after ? 'OK' : 'FAIL');
console.log('errors:', errors);
await b.close();
