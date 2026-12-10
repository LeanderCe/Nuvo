import type { Answers, Flags, PlanData, Session, ExerciseLine } from '../types';
import library from '../../content/exercises.json';

type Ex = (typeof library.exercises)[number];
type Slot = 'squat' | 'hinge' | 'hpush' | 'vpush' | 'hpull' | 'vpull' | 'single' | 'core' | 'carry';

const EX: Ex[] = library.exercises;
const byId = (id: string) => EX.find((e) => e.id === id)!;

export function level(a: Answers): 'new' | 'some' | 'experienced' {
  if (a.F3 === '6to24m') return 'some';
  if (a.F3 === '2y') return 'experienced';
  return 'new';
}

function equipFor(a: Answers): string[] {
  const expensive = (a.F8barriers ?? []).includes('expensive');
  const place = a.F6 ?? 'gym';
  if (expensive && place === 'gym') return ['bodyweight', 'band'];
  switch (place) {
    case 'gym':
      return ['gym', 'dumbbell'];
    case 'home_equipment':
      return ['dumbbell', 'band', 'bodyweight'];
    case 'classes':
      return ['gym', 'dumbbell', 'bodyweight'];
    default:
      return ['bodyweight'];
  }
}

const DAY_TEMPLATES: Record<string, Slot[]> = {
  A: ['squat', 'hpush', 'hpull', 'hinge', 'core', 'single', 'carry'],
  B: ['single', 'vpull', 'vpush', 'hinge', 'carry', 'core', 'squat'],
  C: ['squat', 'hpull', 'hpush', 'single', 'core', 'carry'],
  U: ['hpush', 'hpull', 'vpush', 'vpull', 'core', 'carry'],
  L: ['squat', 'hinge', 'single', 'core', 'carry', 'single'],
  F: ['hinge', 'hpush', 'vpull', 'single', 'core', 'carry'],
  Pu: ['hpush', 'vpush', 'hpush', 'vpush', 'core', 'carry'],
  Pl: ['vpull', 'hpull', 'hinge', 'hpull', 'carry', 'core'],
  Le: ['squat', 'hinge', 'single', 'core', 'carry', 'single'],
};

/** Pick an exercise for a slot, honouring equipment and pain. variant picks a different option for repeated days. */
function pick(slot: Slot, equip: string[], pain: string[], variant: number, used: Set<string>, beginner = false, usedElsewhere: Set<string> = new Set()): { ex: Ex; swapped?: string } {
  let all = EX.filter((e) => e.slot === slot && e.equip.some((q) => equip.includes(q)) && !(beginner && e.adv));
  if (!all.length) {
    // only advanced options for this slot and equipment: use their beginner alternatives
    all = EX.filter((e) => e.slot === slot && e.equip.some((q) => equip.includes(q))).map((e) => (e.adv && e.alt ? byId(e.alt) : e));
  }
  // prefer exercises not used in another session, so sessions differ
  const options = [...all.filter((e) => !usedElsewhere.has(e.id)), ...all.filter((e) => usedElsewhere.has(e.id))];
  if (!options.length) throw new Error(`No exercise for slot ${slot}`);
  const ordered = [...options.slice(variant % options.length), ...options.slice(0, variant % options.length)];
  for (const cand of ordered) {
    if (used.has(cand.id)) continue;
    const hit = cand.avoid.find((ar) => pain.includes(ar));
    if (!hit) return { ex: cand };
    let alt: Ex | undefined = cand.alt ? byId(cand.alt) : undefined;
    if (alt && beginner && alt.adv) alt = alt.alt ? byId(alt.alt) : undefined;
    // follow the alt chain until safe for all pain areas
    let guard = 0;
    while (alt && alt.avoid.some((ar) => pain.includes(ar)) && guard++ < 4) alt = alt.alt ? byId(alt.alt) : undefined;
    if (alt && !used.has(alt.id)) return { ex: alt, swapped: hit };
  }
  // fall back: any safe option even if used
  const safe = options.find((e) => !e.avoid.some((ar) => pain.includes(ar)));
  return { ex: safe ?? options[0] };
}

