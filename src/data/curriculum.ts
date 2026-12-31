import mascotMathImg from '../assets/images/mascot_math_brain_1798638658048.jpg';
import mascotScienceImg from '../assets/images/mascot_science_atom_1798638657569.jpg';
import mascotNepaliImg from '../assets/images/mascot_nepali_quill_1798638658420.jpg';
import mascotEnglishImg from '../assets/images/mascot_english_globe_1798638658774.jpg';
import mascotCoachImg from '../assets/images/mascot_exam_coach_1798638658614.jpg';
import nightHorizonImg from '../assets/images/night_study_horizon_1798638658978.jpg';

import {
  BentoSkillCard,
  ChildReportProfile,
  GradeBand,
  MascotId,
  MascotInfo,
  QuizQuestion,
} from '../types/study';

export const NIGHT_HORIZON_IMAGE = nightHorizonImg;

export const MASCOTS: Record<MascotId, MascotInfo> = {
  math: {
    id: 'math',
    name: 'Ganit Guru',
    subject: 'Mathematics',
    tagline: 'Step-by-step algebra, geometry & trigonometry hints.',
    image: mascotMathImg,
    accentDay: '#2563EB',
    accentNight: '#60A5FA',
    samplePrompt: 'Give me hints to solve x² − 7x + 12 = 0 step by step.',
  },
  science: {
    id: 'science',
    name: 'Vigyan Buddy',
    subject: 'Science & Physics',
    tagline: 'Clear formulas, units, and real-life Nepali examples.',
    image: mascotScienceImg,
    accentDay: '#059669',
    accentNight: '#10B981',
    samplePrompt: 'Explain Ohm’s Law (V = I × R) with a simple household example.',
  },
  nepali: {
    id: 'nepali',
    name: 'Bhasha Sathi',
    subject: 'Nepali & Social',
    tagline: 'Friendly Nepanglish recaps, grammar & essay outlines.',
    image: mascotNepaliImg,
    accentDay: '#D97706',
    accentNight: '#FBBF24',
    samplePrompt: 'नेपालको संघीय संरचना सरल नेपालीमा बुझाइदिनुहोस्।',
  },
  english: {
    id: 'english',
    name: 'Globe Guide',
    subject: 'English & Reading',
    tagline: 'Grammar, comprehension, and confident writing structure.',
    image: mascotEnglishImg,
    accentDay: '#7C3AED',
    accentNight: '#A78BFA',
    samplePrompt: 'Help me improve my SEE formal letter format with quick hints.',
  },
  coach: {
    id: 'coach',
    name: 'Board Coach',
    subject: 'BLE / SEE / NEB Prep',
    tagline: 'Board marking rubrics, time sprints & calm revision.',
    image: mascotCoachImg,
    accentDay: '#DC2626',
    accentNight: '#F87171',
    samplePrompt: 'How do I score full 4 marks on SEE Compound Interest questions?',
  },
};

export const MASCOT_LIST: MascotInfo[] = [
  MASCOTS.math,
  MASCOTS.science,
  MASCOTS.nepali,
  MASCOTS.english,
  MASCOTS.coach,
];

export interface GradeBandMeta {
  id: GradeBand;
  label: string;
  fullLabel: string;
  examTag: string;
  studentHook: string;
  parentValue: string;
  subjects: string[];
  samplePrompts: string[];
  quizTopicDefault: string;
}

