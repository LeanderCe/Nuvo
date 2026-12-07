import type { Answers, Flags } from '../types';

export function bmi(a: Answers): number | undefined {
  const h = a.N2?.heightCm;
  const w = a.N2?.weightKg;
  if (!h || !w || a.N2?.skipped) return undefined;
  return w / (h / 100) ** 2;
}

/** ISI: 7 items 0-4, total 0-28. */
export function isiScore(items?: number[]): number | undefined {
  if (!items || items.length !== 7 || items.some((x) => x == null)) return undefined;
  return items.reduce((s, x) => s + x, 0);
}

export function isiBand(score: number): 'none' | 'subthreshold' | 'moderate' | 'severe' {
  if (score <= 7) return 'none';
  if (score <= 14) return 'subthreshold';
  if (score <= 21) return 'moderate';
  return 'severe';
}

/** PSS-4: items 2 and 3 (index 1, 2) reverse scored. 0-16. */
export function pss4Score(items?: number[]): number | undefined {
  if (!items || items.length !== 4 || items.some((x) => x == null)) return undefined;
  return items.reduce((s, x, i) => s + (i === 1 || i === 2 ? 4 - x : x), 0);
}

/** WHO-5: raw 0-25 times 4 = 0-100. */
export function who5Score(items?: number[]): number | undefined {
  if (!items || items.length !== 5 || items.some((x) => x == null)) return undefined;
  return items.reduce((s, x) => s + x, 0) * 4;
}

export function scoffScore(items?: boolean[]): number {
  return (items ?? []).filter(Boolean).length;
}

export function computeFlags(a: Answers): Flags {
  const age = typeof a.C4 === 'number' ? a.C4 : undefined;
  const b = bmi(a);
  const isi = isiScore(a.B3);
  const who = who5Score(a.B9);
  const pain = (a.F8pain ?? []).filter((p) => p !== 'none');
  return {
    noConsent: a.C2 === 'decline',
    under16: a.C4 === 'under16',
    parq: (a.C8 ?? []).some(Boolean),
    pain,
    pregnant: a.C6 === 'yes' || a.C6 === 'na',
    u18: age !== undefined && age < 18,
    lowBMI: b !== undefined && b < 18.5,
    scoff: scoffScore(a.N9) >= 2,
    isi15: isi !== undefined && isi >= 15,
    who5low: who !== undefined && who < 50, // WHO 2024: below 50 suggests low well-being
  };
}

export const SAFETY_LINES = {
  parq: 'You answered yes on the safety check. Talk to your doctor or a qualified exercise professional before you start harder training.',
  pregnant: 'Check this plan with your midwife or doctor.',
  isi15: 'Your sleep answers are in the range where a doctor should take a proper look. Book a GP (Hausarzt) visit and mention this check.',
  who5low: 'Your answers are a good reason to talk to your doctor about how you have been feeling.',
  scoff: 'If food or eating takes up a lot of your thoughts, the BIÖG eating-disorder advice line can help: 0221 892031.',
  pain: (area: string) => `Swapped for your ${area}. If it hurts, stop and see a physio.`,
};
