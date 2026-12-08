import type { Answers, PlanData, NumberToBeat } from '../types';
import { computeFlags, SAFETY_LINES } from '../safety';
import { buildFitness, fmtNum } from './fitness';
import { buildWellbeing, toMin } from './wellbeing';
import { buildNutrition } from './nutrition';

const GOAL_LABEL: Record<string, string> = {
  stronger: 'get stronger',
  lose: 'lose some weight',
  fitter: 'get fitter',
  energy: 'have more energy',
  sleep: 'sleep better',
  stress: 'feel less stressed',
  eat: 'eat healthier',
  focus: 'focus better',
};

/** The "next 8 weeks" goals page was removed (8 Dec 2026): goals now come from the fitness (F1) and food (N1) main picks. */
const F1_GOAL: Record<string, string> = { strength: 'get stronger', lean: 'get leaner', stamina: 'build stamina', mobility: 'move more and feel less stiff', healthy: 'stay healthy' };
const N1_GOAL: Record<string, string> = { lose: 'lose some weight', gain: 'build muscle', energy: 'have more steady energy', healthier: 'eat healthier', focus: 'focus better', bloating: 'feel less bloated' };

const VISION_LABEL: Record<string, string> = {
  fall_asleep: 'fall asleep easily',
  wake_rested: 'wake up rested',
  calmer: 'feel calmer',
  switch_off: 'switch off after work',
  focus: 'focus better',
  mood: 'be in a better mood',
};

const listJoin = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const fmtSleep = (min: number) => `${Math.floor(min / 60)} h ${String(Math.round(min % 60)).padStart(2, '0')}`;

export const FOOTER =
  'Nuvo gives general guidance, not medical advice. Put together for you from your answers today. If you have a health condition or an injury, check with your doctor before you start.';

export function buildPlan(a: Answers, now = new Date()): PlanData {
  const flags = computeFlags(a);
  const name = a.C3?.trim() || undefined;
  const fitness = buildFitness(a, flags) as PlanData['fitness'] & { _swapped?: string[] };
  const swapped = fitness._swapped ?? [];
  delete fitness._swapped;
  const wb = buildWellbeing(a, flags);
  const { _lightsOutNow, _lightsOutTarget, ...wellbeing } = wb;
  const nutrition = buildNutrition(a, flags);

  const goals = a.C7?.length
    ? a.C7.map((g) => GOAL_LABEL[g] ?? g) // older sessions
    : Array.from(new Set([a.F1 && F1_GOAL[a.F1], a.N1 && N1_GOAL[a.N1]].filter((x): x is string => !!x)));
  const visionParts = (a.B1 ?? []).map((v) => VISION_LABEL[v] ?? v);
  const vision = a.B1text?.trim() ? a.B1text.trim() : visionParts.length ? `I want to ${listJoin(visionParts)}.` : undefined;

  // numbers to beat in week 8
  const w = a.C10 ?? {};
  const hasWatch = a.C9 && a.C9 !== 'none';
  const numbersToBeat: NumberToBeat[] = [
    {
      label: flags.parq || flags.pregnant ? 'Wall push-ups in one minute' : 'Push-ups in one minute',
      how: 'Do as many as you can with good form, and write the number down.',
    },
  ];
  if (w.sleepMin) numbersToBeat.push({ label: 'Sleep a night', now: fmtSleep(w.sleepMin), how: "Your watch's sleep average for the last 7 nights." });
  else if (a.B2?.workBed && a.B2?.workWake) {
    const inBed = (toMin(a.B2.workWake) - toMin(a.B2.workBed) + 1440) % 1440;
    numbersToBeat.push({ label: 'Time in bed on work nights', now: fmtSleep(inBed), how: 'From the bed and wake times you gave us. Check again in week 8.' });
  } else numbersToBeat.push({ label: 'How rested you wake up', how: 'Score it from 1 to 10 this week, then again in week 8.' });
  if (w.steps) {
    const goal = Math.min(10000, Math.round((w.steps + 2000) / 100) * 100);
    numbersToBeat.push({ label: 'Steps a day', now: fmtNum(Math.round(w.steps / 100) * 100), goal: fmtNum(goal), how: 'Your 7-day average in the same app.' });
  } else if (w.rhr) {
    numbersToBeat.push({ label: 'Resting heart rate', now: `${Math.round(w.rhr)} bpm`, how: 'Your watch’s 7-day average. It often drops as fitness improves.' });
  } else {
    numbersToBeat.push({ label: 'A 2 km brisk walk', how: 'Time it this week and again in week 8.' });
  }

  const watchBits: string[] = [];
  if (w.sleepMin) watchBits.push(`sleep ${fmtSleep(w.sleepMin)}`);
  if (w.steps) watchBits.push(`${fmtNum(Math.round(w.steps / 100) * 100)} steps`);
  if (w.rhr) watchBits.push(`resting heart rate ${Math.round(w.rhr)} bpm`);
  if (w.hrv) watchBits.push(`HRV ${Math.round(w.hrv)} ms`);
  const watchLine = hasWatch && watchBits.length ? `From your ${w.provider ?? 'watch'}${w.source === 'junction' ? ' (connected)' : ''}: ${watchBits.join(' · ')}.` : undefined;

  // safety lines
  const safetyLines: string[] = [];
  if (flags.parq) safetyLines.push(SAFETY_LINES.parq);
  if (flags.pregnant) safetyLines.push(SAFETY_LINES.pregnant);
  for (const area of swapped) safetyLines.push(SAFETY_LINES.pain(area));
  if (flags.isi15) safetyLines.push(SAFETY_LINES.isi15);
  if (flags.who5low) safetyLines.push(SAFETY_LINES.who5low);
  if (flags.scoff) safetyLines.push(SAFETY_LINES.scoff);

  const intro = goals.length
    ? `You asked for ${goals.length === 1 ? 'one thing' : goals.length === 2 ? 'two things' : 'three things'}: ${listJoin(goals)}. Your fitness, nutrition and wellbeing coaches put this together from your answers today.`
    : 'Your fitness, wellbeing and nutrition coaches put this together from your answers today.';

  return {
    generatedAt: now.toISOString(),
    person: { name, age: typeof a.C4 === 'number' ? a.C4 : undefined },
    title: name ? `${name}, here are your next eight weeks.` : 'Here are your next eight weeks.',
    intro,
    goals,
    vision,
    numbersToBeat,
    watchLine,
    fitness,
    wellbeing,
    nutrition,
    safetyLines,
    footer: FOOTER,
    flags,
  };
}
