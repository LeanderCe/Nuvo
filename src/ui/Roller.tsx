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

  // settle the thumb on its step with a critically damped spring (no overshoot), timed by the real frame time,
  // so it feels the same on 60 Hz and 120 Hz iPads. While dragging the thumb sits exactly under the finger.
  useEffect(() => {
    const s = st.current;
    cancelAnimationFrame(s.raf);
    if (drag !== null) { s.pos = drag; s.vel = 0; setPos(drag); onPos?.(drag); return; }
    let last = performance.now();
    const W = 22; // natural frequency: about 0.25 s to settle
    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000); last = now;
      const f = -W * W * (s.pos - live) - 2 * W * s.vel;
      s.vel += f * dt; s.pos += s.vel * dt;
      if (Math.abs(s.pos - live) < 0.0005 && Math.abs(s.vel) < 0.002) { s.pos = live; s.vel = 0; setPos(live); onPos?.(live); return; }
      setPos(s.pos); onPos?.(s.pos);
      s.raf = requestAnimationFrame(tick);
    };
    s.raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(s.raf);
  }, [live, drag === null]);

  useLayoutEffect(() => { onPos?.(st.current.pos); }, []);

  const grab = useRef(0); // where on the thumb the finger landed, so the thumb does not jump under it
  const fracAt = (x: number) => {
    const r = track.current!.getBoundingClientRect();
    return Math.min(1, Math.max(0, (x - r.left) / r.width - grab.current));
  };
  const snap = (f: number) => Math.round(f * (steps - 1));

  const down = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const r = track.current!.getBoundingClientRect();
    const at = (e.clientX - r.left) / r.width;
    // finger on the thumb: keep the offset; finger elsewhere on the track: the thumb glides there
    grab.current = Math.abs(at - st.current.pos) * r.width < 34 && value !== undefined ? at - st.current.pos : 0;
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
    setDrag(null); grab.current = 0;
  };
  // a cancelled touch keeps the last value instead of jumping
  const cancel = () => { if (drag === null) return; setDrag(null); grab.current = 0; };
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
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} onKeyDown={key}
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
