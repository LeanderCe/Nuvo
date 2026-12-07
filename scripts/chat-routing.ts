// Checks that the right coach answers: two questions per area, Fitness, Nutrition, Wellbeing.
import 'dotenv/config';
import { buildPlan } from '../src/rules/plan';
import { personas } from '../fixtures/personas';
import { coachReply } from '../server/ai';
const a = personas.student; const plan = buildPlan(a);
const cases: [string, string][] = [
  ['fitness', 'How many sets should I do in my first session?'], ['fitness', 'My legs are sore, can I still train?'],
  ['nutrition', 'What is a good lunch at uni?'], ['nutrition', 'How do I get more protein as a vegetarian?'],
  ['wellbeing', 'I am stressed before exams, what helps?'], ['wellbeing', 'Why do I wake up tired?'],
];
let ok = 0;
for (const [want, q] of cases) {
  const [r] = await coachReply(plan, a, [], q);
  const hit = r.from === want; if (hit) ok++;
  console.log(`${hit ? 'OK  ' : 'MISS'} ${want.padEnd(9)} <- ${r.from.padEnd(9)} | ${q}\n      ${r.text}`);
}
console.log(`${ok}/${cases.length} routed to the right coach`);
