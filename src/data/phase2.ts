import {
  FlashcardItem,
  GradeBand,
  HeatmapChapter,
  PodcastEpisode,
  PricingPlan,
} from '../types/study';

export const CHAPTER_HEATMAP_DATA: HeatmapChapter[] = [
  { id: 'hm-1', subject: 'Math', chapter: 'Compound Interest', status: 'mastered', score: 88 },
  { id: 'hm-2', subject: 'Math', chapter: 'Quadratic Factorization', status: 'review', score: 62 },
  { id: 'hm-3', subject: 'Science', chapter: 'Electricity & Ohm’s Law', status: 'mastered', score: 86 },
  { id: 'hm-4', subject: 'Science', chapter: 'Acid, Base & Salt', status: 'review', score: 68 },
  { id: 'hm-5', subject: 'English', chapter: 'Formal Letter & Essay', status: 'mastered', score: 84 },
  { id: 'hm-6', subject: 'Nepali', chapter: 'व्याकरण र सारांश लेखन', status: 'review', score: 70 },
  { id: 'hm-7', subject: 'Social', chapter: 'Federal Structure of Nepal', status: 'not-started' },
  { id: 'hm-8', subject: 'Math', chapter: 'Circle Theorems', status: 'not-started' },
];

export const PRICING_PLANS_PHASE2: PricingPlan[] = [
  {
    id: 'free',
    name: 'Free Forever',
    badge: 'Forever Free',
    priceMonthly: 0,
    tagline: 'Core study studio open to every student worldwide with no card and no expiry.',
    bestFor: 'Any student globally',
    features: [
      'Hint-first bilingual AI homework help',
      'Curated study packs & interactive explorers',
      'Flashcards, Mistake Vault & quiz tracker',
      'Focus sprint timer & JSON data export',
    ],
    isFree: true,
  },
  {
    id: 'sathi',
    name: 'Sathi Pass',
    priceMonthly: 299,
    tagline: 'Expanded daily practice and parent schedule tools for school learners.',
    bestFor: 'Primary & Middle School (Grades 1–8)',
    features: [
      'Everything in Free Forever',
      'Expanded hint-first doubts (EN + नेपाली)',
      'Structured BLE & school chapter drills',
      'Evening Focus Lock schedule with PIN',
    ],
  },
  {
    id: 'board-pro',
    name: 'Board Pro',
    badge: 'Most Popular',
    priceMonthly: 399,
    tagline: 'Built for high school exams with step-by-step rubric answer checking.',
    bestFor: 'High School & SEE (Grades 9–10)',
    features: [
      'Everything in Sathi Pass',
      'Handwritten answer rubric checker',
      'Sure-Shot exam vault & mock sprints',
      'Cloud sync across phone & laptop',
    ],
    highlight: true,
  },
  {
    id: 'topper-plus',
    name: 'Topper Plus',
    priceMonthly: 499,
    tagline: 'Designed for senior secondary, NEB, and pre-university exam mastery.',
    bestFor: 'Senior Secondary & NEB (Grades 11–12)',
    features: [
      'Everything in Board Pro',
      'Physics, Chemistry & Accounting numericals',
      '2-host audio revision podcast generator',
      '30-day structured exam crash planner',
    ],
  },
];

