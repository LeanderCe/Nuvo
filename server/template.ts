// Printable 2-page A4 plan, v8 design (Inter, espresso hero, coach modules with photos).
// Design source: the team's plan template v8-inter (assets/plan/, drawings exported by
// assets/plan/src/export_art.py). Every number comes from PlanData (rules), never from here.
// Opaque colours only: transparency prints pink in some PDF viewers.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import QRCode from 'qrcode';
import type { PlanData, Session } from '../src/types';
import { toMin } from '../src/rules/wellbeing';

const root = process.cwd();
const FONTS = readFileSync(join(root, 'server/fonts.css'), 'utf8');
const b64 = (p: string) => readFileSync(join(root, p)).toString('base64');
const ITALIC = b64('assets/plan/inter-italic.woff2');
const LOGO_BIG = b64('assets/plan/nuvo-cream-on-esp.png');
const LOGO_SMALL = b64('assets/plan/nuvo-dark-on-white.png');
const PHOTO = {
  fitness: b64('public/coaches/fitness.jpg'),
  nutrition: b64('public/coaches/nutrition.jpg'),
  wellbeing: b64('public/coaches/wellbeing.jpg'),
};
const ART = JSON.parse(readFileSync(join(root, 'assets/plan/plan-art.json'), 'utf8')) as { icons: Record<string, string>; plate: string };

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const C = {
  esp: '#24170F', roast: '#33231A', line: '#4A372A', cream: '#F6EBDD', card: '#F7EFE4', ember: '#B97C45', rule: '#E6D9C8',
  ink: '#24170F', dim: '#8A7563', mute: '#C9B6A1', amber: '#E7B27A', fit: '#D9774F', wel: '#7F9CC4', nut: '#8DAA7B', welbg: '#EDF1F8',
};
const INK = { fit: '#C4643C', wel: '#5F7FAD', nut: '#6B8B58' };

/** A brush symbol from the v8 set as an inline <svg>. */
function sym(name: string, mm: number, color: string): string {
  return `<svg class="sym" viewBox="0 0 40 40" style="color:${color};width:${mm}mm;height:${mm}mm" xmlns="http://www.w3.org/2000/svg">${ART.icons[name] ?? ''}</svg>`;
}
/** The same symbol placed inside another SVG, centred on (cx, cy). */
function symAt(name: string, cx: number, cy: number, size: number, color: string): string {
  const k = size / 40;
  return `<g transform="translate(${(cx - size / 2).toFixed(1)} ${(cy - size / 2).toFixed(1)}) scale(${k.toFixed(3)})" style="color:${color}">${ART.icons[name] ?? ''}</g>`;
}