export const GRADE_BANDS: Record<GradeBand, GradeBandMeta> = {
  '1-5': {
    id: '1-5',
    label: 'Classes 1–5',
    fullLabel: 'Primary (Classes 1–5)',
    examTag: 'CDC Primary',
    studentHook:
      'Playful voice words, momo-story math puzzles, and ad-free reading buddies that make evening study feel fun.',
    parentValue:
      'Safe, zero-ad reading and arithmetic habits designed for young Nepali learners with simple weekly progress proof.',
    subjects: ['Math', 'English', 'Nepali', 'Science', 'Serofero'],
    samplePrompts: [
      'Make a momo story to explain 1/2 and 1/4 for Class 3.',
      'Teach me 5 Nepali words for animals with English meanings.',
    ],
    quizTopicDefault: 'Fractions & Daily Math',
  },
  '6-8': {
    id: '6-8',
    label: 'Classes 6–8',
    fullLabel: 'Basic Level (Classes 6–8 BLE)',
    examTag: 'BLE Class 8',
    studentHook:
      'Hint-first algebra, science diagrams, and timed BLE sprints that build strong foundations before Class 9.',
    parentValue:
      'Tracks weak chapters early with automated Friday WhatsApp updates and Evening Focus Lock protection.',
    subjects: ['Comp. Math', 'Science', 'English', 'Nepali', 'Social Studies'],
    samplePrompts: [
      'Give me hints to factorize x² − 7x + 12 step by step.',
      'Explain atmospheric pressure for Class 8 BLE Science.',
    ],
    quizTopicDefault: 'Algebraic Factorization',
  },
  '9-10': {
    id: '9-10',
    label: 'Classes 9–10',
    fullLabel: 'Secondary (Classes 9–10 SEE)',
    examTag: 'SEE Class 10',
    studentHook:
      'SEE board-rubric answer checking, Sure-Shot question drills, and calm Nepanglish explanations without copying.',
    parentValue:
      'Replaces costly home tuition with verified focus minutes, step-marked SEE practice, and Friday parent proof.',
    subjects: ['Comp. Math', 'Opt. Math', 'Science', 'English', 'Nepali', 'Social Studies'],
    samplePrompts: [
      'Explain Class 10 Trigonometry ratios in simple Nepanglish.',
      'Guide me through a SEE 4-mark compound interest problem.',
    ],
    quizTopicDefault: 'Trigonometry & Compound Interest',
  },
  '11-12': {
    id: '11-12',
    label: 'Classes 11–12',
    fullLabel: 'Higher Secondary (Classes 11–12 NEB)',
    examTag: 'NEB Class 11–12',
    studentHook:
      'Step-by-step Physics numericals, Chemistry equations, Accountancy checks, and NEB rubric grading.',
    parentValue:
      'Clear accountability and nightly revision tracking through the most important NEB board exam years.',
    subjects: ['Physics', 'Chemistry', 'Mathematics', 'Biology', 'Accountancy', 'Economics', 'English'],
    samplePrompts: [
      'Walk me through a Class 12 Physics projectile motion numerical.',
      'Give hints for balancing a Class 11 Trial Balance.',
    ],
    quizTopicDefault: 'Projectile Motion & Calculus',
  },
};

export const BENTO_SKILLS: BentoSkillCard[] = [
  {
    id: 'hint-tutor',
    title: 'Hint-First AI Tutor',
    subtitle: 'Teaches the formula and steps in EN + नेपाली before revealing the final answer.',
    kicker: 'No copying',
    targetSection: 'tutor',
    mascot: 'math',
    previewType: 'hint',
    surfaceTone: 'dark',
  },
  {
    id: 'sheet-checker',
    title: 'Answer Sheet Checker',
    subtitle: 'Snap handwritten answers for BLE, SEE & NEB partial step marking.',
    kicker: 'Board rubric',
    targetSection: 'checker',
    mascot: 'coach',
    previewType: 'rubric',
    surfaceTone: 'blue',
  },
  {
    id: 'mock-sprints',
    title: 'Timed Mock Sprints',
    subtitle: 'Chapter-wise quizzes and Sure-Shot questions with instant error review.',
    kicker: 'Exam ready',
    targetSection: 'mocks',
    mascot: 'science',
    previewType: 'mock',
    surfaceTone: 'warm',
  },
  {
    id: 'parent-proof',
    title: 'Verified Parent Portal',
    subtitle: 'Approval-linked view of real mock exam scores, study logs & weak chapters.',
    kicker: 'Private & real',
    targetSection: 'parent',
    mascot: 'nepali',
    previewType: 'whatsapp',
    surfaceTone: 'emerald',
  },
];

export const SAMPLE_HOMEWORK_PRESETS: Record<
  GradeBand,
  { label: string; subject: string; question: string }[]
