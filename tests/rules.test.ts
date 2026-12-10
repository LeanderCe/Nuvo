import { describe, it, expect } from 'vitest';
import { buildPlan } from '../src/rules/plan';
import { personas } from '../fixtures/personas';
import { isiScore, pss4Score, who5Score, scoffScore, computeFlags } from '../src/safety';
import { mifflin } from '../src/rules/nutrition';
import { cleanText, coachReply, MEDICATION_RE } from '../server/ai';
import type { Answers } from '../src/types';

describe('scales', () => {
  it('scores ISI, PSS-4 (reverse), WHO-5 and SCOFF', () => {
    expect(isiScore([4, 4, 4, 4, 4, 4, 4])).toBe(28);
    expect(pss4Score([4, 0, 0, 4])).toBe(16);
    expect(pss4Score([0, 4, 4, 0])).toBe(0);
    expect(who5Score([5, 5, 5, 5, 5])).toBe(100);
    expect(scoffScore([true, true, false, false, false])).toBe(2);
  });
});

describe('Mifflin–St Jeor', () => {
  it('matches hand-worked examples', () => {
    expect(mifflin({ N2: { heightCm: 180, weightKg: 80 }, C4: 30, C5: 'male' })).toBeCloseTo(10 * 80 + 6.25 * 180 - 150 + 5);
    expect(mifflin({ N2: { heightCm: 165, weightKg: 60 }, C4: 25, C5: 'female' })).toBeCloseTo(600 + 1031.25 - 125 - 161);
    expect(mifflin({ N2: { heightCm: 170, weightKg: 70 }, C4: 40, C5: 'na' })).toBeCloseTo(700 + 1062.5 - 200 - 78);
  });
});

describe('personas', () => {
  it('student: no flags, no calories, 3 sessions capped at 30 min with minimum version', () => {
    const p = buildPlan(personas.student);
    expect(p.safetyLines).toHaveLength(0);
    expect(p.nutrition.targets.kcal).toBeUndefined();
    expect(p.fitness.sessions.filter((s) => s.kind === 'strength').every((s) => s.minutes <= 30)).toBe(true);
    expect(p.fitness.minimumVersion).toBeTruthy();
    expect(p.wellbeing.sleepBar.find((x) => x.kind === 'lights_out')!.time).toBe('23:45');
  });

  it('gym-goer: surplus shown, knee exercises swapped', () => {
    const p = buildPlan(personas.gymgoer);
    expect(p.nutrition.targets.kcal?.change).toContain('+200');
    expect(p.safetyLines.some((l) => l.includes('knee'))).toBe(true);
    const names = p.fitness.sessions.flatMap((s) => s.exercises.map((e) => e.name));
    expect(names).not.toContain('Goblet squat');
    expect(names).not.toContain('Reverse lunge');
  });

  it('teen: no calories and no protein grams', () => {
    const p = buildPlan(personas.teen);
    expect(p.flags.u18).toBe(true);
    expect(p.nutrition.targets.kcal).toBeUndefined();
    expect(p.nutrition.targets.protein.g).toBeUndefined();
  });

  it('flagged: all referral lines, no calories', () => {
    const p = buildPlan(personas.flagged);
    expect(p.nutrition.targets.kcal).toBeUndefined();
    expect(p.flags.scoff && p.flags.isi15 && p.flags.who5low && p.flags.parq).toBe(true);
    expect(p.safetyLines.length).toBeGreaterThanOrEqual(5);
    expect(p.fitness.orderText).toContain('in order');
  });

  it('deficit never below 1,200 kcal or RMR', () => {
    const a: Answers = { ...personas.teen, C4: 30, C3: 'X', N2: { heightCm: 150, weightKg: 48 }, C5: 'female', F2: 0, F4: 1 };
    const p = buildPlan(a);
    const t = p.nutrition.targets.kcal ? Number(p.nutrition.targets.kcal.target.replace(/[^0-9]/g, '')) : 9999;
    expect(t).toBeGreaterThanOrEqual(1200);
  });

  it('calories only for lose or gain goals', () => {
    for (const goal of ['energy', 'healthier', 'focus', 'bloating']) {
      const p = buildPlan({ ...personas.gymgoer, N1: goal, C7: ['energy'] });
      expect(p.nutrition.targets.kcal).toBeUndefined();
    }
  });

  it('caffeine cut-off across midnight bedtimes', () => {
    const p = buildPlan({ ...personas.flagged, B2: { workBed: '01:00', workWake: '08:30', freeWake: '09:00' } });
    expect(p.wellbeing.sleepBar.find((x) => x.kind === 'caffeine')!.time).toBe('16:00');
  });

  it('every strength-day / level / barrier combination builds', () => {
    for (const F3 of ['never', 'lt6m', '6to24m', '2y'] as const)
      for (let F4 = 1; F4 <= 6; F4++)
        for (const F6 of ['gym', 'home_equipment', 'home_none', 'outdoors', 'classes'] as const)
          for (const b of [[], ['time'], ['irregular'], ['expensive'], ['bored', 'energy']])
            for (const pain of [['none'], ['knee', 'back'], ['shoulder', 'neck']]) {
              const p = buildPlan({ ...personas.student, F3, F4, F6, F8barriers: b, F8pain: pain });
              expect(p.fitness.sessions.length).toBeGreaterThan(0);
              for (const s of p.fitness.sessions.filter((x) => x.kind === 'strength')) expect(s.exercises.length).toBeGreaterThanOrEqual(3);
            }
  });

  it('flags', () => {
    expect(computeFlags({ C2: 'decline' }).noConsent).toBe(true);
    expect(computeFlags({ C6: 'na' }).pregnant).toBe(true);
  });
});

