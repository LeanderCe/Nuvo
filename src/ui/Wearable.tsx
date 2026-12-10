import { useEffect, useRef, useState } from 'react';
import type { Answers, WearableNumbers } from '../types';
import { ChoiceCards, type Q } from './Questions';
import { api } from '../api';
import { isEmail } from './Signup';

import garminLogo from '../assets/trackers/garmin.png';
import ouraLogo from '../assets/trackers/oura.png';
import whoopLogo from '../assets/trackers/whoop.png';
import appleLogo from '../assets/trackers/apple.png';
import fitbitLogo from '../assets/trackers/fitbit.png';
import samsungLogo from '../assets/trackers/samsung.png';
import polarLogo from '../assets/trackers/polar.png';

/** brand logos on the tracker chips (only brands that have a chip) */
const LOGO: Record<string, string> = { apple: appleLogo, garmin: garminLogo, oura: ouraLogo, whoop: whoopLogo, fitbit: fitbitLogo, samsung: samsungLogo, polar: polarLogo };

// Junction provider slugs for the tiles. Apple uses the Junction Connect app with a code. Samsung needs a phone SDK.
// Providers that work with Junction's default app (no own developer app needed).
// WHOOP is not here on purpose: Junction has no default WHOOP app, it needs our own
// WHOOP developer app and a paid Junction plan (Grow or Scale). Its link page stays blank.
const BASE_PROVIDER: Record<string, string | undefined> = { garmin: 'garmin', oura: 'oura', fitbit: 'google_health', polar: 'polar' };
// WHOOP only once our own WHOOP app is set up in Junction (Config > Custom Credentials) and JUNCTION_WHOOP=1 is in .env.

type Upd = (p: Partial<Answers>) => void;