function dose(ex: Ex, idx: number, lvl: string, goal: string | undefined, flags: Flags): string {
  const gentle = flags.parq || flags.pregnant;
  const main = idx < 2;
  let sets: number;
  let reps: string;
  if (gentle) {
    sets = 2;
    reps = '8–12';
  } else if (lvl === 'new') {
    sets = main ? 3 : 2;
    reps = '8–12';
  } else {
    sets = main ? 4 : 3;
    reps = main && goal === 'strength' ? '5–8' : main ? '6–10' : '8–12';
  }
  switch (ex.doseType) {
    case 'each':
      return `${sets} × ${gentle || lvl === 'new' ? '8' : '8–10'} each side`;
    case 'time':
      return `${Math.min(sets, 3)} × ${gentle || lvl === 'new' ? '20–30' : '30–45'} s`;
    case 'distance':
      return `${Math.min(sets, 3)} × 30 m`;
    default:
      return `${sets} × ${reps}`;
  }
}

function exercisesPerSession(minutes: number): number {
  if (minutes <= 20) return 3;
  if (minutes <= 30) return 4;
  if (minutes <= 45) return 5;
  return 6;
}

const CARDIO: Record<string, { name: string; easy: string }> = {
  running: { name: 'Easy run', easy: 'Run at a pace where you can still talk.' },
  cycling: { name: 'Bike ride', easy: 'Steady ride, breathing faster but able to talk.' },
  swimming: { name: 'Swim', easy: 'Easy laps, rest at the wall when you need to.' },
  walking: { name: 'Brisk walk', easy: 'Walk fast enough to breathe a bit harder.' },
  climbing: { name: 'Bouldering', easy: 'Easy routes for 10 minutes, then work on 3–4 problems.' },
  team: { name: 'Team sport', easy: 'Your usual game or training counts.' },
  hiit: { name: 'Class', easy: 'Any class you enjoy, at your own pace.' },
  martial_arts: { name: 'Martial arts', easy: 'Your usual class or training counts.' },
  dance: { name: 'Dance', easy: 'A dance class, or 30 minutes of dancing to music at home.' },
  yoga: { name: 'Yoga or Pilates', easy: 'A full class or a 30-minute video at home.' },
  lifting: { name: 'Brisk walk', easy: 'Walk fast enough to breathe a bit harder.' },
};

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const SPREAD: Record<number, number[]> = {
  1: [1],
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 4, 5],
  6: [0, 1, 2, 3, 4, 5],
};