const CSS = `
@font-face{font-family:"Inter";font-weight:400 700;font-style:italic;src:url(data:font/woff2;base64,${ITALIC}) format("woff2")}
@page{size:A4;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html,body{font-family:"Inter",system-ui,sans-serif;font-weight:400;color:${C.ink};font-size:8.9pt;line-height:1.38;font-variant-numeric:lining-nums;-webkit-print-color-adjust:exact;print-color-adjust:exact;background:#fff}
.page{width:210mm;height:297mm;position:relative;overflow:hidden;page-break-after:always;display:flex;flex-direction:column;padding:0 11mm 9.5mm}
.back{padding-bottom:11mm}
.page:last-child{page-break-after:auto}
b{font-weight:700} em{font-style:normal;color:${C.dim}}
h4{font-size:9.5pt;font-weight:700;margin-bottom:1.6mm;color:${C.ink}}
h4 em{font-weight:500}
.sym{display:block;flex:none}
/* wordmark */
.logo{display:inline-flex;flex-direction:column;width:30mm}.logo img{display:block;width:100%;height:auto}
.logo i{display:flex;height:.45mm;margin-top:1.15mm}.logo i b{flex:1}
.logo.small{width:22mm}.logo.small i{height:.33mm;margin-top:.85mm}
.id{font-size:8.3pt;text-align:right;line-height:1.5;color:${C.dim}}
/* hero */
.hero{background:${C.esp};color:${C.cream};margin:0 -11mm;padding:6mm 11mm 4.6mm}
.hero .bar{display:flex;justify-content:space-between;align-items:center;padding-bottom:3.4mm;border-bottom:.3mm solid ${C.line}}
.tagl{font-size:9.5pt;color:${C.mute}}
.eyebrow{display:flex;justify-content:space-between;margin-top:4mm;font-size:8.9pt;color:${C.amber};font-weight:600}.eyebrow .pid{color:${C.mute};font-weight:500}
.hero h1{font-size:22.4pt;font-weight:600;line-height:1.08;margin-top:2mm;max-width:150mm}
.quote{font-style:italic;font-size:11pt;color:${C.mute};margin-top:1.8mm;font-weight:500;max-width:170mm}
.chips{display:flex;gap:2mm;margin-top:2.8mm;flex-wrap:wrap}
.chip{display:inline-flex;align-items:center;gap:1.6mm;border:.3mm solid ${C.line};background:${C.roast};border-radius:5mm;padding:1mm 3mm 1.1mm 2.4mm;font-size:8.3pt}
.chip i{width:2mm;height:2mm;border-radius:50%;display:block}
/* baseline */
.baseline{margin-top:3.4mm}
.bl-h{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:2.2mm}
.bl-h span{font-size:9.1pt;font-weight:700;color:${C.ember}}.bl-h em{font-size:8.2pt}
.tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm}
.tile{background:#F6EDE3;border-radius:3mm;padding:2.2mm 3.4mm 2.4mm;display:flex;flex-direction:column}
.tl b{font-size:10pt;font-weight:700;display:block;line-height:1.2}
.cells{display:flex;gap:3.4mm;margin-top:1.4mm}
.cell{flex:1}.cell .k{font-size:7.7pt;color:${C.dim}}
.cell .v{font-size:13.9pt;font-weight:700;line-height:1.15;margin-top:.4mm;white-space:nowrap}
.cell .v.blank{height:6.4mm;border-bottom:.35mm solid ${C.ink}}
.tile p{font-size:7.4pt;color:${C.dim};line-height:1.3;margin-top:1.4mm}
.watch{font-size:7.8pt;color:${C.dim};margin-top:1.6mm}
/* modules */
.mod{margin-top:3.4mm;border-top:.35mm solid #D9C9B6;padding-top:2.6mm}
.mh{display:flex;align-items:flex-end;gap:3mm}.mt{flex:1}
.eb{font-size:8.9pt;font-weight:700}
.mh h2{font-size:18.9pt;font-weight:700;line-height:1.05}
.tag{display:flex}.tag span{font-size:8.4pt;color:${C.dim};white-space:nowrap}.tag span+span:before{content:"·";margin:0 1.6mm}
.chat{display:flex;gap:2.4mm;align-items:flex-start;margin-top:1.8mm}
.av{width:13mm;height:13mm;border-radius:50%;display:block;object-fit:cover;flex:none}
.bubble{background:${C.card};border-radius:1mm 3mm 3mm 3mm;padding:1.6mm 3mm 1.8mm;flex:1}
.bn{font-size:7.4pt;color:${C.dim}}.bubble p{font-size:8.9pt;line-height:1.28}
/* training */
.seq{display:flex;align-items:center;gap:4mm;margin-top:2.4mm;background:#FBEFE7;border-radius:3mm;padding:2mm 3mm}
.seq p{font-size:8.3pt;flex:1}
.nodes{display:flex;align-items:center;flex:none}
.node{min-width:6.4mm;height:6.4mm;padding:0 1.2mm;border-radius:1.6mm;display:inline-flex;align-items:center;justify-content:center;font-weight:600;font-size:8.6pt;color:#fff;background:${C.fit};flex:none}
.node.k0{background:#D9774F}.node.k1{background:#A9532F}.node.k2{background:#C0703F}.node.k3{background:#8E4128}.node.k4{background:#B8623A}.node.kx{background:#D49A5E}
.arr{width:5.6mm;height:2.8mm;margin:0 .6mm;display:block}
.loop{font-size:8.1pt;color:${C.dim}}
.sgrid{display:grid;gap:4mm 5mm;margin-top:3mm}
.sess{border-radius:3mm;overflow:hidden;background:#fff;border:.3mm solid #EAD9CB;break-inside:avoid}
.sh{display:flex;align-items:center;gap:2mm;padding:1.6mm 3mm;color:#fff}
.sh .node{background:#fff !important;color:#A9532F}
.sh b{font-size:10pt}.sh em{margin-left:auto;font-size:8pt;color:#FBE9DD;white-space:nowrap}
.sess.g0 .sh{background:linear-gradient(110deg,#E08A5E 0%,#C4643C 100%)}
.sess.g1 .sh{background:linear-gradient(110deg,#C4643C 0%,#7E3A24 100%)}
.sess.g2 .sh{background:linear-gradient(110deg,#D49A5E 0%,#A9532F 100%)}
.sess.g3 .sh{background:linear-gradient(110deg,#B8623A 0%,#6E2F1C 100%)}
.sess.g4 .sh{background:linear-gradient(110deg,#E7A57C 0%,#B8623A 100%)}
.sess table{margin:0 3mm;width:calc(100% - 6mm);border-collapse:collapse}
.sess td{padding:.6mm 0;border-bottom:.25mm solid ${C.rule};vertical-align:top}
.sess tr:last-child td{border-bottom:none}
.sess td.n{width:5mm;color:${C.mute};font-size:7.7pt;padding-top:.9mm;font-weight:600}
.sess td b{display:block;font-size:8.9pt;font-weight:600}
.sess td span{display:block;color:${C.dim};font-size:7.7pt;line-height:1.25}
.sess td.sr{text-align:right;white-space:nowrap;font-weight:700;padding-left:2mm;font-size:8.9pt}
.compact .sess td b,.compact .sess td.sr{font-size:8pt}.compact .sess td{padding:.35mm 0}.compact .sess td.n{padding-top:.5mm}.compact .sh{padding:1.2mm 2.6mm}.compact .sh b{font-size:9.2pt}.compact .sess table{margin:0 2.6mm;width:calc(100% - 5.2mm)}
.fmt{font-size:8.2pt;margin-top:2mm}
.cday{display:flex;gap:3mm;align-items:center;margin-top:2.6mm;border-top:.3mm solid ${C.rule};padding-top:2mm}
.cday p{font-size:8.3pt;flex:1}
.three{display:grid;grid-template-columns:1fr 1.15fr 1fr;gap:5mm;margin-top:2.6mm;padding-top:2.4mm;border-top:.3mm solid ${C.rule}}
.three p{font-size:8.2pt;line-height:1.32}
.pk{display:flex;flex-direction:column;gap:.8mm;font-size:7.6pt;line-height:1.3;color:${C.dim};margin-top:.6mm}
.pk span{display:flex;gap:1.4mm}.pk i{width:2.2mm;height:2.2mm;border-radius:.5mm;background:${C.fit};flex:none;margin-top:.5mm}.pk i.l{background:#F0C2AA}
.safety{margin-top:3mm;border:.35mm solid #D9B8A0;background:#FBF3EC;border-radius:2.4mm;padding:2.2mm 3.6mm;font-size:8.3pt}
.safety p+p{margin-top:.8mm}
/* back */
.bar2{display:flex;justify-content:space-between;align-items:center;padding-top:6mm}
.back .mod{margin-top:2.6mm}
.axis{margin-top:1.6mm}
.wgrid{display:grid;grid-template-columns:.85fr 1fr 1.25fr;gap:5mm;margin-top:2.2mm}
.wgrid p.sm{font-size:7.8pt;color:${C.dim};line-height:1.3;margin-top:1mm}
.hab{list-style:none}
.hab li{display:flex;align-items:center;gap:2mm;padding:.9mm 2.6mm .9mm 1.2mm;border:.3mm solid #B9C9E0;border-radius:5mm;font-size:8.1pt;line-height:1.25;margin-bottom:1.2mm}
.tcard{border-radius:3mm;overflow:hidden;background:#fff;border:.3mm solid #D3DEEC}
.tch{display:flex;align-items:center;gap:2mm;padding:1.6mm 3mm;color:#fff;background:linear-gradient(110deg,#8FA9CF 0%,#5F7FAD 100%)}
.tch b{font-size:9.1pt;font-weight:700}.tch em{margin-left:auto;font-size:8pt;color:#E8EEF7;white-space:nowrap}
.tb{display:flex;gap:2.6mm;align-items:center;padding:2mm 3mm 2.2mm}
.tb p{font-size:8pt;line-height:1.3;flex:1}
.qr{width:15mm;height:15mm;flex:none;background:#fff;padding:.6mm;border-radius:1mm}.qr svg{width:100%;height:100%;display:block}
.xt{font-size:7.9pt;line-height:1.3;margin-top:1.6mm}
.try{margin-top:1.8mm}.try h5{font-size:7.6pt;font-weight:650;margin:0 0 .8mm;color:#5F7FAD}.try ul{margin:0;padding-left:3.2mm}.try li,.try p{font-size:7.4pt;line-height:1.28;margin:0 0 .6mm}
.nat{margin-top:1.8mm;font-size:8.1pt;display:flex;gap:2.4mm;align-items:center;line-height:1.3}.nat span{color:${C.dim};display:block}
.big{font-size:15pt;font-weight:700;line-height:1.1;margin-top:.6mm}.big span{font-size:8.2pt;font-weight:500;color:${C.dim}}
.kpis{display:grid;gap:3mm;margin-top:2.2mm}
.kpi{border-radius:3mm;overflow:hidden;background:#fff;border:.3mm solid #D5E1CC}
.kh{padding:1.8mm 3mm 1.6mm;color:#fff;background:linear-gradient(110deg,#A3BC90 0%,#6B8B58 100%)}
.kv{font-size:17pt;font-weight:600;line-height:1}.kv span{font-size:8.2pt;font-weight:500;color:#EEF4E8;margin-left:1.2mm}
.kb{padding:0 3mm 2mm}.kpi p{font-size:7.9pt;line-height:1.3;margin-top:1.6mm}
.gauge{position:relative;height:1.8mm;background:#fff;border:.25mm solid #C9D8BE;border-radius:1mm;margin-top:2mm}
.gauge i{position:absolute;left:0;top:0;bottom:0;border-radius:1mm;background:${C.nut}}
.gauge b{position:absolute;top:-.8mm;width:.45mm;height:3.4mm;background:${C.ink}}
.gl{position:relative;height:3mm;font-size:6.8pt;color:${C.dim}}
.gl span{position:absolute;top:.4mm}.gl span+span{transform:translateX(-50%)}
.fgrid{display:grid;grid-template-columns:47mm 1fr;gap:7mm;margin-top:3mm;padding-top:2.8mm;border-top:.3mm solid ${C.rule}}
.plate svg{display:block;margin-top:-1mm}
.side{display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-bottom:2.6mm}.side h4{margin-bottom:.4mm}.side p{line-height:1.25;font-size:8.1pt}
.two{display:grid;grid-template-columns:1fr 1fr;gap:4mm}
.pl2{list-style:none}
.pl2 li{padding:.5mm 2.6mm;border:.3mm solid #C9D8BE;border-radius:4mm;font-size:8pt;line-height:1.3;margin-bottom:1.1mm}
.tip{margin-top:1.4mm;font-size:8.1pt;background:#EEF3E9;border-radius:2mm;padding:1.6mm 3.4mm}
.tip+.tip{margin-top:1.2mm}
.track{margin-top:3mm;border-top:.35mm solid #D9C9B6;padding-top:2.2mm}
.th{display:flex;justify-content:space-between;align-items:baseline}
.th b{font-size:10pt}.th span{font-size:7.7pt;color:${C.dim}}
.weeks{display:grid;grid-template-columns:repeat(8,1fr);gap:2.4mm;margin-top:2mm}
.wk span{font-size:7.7pt;color:${C.dim}}
.wk div{display:flex;gap:.9mm;margin-top:.8mm}
.wk i{width:4.2mm;height:4.2mm;border-radius:.8mm;border:.35mm solid ${C.fit};background:#fff;display:block}
.foot{margin-top:auto;display:flex;gap:6mm;align-items:center;padding-top:2.6mm;border-top:.3mm solid ${C.rule}}
.foot p{flex:1;font-size:7.4pt;color:${C.dim};line-height:1.4}
.wl{display:flex;gap:2.4mm;align-items:center}
.wl div{text-align:right;font-size:7.7pt}.wl b{display:block}.wl span{color:${C.dim}}
.qrph{width:15mm;height:15mm;flex:none;border:.3mm dashed ${C.mute};border-radius:1.4mm;display:flex;align-items:center;justify-content:center;text-align:center;font-size:6.6pt;color:${C.dim};line-height:1.15}
.sample{position:absolute;bottom:3.2mm;left:11mm;right:11mm;display:flex;justify-content:space-between;font-size:6.8pt;color:${C.dim}}
`;