> = {
  '1-5': [
    {
      label: 'Momo Fractions',
      subject: 'Math',
      question: 'If there are 12 momos and Sita eats 1/4 of them, how many momos are left?',
    },
    {
      label: 'Nepali Opposite Words',
      subject: 'Nepali',
      question: 'Explain the opposite words (विपरीतार्थक शब्द) for उज्यालो, ठूलो, and नजिक with examples.',
    },
  ],
  '6-8': [
    {
      label: 'Factorize Quadratic',
      subject: 'Comp. Math',
      question: 'Factorize completely: x² − 7x + 12 (show how to split the middle term).',
    },
    {
      label: 'Liquid Pressure',
      subject: 'Science',
      question: 'Why are the walls of a hydroelectric dam built thicker at the bottom than at the top?',
    },
  ],
  '9-10': [
    {
      label: 'SEE Compound Interest',
      subject: 'Comp. Math',
      question: 'Find the compound interest on Rs. 10,000 for 2 years at 10% p.a. compounded annually.',
    },
    {
      label: 'Ohm’s Law State',
      subject: 'Science',
      question: 'State Ohm’s Law and calculate current when 12V battery connects to a 4Ω resistor.',
    },
  ],
  '11-12': [
    {
      label: 'Projectile Range',
      subject: 'Physics',
      question: 'A ball is thrown at 20 m/s at 30° above the horizontal. Find its maximum height (g = 10 m/s²).',
    },
    {
      label: 'Trial Balance',
      subject: 'Accountancy',
      question: 'Why should debit and credit columns match in a Trial Balance, and what error hides it?',
    },
  ],
};

export const SAMPLE_HANDWRITTEN_PRESET = {
  subject: 'Comp. Math',
  questionPrompt:
    'Find the compound interest on Rs. 10,000 for 2 years at 10% per annum compounded annually. (4 Marks)',
  studentAnswer: `Given:
P = Rs. 10,000
T = 2 years
R = 10%

Formula:
CI = P [ (1 + R/100)^T - 1 ]
CI = 10000 [ (1 + 10/100)^2 - 1 ]
CI = 10000 [ (1.1)^2 - 1 ]
CI = 10000 [ 1.21 - 1 ]
CI = 10000 * 0.21
CI = 2100`,
  maxMarks: 4,
};

export const INITIAL_CHILDREN: ChildReportProfile[] = [
  {
    id: 'child-aarav',
    name: 'Aarav Sharma',
    gradeLabel: 'Class 10 SEE',
    gradeBand: '9-10',
    school: 'Budhanilkantha Secondary',
    parentName: 'Ramesh ji',
    activeSubject: 'SEE Comp. Math',
    activeMinutes: 38,
    weeklyHours: 8.5,
    goalHours: 10,
    monthlyHours: 34,
    doubtsSolvedMonth: 62,
    chaptersCompleted: 11,
    totalChapters: 18,
    avgScore: 78,
    scoreDelta: 9,
    weakSubject: 'Algebra',
    weakChapter: 'Quadratic Factorization',
    weakScore: 62,
    strongestSubject: 'SEE Science (86%)',
    streakDays: 6,
    xp: 1240,
    dailyMinutes: [
      { day: 'Sun', mins: 70 },
      { day: 'Mon', mins: 65 },
      { day: 'Tue', mins: 85 },
      { day: 'Wed', mins: 55 },
      { day: 'Thu', mins: 90 },
      { day: 'Fri', mins: 80 },
      { day: 'Sat', mins: 65 },
    ],
    recentChapters: [
      { title: 'Compound Interest', subject: 'Comp. Math', status: 'Done', score: 88 },
      { title: 'Electricity & Magnetism', subject: 'Science', status: 'Done', score: 86 },
      { title: 'Quadratic Factorization', subject: 'Algebra', status: 'In Progress', score: 62 },
    ],
  },
  {
    id: 'child-prakriti',
    name: 'Prakriti Thapa',
    gradeLabel: 'Class 8 BLE',
    gradeBand: '6-8',
    school: 'St. Mary’s High School',
    parentName: 'Sunita ji',
    activeSubject: 'BLE Science',
    activeMinutes: 25,
    weeklyHours: 6.5,
    goalHours: 7,
    monthlyHours: 24,
    doubtsSolvedMonth: 41,
    chaptersCompleted: 9,
    totalChapters: 14,
    avgScore: 84,
    scoreDelta: 6,
    weakSubject: 'Geometry',
    weakChapter: 'Parallel Lines & Angles',
    weakScore: 71,
    strongestSubject: 'English (91%)',
    streakDays: 9,
    xp: 1580,
    dailyMinutes: [
      { day: 'Sun', mins: 45 },
      { day: 'Mon', mins: 60 },
      { day: 'Tue', mins: 55 },
      { day: 'Wed', mins: 65 },
      { day: 'Thu', mins: 50 },
      { day: 'Fri', mins: 70 },
      { day: 'Sat', mins: 45 },
    ],
    recentChapters: [
      { title: 'Pressure & Density', subject: 'Science', status: 'Done', score: 89 },
      { title: 'Essay Writing', subject: 'English', status: 'Done', score: 91 },
      { title: 'Parallel Lines', subject: 'Geometry', status: 'In Progress', score: 71 },
    ],
  },
];

