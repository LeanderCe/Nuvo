/**
 * Small confetti blast in the brand colours, shot upward from the button that was pressed (David, 9 Dec).
 * Plain DOM + Web Animations, no library, works offline. Every press makes its own burst.
 */
const COLOURS = ['#E0703F', '#5F86C9', '#7FA865', '#F2B36F', '#D9774F', '#8FA9CF', '#9AB784'];

export function confettiFrom(el: Element | null, count = 46) {
  if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = el.getBoundingClientRect();
  const x0 = r.left + r.width / 2, y0 = r.top + r.height / 2;
  const layer = document.createElement('div');
  layer.className = 'confetti-layer';
  document.body.appendChild(layer);
  for (let i = 0; i < count; i++) {
    const p = document.createElement('i');
    const w = 8 + Math.random() * 7, h = Math.random() < 0.4 ? w : w * (0.4 + Math.random() * 0.5);
    p.style.cssText = `left:${x0}px;top:${y0}px;width:${w}px;height:${h}px;background:${COLOURS[i % COLOURS.length]};border-radius:${Math.random() < 0.3 ? '50%' : '2px'}`;
    layer.appendChild(p);
    // a focused cone pointing up from the button
    const ang = (-90 + (Math.random() - 0.5) * 70) * Math.PI / 180;
    const v = 260 + Math.random() * 260;
    const dx = Math.cos(ang) * v, dy = Math.sin(ang) * v;
    const fall = 160 + Math.random() * 180, spin = (Math.random() - 0.5) * 900;
    p.animate([
      { transform: 'translate(-50%, -50%) rotate(0deg)', opacity: 1 },
      { transform: `translate(calc(-50% + ${dx * 0.8}px), calc(-50% + ${dy * 0.8}px)) rotate(${spin * 0.5}deg)`, opacity: 1, offset: 0.45 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + fall}px)) rotate(${spin}deg)`, opacity: 0 },
    ], { duration: 1100 + Math.random() * 500, easing: 'cubic-bezier(.15,.7,.35,1)', fill: 'forwards' });
  }
  setTimeout(() => layer.remove(), 1800);
}
