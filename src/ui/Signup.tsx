import type { Answers } from '../types';

/**
 * "Stay in touch": shown after the visitor has their plan and taps Finish.
 * Everything here is optional. The email (S1) is only stored when a box is ticked.
 */
export function Signup({ a, update, mail = false }: { a: Answers; update: (p: Partial<Answers>) => void; mail?: boolean }) {
  const sample = a.C2 === 'decline' || a.C4 === 'under16';
  const box = (key: 'S2' | 'S3' | 'S4' | 'S5', text: string) => (
    <label className={`tick ${a[key] ? 'on' : ''}`}>
      <input type="checkbox" checked={!!a[key]} onChange={(e) => update({ [key]: e.target.checked })} />
      <span>{text}</span>
    </label>
  );
  return (
    <div>
      <h1 className="qtitle">Stay in touch</h1>
      <p className="help">Optional. Leave your email only if you want one of these.</p>
      <input className="text" type="email" placeholder="Email (only needed for the boxes below)" value={a.S1 ?? ''} onChange={(e) => update({ S1: e.target.value })} />
      <div className="ticks">
        {mail && !sample && box('S2', 'Email me my plan as a PDF.')}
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