export const CURATED_QUIZZES: Record<GradeBand, { title: string; questions: QuizQuestion[] }> = {
  '1-5': {
    title: 'Primary Daily Math & Reading Sprint',
    questions: [
      {
        question: 'If you share 8 momos equally between 2 friends, how many momos does each friend get?',
        options: ['2', '3', '4', '6'],
        correctIndex: 2,
        explanation: '8 ÷ 2 = 4 momos each.',
        sureShotTag: 'Class 1–5 Division',
      },
      {
        question: 'What is the opposite of the Nepali word "ठूलो" (big)?',
        options: ['लामो', 'सानो', 'मीठो', 'अग्लो'],
        correctIndex: 1,
        explanation: '"सानो" means small, the opposite of "ठूलो".',
        sureShotTag: 'Nepali Vocabulary',
      },
      {
        question: 'Which fraction is the same as half?',
        options: ['1/4', '1/3', '1/2', '3/4'],
        correctIndex: 2,
        explanation: 'Half means 1 equal part out of 2, written as 1/2.',
        sureShotTag: 'Basic Fractions',
      },
    ],
  },
  '6-8': {
    title: 'BLE Class 8 Core Revision Sprint',
    questions: [
      {
        question: 'Factorize completely: x² − 7x + 12',
        options: ['(x − 3)(x − 4)', '(x + 3)(x + 4)', '(x − 2)(x − 6)', '(x − 1)(x − 12)'],
        correctIndex: 0,
        explanation: '−3 and −4 multiply to +12 and add up to −7.',
        sureShotTag: 'BLE Algebra',
      },
      {
        question: 'What is the SI unit of pressure?',
        options: ['Newton (N)', 'Joule (J)', 'Pascal (Pa)', 'Watt (W)'],
        correctIndex: 2,
        explanation: 'Pressure = Force / Area, measured in N/m² or Pascal (Pa).',
        sureShotTag: 'BLE Science',
      },
      {
        question: 'If two angles of a triangle are 50° and 60°, what is the third angle?',
        options: ['60°', '70°', '80°', '90°'],
        correctIndex: 1,
        explanation: 'Sum of angles in a triangle is 180°. 180° − (50° + 60°) = 70°.',
        sureShotTag: 'BLE Geometry',
      },
    ],
  },
  '9-10': {
    title: 'SEE Board Sure-Shot Sprint',
    questions: [
      {
        question: 'If sin θ = 1/2 for an acute angle θ, what is the value of θ?',
        options: ['30°', '45°', '60°', '90°'],
        correctIndex: 0,
        explanation: 'From standard SEE trigonometric ratios, sin 30° = 1/2.',
        sureShotTag: 'SEE Trigonometry',
      },
      {
        question: 'According to Ohm’s Law, V = I × R holds true only at constant _______.',
        options: ['Voltage', 'Current', 'Temperature', 'Resistance'],
        correctIndex: 2,
        explanation: 'Board examiners deduct 0.5 mark if "constant temperature" is omitted.',
        sureShotTag: 'SEE Physics',
      },
      {
        question: 'What is the compound interest on Rs. 1,000 for 2 years at 10% p.a.?',
        options: ['Rs. 200', 'Rs. 210', 'Rs. 220', 'Rs. 1,210'],
        correctIndex: 1,
        explanation: 'A = 1000 × (1.1)² = 1210, so CI = 1210 − 1000 = Rs. 210.',
        sureShotTag: 'SEE Comp. Math',
      },
      {
        question: 'Which gas is produced when zinc reacts with dilute hydrochloric acid?',
        options: ['Oxygen', 'Nitrogen', 'Hydrogen', 'Carbon dioxide'],
        correctIndex: 2,
        explanation: 'Zn + 2HCl → ZnCl₂ + H₂↑ releases hydrogen gas.',
        sureShotTag: 'SEE Chemistry',
      },
    ],
  },
  '11-12': {
    title: 'NEB Class 11–12 Rapid Check',
    questions: [
      {
        question: 'At which launch angle does a projectile achieve maximum horizontal range (neglecting air drag)?',
        options: ['30°', '45°', '60°', '90°'],
        correctIndex: 1,
        explanation: 'Range R = u² sin(2θ)/g is maximum when sin(2θ) = 1, so θ = 45°.',
        sureShotTag: 'NEB Physics',
      },
      {
        question: 'What is the derivative of sin(x) with respect to x?',
        options: ['−cos(x)', 'cos(x)', 'tan(x)', '−sin(x)'],
        correctIndex: 1,
        explanation: 'By standard differentiation rules, d/dx [sin(x)] = cos(x).',
        sureShotTag: 'NEB Calculus',
      },
      {
        question: 'In Accountancy, a Trial Balance is prepared primarily to check _______ accuracy.',
        options: ['Tax', 'Arithmetical', 'Market', 'Audit'],
        correctIndex: 1,
        explanation: 'A Trial Balance verifies double-entry arithmetical accuracy of ledger balances.',
        sureShotTag: 'NEB Accountancy',
      },
    ],
  },
};

