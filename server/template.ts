// Printable 2-page A4 plan. Design follows input/plan-sample-jonas.html.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import QRCode from 'qrcode';
import type { PlanData, Session } from '../src/types';
import { toMin } from '../src/rules/wellbeing';

const FONTS = readFileSync(join(process.cwd(), 'server/fonts.css'), 'utf8');
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const CSS = `
@page { size: A4; margin: 0; }
:root{--ink:#3B2A20;--brown:#6B4630;--muted:#85705F;--rule:#E4D8C9;--cream:#F3EBE1;--fit:#E8956B;--well:#9FB4D6;--food:#A9C08F;--tan:#E3CDB1}
*{box-sizing:border-box;margin:0;padding:0}
html,body{font-family:"Inter",sans-serif;color:var(--ink);font-size:9.6pt;line-height:1.4;font-feature-settings:"tnum" 1,"cv11" 1;-webkit-print-color-adjust:exact;print-color-adjust:exact;background:#fff}
.page{width:210mm;height:297mm;padding:11mm 14mm 9mm;position:relative;overflow:hidden;page-break-after:always;display:flex;flex-direction:column}
.page:last-child{page-break-after:auto}
.muted{color:var(--muted)} .sm{font-size:8.6pt;line-height:1.36} b{font-weight:600}
.mast{display:flex;justify-content:space-between;align-items:center}
.brand{display:flex;align-items:center;gap:2.6mm}.brand svg{width:11mm;height:11mm}
.brand span{font-size:17pt;font-weight:700;letter-spacing:-.03em;color:var(--brown)}
.mast .meta{text-align:right;font-size:8.6pt;color:var(--muted);line-height:1.4}
.title{font-size:22pt;font-weight:600;letter-spacing:-.025em;line-height:1.12;margin-top:6mm}
.quote{font-family:"Fraunces",serif;font-style:italic;font-size:12.5pt;line-height:1.35;color:var(--brown);margin-top:2.6mm;max-width:160mm}
.goals{margin-top:2.2mm;color:var(--muted);max-width:170mm}
.check{background:var(--cream);border:.35mm solid var(--rule);border-radius:3mm;margin-top:5mm;padding:4mm 5mm 4.2mm}
.check h3{font-size:10.5pt;font-weight:600;margin-bottom:2.6mm}
.check .cols{display:grid;grid-template-columns:repeat(3,1fr);gap:8mm}
.check .k{font-weight:600}
.check .nums{display:flex;gap:5mm;margin:1.2mm 0 1mm;align-items:baseline}
.check .nums div{font-size:8.4pt;color:var(--muted)}
.check .nums strong{display:block;font-size:14pt;font-weight:600;color:var(--ink);letter-spacing:-.01em;line-height:1.15}
.line{display:inline-block;width:14mm;border-bottom:.35mm solid var(--ink);height:5.2mm}
.watch{margin-top:2.4mm;font-size:8.4pt;color:var(--muted)}
.sec{display:grid;grid-template-columns:8mm 1fr;margin-top:3.4mm;border-radius:3mm;padding:3.4mm 5mm 3.6mm 4mm;border:.35mm solid var(--rule)}
.sec.fit{background:#FDF5F0;border-color:#F0C9B3}.sec.well{background:#F4F7FC;border-color:#CAD7EB}.sec.food{background:#F5F8F0;border-color:#D0DEC0}
.sec .dot{width:5.2mm;height:5.2mm;border-radius:50%;margin-top:1.4mm}
.sec h2{font-size:14.5pt;font-weight:600;letter-spacing:-.015em;line-height:1.2}
.sec .why{color:var(--muted);margin-top:.8mm;max-width:165mm}
.body{grid-column:2}
table.ex{width:100%;border-collapse:collapse}
table.ex caption{text-align:left;font-weight:600;font-size:10pt;padding-bottom:1.2mm}
table.ex caption span{font-weight:400;color:var(--muted);font-size:8.4pt;margin-left:1.6mm}
table.ex td{padding:1.15mm 0;border-top:.25mm solid rgba(59,42,32,.12);vertical-align:top}
table.ex td.sr{text-align:right;white-space:nowrap;font-weight:600;padding-left:3mm}
table.ex .cue{display:block;color:var(--muted);font-size:8.1pt;line-height:1.25;margin-top:.2mm}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:4mm 8mm}
.grid3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:4mm 6mm}
.compact table.ex td{padding:.8mm 0;font-size:8.6pt}
.two{display:grid;grid-template-columns:1fr 1fr;gap:8mm}
.three{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6mm}
.three h4,.two h4{font-size:9.6pt;font-weight:600;margin-bottom:.8mm}
.rule-top{border-top:.35mm solid var(--ink);padding-top:2.2mm}
.week{display:grid;grid-template-columns:repeat(7,1fr);gap:1.6mm;margin:0 0 3mm}
.week div{border:.3mm solid #F0C9B3;border-radius:1.6mm;padding:1mm 1.4mm;font-size:8pt;background:#fff;min-height:9mm}
.week div b{display:block;font-size:7.6pt;color:var(--muted);font-weight:500}
.week div.on{background:#FBE3D6;border-color:#E8956B}
ul.plain{list-style:none} ul.plain li{padding:1mm 0;border-top:.25mm solid rgba(59,42,32,.12)} ul.plain li:first-child{border-top:none;padding-top:0}
.qr{width:16mm;height:16mm;flex:none}.qr svg{width:100%;height:100%;display:block}
.qrph{width:15mm;height:15mm;flex:none;border:.3mm dashed #B8A58F;border-radius:1mm;display:flex;align-items:center;justify-content:center;text-align:center;font-size:7pt;color:var(--muted);line-height:1.15}
.big{font-size:16pt;font-weight:600;letter-spacing:-.02em;line-height:1.1}.big span{font-size:9pt;font-weight:400;color:var(--muted);letter-spacing:0}
.safety{margin-top:3mm;border:.35mm solid #D9B8A0;background:#FFF8F2;border-radius:2.4mm;padding:2.4mm 4mm;font-size:8.6pt}
.safety p+p{margin-top:1mm}
.tracker{display:grid;grid-template-columns:repeat(8,1fr);gap:2mm;margin-top:2.4mm}
.tracker .wk{font-size:8pt;color:var(--muted);margin-bottom:1mm}.tracker .boxes{display:flex;gap:.9mm}
.tracker .boxes i{width:3.2mm;height:3.2mm;border:.3mm solid #B8A58F;border-radius:.6mm;display:block}
.foot{margin-top:auto;padding-top:2.2mm;border-top:.25mm solid var(--rule);display:flex;gap:6mm;align-items:center;justify-content:space-between}
.foot p{font-size:7.9pt;color:var(--muted);line-height:1.4}
.badge{position:absolute;top:4.5mm;left:14mm;font-size:7.4pt;color:#A0522D}
`;

