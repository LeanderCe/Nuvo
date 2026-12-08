/**
 * Start-button motion (v5, David 8 Dec): stripes, no gradient. The three colours of the logo line fall
 * straight down as lines, and at the same moment more vertical stripes in the same three colours drop
 * in from the top of the screen, one after another, until stripes fill the whole screen. Then it fades
 * into the first question. Plain DOM on document.body, so it stays on top while React swaps the start
 * screen for the first question. Only transform and opacity animate, so it stays smooth on the iPads.
 */
const COLORS = ['#E5865E', '#91A9D7', '#9BB786'];

export function playBurst(rects: DOMRect[]): { done: Promise<void>; release: () => void } {
  const W = window.innerWidth, H = window.innerHeight;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const d = (ms: number) => (reduce ? 1 : ms);
  const box = document.createElement('div');
  box.className = 'burst';
  document.body.appendChild(box);
  const ease = 'cubic-bezier(.6,0,.2,1)';
  const anims: Promise<unknown>[] = [];

  // stripes from the top: orange, blue, green repeating across the screen
  const N = 15;
  const sw = W / N;
  const order = Array.from({ length: N }, (_, i) => i).sort((a, b) => Math.abs(a - (N - 1) / 2) - Math.abs(b - (N - 1) / 2)); // middle first, then outwards
  for (let i = 0; i < N; i++) {
    const el = document.createElement('div');
    el.className = 'burst-stripe';
    Object.assign(el.style, { left: `${Math.floor(i * sw)}px`, width: `${Math.ceil(sw) + 1}px`, height: `${H}px`, background: COLORS[i % 3] });
    box.appendChild(el);
    const rank = order.indexOf(i);
    anims.push(el.animate(
      [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }],
      { duration: d(780), delay: d(120 + rank * 45 + (i % 2) * 40), easing: ease, fill: 'both' },
    ).finished);
  }

  // the three logo lines fall from the logo, in front of the stripes
  rects.forEach((r, i) => {
    const el = document.createElement('div');
    el.className = 'burst-line';
    const top = r.top + r.height / 2;
    Object.assign(el.style, { left: `${r.left}px`, top: `${top}px`, width: `${r.width}px`, height: `${H - top}px`, background: COLORS[i] });
    box.appendChild(el);
    anims.push(el.animate(
      [{ transform: 'scaleY(0.01)' }, { transform: 'scaleY(1)' }],
      { duration: d(700), delay: d(i * 60), easing: ease, fill: 'both' },
    ).finished);
  });

  const done = Promise.all(anims).then(() => new Promise<void>((res) => setTimeout(res, d(150))));
  const release = () => {
    const f = box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: d(600), easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
    f.finished.then(() => box.remove());
  };
  return { done, release };
}
