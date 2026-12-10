import { useEffect, useRef, useState } from 'react';
import type { PlanData } from '../types';
import { Dumbbell, Salad, Moon, Timer, Coffee, type LucideIcon } from 'lucide-react';
import { api, type ChatMsg } from '../api';

const COACH: Record<string, { name: string; role: string; color: string; tint: string; icon: LucideIcon }> = {
  fitness: { name: 'Marcus', role: 'Fitness', color: '#C9693B', tint: '#FBE3D6', icon: Dumbbell },
  wellbeing: { name: 'Daniel', role: 'Wellbeing', color: '#5A77A8', tint: '#E3EAF6', icon: Moon },
  nutrition: { name: 'Victoria', role: 'Nutrition', color: '#5F8241', tint: '#E6EFDC', icon: Salad },
};

const SUGGESTIONS = [
  { e: Dumbbell, t: 'How do I start my first session?' },
  { e: Timer, t: 'I only have 15 minutes today' },
  { e: Salad, t: 'What should I eat before training?' },
  { e: Moon, t: 'I can’t fall asleep, what helps?' },
  { e: Coffee, t: 'When is my last coffee?' },
];

function Avatar({ who, size = 32 }: { who: string; size?: number }) {
  const c = COACH[who];
  return <span className="av photo" style={{ width: size, height: size, boxShadow: `0 0 0 2px #fff, 0 0 0 3.5px ${c.color}` }}><img src={`/coaches/${who}.jpg`} alt={c.name} /></span>;
}

