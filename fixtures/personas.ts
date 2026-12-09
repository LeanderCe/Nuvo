import type { Answers } from '../src/types';

const PARQ_NO = [false, false, false, false, false, false, false];
const SCOFF_NO = [false, false, false, false, false];

/** Persona 1: CODE student, 3 days × 30 min, "no time", wants energy, no flags, no calories. */
export const student: Answers = {
  C2: 'agree', C3: 'Mia', C4: 22, C5: 'female', C6: 'no', C7: ['energy', 'sleep', 'stronger'], C8: PARQ_NO,
  C9: 'apple', C10: { sleepMin: 380, steps: 5400, rhr: 64, source: 'manual', provider: 'Apple Watch' },
  F1: 'healthy', F2: 1, F3: 'never', F4: 3, F5: 30, F6: 'gym', F7: ['walking', 'yoga'], F8barriers: ['time'], F8pain: ['none'],
  B1: ['wake_rested', 'focus'], B1text: 'I want to wake up rested, not like a zombie in 9 am lectures.',
  B2: { workBed: '00:30', workWake: '07:15', freeWake: '10:00' }, B3: [2, 1, 0, 2, 1, 1, 2], B4: 'after16', B5: 'screen',
  B6: [2, 2, 2, 1], B7: ['walk', 'music'], B8: 'lt1', B9: [3, 3, 2, 2, 3],
  N1: 'energy', N2: { heightCm: 168, weightKg: 60 }, N3: '3', N4: 'vegetarian', N5: ['dip', 'tired_morning'],
  N6: { fv: '2-3', grains: 'white', pulses: '0', drinks: 'caffeine', protein: 'sometimes', takeaway: '2-3' }, N7: '15', N8: ['mushrooms'], N9: SCOFF_NO,
};

/** Persona 2: gym-goer, 5 days, wants to gain muscle, knee pain → surplus shown. */
export const gymgoer: Answers = {
  C2: 'agree', C3: 'Jonas', C4: 26, C5: 'male', C6: 'no', C7: ['stronger', 'energy'], C8: PARQ_NO,
  C9: 'whoop', C10: { sleepMin: 410, steps: 8200, rhr: 55, source: 'junction', provider: 'WHOOP' },
  F1: 'strength', F2: 4, F3: '2y', F4: 5, F5: 60, F6: 'gym', F7: ['lifting', 'climbing'], F8barriers: ['bored'], F8pain: ['knee'],
  B1: ['calmer'], B2: { workBed: '23:30', workWake: '07:00', freeWake: '08:00' }, B3: [1, 1, 1, 1, 0, 0, 1], B4: '12to14', B5: 'read',
  B6: [1, 3, 3, 1], B7: ['exercise'], B8: '2plus', B9: [4, 3, 4, 3, 4],
  N1: 'gain', N2: { heightCm: 182, weightKg: 78 }, N3: '4', N4: 'everything', N5: ['hungry'],
  N6: { fv: '4-5', grains: 'mixed', pulses: '1-2', drinks: 'water', protein: 'yes', takeaway: '0-1' }, N7: '30', N8: [], N9: SCOFF_NO,
};

/** Persona 3: 17-year-old who wants to lose weight → no calories anywhere. */
export const teen: Answers = {
  C2: 'agree', C3: 'Lea', C4: 17, C5: 'female', C6: 'no', C7: ['lose', 'fitter'], C8: PARQ_NO, C9: 'none',
  F1: 'lean', F2: 2, F3: 'lt6m', F4: 3, F5: 45, F6: 'home_none', F7: ['running', 'team'], F8barriers: ['dontknow'], F8pain: ['none'],
  B1: ['fall_asleep'], B2: { workBed: '23:00', workWake: '06:45', freeWake: '09:30' }, B3: [2, 1, 1, 2, 0, 1, 1], B4: '14to16', B5: 'screen',
  B6: [2, 2, 2, 2], B7: ['friends'], B8: '1to2', B9: [3, 3, 3, 2, 3],
  N1: 'lose', N2: { heightCm: 165, weightKg: 62 }, N3: '3', N4: 'everything', N5: ['cravings'],
  N6: { fv: '0-1', grains: 'white', pulses: '0', drinks: 'sugary', protein: 'rarely', takeaway: '2-3' }, N7: 'none', N8: ['fish'], N9: SCOFF_NO,
};