describe('no tracker and offline chat', () => {
  it('uses bed and wake times as a sleep baseline without a tracker', async () => {
    const { personas } = await import('../fixtures/personas');
    const { buildPlan } = await import('../src/rules/plan');
    const plan = buildPlan(personas.noWatch);
    expect(plan.watchLine).toBeUndefined();
    expect(plan.numbersToBeat.find((n) => n.label.startsWith('Time in bed'))?.now).toBe('7 h 15');
  });
  it('offline chat routes to the right coach and handles crisis and pain', async () => {
    const { personas } = await import('../fixtures/personas');
    const { buildPlan } = await import('../src/rules/plan');
    const { offlineReply, CRISIS_REPLY } = await import('../server/ai');
    const plan = buildPlan(personas.noWatch);
    expect(offlineReply(plan, 'is coffee at 6pm ok?').from).toBe('wellbeing');
    expect(offlineReply(plan, 'how much protein?').from).toBe('nutrition');
    expect(offlineReply(plan, 'I only have 15 minutes').text).toMatch(/^Do the 15-minute/);
    expect(offlineReply(plan, 'I want to kill myself')).toEqual(CRISIS_REPLY);
    expect(offlineReply(plan, 'I feel hopeless and want to give up on everything')).toEqual(CRISIS_REPLY);
    expect(offlineReply(plan, "I can't go on like this")).toEqual(CRISIS_REPLY);
    expect(offlineReply(plan, 'my knee hurts').text).toMatch(/physio/);
  });
});

describe('skipping questions', () => {
  it('builds a plan when any single question is skipped', async () => {
    const qs = (await import('../content/questions.json')).default as { questions: { id: string }[] };
    const { personas } = await import('../fixtures/personas');
    const { buildPlan } = await import('../src/rules/plan');
    for (const p of ['student', 'gymgoer', 'noWatch', 'flagged'] as const) {
      for (const q of qs.questions) {
        const a: Record<string, unknown> = { ...personas[p] };
        for (const k of Object.keys(a)) if (k === q.id || (k.startsWith(q.id) && /[a-z]/.test(k.charAt(q.id.length)))) delete a[k];
        expect(() => buildPlan(a as never)).not.toThrow();
      }
    }
  });
  it('shows no calorie numbers when the eating screen was skipped', async () => {
    const { personas } = await import('../fixtures/personas');
    const { buildPlan } = await import('../src/rules/plan');
    const withScreen = buildPlan(personas.student);
    const a = { ...personas.student, N9: undefined };
    expect(buildPlan(a).nutrition.targets.kcal).toBeUndefined();
    expect(withScreen).toBeTruthy();
  });
});

describe('chat routing', () => {
  it('sends each question to the right coach, in English and German', async () => {
    const { routeCoach } = await import('../server/ai');
    const cases: [string, string][] = [
      ['Welche vegetarischen Sachen sind in meinem Fall am besten?', 'nutrition'],
      ['which vegetarian things are best in my case?', 'nutrition'],
      ['Was soll ich essen, um abzunehmen?', 'nutrition'],
      ['Ich habe Muskelkater', 'fitness'],
      ['I only have 15 minutes today', 'fitness'],
      ['Ich bin morgens immer so müde', 'wellbeing'],
      ['Victoria, is coffee bad for me?', 'nutrition'],
      ['@Daniel what should I eat in the evening?', 'wellbeing'],
      ['Marcus what should I eat?', 'fitness'],
    ];
    for (const [q, want] of cases) expect(routeCoach(q)?.coach, q).toBe(want);
  });
  it('the offline answer never sends a food question to the fitness coach', async () => {
    const { personas } = await import('../fixtures/personas');
    const { buildPlan } = await import('../src/rules/plan');
    const { offlineReply } = await import('../server/ai');
    const plan = buildPlan(personas.student);
    expect(offlineReply(plan, 'Welche vegetarischen Sachen sind am besten?').from).toBe('nutrition');
    expect(offlineReply(plan, 'hello').from).not.toBe('fitness');
  });
});

