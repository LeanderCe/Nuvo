import type { Answers } from '../types';

/**
 * "Before you go": shown after the visitor has their plan and taps Finish.
 * Everything here is optional. Feedback (S7 recommend score, S6 price) is anonymous;
 * the email (S1) is only stored when a box below it is ticked.
 */
export function Signup({ a, update }: { a: Answers; update: (p: Partial<Answers>) => void }) {
  const box = (key: 'S2' | 'S3' | 'S4' | 'S5', text: string) => (
    <label className={`tick ${a[key] ? 'on' : ''}`}>
      <input type="checkbox" checked={!!a[key]} onChange={(e) => update({ [key]: e.target.checked })} />
      <span>{text}</span>
    </label>
  );
  return (
    <div>
      <h1 className="qtitle">Before you go</h1>
      <p className="help">Three quick questions. All optional.</p>

      <h2 className="sub">How likely are you to recommend Nuvo to a friend?</h2>
      <div className="scale11">
        {Array.from({ length: 11 }, (_, n) => (
          <button key={n} className={`chip ${a.S7 === n ? 'on' : ''}`} onClick={() => update({ S7: a.S7 === n ? undefined : n })}>{n}</button>
        ))}
      </div>
      <div className="scale11-legend"><span>Not likely</span><span>Very likely</span></div>

      <h2 className="sub">If Nuvo cost this per month, would you reserve a founding membership?</h2>
      <div className="chips">
        {['€5', '€10', '€15', '€20', "I wouldn't pay"].map((p) => (
          <button key={p} className={`chip ${a.S6 === p ? 'on' : ''}`} onClick={() => update({ S6: a.S6 === p ? undefined : p })}>{p}</button>
        ))}
      </div>

      <h2 className="sub">Stay in touch</h2>
      <input className="text" type="email" placeholder="Email (only needed for the boxes below)" value={a.S1 ?? ''} onChange={(e) => update({ S1: e.target.value })} />
      <div className="ticks">
        {box('S3', 'Put me on the Nuvo waitlist: tell me when the app launches.')}
        {box('S4', "I'd like to be a beta tester (1–3 weeks, before launch).")}
        {a.S4 && (
          <div className="chips indent">
            {(['iphone', 'android'] as const).map((p) => (
              <button key={p} className={`chip sm ${a.S4phone === p ? 'on' : ''}`} onClick={() => update({ S4phone: p })}>{p === 'iphone' ? 'iPhone' : 'Android'}</button>
            ))}
          </div>
        )}
        {box('S5', 'Join the Nuvo research circle: we may email you a 1–2 minute question, at most twice a month.')}
      </div>
    </div>
  );
}
