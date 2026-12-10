import type { Answers, PlanData, WearableNumbers } from './types/index';

export interface ChatMsg { from: 'user' | 'fitness' | 'wellbeing' | 'nutrition'; text: string }

async function j<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as any).error || res.statusText);
  return data as T;
}

export const api = {
  beta: (pass?: string | null) => j<{ cap: number; taken: number; mine: number | null }>('GET', `/api/beta${pass ? `?pass=${pass}` : ''}`),
  health: () => j<{ ai: boolean; junction: boolean; whoop?: boolean; mail?: boolean }>('GET', '/api/health'),
  start: (pass?: string, mustExist?: boolean) => j<{ pass: string; answers: Answers }>('POST', '/api/session', { pass, mustExist }),
  get: (pass: string) => j<{ answers: Answers; plan: PlanData | null; chat: ChatMsg[]; finished: boolean }>('GET', `/api/session/${pass}`),
  save: (pass: string, a: Partial<Answers>) => j('PUT', `/api/session/${pass}/answers`, a),
  feedback: (pass: string, a: Partial<Answers>) => j<{ ok: boolean }>('POST', `/api/session/${pass}/feedback`, a),
  finish: (pass: string) => j<{ plan: PlanData; chat: ChatMsg[]; sample: boolean; mailed?: string | null; printing?: boolean }>('POST', `/api/session/${pass}/finish`),
  print: (pass: string) => j<{ ok: boolean }>('POST', `/api/session/${pass}/print`),
  chat: (pass: string, message: string, to?: string) => j<{ replies: ChatMsg[] }>('POST', `/api/session/${pass}/chat`, { message, to }),
  junctionLink: (pass: string, provider?: string, phone = false) => j<{ url: string; qr?: string }>('POST', `/api/session/${pass}/junction/link`, { provider, returnUrl: location.origin, phone }),
  junctionEmail: (pass: string, provider?: string, label?: string, email?: string) => j<{ sentTo: string }>('POST', `/api/session/${pass}/junction/email`, { provider, label, email, returnUrl: location.origin }),
  junctionCode: (pass: string) => j<{ code: string }>('POST', `/api/session/${pass}/junction/code`),
  junctionDemo: (pass: string, provider?: string) => j('POST', `/api/session/${pass}/junction/demo`, { provider }),
  junctionStatus: (pass: string) => j<{ connected: { slug: string; name: string }[]; numbers: (WearableNumbers & { days: { sleep: number; activity: number } }) | null }>('GET', `/api/session/${pass}/junction/status`),
};
