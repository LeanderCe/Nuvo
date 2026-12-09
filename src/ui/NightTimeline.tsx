import { useRef } from 'react';

/**
 * Night timeline (David, 9 Dec): the visitor draws their usual work-day night instead of rating sentences.
 * An extra picture only: it is not scored and does not change the plan. The Sleep check (ISI) stays as it is.
 * Ends come from the bedtime question (B2), so the strip matches their own night.
 */
export type Night = { fallAsleepMin?: number; wakeUps?: number[]; earlyMin?: number };
const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const fmt = (min: number) => { const x = ((Math.round(min) % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
const MAX_ASLEEP = 120, MAX_EARLY = 180, MAX_WAKES = 4;

export function NightTimeline({ bed = '23:30', wake = '07:00', value, onChange }: { bed?: string; wake?: string; value: Night; onChange: (v: Night) => void }) {
  const b = toMin(bed); let w = toMin(wake); if (w <= b) w += 1440;
  const span = Math.max(240, w - b);
  const fall = value.fallAsleepMin ?? 0, early = value.earlyMin ?? 0, wakes = value.wakeUps ?? [];
  const strip = useRef<HTMLDivElement>(null);
  const drag = useRef<null | 'fall' | 'early'>(null);
  const moved = useRef(false);
  const at = (clientX: number) => { const r = strip.current!.getBoundingClientRect(); return Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * span; };
  const snap = (m: number) => Math.round(m / 5) * 5;
  const pct = (m: number) => `${(m / span) * 100}%`;

  const onDown = (e: React.PointerEvent, what: 'fall' | 'early') => { e.stopPropagation(); drag.current = what; moved.current = false; strip.current!.setPointerCapture(e.pointerId); };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current) return; moved.current = true;
    const m = at(e.clientX);
    if (drag.current === 'fall') onChange({ ...value, fallAsleepMin: Math.max(0, Math.min(MAX_ASLEEP, snap(m))) });
    else onChange({ ...value, earlyMin: Math.max(0, Math.min(MAX_EARLY, snap(span - m))) });
  };
  const onUp = (e: React.PointerEvent) => {
    const was = drag.current; drag.current = null;
    if (was || moved.current) return;
    // a tap on the strip adds a wake-up (between falling asleep and waking)
    const m = snap(at(e.clientX));
    if (m <= fall + 10 || m >= span - early - 10) return;
    if (wakes.length >= MAX_WAKES) return;
    onChange({ ...value, wakeUps: [...wakes, m].sort((x, y) => x - y) });
  };
  const removeWake = (i: number) => onChange({ ...value, wakeUps: wakes.filter((_, k) => k !== i) });

  const parts = [
    fall ? `you fall asleep after about ${fall} min` : 'you fall asleep right away',
    wakes.length ? `wake up ${wakes.length === 1 ? 'once' : `${wakes.length} times`} in the night` : 'sleep through',
    early ? `and wake ${early} min before your alarm` : 'and wake with your alarm',
  ];
  return (
    <div className="night">
      <div className="nt-steps">
        <span><b>1</b> Drag the moon to when you usually fall asleep</span>
        <span><b>2</b> Tap the night where you often wake up</span>
        <span><b>3</b> Drag the sun if you wake too early</span>
      </div>
      <div ref={strip} className="nt-strip" onPointerDown={() => { if (!drag.current) moved.current = false; }} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => (drag.current = null)}>
        <div className="nt-stars" aria-hidden="true" />
        {/* hour marks along the night */}
        {Array.from({ length: 30 }, (_, k) => (Math.ceil(b / 60) + k) * 60 - b).filter((m) => m > 0 && m < span).map((m) => (
          <div key={m} className="nt-hour" style={{ left: pct(m) }} aria-hidden="true"><i /><span>{fmt(b + m).slice(0, 2)}</span></div>
        ))}
        <div className="nt-awake start" style={{ left: 0, width: pct(fall) }} />
        <div className="nt-awake end" style={{ right: 0, width: pct(early) }} />
        {wakes.map((m, i) => (
          <button key={i} className="nt-wake" style={{ left: pct(m) }} onPointerUp={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); removeWake(i); }} aria-label={`Woke up around ${fmt(b + m)}, tap to remove`}>
            <i /><span>{fmt(b + m)}</span>
          </button>
        ))}
        <button className="nt-handle moon" style={{ left: pct(fall) }} onPointerDown={(e) => onDown(e, 'fall')} aria-label={`Fall asleep after ${fall} minutes`}>
          <svg viewBox="0 0 32 32"><path d="M21 4a12 12 0 1 0 7 21A10 10 0 0 1 21 4z" fill="#fff4e4" /></svg>
          <span>{fmt(b + fall)}</span>
        </button>
        <button className="nt-handle sun" style={{ left: pct(span - early) }} onPointerDown={(e) => onDown(e, 'early')} aria-label={`Wake ${early} minutes early`}>
          <svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="7" fill="#ffd9a8" />{Array.from({ length: 8 }, (_, k) => <line key={k} x1="16" y1="3" x2="16" y2="6.5" stroke="#ffd9a8" strokeWidth="2.2" strokeLinecap="round" transform={`rotate(${k * 45} 16 16)`} />)}</svg>
          <span>{fmt(b + span - early)}</span>
        </button>
      </div>
      <div className="nt-ends"><span>Lights out {fmt(b)}</span><span>Alarm {fmt(b + span)}</span></div>
      <p className="nt-sum">So on a work night, {parts[0]}, {parts[1]}, {parts[2]}.</p>
    </div>
  );
}
