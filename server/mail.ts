// Email the plan PDF from the team's Gmail account (SMTP with a Google app password).
// Set GMAIL_USER and GMAIL_APP_PASSWORD in .env. MAIL_DRY_RUN=1 writes .eml files to data/mail instead of sending.
import nodemailer from 'nodemailer';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { MAIL_IMAGES, planMailHtml, planMailSubject, planMailText, type MailImage, type PlanMailData } from './mail-template';

const USER = process.env.GMAIL_USER || '';
const PASS = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
const DRY = process.env.MAIL_DRY_RUN === '1';
export const MAIL_ENABLED = DRY || (!!USER && !!PASS);

const transport = DRY
  ? nodemailer.createTransport({ streamTransport: true, buffer: true, newline: 'unix' })
  : nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: USER, pass: PASS } });

export const isEmail = (s: unknown): s is string => typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim()) && s.length <= 200;

/** The plan email with the PDF attached. Design and copy live in server/mail-template.ts. */
export async function sendPlanMail(to: string, data: Omit<PlanMailData, 'replyTo'>, pdf: Buffer, dataDir: string): Promise<void> {
  const d: PlanMailData = { ...data, replyTo: USER || 'nuvo@example.com' };
  const keys = Object.keys(MAIL_IMAGES) as MailImage[];
  const info = await transport.sendMail({
    from: { name: 'Nuvo', address: USER || 'nuvo@example.com' },
    to: to.trim(),
    subject: planMailSubject(),
    text: planMailText(d),
    html: planMailHtml(d, (k) => `cid:${k}@nuvo`),
    attachments: [
      { filename: 'Nuvo-plan.pdf', content: pdf, contentType: 'application/pdf' },
      ...keys.map((k) => ({ filename: MAIL_IMAGES[k].split('/').pop(), path: join(process.cwd(), MAIL_IMAGES[k]), cid: `${k}@nuvo` })),
    ],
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
