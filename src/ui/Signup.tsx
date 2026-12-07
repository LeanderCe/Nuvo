import type { Answers } from '../types';

export function Signup({ a, update }: { a: Answers; update: (p: Partial<Answers>) => void }) {
  const box = (key: 'S2' | 'S3' | 'S4' | 'S5', text: string) => (
    <label className={`tick ${a[key] ? 'on' : ''}`}>
      <input type="checkbox" checked={!!a[key]} onChange={(e) => update({ [key]: e.target.checked })} />
      <span>{text}</span>
    </label>
  );
  return (
    <div>
      <h1 className="qtitle">Your plan is ready</h1>
      <p className="help">All optional. Saying no to everything still prints your plan.</p>
      <input className="text" type="email" placeholder="Email (only needed for the boxes below)" value={a.S1 ?? ''} onChange={(e) => update({ S1: e.target.value })} />
      <div className="ticks">
        {box('S2', 'Email me my plan. It contains my health answers.')}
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
      <h2 className="sub">If Nuvo cost this per month, would you reserve a founding membership?</h2>
      <div className="chips">
        {['€5', '€10', '€15', '€20', "I wouldn't pay"].map((p) => (
          <button key={p} className={`chip ${a.S6 === p ? 'on' : ''}`} onClick={() => update({ S6: a.S6 === p ? undefined : p })}>{p}</button>
        ))}
      </div>
    </div>
  );
}