const LOGO = `<svg viewBox="0 0 100 100" role="img" aria-label="Nuvo"><circle cx="22" cy="32" r="9" fill="#E8956B"/><circle cx="50" cy="30" r="9.5" fill="#9FB4D6"/><circle cx="78" cy="32" r="9" fill="#A9C08F"/><circle cx="50" cy="52" r="13" fill="#6B4630" stroke="#FFFFFF" stroke-width="3"/><path d="M28 100 V90 A22 22 0 0 1 72 90 V100 Z" fill="#6B4630"/></svg>`;

async function qr(url: string): Promise<string> {
  return QRCode.toString(url, { type: 'svg', margin: 0, color: { dark: '#3B2A20', light: '#0000' } });
}

function sessionTable(s: Session, cues: boolean, maxEx = 6, shortDose = false): string {
  const rows = s.exercises
    .slice(0, maxEx)
    .map((e) => `<tr><td>${esc(e.name)}${cues && e.cue ? `<span class="cue">${esc(e.cue)}</span>` : ''}</td><td class="sr">${esc(shortDose ? e.dose.replace(' each side', '/side') : e.dose)}</td></tr>`)
    .join('');
  return `<table class="ex"><caption>${esc(s.title)}<span>about ${s.minutes} min${s.format ? ' · circuit' : ''}</span></caption>${rows}</table>`;
}

