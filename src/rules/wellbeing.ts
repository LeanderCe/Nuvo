import type { Answers, Flags, PlanData, SleepBarPoint } from '../types';
import placesData from '../../content/places.json';

export const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return ((h * 60 + m) % 1440 + 1440) % 1440;
};
export const toHHMM = (m: number) => {
  const x = ((Math.round(m) % 1440) + 1440) % 1440;
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
};
/** minutes from a to b going forward over midnight */
const span = (a: number, b: number) => (b - a + 1440) % 1440;

const CAFFEINE_END: Record<string, number> = { before10: 600, '10to12': 720, '12to14': 840, '14to16': 960, after16: 1080 };

const TOOLS: Record<string, { name: string; how: string }> = {
  walk: { name: 'A walk outside', how: 'When your head is full, walk 10 minutes without your phone. Look at things far away.' },
  meditation: { name: 'Guided rest (NSDR / yoga nidra)', how: 'Lie down for 10–20 minutes with a free guided recording. Good after lunch or before a long evening.' },
  writing: { name: 'Write it down', how: 'Five minutes before bed, write tomorrow’s to-dos and worries on paper, then close the notebook.' },
  exercise: { name: 'Stress sessions', how: 'On heavy weeks, treat two training sessions as stress sessions: same plan, no pressure on numbers.' },
  music: { name: 'One calm song', how: 'Put on one song you love, sit or lie down and just listen. Nothing else for those minutes.' },
  friends: { name: 'Time with friends', how: 'Plan one meeting a week with a friend, in person, ideally outside or moving.' },
  reading: { name: 'Paper reading', how: 'Swap the last 20 minutes of screen time for a paper book or magazine.' },
};

export function buildWellbeing(a: Answers, flags: Flags): PlanData['wellbeing'] & { _lightsOutNow: string; _lightsOutTarget: string } {
  const workBed = toMin(a.B2?.workBed ?? '23:30');
  const workWake = toMin(a.B2?.workWake ?? '07:00');
  const freeWake = toMin(a.B2?.freeWake ?? a.B2?.workWake ?? '08:00');
  const inBed = span(workBed, workWake);
  const TARGET = 450; // 7 h 30 in bed

  let targetBed = workBed;
  let weeks = 0;
  if (inBed < TARGET) {
    const diff = TARGET - inBed;
    weeks = Math.ceil(diff / 15);
    targetBed = (workWake - TARGET + 1440) % 1440;
  }
  const hours = (m: number) => `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
  let sleepWindowText: string;
  if (weeks > 0) {
    const steps: string[] = [];
    for (let w = 1; w <= Math.min(weeks, 8); w++) steps.push(toHHMM(workBed - 15 * w));
    sleepWindowText = `Move lights-out 15 minutes earlier each week: ${steps.slice(0, -1).join(', ')}${steps.length > 1 ? ', then ' : ''}${steps[steps.length - 1]} from week ${Math.min(weeks, 8)}. That gives you ${hours(TARGET)} in bed. Keep waking at ${toHHMM(workWake)}.`;
  } else {
    sleepWindowText = `You already give yourself ${hours(inBed)} in bed. Keep lights-out at ${toHHMM(workBed)} and waking at ${toHHMM(workWake)}, also on free days.`;
  }

  const caffeineCut = (targetBed - 9 * 60 + 1440) % 1440;
  const screens = (targetBed - 60 + 1440) % 1440;
  const sleepBar: SleepBarPoint[] = [
    { time: toHHMM(workWake), label: 'get up, then daylight', kind: 'wake' },
    { time: toHHMM(caffeineCut), label: 'last coffee or energy drink', kind: 'caffeine' },
    { time: toHHMM(screens), label: 'screens away', kind: 'screens' },
    { time: toHHMM(targetBed), label: 'lights out', kind: 'lights_out' },
  ];

  const habits: string[] = [];
  habits.push('Go outside for 10–15 minutes of daylight soon after you get up.');
  if (span(workWake, freeWake) > 60 && span(workWake, freeWake) < 720) {
    habits.push(`On free days, get up by ${toHHMM(workWake + 60)}, within an hour of your weekday time.`);
  }
  if (['screen', 'tv', 'social', 'work', 'gaming'].includes(a.B5 ?? '')) habits.push('In the last hour before bed, put the laptop and phone away and dim the lights.');
  const lateCaffeine = a.B4 && a.B4 !== 'none' && CAFFEINE_END[a.B4] > caffeineCut && caffeineCut > 300;
  if (lateCaffeine) habits.push(`Last coffee by ${toHHMM(caffeineCut)}. Switch your afternoon coffee to decaf or herbal tea.`);
  const isi = (a.B3 ?? []).reduce((x, y) => x + (y ?? 0), 0);
  if (habits.length < 3) habits.push(isi >= 8 ? 'Skip daytime naps for now, so you are sleepy at lights-out.' : 'Keep naps to 20 minutes or less, and not after 15:00.');
  if (habits.length < 3) habits.push('After one bad night, keep your normal schedule instead of sleeping in.');

  // "What helps you unwind?" (B7) was removed (David, 11 Dec). We assume most people have no routine yet,
  // so every plan suggests three easy things to try. B7 answers from older visitors still pick the first one.
  const prefs = (a.B7 ?? []).filter((x) => x !== 'breathing' && TOOLS[x]);
  const tryKeys = Array.from(new Set([...prefs, 'walk', 'meditation', 'writing'])).slice(0, 3);
  const stressTool = {
    name: 'Cyclic sighing, 5 minutes a day',
    how: 'Breathe in through your nose, add a second short sniff, then breathe out slowly through your mouth. Repeat for five minutes.',
  };

  let nature: PlanData['wellbeing']['nature'];
  if (a.B8 !== '2plus') {
    const places = placesData.places.slice(0, 2).map((p) => p.name);
    nature = {
      text: `Build up to 2 hours a week outdoors in green space, for example four 30-minute walks.`,
      places,
    };
  }

  const vision = (a.B1 ?? []).length ? 'what you want to feel in 8 weeks' : 'your sleep and stress answers';
  const because =
    weeks > 0
      ? `You give yourself about ${hours(inBed)} in bed and want ${vision.startsWith('what') ? 'to feel better' : 'better sleep'}, so the plan moves your bedtime, not your alarm.`
      : `Your sleep time is already in a good range, so the plan protects your rhythm and adds tools for stress.`;

  return {
    because,
    sleepBar,
    sleepWindowText,
    habits: habits.slice(0, 3),
    stressTool,
    tryThese: tryKeys.map((k) => TOOLS[k]),
    nature,
    _lightsOutNow: toHHMM(workBed),
    _lightsOutTarget: toHHMM(targetBed),
  };
}
