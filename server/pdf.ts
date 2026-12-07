import { chromium, type Browser } from 'playwright-core';
import { existsSync } from 'node:fs';

const CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean) as string[];

let browser: Browser | null = null;
async function getBrowser(): Promise<Browser> {
  if (browser?.isConnected()) return browser;
  const executablePath = CANDIDATES.find((p) => existsSync(p));
  browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' });
  return browser;
}

/** Renders the plan HTML to an A4 PDF. Also reports pages whose content overflows. */
export async function htmlToPdf(html: string): Promise<{ pdf: Buffer; overflow: number[] }> {
  const b = await getBrowser();
  const page = await b.newPage();
  try {
    await page.setContent(html, { waitUntil: 'load' });
    const overflow = await page.evaluate(() =>
      [...document.querySelectorAll('.page')].map((p, i) => ((p as HTMLElement).scrollHeight > (p as HTMLElement).clientHeight + 2 ? i + 1 : 0)).filter(Boolean),
    );
    const pdf = await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true });
    return { pdf: Buffer.from(pdf), overflow };
  } finally {
    await page.close();
  }
}

export async function htmlToPng(html: string, path: string): Promise<void> {
  const b = await getBrowser();
  const page = await b.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 1.5 });
  await page.setContent(html, { waitUntil: 'load' });
  await page.screenshot({ path, fullPage: true });
  await page.close();
}

export async function closeBrowser() {
  await browser?.close();
  browser = null;
}

/** Render with increasing cut levels until both pages fit. Never cuts safety lines. */
export async function renderFitted(render: (cut: number, trackerFront: boolean) => Promise<string>): Promise<{ html: string; pdf: Buffer; cut: number; trackerFront: boolean; overflow: number[] }> {
  let last: { html: string; pdf: Buffer; cut: number; trackerFront: boolean; overflow: number[] } | null = null;
  for (let cut = 0; cut <= 4; cut++) {
    for (const trackerFront of [false, true]) {
      const html = await render(cut, trackerFront);
      const { pdf, overflow } = await htmlToPdf(html);
      last = { html, pdf, cut, trackerFront, overflow };
      if (!overflow.length) return last;
    }
  }
  return last!;
}
