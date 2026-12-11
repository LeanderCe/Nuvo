import type { Answers, Flags, PlanData } from '../types';
import foods from '../../content/foods.json';
import { bmi } from '../safety';

const round50 = (n: number) => Math.round(n / 50) * 50;
const fmt = (n: number) => n.toLocaleString('en-GB');

export function mifflin(a: Answers): number | undefined {
  const w = a.N2?.weightKg;
  const h = a.N2?.heightCm;
  const age = typeof a.C4 === 'number' ? a.C4 : undefined;
  if (!w || !h || !age) return undefined;
  const s = a.C5 === 'male' ? 5 : a.C5 === 'female' ? -161 : -78;
  return 10 * w + 6.25 * h - 5 * age + s;
}

export function activityFactor(a: Answers): number {
  const d = Math.max(a.F2 ?? 0, Math.min(a.F4 ?? 0, 7));
  if (d === 0) return 1.2;
  if (d <= 3) return 1.375;
  if (d <= 5) return 1.55;
  return 1.725;
}

export function weightGoal(a: Answers): 'lose' | 'gain' | undefined {
  const main = a.N1 ?? a.C7?.[0];
  if (main === 'lose' || a.C7?.[0] === 'lose') return 'lose';
  if (main === 'gain') return 'gain';
  return undefined;
}

function allowedFood(item: { tags: string[]; avoidKey?: string | string[] }, a: Answers): boolean {
  const diet = a.N4 ?? 'everything';
  const avoid = a.N8 ?? [];
  const keys = item.avoidKey === undefined ? [] : Array.isArray(item.avoidKey) ? item.avoidKey : [item.avoidKey];
  if (keys.some((k) => avoid.includes(k))) return false;
  const t = item.tags;
  if (t.some((tag) => avoid.includes(tag))) return false; // e.g. "dairy", "gluten" from the avoid list
  const out = DIET_EXCLUDES[diet] ?? [];
  return !t.some((tag) => out.includes(tag));
}

/**
 * Food tags each diet leaves out. Used for the plate examples and to grey out
 * the food photo tiles (N8) a visitor would never eat anyway.
 * Vegetarian: no meat, fish or seafood. Vegan: also no eggs or dairy.
 * Pescatarian: fish and seafood, no meat. Halal: no pork (shellfish is allowed in
 * most schools, so it stays). Kosher: no pork, no shellfish (fish need fins and scales).
 * Halal and kosher meat must be slaughtered the right way, so lamb and liver stay open.
 */
export const DIET_EXCLUDES: Record<string, string[]> = {
  everything: [],
  vegetarian: ['meat', 'fish', 'pork', 'shellfish'],
  vegan: ['meat', 'fish', 'pork', 'shellfish', 'dairy', 'egg'],
  pescatarian: ['meat', 'pork'],
  halal: ['pork'],
  kosher: ['pork', 'shellfish'],
  nodairy: ['dairy'],
  nogluten: ['gluten'],
};

/** True when the visitor's diet already rules this food out (its tile is greyed out). */
export const ruledOutByDiet = (tags: string[] | undefined, diet: string | undefined) =>
  !!tags?.some((t) => (DIET_EXCLUDES[diet ?? 'everything'] ?? []).includes(t));

const pickFoods = (list: { name: string; tags: string[]; avoidKey?: string | string[] }[], a: Answers, n = 2) =>
  list.filter((f) => allowedFood(f, a)).slice(0, n).map((f) => f.name);

export function fibreBand(a: Answers): string {
  const h = a.N6 ?? {};
  const fv = { '0-1': 0, '2-3': 1, '4-5': 2, '5+': 3 }[h.fv ?? '2-3'] ?? 1;
  const gr = { white: 0, mixed: 1, wholegrain: 2 }[h.grains ?? 'mixed'] ?? 1;
  const pu = { '0': 0, '1-2': 1, '3+': 2 }[h.pulses ?? '0'] ?? 0;
  const score = fv + gr + pu;
  if (score <= 2) return 'likely under 20 g';
  if (score <= 4) return 'about 20–30 g';
  return 'likely 30 g or more';
}

