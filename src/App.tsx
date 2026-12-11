import { useEffect, useMemo, useRef, useState } from 'react';
import { FlowBg } from './ui/FlowBg';
import { Check, ChevronLeft, Dumbbell, Apple, MoonStar, type LucideIcon } from 'lucide-react';
import { playBurst } from './ui/burst';
import LOGO_SVG from './assets/nuvo-logo.svg?raw';
import content from '../content/questions.json';
// dark brown glass pages, spread through the flow so the look changes between questions (David, 8 Dec)
const DARK_PAGES = new Set(['C4', 'F1', 'F8', 'F3', 'N4', 'N6', 'N1', 'B2', 'B10', 'B3', 'B6', 'B8', 'B1']);
import type { Answers, PlanData } from './types';
import { api, type ChatMsg } from './api';
import { QuestionView, type Q } from './ui/Questions';
import { Wearable } from './ui/Wearable';
import { Signup, isEmail } from './ui/Signup';
import { Result } from './ui/Result';
import { BetaTease, Cover, COVER, CodePage, SectionEnd, knownLine } from './ui/Cover';

const QUESTIONS = content.questions as unknown as Q[];
const STATIONS = content.stations;
type Mode = 'all' | '1' | '2' | '3';
// ?review=1 shows for every question whether the PDF uses it (for the team review)
const REVIEW = typeof location !== 'undefined' && new URLSearchParams(location.search).get('review') === '1';

const STATION_SET: Record<Mode, string[]> = {
  all: ['checkin', 'fitness', 'wellbeing', 'nutrition'],
  '1': ['checkin', 'fitness'],
  '2': ['wellbeing'],
  '3': ['nutrition'],
};
const NEXT_TABLE: Record<Mode, string | null> = { all: null, '1': 'iPad 2 · Wellbeing with Daniel', '2': 'iPad 3 · Nutrition with Victoria', '3': null };
// Section order (David, 9 Dec): Fitness, Wellbeing, Nutrition. Nutrition is last, so it ends with the plan.
const ORDER = ['checkin', 'fitness', 'wellbeing', 'nutrition'];
/** what each station needs to be done before it, and where that is */
const NEEDS: Record<Mode, { stations: string[]; label: string; where: string }[]> = {
  all: [], '1': [],
  '2': [{ stations: ['checkin', 'fitness'], label: 'Fitness', where: 'iPad 1' }],
  '3': [{ stations: ['checkin', 'fitness'], label: 'Fitness', where: 'iPad 1' }, { stations: ['wellbeing'], label: 'Wellbeing', where: 'iPad 2' }],
};
/** a section counts as done if its iPad marked it, or (older sessions) its first answer exists */
const sectionDone = (st: string, a: Answers, extra: string[]) =>
  (a._done ?? []).includes(st) || extra.includes(st) ||
  (st === 'checkin' && !!a.C2) || (st === 'fitness' && !!a.F1) || (st === 'nutrition' && !!a.N1) || (st === 'wellbeing' && !!a.B2);
const STATION_LOOK: Record<Mode, { icon?: LucideIcon; coach: string; area: string; cls: string }> = {
  all: { coach: '', area: '', cls: '' },
  '1': { icon: Dumbbell, coach: 'Marcus', area: 'Fitness', cls: 's1' },
  '2': { icon: MoonStar, coach: 'Daniel', area: 'Wellbeing', cls: 's3' },
  '3': { icon: Apple, coach: 'Victoria', area: 'Nutrition', cls: 's2' },
};
const IDLE_MS = 3 * 60 * 1000;

function visible(q: Q, a: Answers): boolean {
  if (q.showIf === 'notMale') return a.C5 !== 'male';
  if (q.showIf === 'adultNotPregnant') return typeof a.C4 === 'number' && a.C4 >= 18 && a.C6 !== 'yes' && a.C6 !== 'na';
  if (q.id === 'L1') return a.C4 !== 'under16'; // email for the plan: everyone 16+, also without consent (they get the sample)
  if (a.C2 === 'decline' || a.C4 === 'under16') return q.id === 'C1' || q.id === 'C2' || q.id === 'C4';
  return true;
}

