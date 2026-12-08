/**
 * Start-button motion (v4, David 8 Dec): the three colours of the logo line fall straight down as soft
 * lines (orange from the left part, blue from the middle, green from the right). Once they reach the
 * bottom they spread sideways, melt into each other and fill the screen as one gradient, then fade into
 * the first question. Plain DOM on document.body, so it stays on top while React swaps the start screen
 * for the first question. Only transform and opacity animate, so it stays smooth on the iPads.
 */
export function playBurst(rects: DOMRect[]): { done: Promise<void>; release: () => void } {
  const W = window.innerWidth, H = window.innerHeight;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const d = (ms: number) => (reduce ? 1 : ms);
  const box = document.createElement('div');
  box.className = 'burst';
  document.body.appendChild(box);
  const colors = ['#E5865E', '#91A9D7', '#9BB786'];
  const FALL = 900, SPREAD = 650;
  // each colour ends up owning its third of the screen: orange left, blue middle, green right
  const regions = [[0, W / 3], [W / 3, (2 * W) / 3], [(2 * W) / 3, W]];

  const lines = rects.map((r, i) => {
    const el = document.createElement('div');
    el.className = 'burst-line';
    const top = r.top + r.height / 2;
    Object.assign(el.style, { left: `${r.left}px`, top: `${top}px`, width: `${r.width}px`, height: `${H - top + 60}px`, background: `linear-gradient(90deg, ${colors[i]}00 0%, ${colors[i]} 28%, ${colors[i]} 72%, ${colors[i]}00 100%)`, opacity: '0' });
    box.appendChild(el);
    const [a, b] = regions[i];
    const dx = (a + b) / 2 - (r.left + r.width / 2); // move to the middle of its region
    const k = ((b - a) / r.width) * 1.9; // and grow much wider than it: the soft edges overlap and melt together
    const thin = 0.9; // the soft edges make it look thinner than it is
    return el.animate(
      [
        { transform: `translateX(0) scaleX(${thin * 0.6}) scaleY(0)`, opacity: 0 },
        { transform: `translateX(0) scaleX(${thin}) scaleY(0.05)`, opacity: 1, offset: 0.06 },
        // falls as a line, speeding up like a drop
        { transform: `translateX(0) scaleX(${thin}) scaleY(1)`, opacity: 1, offset: FALL / (FALL + SPREAD) },
        // then spreads sideways to fill its part of the screen
        { transform: `translateX(${dx}px) scaleX(${k}) scaleY(1)`, opacity: 1 },
      ],
      { duration: d(FALL + SPREAD), delay: d(i * 80), easing: 'cubic-bezier(.5,0,.3,1)', fill: 'both' },
    ).finished;
  });

  // a soft three-colour wash fills in behind as the lines spread, so the top and the seams are covered too
  const wash = document.createElement('div');
  wash.className = 'burst-wash';
  box.insertBefore(wash, box.firstChild);
  const washIn = wash.animate([{ opacity: 0 }, { opacity: 1 }], { duration: d(SPREAD + 150), delay: d(FALL * 0.8), easing: 'ease-in-out', fill: 'both' }).finished;

  // the start content fades back as the colour arrives
  const page = document.querySelector('.shell.hero-dark .start') as HTMLElement | null;
  page?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: d(700), delay: d(500), easing: 'ease-in', fill: 'forwards' });

  const done = Promise.all([...lines, washIn]).then(() => undefined);
  const release = () => {
    const f = box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: d(650), easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
    f.finished.then(() => box.remove());
  };
  return { done, release };
}
