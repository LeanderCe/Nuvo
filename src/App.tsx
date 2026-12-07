import { useEffect, useMemo, useRef, useState } from 'react';
import LOGO_SVG from './assets/nuvo-logo.svg?raw';
import content from '../content/questions.json';
import type { Answers, PlanData } from './types';
import { api, type ChatMsg } from './api';
import { QuestionView, type Q } from './ui/Questions';
import { Wearable } from './ui/Wearable';
import { Signup } from './ui/Signup';
import { Result } from './ui/Result';

const QUESTIONS = content.questions as unknown as Q[];
const STATIONS = content.stations;
type Mode = 'all' | '1' | '2' | '3';
// ?review=1 shows for every question whether the PDF uses it (for the team review)
const REVIEW = typeof location !== 'undefined' && new URLSearchParams(location.search).get('review') === '1';

const STATION_SET: Record<Mode, string[]> = {
  all: ['checkin', 'fitness', 'nutrition', 'wellbeing'],
  '1': ['checkin', 'fitness'],
  '2': ['nutrition'],
  '3': ['wellbeing'],
};
const NEXT_TABLE: Record<Mode, string | null> = { all: null, '1': 'Table 2', '2': 'Table 3', '3': null };
const IDLE_MS = 3 * 60 * 1000;

function visible(q: Q, a: Answers): boolean {
  if (q.showIf === 'notMale') return a.C5 !== 'male';
  if (q.showIf === 'adultNotPregnant') return typeof a.C4 === 'number' && a.C4 >= 18 && a.C6 !== 'yes' && a.C6 !== 'na';
  if (a.C2 === 'decline' || a.C4 === 'under16') return q.id === 'C1' || q.id === 'C2' || q.id === 'C4';
  return true;
}