function sleepBarSvg(plan: PlanData): string {
  // axis from 05:00 to 05:00 next day
  const start = 5 * 60;
  const x = (t: string) => 12 + (((toMin(t) - start + 1440) % 1440) / 1440) * 616;
  const pts = plan.wellbeing.sleepBar;
  const wake = pts.find((p) => p.kind === 'wake')!;
  const lo = pts.find((p) => p.kind === 'lights_out')!;
  const caf = pts.find((p) => p.kind === 'caffeine')!;
  const xw = x(wake.time), xl = x(lo.time);
  let s = `<svg viewBox="0 0 640 60" width="100%" font-family="Inter" xmlns="http://www.w3.org/2000/svg"><line x1="12" y1="30" x2="628" y2="30" stroke="#CDBBA6" stroke-width="1.4"/>`;
  // sleep segments
  if (xl > xw) {
    s += `<line x1="${xl}" y1="30" x2="628" y2="30" stroke="#9FB4D6" stroke-width="7" stroke-linecap="round"/><line x1="12" y1="30" x2="${xw}" y2="30" stroke="#9FB4D6" stroke-width="7" stroke-linecap="round"/>`;
  } else {
    s += `<line x1="${xl}" y1="30" x2="${xw}" y2="30" stroke="#9FB4D6" stroke-width="7" stroke-linecap="round"/>`;
  }
  s += `<line x1="${xw}" y1="30" x2="${Math.min(628, xw + 8)}" y2="30" stroke="#E8B04A" stroke-width="7"/>`;
  s += `<line x1="${x(caf.time)}" y1="24" x2="${x(caf.time)}" y2="36" stroke="#C08552" stroke-width="2"/>`;
  const sorted = [...pts].sort((a, b) => x(a.time) - x(b.time));
  sorted.forEach((p, i) => {
    const px = x(p.time);
    const anchor = px < 70 ? 'start' : px > 570 ? 'end' : i === sorted.length - 1 ? 'start' : i === sorted.length - 2 && x(sorted[i + 1].time) - px < 60 ? 'end' : 'middle';
    const dx = anchor === 'end' ? -4 : anchor === 'start' && i === sorted.length - 1 ? 4 : 0;
    s += `<circle cx="${px}" cy="30" r="4.2" fill="#FFFFFF" stroke="#3B2A20" stroke-width="1.6"/><text x="${px + dx}" y="18" text-anchor="${anchor}" font-size="12.5" font-weight="600" fill="#3B2A20">${p.time}</text><text x="${px + dx}" y="52" text-anchor="${anchor}" font-size="11" fill="#85705F">${esc(p.label)}</text>`;
  });
  return s + '</svg>';
}

function plateSvg(): string {
  return `<svg viewBox="0 0 100 100" width="100%"><circle cx="50" cy="50" r="49" fill="none" stroke="#E4D8C9" stroke-width="1"/><path d="M50,50 L50.00,4.00 A46,46 0 0 1 50.00,96.00 Z" fill="#A9C08F" stroke="#fff" stroke-width="1.6"/><path d="M50,50 L4.00,50.00 A46,46 0 0 1 50.00,4.00 Z" fill="#E3CDB1" stroke="#fff" stroke-width="1.6"/><path d="M50,50 L50.00,96.00 A46,46 0 0 1 4.00,50.00 Z" fill="#C08552" stroke="#fff" stroke-width="1.6"/></svg>`;
}

export interface RenderOpts {
  /** 0 = full. Higher levels cut content in the spec's cut order until the sheet fits. */
  cut?: number;
  /** put the session tracker on the front page instead of the back */
  trackerFront?: boolean;
  sample?: boolean;
  waitlistUrl?: string;
  dateLabel?: string;
  /** on-screen preview: grey background, pages as cards, scaled to the frame width */
  preview?: boolean;
}