export function Result({ pass, plan, chat, sample, onDone, mailed, printing: autoPrinting }: { pass: string; plan: PlanData; chat: ChatMsg[]; sample: boolean; onDone: () => void; mailed?: string | null; printing?: boolean }) {
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [typing, setTyping] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [to, setTo] = useState<string | null>(null); // coach the visitor picked, or null = the right coach answers
  const [printing, setPrinting] = useState<'idle' | 'sending' | 'sent' | 'failed'>(autoPrinting ? 'sent' : 'idle');
  const end = useRef<HTMLDivElement>(null);
  const log = useRef<HTMLDivElement>(null);

  // reveal welcome messages one by one, like a real group chat
  useEffect(() => {
    if (sample) return;
    let cancelled = false;
    (async () => {
      for (const m of chat) {
        if (m.from === 'user') { setMsgs((x) => [...x, m]); continue; }
        setTyping(m.from);
        await new Promise((r) => setTimeout(r, 900 + Math.min(1600, m.text.length * 12)));
        if (cancelled) return;
        setTyping(null);
        setMsgs((x) => [...x, m]);
        await new Promise((r) => setTimeout(r, 350));
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => { window.scrollTo(0, 0); }, []);
  // scroll only the chat list, never the page: the plan heading and "Printing now" must stay in view on a portrait iPad
  useEffect(() => { const el = log.current; if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }); }, [msgs, typing]);

  async function send(t: string) {
    const message = t.trim();
    if (!message || typing) return;
    setText('');
    setMsgs((x) => [...x, { from: 'user', text: message }]);
    setTyping('team');
    try {
      const r = await api.chat(pass, message, to ?? undefined);
      for (const m of r.replies) {
        setTyping(m.from);
        await new Promise((res) => setTimeout(res, 450 + Math.min(900, m.text.length * 4)));
        setMsgs((x) => [...x, m]);
      }
    } catch {
      setMsgs((x) => [...x, { from: 'wellbeing', text: 'Sorry, we lost the connection for a moment. Try again, or ask the team at the stand.' }]);
    }
    setTyping(null);
  }

  async function print() {
    setPrinting('sending');
    try {
      await api.print(pass);
      setPrinting('sent');
    } catch {
      setPrinting('failed');
    }
  }

  return (
    <div className={`result ${sample ? 'solo' : ''}`}>
      <section className="planpane">
        <div className="planbar">
          <div>
            <h1>{sample ? 'This is what a Nuvo plan looks like' : plan.person.name ? `${plan.person.name}, your plan is ready` : 'Your plan is ready'}</h1>
            {(mailed || printing === 'sent') && (
              <p className="delivered">
                {printing === 'sent' && <span>🖨️ Printing now: collect it at the printer.</span>}
                {mailed && <span>✉️ Sent to {mailed}</span>}
              </p>
            )}
            <p className="help">{printing === 'sent' ? 'While it prints, ask Marcus, Daniel or Victoria anything.' : sample ? 'A sample made with invented answers. Your own plan needs your answers and your OK to use them.' : 'Two pages: training on the front, sleep, stress and food on the back.'}</p>
          </div>
          <div className="actions">
            <button className="btn primary" onClick={print} disabled={printing === 'sending'}>{printing === 'sending' ? 'Printing…' : printing === 'sent' ? 'Print again' : sample ? 'Print the sample' : 'Print my plan'}</button>
            <a className="btn ghost" href={`/api/session/${pass}/plan.pdf`} target="_blank" rel="noreferrer">PDF</a>
            <button className="btn ghost" onClick={onDone}>Finish</button>
          </div>
        </div>
        {printing === 'failed' && <p className="help warn">The printer didn't answer. Staff can open the PDF and print it from there.</p>}
        <iframe title="Your plan" className="planframe" src={`/api/session/${pass}/plan.html`} />
      </section>

      {!sample && (
        <section className="chat">
          <header className="chathead">
            <div className="avatars">{Object.keys(COACH).map((k) => <Avatar key={k} who={k} size={36} />)}</div>
            <div>
              <b>Marcus, Daniel &amp; Victoria</b>
              <p><i className="live" /> Your Nuvo coaches</p>
            </div>
          </header>
          <div className="askto">
            <span>Ask</span>
            <button className={`pill ${to === null ? 'on' : ''}`} onClick={() => setTo(null)}>All three</button>
            {Object.entries(COACH).map(([k, c]) => (
              <button key={k} className={`pill ${to === k ? 'on' : ''}`} onClick={() => setTo(to === k ? null : k)}><c.icon width={16} height={16} strokeWidth={2} style={{ color: c.color }} />{c.name}</button>
            ))}
          </div>
          <div className="msgs" ref={log}>
            <div className="sys">They have read your answers{plan.watchLine ? ' and your watch data' : ''}. Ask anything about your plan, the right coach answers.</div>
            {msgs.map((m, i) => {
              if (m.from === 'user') return <div key={i} className="bubble me">{m.text}</div>;
              const c = COACH[m.from];
              const prev = msgs[i - 1];
              const grouped = prev && prev.from === m.from;
              return (
                <div key={i} className={`cmsg ${grouped ? 'grouped' : ''}`}>
                  {grouped ? <span className="av ghost" /> : <Avatar who={m.from} />}
                  <div className="them">
                    {!grouped && <div className="who"><b style={{ color: c.color }}>{c.name}</b><span>{c.role}</span></div>}
                    <div className="bubble">{m.text}</div>
                  </div>
                </div>
              );
            })}
            {typing && (
              <div className="cmsg">
                {COACH[typing] ? <Avatar who={typing} /> : <span className="av stack">{Object.keys(COACH).map((k) => <Avatar key={k} who={k} size={18} />)}</span>}
                <div className="them">
                  <div className="who"><span>{COACH[typing] ? `${COACH[typing].name} is typing` : 'Reading your question'}</span></div>
                  <div className="bubble typing"><span className="dots3"><i /><i /><i /></span></div>
                </div>
              </div>
            )}
            <div ref={end} />
          </div>
          {msgs.length >= Math.min(chat.length, 3) && (
            <div className="sugg">{SUGGESTIONS.map((s) => <button key={s.t} className="pill" onClick={() => send(s.t)}><s.e width={16} height={16} strokeWidth={2} />{s.t}</button>)}</div>
          )}
          <form className="composer" onSubmit={(e) => { e.preventDefault(); send(text); }}>
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder={to ? `Ask ${COACH[to].name}…` : 'Ask your coaches…'} maxLength={500} />
            <button className="send" aria-label="Send" disabled={!text.trim() || !!typing}>
              <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
