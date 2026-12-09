import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * Thin horizontal "roller" (David, 8 Dec 2026, from a slider concept video):
 * a glass track whose brand gradient fill gets darker the further it goes,
 * a glass thumb that follows the finger and springs onto the nearest step.
 * Nothing counts until the visitor drags or taps it.
 */
export function Roller({ steps, value, onChange, onPos, thumbText, label, big }: {
  steps: number;
  value: number | undefined;
  onChange: (i: number) => void;
  /** reports the animated position (0..1) every frame, for the path between rows */
  onPos?: (p: number) => void;
  /** text inside the thumb, from the step and the live position (0..1); empty = a dot */
  thumbText?: (i: number, p: number) => string;
  /** accessible name */
  label: string;
  big?: boolean;
}) {
  const track = useRef<HTMLDivElement>(null);
  const target = value === undefined ? 0.5 : value / (steps - 1);
  const [pos, setPos] = useState(target);
  const [drag, setDrag] = useState<number | null>(null);
  const st = useRef({ pos: target, vel: 0, raf: 0 });
  const live = drag ?? target;

  // spring the thumb towards its step (follows the finger directly while dragging)
  useEffect(() => {
    const s = st.current;
    cancelAnimationFrame(s.raf);
    if (drag !== null) { s.pos = drag; s.vel = 0; setPos(drag); onPos?.(drag); return; }
    const tick = () => {
      const f = -320 * (s.pos - live) - 24 * s.vel; // stiffness, damping
      s.vel += f / 60; s.pos += s.vel / 60;
      if (Math.abs(s.pos - live) < 0.0005 && Math.abs(s.vel) < 0.001) { s.pos = live; s.vel = 0; setPos(live); onPos?.(live); return; }
      setPos(s.pos); onPos?.(s.pos);
      s.raf = requestAnimationFrame(tick);
    };
    s.raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(s.raf);
  }, [live, drag === null]);

  useLayoutEffect(() => { onPos?.(st.current.pos); }, []);

  const fracAt = (x: number) => {
    const r = track.current!.getBoundingClientRect();
    return Math.min(1, Math.max(0, (x - r.left) / r.width));
  };
  const snap = (f: number) => Math.round(f * (steps - 1));

  const down = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const f = fracAt(e.clientX);
    setDrag(f);
    if (snap(f) !== value) onChange(snap(f));
  };
  const move = (e: React.PointerEvent) => {
    if (drag === null) return;
    const f = fracAt(e.clientX);
    setDrag(f);
    if (snap(f) !== value) onChange(snap(f));
  };
  const up = (e: React.PointerEvent) => {
    if (drag === null) return;
    onChange(snap(fracAt(e.clientX)));
    setDrag(null);
  };
  const key = (e: React.KeyboardEvent) => {
    const cur = value ?? Math.floor((steps - 1) / 2);
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); onChange(Math.min(steps - 1, value === undefined ? cur : cur + 1)); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); onChange(Math.max(0, value === undefined ? cur : cur - 1)); }
  };

  const p = Math.min(1, Math.max(0, pos));
  const text = (value !== undefined || drag !== null) && thumbText ? thumbText(value ?? snap(p), p) : '';
  return (
    <div className={`roller ${big ? 'big' : ''} ${value === undefined ? 'untouched' : ''} ${drag !== null ? 'dragging' : ''}`}
      role="slider" tabIndex={0} aria-label={label} aria-valuemin={0} aria-valuemax={steps - 1} aria-valuenow={value}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
      style={{ ['--p' as any]: p }}>
      <div className="roller-track" ref={track}>
        <div className="roller-fill" />
        <div className="roller-ticks" aria-hidden="true">
          {Array.from({ length: steps }, (_, k) => <i key={k} className={value !== undefined && k <= value ? 'on' : ''} />)}
        </div>
        <div className="roller-thumb" aria-hidden="true">
          <span className="roller-shine" />
          {text ? <span key={text} className="roller-num">{text}</span> : <span className="roller-dot" />}
        </div>
      </div>
    </div>
  );
}
