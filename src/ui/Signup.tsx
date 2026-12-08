import type { Answers } from '../types';
import { FlaskConical, Mail, MessageCircle, type LucideIcon } from 'lucide-react';
import type { Q } from './Questions';

export const isEmail = (s: unknown): s is string => typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());

/**
 * Lead capture, asked early on iPad 1 (question L1).
 * The email is required: the plan is sent there. The three ticks are optional and never pre-set.
 * Text for an incentive comes from "incentive" in content/questions.json (empty = not shown).
 */
export function Signup({ q, a, update }: { q?: Q; a: Answers; update: (p: Partial<Answers>) => void }) {
  const ask = (key: 'S4' | 'S3' | 'S5', Icon: LucideIcon, title: string, sub: string) => (
    <div className={`optin ${a[key] === true ? 'yes' : a[key] === false ? 'no' : ''}`}>
      <span className="optin-emoji" aria-hidden="true"><Icon strokeWidth={1.8} /></span>
      <div className="optin-text"><b>{title}</b><span>{sub}</span></div>
      <div className="optin-btns" role="group" aria-label={title}>
        <button className={`chip ${a[key] === true ? 'on' : ''}`} onClick={() => update({ [key]: true })}>Yes</button>
        <button className={`chip ${a[key] === false ? 'on' : ''}`} onClick={() => update({ [key]: false })}>No</button>
      </div>
    </div>
  );
  const typed = (a.S1 ?? '').length > 3;
  return (
    <div>
      <h1 className="qtitle">{q?.title ?? 'Where should we send your plan?'}</h1>
      <p className="help">{q?.help ?? 'You get your 8-week plan as a PDF by email when you finish.'}</p>
      <input className={`text email ${typed && !isEmail(a.S1) ? 'bad' : ''}`} type="email" inputMode="email" autoComplete="email" autoCapitalize="none"
        placeholder="your@email.com" value={a.S1 ?? ''} onChange={(e) => update({ S1: e.target.value.trim() })} aria-label="Your email" />
      {typed && !isEmail(a.S1) && <p className="help warn">Please check your email address.</p>}
      <h2 className="subq">Want more from Nuvo?</h2>
      {q?.incentive && <p className="incentive">{q.incentive}</p>}
      <div className="optins">
        {ask('S4', FlaskConical, 'Become a beta tester', 'Try the app before launch, 1 to 3 weeks.')}
        {ask('S3', Mail, 'Join the waitlist', 'We tell you when Nuvo launches.')}
        {ask('S5', MessageCircle, 'Answer a few more questions later', 'A short question by email, at most twice a month.')}
      </div>
      <p className="tiny muted">We only use your email to send your plan and for what you say yes to here. You can unsubscribe any time.</p>
    </div>
  );
}