export function buildNutrition(a: Answers, flags: Flags): PlanData['nutrition'] {
  const h = a.N6 ?? {};
  const goal = weightGoal(a);
  const age = typeof a.C4 === 'number' ? a.C4 : undefined;
  const w = a.N2?.weightKg;
  const b = bmi(a);
  const trains = (a.F4 ?? 0) >= 2;
  const meals = a.N3 === '1-2' ? 2 : a.N3 === '4' ? 4 : a.N3 === '5+' ? 5 : 3;
  const diet = a.N4 ?? 'everything';
  const veggie = diet === 'vegetarian' || diet === 'vegan';

  // ---- protein
  let proteinG: string | undefined;
  const showNumbers = !!w && !a.N2?.skipped && !flags.scoff && !flags.u18;
  if (showNumbers && w) {
    const refW = b && b >= 30 ? 25 * ((a.N2!.heightCm! / 100) ** 2) : w; // BMI 30+: use weight at BMI 25 (our assumption)
    if (trains || goal === 'gain' || a.F1 === 'strength') {
      const lo = goal === 'lose' ? 1.8 : 1.4;
      const hi = 2.0;
      proteinG = `${Math.round((refW * lo) / 10) * 10}–${Math.round((refW * hi) / 10) * 10} g`;
    } else {
      proteinG = `at least ${Math.round((refW * 0.8) / 5) * 5} g`;
    }
  }
  const palmsPerMeal = a.C5 === 'male' ? '2 palms' : a.C5 === 'female' ? '1 palm' : '1–2 palms';
  const proteinPalms = `${palmsPerMeal} at each meal (1 palm is about 20–30 g)`;

  // ---- calories
  let kcal: PlanData['nutrition']['targets']['kcal'];
  // calories only when the eating screen was actually answered (all 5 items) and is negative;
  // a skipped screen counts as unknown, so no calorie numbers
  const scoffAnswered = Array.isArray(a.N9) && a.N9.length === 5 && a.N9.every((x) => typeof x === 'boolean');
  const caloriesAllowed =
    !!goal && age !== undefined && age >= 18 && !flags.pregnant && !!w && !a.N2?.skipped && scoffAnswered && !flags.scoff && !(goal === 'lose' && flags.lowBMI);
  const rmr = mifflin(a);
  if (caloriesAllowed && rmr) {
    const maint = rmr * activityFactor(a);
    const maintRange = `${fmt(round50(maint * 0.9))}–${fmt(round50(maint * 1.1))} kcal`;
    if (goal === 'lose') {
      const target = Math.max(1200, rmr, maint - 500);
      kcal = {
        maintenance: maintRange,
        target: `about ${fmt(round50(target))} kcal`,
        change: `${fmt(round50(maint - target))} kcal less a day`,
        foodTranslation: 'Have 1 cupped hand of carbs and 1 thumb of fat less at 2 meals (about 400–440 kcal), and swap one sugary drink for water.',
        paceLine: trains ? 'Aim to lose about 0.5–0.7% of your weight a week.' : 'Aim for about 0.5 kg a week, not faster.',
      };
    } else {
      kcal = {
        maintenance: maintRange,
        target: `about ${fmt(round50(maint + 250))} kcal`,
        change: '+200 to +300 kcal a day',
        foodTranslation: `Add one snack: ${veggie && diet === 'vegan' ? 'soy yogurt' : 'Greek yogurt or quark'} with a cupped hand of oats or fruit and a thumb of nuts (about 250–350 kcal).`,
        paceLine: trains ? 'Gain slowly: a bigger surplus mostly adds fat, not muscle.' : 'The extra food only builds muscle if you train.',
      };
    }
  }

  // ---- fibre
  const fibreSwaps: string[] = [];
  if (h.grains !== 'wholegrain') fibreSwaps.push('Swap white bread for wholegrain: each slice adds about 4 g.');
  if (!(a.N8 ?? []).includes('pulses') && h.pulses !== '3+') fibreSwaps.push('Add peas or lentils to dinner: 125 g of peas is about 12 g.');
  if (fibreSwaps.length < 2) fibreSwaps.push('Have a pear or an apple as a snack: about 4 g each.');
  fibreSwaps.push('Increase over 2–3 weeks and drink more water.');

  // ---- plate
  const portion = (n: string) => (a.C5 === 'male' ? `2 ${n}` : a.C5 === 'female' ? `1 ${n.replace(/s$/, '').replace(/fist$/, 'fist')}` : `1–2 ${n}`);
  const plate = [
    { part: 'Vegetables and fruit', portion: `half the plate, ${portion('fists')}`, examples: pickFoods(foods.veg, a), color: '#A9C08F' },
    { part: 'Wholegrains', portion: `a quarter, ${portion('cupped hands')}`, examples: pickFoods(foods.grains, a), color: '#E3CDB1' },
    { part: 'Protein', portion: `a quarter, ${portion('palms')}`, examples: pickFoods(foods.protein, a), color: '#C08552' },
    { part: 'Healthy fats', portion: `${portion('thumbs')}`, examples: pickFoods(foods.fats, a), color: '#D8B25A' },
    { part: 'Water to drink', portion: 'rather than juice or energy drinks', examples: [], color: '#BFD3EA' },
  ];

  // ---- more of / less of
  const more: string[] = [];
  const less: string[] = [];
  if (h.fv === '0-1' || h.fv === '2-3') more.push('Vegetables and fruit, up to five portions a day');
  if (h.grains !== 'wholegrain') more.push('Wholegrain bread, pasta, rice and oats');
  if (h.pulses === '0' && !(a.N8 ?? []).includes('pulses')) more.push('Beans, lentils or chickpeas, two or three times a week');
  if (h.protein === 'sometimes' || h.protein === 'rarely') more.push('A protein food at every meal');
  if (goal === 'lose') more.push('Volume foods: soups, salads, veg-heavy meals');
  if (goal === 'gain') {
    const dense = [['nuts', 'nuts'], ['olive oil', ''], ['oats', 'oats'], ['whole-milk yogurt', 'yogurt']]
      .filter(([, k]) => !k || !(a.N8 ?? []).includes(k)).map(([n]) => n);
    more.push(`Energy-dense whole foods: ${dense.join(', ')}`);
  }
  if (more.length < 3) more.push('Water through the day, a glass with every meal');
  if (more.length < 3) more.push('Colourful vegetables at lunch and dinner');

  if (h.drinks === 'sugary') less.push('Sugary drinks; swap to water or sparkling water');
  if (h.drinks === 'caffeine') less.push('Energy drinks and late coffee');
  if (!veggie && diet !== 'pescatarian') less.push('Salami, ham and sausages');
  if (h.takeaway === '4+') less.push('Takeaway; cook 2 quick meals at home instead');
  const n5 = a.N5 ?? [];
  if (n5.includes('hungry') || n5.includes('cravings')) less.push('Long gaps between meals');
  if (goal === 'lose') less.push('Calories you drink: juice, alcohol, sweet coffees');
  if (goal === 'gain') less.push('Skipped meals; add a 4th meal or snack');
  if (less.length < 3) less.push('Sweets as a pick-me-up; have fruit and nuts instead');
  if (less.length < 3) less.push('Eating at the laptop; take 15 minutes away from the screen');

  // ---- swaps (max 2)
  const swaps: { title: string; text: string }[] = [];
  if (n5.includes('dip')) swaps.push({ title: 'For the afternoon dip', text: 'Have protein, vegetables and wholegrains at lunch, then walk for 10 minutes.' });
  if (n5.includes('tired_morning')) swaps.push({ title: 'For tired mornings', text: 'Start with a protein breakfast, and see your sleep window on this page.' });
  if (n5.includes('hungry') || n5.includes('cravings')) swaps.push({ title: 'For hunger and cravings', text: 'Plan a snack with protein and fibre for when you usually get hungry, like yogurt with fruit.' });
  if (n5.includes('focus')) swaps.push({ title: 'For focus', text: 'Eat regular meals, drink water through the day, and keep sweets for after work.' });
  if (n5.includes('bloated')) swaps.push({ title: 'For bloating', text: 'Eat slowly and note which meals it follows. If it happens most days, see a doctor.' });

  const goalText = goal === 'lose' ? 'want to lose some weight' : goal === 'gain' ? 'want to build muscle' : a.N1 === 'energy' ? 'want steadier energy' : 'want to eat healthier';
  // N5 feelings lead the food part (David, 11 Dec: the plan should focus on improving them)
  const FEEL: Record<string, string> = { dip: 'dip in the afternoon', tired_morning: 'feel tired in the morning', hungry: 'get hungry between meals', cravings: 'get sweet cravings', bloated: 'feel bloated after meals', focus: 'find it hard to focus' };
  const feel = n5.filter((x) => FEEL[x]).slice(0, 2).map((x) => FEEL[x]);
  const because = `You ${goalText}${feel.length ? `, ${feel.join(' and ')}` : ''}${h.grains === 'white' ? ', and mostly eat white bread and pasta' : ''}.`;

  return {
    because,
    targets: {
      fibreG: 30,
      fibreNow: fibreBand(a),
      fibreSwaps: fibreSwaps.slice(0, 3),
      protein: { g: proteinG, palms: proteinPalms },
      kcal,
    },
    plate,
    moreOf: more.slice(0, 3),
    lessOf: less.slice(0, 3),
    swaps: swaps.slice(0, 2),
  };
}