export const PRIMARY_VOICE_CARDS: {
  word: string;
  roman: string;
  english: string;
  category: string;
}[] = [
  { word: 'डाँफे', roman: 'Danphe', english: 'Himalayan Monal', category: 'National Bird' },
  { word: 'लालीगुराँस', roman: 'Laligurans', english: 'Rhododendron', category: 'National Flower' },
  { word: 'हिमाल', roman: 'Himal', english: 'Snow Mountain', category: 'Geography' },
  { word: 'किताब', roman: 'Kitab', english: 'Book', category: 'School' },
  { word: 'तारा', roman: 'Tara', english: 'Star', category: 'Sky' },
  { word: 'मित्र', roman: 'Mitra', english: 'Friend', category: 'Daily Word' },
];

export const PRIMARY_VISUAL_PUZZLES: {
  icon: string;
  visualCount: number;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}[] = [
  {
    icon: '🥟',
    visualCount: 6,
    prompt: 'You have 6 momos. If you eat 2, how many momos stay on the plate?',
    options: ['3', '4', '5', '2'],
    correctIndex: 1,
    explanation: '6 − 2 = 4 warm momos left!',
  },
  {
    icon: '🍎',
    visualCount: 8,
    prompt: 'Put 8 Mustang apples into 2 equal baskets. How many in each basket?',
    options: ['2', '3', '4', '6'],
    correctIndex: 2,
    explanation: '8 shared equally into 2 baskets gives 4 apples each.',
  },
  {
    icon: '⭐',
    visualCount: 5,
    prompt: 'Add 3 more stars to these 5 stars. How many stars total?',
    options: ['6', '7', '8', '9'],
    correctIndex: 2,
    explanation: '5 + 3 = 8 bright stars!',
  },
];