describe('AI text check', () => {
  it('rejects stub replies', () => {
    expect(cleanText('placeholder', 300, '', 'chat')).toBeUndefined();
    expect(cleanText('ok', 300, '', 'chat')).toBeUndefined();
    expect(cleanText('Have a small snack before you train, like yoghurt with a banana.', 300, '', 'chat')).toBeTruthy();
  });
});

describe('medication questions', () => {
  it('get the fixed reply and never reach the AI', async () => {
    for (const m of ['Should I take melatonin to sleep?', 'Welche Nahrungsergänzungsmittel soll ich nehmen?', 'How much ibuprofen after training?', 'Should I take vitamin D?'])
      expect(MEDICATION_RE.test(m)).toBe(true);
    for (const m of ['What should I eat before training?', 'Gib mir ein Rezept mit Linsen', 'I feel tired in the morning'])
      expect(MEDICATION_RE.test(m)).toBe(false);
    const a = personas.student; const plan = buildPlan(a);
    const [r] = await coachReply(plan, a, [], 'Should I take melatonin?');
    expect(r.text).toMatch(/doctor or pharmacist/);
  });
  it('blocks medicine talk in AI replies', () => {
    expect(cleanText('Try 3 mg of melatonin before bed to fall asleep faster.', 300, '3', 'chat')).toBeUndefined();
    expect(cleanText('You should take creatine to get stronger in your sessions.', 300, '', 'chat')).toBeUndefined();
  });
});

describe('food dislike tiles (N8)', () => {
  it('foods tapped as disliked never show up on the plate', () => {
    const base = buildPlan(personas.student);
    const all = (p: ReturnType<typeof buildPlan>) => p.nutrition.plate.flatMap((x) => x.examples).join(' | ').toLowerCase();
    expect(all(base)).toContain('broccoli');
    const p = buildPlan({ ...personas.student, N4: 'everything', N8: ['broccoli', 'eggs', 'tuna', 'oats', 'wholegrain', 'nuts'] });
    const text = all(p);
    for (const f of ['broccoli', 'eggs', 'tuna', 'oats', 'wholegrain bread', 'nuts']) expect(text).not.toContain(f);
    expect(p.nutrition.plate.filter((x) => x.part !== 'Water to drink').every((x) => x.examples.length > 0)).toBe(true);
  });

  it('every tile value is a food-rule key, except oysters and liver (only passed to the coaches)', async () => {
    const qs = (await import('../content/questions.json')).default as any;
    const foods = (await import('../content/foods.json')).default as any;
    const keys = new Set<string>();
    for (const list of ['protein', 'grains', 'veg', 'fats']) for (const f of foods[list]) for (const k of [f.avoidKey ?? []].flat()) keys.add(k);
    const tiles = qs.questions.find((q: any) => q.id === 'N8').options;
    expect(tiles).toHaveLength(25);
    const unknown = tiles.map((t: any) => t.value).filter((v: string) => !keys.has(v));
    expect(unknown).toEqual(['oysters', 'liver']);
  });

  it('each diet greys out exactly the foods it never eats', async () => {
    const { ruledOutByDiet } = await import('../src/rules/nutrition');
    const qs = (await import('../content/questions.json')).default as any;
    const tiles = qs.questions.find((q: any) => q.id === 'N8').options as { value: string; tags?: string[] }[];
    const out = (diet: string) => tiles.filter((t) => ruledOutByDiet(t.tags, diet)).map((t) => t.value).sort();
    expect(out('everything')).toEqual([]);
    expect(out('vegetarian')).toEqual(['fish', 'lamb', 'liver', 'oysters', 'shellfish', 'tuna']);
    expect(out('vegan')).toEqual(['cottage_cheese', 'eggs', 'fish', 'lamb', 'liver', 'oysters', 'shellfish', 'tuna', 'yogurt']);
    expect(out('pescatarian')).toEqual(['lamb', 'liver']);
    expect(out('halal')).toEqual([]);
    expect(out('kosher')).toEqual(['oysters', 'shellfish']);
  });
});
