import { useEffect, useRef, useState } from 'react';

/**
 * Name screen (C3): once the visitor has typed their first name and paused, the three coaches
 * pop in from different sides with one short line each, like the morning check-in in the real app.
 * Order is always Fitness, Wellbeing, Nutrition (David, 9 Dec). No numbers, no advice: just who they are.
 * Optional voice: if public/coach-voices/<area>.mp3 exists (made with scripts/make-voices.ts), it plays.
 */
const COACHES = [
  { area: 'fitness', name: 'Marcus', role: 'Fitness coach', from: 'left', line: (n: string) => `Hi ${n}, I'm Marcus. I'll build training that fits the weeks you really have.` },
  { area: 'wellbeing', name: 'Daniel', role: 'Wellbeing coach', from: 'right', line: (n: string) => `Hi ${n}, I'm Daniel. Sleep and stress are my part. We start from where you are.` },
  { area: 'nutrition', name: 'Victoria', role: 'Nutrition coach', from: 'left', line: (n: string) => `Good to meet you, ${n}. I'm Victoria. I'll keep food simple and realistic for you.` },
] as const;

export function CoachHello({ name }: { name: string }) {
  const clean = name.trim().split(/\s+/)[0] ?? '';
  const [shown, setShown] = useState('');
  const played = useRef(false);

  // wait until typing pauses so the coaches don't flicker on every letter
  useEffect(() => {
    if (clean.length < 2) { setShown(''); return; }
    const t = setTimeout(() => setShown(clean), 450);
    return () => clearTimeout(t);
  }, [clean]);

  // voices play once per visitor, one after the other, and only if the files exist
  useEffect(() => {
    if (!shown || played.current) return;
    played.current = true;
    let stop = false;
    const audios: HTMLAudioElement[] = [];
    (async () => {
      await new Promise((r) => setTimeout(r, 300));
      for (const c of COACHES) {
        if (stop) return;
        const a = new Audio(`/coach-voices/${c.area}.mp3`);
        audios.push(a);
        try { await a.play(); await new Promise((r) => { a.onended = r; a.onerror = r; }); } catch { return; }
      }
    })();
    return () => { stop = true; audios.forEach((a) => a.pause()); };
  }, [shown]);

  if (!shown) return null;
  return (
    <div className="coach-hello" key={shown} aria-live="polite">
      {COACHES.map((c, i) => (
        <div key={c.area} className={`ch-card ch-${c.from} ch-n${i} ch-${c.area}`} style={{ animationDelay: `${0.05 + i * 0.32}s` }}>
          <img src={`/coaches/${c.area}.jpg`} alt="" className="ch-face" />
          <div className="ch-text">
            <div className="ch-who"><b>{c.name}</b> <span>{c.role}</span></div>
            <p>{c.line(shown)}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
