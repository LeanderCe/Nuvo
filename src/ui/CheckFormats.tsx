import { useEffect, useRef, useState } from 'react';

/**
 * New answer formats for the Wellbeing screening checks (David, 9 Dec: three slider walls felt heavy).
 * The statements and answer scales stay exactly the same (ISI, PSS-4), so the scores do not change.
 */

/** A sun that rises over the horizon: index 0 just under it, last index high and full. */
function Sun({ k, n }: { k: number; n: number }) {
  const up = k / (n - 1);
  const cy = 50 - up * 26;
  return (
    <svg viewBox="0 0 64 64" className="moon" aria-hidden="true">
      <defs>
        <radialGradient id={`sg${k}`} cx="45%" cy="40%" r="70%"><stop offset="0" stopColor="#fff3d6" /><stop offset="1" stopColor="#f0a874" /></radialGradient>
        <clipPath id={`sc${k}`}><rect x="0" y="0" width="64" height="48" /></clipPath>
      </defs>
      <g clipPath={`url(#sc${k})`}><circle cx="32" cy={cy} r="15" fill={`url(#sg${k})`} stroke="#d98a5a" strokeOpacity={0.5} strokeWidth="1.2" opacity={0.6 + 0.4 * up} /></g>
      <line x1="6" y1="48" x2="58" y2="48" stroke="currentColor" strokeOpacity="0.5" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Glass cylinder on the left: one layer per statement, it fills from the bottom as the visitor answers. */
function Cylinder({ n, values, cur, onJump }: { n: number; values: (number | undefined)[]; cur: number; onJump: (i: number) => void }) {
  const filled = values.filter((v) => v !== undefined).length;
  return (
    <div className="cyl" aria-label={`${filled} of ${n} answered`}>
      <div className="cyl-tube">
        {Array.from({ length: n }, (_, i) => n - 1 - i).map((i) => (
          <button key={i} className={`cyl-layer ${values[i] !== undefined ? 'set' : ''} ${i === cur ? 'now' : ''}`} onClick={() => onJump(i)} aria-label={`Statement ${i + 1}`}>
            <span className="cyl-fill" style={{ transitionDelay: `${values[i] !== undefined ? 0.05 : 0}s` }} />
          </button>
        ))}
      </div>
      <p className="cyl-count"><b>{filled}</b> of {n}</p>
    </div>
  );
}

/** One statement per card. Tap a moon to answer, the next card slides in. Values are the scale index (0 = best). */
export function MoonCards({ items, values, onSet, icon = 'moon', numbers, glyphs }: {
  icon?: 'moon' | 'sun' | 'stress';
  /** answer with a 1 to 10 row instead of moons; the value saved is the number */
  numbers?: boolean;
  /** one picture per statement, shown on its card */
  glyphs?: React.ReactNode[];
  items: { text: string; anchors: string[] }[];
  values: (number | undefined)[];
  onSet: (i: number, v: number) => void;
}) {
  const firstOpen = items.findIndex((_, i) => values[i] === undefined);
  // No "All answered" box (David, 10 Dec): after the last answer the last card stays, Continue is ready.
  const [cur, setCur] = useState(firstOpen === -1 ? items.length - 1 : firstOpen);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const done = false;
  const pick = (k: number) => {
    onSet(cur, k);
    window.clearTimeout(timer.current);
    if (cur < items.length - 1) timer.current = window.setTimeout(() => setCur((c) => Math.min(c + 1, items.length - 1)), 420);
  };
  return (
    <div className={`moons icon-${icon}`}>
      <Cylinder n={items.length} values={values} cur={cur} onJump={setCur} />
      <div className="mc-main">
      {done ? (
        <div className="mc-card mc-done" key="done">
          <p className="mc-q">All {items.length} answered.</p>
          <p className="mc-sub">Tap a layer to change an answer.</p>
        </div>
      ) : (
        <div className="mc-card" key={cur}>
          <p className="mc-n">{cur + 1} of {items.length}</p>
          <p className="mc-q">{items[cur].text}</p>
          {glyphs?.[cur] && <div className="mc-glyph">{glyphs[cur]}</div>}
          {numbers ? (
            <div className="mc-numbers">
              <div className="mc-nums">
                {Array.from({ length: 10 }, (_, k) => k + 1).map((n) => (
                  <button key={n} className={`mc-num ${values[cur] === n ? 'on' : ''}`} onClick={() => pick(n)}>{n}</button>
                ))}
              </div>
              <div className="mc-ends"><span>1 · {items[cur].anchors[0]}</span><span>10 · {items[cur].anchors[1]}</span></div>
            </div>
          ) : (
          <div className="mc-scale">
            {items[cur].anchors.map((lab, k) => (
              <button key={k} className={`mc-opt ${values[cur] === k ? 'on' : ''}`} onClick={() => pick(k)}>
                {icon === 'moon' ? <b className="mc-k">{k}</b> : <Sun k={k} n={items[cur].anchors.length} />}
                <span>{lab}</span>
              </button>
            ))}
          </div>
          )}
        </div>
      )}
      </div>
    </div>
  );
}

/** Wellbeing check pictures: each one shows its own statement, p goes from 0 (at no time) to 1 (all of the time). */
type Kind = 'smile' | 'calm' | 'battery' | 'sunrise' | 'week';
function Pic({ kind, p }: { kind: Kind; p: number }) {
  const st = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (kind === 'smile') {
    const c = 40 + (p - 0.25) * 18; // mouth curve: slightly down to a wide smile
    return <svg viewBox="0 0 64 64" className="pic"><circle cx="32" cy="32" r="22" {...st} /><circle cx="24" cy="27" r="2.2" fill="currentColor" /><circle cx="40" cy="27" r="2.2" fill="currentColor" /><path d={`M21 39 Q32 ${c} 43 39`} {...st} /></svg>;
  }
  if (kind === 'calm') {
    const a = (1 - p) * 9; // rough water to a flat calm line
    const wave = (y: number) => `M8 ${y} q6 ${-a} 12 0 t12 0 t12 0 t12 0`;
    return <svg viewBox="0 0 64 64" className="pic"><path d={wave(26)} {...st} /><path d={wave(38)} {...st} opacity={0.6} /></svg>;
  }
  if (kind === 'battery') {
    const w = 4 + p * 32;
    return <svg viewBox="0 0 64 64" className="pic"><rect x="10" y="21" width="40" height="22" rx="5" {...st} /><rect x="51" y="27" width="4" height="10" rx="1.5" fill="currentColor" /><rect x="12.5" y="23.5" width={w} height="17" rx="3" className="pic-fill" style={{ fill: p < 0.3 ? '#d9774f' : p < 0.7 ? '#e3a86b' : '#8fae78' }} /></svg>;
  }
  if (kind === 'sunrise') {
    const cy = 46 - p * 20;
    return <svg viewBox="0 0 64 64" className="pic"><defs><clipPath id={`sr${Math.round(p * 10)}`}><rect x="0" y="0" width="64" height="46" /></clipPath></defs>
      <g clipPath={`url(#sr${Math.round(p * 10)})`}><circle cx="32" cy={cy} r="10" {...st} />{p > 0.35 && [0, 45, 90, 135, 180].map((r) => <line key={r} x1="32" y1={cy - 14} x2="32" y2={cy - 18} {...st} transform={`rotate(${r - 90} 32 ${cy})`} />)}</g>
      <line x1="8" y1="46" x2="56" y2="46" {...st} /></svg>;
  }
  // a week calendar whose days fill with highlights: "my daily life has been filled with things that interest me"
  const lit = Math.round(p * 7);
  return <svg viewBox="0 0 64 64" className="pic"><rect x="9" y="13" width="46" height="40" rx="6" {...st} /><line x1="9" y1="23" x2="55" y2="23" {...st} />
    <line x1="21" y1="9" x2="21" y2="16" {...st} /><line x1="43" y1="9" x2="43" y2="16" {...st} />
    {Array.from({ length: 7 }, (_, d) => { const cx = 17 + (d % 4) * 10, cy = 33 + Math.floor(d / 4) * 11; return d < lit
      ? <path key={d} d={`M${cx} ${cy - 4.2} l1.3 2.8 3 .4 -2.2 2.1 .5 3 -2.6 -1.5 -2.6 1.5 .5 -3 -2.2 -2.1 3 -.4z`} className="pic-fill" style={{ fill: '#e3a86b' }} />
      : <circle key={d} cx={cx} cy={cy} r="1.6" fill="currentColor" opacity={0.45} />; })}
  </svg>;
}
const WHO5_KINDS: Kind[] = ['smile', 'calm', 'battery', 'sunrise', 'week'];

/** Picture scale: every statement on one page, answered by tapping a picture instead of sliding. */
export function PictureRows({ items, values, onSet }: {
  items: { text: string; anchors: string[] }[];
  values: (number | undefined)[];
  onSet: (i: number, v: number) => void;
}) {
  return (
    <div className="prows">
      {items.map((it, i) => (
        <div key={i} className={`prow ${values[i] !== undefined ? 'done' : ''}`}>
          <p className="prow-q">{it.text}</p>
          <div className="prow-scale">
            {it.anchors.map((lab, k) => (
              <button key={k} className={`prow-opt ${values[i] === k ? 'on' : ''}`} onClick={() => onSet(i, k)} aria-label={lab}>
                <Pic kind={WHO5_KINDS[i % WHO5_KINDS.length]} p={k / (it.anchors.length - 1)} />
                {i === 0 && <span>{lab}</span>}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Sleep check (ISI) in David's 11 Dec format: one statement at a time on a full-page blue gradient,
 * answers as big stacked words, a "1 of 7" tally on top. The page gradient (drawn by App, .sleep-bg)
 * gets darker with every answer; the scale and the saved values (0 to 4) do not change.
 */
export function SleepFlow({ items, values, onSet }: {
  items: { text: string; anchors: string[] }[];
  values: (number | undefined)[];
  onSet: (i: number, v: number) => void;
}) {
  const firstOpen = items.findIndex((_, i) => values[i] === undefined);
  const [cur, setCur] = useState(firstOpen === -1 ? items.length - 1 : firstOpen);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const answered = values.filter((v) => v !== undefined).length;
  const allDone = answered === items.length;
  const pick = (k: number) => {
    onSet(cur, k);
    window.clearTimeout(timer.current);
    const next = items.findIndex((_, i) => i !== cur && values[i] === undefined);
    if (next !== -1) timer.current = window.setTimeout(() => setCur(next), 450);
  };
  return (
    <div className="sf">
      <div className="sf-tally" role="tablist" aria-label="Sleep check questions">
        <span className="sf-count">{cur + 1} of {items.length}</span>
        <span className="sf-dashes">
          {items.map((_, i) => (
            <button key={i} aria-label={`Question ${i + 1}`} className={`${values[i] !== undefined ? 'set' : ''} ${i === cur ? 'now' : ''}`} onClick={() => setCur(i)} />
          ))}
        </span>
      </div>
      <div className="sf-card" key={cur}>
        <p className="sf-q">{items[cur].text}</p>
        <div className="sf-opts">
          {items[cur].anchors.map((lab, k) => (
            <button key={k} className={`sf-opt ${values[cur] === k ? 'on' : ''} ${values[cur] !== undefined && values[cur] !== k ? 'off' : ''}`} onClick={() => pick(k)}>
              {lab}
            </button>
          ))}
        </div>
      </div>
      <p className={`sf-end ${allDone ? 'show' : ''}`} aria-live="polite">{allDone ? 'All 7 done. Tap Continue.' : ''}</p>
    </div>
  );
}
