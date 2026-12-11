// Shared by the browser tests: answers whatever question is on screen with a simple, valid choice.
import type { Page } from 'playwright-core';

export async function answerScreen(page: Page, tracker: 'garmin' | 'none' = 'none') {
  if (await page.locator('.cover-screen').count()) { await page.click('.cover-screen .cv-go'); await page.waitForTimeout(400); return; }
  const titleBefore = await page.locator('.qtitle').first().textContent().catch(() => null);
  if (await page.locator('input[aria-label="Your email"]').count()) {
    await page.fill('input[aria-label="Your email"]', 'test@example.com');
    // say yes to each offer; the launch-list row folds away after a beta yes, so count the groups again each time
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
  else if (await page.locator('.slider input[type=range]').count()) for (const r of await page.locator('.slider input[type=range]').all()) { await r.fill('4'); }
  else if (await page.locator('.scale').count()) for (const row of await page.locator('.scale').all()) await row.locator('button').nth(1).click();
  else if (await page.locator('.agedial:not(.numdial)').count()) { await page.click('.agedial .cur .ad-num'); await page.keyboard.press('ArrowUp'); }
  else if (await page.locator('text=These times are right').count()) await page.click('text=These times are right');
  else if (await page.locator('.numdials').count()) { for (const d of await page.locator('.numdial').all()) { await d.focus(); await page.keyboard.press('ArrowDown'); } }
  else if (await page.locator('text=Do you wear a tracker').count()) {
    if (tracker === 'none') await page.click('button:has-text("Skip for now")');
    else { await page.click('button.cc:has-text("Garmin")'); await page.fill('input[placeholder="7"]', '6'); await page.fill('input[placeholder="00"]', '40'); await page.fill('input[placeholder="6000"]', '5400'); }
    return;
  }
  else if (await page.locator('.row.col .chips').count()) for (const row of await page.locator('.row.col .chips').all()) await row.locator('button').nth(1).click();
  else if (await page.locator('input.text').count() && !(await page.locator('.cards, .chips').count())) await page.fill('input.text', 'Mia');
  else if (await page.locator('.consent').count()) await page.locator('.cards button, .chips button').first().click();
  else if (await page.locator('.cards, .chips').count()) {
    const chips = page.locator('.cards, .chips').first().locator('button');
    await chips.nth(1 % (await chips.count())).click();
    // pain is optional now (no None chip)
    await page.waitForTimeout(350);
  } else if (await page.locator('.circles').count()) await page.locator('.circle').nth(3).click();
  await page.waitForTimeout(250);
  // single-choice screens move on by themselves: don't press Continue on the next screen too
  if ((await page.locator('.qtitle').first().textContent().catch(() => null)) !== titleBefore) return;
  const btn = page.locator('footer.nav button.primary');
  if (await btn.count() && (await btn.isEnabled())) await btn.click();
}
