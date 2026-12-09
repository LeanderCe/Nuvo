// Screenshot of the Apple Health code step, with Junction mocked (works offline).
import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome' });
const p = await b.newPage({ viewport: { width: 1180, height: 820 } });
await p.route('**/junction/code', (r) => r.fulfill({ json: { code: 'K7Q2PX' } }));
await p.route('**/junction/status', (r) => r.fulfill({ json: { connected: [], numbers: null } }));
await p.goto(process.env.APP_URL || 'http://localhost:8787/');
await p.click('.consent-tick'); await p.click('button:has-text("Start")'); await p.waitForTimeout(1300);
for (let i = 0; i < 30; i++) {
  await p.waitForTimeout(300);
  if (await p.locator('text=Do you wear a tracker').count()) break;
  if (await p.locator('.yn').count()) for (const row of await p.locator('.yn').all()) await row.locator('button:has-text("No")').click();
  else if (await p.locator('.agedial:not(.numdial)').count()) { await p.click('.agedial .cur .ad-num'); await p.keyboard.press('ArrowUp'); }
  else if (await p.locator('input.text').count() && !(await p.locator('.chips').count())) await p.fill('input.text', 'Mia');
  else if (await p.locator('.chips').count()) await p.locator('.chips').first().locator('button').first().click();
  await p.waitForTimeout(300);
  const btn = p.locator('footer.nav button.primary');
  if (await btn.count() && (await btn.isEnabled())) await btn.click();
}
await p.click('button.chip:has-text("Apple Watch")');
await p.click('button:has-text("Connect Apple Health")');
await p.waitForTimeout(800);
await p.screenshot({ path: 'out/ui/apple.png', fullPage: true });
await b.close();
