// Email the plan PDF from the team's Gmail account (SMTP with a Google app password).
// Set GMAIL_USER and GMAIL_APP_PASSWORD in .env. MAIL_DRY_RUN=1 writes .eml files to data/mail instead of sending.
import nodemailer from 'nodemailer';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const USER = process.env.GMAIL_USER || '';
const PASS = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
const DRY = process.env.MAIL_DRY_RUN === '1';
export const MAIL_ENABLED = DRY || (!!USER && !!PASS);

const transport = DRY
  ? nodemailer.createTransport({ streamTransport: true, buffer: true, newline: 'unix' })
  : nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: USER, pass: PASS } });

export const isEmail = (s: unknown): s is string => typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim()) && s.length <= 200;

export async function sendPlanMail(to: string, name: string | undefined, pdf: Buffer, dataDir: string): Promise<void> {
  const hi = name ? `Hi ${name},` : 'Hi,';
  const text = [
    hi,
    '',
    'here is your 8-week Nuvo plan from Expo Day. It is two pages: print it double-sided or keep it on your phone.',
    '',
    'Nuvo gives general guidance, not medical advice. If you have a health condition or an injury, check with your doctor before you start.',
    '',
    'Did not ask for this email? Just ignore it.',
    '',
    'Fitness, Wellbeing, Nutrition',
    'The Nuvo team',
  ].join('\n');
  const info = await transport.sendMail({
    from: { name: 'Nuvo', address: USER || 'nuvo@example.com' },
    to: to.trim(),
    subject: 'Your Nuvo 8-week plan',
    text,
    attachments: [{ filename: 'Nuvo-plan.pdf', content: pdf, contentType: 'application/pdf' }],
  });
  if (DRY) {
    const dir = join(dataDir, 'mail');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, `${Date.now()}.eml`), (info as unknown as { message: Buffer }).message);
  }
}

/** The wearable sign-in link, for visitors who prefer to open it from their mail on their phone. */
export async function sendLinkMail(to: string, name: string | undefined, device: string, url: string, dataDir: string): Promise<void> {
  const text = [
    name ? `Hi ${name},` : 'Hi,',
    '',
    `open this link on your phone to connect ${device} to Nuvo:`,
    url,
    '',
    'You sign in on the company\'s own page. Nuvo never sees your password.',
    'We read 7 days of sleep, steps and heart rate for your plan and delete the connection at the end of the day.',
    'Please open it within 10 minutes. When you are done, go back to the iPad.',
    '',
    'The Nuvo team',
  ].join('\n');
  const info = await transport.sendMail({ from: { name: 'Nuvo', address: USER || 'nuvo@example.com' }, to: to.trim(), subject: `Connect ${device} to Nuvo`, text });
  if (DRY) {
    const dir = join(dataDir, 'mail');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, `${Date.now()}-link.eml`), (info as unknown as { message: Buffer }).message);
  }
}