const ARR = `<svg class="arr" viewBox="0 0 20 10"><line x1="2" y1="5" x2="15" y2="5" stroke="${C.mute}" stroke-width="1.4"/><path d="M13,1.5 L18.5,5 L13,8.5 Z" fill="${C.mute}"/></svg>`;

async function qr(url: string): Promise<string> {
  return QRCode.toString(url, { type: 'svg', margin: 0, color: { dark: '#24170F', light: '#FFFFFF' } });
}

function wordmark(big: boolean): string {
  return `<div class="logo ${big ? 'big' : 'small'}"><img src="data:image/png;base64,${big ? LOGO_BIG : LOGO_SMALL}" alt="Nuvo"><i><b style="background:#E0875C"></b><b style="background:#8FA9CF"></b><b style="background:#9AB784"></b></i></div>`;
}

function coachHead(area: keyof typeof PHOTO, coach: string, role: string, title: string, tags: string[], color: string, lead: string): string {
  return `<div class="mh"><div class="mt"><div class="eb" style="color:${color}">${role}</div><h2>${title}</h2></div><div class="tag">${tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div></div>
  <div class="chat"><img class="av" src="data:image/jpeg;base64,${PHOTO[area]}" alt=""><div class="bubble"><div class="bn"><b style="color:${color}">${coach}</b> · ${role}</div><p>${lead}</p></div></div>`;
}

