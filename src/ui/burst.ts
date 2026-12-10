/**
 * Start-button motion (v2, David 8 Dec): the three colours of the logo line melt and flow down the page
 * as soft, blurred gradients (no hard edges), blend into one warm wash that fills the screen, then fade
 * into the first question. Orange (Fitness) from the left part of the line, blue (Nutrition) from the
 * middle, green (Wellbeing) from the right. Plain DOM on document.body, so it stays on top while React
 * swaps the start screen for the first question. Only transform and opacity animate, so it stays smooth.
 */
const EASE = 'cubic-bezier(.45,0,.15,1)';

export function playBurst(rects: DOMRect[]): { done: Promise<void>; release: () => void } {
  const W = window.innerWidth, H = window.innerHeight;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const box = document.createElement('div');
  box.className = 'burst';
  document.body.appendChild(box);
  const d = (ms: number) => (reduce ? 1 : ms);

  // a soft wash of all three colours that fades in under the blobs, so no dark gaps stay
  const wash = document.createElement('div');
  wash.className = 'burst-wash';
  box.appendChild(wash);
  const washIn = wash.animate([{ opacity: 0 }, { opacity: 1 }], { duration: d(550), delay: d(250), easing: 'ease-in-out', fill: 'both' }).finished;

  const S = Math.hypot(W, H) * 1.25; // blob size: big enough to cover the screen once grown
  const blobs: [string, DOMRect, number][] = [['#E5865E', rects[0], -0.3], ['#91A9D7', rects[1], 0], ['#9BB786', rects[2], 0.3]];
  const anims = blobs.map(([color, r, drift], i) => {
    const el = document.createElement('div');
    el.className = 'burst-blob';
    el.style.opacity = '0'; // hidden until its animation starts (the blobs start one after another)
    el.style.width = el.style.height = `${S}px`;
    el.style.background = `radial-gradient(closest-side, ${color} 0%, ${color} 35%, ${color}00 100%)`;
    box.appendChild(el);
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const at = (x: number, y: number, s: number) => `translate(${x - S / 2}px, ${y - S / 2}px) scale(${s})`;
    const s0 = Math.max(r.width, 24) / S; // starts as wide as its piece of the line
    return el.animate(
      [
        { transform: at(cx, cy, s0 * 0.6), opacity: 0 },
        { transform: at(cx, cy + H * 0.05, s0 * 1.4), opacity: 1, offset: 0.12 },
        // flows down like a drop of colour, spreading as it falls
        { transform: at(cx + W * drift * 0.5, cy + H * 0.38, 0.55), opacity: 1, offset: 0.55 },
        { transform: at(cx + W * drift, H * 0.72, 0.95), opacity: 1 },
      ],
      { duration: d(1100), delay: d(i * 70), easing: EASE, fill: 'both' },
    ).finished;
  });
  // the start content gently fades back as the colour arrives
  const page = document.querySelector('.shell.hero-dark .start') as HTMLElement | null;
  page?.animate([{ opacity: 1, filter: 'blur(0px)' }, { opacity: 0, filter: 'blur(6px)' }], { duration: d(500), delay: d(150), easing: 'ease-in', fill: 'forwards' });

  const done = Promise.all([...anims, washIn]).then(() => undefined);
  const release = () => {
    // slow, soft hand-over: the colour dissolves over the next page instead of cutting away (David, 9 Dec)
    const f = box.animate([{ opacity: 1, filter: 'blur(0px)' }, { opacity: 0, filter: 'blur(12px)' }], { duration: d(750), easing: 'cubic-bezier(.33,0,.2,1)', fill: 'forwards' });
    f.finished.then(() => box.remove());
  };
  return { done, release };
}
