import type { Answers } from '../types';
import { useLayoutEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { Roller } from './Roller';
import { ICONS } from './icons';

/** emoji now; Joshua can add "image": "/img/foods/eggs.png" later and it is shown instead */
export interface Opt { value: string | number; label: string; emoji?: string; image?: string }
export interface Q {
  id: string;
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
  ui?: 'slider';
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
function Tiles({ options, value, onChange, multi, avoid }: { options: Opt[]; value: unknown; onChange: (v: any) => void; multi?: boolean; avoid?: boolean }) {
  const arr: unknown[] = Array.isArray(value) ? value : [];
  return (
    <div className={`tiles ${avoid ? 'avoid' : ''}`}>
      {options.map((o) => {
        const on = multi ? arr.includes(o.value) : value === o.value;
        return (
          <button key={String(o.value)} className={`tile ${on ? 'on' : ''}`} aria-pressed={on}
            onClick={() => (multi ? onChange(on ? arr.filter((x) => x !== o.value) : [...arr, o.value]) : onChange(o.value))}>
            {o.image ? <img src={o.image} alt="" /> : <span className="tile-emoji" aria-hidden="true">{o.emoji}</span>}
            <span className="tile-label">{o.label}</span>
            {on && avoid && <span className="tile-x" aria-hidden="true">✕</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Touch slider over ordered steps (the roller); nothing counts until the visitor moves or taps it. */
function StepSlider({ steps, value, onChange }: { steps: Opt[]; value: unknown; onChange: (v: any) => void }) {
  const i = steps.findIndex((s) => s.value === value);
  const n = steps.length;
  return (
    <div className={`stepslider ${i < 0 ? 'untouched' : ''}`}>
      <div className="stepslider-val" key={String(value)}>{i >= 0 ? steps[i].label : 'Slide or tap'}</div>
      <Roller big steps={n} value={i >= 0 ? i : undefined} label="Your answer" onChange={(k) => onChange(steps[k].value)} />
      <div className="stepslider-ticks">
        {steps.map((s, k) => (
          <button key={String(s.value)} className={k === i ? 'on' : ''} style={{ left: `${(k / (n - 1)) * 100}%` }} onClick={() => onChange(s.value)}>{s.label}</button>
        ))}
      </div>
    </div>
  );
}

/** Points through the thumbs, as one smooth curve (Catmull-Rom as cubic Beziers). */
function smoothPath(pts: { x: number; y: number }[]): string {
  if (pts.length < 2) return '';
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

/**
 * Several rating rows of the same kind (Sleep check, Stress check, Wellbeing check):
 * one roller per row, end labels left and right, and a soft glowing line that links
 * every answered row, so the answers draw the visitor's own profile as they go.
 */
function RollerRows({ rows, values, steps, onSet, thumbText, valueText }: {
  rows: { text: string; left: string; right: string }[];
  values: (number | undefined)[];
  steps: number;
  onSet: (i: number, v: number) => void;
  thumbText?: (v: number) => string;
  valueText: (i: number, v: number) => string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const cells = useRef<(HTMLDivElement | null)[]>([]);
  const pos = useRef<number[]>([]);
  const [, force] = useState(0);
  const [geo, setGeo] = useState<{ w: number; h: number; cells: { x: number; y: number; w: number }[] } | null>(null);

  useLayoutEffect(() => {
    const measure = () => {
      const box = wrap.current?.getBoundingClientRect();
      if (!box) return;
      setGeo({ w: box.width, h: box.height, cells: cells.current.map((c) => {
        const r = c?.getBoundingClientRect();
        return r ? { x: r.left - box.left, y: r.top - box.top + r.height / 2, w: r.width } : { x: 0, y: 0, w: 0 };
      }) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (wrap.current) ro.observe(wrap.current);
    return () => ro.disconnect();
  }, [rows.length]);

  const raf = useRef(0);
  const onPos = (i: number, p: number) => {
    pos.current[i] = p;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => force((n) => n + 1));
  };

  const pts = geo ? rows.map((_, i) => i).filter((i) => values[i] !== undefined && geo.cells[i])
    .map((i) => ({ x: geo.cells[i].x + (pos.current[i] ?? 0.5) * geo.cells[i].w, y: geo.cells[i].y })) : [];
  const answered = pts.length;

  return (
    <div className="rlist" ref={wrap}>
      {geo && answered > 0 && (
        <svg className="rglow" width={geo.w} height={geo.h} aria-hidden="true">
          <defs>
            <linearGradient id="rglow-g" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#f2c9a5" /><stop offset="0.5" stopColor="#d9a074" /><stop offset="1" stopColor="#b9805a" />
            </linearGradient>
            <filter id="rglow-blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9" /></filter>
          </defs>
          {answered > 1 && <path key={answered} className="rglow-path" d={smoothPath(pts)} pathLength={1} stroke="url(#rglow-g)" strokeWidth={22} fill="none" strokeLinecap="round" strokeLinejoin="round" filter="url(#rglow-blur)" />}
          {pts.map((p, k) => <circle key={k} cx={p.x} cy={p.y} r={20} fill="#e9b88f" filter="url(#rglow-blur)" className="rglow-dot" />)}
        </svg>
      )}
      {rows.map((r, i) => (
        <div key={i} className={`rrow ${values[i] !== undefined ? 'done' : ''}`}>
          <div className="rhead">
            <p className="rq">{r.text}</p>
            {values[i] !== undefined && <span key={String(values[i])} className="rval">{valueText(i, values[i]!)}</span>}
          </div>
          <div className="rline">
            <span className="rend">{r.left}</span>
            <div className="rcell" ref={(el) => { cells.current[i] = el; }}>
              <Roller steps={steps} value={values[i]} label={r.text} thumbText={thumbText} onChange={(v) => onSet(i, v)} onPos={(p) => onPos(i, p)} />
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
      <div className={`cards cols-${cols}`}>
        {options.map((o, i) => {
          const on = multi ? arr.includes(o.value) : value === o.value;
          const full = !!(multi && max && arr.length >= max && !on);
          return (
            <button key={String(o.value)} className={`cc ${on ? 'on' : ''} ${full ? 'full' : ''}`} style={{ ['--i' as any]: i }} aria-pressed={on}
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
          <ChoiceCards qid={q.id} options={q.options!} value={v} onChange={(x) => { update({ C2: x }); setTimeout(onAuto, 260); }} />
          {v === 'decline' && <p className="help">No problem. You'll get a sample plan to take home instead.</p>}
        </div>
      );

    case 'text':
      return (
        <div>
          {head}
          <input className="text" autoFocus value={v ?? ''} placeholder={q.placeholder} maxLength={30} onChange={(e) => update({ [q.id]: e.target.value } as any)} onKeyDown={(e) => e.key === 'Enter' && onAuto()} />
        </div>
      );

    case 'age': {
      const age = typeof v === 'number' ? v : undefined;
      return (
        <div>
          {head}
          <div className="stepper">
            <button className="btn round" onClick={() => update({ C4: Math.max(16, (age ?? 25) - 1) })}>−</button>
            <input inputMode="numeric" value={age ?? ''} placeholder="25" onChange={(e) => {
              const n = parseInt(e.target.value.replace(/\D/g, ''), 10);
              update({ C4: Number.isFinite(n) ? Math.min(99, n) : undefined });
            }} />
            <button className="btn round" onClick={() => update({ C4: Math.min(99, (age ?? 24) + 1) })}>+</button>
          </div>
          {age !== undefined && age < 16 && <p className="help">For under 16, tap the button below.</p>}
          <button className={`chip ${v === 'under16' ? 'on' : ''}`} onClick={() => update({ C4: 'under16' })}>{q.under16Label}</button>
          {v === 'under16' && <p className="help">Thanks for stopping by! You'll get a sample plan to take home.</p>}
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
      return (
        <div>
          {head}
          <ChoiceCards qid={q.id} options={q.options!} value={v} onChange={(x) => { update({ [q.id]: x } as any); if (!q.withText) setTimeout(onAuto, 320); }} />
          {q.withText && (
            <>
              <p className="help" style={{ marginTop: 24 }}>{q.withText}</p>
              <input className="text" value={(a as any)[`${q.id}text`] ?? ''} placeholder="Optional" maxLength={80} onChange={(e) => update({ [`${q.id}text`]: e.target.value } as any)} />
            </>
          )}
        </div>
      );

    case 'diet':
      // one screen: how you eat (N4) + foods you won't eat (N8) + free text (N4text)
      return (
        <div>
          {head}
          <Tiles options={q.options!} value={v} onChange={(x) => update({ N4: x } as any)} />
          <h2 className="subq">{q.avoidTitle}</h2>
          <p className="help">Optional. Tap everything you won't eat.</p>
          <Tiles multi avoid options={q.avoidOptions!} value={a.N8} onChange={(x) => update({ N8: x } as any)} />
          {q.withText && (
            <>
              <p className="help" style={{ marginTop: 20 }}>{q.withText}</p>
              <input className="text" value={a.N4text ?? ''} placeholder="Optional" maxLength={80} onChange={(e) => update({ N4text: e.target.value } as any)} />
            </>
          )}
        </div>
      );

    case 'slider-list': {
      // 0 to 10 rollers; the visitor must move or tap each one
      const arr: (number | undefined)[] = Array.isArray(v) ? v : [];
      const set = (i: number, n: number) => { const x = [...arr]; x[i] = n; update({ [q.id]: x } as any); };
      return (
        <div>
          {head}
          <RollerRows steps={11} values={arr} onSet={set} thumbText={(n) => String(n)} valueText={(_, n) => `${n} of 10`}
            rows={q.items!.map((it: { text: string; anchors: string[] }) => ({ text: it.text, left: `0 · ${it.anchors[0]}`, right: `10 · ${it.anchors[1]}` }))} />
        </div>
      );
    }

    case 'multi':
      return (
        <div>
          {head}
          <ChoiceCards qid={q.id} multi max={q.max} slots={!!q.max} options={q.options!} value={v} onChange={(x) => update({ [q.id]: x } as any)} />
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
              <button key={n} className={`circle ${v === n ? 'on' : ''}`} onClick={() => { update({ [q.id]: n } as any); setTimeout(onAuto, 220); }}>{n}</button>
            ))}
          </div>
        </div>
      );

    case 'barriers':
      return (
        <div>
          {head}
          <ChoiceCards qid={q.id} multi max={2} slots options={q.options!} value={a.F8barriers} onChange={(x) => update({ F8barriers: x })} />
          <h2 className="sub">{q.painTitle}</h2>
          <Chips multi options={q.painOptions!} value={a.F8pain} onChange={(x: string[]) => {
            const last = x[x.length - 1];
            update({ F8pain: last === 'none' ? ['none'] : x.filter((y) => y !== 'none') });
          }} />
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

    case 'times': {
      const t = a.B2 ?? {};
      return (
        <div>
          {head}
          <div className="times">
            {q.fields!.map((f) => (
              <label key={f.key}>
                <span>{f.label}</span>
                <input type="time" value={(t as any)[f.key] ?? f.default} onChange={(e) => update({ B2: { ...q.fields!.reduce((o, x) => ({ ...o, [x.key]: (t as any)[x.key] ?? x.default }), {}), [f.key]: e.target.value } })}
                  onFocus={() => { if (!(t as any)[f.key]) update({ B2: q.fields!.reduce((o, x) => ({ ...o, [x.key]: (t as any)[x.key] ?? x.default }), {}) }); }} />
              </label>
            ))}
          </div>
          {!a.B2 && <button className="chip" onClick={() => update({ B2: q.fields!.reduce((o, x) => ({ ...o, [x.key]: x.default }), {}) })}>These times are right</button>}
        </div>
      );
    }

    case 'yesno-list': {
      const arr: (boolean | undefined)[] = Array.isArray(v) ? v : [];
      return (
        <div>
          {head}
          <div className="list">
            {q.items!.map((text: string, i: number) => (
              <div key={i} className="row">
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
      return (
        <div>
          {head}
          <RollerRows steps={items[0].anchors.length} values={arr} onSet={(i, n) => { const x = [...arr]; x[i] = n; update({ [q.id]: x } as any); }}
            valueText={(i, n) => items[i].anchors[n]}
            rows={items.map((it) => ({ text: it.text, left: it.anchors[0], right: it.anchors[it.anchors.length - 1] }))} />
        </div>
      );
    }

    case 'height-weight': {
      const n2 = a.N2 ?? {};
      return (
        <div>
          {head}
          <div className="times">
            <label><span>Height (cm)</span><input inputMode="numeric" value={n2.heightCm ?? ''} placeholder="175" onChange={(e) => update({ N2: { ...n2, skipped: false, heightCm: Number(e.target.value.replace(/\D/g, '')) || undefined } })} /></label>
            <label><span>Weight (kg)</span><input inputMode="decimal" value={n2.weightKg ?? ''} placeholder="70" onChange={(e) => update({ N2: { ...n2, skipped: false, weightKg: Number(e.target.value.replace(/[^\d.]/g, '')) || undefined } })} /></label>
          </div>
          <button className={`chip ${n2.skipped ? 'on' : ''}`} onClick={() => { update({ N2: { skipped: true } }); setTimeout(onAuto, 220); }}>{q.skipLabel}</button>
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