/** Short node label for a session: "A", "B", "U", "Pu", cardio "C1" becomes "C". */
const nodeLabel = (s: Session) => s.id.replace(/1$/, '');
/** Session title without the "(2× a week)" note, which goes to the header's right side. */
function splitTitle(s: Session): { name: string; note?: string } {
  const m = s.title.match(/^(.*?)\s*\((.*)\)$/);
  return m ? { name: m[1], note: m[2] } : { name: s.title };
}

function sessionCard(s: Session, i: number, cues: boolean, maxEx: number, shortDose: boolean): string {
  const t = splitTitle(s);
  const meta = [t.note, `${s.minutes} min`, s.format ? 'circuit' : ''].filter(Boolean).join(' · ');
  const rows = s.exercises
    .slice(0, maxEx)
    .map((e, j) => `<tr><td class="n">${j + 1}</td><td><b>${esc(e.name)}</b>${cues && e.cue ? `<span>${esc(e.cue)}</span>` : ''}</td><td class="sr">${esc(shortDose ? e.dose.replace(' each side', '/side') : e.dose)}</td></tr>`)
    .join('');
  return `<div class="sess g${i % 5}"><div class="sh"><span class="node">${esc(nodeLabel(s))}</span><b>${esc(t.name)}</b><em>${esc(meta)}</em></div><table>${rows}</table></div>`;
}

/** The order of sessions: from the weekly plan, or parsed from the "Do them in order" text. */
function sequence(plan: PlanData): { order: Session[]; text: string } {
  const f = plan.fitness;
  const byId = (id?: string) => f.sessions.find((s) => s.id === id);
  if (!f.orderText) {
    const days = f.week.filter((d) => d.session);
    const order = days.map((d) => byId(d.session)!).filter(Boolean);
    return { order, text: `${days.map((d) => d.day).join(', ')}. Rest on the other days.` };
  }
  const m = f.orderText.match(/in order:\s*(.*?),\s*then start again,?\s*(.*)$/i);
  if (!m) return { order: [], text: f.orderText };
  const order = m[1]
    .split(/,\s*/)
    .map((name) => f.sessions.find((s) => splitTitle(s).name.toLowerCase() === name.trim().toLowerCase()))
    .filter(Boolean) as Session[];
  return { order, text: cap(m[2].trim()) };
}

function progressSteps(): string {
  const W = 220, bw = 20, gap = (W - 8 - bw * 8) / 7;
  const hs = [10, 13, 16, 19, 25, 27, 29, 31];
  let s = `<svg viewBox="0 0 ${W} 48" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="Inter">`;
  hs.forEach((h, i) => {
    const x = 4 + i * (bw + gap);
    s += `<rect x="${x}" y="${34 - h}" width="${bw}" height="${h}" rx="2.5" fill="${i >= 4 ? C.fit : '#F0C2AA'}"/><text x="${x + bw / 2}" y="45" font-size="10.3" fill="${C.dim}" text-anchor="middle">${i + 1}</text>`;
  });
  return s + '</svg>';
}

