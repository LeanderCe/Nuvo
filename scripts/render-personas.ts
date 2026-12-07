import '../server/env';
import { mkdirSync, writeFileSync } from 'node:fs';
import { buildPlan } from '../src/rules/plan';
import { personas } from '../fixtures/personas';
import { renderPlanHtml } from '../server/template';
import { renderFitted, htmlToPng, closeBrowser } from '../server/pdf';
import { personalisePlan, applyTexts } from '../server/ai';

const useAI = process.argv.includes('--ai');
mkdirSync('out', { recursive: true });
for (const [k, a] of Object.entries(personas)) {
  let plan = buildPlan(a);
  if (useAI) plan = applyTexts(plan, await personalisePlan(plan, a));
  const { html, pdf, overflow, cut } = await renderFitted((c, tf) => renderPlanHtml(plan, { cut: c, trackerFront: tf, sample: k === 'sampleAlex', waitlistUrl: process.env.WAITLIST_URL }));
  writeFileSync(`out/${k}.html`, html);
  console.log(k, 'cut level', cut);
  writeFileSync(`out/${k}.pdf`, pdf);
  await htmlToPng(html, `out/${k}.png`);
  console.log(k, overflow.length ? `OVERFLOW on page ${overflow}` : 'fits', useAI ? `ai:${plan.ai?.fields.join(',')}` : '');
}
await closeBrowser();