export const FLASHCARDS_BY_GRADE: Record<GradeBand, FlashcardItem[]> = {
  '1-5': [
    {
      id: 'fc-1-5-1',
      subject: 'Math',
      gradeBand: '1-5',
      frontTitle: 'Fraction Meaning',
      formulaOrTerm: '1/2 = One Half',
      backExplanation: 'When one whole roti or apple is cut into 2 equal pieces, each piece is 1/2.',
      nepaliTip: 'एउटै रोटीलाई बराबर २ भाग पार्दा १ भाग आधा (1/2) हुन्छ।',
      boardTrap: 'Pieces must be equal in size to be called a fraction.',
    },
    {
      id: 'fc-1-5-2',
      subject: 'Nepali',
      gradeBand: '1-5',
      frontTitle: 'National Symbols',
      formulaOrTerm: 'डाँफे & लालीगुराँस',
      backExplanation: 'Danphe (Himalayan Monal) is Nepal’s national bird and Laligurans is the national flower.',
      nepaliTip: 'राष्ट्रिय चरा डाँफे र राष्ट्रिय फूल लालीगुराँस हो।',
      boardTrap: 'Do not confuse national animal (cow / गाई) with national bird.',
    },
  ],
  '6-8': [
    {
      id: 'fc-6-8-1',
      subject: 'BLE Algebra',
      gradeBand: '6-8',
      frontTitle: 'Difference of Squares',
      formulaOrTerm: 'a² − b² = (a + b)(a − b)',
      backExplanation: 'A perfect square minus another perfect square always factors into a sum times a difference.',
      nepaliTip: 'दुईवटा वर्गको फरक हुँदा जोड र घटाउको गुणनफल लेख्ने।',
      boardTrap: 'Remember a² + b² does NOT factor the same way in real numbers.',
    },
    {
      id: 'fc-6-8-2',
      subject: 'BLE Science',
      gradeBand: '6-8',
      frontTitle: 'Liquid Pressure',
      formulaOrTerm: 'P = h · d · g',
      backExplanation: 'Pressure inside a liquid depends on depth (h), density (d), and gravity (g).',
      nepaliTip: 'गहिराइ (h) बढेपछि पानीको चाप पनि बढ्छ।',
      boardTrap: 'Pressure does not depend on the width or shape of the container.',
    },
  ],
  '9-10': [
    {
      id: 'fc-9-10-1',
      subject: 'SEE Comp. Math',
      gradeBand: '9-10',
      frontTitle: 'Compound Interest (Annual)',
      formulaOrTerm: 'CI = P[(1 + R/100)ᵀ − 1]',
      backExplanation: 'Computes interest earned on both principal and previous years’ accumulated interest.',
      nepaliTip: 'मिश्रधन (A) निकालेर मूलधन (P) घटाउँदा चक्रीय ब्याज (CI) आउँछ।',
      boardTrap: 'Always write the Rs. unit and final conclusion sentence for full 4 marks.',
    },
    {
      id: 'fc-9-10-2',
      subject: 'SEE Physics',
      gradeBand: '9-10',
      frontTitle: 'Ohm’s Law',
      formulaOrTerm: 'V = I × R',
      backExplanation: 'Current through a conductor is directly proportional to potential difference at constant temperature.',
      nepaliTip: 'तापक्रम स्थिर हुँदा भोल्टेज (V) र करेन्ट (I) समानुपातिक हुन्छन्।',
      boardTrap: 'Examiners cut 0.5 mark if you forget "at constant temperature".',
    },
    {
      id: 'fc-9-10-3',
      subject: 'SEE Trigonometry',
      gradeBand: '9-10',
      frontTitle: 'Pythagorean Identity',
      formulaOrTerm: 'sin²θ + cos²θ = 1',
      backExplanation: 'Core identity used to simplify trigonometric proofs and solve right-triangle problems.',
      nepaliTip: 'धेरैजसो प्रमाणित गर्ने (prove that) प्रश्नमा यही सूत्र काम लाग्छ।',
      boardTrap: 'Square the ratio values, never square the angle θ itself.',
    },
  ],
  '11-12': [
    {
      id: 'fc-11-12-1',
      subject: 'NEB Physics',
      gradeBand: '11-12',
      frontTitle: 'Projectile Horizontal Range',
      formulaOrTerm: 'R = (u² sin 2θ) / g',
      backExplanation: 'Total horizontal distance covered by a projectile launched at speed u and angle θ.',
      nepaliTip: 'θ = 45° राख्दा sin 90° = 1 हुन्छ र रेन्ज अधिकतम हुन्छ।',
      boardTrap: 'Check whether the angle is measured from horizontal or vertical.',
    },
    {
      id: 'fc-11-12-2',
      subject: 'NEB Accountancy',
      gradeBand: '11-12',
      frontTitle: 'Accounting Equation',
      formulaOrTerm: 'Assets = Liabilities + Capital',
      backExplanation: 'Every financial transaction affects at least two accounts so both sides always balance.',
      nepaliTip: 'सम्पत्ति जहिले पनि दायित्व र पुँजीको जोड बराबर हुनुपर्छ।',
      boardTrap: 'Remember drawings reduce Capital while revenues increase Capital.',
    },
  ],
};

