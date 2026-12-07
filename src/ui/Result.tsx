import { useEffect, useRef, useState } from 'react';
import type { PlanData } from '../types';
import { api, type ChatMsg } from '../api';

const COACH: Record<string, { name: string; role: string; color: string; initial: string }> = {
  fitness: { name: 'Max', role: 'Fitness coach', color: '#E8956B', initial: 'M' },
  wellbeing: { name: 'Lena', role: 'Well-being coach', color: '#9FB4D6', initial: 'L' },
  nutrition: { name: 'Sam', role: 'Nutrition coach', color: '#A9C08F', initial: 'S' },
};

const SUGGESTIONS = ['How do I start my first session?', 'What should I eat before training?', 'I can’t fall asleep, what helps?', 'I only have 15 minutes today'];

export function Result({ pass, plan, chat, sample, onDone }: { pass: string; plan: PlanData; chat: ChatMsg[]; sample: boolean; onDone: () => void }) {
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [typing, setTyping] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [printing, setPrinting] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  const end = useRef<HTMLDivElement>(null);

  // reveal welcome messages one by one, like a real group chat
  useEffect(() => {
    if (sample) return;
    let cancelled = false;
    (async () => {
      for (const m of chat) {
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

  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, typing]);

  async function send(t: string) {
    const message = t.trim();
    if (!message || typing) return;
    setText('');
    setMsgs((x) => [...x, { from: 'user', text: message }]);
    setTyping('team');
    try {
      const r = await api.chat(pass, message);
      for (const m of r.replies) {
        setTyping(m.from);
        await new Promise((res) => setTimeout(res, 500));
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
            <h1>{plan.person.name ? `${plan.person.name}, your plan is ready` : 'Your plan is ready'}</h1>
            <p className="help">{printing === 'sent' ? 'Collect your plan at the printer.' : 'Two pages: training on the front, sleep, stress and food on the back.'}</p>
          </div>
          <div className="actions">
            <button className="btn primary" onClick={print} disabled={printing === 'sending'}>{printing === 'sending' ? 'Printing…' : printing === 'sent' ? 'Print again' : 'Print my plan'}</button>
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
            <div className="avatars">{Object.values(COACH).map((c) => <span key={c.name} style={{ background: c.color }}>{c.initial}</span>)}</div>
            <div>
              <b>Your Nuvo coaches</b>
              <p>Max, Lena, Sam and you</p>
            </div>
          </header>
          <div className="msgs">
            <div className="sys">Your coaches have read your answers{plan.watchLine ? ' and your watch data' : ''}. Ask them anything about your plan.</div>
            {msgs.map((m, i) =>
              m.from === 'user' ? (
                <div key={i} className="bubble me">{m.text}</div>
              ) : (
                <div key={i} className="bubble them">
                  <b style={{ color: COACH[m.from].color }}>{COACH[m.from].name} · {COACH[m.from].role}</b>
                  {m.text}
                </div>
              ),
            )}
            {typing && (
              <div className="bubble them typing">
                <b style={{ color: COACH[typing]?.color ?? '#85705F' }}>{COACH[typing]?.name ?? 'Your coaches'}</b>
                <span className="dots3"><i /><i /><i /></span>
              </div>
            )}
            <div ref={end} />
          </div>
          {msgs.length >= Math.min(chat.length, 3) && (
            <div className="sugg">{SUGGESTIONS.map((s) => <button key={s} className="chip sm" onClick={() => send(s)}>{s}</button>)}</div>
          )}
          <form className="composer" onSubmit={(e) => { e.preventDefault(); send(text); }}>
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Message your coaches" maxLength={500} />
            <button className="btn primary" disabled={!text.trim() || !!typing}>Send</button>
          </form>
        </section>
      )}
    </div>
  );
}
