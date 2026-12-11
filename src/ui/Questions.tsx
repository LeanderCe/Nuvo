import { useRef, useState } from 'react';
import type { Answers } from '../types';
import { Plus } from 'lucide-react';
import { Roller } from './Roller';
import { ICONS } from './icons';
import { ruledOutByDiet } from '../rules/nutrition';

const DIET_WORD: Record<string, string> = { vegetarian: 'vegetarian', vegan: 'vegan', pescatarian: 'pescatarian', halal: 'halal', kosher: 'kosher', nodairy: 'lactose-free', nogluten: 'gluten-free' };
import { CoachHello } from './CoachHello';
import { MoonCards, PictureRows } from './CheckFormats';
import { Tornado, ShieldCheck, Signpost, Layers, BedDouble, MoonStar, AlarmClock, Smile, Users, CloudDrizzle, BatteryLow } from 'lucide-react';

/** Stress check: one picture per statement (control, confidence, things going your way, piling up) */
const STRESS_GLYPHS = [Tornado, ShieldCheck, Signpost, Layers].map((I, k) => <I key={k} size={44} strokeWidth={1.6} />);
/** Sleep check (ISI): one symbol per statement, like the stress check (David, 9 Dec: no moons) */
const SLEEP_GLYPHS = [BedDouble, MoonStar, AlarmClock, Smile, Users, CloudDrizzle, BatteryLow].map((I, k) => <I key={k} size={44} strokeWidth={1.6} />);
import { NightTimeline } from './NightTimeline';

/** "image" shows a photo tile (food dislikes); "tags" are food tags that a diet can rule out */
export interface Opt { value: string | number; label: string; emoji?: string; image?: string; tags?: string[] }
export interface Q {
  id: string;
  /** multi with an "other" option: label of the text box shown when it is picked (saved as <id>text) */
  otherText?: string;
  station: string;
  type: string;
  title: string;
  help?: string;
  body?: string;
  button?: string;
  optional?: boolean;
  placeholder?: string;
  options?: Opt[];
  items?: any[];
  rows?: { key: string; label: string; options: Opt[] }[];
  fields?: { key: string; label: string; default: string }[];
  max?: number;
  min?: number;
  /** "slider": show a single choice or a number as a touch slider */
  ui?: 'slider' | 'pills' | 'cards' | 'pictures';
  showIf?: string;
  /** core = builds the PDF or a safety rule (no skip); detail = fine-tunes one line; unused = not in the PDF */
  plan?: 'core' | 'detail' | 'unused';
  under16Label?: string;
  skipLabel?: string;
  withText?: string;
  avoidTitle?: string;
  incentive?: string;
  avoidOptions?: Opt[];
  painTitle?: string;
  painOptions?: Opt[];
}

type Upd = (p: Partial<Answers>) => void;

/** Big picture tiles. "avoid" tiles get a cross when picked (foods you won't eat). */
function Tiles({ options, value, onChange, multi, avoid, diet }: { options: Opt[]; value: unknown; onChange: (v: any) => void; multi?: boolean; avoid?: boolean; diet?: string }) {
  const arr: unknown[] = Array.isArray(value) ? value : [];
  return (
    <div className={`tiles ${avoid ? 'avoid' : ''}`}>
      {options.map((o) => {
        const out = ruledOutByDiet(o.tags, diet); // e.g. lamb for a vegetarian: greyed out, can't be tapped
        const on = !out && (multi ? arr.includes(o.value) : value === o.value);
        return (
          <button key={String(o.value)} className={`tile ${o.image ? 'photo' : ''} ${on ? 'on' : ''} ${out ? 'out' : ''}`} aria-pressed={on} disabled={out}
            onClick={() => (multi ? onChange(on ? arr.filter((x) => x !== o.value) : [...arr, o.value]) : onChange(o.value))}>
            {o.image ? <img src={o.image} alt="" draggable={false} /> : <span className="tile-emoji" aria-hidden="true">{o.emoji}</span>}
            <span className="tile-label">{o.label}</span>
            {o.image && <span className="tile-check" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>}
            {on && avoid && !o.image && <span className="tile-x" aria-hidden="true">✕</span>}
          </button>
        );
      })}
    </div>
  );
}