export function App() {
  const params = new URLSearchParams(location.search);
  const mode = (params.get('station') ?? 'all') as Mode;
  const [pass, setPass] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState<'start' | 'code' | 'missing' | 'flow' | 'handover' | 'building' | 'result' | 'thanks' | 'underage'>('start');
  const [covers, setCovers] = useState<string[]>([]); // coach cover screens already passed
  const [extra, setExtra] = useState<string[]>([]); // sections answered here because they were skipped on their own iPad
  const [result, setResult] = useState<{ plan: PlanData; chat: ChatMsg[]; sample: boolean; mailed?: string | null; printing?: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [health, setHealth] = useState<{ ai: boolean; junction: boolean; whoop?: boolean; mail?: boolean } | null>(null);

  const stationsHere = useMemo(() => ORDER.filter((s) => STATION_SET[mode].includes(s) || extra.includes(s)), [mode, extra]);
  const flow = useMemo(() => QUESTIONS.filter((q) => stationsHere.includes(q.station) && visible(q, answers)), [stationsHere, answers]);
  const missing = NEEDS[mode].filter((n) => !n.stations.every((s) => sectionDone(s, answers, extra)));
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
    setExtra([]);
    setCovers([]);
    setPhase('start');
  }

  async function begin(p?: string, agreed?: boolean) {
    try {
      setError(null);
      const s = await api.start(p, mode === '2' || mode === '3');
      setPass(s.pass);
      // consent is ticked on the start screen now (it used to be its own page)
      answersRef.current = { ...(s.answers ?? {}), ...(agreed ? { C2: 'agree' as const } : {}) };
      if (agreed) api.save(s.pass, answersRef.current).catch(() => {});
      setAnswers(answersRef.current);
      setIdx(0);
      remember(s.pass, 0);
      if (mode === '1' || mode === 'all') return setPhase('code');
      const sample = answersRef.current.C2 === 'decline' || answersRef.current.C4 === 'under16';
      if (sample) { if (mode === '3') await finish(s.pass); else setPhase('handover'); return; } // nothing to ask: sample plan
      const gaps = NEEDS[mode].filter((n) => !n.stations.every((st) => sectionDone(st, answersRef.current, [])));
      setPhase(gaps.length ? 'missing' : 'flow');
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

  const lastNav = useRef(0);
  async function next() {
    // a quick second tap on Continue must not also answer the next page
    const now = Date.now();
    if (now - lastNav.current < 600) return;
    lastNav.current = now;
    // an age under 16 ends the questions, as the old "I'm under 16" button did
    if (q?.type === 'age' && typeof answersRef.current.C4 === 'number' && answersRef.current.C4 < 16) {
      return setPhase('underage'); // nothing is saved; the screen goes back to the start by itself
    }
    if (pass) api.save(pass, answersRef.current).catch(() => {});
    if (idx < flow.length - 1) {
      setIdx(idx + 1);
      if (pass) remember(pass, idx + 1);
      return;
    }
    if (mode !== 'all') {
      // remember which sections this visitor has finished, for the next iPad
      const done = Array.from(new Set([...(answersRef.current._done ?? []), ...stationsHere]));
      update({ _done: done });
      if (pass) await api.save(pass, answersRef.current).catch(() => {});
    }
    if (NEXT_TABLE[mode]) {
      setPhase('handover');
      return;
    }
    await finish();
  }

  async function finish(p: string | null = pass) {
    if (!p) return;
    setResult(null);
    setPhase('building');
    try {
      await api.save(p, answersRef.current);
      const r = await api.finish(p);
      setResult(r); // the Building screen fills its ring to 100 % and then shows the plan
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
  // wearable: one tap to say "no tracker" and move on
  function skipWearable() {
    update({ C9: 'none', C10: undefined } as Partial<Answers>);
    next();
  }
  const canSkip = !!q && (q.plan === 'detail' || q.plan === 'unused') && q.type !== 'info';

  const back = () => { lastNav.current = Date.now(); const i = Math.max(0, idx - 1); setIdx(i); if (pass) remember(pass, i); };

  // ---------- screens ----------
  if (phase === 'start') return <Start mode={mode} onStart={begin} error={error} health={health} />;
  if (phase === 'code')
    return (
      <Shell className="cover-shell">
        <CodePage code={pass} stations={mode === '1'} onGo={() => setPhase('flow')} />
      </Shell>
    );
  if (phase === 'missing')
    return (
      <Shell className={`station-idle ${STATION_LOOK[mode].cls}`}>
        <div className="center">
          <h1 className="light">You haven’t done {missing.map((m) => m.label).join(' and ') || 'the earlier part'} yet.</h1>
          <p className="lead light">You can answer those questions here, or go to {missing.map((m) => m.where).join(' and ')} first.</p>
          <div className="btnrow">
            <button className="btn primary xl" onClick={() => { setExtra(Array.from(new Set(missing.flatMap((m) => m.stations)))); setIdx(0); setPhase('flow'); }}>Answer them here</button>
            <button className="btn ghost xl light" onClick={reset}>I’ll go to {missing[0]?.where ?? 'the other iPad'}</button>
          </div>
        </div>
      </Shell>
    );
  if (phase === 'handover')
    return mode === '1' || mode === '2' ? (
      <Shell className="cover-shell">
        <SectionEnd area={mode === '1' ? 'fitness' : 'wellbeing'} name={answers.C3?.trim()} code={pass} onNext={reset} known={knownLine(mode === '1' ? 'fitness' : 'wellbeing', answers as any)} />
      </Shell>
    ) : (
      <Shell className={`station-idle ${STATION_LOOK[mode].cls}`}>
        <Handover name={answers.C3} pass={pass} next={NEXT_TABLE[mode] ?? ''} onNext={reset} />
      </Shell>
    );
  if (phase === 'building')
    return <Building name={answers.C3?.trim()} watch={answers.C10?.source === 'junction'} ready={!!result} onShown={() => setPhase('result')} />;
  if (phase === 'result' && result && pass) return <Result pass={pass} plan={result.plan} chat={result.chat} sample={result.sample} onDone={() => setPhase('thanks')} mailed={result.mailed} printing={result.printing} />;
  if (phase === 'underage')
    return (
      <Shell>
        <Underage onDone={reset} />
      </Shell>
    );
  if (phase === 'thanks')
    return (
      <Shell>
        <Thanks name={answers.C3} onNext={reset} />
      </Shell>
    );

  if (!q) return <Shell><div className="center"><p className="lead">Nothing to ask here.</p><button className="btn primary" onClick={reset}>Back to start</button></div></Shell>;
  const station = STATIONS.find((s) => s.id === q.station)!;
  // cover screen once before each coach's part; on iPad 2 and 3 the start screen already is that cover
  const prevSt = idx > 0 ? flow[idx - 1]?.station : null;
  if (COVER[q.station] && !covers.includes(q.station) && (prevSt ? prevSt !== q.station : mode === 'all' || mode === '1'))
    return (
      <Shell className="cover-shell">
        <Cover area={q.station as 'fitness' | 'nutrition' | 'wellbeing'} onContinue={() => setCovers((c) => [...c, q.station])} onBack={idx > 0 ? back : undefined} />
      </Shell>
    );
  // all three parts in the header on every iPad, so "Part 2 of 3" is visible and progress does not seem to restart (review 10 Dec)
  const stationIds = ORDER.filter((s) => s !== 'checkin');
  const ageDark = DARK_PAGES.has(q.id);
  const ageShade = Math.max(0, Math.min(1, ((typeof answers.C4 === 'number' ? answers.C4 : 25) - 10) / 75));
  return (
    <Shell className={`${ageDark ? 'dark-q' : 'light-q'} st-${q.station} q-${q.id} ${q.id === 'B3' && Array.isArray(answers.B3) && answers.B3.filter((x) => x !== undefined && x !== null).length === (q.items?.length ?? 7) ? 'sleep-done' : ''}`}>
      {q.id === 'B3' && (() => { // sleep check: blue gradient that darkens with every answer (David, 11 Dec)
        const k = (Array.isArray(answers.B3) ? answers.B3.filter((x) => x !== undefined && x !== null).length : 0) / (q.items?.length ?? 7);
        // mix each colour stop from the light start (cream edges, sky blue) to the night end (deep navy)
        // starts in the warm brown of the other dark pages, the centre turns deep blue answer by answer, brown stays at the edges
        const L = [[176, 122, 74], [138, 77, 43], [92, 52, 33], [58, 40, 31], [34, 23, 18]];
        const D = [[46, 82, 168], [30, 52, 120], [38, 40, 82], [46, 31, 27], [22, 15, 12]];
        const at = [0, 30, 55, 80, 100];
        const grad = (f: number) => `radial-gradient(ellipse 95% 80% at 50% 55%, ${L.map((c, i) => `rgb(${c.map((v, j) => Math.round(v + (D[i][j] - v) * f)).join(',')}) ${at[i]}%`).join(', ')})`;
        const step = 1 / (q.items?.length ?? 7);
        // the new shade fades in over the previous one, so each answer darkens the page smoothly
        return (
          <div className="sleep-bg" aria-hidden="true" style={{ background: grad(Math.max(0, k - step)) }}>
            <i key={k} style={{ background: grad(k) }} />
          </div>
        );
      })()}
      {ageDark && q.id !== 'B3' && <div className="age-bg" aria-hidden="true"><i style={{ opacity: q.type === 'age' ? 0.08 + ageShade * 0.72 : 0.28 }} /></div>}
      <header className="top">
        <div className="brand-sm"><Logo /></div>
        <div className="progress">
          {stationIds.map((sid) => {
            const st = STATIONS.find((s) => s.id === sid)!;
            const order = ORDER.indexOf(sid);
            const cur = Math.max(ORDER.indexOf('fitness'), ORDER.indexOf(q.station));
            return (
              <div key={sid} className={`step ${order < cur ? 'done' : order === cur ? 'now' : ''}`}>
                <i style={{ background: st.color }} />
                {st.label}
              </div>
            );
          })}
        </div>
        <div className="top-right">
          <ProgressPill pct={Math.round(((idx + 1) / flow.length) * 100)} color="#6b4630" />
          <div className="pass">Code {pass}</div>
        </div>
      </header>
      {/* coach colour as a dot, name in ink: the pale coach colours were ~2:1 on the light pages (review 10 Dec) */}
      {'coach' in station && station.coach && q.type !== 'signup' && <div className="coach-tag"><i style={{ background: station.color }} aria-hidden="true" />{station.coach as string}</div>}
      {REVIEW && q.plan && q.type !== 'info' && (
        <div className={`review-tag ${q.plan}`}>
          {q.id}: {q.plan === 'core' ? 'Builds the PDF or a safety rule (no skip)' : q.plan === 'detail' ? 'Only fine-tunes one line in the PDF (can skip)' : 'Not used in the PDF at all (can skip)'}
        </div>
      )}
      {/* every title sits at the top, so the eye finds the question in the same place on every screen (review 10 Dec; was centred for short screens on 9 Dec) */}
      <main className="qwrap">
        {q.type === 'wearable' ? (
          <Wearable q={q} pass={pass!} a={answers} update={update} junction={!!health?.junction} whoop={!!health?.whoop} mail={!!health?.mail} />
        ) : q.type === 'signup' ? (
          <Signup q={q} a={answers} update={update} pass={pass} />
        ) : (
          <QuestionView key={q.id} q={q} a={answers} update={update} onAuto={idx < flow.length - 1 ? next : () => {}} />
        )}
      </main>
      <footer className="nav">
        <button className="btn glass round-back" onClick={back} disabled={idx === 0} aria-label="Back"><ChevronLeft size={30} strokeWidth={2} /></button>
        <div className="grow" />
        {canSkip && <button className="btn ghost skip" onClick={skip}>Skip</button>}
        {q.type === 'wearable' && <button className="btn ghost skip" onClick={skipWearable}>Skip for now</button>}
        <button className="btn primary" onClick={next} disabled={!answered(q, answers)}>
          {q.type === 'info' ? (q.button ?? 'Start') : idx === flow.length - 1 && !NEXT_TABLE[mode] ? 'Build my plan' : 'Continue'}
        </button>
      </footer>
      {error && <div className="toast">{error}</div>}
    </Shell>
  );
}

function Handover({ name, pass, next, onNext }: { name?: string; pass: string | null; next: string; onNext: () => void }) {
  useEffect(() => {
    const t = setTimeout(onNext, 30000); // back to the start screen for the next visitor
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="center">
      <h1 className="light">Thanks{name ? `, ${name}` : ''}! Now go to</h1>
      <p className="next-stop">{next}</p>
      <p className="tagline">Your code</p>
      <div className="code-big">{pass}</div>
      <button className="btn ghost light" onClick={onNext}>Next visitor</button>
    </div>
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

/**
 * After the last question, while the plan is made: big thank-you on the left, a soft gradient in the
 * three coach colours rising from the bottom, and a ring that fills to show how far along it is.
 * The server sends no progress, so the ring eases towards 90 % and jumps to 100 % once the plan is back.
 */
function Building({ name, watch, ready, onShown }: { name?: string; watch: boolean; ready: boolean; onShown: () => void }) {
  const [pct, setPct] = useState(0);
  const t0 = useRef(performance.now());
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const t = (performance.now() - t0.current) / 1000;
      setPct((cur) => (ready ? Math.min(100, cur + 3) : Math.max(cur, 90 * (1 - Math.exp(-t / 3.2)))));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ready]);
  useEffect(() => {
    if (pct < 100) return;
    // keep the screen up for at least 2.5 s so it never just flashes past
    const wait = Math.max(450, 2500 - (performance.now() - t0.current));
    const id = setTimeout(onShown, wait);
    return () => clearTimeout(id);
  }, [pct >= 100]);
  const steps = ['Reading your answers', watch ? 'Adding your watch data' : 'Matching your goals', 'Building your training weeks', 'Planning your meals', 'Setting your sleep routine', 'Putting your plan together'];
  const step = pct >= 100 ? 'Your plan is ready' : steps[Math.min(steps.length - 1, Math.floor((pct / 90) * steps.length))];
  const r = 34, c = 2 * Math.PI * r;
  return (
    <div className="building">
      <div className="building-text">
        <p className="building-kicker">All three areas done</p>
        <h1>Thank you{name ? `, ${name}` : ''}.</h1>
        <p className="building-lead">Marcus, Daniel and Victoria are now turning your answers{watch ? ' and your watch data' : ''} into your own 8-week plan.</p>
      </div>
      <div className="building-ring" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Preparing your plan">
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <circle cx="40" cy="40" r={r} fill="none" stroke="rgba(46, 31, 23, 0.12)" strokeWidth="5" />
          <circle cx="40" cy="40" r={r} fill="none" stroke="#2e1f17" strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} transform="rotate(-90 40 40)" />
        </svg>
        <span className="building-pct"><span>{Math.round(pct)}<small>%</small></span></span>
      </div>
      <p key={step} className="building-step">{step}</p>
    </div>
  );
}

/** Under 16: a short, polite stop, then back to the start screen. */
function Underage({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 6000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="center underage">
      <h1>Sorry, we can't make you a plan today.</h1>
      <p className="lead">Nuvo is for people aged 16 and over. Thanks for stopping by!</p>
      <button className="btn primary" onClick={onDone}>Back to the start</button>
    </div>
  );
}

export function answered(q: Q, a: Answers): boolean {
  const v = (a as any)[q.id];
  switch (q.type) {
    case 'info':
      return true;
    case 'signup':
      return isEmail(a.S1);
    case 'text':
      return !!q.optional || !!v;
    case 'multi':
      return !!q.optional || (Array.isArray(v) && v.length > 0);
    case 'barriers':
      return true; // no "None" chip: no pain picked means no pain (David, 11 Dec)
    case 'vision':
      return (a.B1 ?? []).length > 0 || !!a.B1text?.trim();
    case 'yesno-list':
      return Array.isArray(v) && v.length === q.items!.length && v.every((x: unknown) => typeof x === 'boolean');
    case 'scale-list':
    case 'slider-list':
      return Array.isArray(v) && v.length === q.items!.length && v.every((x: unknown) => typeof x === 'number');
    case 'dislikes':
      return true; // optional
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

const CONCEPT = 'A fitness coach, a wellbeing coach and a nutrition coach look at your answers, then print your personal plan.';
const CONSENT = 'I agree that Nuvo uses my answers, including health information, to make my plan today. My answers are deleted at the end of the day.';

/** Consent tick on the start screen: Start stays see-through until it is ticked. */
function ConsentTick({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button type="button" className={`consent-tick ${on ? 'on' : ''}`} role="checkbox" aria-checked={on} onClick={(e) => { e.stopPropagation(); onToggle(); }}>
      <span className="ct-box" aria-hidden="true">{on && <Check strokeWidth={3} />}</span>
      <span className="ct-text">{CONSENT}</span>
    </button>
  );
}

function Start({ mode, onStart, error, health }: { mode: Mode; onStart: (p?: string, agreed?: boolean) => void; error: string | null; health: { ai: boolean; junction: boolean } | null }) {
  const [p, setP] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [going, setGoing] = useState(false);
  const logoRef = useRef<HTMLDivElement>(null);
  const burstRef = useRef<{ release: () => void } | null>(null);
  useEffect(() => () => { const b = burstRef.current; if (b) requestAnimationFrame(() => requestAnimationFrame(b.release)); }, []);
  function go() {
    if (!agreed || going) return;
    setGoing(true);
    const rects = Array.from(logoRef.current?.querySelectorAll('svg rect') ?? []).map((r) => r.getBoundingClientRect());
    if (rects.length !== 3) return onStart(undefined, true);
    const b = playBurst(rects);
    burstRef.current = b;
    // David 9 Dec: no long hold in the three colours, but no hard cut either. The next page loads once the
    // colour wash covers the screen (about 0.8 s), then the colour dissolves over it (release, 0.75 s).
    setTimeout(() => onStart(undefined, true), 820);
  }
  if (mode !== 'all') {
    // one iPad per area: dark screen with the coach of this station
    const look = STATION_LOOK[mode];
    return (
      <Shell className={`station-idle ${look.cls}`}>
        <FlowBg palette={mode === '1' ? 'fitness' : mode === '2' ? 'wellbeing' : 'nutrition'} />
        <div className="center start">
          <div className="coach-big" aria-hidden="true">{look.icon && <look.icon strokeWidth={1.4} />}</div>
          <p className="tagline">{look.area} with {look.coach}</p>
          {mode === '1' ? (
            <>
              <h1 className="hero">Three coaches. Three iPads.<br />One 8-week plan.</h1>
              <p className="concept">{CONCEPT}</p>
              <ConsentTick on={agreed} onToggle={() => setAgreed(!agreed)} />
              <button className="btn primary xl start-btn" disabled={!agreed} onClick={() => onStart(undefined, true)}>Start</button>
            </>
          ) : (
            <>
              <h1 className="hero">Type your code from iPad 1</h1>
              <div className="passbox">
                <input inputMode="numeric" maxLength={3} value={p} onChange={(e) => setP(e.target.value.replace(/\D/g, ''))} placeholder="123" aria-label="Your code" />
                <button className="btn primary xl" disabled={p.length < 3} onClick={() => onStart(p)}>Continue</button>
              </div>
              <p className="tiny light">No code yet? Start at iPad 1 with Marcus.</p>
            </>
          )}
          <BetaTease where={mode === '3' ? 'at the end of this part' : 'at the end on iPad 3'} />
          {error && <p className="err">{error}</p>}
          <p className="tiny muted">iPad {mode} · AI coaches {health?.ai ? 'on' : 'off'} · Wearables {health?.junction ? 'on' : 'off'}</p>
        </div>
      </Shell>
    );
  }
  return (
    <Shell className="hero-dark">
      <FlowBg />
      <div className="center start">
        <div ref={logoRef}><Logo big /></div>
        <p className="tagline">A team in your corner, every day.</p>
        <p className="topics">Fitness <i /> Wellbeing <i /> Nutrition</p>
        <h1 className="hero">Three coaches. 12 minutes.<br />An 8-week plan to take home.</h1>
        <p className="concept">{CONCEPT}</p>
        <ConsentTick on={agreed} onToggle={() => setAgreed(!agreed)} />
        <button className="btn primary xl start-btn" disabled={!agreed} onClick={go}>Start</button>
        {error && <p className="err">{error}</p>}
        <p className="tiny muted">
          All areas on this device · AI coaches {health?.ai ? 'on' : 'off'} · Wearables {health?.junction ? 'on' : 'off'}
        </p>
      </div>
    </Shell>
  );
}

/** "17 %" pill with a small ring, like the team's app screens */
function ProgressPill({ pct, color }: { pct: number; color: string }) {
  const r = 11, c = 2 * Math.PI * r;
  return (
    <div className="pct" aria-label={`${pct} percent done`}>
      <span>{pct} %</span>
      <svg viewBox="0 0 28 28" aria-hidden="true">
        <circle cx="14" cy="14" r={r} fill="none" stroke="#e7dccf" strokeWidth="3" />
        <circle cx="14" cy="14" r={r} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} transform="rotate(-90 14 14)" style={{ transition: 'stroke-dashoffset .5s ease' }} />
      </svg>
    </div>
  );
}

export function Shell({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={className ? `shell ${className}` : 'shell'}>{children}</div>;
}

export function Logo({ big }: { big?: boolean }) {
  return <span className={big ? 'logo big' : 'logo'} role="img" aria-label="Nuvo" dangerouslySetInnerHTML={{ __html: LOGO_SVG }} />;
}