const SLEEP_ICON: Record<string, string> = { wake: 'sun', light: 'sun', caffeine: 'cup', screens: 'eye', lights_out: 'moon' };
const SLEEP_LABEL: Record<string, string> = { wake: 'wake + daylight', light: 'daylight', caffeine: 'last caffeine', screens: 'screens off', lights_out: 'lights out' };

/** 24 h axis from 06:00 to 06:00 with the sleep window shaded and the rule times marked. */
function sleepAxis(plan: PlanData): string {
  const pts = plan.wellbeing.sleepBar;
  const x0 = 14, x1 = 626, y = 63;
  const X = (t: string) => x0 + ((x1 - x0) * (((toMin(t) - 360 + 1440) % 1440) / 1440));
  const at = (k: string) => pts.find((p) => p.kind === k);
  const wake = at('wake'), lo = at('lights_out'), scr = at('screens');
  let s = `<svg viewBox="0 0 640 90" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="Inter">`;
  s += `<rect x="${x0}" y="${y - 5}" width="${x1 - x0}" height="10" rx="5" fill="${C.welbg}"/>`;
  if (wake && lo) {
    const a = X(lo.time), b = X(wake.time);
    if (a > b) s += `<rect x="${a}" y="${y - 5}" width="${x1 - a}" height="10" fill="${C.wel}"/><rect x="${x0}" y="${y - 5}" width="${b - x0}" height="10" fill="${C.wel}"/><rect x="${x0}" y="${y - 5}" width="10" height="10" rx="5" fill="${C.wel}"/><rect x="${x1 - 10}" y="${y - 5}" width="10" height="10" rx="5" fill="${C.wel}"/>`;
    else s += `<rect x="${a}" y="${y - 5}" width="${b - a}" height="10" fill="${C.wel}"/>`;
    if (scr && X(scr.time) < a) s += `<rect x="${X(scr.time)}" y="${y - 5}" width="${a - X(scr.time)}" height="10" fill="#B9C9E0"/>`;
  }
  for (let i = 0; i <= 24; i += 2) {
    const tx = x0 + ((x1 - x0) * i) / 24;
    s += `<line x1="${tx}" y1="${y + 8}" x2="${tx}" y2="${y + 11}" stroke="${C.mute}" stroke-width="1"/><text x="${tx}" y="${y + 22}" font-size="10.3" fill="${C.dim}" text-anchor="middle">${String((6 + i) % 24).padStart(2, '0')}</text>`;
  }
  const sorted = [...pts].sort((p, q) => X(p.time) - X(q.time));
  const anchor = sorted.map((p) => (X(p.time) < 60 ? 'start' : X(p.time) > 580 ? 'end' : 'middle'));
  for (let i = 0; i < sorted.length - 1; i++) {
    if (X(sorted[i + 1].time) - X(sorted[i].time) < 90) {
      if (anchor[i] === 'middle') anchor[i] = 'end';
      if (anchor[i + 1] === 'middle') anchor[i + 1] = 'start';
    }
  }
  sorted.forEach((p, i) => {
    const x = X(p.time), anc = anchor[i];
    const dx = anc === 'end' ? -4 : anc === 'start' ? 4 : 0;
    const gx = anc === 'end' ? x - 14 : anc === 'start' ? x + 14 : x;
    s += `<line x1="${x}" y1="${y - 20}" x2="${x}" y2="${y - 6}" stroke="${C.ink}" stroke-width="1"/><circle cx="${x}" cy="${y}" r="4.2" fill="#FFFFFF" stroke="${C.ink}" stroke-width="1.6"/>`;
    s += `<text x="${x + dx}" y="${y - 33}" font-size="14.9" font-weight="700" fill="${C.ink}" text-anchor="${anc}">${esc(p.time)}</text>`;
    s += `<text x="${x + dx}" y="${y - 22}" font-size="10.3" fill="${C.dim}" text-anchor="${anc}">${esc(SLEEP_LABEL[p.kind] ?? p.label)}</text>`;
    s += symAt(SLEEP_ICON[p.kind] ?? 'sun', gx, y - 53, 18, INK.wel);
  });
  return s + '</svg>';
}

/** Lights-out times per week, read from the rule text ("… each week: 00:15, 00:00, then 23:45 from week 3."). */
function shiftSteps(text: string): string[] {
  if (!/each week/i.test(text)) return [];
  return (text.split(/That gives/i)[0].match(/\b\d{2}:\d{2}\b/g) ?? []).slice(0, 6);
}

function shiftChart(times: string[]): string {
  const W = 220;
  const m = times.map((t) => (toMin(t) - 18 * 60 + 1440) % 1440);
  const base = Math.min(...m) - 30, top = Math.max(...m) - base;
  const bw = Math.min(36, (W - 20) / times.length - 8), gap = times.length > 1 ? (W - 20 - bw * times.length) / (times.length - 1) : 0;
  let s = `<svg viewBox="0 -14 ${W} 106" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="Inter">`;
  times.forEach((t, i) => {
    const x = 10 + i * (bw + gap), h = (54 * (m[i] - base)) / top, y = 64 - h, last = i === times.length - 1;
    s += `<rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="3" fill="${last ? C.wel : '#C3D1E6'}"/><text x="${x + bw / 2}" y="${y - 4}" font-size="12.1" font-weight="700" fill="${C.ink}" text-anchor="middle">${t}</text><text x="${x + bw / 2}" y="78" font-size="10.3" fill="${C.dim}" text-anchor="middle">Wk ${i + 1}${last ? '+' : ''}</text>`;
  });
  return s + `<line x1="4" y1="64.5" x2="${W - 4}" y2="64.5" stroke="${C.mute}" stroke-width="1"/></svg>`;
}

