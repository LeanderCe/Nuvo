// Junction (formerly Vital) wearable aggregator. Sandbox EU. Docs: https://docs.junction.com
// NOTE: written from the API reference; cannot be tested from the build machine (network blocked). Test on the laptop first.
import type { WearableNumbers } from '../src/types';

const BASE = (process.env.JUNCTION_BASE_URL || 'https://api.sandbox.eu.junction.com').replace(/\/$/, '');
const KEY = process.env.JUNCTION_API_KEY || '';
export const JUNCTION_ENABLED = !!KEY;

async function jx<T = any>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { 'x-vital-api-key': KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Junction ${method} ${path} → ${res.status}: ${text.slice(0, 300)}`);
  return (text ? JSON.parse(text) : {}) as T;
}

/** Create a Junction user for this visitor. client_user_id must be unique per team. */
export async function createUser(pass: string): Promise<string> {
  const r = await jx<{ user_id: string }>('POST', '/v2/user', { client_user_id: `nuvo-expo-${pass}-${Date.now()}` });
  return r.user_id;
}

/** Link widget URL. Opens Junction's hosted provider picker (or one provider directly). */
export async function linkUrl(userId: string, redirectUrl: string, provider?: string): Promise<{ url: string; token: string }> {
  const body: Record<string, unknown> = { user_id: userId, redirect_url: redirectUrl, on_close: 'redirect' };
  if (provider) body.provider = provider;
  const r = await jx<{ link_token: string; link_web_url: string }>('POST', '/v2/link/token', body);
  return { url: r.link_web_url, token: r.link_token };
}

/** One-time code for the Junction Connect iOS app (Apple Health, no custom app needed). */
export async function appCode(userId: string): Promise<{ code: string; expiresAt?: string }> {
  const r = await jx<any>('POST', `/v2/link/code/create?user_id=${encodeURIComponent(userId)}`);
  return { code: r.code, expiresAt: r.expires_at ?? r.exipres_at };
}

/** Synthetic data for demos and fallback (sandbox only). */
export async function connectDemo(userId: string, provider = 'whoop_v2'): Promise<void> {
  await jx('POST', '/v2/link/connect/demo', { user_id: userId, provider });
}

export async function connections(userId: string): Promise<{ slug: string; name: string; status?: string }[]> {
  const r = await jx<any>('GET', `/v2/user/providers/${userId}`);
  return (r.providers ?? []).map((p: any) => ({ slug: p.slug, name: p.name, status: p.status }));
}

export async function deleteUser(userId: string): Promise<void> {
  try {
    await jx('DELETE', `/v2/user/${userId}`);
  } catch {
    /* best effort */
  }
}

const PRETTY: Record<string, string> = { oura: 'Oura', garmin: 'Garmin', whoop_v2: 'WHOOP', whoop: 'WHOOP', fitbit: 'Fitbit', google_health: 'Fitbit', polar: 'Polar', apple_health_kit: 'Apple Watch', withings: 'Withings', ultrahuman: 'Ultrahuman' };
const day = (d: Date) => d.toISOString().slice(0, 10);
const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : undefined);
const nums = (xs: unknown[]) => xs.map(Number).filter((x) => Number.isFinite(x) && x > 0);

/** Pull the last 7 days and reduce to the three numbers the plan uses (+ HRV if present). */
export async function weekNumbers(userId: string): Promise<WearableNumbers & { days: { sleep: number; activity: number } }> {
  const end = new Date();
  const start = new Date(Date.now() - 8 * 864e5);
  const q = `start_date=${day(start)}&end_date=${day(end)}`;
  const [sleepR, actR] = await Promise.allSettled([
    jx<any>('GET', `/v2/summary/sleep/${userId}?${q}`),
    jx<any>('GET', `/v2/summary/activity/${userId}?${q}`),
  ]);
  const sleep: any[] = sleepR.status === 'fulfilled' ? (sleepR.value.sleep ?? []) : [];
  const act: any[] = actR.status === 'fulfilled' ? (actR.value.activity ?? []) : [];
  // keep only main sleeps (not naps) where the type is given
  const mainSleep = sleep.filter((s) => !s.type || s.type === 'long_sleep' || s.type === 'sleep');
  const sleepSec = avg(nums(mainSleep.map((s) => s.total ?? s.duration)));
  const rhrSleep = avg(nums(mainSleep.map((s) => s.hr_resting ?? s.hr_lowest)));
  const hrv = avg(nums(mainSleep.map((s) => s.average_hrv ?? s.hrv_rmssd_average)));
  const steps = avg(nums(act.map((a) => a.steps)));
  const rhrAct = avg(nums(act.map((a) => a.heart_rate?.resting_bpm ?? a.resting_heart_rate)));
  const slug = mainSleep[0]?.source?.provider ?? act[0]?.source?.provider;
  const provider = mainSleep[0]?.source?.name ?? act[0]?.source?.name ?? PRETTY[slug] ?? slug;
  return {
    sleepMin: sleepSec ? Math.round(sleepSec / 60) : undefined,
    steps: steps ? Math.round(steps) : undefined,
    rhr: rhrAct ?? rhrSleep ? Math.round((rhrAct ?? rhrSleep)!) : undefined,
    hrv: hrv ? Math.round(hrv) : undefined,
    provider,
    source: 'junction',
    days: { sleep: mainSleep.length, activity: act.length },
  };
}
