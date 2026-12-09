// A tiny stand-in for Junction, for testing the wearable flow without internet.
// Run: npx tsx scripts/fake-junction.ts   (port 8799). The link page has a "Sign in" button like a real provider page.
import { createServer } from 'node:http';

const users = new Map<string, { connected: string | null }>();
const tokens = new Map<string, { user: string; provider: string; redirect: string }>();
let n = 0;
const json = (res: any, code: number, body: unknown) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };

createServer(async (req, res) => {
  const url = new URL(req.url!, 'http://localhost:8799');
  let body: any = {};
  if (req.method === 'POST') { const chunks: Buffer[] = []; for await (const c of req) chunks.push(c as Buffer); body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString() || '{}') : {}; }
  const p = url.pathname;
  if (req.method === 'POST' && p === '/v2/user') { const id = `u${++n}`; users.set(id, { connected: null }); return json(res, 200, { user_id: id }); }
  if (req.method === 'POST' && p === '/v2/link/token') {
    const t = `t${++n}`; tokens.set(t, { user: body.user_id, provider: body.provider ?? 'garmin', redirect: body.redirect_url });
    return json(res, 200, { link_token: t, link_web_url: `http://${req.headers.host}/link?token=${t}` });
  }
  if (p === '/link') {
    const t = tokens.get(url.searchParams.get('token') ?? '');
    if (!t) { res.writeHead(400); return res.end('expired'); }
    res.writeHead(200, { 'content-type': 'text/html' });
    return res.end(`<!doctype html><meta name="viewport" content="width=device-width"><h1>Sign in to ${t.provider}</h1><input placeholder="email"><input type="password"><form method="post" action="/link/signin?token=${url.searchParams.get('token')}"><button>Sign in</button></form>`);
  }
  if (req.method === 'POST' && p === '/link/signin') {
    const t = tokens.get(url.searchParams.get('token') ?? '')!;
    users.get(t.user)!.connected = t.provider;
    res.writeHead(302, { location: t.redirect }); return res.end();
  }
  const prov = p.match(/^\/v2\/user\/providers\/(.+)$/);
  if (prov) { const u = users.get(prov[1]); return json(res, 200, { providers: u?.connected ? [{ slug: u.connected, name: 'Garmin', status: 'connected' }] : [] }); }
  const sum = p.match(/^\/v2\/summary\/(sleep|activity)\/(.+)$/);
  if (sum) {
    const u = users.get(sum[2]);
    if (!u?.connected) return json(res, 200, { sleep: [], activity: [] });
    const src = { provider: 'garmin', name: 'Garmin' };
    return json(res, 200, sum[1] === 'sleep'
      ? { sleep: Array.from({ length: 7 }, () => ({ type: 'long_sleep', total: 6.8 * 3600, hr_lowest: 58, average_hrv: 52, source: src })) }
      : { activity: Array.from({ length: 7 }, () => ({ steps: 7300, heart_rate: { resting_bpm: 61 }, source: src })) });
  }
  if (req.method === 'DELETE') return json(res, 200, {});
  json(res, 404, { error: p });
}).listen(8799, () => console.log('fake Junction on :8799'));