export async function renderPlanHtml(plan: PlanData, opts: RenderOpts = {}): Promise<string> {
  const f = plan.fitness;
  const w = plan.wellbeing;
  const n = plan.nutrition;
  const name = plan.person.name;
  const strength = f.sessions.filter((s) => s.kind === 'strength');
  const others = f.sessions.filter((s) => s.kind !== 'strength');
  const totalEx = strength.reduce((s, x) => s + x.exercises.length, 0);
  const cut = opts.cut ?? 0;
  const cues = f.showCues && totalEx <= 12 && cut < 1;
  const maxEx = cut >= 3 ? 4 : cut >= 2 ? 5 : 6;
  const shortDose = cut >= 1 || strength.length >= 3;
  const nExamples = cut >= 2 ? 1 : 2;
  const cols = strength.length >= 3 ? 3 : 2;
  const compact = strength.length >= 3 || totalEx > 12;

  const start = new Date();
  const end = new Date(Date.now() + 8 * 7 * 864e5);
  const fmtD = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });

  const sighingQr = await qr('https://pmc.ncbi.nlm.nih.gov/articles/PMC9873947/');
  const waitQr = opts.waitlistUrl ? await qr(opts.waitlistUrl) : '';

  const numbers = plan.numbersToBeat
    .map(
      (x) => `<div><div class="k">${esc(x.label)}</div><div class="nums">${x.now ? `<div>Now<strong>${esc(x.now)}</strong></div>` : `<div>This week<strong><span class="line"></span></strong></div>`}${x.goal ? `<div>Goal<strong>${esc(x.goal)}</strong></div>` : ''}<div>Week 8<strong><span class="line"></span></strong></div></div><p class="sm muted">${esc(x.how)}</p></div>`,
    )
    .join('');

  const weekStrip = f.orderText
    ? `<p style="margin-bottom:3mm">${esc(f.orderText)}</p>`
    : `<div class="week">${f.week
        .map((d) => {
          const s = f.sessions.find((x) => x.id === d.session);
          return `<div class="${s ? 'on' : ''}"><b>${d.day}</b>${s ? esc(s.title.replace(/ \(.*\)/, '')) : 'Rest'}</div>`;
        })
        .join('')}</div>`;

  const otherLines = others.map((s) => `<b>${esc(s.title)}</b>: ${esc(s.note ?? '')}`).join(' ');

  const tracker = `<div class="sec fit">
    <div class="dot" style="background:var(--fit)"></div>
    <div><h2 style="font-size:12pt">Tick a box after each training session</h2>
      <div class="tracker">${Array.from({ length: 8 }, (_, i) => `<div><div class="wk">Week ${i + 1}</div><div class="boxes">${'<i></i>'.repeat(Math.min(5, Math.max(2, f.week.filter((d) => d.session).length)))}</div></div>`).join('')}</div>
    </div>
  </div>`;
  const front = `
<section class="page">
  ${opts.sample ? '<div class="badge">Sample plan made with invented answers. This is not a real person.</div>' : ''}
  <div class="mast"><div class="brand">${LOGO}<span>Nuvo</span></div>
    <div class="meta">8-week plan${name ? ` for ${esc(name)}` : ''}<br>${fmtD(start)} to ${fmtD(end)}</div></div>
  <h1 class="title">${esc(plan.title)}</h1>
  ${plan.vision ? `<p class="quote">“${esc(plan.vision)}”</p>` : ''}
  <p class="goals">${esc(plan.intro)}</p>
  <div class="check"><h3>Check these three again in week 8</h3><div class="cols">${numbers}</div>
  ${plan.watchLine && cut < 4 ? `<p class="watch">${esc(plan.watchLine)}</p>` : ''}</div>
  <div class="sec fit">
    <div class="dot" style="background:var(--fit)"></div>
    <div><h2>Training</h2><p class="why">${esc(f.because)}</p></div>
    <div class="body" style="margin-top:3mm">
      ${weekStrip}
      <div class="${cols === 3 ? 'grid3' : 'grid2'} ${compact ? 'compact' : ''}">${strength.map((s) => sessionTable(s, cues, maxEx, shortDose)).join('')}</div>
      ${strength.some((s) => s.format) ? `<p class="sm" style="margin-top:2mm">${esc(strength.find((s) => s.format)!.format!)}.</p>` : ''}
      ${otherLines ? `<p class="sm" style="margin-top:2.4mm">${otherLines}</p>` : ''}
      <div class="three rule-top" style="margin-top:3.4mm">
        <div><h4>How to progress</h4><p class="sm">${f.progression.map(esc).join(' ')}</p></div>
        <div><h4>Cardio and steps</h4><p class="sm">${esc(f.cardio)} ${esc(f.steps)}</p></div>
        <div><h4>Between sessions</h4><p class="sm">${esc(f.deskHabit)}${f.minimumVersion ? ` ${esc(f.minimumVersion)}` : ''} ${esc(f.retest)}</p></div>
      </div>
    </div>
  </div>
  ${plan.safetyLines.length ? `<div class="safety">${plan.safetyLines.map((l) => `<p>${esc(l)}</p>`).join('')}</div>` : ''}
  ${opts.trackerFront ? tracker : ''}
</section>`;

  const k = n.targets.kcal;
  const targets = [
    k ? `<div><div class="big">${esc(k.target.replace('about ', ''))} <span>a day</span></div><p class="sm" style="margin-top:1mm">${esc(k.change)}, from about ${esc(k.maintenance)} now. ${esc(k.foodTranslation)} ${cut < 2 ? esc(k.paceLine ?? '') : ''}</p></div>` : '',
    `<div><div class="big">${esc(n.targets.protein.g ?? n.targets.protein.palms.split(' at')[0])} <span>protein${n.targets.protein.g ? ' a day' : ' per meal'}</span></div><p class="sm" style="margin-top:1mm">${esc(n.targets.protein.palms)}, such as ${esc(n.plate[2].examples.join(' or '))}.</p></div>`,
    `<div><div class="big">${n.targets.fibreG} g <span>fibre a day</span></div><p class="sm" style="margin-top:1mm">You're ${esc(n.targets.fibreNow)} now. ${esc(n.targets.fibreSwaps.slice(0, k ? 1 : 2).join(' '))}</p></div>`,
  ].filter(Boolean);

  const plateLegend = n.plate
    .map(
      (p) => `<div style="display:grid;grid-template-columns:3mm 1fr;column-gap:2mm;margin-bottom:.6mm"><span style="width:3mm;height:3mm;border-radius:50%;background:${p.color};margin-top:.8mm"></span><div class="sm"><b>${esc(p.part)}</b><br><span class="muted">${esc(p.portion)}${p.examples.length ? `, such as ${esc(p.examples.slice(0, nExamples).join(' or '))}` : ''}</span></div></div>`,
    )
    .join('');

  const back = `
<section class="page">
  ${opts.sample ? '<div class="badge">Sample plan made with invented answers. This is not a real person.</div>' : ''}
  <div class="sec well" style="margin-top:0">
    <div class="dot" style="background:var(--well)"></div>
    <div><h2>Sleep and stress</h2><p class="why">${esc(w.because)}</p></div>
    <div class="body" style="margin-top:2mm">
      ${sleepBarSvg(plan)}
      <p class="sm muted" style="margin-top:1mm">${esc(w.sleepWindowText)}</p>
      <div class="two" style="margin-top:3mm">
        <div><h4>Three habits</h4><ul class="plain">${w.habits.map((h) => `<li>${esc(h)}</li>`).join('')}</ul></div>
        <div><h4>When stress builds up</h4>
          <div style="display:flex;gap:4mm;align-items:flex-start"><p style="flex:1"><b>${esc(w.stressTool.name)}.</b> ${esc(w.stressTool.how)}</p><div class="qr">${sighingQr}</div></div>
          ${w.extraTool && cut < 2 ? `<p class="sm" style="margin-top:1.6mm"><b>${esc(w.extraTool.name)}.</b> ${esc(w.extraTool.how)}</p>` : ''}
          ${w.nature ? `<p class="sm" style="margin-top:1.6mm">${esc(w.nature.text)} Try ${esc(w.nature.places.slice(0, cut >= 3 ? 1 : 2).join(' or '))}.</p>` : ''}
        </div>
      </div>
    </div>
  </div>
  <div class="sec food">
    <div class="dot" style="background:var(--food)"></div>
    <div><h2>Food</h2><p class="why">${esc(n.because)}</p></div>
    <div class="body" style="margin-top:2.4mm">
      <div class="three" style="grid-template-columns:repeat(${targets.length},1fr)">${targets.join('')}</div>
      <div style="display:grid;grid-template-columns:76mm 1fr;gap:8mm;margin-top:3mm" class="rule-top">
        <div><h4 style="font-size:9.6pt;font-weight:600;margin-bottom:1.4mm">Your plate at each meal</h4>
          <div style="display:grid;grid-template-columns:28mm 1fr;gap:4mm;align-items:center"><div>${plateSvg()}</div><div>${plateLegend}</div></div></div>
        <div>
          <div class="two" style="gap:6mm">
            <div><h4>Eat more</h4><ul class="plain sm">${n.moreOf.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
            <div><h4>Eat less</h4><ul class="plain sm">${n.lessOf.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
          </div>
          ${n.swaps.slice(0, cut >= 3 ? 1 : 2).map((s) => `<p class="sm" style="margin-top:2.4mm"><b>${esc(s.title)}:</b> ${esc(s.text)}</p>`).join('')}
        </div>
      </div>
    </div>
  </div>
  ${opts.trackerFront ? '' : tracker}
  <div class="foot">
    <p>${esc(plan.footer)}${plan.ai?.used ? ' Some wording was personalised with AI; every number comes from fixed coaching rules.' : ''} Your answers from the stand are deleted at the end of the day. If you need someone to talk to, TelefonSeelsorge is free and open day and night on 0800 111 0 111.${plan.flags.scoff ? ' Eating-disorder advice line (BIÖG): 0221 892031.' : ''}<br><b style="color:var(--ink)">Want the app when it launches? Scan to join the waitlist.</b></p>
    ${waitQr ? `<div class="qr">${waitQr}</div>` : '<div class="qrph">waitlist QR</div>'}
  </div>
</section>`;

  const previewCss = opts.preview
    ? `<style>html{background:#e9e2d8}body{background:#e9e2d8;padding:14px 0}.page{margin:0 auto 14px;box-shadow:0 2px 14px rgba(59,42,32,.10);background:#fff}</style><script>function z(){document.documentElement.style.zoom=Math.min(1,(innerWidth-20)/794)}addEventListener('resize',z);z()</script>`
    : '';
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">${previewCss}<title>Nuvo 8-week plan${name ? ` for ${esc(name)}` : ''}</title><style>${FONTS}${CSS}</style></head><body>${front}${back}</body></html>`;
}
