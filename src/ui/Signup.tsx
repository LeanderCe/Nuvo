import { useEffect, useState } from 'react';
import { confettiFrom } from './confetti';
import type { Answers } from '../types';
import { api } from '../api';
import { FlaskConical, Mail, MessageCircle, type LucideIcon } from 'lucide-react';
import type { Q } from './Questions';

export const isEmail = (s: unknown): s is string => typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());

/**
 * Lead capture, asked early on iPad 1 (question L1).
 * The email is required: the plan is sent there. The three ticks are optional and never pre-set.
 * Text for an incentive comes from "incentive" in content/questions.json (empty = not shown).
 */
/** Number that rolls up digit by digit (odometer style) when it first appears. */
function RollNum({ n }: { n: number }) {
  const [shown, setShown] = useState(Math.max(1, n - 12));
  useEffect(() => {
    if (shown >= n) return;
    const t = setTimeout(() => setShown((x) => Math.min(n, x + 1)), 45);
    return () => clearTimeout(t);
  }, [shown, n]);
  return <span className="roll" key={shown}>{shown}</span>;
}

export function Signup({ q, a, update, pass }: { q?: Q; a: Answers; update: (p: Partial<Answers>) => void; pass?: string | null }) {
  // live beta spots: asked when the screen opens and every 5 seconds while it is open
  const [beta, setBeta] = useState<{ cap: number; taken: number; mine: number | null } | null>(null);
  useEffect(() => {
    let on = true;
    const load = () => api.beta(pass).then((b) => on && setBeta(b)).catch(() => {});
    load(); const t = setInterval(load, 5000);
    return () => { on = false; clearInterval(t); };
  }, [pass]);
  const cap = beta?.cap ?? 50;
  const taken = beta?.taken ?? 0;
  const mine = a.S4 === true ? (beta?.mine ?? taken + 1) : null;
  const full = !!beta && taken >= cap && !beta.mine;
  const left = Math.max(0, cap - taken);
  const name = typeof a.C3 === 'string' && a.C3.trim() ? a.C3.trim() : '';

  const ask = (key: 'S3' | 'S5', Icon: LucideIcon, title: string, sub: string, nudge = false) => (
    <div className={`optin ${a[key] === true ? 'yes' : a[key] === false ? 'no' : ''} ${nudge ? 'nudge' : ''}`}>
      <span className="optin-emoji" aria-hidden="true"><Icon strokeWidth={1.8} /></span>
      <div className="optin-text"><b>{title}</b><span>{sub}</span></div>
      <div className="optin-btns" role="group" aria-label={title}>
        <button className={`chip ${a[key] === true ? 'on' : ''}`} onClick={(e) => { confettiFrom(e.currentTarget); update({ [key]: true }); }}>Yes</button>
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
      <h2 className="subq">Stay with your coaches</h2>
      {q?.incentive && <p className="incentive">{q.incentive}</p>}
      <div className="optins">
        <div className={`beta-card ${a.S4 === true ? 'in' : ''} ${full ? 'full' : ''}`}>
          <div className="beta-face front">
            <div className="beta-top">
              <span className="beta-kicker"><FlaskConical strokeWidth={1.8} /> Beta</span>
              <span className="beta-spots" aria-live="polite"><b>{taken}</b> of {cap} spots taken</span>
            </div>
            <div className="beta-bar" aria-hidden="true"><i style={{ width: `${Math.min(100, (taken / cap) * 100)}%` }} /></div>
            {full ? (
              <>
                <b className="beta-title">All {cap} beta spots are taken.</b>
                <span className="beta-sub">Join the waitlist below and you get first pick if a spot opens.</span>
              </>
            ) : (
              <>
                <b className="beta-title">Be one of the first {cap} people to try the Nuvo app.</b>
                <span className="beta-sub">Before anyone else. You get a personal email from the founders, a call with the team, and a vote on the next coach feature. {left <= 10 ? `Only ${left} left.` : ''}</span>
              </>
            )}
            <div className="optin-btns" role="group" aria-label="Beta">
              <button className={`chip ${a.S4 === true ? 'on' : ''}`} disabled={full} onClick={(e) => { confettiFrom(e.currentTarget); update({ S4: true }); }}>I'm in</button>
              <button className={`chip ${a.S4 === false ? 'on' : ''}`} onClick={() => update({ S4: false })}>Not now</button>
            </div>
          </div>
          {mine !== null && (
            <div className="beta-face back">
              <span className="beta-kicker light">Beta tester</span>
              <div className="beta-no">No. <RollNum n={mine} /><small> of {cap}</small></div>
              <div className="beta-coaches" aria-hidden="true">{['fitness', 'wellbeing', 'nutrition'].map((k, i) => <img key={k} className={`c${i + 1}`} src={`/coaches/${k}.jpg`} alt="" />)}</div>
              <span className="beta-thanks">See you in the beta{name ? `, ${name}` : ''}. Marcus, Daniel and Victoria</span>
              <button className="beta-undo" onClick={() => update({ S4: false })}>Change my mind</button>
            </div>
          )}
        </div>
        {/* beta and launch list must not read like the same offer (review 10 Dec): beta testers hear about the launch anyway, so the row folds away */}
        {a.S4 === true && a.S3 !== true
          ? <p className="optin-folded"><Mail strokeWidth={1.8} aria-hidden="true" /> As a beta tester you hear about the launch first.</p>
          : ask('S3', Mail, 'Tell me when Nuvo launches', 'One email on launch day. Nothing else.', a.S4 === false || full)}
        {ask('S5', MessageCircle, 'Help shape your coaches', 'Vote on what they learn next. A short question by email, at most twice a month.')}
      </div>
      <p className="tiny muted">We only use your email to send your plan and for what you say yes to here. Your plan never depends on it. You can unsubscribe any time.</p>
    </div>
  );
}