/** Persona 4: wants to lose weight but SCOFF 2, ISI 18 and WHO-5 40 → all referral lines, no calories. */
export const flagged: Answers = {
  C2: 'agree', C3: 'Tom', C4: 31, C5: 'male', C6: 'no', C7: ['lose', 'sleep', 'stress'], C8: [true, false, false, false, false, false, false],
  C9: 'garmin', C10: { sleepMin: 330, steps: 4100, source: 'manual', provider: 'Garmin' },
  F1: 'lean', F2: 0, F3: 'never', F4: 2, F5: 30, F6: 'home_equipment', F7: ['cycling'], F8barriers: ['energy', 'irregular'], F8pain: ['back'],
  B1: ['fall_asleep', 'calmer'], B2: { workBed: '01:00', workWake: '07:30', freeWake: '11:00' }, B3: [3, 3, 2, 3, 2, 3, 2], B4: 'after16', B5: 'tv',
  B6: [3, 1, 1, 3], B7: ['walk', 'writing'], B8: 'none', B9: [2, 2, 1, 1, 2],
  N1: 'lose', N2: { heightCm: 180, weightKg: 98 }, N3: '1-2', N4: 'everything', N5: ['dip', 'bloated'],
  N6: { fv: '0-1', grains: 'white', pulses: '0', drinks: 'sugary', protein: 'sometimes', takeaway: '4+' }, N7: '15', N8: [], N9: [true, true, false, false, false],
};

/** Sample plan for no-consent / under-16 / fallback. A made-up person. */
export const sampleAlex: Answers = {
  C2: 'agree', C3: 'Alex', C4: 22, C5: 'na', C6: 'no', C7: ['energy', 'stronger', 'sleep'], C8: PARQ_NO,
  C9: 'apple', C10: { sleepMin: 385, steps: 5400, source: 'manual', provider: 'watch' },
  F1: 'strength', F2: 1, F3: 'never', F4: 4, F5: 45, F6: 'gym', F7: ['climbing', 'walking'], F8barriers: ['irregular'], F8pain: ['none'],
  B1: ['wake_rested'], B1text: 'I want to wake up rested, not like a zombie in 9 am lectures.',
  B2: { workBed: '00:30', workWake: '07:15', freeWake: '09:30' }, B3: [1, 1, 0, 2, 1, 1, 1], B4: 'after16', B5: 'screen',
  B6: [2, 2, 2, 2], B7: ['breathing', 'walk'], B8: 'lt1', B9: [3, 3, 3, 2, 3],
  N1: 'gain', N2: { heightCm: 178, weightKg: 70 }, N3: '3', N4: 'everything', N5: ['dip', 'hungry'],
  N6: { fv: '2-3', grains: 'white', pulses: '0', drinks: 'caffeine', protein: 'sometimes', takeaway: '2-3' }, N7: '15', N8: [], N9: SCOFF_NO,
};

/** Persona 5: the most common expo visitor. No tracker, onboarding only. */
export const noWatch: Answers = {
  C2: 'agree', C3: 'Marcus', C4: 24, C5: 'male', C6: 'no', C7: ['fitter', 'stress'], C8: PARQ_NO, C9: 'none',
  F1: 'stamina', F2: 1, F3: 'lt6m', F4: 4, F5: 20, F6: 'home_none', F7: ['running', 'team'], F8barriers: ['time', 'irregular'], F8pain: ['none'],
  B1: ['calmer', 'focus'], B2: { workBed: '00:15', workWake: '07:30', freeWake: '10:00' }, B3: [1, 2, 1, 2, 1, 2, 1], B4: 'after16', B5: 'screen',
  B6: [3, 2, 2, 2], B7: ['music', 'friends'], B8: 'lt1', B9: [3, 3, 3, 3, 3],
  N1: 'energy', N2: { heightCm: 181, weightKg: 75 }, N3: '1-2', N4: 'everything', N5: ['dip'],
  N6: { fv: '0-1', grains: 'white', pulses: '0', drinks: 'caffeine', protein: 'sometimes', takeaway: '4+' }, N7: 'none', N8: [], N9: SCOFF_NO,
};

export const personas = { student, gymgoer, teen, flagged, noWatch, sampleAlex };