/** The number on every roller thumb: 1 to 10 along the track, like the team's slider video. */
export const oneToTen = (_i: number, p: number) => String(Math.round(1 + p * 9));

/** Single questions show their own amount on the thumb ("3" days, "45" min, "<1" h). */
export function shortValue(label: string): string {
  if (/^none$/i.test(label)) return '0';
  const n = label.match(/\d+(?:–\d+)?/);
  if (!n) return label;
  return (/^less than/i.test(label) ? '<' : '') + n[0] + (label.includes('+') ? '+' : '');
}

/** Touch slider over ordered steps (the roller); nothing counts until the visitor moves or taps it. */
function StepSlider({ steps, value, onChange }: { steps: Opt[]; value: unknown; onChange: (v: any) => void }) {
  const i = steps.findIndex((s) => s.value === value);
  const n = steps.length;
  return (
    <div className={`stepslider ${i < 0 ? 'untouched' : ''}`}>
      <div className="stepslider-val" key={String(value)}>{i >= 0 ? steps[i].label : 'Slide or tap'}</div>
      <Roller big steps={n} value={i >= 0 ? i : undefined} label="Your answer" thumbText={(k) => shortValue(steps[k].label)} onChange={(k) => onChange(steps[k].value)} />
      <div className="stepslider-ticks">
        {steps.map((s, k) => (
          <button key={String(s.value)} className={k === i ? 'on' : ''} style={{ left: `${(k / (n - 1)) * 100}%` }} onClick={() => onChange(s.value)}>{s.label}</button>
        ))}
      </div>
    </div>
  );
}

/**
 * Several rating rows of the same kind (Sleep check, Stress check, Wellbeing check):
 * one roller per row, end labels left and right. Nothing moves beside the question while sliding.
 */
function RollerRows({ rows, values, steps, onSet }: {
  rows: { text: string; left: string; right: string }[];
  values: (number | undefined)[];
  steps: number;
  onSet: (i: number, v: number) => void;
}) {
  return (
    <div className="rlist">
      {rows.map((r, i) => (
        <div key={i} className={`rrow ${values[i] !== undefined ? 'done' : ''}`}>
          <div className="rhead">
            <p className="rq">{r.text}</p>
          </div>
          <div className="rline">
            <span className="rend">{r.left}</span>
            <div className="rcell">
              <Roller steps={steps} value={values[i]} label={r.text} thumbText={oneToTen} onChange={(v) => onSet(i, v)} />
            </div>
            <span className="rend">{r.right}</span>
          </div>
        </div>
      ))}
    </div>
  );
}


/**
 * Answer cards in the style of the team's app screens: glass cards with a symbol,
 * a round check and a short pop when picked. Multi questions with a max show slots on top.
 */
