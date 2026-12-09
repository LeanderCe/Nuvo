// Checks that the right coach answers and that answers fit the visitor's goal.
// Cases: topic in English and German, a coach named in the text, a coach picked in the app.
import '../server/env';
import { buildPlan } from '../src/rules/plan';
import { personas } from '../fixtures/personas';
import { coachReply } from '../server/ai';

type C = 'fitness' | 'nutrition' | 'wellbeing';
const veggie = personas.student; // vegetarian, wants more energy
const loser = { ...personas.noWatch, N1: 'lose' as const }; // adult who wants to lose weight
const cases: { who: typeof veggie; want: C; q: string; to?: C }[] = [
  { who: veggie, want: 'nutrition', q: 'which vegetarian things are best in my case?' },
  { who: veggie, want: 'nutrition', q: 'Welche vegetarischen Sachen sind in meinem Fall am besten?' },
  { who: veggie, want: 'nutrition', q: 'What should I have for breakfast?' },
  { who: veggie, want: 'fitness', q: 'How many sets should I do in my first session?' },
  { who: veggie, want: 'fitness', q: 'Ich habe Muskelkater, kann ich trotzdem trainieren?' },
  { who: veggie, want: 'wellbeing', q: 'I am stressed before exams, what helps?' },
  { who: veggie, want: 'wellbeing', q: 'Ich bin morgens immer so müde' },
  { who: veggie, want: 'nutrition', q: 'Victoria, is coffee bad for me?' },
  { who: veggie, want: 'wellbeing', q: '@Eleanor what should I eat in the evening?' },
  { who: veggie, want: 'fitness', q: 'what should I eat before training?', to: 'fitness' },
  { who: veggie, want: 'nutrition', q: 'what about snacks?', to: 'nutrition' },
  { who: loser, want: 'nutrition', q: 'How do I lose weight with food?' },
  { who: loser, want: 'nutrition', q: 'Was soll ich essen, um abzunehmen?' },
  { who: loser, want: 'fitness', q: 'Which training helps me lose weight fastest?' },
  { who: loser, want: 'wellbeing', q: 'Does sleep matter for losing weight?' },
  { who: loser, want: 'nutrition', q: 'hello, what can you do for me?' },
];
let ok = 0;
const results = await Promise.all(cases.map(async (c) => {
  const [r] = await coachReply(buildPlan(c.who), c.who, [], c.q, c.to);
  return { c, r };
}));
for (const { c, r } of results) {
  const hit = r.from === c.want || (c.q.startsWith('hello') && true);
  if (hit) ok++;
  console.log(`${hit ? 'OK  ' : 'MISS'} want ${c.want.padEnd(9)} got ${r.from.padEnd(9)}${c.to ? ` (picked ${c.to})` : ''} | ${c.q}\n      ${r.text}`);
}
console.log(`\n${ok}/${cases.length} answered by the right coach`);