export function Wearable({ q, pass, a, update, junction, whoop = false, mail = false }: { q: Q; pass: string; a: Answers; update: Upd; junction: boolean; whoop?: boolean; mail?: boolean }) {
  const PROVIDER: Record<string, string | undefined> = whoop ? { ...BASE_PROVIDER, whoop: 'whoop_v2' } : BASE_PROVIDER;
  const tracker = a.C9;
  const nums: WearableNumbers = a.C10 ?? {};
  const [state, setState] = useState<'idle' | 'waiting' | 'connected' | 'error'>(nums.source === 'junction' || nums.source === 'demo' ? 'connected' : 'idle');
  const [msg, setMsg] = useState('');
  const [code, setCode] = useState<string | null>(null);
  const poll = useRef<number | null>(null);

  useEffect(() => () => { if (poll.current) clearInterval(poll.current); }, []);
  useEffect(() => {
    const onMsg = (e: MessageEvent) => { if (e.data?.nuvoJunction) startPolling(); };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  function startPolling(source: 'junction' | 'demo' = 'junction', windowMs = 100_000, quiet = false) {
    setState(quiet ? 'idle' : 'waiting');
    if (!quiet) setMsg('Loading the last 7 days from your account…');
    if (poll.current) clearInterval(poll.current);
    const started = Date.now();
    poll.current = window.setInterval(async () => {
      try {
        const s = await api.junctionStatus(pass);
        const n = s.numbers;
        if (n && (n.sleepMin || n.steps)) {
          clearInterval(poll.current!);
          update({ C10: { sleepMin: n.sleepMin, steps: n.steps, rhr: n.rhr, hrv: n.hrv, provider: n.provider ?? s.connected[0]?.name, source } });
          setState('connected');
          setMsg('');
        } else if (s.connected.length && quiet) {
          setState('waiting'); // phone sign-in done, data on its way
          setMsg(`${s.connected[0].name} is connected. Loading the last 7 days…`);
        } else if (Date.now() - started > windowMs) {
          clearInterval(poll.current!);
          setState('error');
          setMsg(s.connected.length ? 'Connected, but your data is still syncing. Read us the numbers below instead.' : 'Not connected yet. Try again or read us the numbers below.');
        }
      } catch {
        /* keep polling */
      }
    }, 3000);
  }

  // ---- sign in on the visitor's own phone (QR) or from an email link ----
  const [phoneQr, setPhoneQr] = useState<string | null>(null);
  const [mailed, setMailed] = useState<string | null>(null);
  const qrTimer = useRef<number | null>(null);
  useEffect(() => () => { if (qrTimer.current) clearTimeout(qrTimer.current); }, []);
  async function showPhoneQr(t = tracker) {
    if (!t || !PROVIDER[t]) return;
    try {
      setPhoneQr(null);
      const r = await api.junctionLink(pass, PROVIDER[t], true);
      setPhoneQr(r.qr ?? null);
      startPolling('junction', 9 * 60_000, true); // the iPad watches for the phone sign-in
      if (qrTimer.current) clearTimeout(qrTimer.current);
      qrTimer.current = window.setTimeout(() => showPhoneQr(t), 8 * 60_000); // sign-in links are short-lived: fresh code every 8 min
    } catch (e) {
      setState('error');
      setMsg(`Could not make the QR code (${(e as Error).message}). Read us the numbers below instead.`);
    }
  }
  // The email is asked at the end now (L1), so the visitor can type it here. It is saved as S1,
  // which also fills in the sign-up screen later.
  const [askMail, setAskMail] = useState(false);
  const [mailIn, setMailIn] = useState(a.S1 ?? '');
  async function emailLink() {
    const to = isEmail(a.S1) ? a.S1!.trim() : mailIn.trim();
    if (!isEmail(to)) { setAskMail(true); return; }
    if (to !== a.S1) update({ S1: to });
    try {
      const r = await api.junctionEmail(pass, PROVIDER[tracker ?? ''], labelFor(tracker), to);
      setMailed(r.sentTo);
      startPolling('junction', 15 * 60_000, true);
    } catch (e) {
      setMsg(`Could not send the email (${(e as Error).message}).`);
      setState('error');
    }
  }
  useEffect(() => {
    setPhoneQr(null); setMailed(null);
    if (poll.current) clearInterval(poll.current);
    if (qrTimer.current) clearTimeout(qrTimer.current);
    if (junction && tracker && PROVIDER[tracker] && nums.source !== 'junction') showPhoneQr(tracker);
  }, [tracker]);

  async function connect() {
    try {
      setMsg('');
      const { url } = await api.junctionLink(pass, PROVIDER[tracker ?? '']);
      const w = window.open(url, 'nuvo-connect', 'width=520,height=760');
      if (!w) location.href = url;
      startPolling();
    } catch (e) {
      setState('error');
      setMsg(`Could not open the connection (${(e as Error).message}). Read us the numbers below instead.`);
    }
  }

  async function appleCode() {
    try {
      const r = await api.junctionCode(pass);
      setCode(r.code);
      startPolling();
      setMsg('Waiting for your iPhone…');
    } catch (e) {
      setMsg(`Could not create a code (${(e as Error).message}). Read us the numbers below instead.`);
    }
  }

  async function demo() {
    try {
      await api.junctionDemo(pass, tracker === 'oura' ? 'oura' : tracker === 'fitbit' ? 'fitbit' : 'whoop_v2');
      startPolling('demo');
    } catch (e) {
      // offline fallback: a believable demo week
      update({ C10: { sleepMin: 392, steps: 6200, rhr: 61, provider: 'demo data', source: 'demo' } });
      setState('connected');
      setMsg('');
    }
  }

  const setNum = (k: keyof WearableNumbers, v: number | undefined) => update({ C10: { ...nums, [k]: v, source: nums.source === 'junction' ? 'junction' : 'manual', provider: nums.provider ?? labelFor(tracker) } });
  const sleepH = nums.sleepMin !== undefined ? Math.floor(nums.sleepMin / 60) : undefined;
  const sleepM = nums.sleepMin !== undefined ? nums.sleepMin % 60 : undefined;

  return (
    <div>
      <h1 className="qtitle">{q.title}</h1>
      <p className="help">{q.help}</p>
      <ChoiceCards qid={q.id} options={q.options!} value={tracker} logos={LOGO}
        onChange={(x) => { update({ C9: x as string, C10: x === 'none' ? undefined : a.C10 }); setState('idle'); setCode(null); setMsg(''); }} />

      {tracker === 'none' && <p className="help ok">No problem. Your plan is built from your answers, and the coaches work with those too.</p>}
      {tracker && tracker !== 'none' && (
        <div className="wear">
          {state === 'connected' ? (
            <div className="connected">
              <b>Connected{nums.provider ? `: ${nums.provider}` : ''}</b>
              <div className="nums3">
                {nums.sleepMin ? <div><strong>{sleepH} h {String(sleepM).padStart(2, '0')}</strong>sleep a night</div> : null}
                {nums.steps ? <div><strong>{nums.steps.toLocaleString('en-GB')}</strong>steps a day</div> : null}
                {nums.rhr ? <div><strong>{nums.rhr}</strong>resting heart rate</div> : null}
              </div>
              <p className="help">Your 7-day averages. Your coaches use them for your plan.</p>
            </div>
          ) : (
            <>
              {junction && tracker === 'apple' && (
                <div className="connect">
                  {!code ? (
                    <button className="btn primary" onClick={appleCode}>Connect Apple Health</button>
                  ) : (
                    <div className="code">
                      <img className="qr" src="/api/qr/vital-connect" alt="QR code for the Vital Connect app" />
                      <div>
                        <p>1. Scan to get the free <b>Vital Connect</b> app.<br />2. Open it, allow Health access, go to Settings and enter:</p>
                        <div className="codebox">{code}</div>
                        <p className="help">Takes about a minute. In a hurry? Read us the numbers below.</p>
                      </div>
                    </div>
                  )}
                </div>
              )}
              {junction && PROVIDER[tracker] && (
                <div className="connect phone">
                  <div className="phone-qr">
                    {phoneQr ? <div className="qr big" role="img" aria-label={`QR code to connect ${labelFor(tracker)} on your phone`} dangerouslySetInnerHTML={{ __html: phoneQr }} /> : <div className="qr big loading" aria-hidden="true" />}
                  </div>
                  <div className="phone-text">
                    <h3>Connect {labelFor(tracker)} on your phone</h3>
                    <ol>
                      <li>Open your phone camera and scan the code.</li>
                      <li>Sign in to {labelFor(tracker)}. Your phone usually fills in the password.</li>
                      <li>Come back here. This screen updates by itself.</li>
                    </ol>
                    <p className="help small">Nuvo never sees your password. We read 7 days of sleep, steps and heart rate and delete the connection at the end of the day.</p>
                    <div className="phone-alt">
                      {mail && (mailed
                        ? <span className="help ok">Link sent to {mailed}. Open it on your phone.</span>
                        : askMail
                          ? <form className="mail-link" onSubmit={(e) => { e.preventDefault(); emailLink(); }}>
                              <input type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" aria-label="Your email" value={mailIn} onChange={(e) => setMailIn(e.target.value)} autoFocus />
                              <button className="btn" type="submit" disabled={!isEmail(mailIn)}>Send link</button>
                            </form>
                          : <button className="btn ghost" onClick={emailLink}>Email me the link instead</button>)}
                      <button className="btn ghost" onClick={connect}>Sign in on this iPad</button>
                    </div>
                  </div>
                </div>
              )}
              {tracker === 'whoop' && !(junction && whoop) && <p className="help">WHOOP can’t be connected at the stand yet. Open the WHOOP app and read us the numbers below.</p>}
              {state === 'waiting' && <p className="help pulse">{msg}</p>}
              {state === 'error' && <p className="help warn">{msg}</p>}
              <h2 className="sub">{junction && (PROVIDER[tracker] || tracker === 'apple') ? 'Or read us three numbers from its app' : 'Open its app and read us three numbers'}</h2>
              <p className="help">7-day averages. Skip any you can't find.{tracker === 'apple' ? ' In the Health app: Browse, then Sleep, Steps and Heart, and tap W for the weekly average.' : ''}</p>
              <div className="times">
                <label><span>Sleep a night</span>
                  <div className="hm">
                    <input inputMode="numeric" placeholder="7" value={sleepH ?? ''} onChange={(e) => { const h = Number(e.target.value.replace(/\D/g, '')); setNum('sleepMin', Number.isFinite(h) && e.target.value ? Math.min(14, h) * 60 + (sleepM ?? 0) : undefined); }} /> h
                    <input inputMode="numeric" placeholder="00" value={sleepM ?? ''} onChange={(e) => setNum('sleepMin', (sleepH ?? 0) * 60 + Math.min(59, Number(e.target.value.replace(/\D/g, '')) || 0))} /> min
                  </div>
                </label>
                <label><span>Steps a day</span><input inputMode="numeric" placeholder="6000" value={nums.steps ?? ''} onChange={(e) => setNum('steps', Number(e.target.value.replace(/\D/g, '')) || undefined)} /></label>
                <label><span>Resting heart rate</span><input inputMode="numeric" placeholder="62" value={nums.rhr ?? ''} onChange={(e) => setNum('rhr', Number(e.target.value.replace(/\D/g, '')) || undefined)} /></label>
              </div>
              <p className="help muted">In the Nuvo app this happens automatically.</p>
              <button className="link" onClick={demo}>Staff: use demo data</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function labelFor(t?: string) {
  return ({ apple: 'Apple Watch', garmin: 'Garmin', oura: 'Oura', whoop: 'WHOOP', fitbit: 'Fitbit', samsung: 'Samsung', polar: 'Polar', other: 'tracker' } as Record<string, string>)[t ?? ''] ?? 'tracker';
}
