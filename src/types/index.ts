// Shared data contract: Answers (one field per question ID in the spec) and PlanData (everything the sheet shows).

export type Sex = 'female' | 'male' | 'na';
export type YesNoNa = 'yes' | 'no' | 'na';

export interface WearableNumbers {
  sleepMin?: number; // average sleep per night, minutes
  steps?: number; // average daily steps
  rhr?: number; // resting heart rate, bpm
  hrv?: number; // optional, from Junction
  source?: 'manual' | 'junction' | 'demo';
  provider?: string;
}

export interface Answers {
  // Check-in
  C2?: 'agree' | 'decline';
  C3?: string; // first name
  C4?: number | 'under16'; // age
  C5?: Sex;
  C6?: YesNoNa; // pregnant or baby in last 6 months
  C7?: string[]; // goals, first = main
  C8?: boolean[]; // PAR-Q+ 7 answers, true = yes
  C9?: string; // tracker
  C10?: WearableNumbers;
  // Fitness
  F1?: string;
  F2?: number; // active days 0-7
  F3?: 'never' | 'lt6m' | '6to24m' | '2y';
  F4?: number; // days available 1-6
  F5?: 20 | 30 | 45 | 60 | 75;
  F6?: 'gym' | 'home_equipment' | 'home_none' | 'outdoors' | 'classes';
  F7?: string[];
  F7text?: string; // "Other" sport in the visitor's own words
  F8barriers?: string[];
  F8pain?: string[];
  /** Free text when the visitor picks pain area "Other" (David, 10 Dec). Only goes to the coaches, never into a rule. */
  F8paintext?: string;
  // Well-being
  B1?: string[];
  B1text?: string;
  B2?: { workBed?: string; workWake?: string; freeWake?: string };
  /** Night timeline (extra, not scored): minutes to fall asleep, wake-ups (minutes after lights out), minutes woken too early */
  B10?: { fallAsleepMin?: number; wakeUps?: number[]; earlyMin?: number };
  B3?: number[]; // ISI 7 items 0-4
  B4?: 'before10' | '10to12' | '12to14' | '14to16' | 'after16' | 'none';
  B5?: 'screen' | 'social' | 'work' | 'gaming' | 'tv' | 'read' | 'music' | 'stretch' | 'noscreen';
  /** stations finished on separate iPads, e.g. ['checkin','fitness'] */
  _done?: string[];
  B6?: number[]; // stress check: 4 items, roller 1-10 (not used in the plan)
  B7?: string[];
  B8?: 'none' | 'lt1' | '1to2' | '2plus';
  B9?: number[]; // WHO-5 5 items 0-5
  // Nutrition
  N1?: string;
  N2?: { heightCm?: number; weightKg?: number; skipped?: boolean };
  N3?: '1-2' | '3' | '4' | '5+';
  N4?: string;
  N4text?: string;
  N5?: string[];
  N6?: {
    fv?: '0-1' | '2-3' | '4-5' | '5+';
    grains?: 'white' | 'mixed' | 'wholegrain';
    pulses?: '0' | '1-2' | '3+';
    drinks?: 'water' | 'sugary' | 'caffeine';
    protein?: 'yes' | 'sometimes' | 'rarely';
    takeaway?: '0-1' | '2-3' | '4+';
  };
  N7?: 'none' | '15' | '30' | '45';
  N8?: string[];
  N9?: boolean[]; // SCOFF 5, true = yes
  // Sign-ups
  S1?: string;
  S2?: boolean;
  S3?: boolean;
  S4?: boolean;
  S4phone?: 'iphone' | 'android';
  S5?: boolean;
  S6?: string;
  /** 0 to 10: how likely to recommend Nuvo (asked after the plan) */
  S7?: number;
}

export type FlagId = 'parq' | 'pain' | 'pregnant' | 'u18' | 'lowBMI' | 'scoff' | 'isi15' | 'who5low' | 'noConsent';

export interface Flags {
  parq: boolean;
  pain: string[];
  pregnant: boolean;
  u18: boolean;
  lowBMI: boolean;
  scoff: boolean;
  isi15: boolean;
  who5low: boolean;
  noConsent: boolean;
  under16: boolean;
}

export interface ExerciseLine {
  name: string;
  dose: string; // e.g. "3 × 8–12"
  cue?: string;
  swappedFor?: string; // body area if swapped
}

export interface Session {
  id: string; // A, B, U1 ...
  title: string; // "Session A"
  kind: 'strength' | 'cardio' | 'mobility';
  minutes: number;
  format?: string; // e.g. "Circuit, 2–3 rounds"
  exercises: ExerciseLine[];
  note?: string;
}

export interface NumberToBeat {
  label: string;
  now?: string;
  goal?: string;
  how: string;
}

export interface SleepBarPoint {
  time: string; // HH:MM
  label: string;
  kind: 'wake' | 'light' | 'caffeine' | 'screens' | 'lights_out';
}

export interface PlanData {
  generatedAt: string;
  person: { name?: string; age?: number; sample?: boolean };
  title: string;
  intro: string; // one sentence under the title
  goals: string[];
  vision?: string; // B1 free text or chips joined
  numbersToBeat: NumberToBeat[];
  watchLine?: string;
  fitness: {
    level: 'new' | 'some' | 'experienced';
    split: string;
    because: string;
    week: { day: string; session?: string }[];
    orderText?: string; // for irregular schedules
    sessions: Session[];
    minimumVersion?: string;
    cardio: string;
    steps: string;
    deskHabit: string;
    progression: string[];
    retest: string;
    showCues: boolean;
  };
  wellbeing: {
    because: string;
    sleepBar: SleepBarPoint[];
    sleepWindowText: string;
    habits: string[];
    stressTool: { name: string; how: string };
    /** "Try one of these" ideas for stress, picked by rule (David, 11 Dec) */
    tryThese: { name: string; how: string }[];
    nature?: { text: string; places: string[] };
  };
  nutrition: {
    because: string;
    targets: {
      fibreG: number;
      fibreNow?: string;
      fibreSwaps: string[];
      protein: { g?: string; palms: string };
      kcal?: { maintenance: string; target: string; change: string; foodTranslation: string; paceLine?: string };
    };
    plate: { part: string; portion: string; examples: string[]; color: string }[];
    moreOf: string[];
    lessOf: string[];
    swaps: { title: string; text: string }[];
  };
  safetyLines: string[];
  footer: string;
  ai?: { used: boolean; model?: string; fields: string[] };
  flags: Flags;
}
