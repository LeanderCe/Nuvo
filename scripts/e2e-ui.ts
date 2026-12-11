// Clicks through the whole visitor flow in a real browser and takes screenshots.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const URL = process.env.APP_URL || 'http://localhost:8787/';
mkdirSync('out/ui', { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome' });
const page = await browser.newPage({ viewport: { width: Number(process.env.W || 1180), height: Number(process.env.H || 820) }, deviceScaleFactor: Number(process.env.DPR || 1) });
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(URL);
await page.screenshot({ path: 'out/ui/00-start.png' });
if (await page.locator('input[placeholder="123"]').count()) await page.fill('input[placeholder="123"]', process.env.PASS || '777');
await page.click('.consent-tick'); await page.click('button:has-text("Start")'); await page.waitForTimeout(1300);
const seen: string[] = [];
let skipped = 0;
for (let step = 0; step < 70; step++) {
  await page.waitForTimeout(250);
  if (await page.locator('.result').count()) break;
  if (await page.locator('text=Please go to').count()) { console.log('handover reached'); await page.screenshot({ path: 'out/ui/handover.png' }); await browser.close(); console.log('screens:', seen.length, 'errors:', errors); process.exit(0); }
  if (await page.locator('text=putting your plan together').count()) { try { await page.waitForSelector('.result', { timeout: 60000 }); } catch { await page.screenshot({ path: 'out/ui/fail.png' }); console.log('errors', errors); throw new Error('no result'); } break; }
  const title = (await page.locator('.qtitle, .hero, .cv-hero').first().textContent().catch(() => '')) ?? '';
  seen.push(title.trim());
  await page.screenshot({ path: `out/ui/${String(step + 1).padStart(2, '0')}.png` });
  // cover screen before a coach's part: just continue
  if (await page.locator('.cover-screen').count()) { await page.click('.cover-screen .cv-go'); continue; }
  // SKIP=3 skips every third question that has a Skip button
  if (process.env.SKIP && step % Number(process.env.SKIP) === 0 && (await page.locator('button.skip').count())) { await page.click('button.skip'); skipped++; continue; }
  if (await page.locator('input[aria-label="Your email"]').count()) {
    await page.fill('input[aria-label="Your email"]', 'test@example.com');
    for (let k = 0; k < 4; k++) { const gs = page.locator('.optin-btns'); if (k >= (await gs.count())) break; await gs.nth(k).locator('button').first().click({ timeout: 2000 }).catch(() => {}); }
  }
  else if (await page.locator('.stepslider').count()) await page.locator('.stepslider-ticks button').nth(1).click();
  else if (await page.locator('.tiles.avoid').count()) await page.locator('.tiles.avoid .tile:has-text("Mushrooms")').click();
  else if (await page.locator('.tiles').count()) await page.locator('.tiles').first().locator('.tile').nth(1).click();
  else if (await page.locator('.yn').count()) for (const row of await page.locator('.yn').all()) await row.locator('button:has-text("No")').click();
  else if (await page.locator('.nt-strip').count()) { const b = (await page.locator('.nt-strip').boundingBox())!; await page.mouse.click(b.x + b.width * 0.5, b.y + b.height / 2); }
  else if (await page.locator('.prows').count()) for (const row of await page.locator('.prow').all()) await row.locator('.prow-opt').nth(2).click();
  else if (await page.locator('.sf').count()) { for (let g = 0; g < 12 && !(await page.locator('footer.nav button.primary').isEnabled().catch(() => false)); g++) { await page.locator('.sf-opt').nth(1).click(); await page.waitForTimeout(650); } }
  else if (await page.locator('.moons').count()) { for (let g = 0; g < 20 && !(await page.locator('footer.nav button.primary').isEnabled().catch(() => false)); g++) { await page.locator('.mc-opt, .mc-num').nth(1).click(); await page.waitForTimeout(600); } }
  else if (await page.locator('.rlist').count()) for (const r of await page.locator('.rlist .roller').all()) { const b = (await r.boundingBox())!; await page.mouse.click(b.x + b.width * 0.3, b.y + b.height / 2); await page.waitForTimeout(120); }
  else if (await page.locator('.slider input[type=range]').count()) for (const r of await page.locator('.slider input[type=range]').all()) await r.fill('4');
  else if (await page.locator('.scale').count()) for (const row of await page.locator('.scale').all()) await row.locator('button').nth(1).click();
  else if (await page.locator('.agedial:not(.numdial)').count()) { await page.click('.agedial .cur .ad-num'); await page.keyboard.press('ArrowUp'); }
  else if (await page.locator('text=These times are right').count()) await page.click('text=These times are right');
  else if (await page.locator('.numdials').count()) { for (const d of await page.locator('.numdial').all()) { await d.focus(); await page.keyboard.press('ArrowDown'); } }
  else if (await page.locator('text=Do you wear a tracker').count() && process.env.TRACKER === 'none') { await page.click('button.cc:has-text("None")'); await page.screenshot({ path: `out/ui/${String(step + 1).padStart(2, '0')}b.png` }); }
  else if (await page.locator('text=Do you wear a tracker').count()) { await page.click('button.cc:has-text("Garmin")'); await page.fill('input[placeholder="7"]', '6'); await page.fill('input[placeholder="00"]', '40'); await page.fill('input[placeholder="6000"]', '5400'); await page.screenshot({ path: `out/ui/${String(step + 1).padStart(2, '0')}b.png` }); }
  else if (await page.locator('.row.col .chips').count()) for (const row of await page.locator('.row.col .chips').all()) await row.locator('button').nth(1).click();
  else if (await page.locator('input.text').count() && !(await page.locator('.cards, .chips').count())) await page.fill('input.text', 'Mia');
  else if (await page.locator('text=Your plan is ready').count()) { /* signup: leave unticked */ }
  else if (await page.locator('.cards, .chips').count()) {
    const chips = page.locator('.cards, .chips').first().locator('button');
    await chips.nth(Number(process.env.PICK ?? 0) % (await chips.count())).click();
    // pain is optional now (no None chip)
    await page.waitForTimeout(350);
    if (await page.locator('text=Continue').isEnabled().catch(() => false)) { /* may already have auto-advanced */ }
  } else if (await page.locator('.circles').count()) await page.locator('.circle').nth(3).click();
  await page.waitForTimeout(300);
  // single-choice screens move on by themselves: don't press Continue on the next screen too
  if (((await page.locator('.qtitle, .hero, .cv-hero').first().textContent().catch(() => '')) ?? '').trim() !== title.trim()) continue;
  const btn = page.locator('footer.nav button.primary');
  if (await btn.count() && (await btn.isEnabled())) await btn.click();
}
await page.waitForTimeout(9000);
await page.screenshot({ path: 'out/ui/99-result.png' });
const hasChat = (await page.locator('.composer input').count()) > 0;
console.log(hasChat ? 'result with chat' : 'sample plan (no chat, as intended)');
if (hasChat) {
await page.fill('.composer input', 'What should I eat before my first session?');
await page.click('.composer button');
await page.waitForTimeout(1500);
await page.screenshot({ path: 'out/ui/99-typing.png' });
await page.waitForTimeout(9000);
await page.screenshot({ path: 'out/ui/99-result-chat.png' });
if (process.env.CHAT2) {
  await page.fill('.composer input', process.env.CHAT2);
  await page.click('.composer button');
  await page.waitForTimeout(9000);
  await page.screenshot({ path: 'out/ui/99-result-chat2.png' });
}
}
if (process.env.RELOAD) {
  await page.reload();
  await page.waitForTimeout(3000);
  console.log('after reload, result still shown:', (await page.locator('.result').count()) > 0, '| chat messages:', await page.locator('.cmsg, .bubble.me').count());
}
if (process.env.GOODBYE !== '0' && (await page.locator('button:has-text("Finish")').count())) {
  console.log('delivery line:', (await page.locator('.delivered').textContent().catch(() => '')) || 'none');
  await page.click('button:has-text("Finish")');
  await page.waitForTimeout(400);
  console.log('thanks screen:', (await page.locator('text=Enjoy your plan').count()) > 0);
}
console.log('skipped questions:', skipped);
console.log('screens:', seen.length, seen.join(' | '));
console.log('errors:', errors);
await browser.close();
