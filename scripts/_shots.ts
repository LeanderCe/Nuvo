// Poster screenshots: iPad landscape, sharp (2x)
import { chromium } from 'playwright-core';
import { answerScreen } from './lib/answer';
const OUT = '/home/claude/shots';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 });
await p.goto('http://localhost:8787/');
await p.click('.consent-tick'); await p.click('button:has-text("Start")'); await p.waitForTimeout(1300); await p.waitForTimeout(400);
let gotWear = false, gotDiet = false;
for (let i = 0; i < 70; i++) {
  await p.waitForTimeout(350);
  if (await p.locator('.result').count()) break;
  if (await p.locator('text=putting your plan together').count()) { await p.waitForSelector('.result', { timeout: 90000 }); break; }
  if (await p.locator('input[aria-label="Your email"]').count()) {
    await p.fill('input[aria-label="Your email"]', 'mia@example.com');
    for (let k = 0; k < 4; k++) { const gs = p.locator('.optin-btns'); if (k >= (await gs.count())) break; await gs.nth(k).locator('button').first().click({ timeout: 2000 }).catch(() => {}); }
    await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/email.png` });
  }
  if (!gotWear && await p.locator('text=Do you wear a tracker').count()) {
    await p.click('button.cc:has-text("Garmin")'); await p.waitForTimeout(600);
    await p.screenshot({ path: `${OUT}/wearable.png` }); gotWear = true;
  }
  if (!gotDiet && await p.locator('.tiles.avoid').count()) {
    await p.locator('.tiles').first().locator('.tile:has-text("Vegetarian")').click();
    for (const f of ['Mushrooms', 'Avocado', 'Seafood']) await p.locator(`.tiles.avoid .tile:has-text("${f}")`).click();
    await p.waitForTimeout(500); await p.mouse.move(5, 5);
    await p.screenshot({ path: `${OUT}/diet.png` }); gotDiet = true;
  }
  if (await p.locator('input.text').count() && await p.locator('text=first name').count()) { await p.fill('input.text', 'Mia'); }
  await answerScreen(p, 'none');
}
await p.waitForTimeout(1500);
await p.screenshot({ path: `${OUT}/result.png` });
// one chat question so the coach chat shows an answer
const box = p.locator('textarea, input[placeholder^="Ask"]').first();
if (await box.count()) {
  await box.fill('I eat vegetarian. What should I eat before training?');
  await box.press('Enter');
  await p.waitForTimeout(12000);
  await p.screenshot({ path: `${OUT}/chat.png` });
}
const pass = (await p.locator('.pass').textContent().catch(() => '')) || '';
console.log('done', pass);
const code = (await p.evaluate(() => sessionStorage.getItem('nuvo-resume'))) ?? '';
console.log(code);
await b.close();
