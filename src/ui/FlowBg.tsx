import { useEffect, useRef } from 'react';

/**
 * Start screen background: soft colour pools that flow into each other like water.
 * Drawn on a tiny canvas (a few thousand pixels) and scaled up, so it stays smooth and cheap.
 * Colours: Nuvo brown base, logo orange, blue and green as accents, a cream glow low on the left.
 */
type Blob = { c: [number, number, number]; a: number; r: number; x: number; y: number; ax: number; ay: number; fx: number; fy: number; p: number };
const B: Blob[] = [
  { c: [224, 135, 92], a: 0.85, r: 0.42, x: 0.3, y: 0.75, ax: 0.22, ay: 0.14, fx: 0.031, fy: 0.023, p: 0 },   // orange
  { c: [143, 169, 207], a: 0.75, r: 0.36, x: 0.75, y: 0.3, ax: 0.2, ay: 0.18, fx: 0.022, fy: 0.029, p: 2 },    // blue
  { c: [154, 183, 132], a: 0.68, r: 0.32, x: 0.8, y: 0.8, ax: 0.16, ay: 0.16, fx: 0.026, fy: 0.019, p: 4 },    // green
  { c: [243, 201, 160], a: 0.7, r: 0.3, x: 0.15, y: 1.0, ax: 0.14, ay: 0.08, fx: 0.018, fy: 0.027, p: 1 },    // cream glow
  { c: [122, 66, 38], a: 0.9, r: 0.5, x: 0.5, y: 0.5, ax: 0.25, ay: 0.2, fx: 0.015, fy: 0.021, p: 3 },       // warm brown
];
const BASE: [number, number, number] = [22, 13, 9];
/** cover screens before each coach's part: the same water flow, led by that coach's colour */
const mk = (main: [number, number, number], deep: [number, number, number], glow: [number, number, number], base: [number, number, number]) => ({
  base,
  blobs: [
    { ...B[0], c: main, a: 0.85 },
    { ...B[1], c: glow, a: 0.55 },
    { ...B[2], c: main, a: 0.5, r: 0.28 },
    { ...B[3], c: [243, 214, 180] as [number, number, number], a: 0.45 },
    { ...B[4], c: deep, a: 0.9 },
  ] as Blob[],
});
const PALETTES = {
  brand: { base: BASE, blobs: B },
  fitness: mk([224, 135, 92], [122, 58, 30], [243, 179, 111], [24, 13, 8]),
  nutrition: mk([141, 170, 123], [52, 74, 40], [196, 214, 160], [12, 18, 10]),
  wellbeing: mk([127, 156, 196], [40, 56, 92], [190, 176, 214], [10, 13, 22]),
};
export type FlowPalette = keyof typeof PALETTES;
const W = 96, H = 66;
/** David, 11 Dec: the flow looked too still. About twice the speed and a bit more travel, still slow and smooth. */
const SPEED = 2.1, AMP = 1.3;

export function FlowBg({ palette = 'brand' }: { palette?: FlowPalette } = {}) {
  const { base: BASE, blobs: B } = PALETTES[palette];
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!; const ctx = cv.getContext('2d')!;
    const img = ctx.createImageData(W, H);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0; const t0 = performance.now() - 40000;
    const draw = (now: number) => {
      const t = ((now - t0) / 1000) * SPEED;
      const pos = B.map((b) => [
        b.x + b.ax * AMP * Math.sin(t * b.fx * 6.283 + b.p),
        b.y + b.ay * AMP * Math.cos(t * b.fy * 6.283 + b.p * 1.3),
      ]);
      const d = img.data;
      for (let j = 0; j < H; j++) {
        for (let i = 0; i < W; i++) {
          let u = i / W, v = j / H;
          // gentle domain warp: the "water" ripple
          const wu = u + 0.06 * Math.sin(v * 5.0 + t * 0.21) + 0.03 * Math.sin(v * 9.0 - t * 0.13);
          const wv = v + 0.06 * Math.cos(u * 4.0 - t * 0.17) + 0.03 * Math.cos(u * 8.0 + t * 0.11);
          let r = BASE[0], g = BASE[1], bl = BASE[2];
          for (let k = 0; k < B.length; k++) {
            const b = B[k]; const dx = (wu - pos[k][0]) * 1.45, dy = wv - pos[k][1];
            const w = b.a * Math.exp(-(dx * dx + dy * dy) / (b.r * b.r));
            r += (b.c[0] - r) * w; g += (b.c[1] - g) * w; bl += (b.c[2] - bl) * w;
          }
          // keep the top and centre darker so the text stays readable
          const vig = 0.55 + 0.45 * Math.min(1, v * 1.35);
          const o = (j * W + i) * 4;
          d[o] = r * vig; d[o + 1] = g * vig; d[o + 2] = bl * vig; d[o + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      if (!still) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [palette]);
  return <canvas ref={ref} width={W} height={H} className="flow-bg" aria-hidden="true" />;
}
