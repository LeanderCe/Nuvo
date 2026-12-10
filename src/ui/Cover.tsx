import { useEffect, useState } from 'react';
import { Apple, Check, ChevronLeft, Dumbbell, FlaskConical, MoonStar, type LucideIcon } from 'lucide-react';
import { api } from '../api';
import { FlowBg } from './FlowBg';

/** Cover screen before each coach's part (Yannik's idea, restyled by David 9 Dec: glass, moving coach colours, line symbols). */
export const COVER: Record<string, { icon: LucideIcon; coach: string; area: string; part: number; hero: [string, string]; lead: string }> = {
  fitness: { icon: Dumbbell, coach: 'Marcus', area: 'Fitness', part: 1, hero: ['Your basics are done.', "Now let's talk fitness."], lead: 'Marcus asks how you move today, so your training fits your week.' },
  wellbeing: { icon: MoonStar, coach: 'Daniel', area: 'Wellbeing', part: 2, hero: ['Fitness done.', "Now let's talk sleep and stress."], lead: 'Daniel asks how you sleep and how you feel.' },
  nutrition: { icon: Apple, coach: 'Victoria', area: 'Nutrition', part: 3, hero: ['Sleep and stress done.', "Now let's talk food."], lead: 'Victoria asks how you eat on a normal day.' },
};

export function Cover({ area, onContinue, onBack }: { area: 'fitness' | 'nutrition' | 'wellbeing'; onContinue: () => void; onBack?: () => void }) {
  const c = COVER[area];
  const Icon = c.icon;
  return (
    <div className={`cover-screen cv-${area}`}>
      <FlowBg palette={area} />
      <div className="cv-card">
        <div className="cv-icon" aria-hidden="true"><Icon strokeWidth={1.4} /></div>
        <p className="cv-part">Part {c.part} of 3</p>
        <div className="cv-coach">
          <img src={`/coaches/${area}.jpg`} alt="" />
          <span>{c.area} with {c.coach}</span>
        </div>
        <h1 className="cv-hero">{c.hero[0]}<br />{c.hero[1]}</h1>
        <p className="cv-lead">{c.lead}</p>
        <button className="btn primary xl cv-go" onClick={onContinue}>Continue</button>
      </div>
      {onBack && <button className="btn icon cv-back" aria-label="Back" onClick={onBack}><ChevronLeft /></button>}
    </div>
  );
}

/** the visitor's code as big glass tiles, one per digit */
export function CodeTiles({ code }: { code: string | null }) {
  return (
    <div className="cv-code" aria-label={`Your code is ${code ?? ''}`}>
      {(code ?? '---').split('').map((d, i) => <span key={i} style={{ ['--i' as any]: i }}>{d}</span>)}
    </div>
  );
}

/** page 2: the code for today, in the same glass look as the covers */
export function CodePage({ code, stations, onGo }: { code: string | null; stations: boolean; onGo: () => void }) {
  return (
    <div className="cover-screen cv-code-page">
      <FlowBg palette={stations ? 'fitness' : 'brand'} />
      <div className="cv-card">
        <p className="cv-part">Your code for today</p>
        <CodeTiles code={code} />
        <h1 className="cv-hero">Remember these three numbers.</h1>
        <p className="cv-lead">{stations ? 'Take a photo or keep it in mind. You type it in on iPad 2 and iPad 3, so your coaches can see all your answers.' : 'Your answers and your plan are saved under this code. Take a photo or keep it in mind.'}</p>
        <button className="btn primary xl cv-go" onClick={onGo}>Got it, let's start</button>
      </div>
    </div>
  );
}

/** end of a part on the 3-iPad setup: says where to go next and shows the code again */
export function SectionEnd({ area, name, code, onNext, known }: { area: 'fitness' | 'wellbeing'; name?: string; code: string | null; onNext: () => void; known?: string | null }) {
  const nextArea = area === 'fitness' ? 'wellbeing' : 'nutrition'; // order: Fitness, Wellbeing, Nutrition
  const n = COVER[nextArea];
  return (
    <div className={`cover-screen cv-${area}`}>
      <FlowBg palette={area} />
      <div className="cv-card">
        <div className="cv-icon" aria-hidden="true"><Check strokeWidth={1.6} /></div>
        <p className="cv-part">Part {COVER[area].part} of 3 done</p>
        <h1 className="cv-hero">End of the {COVER[area].area} section.<br />{name ? `Well done, ${name}.` : 'Well done.'}</h1>
        {known && <p className="cv-known">{known}</p>}
        <p className="cv-lead">Please move on to <b>iPad {n.part}</b> and type in your code there.</p>
        <div className="cv-coach">
          <img src={`/coaches/${nextArea}.jpg`} alt="" />
          <span>Next: {n.area} with {n.coach}</span>
        </div>
        <CodeTiles code={code} />
        <BetaTease />
      </div>
      <button className="btn ghost cv-next staff" onClick={onNext}>Staff: next visitor</button>
    </div>
  );
}

/** Live beta count with a pointer to the sign-up on iPad 3, so visitors hear about the beta before the last screen (review 10 Dec).
 *  Hidden when the count can't load or the beta is full. */
export function BetaTease({ where = 'at the end on iPad 3' }: { where?: string }) {
  const [b, setB] = useState<{ cap: number; taken: number } | null>(null);
  useEffect(() => {
    let on = true;
    const load = () => api.beta().then((x) => on && setB(x)).catch(() => {});
    load(); const t = setInterval(load, 15000);
    return () => { on = false; clearInterval(t); };
  }, []);
  if (!b || b.taken >= b.cap) return null;
  return (
    <p className="beta-tease"><FlaskConical strokeWidth={1.8} aria-hidden="true" /><span>{b.taken === 0 ? <><b>{b.cap} beta spots</b> for the Nuvo app. Claim one {where}.</> : <><b>{b.taken} of {b.cap}</b> beta spots taken. Claim yours {where}.</>}</span></p>
  );
}

/** a small payoff at the handover: what the coach now knows, in the visitor's own answers (not plan numbers) (review 10 Dec) */
export function knownLine(area: 'fitness' | 'wellbeing', a: Record<string, any>): string | null {
  if (area === 'fitness') {
    const days = typeof a.F4 === 'number' ? a.F4 : null;
    const mins = typeof a.F5 === 'number' ? a.F5 : null;
    if (!days) return null;
    return `Marcus now plans around ${days} ${days === 1 ? 'day' : 'days'} a week${mins ? `, about ${mins >= 75 ? '75+' : mins} minutes each` : ''}.`;
  }
  const t = a.B2;
  if (t?.workBed && t?.workWake) return `Daniel now works with your work-day sleep: lights out ${t.workBed}, up at ${t.workWake}.`;
  return null;
}
