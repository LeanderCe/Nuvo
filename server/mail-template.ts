// The plan email (design chosen by David, 10 Dec 2026): brown header with the Nuvo logo,
// light gray page, a white card with the three coaches, and a beta card that depends on the visitor:
// - said yes to beta: a card that fades from charcoal into the header's brown and ember glow "Beta tester No. N of 50" and what happens next
// - not yet, spots left: a white card with the live spot bar and a "Save my spot" reply button
// - beta full: a short line that the beta is full (first in line if they joined the launch list)
// Below it, one confirmation line for each other yes: launch list (S3) and coach questions (S5) (review 10 Dec).
// Email-safe HTML: tables, inline styles, solid colours behind every gradient, images as cid attachments.
// Preview without sending: npx tsx scripts/preview-mail.ts

export interface PlanMailData {
  name?: string;
  /** visitor's beta number if they said yes, else null */
  betaNo: number | null;
  betaTaken: number;
  betaCap: number;
  /** said yes to the launch list (S3) */
  waitlist?: boolean;
  /** said yes to short coach questions by email (S5) */
  research?: boolean;
  /** address the "Save my spot" button replies to */
  replyTo: string;
}

/** Inline images: key -> file in the repo. */
export const MAIL_IMAGES = {
  logo: 'server/mail-assets/nuvo-logo.png',
  marcus: 'public/coaches/fitness.jpg',
  daniel: 'public/coaches/wellbeing.jpg',
  victoria: 'public/coaches/nutrition.jpg',
} as const;
export type MailImage = keyof typeof MAIL_IMAGES;

const FONT = "font-family:Inter,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;";
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function planMailSubject(): string {
  return 'Your 8-week plan from Marcus, Daniel and Victoria';
}

/** one line per other yes the visitor gave, plus the beta-full note */
function extraLines(d: PlanMailData): string[] {
  const out: string[] = [];
  const full = d.betaNo === null && d.betaTaken >= d.betaCap;
  if (full) out.push(d.waitlist ? 'All beta spots are taken. You are on the launch list, and first in line if a spot opens.' : `All ${d.betaCap} beta spots are taken. Reply "launch" and we tell you when Nuvo opens.`);
  else if (d.waitlist && d.betaNo === null) out.push('You are on the launch list. One email on launch day, nothing else.');
  if (d.research) out.push('You said yes to coach questions: a short question by email, at most twice a month. Your answers decide what Marcus, Daniel and Victoria learn next.');
  return out;
}

export function planMailText(d: PlanMailData): string {
  const lines = [
    d.name ? `Hi ${d.name}, your plan is ready.` : 'Hi, your plan is ready.',
    '',
    'Marcus, Daniel and Victoria made it from your answers at Expo Day. It is attached as a PDF: two pages, eight weeks.',
    'Print it double-sided for the fridge, or keep it on your phone. Week 1 starts whenever you do.',
    '',
    'Marcus, Fitness: your training week, built around the days you have.',
    'Daniel, Wellbeing: your sleep window and a few calm minutes a day.',
    'Victoria, Nutrition: simple plates and a protein goal that fits your meals.',
    '',
  ];
  if (d.betaNo !== null) {
    lines.push(`You are beta tester No. ${d.betaNo} of ${d.betaCap}. What comes next:`,
      '1. A personal email from the founders this month.', '2. A short call with the team, when it suits you.', '3. Your vote on what your coaches learn next.', '');
  } else if (d.betaTaken < d.betaCap) {
    lines.push(`Be one of the first ${d.betaCap} people to try the Nuvo app. ${d.betaTaken} of ${d.betaCap} spots are taken.`,
      'Reply "I\'m in" to this email and the team confirms your spot.', '');
  }
  const extra = extraLines(d);
  if (extra.length) lines.push(...extra, '');
  lines.push(
    'Nuvo gives general guidance, not medical advice. If you have a health condition or an injury, check with your doctor before you start.',
    '',
    'You got this email because you asked for your plan at the Nuvo stand. Reply "stop" and we delete your address.',
    '',
    'A team in your corner, every day.',
    'Built by David, Joshua, Yannick, Julian and Leander, students at CODE University Berlin.',
  );
  return lines.join('\n');
}

