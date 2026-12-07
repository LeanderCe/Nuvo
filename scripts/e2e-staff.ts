// Opens the staff page, logs in with the PIN and takes a screenshot.
import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome' });
const p = await b.newPage({ viewport: { width: 1100, height: 800 } });
const errors: string[] = [];
p.on('pageerror', (e) => errors.push(e.message));
await p.goto((process.env.APP_URL || 'http://localhost:8787') + '/staff');
await p.fill('#pin', '0000'); await p.click('text=Open'); await p.waitForTimeout(500);
console.log('wrong pin message:', await p.textContent('#err'));
await p.fill('#pin', process.env.STAFF_PIN || '2580'); await p.click('text=Open'); await p.waitForTimeout(800);
console.log('rows:', await p.locator('#rows tr').count());
await p.screenshot({ path: 'out/ui/staff.png', fullPage: true });
console.log('errors:', errors);
await b.close();
