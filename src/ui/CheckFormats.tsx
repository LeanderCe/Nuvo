import { useEffect, useRef, useState } from 'react';

/**
 * New answer formats for the Wellbeing screening checks (David, 9 Dec: three slider walls felt heavy).
 * The statements and answer scales stay exactly the same (ISI, PSS-4), so the scores do not change.
 */

/** A moon that empties from full (index 0, no problem) to new moon (last index, the worst answer). */
function Moon({ k, n }: { k: number; n: number }) {
  const lit = 1 - k / (n - 1); // 1 = full, 0 = new
  const dx = 2 * 30 * lit;     // the shadow disc slides from right to cover the moon
  return (
    <svg viewBox="0 0 64 64" className="moon" aria-hidden="true">
      <defs>
        <radialGradient id={`mg${k}`} cx="40%" cy="35%" r="70%"><stop offset="0" stopColor="#fff8ec" /><stop offset="1" stopColor="#f1d3ae" /></radialGradient>
        <mask id={`mm${k}`}><rect width="64" height="64" fill="#fff" /><circle cx={32 + dx} cy="32" r="30.5" fill="#000" /></mask>
      </defs>
      <circle className="moon-base" cx="32" cy="32" r="28" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" />
      <circle cx="32" cy="32" r="28" fill={`url(#mg${k})`} mask={lit >= 0.999 ? undefined : `url(#mm${k})`} />
    </svg>
  );
}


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
export function MoonCards({ items, values, onSet, icon = 'moon' }: {
  icon?: 'moon' | 'sun';
  items: { text: string; anchors: string[] }[];
  values: (number | undefined)[];
  onSet: (i: number, v: number) => void;
}) {
  const firstOpen = items.findIndex((_, i) => values[i] === undefined);
  const [cur, setCur] = useState(firstOpen === -1 ? items.length : firstOpen);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const done = cur >= items.length;
  const pick = (k: number) => {
    onSet(cur, k);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCur((c) => c + 1), 420);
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
          <div className="mc-scale">
            {items[cur].anchors.map((lab, k) => (
              <button key={k} className={`mc-opt ${values[cur] === k ? 'on' : ''}`} onClick={() => pick(k)}>
                {icon === 'moon' ? <Moon k={k} n={items[cur].anchors.length} /> : <Sun k={k} n={items[cur].anchors.length} />}
                <span>{lab}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      </div>
    </div>
  );
}

/** Lena asks each statement in a chat bubble; the visitor answers with a row of 1 to 10. Values stay 1 to 10. */
export function LenaChat({ items, values, onSet }: {
  items: { text: string; anchors: string[] }[];
  values: (number | undefined)[];
  onSet: (i: number, v: number) => void;
}) {
  const firstOpen = items.findIndex((_, i) => values[i] === undefined);
  const [open, setOpen] = useState(firstOpen === -1 ? -1 : firstOpen);
  const [typing, setTyping] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [open, typing]);
  // show Lena's bubbles up to the one being answered (or all when done)
  const lastShown = open === -1 ? items.length - 1 : Math.max(open, ...items.map((_, i) => (values[i] !== undefined ? i : -1)));
  const answer = (i: number, n: number) => {
    onSet(i, n);
    const next = items.findIndex((_, k) => k !== i && values[k] === undefined && k > i);
    if (next === -1) { setOpen(-1); return; }
    setTyping(true); setOpen(-2);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { setTyping(false); setOpen(next); }, 750);
  };
  const ask = (t: string) => t.replace(/^From 1 to 10, h/, 'H');
  return (
    <div className="lchat">
      {items.slice(0, lastShown + 1).map((it, i) => (
        <div key={i} className="lc-pair">
          <div className="lc-row lena">
            <img src="/coaches/wellbeing.svg" alt="" className="lc-face" />
            <div className="lc-bubble">{ask(it.text)}</div>
          </div>
          {values[i] !== undefined && open !== i && (
            <div className="lc-row me"><button className="lc-bubble me" onClick={() => setOpen(i)} aria-label="Change answer">{values[i]}</button></div>
          )}
          {open === i && (
            <div className="lc-answer">
              <div className="lc-nums">
                {Array.from({ length: 10 }, (_, k) => k + 1).map((n) => (
                  <button key={n} className={`lc-num ${values[i] === n ? 'on' : ''}`} onClick={() => answer(i, n)}>{n}</button>
                ))}
              </div>
              <div className="lc-ends"><span>1 · {it.anchors[0]}</span><span>10 · {it.anchors[1]}</span></div>
            </div>
          )}
        </div>
      ))}
      {typing && <div className="lc-row lena"><img src="/coaches/wellbeing.svg" alt="" className="lc-face" /><div className="lc-bubble typing"><i /><i /><i /></div></div>}
      {open === -1 && <div className="lc-row lena"><img src="/coaches/wellbeing.svg" alt="" className="lc-face" /><div className="lc-bubble">Thank you. That helps me plan your weeks.</div></div>}
      <div ref={end} />
    </div>
  );
}

/** Picture scale: every statement on one page, answered by tapping a picture instead of sliding. */
export function PictureRows({ items, values, onSet, icon = 'sun' }: {
  items: { text: string; anchors: string[] }[];
  values: (number | undefined)[];
  onSet: (i: number, v: number) => void;
  icon?: 'moon' | 'sun';
}) {
  return (
    <div className={`prows icon-${icon}`}>
      {items.map((it, i) => (
        <div key={i} className={`prow ${values[i] !== undefined ? 'done' : ''}`}>
          <p className="prow-q">{it.text}</p>
          <div className="prow-scale">
            {it.anchors.map((lab, k) => (
              <button key={k} className={`prow-opt ${values[i] === k ? 'on' : ''}`} onClick={() => onSet(i, k)} aria-label={lab}>
                {icon === 'moon' ? <Moon k={k} n={it.anchors.length} /> : <Sun k={k} n={it.anchors.length} />}
                {i === 0 && <span>{lab}</span>}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