export function planMailHtml(d: PlanMailData, src: (img: MailImage) => string): string {
  const hi = d.name ? `Hi ${esc(d.name)}, your plan is ready.` : 'Hi, your plan is ready.';
  const coach = (img: MailImage, name: string, area: string, col: string, line: string) => `
<tr><td style="padding:9px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td width="62" valign="middle"><img src="${src(img)}" width="48" height="48" alt="${name}" style="display:block;border-radius:24px;border:2px solid ${col}"></td>
<td valign="middle" style="${FONT}font-size:15px;line-height:21px;color:#232220"><b>${name}</b> <span style="color:#87837e">&middot; ${area}</span><br><span style="color:#5c5955">${line}</span></td></tr></table></td></tr>`;

  let beta = '';
  if (d.betaNo !== null) {
    beta = `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:22px"><tr><td bgcolor="#2a211c" style="background:#2a211c;background-image:radial-gradient(120% 95% at 50% 125%,#8a4b2a 0%,rgba(36,23,15,0) 70%),linear-gradient(180deg,#262524 0%,#24170f 100%);border-radius:22px;padding:24px 26px;${FONT}color:#f4f2ef">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:14px"><tr>
<td width="22" height="3" bgcolor="#e8956b" style="font-size:0;line-height:0">&nbsp;</td><td width="22" height="3" bgcolor="#9fb4d6" style="font-size:0;line-height:0">&nbsp;</td><td width="22" height="3" bgcolor="#a9c08f" style="font-size:0;line-height:0">&nbsp;</td></tr></table>
<div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#d2a382">Beta tester</div>
<div style="font-size:44px;line-height:52px;font-weight:700;letter-spacing:-1px;color:#f4f2ef;margin:6px 0 4px">No. ${d.betaNo} <span style="font-size:20px;font-weight:500;color:#d2a382">of ${d.betaCap}</span></div>
<div style="font-size:15px;line-height:22px;color:#dcd8d3">You are one of the first ${d.betaCap} people to try the Nuvo app. Here is what comes next:</div>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:12px;${FONT}font-size:15px;line-height:22px">
<tr><td valign="top" style="padding:3px 12px 3px 0;color:#e8956b;font-weight:700">1</td><td style="padding:3px 0;color:#f4f2ef">A personal email from the founders this month.</td></tr>
<tr><td valign="top" style="padding:3px 12px 3px 0;color:#9fb4d6;font-weight:700">2</td><td style="padding:3px 0;color:#f4f2ef">A short call with the team, when it suits you.</td></tr>
<tr><td valign="top" style="padding:3px 12px 3px 0;color:#a9c08f;font-weight:700">3</td><td style="padding:3px 0;color:#f4f2ef">Your vote on what your coaches learn next.</td></tr></table></td></tr></table>`;
  } else if (d.betaTaken < d.betaCap) {
    const pct = Math.max(4, Math.min(96, Math.round((d.betaTaken / d.betaCap) * 100)));
    const left = d.betaCap - d.betaTaken;
    const href = `mailto:${encodeURIComponent(d.replyTo)}?subject=${encodeURIComponent('Save my Nuvo beta spot')}&body=${encodeURIComponent("I'm in.")}`;
    beta = `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:22px"><tr><td bgcolor="#ffffff" style="background:#ffffff;border:1px solid #e8e6e3;border-radius:22px;padding:24px 26px;${FONT}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="${FONT}font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#6b4630">Beta</td>
<td align="right" style="${FONT}font-size:13px;color:#87837e"><b style="color:#232220">${d.betaTaken}</b> of ${d.betaCap} spots taken</td></tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:10px 0 16px"><tr>
<td width="${pct}%" height="6" bgcolor="#8a5a3c" style="background:#8a5a3c;background-image:linear-gradient(90deg,#f0b48f,#6b4630);border-radius:6px 0 0 6px;font-size:0;line-height:0">&nbsp;</td>
<td height="6" bgcolor="#e2dfdb" style="background:#e2dfdb;border-radius:0 6px 6px 0;font-size:0;line-height:0">&nbsp;</td></tr></table>
<div style="font-size:22px;line-height:28px;font-weight:600;color:#232220">Be one of the first ${d.betaCap} people to try the Nuvo app.</div>
<div style="font-size:15px;line-height:22px;color:#5c5955;margin:8px 0 18px">Before anyone else. A personal email from the founders, a call with the team, and a vote on the next coach feature.${left <= 10 ? ` Only ${left} left.` : ''}</div>
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#232220" style="background:#232220;border-radius:999px">
<a href="${href}" style="display:inline-block;padding:14px 28px;${FONT}font-size:16px;font-weight:600;color:#f4f2ef;text-decoration:none">Save my spot</a></td></tr></table>
<div style="font-size:13px;color:#87837e;margin-top:10px">Opens a reply. Press send and the team confirms your spot.</div></td></tr></table>`;
  }

  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${planMailSubject()}</title></head>
<body style="margin:0;padding:0;background:#ecebe9">
<div style="display:none;max-height:0;overflow:hidden">Two pages, eight weeks, made from your answers at Expo Day.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ecebe9" style="background:#ecebe9"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px">
<tr><td bgcolor="#24170f" style="background:#24170f;background-image:radial-gradient(120% 90% at 50% 125%,#8a4b2a 0%,#24170f 70%);border-radius:26px 26px 0 0;padding:34px 34px 30px;${FONT}">
<img src="${src('logo')}" width="120" alt="Nuvo" style="display:block;width:120px;height:auto">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:14px"><tr>
<td width="40" height="3" bgcolor="#e8956b" style="font-size:0;line-height:0">&nbsp;</td><td width="40" height="3" bgcolor="#9fb4d6" style="font-size:0;line-height:0">&nbsp;</td><td width="40" height="3" bgcolor="#a9c08f" style="font-size:0;line-height:0">&nbsp;</td></tr></table>
<div style="color:#f6efe6;font-size:30px;line-height:36px;font-weight:600;margin-top:26px">${hi}</div>
<div style="color:#d9c6b4;font-size:16px;line-height:24px;margin-top:10px">Marcus, Daniel and Victoria made it from your answers at Expo Day. It is attached as a PDF: two pages, eight weeks.</div></td></tr>
<tr><td bgcolor="#f7f6f4" style="background:#f7f6f4;border-radius:0 0 26px 26px;padding:26px 34px 34px;${FONT}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#ffffff" style="background:#ffffff;border:1px solid #e8e6e3;border-radius:22px;padding:14px 22px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${coach('marcus', 'Marcus', 'Fitness', '#e8956b', 'Your training week, built around the days you have.')}${coach('daniel', 'Daniel', 'Wellbeing', '#9fb4d6', 'Your sleep window and a few calm minutes a day.')}${coach('victoria', 'Victoria', 'Nutrition', '#a9c08f', 'Simple plates and a protein goal that fits your meals.')}</table></td></tr></table>
<div style="font-size:15px;line-height:22px;color:#5c5955;margin:20px 4px 0">Print it double-sided for the fridge, or keep it on your phone. Week 1 starts whenever you do.</div>
${beta}${extraLines(d).map((t) => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:14px"><tr><td width="22" valign="top" style="${FONT}font-size:15px;line-height:22px;color:#6b4630;font-weight:700;padding:0 0 0 4px">&#10003;</td><td style="${FONT}font-size:15px;line-height:22px;color:#232220">${esc(t)}</td></tr></table>`).join('')}
<div style="font-size:13px;line-height:20px;color:#87837e;margin:26px 4px 0;border-top:1px solid #e2dfdb;padding-top:18px">Nuvo gives general guidance, not medical advice. If you have a health condition or an injury, check with your doctor before you start.<br><br>
You got this email because you asked for your plan at the Nuvo stand. Reply "stop" and we delete your address.<br><br>
<b style="color:#232220">A team in your corner, every day.</b><br>Built by David, Joshua, Yannick, Julian and Leander, students at CODE University Berlin.</div></td></tr>
</table></td></tr></table></body></html>`;
}