export function ChoiceCards({ qid, options, value, onChange, multi, max, logos, slots }: { qid: string; options: Opt[]; value: unknown; onChange: (v: any) => void; multi?: boolean; max?: number; logos?: Record<string, string>; slots?: boolean }) {
  const arr: unknown[] = Array.isArray(value) ? value : [];
  const n = options.length;
  const cols = n <= 3 ? n : n === 4 ? 4 : n <= 6 || n === 9 ? 3 : 4;
  const iconFor = (o: Opt) => {
    const logo = logos?.[String(o.value)];
    if (logo) return <img className={`cc-logo logo-${o.value}`} src={logo} alt="" />;
    const I = ICONS[`${qid}:${o.value}`];
    return I ? <I className="cc-icon" strokeWidth={1.8} aria-hidden="true" /> : null;
  };
  return (
    <>
      {multi && max && slots && (
        <div className="cc-slots" aria-hidden="true">
          {Array.from({ length: max }, (_, k) => {
            const o = options.find((x) => x.value === arr[k]);
            return <div key={k} className={`cc-slot ${o ? 'full' : ''}`}>{o ? <span key={String(o.value)} className="cc-slot-in">{iconFor(o) ?? <b>{k + 1}</b>}</span> : <Plus strokeWidth={1.6} />}</div>;
          })}
        </div>
      )}
      <div className={`cards cols-${cols} q-${qid} ${options.some((o) => o.image) ? 'has-photos' : ''}`}>
        {options.map((o, i) => {
          const on = multi ? arr.includes(o.value) : value === o.value;
          const full = !!(multi && max && arr.length >= max && !on);
          return (
            <button key={String(o.value)} className={`cc ${o.image ? 'photo' : ''} ${on ? 'on' : ''} ${full ? 'full' : ''}`} style={{ ['--i' as any]: i, ...(o.image ? { backgroundImage: `url(${o.image})` } : {}) }} aria-pressed={on}
              onClick={() => {
                if (!multi) return onChange(o.value);
                if (on) return onChange(arr.filter((x) => x !== o.value));
                if (max && arr.length >= max) return;
                onChange([...arr, o.value]);
              }}>
              <span className="cc-top">
                <span className="cc-sym">{iconFor(o)}</span>
                <span className="cc-radio" aria-hidden="true">{on && <svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9" /></svg>}</span>
              </span>
              <span className="cc-label">{o.label}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}

function Chips({ options, value, onChange, multi, max }: { options: Opt[]; value: unknown; onChange: (v: any) => void; multi?: boolean; max?: number }) {
  const arr: unknown[] = Array.isArray(value) ? value : [];
  return (
    <div className="chips">
      {options.map((o) => {
        const on = multi ? arr.includes(o.value) : value === o.value;
        const order = multi ? arr.indexOf(o.value) : -1;
        return (
          <button
            key={String(o.value)}
            className={`chip ${on ? 'on' : ''}`}
            onClick={() => {
              if (!multi) return onChange(o.value);
              if (on) return onChange(arr.filter((x) => x !== o.value));
              if (max && arr.length >= max) return;
              onChange([...arr, o.value]);
            }}
          >
            {multi && max === 3 && on && <span className="ord">{order + 1}</span>}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function QuestionView({ q, a, update, onAuto }: { q: Q; a: Answers; update: Upd; onAuto: () => void }) {
  const v = (a as any)[q.id];
  const head = (
    <>
      <h1 className="qtitle">{q.title}</h1>
      {q.help && <p className="help">{q.help}</p>}
    </>
  );

  switch (q.type) {
    case 'info':
      return (
        <div className="center">
          <h1 className="hero">{q.title}</h1>
          <p className="lead">{q.body}</p>
        </div>
      );

    case 'consent':
      return (
        <div>
          {head}
          <p className="consent">{q.body}</p>
          <ChoiceCards qid={q.id} options={q.options!} value={v} onChange={(x) => update({ C2: x })} />
          {v === 'decline' && <p className="help">No problem. You'll get a sample plan to take home instead.</p>}
        </div>
      );

    case 'text':
      return (
        <div>
          {head}
          <input className="text" autoFocus value={v ?? ''} placeholder={q.placeholder} maxLength={30} onChange={(e) => update({ [q.id]: e.target.value } as any)} onKeyDown={(e) => e.key === 'Enter' && onAuto()} />
          {q.id === 'C3' && <CoachHello name={String(v ?? '')} />}
        </div>
      );

    case 'age': {
      const age = typeof v === 'number' ? v : undefined;
      return (
        <div>
          {head}
          <AgeDial value={age} onChange={(n) => update({ C4: n })} />
          {/* under 16: Continue shows a short "sorry" screen and goes back to the start */}
        </div>
      );
    }

    case 'single':
      if (q.ui === 'slider')
        return (
          <div>
            {head}
            <StepSlider steps={q.options!} value={v} onChange={(x) => update({ [q.id]: x } as any)} />
          </div>
        );
      if (q.ui === 'pills')
        return (
          <div>
            {head}
            <div className={`cards pills q-${q.id}`}>
              {q.options!.map((o, i) => (
                <button key={String(o.value)} className={`pill ${v === o.value ? 'on' : ''}`} style={{ ['--i' as any]: i }} aria-pressed={v === o.value}
                  onClick={() => update({ [q.id]: o.value } as any)}>{o.label}</button>
              ))}
            </div>
          </div>
        );
      return (
        <div>
          {head}
          <ChoiceCards qid={q.id} options={q.options!} value={v} onChange={(x) => update({ [q.id]: x } as any)} />
          {q.withText && (
            <>
              <p className="help" style={{ marginTop: 24 }}>{q.withText}</p>
              <input className="text" value={(a as any)[`${q.id}text`] ?? ''} placeholder="Optional" maxLength={80} onChange={(e) => update({ [`${q.id}text`]: e.target.value } as any)} />
            </>
          )}
        </div>
      );

    case 'dislikes':
      // food photo tiles (N8): foods the visitor's diet (N4) already rules out are greyed out; then allergies (N4text)
      return (
        <div>
          {head}
          {/* say why some tiles are grey, so it doesn't look broken (review 10 Dec) */}
          {q.options!.some((o) => ruledOutByDiet(o.tags, a.N4)) && <p className="help diet-note">Greyed out: already left out of your {DIET_WORD[a.N4 as string] ?? 'chosen'} diet.</p>}
          <Tiles multi avoid diet={a.N4} options={q.options!} value={a.N8} onChange={(x) => update({ N8: x } as any)} />
          {q.withText && (
            <>
              <p className="help" style={{ marginTop: 20 }}>{q.withText}</p>
              <input className="text" value={a.N4text ?? ''} placeholder="Optional" maxLength={80} onChange={(e) => update({ N4text: e.target.value } as any)} />
            </>
          )}
        </div>
      );

    case 'slider-list': {
      // 1 to 10 rollers; the visitor must move or tap each one
      const arr: (number | undefined)[] = Array.isArray(v) ? v : [];
      const set = (i: number, n: number) => { const x = [...arr]; x[i] = n; update({ [q.id]: x } as any); };
      if (q.ui === 'cards') return (
        <div>
          {head}
          <MoonCards icon="stress" numbers glyphs={STRESS_GLYPHS} items={q.items!} values={arr} onSet={set} />
        </div>
      );
      return (
        <div>
          {head}
          <RollerRows steps={10} values={arr.map((x) => (x === undefined ? undefined : x - 1))} onSet={(i, k) => set(i, k + 1)}
            rows={q.items!.map((it: { text: string; anchors: string[] }) => ({ text: it.text, left: `1 · ${it.anchors[0]}`, right: `10 · ${it.anchors[1]}` }))} />
        </div>
      );
    }

    case 'multi':
      return (
        <div>
          {head}
          <ChoiceCards qid={q.id} multi max={q.max} slots={!!q.max} options={q.options!} value={v} onChange={(x) => update({ [q.id]: x } as any)} />
          {q.otherText && Array.isArray(v) && v.includes('other') && (
            <input className="text other-text" autoFocus value={(a as any)[`${q.id}text`] ?? ''} placeholder={q.otherText} maxLength={60}
              aria-label={q.otherText} onChange={(e) => update({ [`${q.id}text`]: e.target.value } as any)} />
          )}
        </div>
      );

    case 'circles':
      if (q.ui === 'slider') {
        const steps = Array.from({ length: (q.max ?? 7) - (q.min ?? 0) + 1 }, (_, k) => k + (q.min ?? 0)).map((n) => ({ value: n, label: `${n} ${n === 1 ? 'day' : 'days'}` }));
        return (
          <div>
            {head}
            <StepSlider steps={steps} value={v} onChange={(x) => update({ [q.id]: x } as any)} />
          </div>
        );
      }
      return (
        <div>
          {head}
          <div className="circles">
            {Array.from({ length: (q.max ?? 7) - (q.min ?? 0) + 1 }, (_, i) => i + (q.min ?? 0)).map((n) => (
              <button key={n} className={`circle ${v === n ? 'on' : ''}`} onClick={() => update({ [q.id]: n } as any)}>{n}</button>
            ))}
          </div>
        </div>
      );

    case 'barriers':
      return (
        <div>
          {head}
          {/* barrier cards removed (David, 11 Dec): the page asks only about pain now */}
          {!!q.options?.length && <ChoiceCards qid={q.id} multi max={2} slots options={q.options} value={a.F8barriers} onChange={(x) => update({ F8barriers: x })} />}
          {!!q.options?.length && <h2 className="sub">{q.painTitle}</h2>}
          <Chips multi options={q.painOptions!} value={a.F8pain} onChange={(x: string[]) => {
            update({ F8pain: x });
          }} />
          {(a.F8pain ?? []).includes('other') && ( // "Other" opens a field to type where (David, 10 Dec)
            <input className="text pain-other" autoFocus value={a.F8paintext ?? ''} placeholder="Where does it hurt?" maxLength={80} onChange={(e) => update({ F8paintext: e.target.value })} />
          )}
        </div>
      );

    case 'vision':
      return (
        <div>
          {head}
          <ChoiceCards qid={q.id} multi options={q.options!} value={a.B1} onChange={(x) => update({ B1: x })} />
          <input className="text" style={{ marginTop: 20 }} value={a.B1text ?? ''} placeholder={q.placeholder} maxLength={120} onChange={(e) => update({ B1text: e.target.value })} />
        </div>
      );

    case 'night':
      return (
        <div>
          {head}
          <NightTimeline bed={a.B2?.workBed ?? '23:30'} wake={a.B2?.workWake ?? '07:00'} value={a.B10 ?? {}} onChange={(x) => update({ B10: x })} />
        </div>
      );

    case 'times': {
      const t = (a.B2 ?? {}) as Record<string, string>;
      const all = () => q.fields!.reduce((o, x) => ({ ...o, [x.key]: t[x.key] ?? x.default }), {} as Record<string, string>);
      return (
        <div>
          {head}
          <div className="timewheels">
            {q.fields!.map((f) => (
              <TimeWheel key={f.key} label={f.label} value={t[f.key] ?? f.default} set={!!a.B2}
                onChange={(hhmm) => update({ B2: { ...all(), [f.key]: hhmm } })} />
            ))}
          </div>
          {!a.B2 && <div className="tw-ok"><button className="btn glass" onClick={() => update({ B2: all() })}>These times are right</button></div>}
        </div>
      );
    }

    case 'yesno-list': {
      const arr: (boolean | undefined)[] = Array.isArray(v) ? v : [];
      return (
        <div>
          {head}
          {q.type === 'yesno-list' && ( // both screening pages (PAR-Q C8, SCOFF) get a one-tap "No to all" (review 10 Dec); above the list (David, 10 Dec)
            <div className="no-all-wrap top"><button className="btn glass no-all" onClick={() => update({ [q.id]: q.items!.map(() => false) } as any)}>No to all</button></div>
          )}
          <div className="list">
            {q.items!.map((text: string, i: number) => (
              <div key={i} className={`row ${q.id === 'N9' && arr[i] !== undefined ? (arr[i] ? 'ans-yes' : 'ans-no') : ''}`}>
                <p>{text}</p>
                <div className="yn">
                  {[true, false].map((b) => (
                    <button key={String(b)} className={`chip sm ${arr[i] === b ? 'on' : ''}`} onClick={() => { const n = [...arr]; n[i] = b; for (let k = 0; k < q.items!.length; k++) if (n[k] === undefined) n[k] = undefined as any; update({ [q.id]: n } as any); }}>
                      {b ? 'Yes' : 'No'}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    case 'scale-list': {
      // same answer scale on every row: one roller per row, linked by the glow line
      const arr: (number | undefined)[] = Array.isArray(v) ? v : [];
      const items = q.items as { text: string; anchors: string[] }[];
      if (q.ui === 'pictures') return (
        <div>
          {head}
          <PictureRows items={items} values={arr} onSet={(i, n) => { const x = [...arr]; x[i] = n; update({ [q.id]: x } as any); }} />
        </div>
      );
      if (q.ui === 'cards') return (
        <div>
          {head}
          <MoonCards items={items} glyphs={q.id === 'B3' ? SLEEP_GLYPHS : undefined} values={arr} onSet={(i, n) => { const x = [...arr]; x[i] = n; update({ [q.id]: x } as any); }} />
        </div>
      );
      return (
        <div>
          {head}
          <RollerRows steps={items[0].anchors.length} values={arr} onSet={(i, n) => { const x = [...arr]; x[i] = n; update({ [q.id]: x } as any); }}
            rows={items.map((it) => ({ text: it.text, left: it.anchors[0], right: it.anchors[it.anchors.length - 1] }))} />
        </div>
      );
    }

    case 'height-weight': {
      const n2 = a.N2 ?? {};
      return (
        <div>
          {head}
          <div className="numdials">
            <NumDial label="Height" unit="cm" min={130} max={220} def={170} value={n2.heightCm} onChange={(n) => update({ N2: { ...n2, skipped: false, heightCm: n } })} />
            <NumDial label="Weight" unit="kg" min={35} max={200} def={70} value={n2.weightKg} onChange={(n) => update({ N2: { ...n2, skipped: false, weightKg: n } })} />
          </div>
          <button className={`chip ${n2.skipped ? 'on' : ''}`} onClick={() => update({ N2: { skipped: true } })}>{q.skipLabel}</button>
        </div>
      );
    }

    case 'habits': {
      const h = (a.N6 ?? {}) as Record<string, string>;
      return (
        <div>
          {head}
          <div className="list">
            {q.rows!.map((r) => (
              <div key={r.key} className="row col">
                <p>{r.label}</p>
                <Chips options={r.options} value={h[r.key]} onChange={(x) => update({ N6: { ...h, [r.key]: x } as any })} />
              </div>
            ))}
          </div>
        </div>
      );
    }

    default:
      return <div>{head}</div>;
  }
}


/**
 * Drag logic shared by the age, height and weight dials (David, 9 Dec: "has to go with the finger").
 * While the finger is down the wheel turns continuously with it (frac = the part between two numbers),
 * the value changes as each number passes the marker, and on release the wheel settles gently on the nearest number.
 * Trackpad and mouse wheel are summed up, so one flick moves a few numbers instead of flying to the end.
 */
function useDial(shown: number, min: number, max: number, set: (n: number) => void, px: number) {
  const [frac, setFrac] = useState(0);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ y: number; start: number; moved: boolean } | null>(null);
  const wheelAcc = useRef(0);
  const end = (e: React.PointerEvent) => {
    const d = drag.current; drag.current = null; setDragging(false); setFrac(0);
    if (d && !d.moved) {
      // a tap on a number picks it
      const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
      const n = Number(el?.closest('[data-n]')?.getAttribute('data-n'));
      if (Number.isFinite(n) && n > 0) set(n);
      else set(shown);
    }
  };
  return {
    frac, dragging,
    handlers: {
      onPointerDown: (e: React.PointerEvent) => {
        e.preventDefault(); (e.currentTarget as HTMLElement).focus();
        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
        drag.current = { y: e.clientY, start: shown, moved: false }; setDragging(true);
      },
      onPointerMove: (e: React.PointerEvent) => {
        const d = drag.current; if (!d) return;
        const dy = d.y - e.clientY;
        if (Math.abs(dy) > 6) d.moved = true;
        if (!d.moved) return;
        const raw = d.start + dy / px;
        const n = Math.max(min, Math.min(max, Math.round(raw)));
        const f = raw - n;
        setFrac(Math.abs(f) > 0.5 ? Math.sign(f) * 0.5 * 0.35 : f); // a soft stop at both ends
        if (n !== shown) set(n);
      },
      onPointerUp: end,
      onPointerCancel: () => { drag.current = null; setDragging(false); setFrac(0); },
      onWheel: (e: React.WheelEvent) => {
        wheelAcc.current += e.deltaY;
        const steps = Math.trunc(wheelAcc.current / 40);
        if (steps) { wheelAcc.current -= steps * 40; set(Math.max(min, Math.min(max, shown + steps))); }
      },
    },
  };
}

/** Age dial: numbers sit on a big circle (WOVE-style). Swipe up or down, scroll, use the arrow keys or tap a number. */
const AGE_MIN = 10, AGE_MAX = 99, AGE_STEP = 18; // degrees between two numbers
function AgeDial({ value, onChange }: { value?: number; onChange: (n: number) => void }) {
  const shown = value ?? 25;
  const set = (n: number) => onChange(Math.max(AGE_MIN, Math.min(AGE_MAX, n)));
  const dial = useDial(shown, AGE_MIN, AGE_MAX, set, 40);
  const nums: number[] = [];
  for (let n = Math.max(AGE_MIN, shown - 3); n <= Math.min(AGE_MAX, shown + 3); n++) nums.push(n);
  return (
    <div
      className={`agedial ${value === undefined ? 'unset' : ''} ${dial.dragging ? 'dragging' : ''}`}
      role="slider" tabIndex={0} aria-label="Age" aria-valuemin={AGE_MIN} aria-valuemax={AGE_MAX} aria-valuenow={value}
      onKeyDown={(e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); set(shown + 1); }
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); set(shown - 1); }
      }}
      {...dial.handlers}
    >
      <div className="ad-ring" />
      <div className="ad-wheel" style={{ transform: `rotate(${-(shown + dial.frac) * AGE_STEP}deg)` }}>
        {nums.map((n) => (
          <div key={n} className={`ad-item ${n === shown ? 'cur' : ''}`} style={{ transform: `rotate(${n * AGE_STEP}deg)`, opacity: Math.max(0, 1 - Math.abs(n - shown - dial.frac) * 0.3) }}>
            <i className="ad-dot" />
            <button type="button" className="ad-num" tabIndex={-1} data-n={n}>{n}</button>
          </div>
        ))}
      </div>
      <div className="ad-label">
        <b>years old</b>
        <span>{value === undefined ? `${shown}? Tap the number. Or swipe to your age.` : value < 16 ? 'Nuvo is for people aged 16 and over.' : 'Swipe or tap to change.'}</span>
      </div>
    </div>
  );
}


/** Number dial for height and weight: the same circle as the age dial, on a light page (David, 9 Dec). */
function NumDial({ value, def, min, max, unit, label, onChange }: { value?: number; def: number; min: number; max: number; unit: string; label: string; onChange: (n: number) => void }) {
  const shown = value ?? def;
  const set = (n: number) => onChange(Math.max(min, Math.min(max, n)));
  const dial = useDial(shown, min, max, set, 30);
  const nums: number[] = [];
  for (let n = Math.max(min, shown - 3); n <= Math.min(max, shown + 3); n++) nums.push(n);
  return (
    <div
      className={`agedial numdial ${value === undefined ? 'unset' : ''} ${dial.dragging ? 'dragging' : ''}`}
      role="slider" tabIndex={0} aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={value}
      onKeyDown={(e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); set(shown + 1); }
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); set(shown - 1); }
      }}
      {...dial.handlers}
    >
      <div className="ad-ring" />
      <div className="ad-wheel" style={{ transform: `rotate(${-(shown + dial.frac) * AGE_STEP}deg)` }}>
        {nums.map((n) => (
          <div key={n} className={`ad-item ${n === shown ? 'cur' : ''}`} style={{ transform: `rotate(${n * AGE_STEP}deg)`, opacity: Math.max(0, 1 - Math.abs(n - shown - dial.frac) * 0.3) }}>
            <i className="ad-dot" />
            <button type="button" className="ad-num" tabIndex={-1} data-n={n}>{n}</button>
          </div>
        ))}
      </div>
      <div className="ad-label" style={{ left: `calc(var(--cx) + var(--R) + ${60 + String(shown).length * 60}px)` }}><b>{unit}</b><span>{label}{value === undefined ? ': tap to pick' : ''}</span></div>
    </div>
  );
}

/** One column of a time wheel: the value in the middle, its neighbours fading above and below. */
function WheelCol({ value, values, onChange, fmt }: { value: number; values: number[]; onChange: (n: number) => void; fmt: (n: number) => string }) {
  const i = Math.max(0, values.indexOf(value));
  const drag = useRef<{ y: number; i: number; moved: boolean } | null>(null);
  const [off, setOff] = useState(0); // px the column is pulled by the finger, between two numbers
  const wheelAcc = useRef(0);
  const ROW = 44;
  const at = (k: number) => values[((k % values.length) + values.length) % values.length];
  return (
    <div className={`tw-col ${drag.current ? 'dragging' : ''}`}
      onWheel={(e) => { wheelAcc.current += e.deltaY; const st = Math.trunc(wheelAcc.current / 40); if (st) { wheelAcc.current -= st * 40; onChange(at(i + st)); } }}
      onPointerDown={(e) => { drag.current = { y: e.clientY, i, moved: false }; (e.currentTarget as Element).setPointerCapture?.(e.pointerId); }}
      onPointerMove={(e) => {
        const d = drag.current; if (!d) return;
        const dy = d.y - e.clientY; if (Math.abs(dy) > 6) d.moved = true; if (!d.moved) return;
        const raw = dy / ROW; const st = Math.round(raw);
        setOff(-(raw - st) * ROW);
        if (at(d.i + st) !== value) onChange(at(d.i + st));
      }}
      onPointerUp={(e) => { const d = drag.current; drag.current = null; setOff(0); if (d && !d.moved) { const r = (e.currentTarget as Element).getBoundingClientRect(); const y = e.clientY - r.top; if (y < r.height / 3) onChange(at(i - 1)); else if (y > (r.height * 2) / 3) onChange(at(i + 1)); } }}
      onPointerCancel={() => { drag.current = null; setOff(0); }}>
      <div className="tw-inner" style={{ transform: `translateY(${off}px)`, transition: off === 0 ? 'transform .25s cubic-bezier(.25,.8,.3,1)' : 'none' }}>
        <span className="tw-n far">{fmt(at(i - 1))}</span>
        <span className="tw-n cur">{fmt(value)}</span>
        <span className="tw-n far">{fmt(at(i + 1))}</span>
      </div>
    </div>
  );
}
const HOURS = Array.from({ length: 24 }, (_, k) => k);
const MINS = Array.from({ length: 12 }, (_, k) => k * 5);
const pad = (n: number) => String(n).padStart(2, '0');
/** Bedtime / wake-up wheel in a glass panel (David's "Set your bedtime" template), 24-hour clock. */
function TimeWheel({ label, value, set, onChange }: { label: string; value: string; set: boolean; onChange: (hhmm: string) => void }) {
  const [h, m] = value.split(':').map(Number);
  const mm = Math.round(m / 5) * 5 % 60;
  return (
    <div className={`tw ${set ? '' : 'unset'}`}>
      <p className="tw-label">{label}</p>
      <div className="tw-cols">
        <WheelCol value={h} values={HOURS} fmt={pad} onChange={(n) => onChange(`${pad(n)}:${pad(mm)}`)} />
        <span className="tw-colon">:</span>
        <WheelCol value={mm} values={MINS} fmt={pad} onChange={(n) => onChange(`${pad(h)}:${pad(n)}`)} />
      </div>
    </div>
  );
}