export function App() {
  const params = new URLSearchParams(location.search);
  const mode = (params.get('station') ?? 'all') as Mode;
  const [pass, setPass] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState<'start' | 'flow' | 'handover' | 'building' | 'result' | 'goodbye' | 'thanks'>('start');
  const [result, setResult] = useState<{ plan: PlanData; chat: ChatMsg[]; sample: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [health, setHealth] = useState<{ ai: boolean; junction: boolean; whoop?: boolean; mail?: boolean } | null>(null);

  const flow = useMemo(() => QUESTIONS.filter((q) => STATION_SET[mode].includes(q.station) && visible(q, answers)), [mode, answers]);
  const q = flow[Math.min(idx, flow.length - 1)];

  useEffect(() => {
    api.health().then(setHealth).catch(() => setHealth(null));
  }, []);

  // survive an accidental reload: remember this tab's visitor until reset
  const RESUME = `nuvo.resume.${mode}`;
  const remember = (p: string, i: number) => { try { sessionStorage.setItem(RESUME, JSON.stringify({ pass: p, idx: i })); } catch { /* private mode */ } };
  useEffect(() => {
    let saved: { pass: string; idx: number } | null = null;
    try { saved = JSON.parse(sessionStorage.getItem(RESUME) ?? 'null'); } catch { saved = null; }
    if (!saved?.pass) return;
    api.get(saved.pass).then((d) => {
      setPass(saved!.pass);
      answersRef.current = d.answers ?? {};
      setAnswers(answersRef.current);
      if (d.finished && d.plan) {
        const sample = d.answers?.C2 === 'decline' || d.answers?.C4 === 'under16';
        setResult({ plan: d.plan, chat: d.chat ?? [], sample });
        setPhase('result');
      } else {
        setIdx(saved!.idx ?? 0);
        setPhase('flow');
      }
    }).catch(() => { try { sessionStorage.removeItem(RESUME); } catch { /* ignore */ } });
  }, []);

  // idle reset
  const lastTouch = useRef(Date.now());
  useEffect(() => {
    const touch = () => (lastTouch.current = Date.now());
    window.addEventListener('pointerdown', touch);
    window.addEventListener('keydown', touch);
    const t = setInterval(() => {
      const limit = phase === 'result' ? IDLE_MS * 2 : IDLE_MS;
      if (phase !== 'start' && phase !== 'building' && Date.now() - lastTouch.current > limit) reset();
    }, 5000);
    return () => {
      clearInterval(t);
      window.removeEventListener('pointerdown', touch);
      window.removeEventListener('keydown', touch);
    };
  }, [phase]);

  function reset() {
    try { sessionStorage.removeItem(RESUME); } catch { /* ignore */ }
    setPass(null);
    answersRef.current = {};
    setAnswers({});
    setIdx(0);
    setResult(null);
    setError(null);
    setPhase('start');
  }

  async function begin(p?: string) {
    try {
      setError(null);
      const s = await api.start(p);
      setPass(s.pass);
      answersRef.current = s.answers ?? {};
      setAnswers(answersRef.current);
      setIdx(0);
      remember(s.pass, 0);
      setPhase('flow');
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const answersRef = useRef<Answers>({});
  answersRef.current = answers;
  function update(patch: Partial<Answers>) {
    answersRef.current = { ...answersRef.current, ...patch };
    setAnswers(answersRef.current);
  }

  async function next() {
    if (pass) api.save(pass, answersRef.current).catch(() => {});
    if (idx < flow.length - 1) {
      setIdx(idx + 1);
      if (pass) remember(pass, idx + 1);
      return;
    }
    if (NEXT_TABLE[mode]) {
      setPhase('handover');
      return;
    }
    await finish();
  }

  async function finish() {
    if (!pass) return;
    setPhase('building');
    try {
      await api.save(pass, answersRef.current);
      const r = await api.finish(pass);
      setResult(r);
      setPhase('result');
    } catch (e) {
      setError((e as Error).message);
      setPhase('flow');
    }
  }

  // Skip: forget anything half-answered on this question, then move on
  function skip() {
    const cleared: Record<string, undefined> = {};
    for (const k of Object.keys(answersRef.current)) {
      if (k === q.id || (k.startsWith(q.id) && /[a-z]/.test(k.charAt(q.id.length)))) cleared[k] = undefined;
    }
    if (q.type === 'wearable') cleared.C10 = undefined;
    update(cleared as Partial<Answers>);
    next();
  }
  const canSkip = (q.plan === 'detail' || q.plan === 'unused') && q.type !== 'info';

  const back = () => { const i = Math.max(0, idx - 1); setIdx(i); if (pass) remember(pass, i); };

  // ---------- screens ----------
  if (phase === 'start') return <Start mode={mode} onStart={begin} error={error} health={health} />;
  if (phase === 'handover')
    return (
      <Shell>
        <div className="center">
          <div className="big-check">✓</div>
          <h1>Thanks{answers.C3 ? `, ${answers.C3}` : ''}!</h1>
          <p className="lead">Please go to {NEXT_TABLE[mode]} with your pass card.</p>
          <button className="btn primary" onClick={reset}>Next visitor</button>
        </div>
      </Shell>
    );
  if (phase === 'building')
    return (
      <Shell>
        <div className="center">
          <svg className="ring" viewBox="0 0 120 120" aria-hidden="true">
            <defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3F9C86" /><stop offset="1" stopColor="#A9C08F" /></linearGradient></defs>
            <circle cx="60" cy="60" r="50" fill="none" stroke="#E7DFD3" strokeWidth="10" />
            <circle className="arc" cx="60" cy="60" r="50" fill="none" stroke="url(#rg)" strokeWidth="10" strokeLinecap="round" />
          </svg>
          <h1>Your coaches are putting your plan together…</h1>
          <p className="lead muted">Max, Lena and Sam are going through your answers{answers.C10?.source === 'junction' ? ' and your watch data' : ''}.</p>
        </div>
      </Shell>
    );
  if (phase === 'result' && result && pass) return <Result pass={pass} plan={result.plan} chat={result.chat} sample={result.sample} onDone={() => setPhase('goodbye')} />;
  if (phase === 'goodbye' && pass)
    return (
      <Shell>
        <header className="top">
          <div className="brand-sm"><Logo /></div>
          <div className="pass">Pass {pass}</div>
        </header>
        <main className="qwrap">
          <Signup a={answers} update={update} mail={!!health?.mail} />
        </main>
        <footer className="nav">
          <button className="btn ghost" onClick={() => setPhase('result')}>Back to my plan</button>
          <div className="grow" />
          <button className="btn ghost" onClick={() => setPhase('thanks')}>Skip</button>
          <button className="btn primary" onClick={() => { api.feedback(pass, answersRef.current).catch(() => {}); setPhase('thanks'); }}>Done</button>
        </footer>
      </Shell>
    );
  if (phase === 'thanks')
    return (
      <Shell>
        <Thanks name={answers.C3} onNext={reset} />
      </Shell>
    );

  const station = STATIONS.find((s) => s.id === q.station)!;
  const stationIds = STATION_SET[mode].filter((s) => s !== 'checkin' && s !== 'signup');
  return (
    <Shell>
      <header className="top">
        <div className="brand-sm"><Logo /></div>
        <div className="progress">
          {stationIds.map((sid) => {
            const st = STATIONS.find((s) => s.id === sid)!;
            const order = STATION_SET[mode].indexOf(sid);
            const cur = STATION_SET[mode].indexOf(q.station);
            return (
              <div key={sid} className={`step ${order < cur ? 'done' : order === cur ? 'now' : ''}`}>
                <i style={{ background: st.color }} />
                {st.label}
              </div>
            );
          })}
        </div>
        <div className="pass">Pass {pass}</div>
      </header>
      {'coach' in station && station.coach && <div className="coach-tag" style={{ color: station.color }}>{station.coach as string}</div>}
      {REVIEW && q.plan && q.type !== 'info' && (
        <div className={`review-tag ${q.plan}`}>
          {q.id}: {q.plan === 'core' ? 'Builds the PDF or a safety rule (no skip)' : q.plan === 'detail' ? 'Only fine-tunes one line in the PDF (can skip)' : 'Not used in the PDF at all (can skip)'}
        </div>
      )}
      <main className="qwrap">
        {q.type === 'wearable' ? (
          <Wearable q={q} pass={pass!} a={answers} update={update} junction={!!health?.junction} whoop={!!health?.whoop} />
        ) : q.type === 'signup' ? (
          <Signup a={answers} update={update} mail={!!health?.mail} />
        ) : (
          <QuestionView q={q} a={answers} update={update} onAuto={next} />
        )}
      </main>
      <footer className="nav">
        <button className="btn ghost" onClick={back} disabled={idx === 0}>Back</button>
        <div className="grow" />
        {canSkip && <button className="btn ghost skip" onClick={skip}>Skip</button>}
        <button className="btn primary" onClick={next} disabled={!answered(q, answers)}>
          {q.type === 'info' ? (q.button ?? 'Start') : idx === flow.length - 1 && !NEXT_TABLE[mode] ? 'Build my plan' : 'Continue'}
        </button>
      </footer>
      {error && <div className="toast">{error}</div>}
    </Shell>
  );
}

function Thanks({ name, onNext }: { name?: string; onNext: () => void }) {
  useEffect(() => {
    const t = setTimeout(onNext, 8000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="center">
      <div className="big-check">✓</div>
      <h1>Thanks{name ? `, ${name}` : ''}!</h1>
      <p className="lead">Enjoy your plan. Your coaches are in your corner.</p>
      <button className="btn primary" onClick={onNext}>Next visitor</button>
    </div>
  );
}

export function answered(q: Q, a: Answers): boolean {
  const v = (a as any)[q.id];
  switch (q.type) {
    case 'info':
    case 'signup':
      return true;
    case 'text':
      return !!q.optional || !!v;
    case 'multi':
      return !!q.optional || (Array.isArray(v) && v.length > 0);
    case 'barriers':
      return (a.F8pain ?? []).length > 0;
    case 'vision':
      return (a.B1 ?? []).length > 0 || !!a.B1text?.trim();
    case 'yesno-list':
      return Array.isArray(v) && v.length === q.items!.length && v.every((x: unknown) => typeof x === 'boolean');
    case 'scale-list':
      return Array.isArray(v) && v.length === q.items!.length && v.every((x: unknown) => typeof x === 'number');
    case 'times':
      return !!(a.B2?.workBed && a.B2?.workWake && a.B2?.freeWake);
    case 'height-weight':
      return !!a.N2?.skipped || !!(a.N2?.heightCm && a.N2?.weightKg);
    case 'habits':
      return q.rows!.every((r) => (a.N6 as any)?.[r.key]);
    case 'wearable':
      return !!a.C9;
    default:
      return v !== undefined && v !== null && v !== '';
  }
}

function Start({ mode, onStart, error, health }: { mode: Mode; onStart: (p?: string) => void; error: string | null; health: { ai: boolean; junction: boolean } | null }) {
  const [p, setP] = useState('');
  return (
    <Shell className="hero-dark">
      <div className="center start">
        <Logo big />
        <p className="tagline">A team in your corner, every day.</p>
        <p className="topics">Fitness <i /> Nutrition <i /> Wellbeing</p>
        <h1 className="hero">Three coaches. 12 minutes.<br />An 8-week plan to take home.</h1>
        {mode === 'all' ? (
          <button className="btn primary xl" onClick={() => onStart()}>Start</button>
        ) : (
          <div className="passbox">
            <label>Pass number</label>
            <input inputMode="numeric" maxLength={3} value={p} onChange={(e) => setP(e.target.value.replace(/\D/g, ''))} placeholder="123" />
            <button className="btn primary xl" disabled={p.length < 3} onClick={() => onStart(p)}>Start</button>
          </div>
        )}
        {error && <p className="err">{error}</p>}
        <p className="tiny muted">
          {mode === 'all' ? 'All stations on this device' : `Station ${mode}`} · AI coaches {health?.ai ? 'on' : 'off'} · Wearables {health?.junction ? 'on' : 'off'}
        </p>
      </div>
    </Shell>
  );
}

export function Shell({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={className ? `shell ${className}` : 'shell'}>{children}</div>;
}

export function Logo({ big }: { big?: boolean }) {
  return <span className={big ? 'logo big' : 'logo'} role="img" aria-label="Nuvo" dangerouslySetInnerHTML={{ __html: LOGO_SVG }} />;
}