export function buildFitness(a: Answers, flags: Flags): PlanData['fitness'] {
  const lvl = level(a);
  const days = Math.max(1, Math.min(6, a.F4 ?? 3));
  const barriers = a.F8barriers ?? [];
  const noTime = barriers.includes('time');
  const irregular = barriers.includes('irregular');
  const dontKnow = barriers.includes('dontknow');
  const lowEnergy = barriers.includes('energy');
  const bored = barriers.includes('bored');
  const goal = a.F1;
  const gentle = flags.parq || flags.pregnant;

  let minutes = a.F5 ?? 45;
  if (noTime) minutes = Math.min(minutes, 30) as typeof minutes;

  const cap = lvl === 'new' ? 3 : lvl === 'some' ? 4 : 5;
  let strengthDays = Math.min(days, cap);
  if (days >= 2) strengthDays = Math.max(2, strengthDays);

  // split
  let split: string;
  let ids: string[];
  if (strengthDays === 1) {
    split = 'One full-body session';
    ids = ['A'];
  } else if (strengthDays === 2) {
    split = 'Two full-body sessions';
    ids = ['A', 'B'];
  } else if (strengthDays === 3 && lvl === 'new') {
    split = 'Three full-body sessions';
    ids = ['A', 'B', 'A'];
  } else if (strengthDays === 3) {
    split = 'Upper, lower and full body';
    ids = ['U', 'L', 'F'];
  } else if (strengthDays === 4 || lvl !== 'experienced') {
    split = 'Upper and lower, twice';
    ids = ['U', 'L', 'U', 'L'];
  } else {
    split = 'Upper, lower, push, pull, legs';
    ids = ['U', 'L', 'Pu', 'Pl', 'Le'];
  }

  const equip = equipFor(a);
  const nEx = exercisesPerSession(minutes);
  const titles: Record<string, string> = { A: 'Full body A', B: 'Full body B', C: 'Full body C', U: 'Upper body', L: 'Lower body', F: 'Full body', Pu: 'Push', Pl: 'Pull', Le: 'Legs' };

  const uniqueIds = [...new Set(ids)];
  const swappedAreas = new Set<string>();
  const usedAcross = new Set<string>();
  const beginner = lvl === 'new' || flags.parq || flags.pregnant;
  const sessions: Session[] = uniqueIds.map((id) => {
    const repeatCount = ids.filter((x) => x === id).length;
    const used = new Set<string>();
    const tmpl = DAY_TEMPLATES[id];
    const lines: ExerciseLine[] = [];
    for (let i = 0; i < tmpl.length && lines.length < nEx; i++) {
      const slot = tmpl[i];
      const { ex, swapped } = pick(slot, equip, flags.pain, 0, used, beginner, usedAcross);
      if (used.has(ex.id)) continue;
      used.add(ex.id);
      usedAcross.add(ex.id);
      if (swapped) swappedAreas.add(swapped);
      lines.push({ name: ex.name, dose: dose(ex, lines.length, lvl, goal, flags), cue: ex.cue, swappedFor: swapped });
    }
    const label = ids.length > 1 && uniqueIds.length < ids.length && repeatCount > 1 ? ` (${repeatCount}× a week)` : '';
    return {
      id,
      title: (id.length === 1 && 'ABC'.includes(id) ? `Session ${id}` : titles[id]) + label,
      kind: 'strength',
      minutes,
      format: minutes <= 20 ? 'Circuit: do the 3 exercises back to back, 2–3 rounds' : undefined,
      exercises: lines,
    };
  });

  // cardio and extra days
  const enjoy = (a.F7 ?? []).filter((x) => x !== 'lifting' && x !== 'other'); // "other" is free text: only the coaches read it
  const favourite = enjoy[0] ?? 'walking';
  const extraDays = days - ids.length;
  const weeklyStrengthMin = ids.length * 30;
  const gap = Math.max(0, 150 - weeklyStrengthMin);
  const cardioList: string[] = [];
  for (let i = 0; i < extraDays; i++) cardioList.push(enjoy[i % Math.max(1, enjoy.length)] ?? 'walking');

  let cardio: string;
  const fav = CARDIO[favourite] ?? CARDIO.walking;
  if (goal === 'stamina' && !gentle) {
    cardio = `Two cardio sessions a week: one easy ${fav.name.toLowerCase()} of 30–40 minutes, and one interval session (warm up, then 6 × 1 minute hard, 2 minutes easy).`;
  } else if (gap > 0) {
    const perWeek = Math.max(1, Math.round(gap / 30));
    cardio = `Add about ${gap} minutes of ${fav.name.toLowerCase()} a week, for example ${perWeek} × ${Math.round(gap / perWeek / 5) * 5} minutes. ${fav.easy}`;
  } else {
    cardio = `Your training already covers the weekly activity target. Keep any ${fav.name.toLowerCase()} you enjoy on top.`;
  }

  const cardioSessions: Session[] = [...new Set(cardioList)].map((k, i) => ({
    id: `C${i + 1}`,
    title: CARDIO[k]?.name ?? 'Cardio',
    kind: k === 'yoga' ? 'mobility' : 'cardio',
    minutes: 30,
    exercises: [],
    note: CARDIO[k]?.easy,
  }));

  // steps
  const steps = a.C10?.steps;
  const stepsLine = steps
    ? `Walk ${fmtNum(Math.min(10000, Math.round((steps + 2000) / 100) * 100))} steps a day (now about ${fmtNum(Math.round(steps / 100) * 100)}).`
    : 'Take a 20-minute walk every day.';

  // week grid
  const seq: string[] = [];
  const allIds = [...ids, ...cardioList.map((k) => cardioSessions.find((c) => c.title === (CARDIO[k]?.name ?? 'Cardio'))!.id)];
  // interleave strength and cardio so strength days are not back to back where possible
  const strengthQ = [...ids];
  const cardioQ = allIds.slice(ids.length);
  while (strengthQ.length || cardioQ.length) {
    if (strengthQ.length) seq.push(strengthQ.shift()!);
    if (cardioQ.length) seq.push(cardioQ.shift()!);
  }
  const slots = SPREAD[seq.length] ?? SPREAD[6];
  const week = WEEKDAYS.map((d, i) => {
    const pos = slots.indexOf(i);
    return { day: d, session: pos >= 0 ? seq[pos] : undefined };
  });
  const shortName = (id: string) => {
    const s = [...sessions, ...cardioSessions].find((x) => x.id === id);
    return s ? s.title.replace(/ \(.*\)/, '') : id;
  };
  const orderText = irregular
    ? `Do them in order: ${seq.map(shortName).join(', ')}, then start again, on whichever days are free. Leave a day between strength sessions.`
    : undefined;

  const progression = [
    lowEnergy
      ? 'Weeks 1–2: keep the effort around 6 out of 10. Weeks 1–4: when every set reaches the top of the range, add the smallest weight step.'
      : 'Weeks 1–4: learn the moves. When every set reaches the top of the range, add the smallest weight step.',
    gentle
      ? 'Weeks 5–8: add a few reps or a little weight if it feels easy. Keep the effort around 6 out of 10.'
      : `Weeks 5–8: build. Add one set to the first two exercises and try one harder variation per session.${bored ? ' Swap exercise variations every 2 weeks.' : ''}`,
  ];

  const effortLine = gentle
    ? 'Keep every set around 6 out of 10 effort.'
    : 'End every set with 2–3 reps still in you.';

  const because = buildBecause(a, lvl, days, minutes, ids.length, irregular);

  return {
    level: lvl,
    split,
    because,
    week,
    orderText,
    sessions: [...sessions, ...cardioSessions],
    minimumVersion: noTime
      ? 'Exam or deadline week? Do the 15-minute minimum version: the first 3 exercises of any session, 2 rounds.'
      : undefined,
    cardio: `${cardio} ${effortLine}`.trim(),
    steps: stepsLine,
    deskHabit: 'Every 30 minutes at the laptop, stand up and move for 2–3 minutes.',
    progression,
    retest: 'Week 8: repeat the push-up test from week 1 and compare.',
    showCues: dontKnow || lvl === 'new',
    _swapped: [...swappedAreas],
  } as PlanData['fitness'] & { _swapped: string[] };
}

function buildBecause(a: Answers, lvl: string, days: number, minutes: number, strength: number, irregular: boolean): string {
  const lvlText = lvl === 'new' ? "You're new to lifting" : lvl === 'some' ? 'You have some lifting experience' : "You're an experienced lifter";
  const parts = [`${lvlText}, have ${days} day${days > 1 ? 's' : ''} and like ${minutes}-minute sessions`];
  if (irregular) parts.push('and your weeks change a lot, so the sessions aren’t tied to weekdays');
  return `${strength} strength session${strength > 1 ? 's' : ''} a week. ${parts.join(' ')}.`;
}

export function fmtNum(n: number): string {
  return n.toLocaleString('en-GB');
}
