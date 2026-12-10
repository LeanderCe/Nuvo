// Poster screenshots, made on the Mac so the emojis are Apple's.
// Needs the server running (npm start). Then: npm run screenshots
// Writes out/screenshots/: one overview image (3 steps) and each screen on its own, iPad size, 2x sharp.
import { chromium, type Page } from 'playwright-core';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { answerScreen } from './lib/answer';

const BASE = process.env.APP_URL || 'http://localhost:8787/';
const OUT = 'out/screenshots';
mkdirSync(OUT, { recursive: true });
const chrome = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium']
  .find((p) => p && existsSync(p));
const browser = await chromium.launch(chrome ? { executablePath: chrome } : { channel: 'chrome' });
const ipad = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 });

async function shot(p: Page, name: string) { await p.mouse.move(2, 2); await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/${name}` }); console.log('saved', name); }

// 1. walk through once, stop for the two screens we want
await ipad.goto(BASE);
await ipad.click('.consent-tick'); await ipad.click('button:has-text("Start")'); await ipad.waitForTimeout(1300);
let wear = false, diet = false;
for (let i = 0; i < 80; i++) {
  await ipad.waitForTimeout(350);
  if (await ipad.locator('.result').count()) break;
  if (await ipad.locator('text=putting your plan together').count()) { await ipad.waitForSelector('.result', { timeout: 120000 }); break; }
  if (await ipad.locator('input[aria-label="Your email"]').count()) {
    await ipad.fill('input[aria-label="Your email"]', 'mia@example.com');
    // say yes to each offer; the launch-list row folds away after a beta yes, so count the groups again each time
    for (let k = 0; k < 4; k++) { const gs = ipad.locator('.optin-btns'); if (k >= (await gs.count())) break; await gs.nth(k).locator('button').first().click({ timeout: 2000 }).catch(() => {}); }
  }
  if (!wear && (await ipad.locator('text=Do you wear a tracker').count())) {
    await ipad.click('button.cc:has-text("Garmin")');
    await shot(ipad, 'Nuvo-1-wearable.png'); wear = true;
  }
  if (!diet && (await ipad.locator('.tiles.avoid').count())) {
    await ipad.locator('.tiles').first().locator('.tile:has-text("Vegetarian")').click();
    for (const f of ['Seafood', 'Mushrooms', 'Avocado']) await ipad.locator(`.tiles.avoid .tile:has-text("${f}")`).click();
    await shot(ipad, 'Nuvo-2-questions.png'); diet = true;
  }
  await answerScreen(ipad, 'none');
}
await ipad.waitForTimeout(2500);
await shot(ipad, 'Nuvo-4-plan-and-coach-chat.png');

// 2. the printed plan, page 1 and 2, from the same visitor
const code = JSON.parse((await ipad.evaluate(() => sessionStorage.getItem('nuvo.resume.all'))) || '{}').pass as string;
if (!code) throw new Error('Could not read the visitor code from the page');
const plan = await browser.newPage({ viewport: { width: 900, height: 1300 }, deviceScaleFactor: 2.5 });
await plan.goto(`${BASE}api/session/${code}/plan.html`);
await plan.waitForTimeout(800);
const pages = plan.locator('.page');
for (let n = 0; n < Math.min(2, await pages.count()); n++) {
  await pages.nth(n).screenshot({ path: `${OUT}/Nuvo-3-plan-page-${n + 1}.png` });
  console.log('saved', `Nuvo-3-plan-page-${n + 1}.png`);
}

// 3. overview: three steps side by side
const img = (f: string) => `data:image/png;base64,${readFileSync(`${OUT}/${f}`).toString('base64')}`;
const over = await browser.newPage({ viewport: { width: 2130, height: 700 }, deviceScaleFactor: 2 });
await over.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;background:#F8F2EA;font-family:Inter,-apple-system,system-ui,sans-serif;color:#2B211B}
.row{display:flex;gap:36px;padding:46px;align-items:flex-start}
.col{display:flex;flex-direction:column;gap:20px}
img{height:550px;border-radius:14px;border:1.5px solid #E1D5C7;display:block}
.l{display:flex;gap:14px;align-items:flex-start}.n{width:30px;height:30px;border-radius:50%;background:#2B211B;color:#F8F2EA;display:grid;place-items:center;font-weight:600;font-size:16px;flex:none}
b{font-size:22px;font-weight:600;display:block}span{font-size:15px;color:#786456;white-space:nowrap}
</style></head><body><div class="row">
<div class="col"><img src="${img('Nuvo-1-wearable.png')}"><div class="l"><div class="n">1</div><div><b>Connect your wearable</b><span>Sleep, steps and heart rate, or type three numbers.</span></div></div></div>
<div class="col"><img src="${img('Nuvo-2-questions.png')}"><div class="l"><div class="n">2</div><div><b>Answer short questions</b><span>Fitness, Nutrition, Wellbeing: one iPad each.</span></div></div></div>
<div class="col"><img src="${img('Nuvo-3-plan-page-1.png')}"><div class="l"><div class="n">3</div><div><b>Take home your 8-week plan</b><span>Printed and emailed. Then ask Marcus, Victoria and Daniel.</span></div></div></div>
</div></body></html>`);
await over.waitForTimeout(500);
const box = await over.locator('.row').boundingBox();
await over.screenshot({ path: `${OUT}/Nuvo-prototype-overview.png`, clip: { x: 0, y: 0, width: Math.ceil(box!.width), height: Math.ceil(box!.height) } });
console.log('saved Nuvo-prototype-overview.png');
await browser.close();
console.log(`\nAll files are in ${OUT}. Open the folder with: open ${OUT}\n`);
