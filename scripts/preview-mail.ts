// Writes the plan email in its three versions to out/mail/ so you can open them in a browser. Sends nothing.
// npx tsx scripts/preview-mail.ts
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { MAIL_IMAGES, planMailHtml, planMailText, type PlanMailData } from '../server/mail-template';

const out = join(process.cwd(), 'out', 'mail');
mkdirSync(out, { recursive: true });
const src = (k: keyof typeof MAIL_IMAGES) => join(process.cwd(), MAIL_IMAGES[k]);
const base = { name: 'Jonas', betaTaken: 13, betaCap: 50, replyTo: 'team@example.com' };
const versions: Record<string, PlanMailData> = {
  'a-beta-yes': { ...base, betaNo: 13, research: true },
  'b-beta-not-yet': { ...base, betaNo: null, waitlist: true, research: true },
  'c-beta-full': { ...base, betaNo: null, betaTaken: 50, waitlist: true },
  'd-beta-full-no-list': { ...base, betaNo: null, betaTaken: 50 },
};
for (const [k, d] of Object.entries(versions)) {
  writeFileSync(join(out, `${k}.html`), planMailHtml(d, src));
  writeFileSync(join(out, `${k}.txt`), planMailText(d));
}
console.log(`wrote ${Object.keys(versions).length} versions to ${out}`);