export const OFFLINE_PODCASTS: PodcastEpisode[] = [
  {
    id: 'pod-ohms-law',
    title: 'Ohm’s Law Explained with Kulekhani Power',
    subject: 'SEE Science',
    durationLabel: '2 min',
    summary: 'Aarav Dai & Prakriti Didi break down Voltage, Current & Resistance in simple Nepanglish.',
    lines: [
      {
        speaker: 'Aarav Dai',
        text: 'Namaste sathi haru! Aaja hami Ohm’s Law lai ekdam sajilo tarika le bujhne chau.',
      },
      {
        speaker: 'Prakriti Didi',
        text: 'Hajur, simple bhasha ma V = I × R. Voltage bhanya push garne force ho, resistance bhanya rokne power.',
      },
      {
        speaker: 'Aarav Dai',
        text: 'Exactly! Pani ko pipe socha — pressure dherai bhaye flow badhcha, tar pipe saano bhaye flow ghatacha.',
      },
      {
        speaker: 'Prakriti Didi',
        text: 'Ani SEE exam tip: definition lekhda "at constant temperature" lekhna kahilai nabirsinu hai!',
      },
    ],
  },
  {
    id: 'pod-federal-nepal',
    title: 'Nepal’s 3-Tier Federal Structure',
    subject: 'Social Studies',
    durationLabel: '2 min',
    summary: 'Quick commute recap covering Federal, Provincial (7), and Local (753) levels.',
    lines: [
      {
        speaker: 'Prakriti Didi',
        text: 'Exam ma dherai sodhine question: Nepal ma kati ota pradesh ra sthaniya taha chan?',
      },
      {
        speaker: 'Aarav Dai',
        text: 'Easy trick yaad rakha: 1 Sanghiya (Federal), 7 Pradesh (Provinces), ra 753 Sthaniya Taha (Local levels).',
      },
      {
        speaker: 'Prakriti Didi',
        text: 'Ho, ani local level ma Gaupalika, Nagarpalika, Upa-Mahanagarpalika, ra Mahanagarpalika parchan.',
      },
    ],
  },
];

export const BS_EXAM_DATES: {
  id: string;
  label: string;
  bsDate: string;
  daysRemaining: number;
  dailyGoalMins: number;
}[] = [
  {
    id: 'ble',
    label: 'BLE Board (Class 8)',
    bsDate: 'Falgun 2083',
    daysRemaining: 68,
    dailyGoalMins: 60,
  },
  {
    id: 'neb',
    label: 'NEB Board (Class 12)',
    bsDate: 'Baisakh 2084',
    daysRemaining: 112,
    dailyGoalMins: 90,
  },
  {
    id: 'see',
    label: 'SEE Board (Class 10)',
    bsDate: 'Chaitra 2083',
    daysRemaining: 84,
    dailyGoalMins: 75,
  },
  {
    id: 'terminal',
    label: '3rd Terminal Mock',
    bsDate: 'Poush 2083',
    daysRemaining: 24,
    dailyGoalMins: 50,
  },
];

export const SUNDAY_LEAGUE_LEADERS: {
  rank: number;
  name: string;
  grade: string;
  district: string;
  score: number;
  xp: number;
}[] = [
  { rank: 1, name: 'Anisha Gurung', grade: 'Class 10', district: 'Pokhara', score: 98, xp: 4820 },
  { rank: 2, name: 'Roshan Adhikari', grade: 'Class 10', district: 'Kathmandu', score: 96, xp: 4590 },
  { rank: 3, name: 'Srijana Lama', grade: 'Class 8', district: 'Nuwakot', score: 95, xp: 4310 },
  { rank: 4, name: 'Bibek Shrestha', grade: 'Class 12', district: 'Lalitpur', score: 93, xp: 4120 },
  { rank: 5, name: 'Kriti Poudel', grade: 'Class 9', district: 'Chitwan', score: 92, xp: 3890 },
  { rank: 6, name: 'Nabin Tamang', grade: 'Class 10', district: 'Kathmandu', score: 90, xp: 3640 },
];

export const CHEMICAL_EQUATIONS: {
  id: string;
  label: string;
  tip: string;
  left: { formula: string; atoms: Record<string, number> }[];
  right: { formula: string; atoms: Record<string, number> }[];
}[] = [
  {
    id: 'water',
    label: 'Water Synthesis',
    tip: 'Count Oxygen atoms first: 2 O on the left means put 2 in front of H₂O, then balance H.',
    left: [
      { formula: 'H₂', atoms: { H: 2 } },
      { formula: 'O₂', atoms: { O: 2 } },
    ],
    right: [{ formula: 'H₂O', atoms: { H: 2, O: 1 } }],
  },
  {
    id: 'zinc-acid',
    label: 'Zinc + HCl',
    tip: 'Notice Cl has 2 atoms inside ZnCl₂ on the right, so adjust HCl on the left.',
    left: [
      { formula: 'Zn', atoms: { Zn: 1 } },
      { formula: 'HCl', atoms: { H: 1, Cl: 1 } },
    ],
    right: [
      { formula: 'ZnCl₂', atoms: { Zn: 1, Cl: 2 } },
      { formula: 'H₂', atoms: { H: 2 } },
    ],
  },
  {
    id: 'ammonia',
    label: 'Haber Ammonia',
    tip: 'Balance Nitrogen (2 N on left → 2 NH₃ on right), then match Hydrogen (6 H → 3 H₂).',
    left: [
      { formula: 'N₂', atoms: { N: 2 } },
      { formula: 'H₂', atoms: { H: 2 } },
    ],
    right: [{ formula: 'NH₃', atoms: { N: 1, H: 3 } }],
  },
];