function fibreGauge(target: number, now?: string): string {
  const nums = (now?.match(/\d+/g) ?? []).map(Number);
  if (!nums.length) return '';
  const val = /under/i.test(now!) ? nums[0] - 2 : nums.reduce((a, b) => a + b, 0) / nums.length;
  const scale = Math.max(40, target * 1.3);
  const label = 'now ' + now!.replace(/^(likely|about)\s+/i, '').replace(/\s*g$/, '');
  return `<div class="gauge"><i style="width:${((val / scale) * 100).toFixed(1)}%"></i><b style="left:${((target / scale) * 100).toFixed(1)}%"></b></div><div class="gl"><span>${esc(label)}</span><span style="left:${((target / scale) * 100).toFixed(1)}%">${target} g</span></div>`;
}

export interface RenderOpts {
  /** 0 = full. Higher levels cut content in the spec's cut order until the sheet fits. */
  cut?: number;
  /** put the session log on the front page instead of the back */
  trackerFront?: boolean;
  sample?: boolean;
  waitlistUrl?: string;
  dateLabel?: string;
  /** on-screen preview: grey background, pages as cards, scaled to the frame width */
  preview?: boolean;
}

export async function renderPlanHtml(plan: PlanData, opts: RenderOpts = {}): Promise<string> {
  const f = plan.fitness, w = plan.wellbeing, n = plan.nutrition;
  const name = plan.person.name;
  const cut = opts.cut ?? 0;
  const strength = f.sessions.filter((s) => s.kind === 'strength');
  const others = f.sessions.filter((s) => s.kind !== 'strength');
  const totalEx = strength.reduce((s, x) => s + x.exercises.length, 0);
  const cues = f.showCues && totalEx <= 12 && cut < 2;
  const maxEx = cut >= 3 ? 4 : cut >= 2 ? 5 : 6;
  const shortDose = cut >= 1 || strength.length >= 3;
  const cols = strength.length === 1 ? 1 : strength.length === 2 || strength.length === 4 ? 2 : 3;
  const compact = strength.length >= 3;

  const start = new Date();
  const end = new Date(Date.now() + 8 * 7 * 864e5);
  const fmtD = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const made = start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  const sighingQr = await qr('https://pmc.ncbi.nlm.nih.gov/articles/PMC9873947/');
  const waitQr = opts.waitlistUrl ? await qr(opts.waitlistUrl) : '';
  const sample = (front: boolean) =>
    `<div class="sample"><span>${opts.sample ? `Sample plan made with invented answers.${name ? ` ${esc(name)} is not a real person.` : ''}` : ''}</span><span>${front ? 'CODE University Berlin · Expo Day, December 2026' : ''}</span></div>`;

  // ---- front
  const goalCol = [C.fit, C.nut, C.wel];
  const chips = plan.goals.map((g, i) => `<span class="chip"><i style="background:${goalCol[i % 3]}"></i>${esc(cap(g))}</span>`).join('');
  const tiles = plan.numbersToBeat
    .map((x) => {
      const cell = (k: string, v?: string) => `<div class="cell"><div class="k">${k}</div>${v ? `<div class="v">${esc(v)}</div>` : '<div class="v blank"></div>'}</div>`;
      const cells = cell(x.now ? 'Now' : 'This week', x.now) + (x.goal ? cell('Goal', x.goal) : '') + cell('Week 8');
      return `<div class="tile"><div class="tl"><b>${esc(x.label)}</b></div><div class="cells">${cells}</div>${cut < 3 ? `<p>${esc(x.how)}</p>` : ''}</div>`;
    })
    .join('');

  const seq = sequence(plan);
  const nodes = seq.order.length
    ? `<div class="nodes">${seq.order.map((s) => `<span class="node ${s.kind === 'strength' ? `k${strength.indexOf(s) % 5}` : 'kx'}">${esc(nodeLabel(s))}</span>`).join(ARR)}${f.orderText ? `${ARR}<span class="loop">repeat</span>` : ''}</div>`
    : '';
  const fmt = strength.find((s) => s.format)?.format;
  const otherRows = others
    .map((s) => `<div class="cday"><span class="node kx">${esc(nodeLabel(s))}</span><p><b>${esc(s.title)}</b> <em>${s.minutes} min</em>${s.note ? ` ${esc(s.note)}` : ''}</p></div>`)
    .join('');
  const tagList = [`${strength.length + others.length} sessions, in order`, `${Math.max(...f.sessions.map((s) => s.minutes))} min`];
  if (!f.orderText) tagList[0] = `${f.week.filter((d) => d.session).length} sessions a week`;

  const logBoxes = Math.min(5, Math.max(2, f.orderText ? 3 : f.week.filter((d) => d.session).length));
  const tracker = `<div class="track"><div class="th"><b>Session log</b><span>Tick a box after every session</span></div><div class="weeks">${Array.from({ length: 8 }, (_, i) => `<div class="wk"><span>Week ${i + 1}</span><div>${'<i></i>'.repeat(logBoxes)}</div></div>`).join('')}</div></div>`;

  const front = `
<section class="page front">
  <header class="hero">
    <div class="bar">${wordmark(true)}<p class="tagl">A team in your corner, every day.</p></div>
    <div class="eyebrow"><span>Your 8-week plan, ${fmtD(start)} to ${fmtD(end)}</span><span class="pid">Made ${opts.dateLabel ? esc(opts.dateLabel) : made}</span></div>
    <h1>${esc(plan.title)}</h1>
    ${plan.vision ? `<p class="quote">“${esc(plan.vision)}”</p>` : ''}
    ${chips ? `<div class="chips">${chips}</div>` : ''}
  </header>
  <div class="baseline">
    <div class="bl-h"><span>Your baseline</span><em>Check these again in week 8. Write your numbers on the lines.</em></div>
    <div class="tiles">${tiles}</div>
    ${plan.watchLine && cut < 4 ? `<p class="watch">${esc(plan.watchLine)}</p>` : ''}
  </div>
  <div class="mod fit">
    ${coachHead('fitness', 'Marcus', 'Fitness coach', 'Training', tagList, C.fit, `<b>${esc(f.split)}.</b> ${esc(f.because)}`)}
    <div class="seq">${nodes}<p>${esc(seq.text)}</p></div>
    <div class="sgrid ${compact ? 'compact' : ''}" style="grid-template-columns:repeat(${cols},1fr)">${strength.map((s, i) => sessionCard(s, i, cues, maxEx, shortDose)).join('')}</div>
    ${fmt ? `<p class="fmt">${esc(fmt)}.</p>` : ''}
    ${otherRows}
    <div class="three">
      <div><h4>Cardio and steps</h4><p>${esc(f.cardio)} ${esc(f.steps)}</p></div>
      <div><h4>Progression <em>weeks 1–8</em></h4>${cut < 2 ? progressSteps() : ''}<div class="pk"><span><i class="l"></i>${esc(f.progression[0] ?? '')}</span>${f.progression[1] ? `<span><i></i>${esc(f.progression[1])}</span>` : ''}</div></div>
      <div><h4>Between sessions</h4><p>${esc(f.deskHabit)}${f.minimumVersion && cut < 4 ? ` ${esc(f.minimumVersion)}` : ''} ${esc(f.retest)}</p></div>
    </div>
  </div>
  ${plan.safetyLines.length ? `<div class="safety">${plan.safetyLines.map((l) => `<p>${esc(l)}</p>`).join('')}</div>` : ''}
  ${opts.trackerFront ? tracker : ''}
  ${sample(true)}
</section>`;

  // ---- back
  const steps = shiftSteps(w.sleepWindowText);
  const lo = w.sleepBar.find((p) => p.kind === 'lights_out')?.time;
  const wake = w.sleepBar.find((p) => p.kind === 'wake')?.time;
  const inBed = w.sleepWindowText.match(/(\d+ h \d+) in bed/)?.[1];
  const welTags = [inBed ? `${inBed} in bed` : '', lo ? `lights out ${lo}` : '', wake ? `up ${wake}` : ''].filter(Boolean).slice(0, 2);
  const col1 =
    steps.length >= 2
      ? `<h4>Earlier lights out <em>15 min a week</em></h4>${shiftChart(steps)}${cut < 3 ? `<p class="sm">Keep waking at ${esc(wake ?? '')}.</p>` : ''}`
      : `<h4>Your sleep window</h4><div class="big">${esc(lo ?? '')} to ${esc(wake ?? '')}</div><p class="sm">${esc(w.sleepWindowText)}</p>`;
  const habitIcons = ['sun', 'rise', 'eye', 'moon', 'spiral'];
  const habits = w.habits.map((h, i) => `<li>${sym(habitIcons[i % habitIcons.length], 6, INK.wel)}<span>${esc(h)}</span></li>`).join('');
  const [toolName, toolNote] = (() => {
    const i = w.stressTool.name.indexOf(', ');
    return i > 0 ? [w.stressTool.name.slice(0, i), w.stressTool.name.slice(i + 2)] : [w.stressTool.name, ''];
  })();

  const k = n.targets.kcal;
  const prot = n.targets.protein;
  const protEx = n.plate.find((p) => p.part === 'Protein')?.examples ?? [];
  const kpis = [
    k
      ? `<div class="kpi"><div class="kh"><div class="kv">${esc(k.target.replace(/^about /, '').replace(/ kcal$/, ''))}<span>kcal a day</span></div></div><div class="kb"><p>${esc(k.change)}, from about ${esc(k.maintenance)} now. ${esc(k.foodTranslation)}${cut < 2 && k.paceLine ? ` ${esc(k.paceLine)}` : ''}</p></div></div>`
      : '',
    prot.g
      ? `<div class="kpi"><div class="kh"><div class="kv">${esc(prot.g.replace(/ g$/, ''))}<span>g protein a day</span></div></div><div class="kb"><p>${esc(cap(prot.palms))}${protEx.length ? `, such as ${esc(protEx.slice(0, 2).join(' or '))}` : ''}.</p></div></div>`
      : `<div class="kpi"><div class="kh"><div class="kv">${esc(prot.palms.split(' at')[0])}<span>protein per meal</span></div></div><div class="kb"><p>${esc(cap(prot.palms.replace(/^.*?\(|\)$/g, '')))}${protEx.length ? `, such as ${esc(protEx.slice(0, 2).join(' or '))}` : ''}.</p></div></div>`,
    `<div class="kpi"><div class="kh"><div class="kv">${n.targets.fibreG}<span>g fibre a day</span></div></div><div class="kb">${fibreGauge(n.targets.fibreG, n.targets.fibreNow)}<p>${esc(n.targets.fibreSwaps.slice(0, k || cut >= 2 ? 1 : 2).join(' '))}</p></div></div>`,
  ].filter(Boolean);

  const portion = (i: number) => esc((n.plate[i]?.portion ?? '').replace(/^(half the plate|a quarter),\s*/, ''));
  const plate = ART.plate.replace('{{P0}}', portion(0)).replace('{{P1}}', portion(1)).replace('{{P2}}', portion(2));
  const fats = n.plate.find((p) => p.part === 'Healthy fats');
  const drink = n.plate.find((p) => /water/i.test(p.part));

  const footer = `${esc(plan.footer)}${plan.ai?.used ? ' Some wording was personalised with AI; every number comes from fixed coaching rules.' : ''} Your answers from the stand are deleted at the end of the day. Need to talk? TelefonSeelsorge, free, day and night: 0800 111 0 111.${plan.flags.scoff ? ' Eating-disorder advice line (BIÖG): 0221 892031.' : ''}`;

  const back = `
<section class="page back">
  <div class="bar2">${wordmark(false)}<div class="id">${name ? `${esc(name)}’s plan, ` : ''}page 2 of 2</div></div>
  <div class="mod wel">
    ${coachHead('wellbeing', 'Daniel', 'Wellbeing coach', 'Sleep and stress', welTags, C.wel, esc(w.because))}
    <div class="axis">${sleepAxis(plan)}</div>
    <div class="wgrid">
      <div>${col1}</div>
      <div><h4>${w.habits.length} habits</h4><ul class="hab">${habits}</ul></div>
      <div><h4>When stress builds up</h4>
        <div class="tcard"><div class="tch"><b>${esc(toolName)}</b>${toolNote ? `<em>${esc(toolNote)}</em>` : ''}</div><div class="tb"><p>${esc(w.stressTool.how)}</p><div class="qr">${sighingQr}</div></div></div>
        ${w.tryThese?.length ? `<div class="try"><h5>Or try one of these</h5>${cut < 2 ? `<ul>${w.tryThese.map((t) => `<li><b>${esc(t.name)}.</b> ${esc(t.how)}</li>`).join('')}</ul>` : `<p>${w.tryThese.map((t) => esc(t.name)).join(' · ')}</p>`}</div>` : ''}
        ${w.nature ? `<div class="nat">${sym('tree', 6, INK.wel)}<div><b>${esc(w.nature.text)}</b><span>${esc(w.nature.places.slice(0, cut >= 4 ? 1 : 2).join(' · '))}</span></div></div>` : ''}
      </div>
    </div>
  </div>
  <div class="mod nut">
    ${coachHead('nutrition', 'Victoria', 'Nutrition coach', 'Food', ['daily targets'], C.nut, esc(n.because))}
    <div class="kpis" style="grid-template-columns:repeat(${kpis.length},1fr)">${kpis.join('')}</div>
    <div class="fgrid">
      <div class="plate"><h4>Your plate, every meal</h4>${plate}</div>
      <div>
        <div class="side">
          ${fats ? `<div><h4>Healthy fats</h4><p>${esc(cap(fats.portion))} a meal${fats.examples.length ? `: ${esc(fats.examples.slice(0, 2).join(' or '))}` : ''}.</p></div>` : ''}
          ${drink ? `<div><h4>Drinks</h4><p>${esc(drink.part)}, ${esc(drink.portion)}.</p></div>` : ''}
        </div>
        <div class="two"><div><h4>Eat more</h4><ul class="pl2">${n.moreOf.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div><div><h4>Eat less</h4><ul class="pl2">${n.lessOf.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></div>
        ${n.swaps.slice(0, cut >= 3 ? 1 : 2).map((s) => `<div class="tip"><b>${esc(s.title)}:</b> ${esc(s.text)}</div>`).join('')}
      </div>
    </div>
  </div>
  ${opts.trackerFront ? '' : tracker}
  <footer class="foot">
    <p>${footer}</p>
    <div class="wl"><div><b>Want the app?</b><span>Scan to join the waitlist</span></div>${waitQr ? `<div class="qr">${waitQr}</div>` : '<div class="qrph">waitlist</div>'}</div>
  </footer>
  ${sample(false)}
</section>`;

  const previewCss = opts.preview
    ? `<style>html{background:#e9e2d8}body{background:#e9e2d8;padding:14px 0}.page{margin:0 auto 14px;box-shadow:0 2px 14px rgba(59,42,32,.10);background:#fff}</style><script>function z(){document.documentElement.style.zoom=Math.min(1,(innerWidth-20)/794)}addEventListener('resize',z);z()</script>`
    : '';
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">${previewCss}<title>Nuvo 8-week plan${name ? ` for ${esc(name)}` : ''}</title><style>${FONTS}${CSS}</style></head><body>${front}${back}</body></html>`;
}
