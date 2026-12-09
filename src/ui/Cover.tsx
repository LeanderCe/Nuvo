import { Apple, ChevronLeft, Dumbbell, MoonStar, type LucideIcon } from 'lucide-react';
import { FlowBg } from './FlowBg';

/** Cover screen before each coach's part (Yannik's idea, restyled by David 9 Dec: glass, moving coach colours, line symbols). */
export const COVER: Record<string, { icon: LucideIcon; coach: string; area: string; part: number; hero: [string, string]; lead: string }> = {
  fitness: { icon: Dumbbell, coach: 'Marcus', area: 'Fitness', part: 1, hero: ['Your basics are done.', "Now let's talk fitness."], lead: 'Marcus asks how you move today, so your training fits your week.' },
  nutrition: { icon: Apple, coach: 'Victoria', area: 'Nutrition', part: 2, hero: ['Fitness done.', "Now let's talk food."], lead: 'Victoria asks how you eat on a normal day.' },
  wellbeing: { icon: MoonStar, coach: 'Eleanor', area: 'Wellbeing', part: 3, hero: ['Food done.', "Now let's talk sleep and stress."], lead: 'Eleanor asks how you sleep and how you feel.' },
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
