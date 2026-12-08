/**
 * Start-button motion: the three colours of the logo line burst out and fill the page.
 * Orange (Fitness) grows to the left, blue (Nutrition) up and down, green (Wellbeing) to the right.
 * Plain DOM on document.body, so it stays on top while React swaps the start screen for the first question.
 */
const EASE = 'cubic-bezier(.75,0,.2,1)';

export function playBurst(rects: DOMRect[]): { done: Promise<void>; release: () => void } {
  const [o, b, g] = rects;
  const W = window.innerWidth, H = window.innerHeight;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const box = document.createElement('div');
  box.className = 'burst';
  document.body.appendChild(box);
  const px = (r: { left: number; top: number; width: number; height: number }) =>
    ({ left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  const make = (color: string, frames: Keyframe[], dur: number, delay = 0) => {
    const el = document.createElement('div');
    el.style.background = color;
    Object.assign(el.style, frames[0]);
    box.appendChild(el);
    return el.animate(frames, { duration: reduce ? 1 : dur, delay: reduce ? 0 : delay, easing: EASE, fill: 'forwards' }).finished;
  };
  const split1 = b.left, split2 = b.right; // the colour borders stay where they are on the line
  const anims = [
    // orange: shoots left along the line, then opens up and down
    make('#E5865E', [
      px(o),
      { ...px({ left: 0, top: o.top, width: o.right, height: o.height }), offset: 0.45 },
      px({ left: 0, top: 0, width: split1 + 1, height: H }),
    ], 950),
    // blue: opens straight up and down
    make('#91A9D7', [px(b), px({ left: split1, top: 0, width: split2 - split1 + 1, height: H })], 800, 80),
    // green: shoots right along the line, then opens up and down
    make('#9BB786', [
      px(g),
      { ...px({ left: g.left, top: g.top, width: W - g.left, height: g.height }), offset: 0.45 },
      px({ left: split2, top: 0, width: W - split2, height: H }),
    ], 950),
  ];
  const done = Promise.all(anims).then(() => undefined);
  const release = () => {
    const f = box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduce ? 1 : 520, easing: 'ease-out', fill: 'forwards' });
    f.finished.then(() => box.remove());
  };
  return { done, release };
}
