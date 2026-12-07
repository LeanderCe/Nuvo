// 20 visitors at the same time: answers, finish (AI), plan PDF, one chat message.
import { personas } from '../fixtures/personas';
const URL = process.env.APP_URL || 'http://localhost:8787';
const N = Number(process.env.N || 20);
const list = Object.entries(personas).filter(([k]) => k !== 'sampleAlex');
const j = (r: Response) => r.json();
const t0 = Date.now();
const results = await Promise.all(Array.from({ length: N }, async (_, i) => {
  const [name, a] = list[i % list.length];
  const s = Date.now();
  try {
    const { pass } = await fetch(`${URL}/api/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }).then(j);
    await fetch(`${URL}/api/session/${pass}/answers`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(a) });
    const fin = await fetch(`${URL}/api/session/${pass}/finish`, { method: 'POST' }).then(j);
    const tFinish = Date.now() - s;
    const pdf = await fetch(`${URL}/api/session/${pass}/plan.pdf`);
    const pdfOk = pdf.ok && (await pdf.arrayBuffer()).byteLength > 20000;
    const chat = await fetch(`${URL}/api/session/${pass}/chat`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message: 'What is the one thing I should start with tomorrow?' }) }).then(j);
    return { i, name, pass, ai: fin.plan.ai?.used ?? false, tFinish, pdfOk, coach: chat.replies?.[0]?.from, total: Date.now() - s };
  } catch (e) { return { i, name, error: String(e) }; }
}));
console.table(results);
console.log('all done in', Date.now() - t0, 'ms');
