import type { Answers } from '../types';

export interface Opt { value: string | number; label: string }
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
  showIf?: string;
  /** core = builds the PDF or a safety rule (no skip); detail = fine-tunes one line; unused = not in the PDF */
  plan?: 'core' | 'detail' | 'unused';
  under16Label?: string;
  skipLabel?: string;
  withText?: string;
  painTitle?: string;
  painOptions?: Opt[];
}

type Upd = (p: Partial<Answers>) => void;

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
          <div className="chips">
            {q.options!.map((o) => (
              <button key={o.value} className={`chip big ${v === o.value ? 'on' : ''}`} onClick={() => { update({ C2: o.value as any }); setTimeout(onAuto, 150); }}>
                {o.label}
              </button>
            ))}
          </div>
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
      return (
        <div>
          {head}
          <Chips options={q.options!} value={v} onChange={(x) => { update({ [q.id]: x } as any); if (!q.withText) setTimeout(onAuto, 220); }} />
          {q.withText && (
            <>
              <p className="help" style={{ marginTop: 24 }}>{q.withText}</p>
              <input className="text" value={(a as any)[`${q.id}text`] ?? ''} placeholder="Optional" maxLength={80} onChange={(e) => update({ [`${q.id}text`]: e.target.value } as any)} />
            </>
          )}
        </div>
      );

    case 'multi':
      return (
        <div>
          {head}
          <Chips multi max={q.max} options={q.options!} value={v} onChange={(x) => update({ [q.id]: x } as any)} />
        </div>
      );

    case 'circles':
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
          <Chips multi max={2} options={q.options!} value={a.F8barriers} onChange={(x) => update({ F8barriers: x })} />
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
          <Chips multi options={q.options!} value={a.B1} onChange={(x) => update({ B1: x })} />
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
      const arr: (number | undefined)[] = Array.isArray(v) ? v : [];
      return (
        <div>
          {head}
          <div className="list">
            {q.items!.map((it: { text: string; anchors: string[] }, i: number) => (
              <div key={i} className="row col">
                <p>{it.text}</p>
                <div className="scale">
                  {it.anchors.map((label, n) => (
                    <button key={n} className={`chip sm ${arr[i] === n ? 'on' : ''}`} onClick={() => { const x = [...arr]; x[i] = n; update({ [q.id]: x } as any); }}>{label}</button>
                  ))}
                </div>
              </div>
            ))}
          </div>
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
