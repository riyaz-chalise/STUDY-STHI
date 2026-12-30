import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Lightbulb,
  Search,
} from 'lucide-react';
import { GradeBand } from '../types/study';
import { Mascot } from './Mascot';

export interface SureShotItem {
  id: string;
  gradeBand: GradeBand;
  subject: string;
  chapter: string;
  marks: number;
  question: string;
  quickHint: string;
  nepaliHint: string;
  frequency: string;
}

const SURE_SHOT_BANK: SureShotItem[] = [
  // Classes 1–5
  {
    id: 'ss-15-1',
    gradeBand: '1-5',
    subject: 'Mathematics',
    chapter: 'Fractions',
    marks: 2,
    question: 'If a cake is cut into 8 equal slices and Sita eats 3 slices, what fraction of the cake is left?',
    quickHint: 'Subtract 3 eaten slices from 8 total slices, then write over 8.',
    nepaliHint: '८ बाट ३ घटाउँदा ५ बाँकी रहन्छ, त्यसैले ५/८ हुन्छ।',
    frequency: 'Terminal Classic',
  },
  {
    id: 'ss-15-2',
    gradeBand: '1-5',
    subject: 'Science',
    chapter: 'Living Things',
    marks: 2,
    question: 'Name two things green plants need to make their own food.',
    quickHint: 'Think about what leaves absorb from the sky and what roots drink.',
    nepaliHint: 'घामको प्रकाश, पानी र कार्बन डाइअक्साइड।',
    frequency: 'Asked Every Term',
  },
  {
    id: 'ss-15-3',
    gradeBand: '1-5',
    subject: 'Nepali',
    chapter: 'व्याकरण',
    marks: 2,
    question: 'तलका शब्दमध्ये नाम (Noun) छुट्याउनुहोस्: किताब, दौडनु, पोखरा, रातो।',
    quickHint: 'Pick words that name a thing or place, not actions or colors.',
    nepaliHint: 'किताब (वस्तु) र पोखरा (ठाउँ) नाम शब्द हुन्।',
    frequency: 'Core Grammar',
  },
  {
    id: 'ss-15-4',
    gradeBand: '1-5',
    subject: 'English',
    chapter: 'Reading & Grammar',
    marks: 2,
    question: 'Write the plural forms of: child, tooth, mango, and bus.',
    quickHint: 'Watch out for irregular words like child and tooth!',
    nepaliHint: 'children, teeth, mangoes, buses।',
    frequency: 'Frequent Quiz',
  },
  // Classes 6–8 BLE
  {
    id: 'ss-68-1',
    gradeBand: '6-8',
    subject: 'Mathematics',
    chapter: 'Algebra Factorization',
    marks: 4,
    question: 'Factorize completely: x² − 5x − 24 and verify your answer.',
    quickHint: 'Find two numbers multiplying to −24 and adding to −5.',
    nepaliHint: '−8 र +3 ले गुणा गर्दा −24 र जोड्दा −5 आउँछ।',
    frequency: 'BLE 8/10 Sets',
  },
  {
    id: 'ss-68-2',
    gradeBand: '6-8',
    subject: 'Science',
    chapter: 'Pressure & Upthrust',
    marks: 2,
    question: 'Why does a camel walk easily on desert sand compared to a horse?',
    quickHint: 'Compare foot surface area using P = F / A.',
    nepaliHint: 'ऊँटको पैताला चौडा हुन्छ, त्यसैले चाप (Pressure) कम पर्छ।',
    frequency: 'BLE Repeated',
  },
  {
    id: 'ss-68-3',
    gradeBand: '6-8',
    subject: 'Mathematics',
    chapter: 'HCF & LCM',
    marks: 4,
    question: 'Find the HCF and LCM of (x² − 9) and (x² + 5x + 6).',
    quickHint: 'Factor both expressions separately first before picking common factors.',
    nepaliHint: 'पहिले दुवैको गुणनखण्ड (factorize) गरेर साझा पद खोज्नुहोस्।',
    frequency: 'BLE Sure-Shot',
  },
  {
    id: 'ss-68-4',
    gradeBand: '6-8',
    subject: 'Social Studies',
    chapter: 'Geography of Nepal',
    marks: 4,
    question: 'Describe the three physical regions of Nepal from north to south.',
    quickHint: 'Mention Himalaya, Hill (Pahad), and Terai with climate and livelihood.',
    nepaliHint: 'हिमाली, पहाडी र तराई प्रदेशको हावापानी र पेशा छोटकरीमा लेख्नुहोस्।',
    frequency: 'District Classic',
  },
  // Classes 9–10 SEE
  {
    id: 'ss-910-1',
    gradeBand: '9-10',
    subject: 'C. Mathematics',
    chapter: 'Compound Interest',
    marks: 4,
    question: 'A sum amounts to NPR 12,100 in 2 years at 10% p.a. compounded annually. Find the principal and CI.',
    quickHint: 'Substitute CA = 12100, R = 10, T = 2 into CA = P(1 + R/100)ᵀ.',
    nepaliHint: 'पहिले सावाँ (P = 10,000) निकाल्नुहोस्, अनि CI = CA − P गर्नुहोस्।',
    frequency: 'SEE 9/10 Years',
  },
  {
    id: 'ss-910-2',
    gradeBand: '9-10',
    subject: 'Opt. Math',
    chapter: 'Trigonometry',
    marks: 4,
    question: 'Prove that: (1 − cos A) / sin A = sin A / (1 + cos A).',
    quickHint: 'Multiply numerator & denominator of LHS by (1 + cos A) and use 1 − cos²A = sin²A.',
    nepaliHint: 'LHS लाई (1 + cos A) ले गुणा र भाग गरे तुरुन्तै RHS आउँछ।',
    frequency: 'SEE Sure-Shot',
  },
  {
    id: 'ss-910-3',
    gradeBand: '9-10',
    subject: 'Science',
    chapter: 'Current Electricity',
    marks: 2,
    question: 'State Ohm’s Law and calculate the current when 12V is applied across a 4Ω resistor.',
    quickHint: 'Do not forget “at constant temperature” in your definition!',
    nepaliHint: 'स्थिर तापक्रममा V = IR। करेन्ट I = 12/4 = 3A हुन्छ।',
    frequency: 'SEE Board Pick',
  },
  {
    id: 'ss-910-4',
    gradeBand: '9-10',
    subject: 'C. Mathematics',
    chapter: 'Circle Theorems',
    marks: 4,
    question: 'Prove that the opposite angles of a cyclic quadrilateral are supplementary (sum to 180°).',
    quickHint: 'Connect the center O to two opposite vertices and apply central angle = 2 × inscribed angle.',
    nepaliHint: 'केन्द्र O बाट रेखा जोडेर केन्द्रीय कोण र परिधिको कोणको सम्बन्ध लगाउनुहोस्।',
    frequency: 'SEE Theorem #1',
  },
  // Classes 11–12 NEB
  {
    id: 'ss-1112-1',
    gradeBand: '11-12',
    subject: 'Physics',
    chapter: 'Projectile Motion',
    marks: 5,
    question: 'Derive the expression for Time of Flight and Horizontal Range of a projectile fired at angle θ.',
    quickHint: 'Resolve initial velocity u into u cos θ (horizontal) and u sin θ (vertical).',
    nepaliHint: 'अधिकतम उचाइमा v_y = 0 राखेर समय निकाल्नुहोस् र दुगुना गर्नुहोस्।',
    frequency: 'NEB 8/10 Sets',
  },
  {
    id: 'ss-1112-2',
    gradeBand: '11-12',
    subject: 'Chemistry',
    chapter: 'Organic Chemistry',
    marks: 2,
    question: 'Why is chloroacetic acid stronger than acetic acid?',
    quickHint: 'Explain the electron-withdrawing inductive effect (−I effect) of chlorine.',
    nepaliHint: 'क्लोरीनको −I प्रभावले H⁺ निस्कन सजिलो बनाउँछ।',
    frequency: 'NEB Classic',
  },
  {
    id: 'ss-1112-3',
    gradeBand: '11-12',
    subject: 'Accountancy',
    chapter: 'Final Accounts',
    marks: 5,
    question: 'Explain why Closing Stock appears in two places in Final Accounts when given as adjustment.',
    quickHint: 'Apply double-entry matching: Trading Account credit side and Balance Sheet asset side.',
    nepaliHint: 'Adjustment मा दिँदा Trading Account (Cr.) र Balance Sheet (Assets) दुवैमा जान्छ।',
    frequency: 'NEB Must-Know',
  },
  {
    id: 'ss-1112-4',
    gradeBand: '11-12',
    subject: 'Mathematics',
    chapter: 'Calculus',
    marks: 4,
    question: 'Find dy/dx from first principles for f(x) = x² + 3x.',
    quickHint: 'Use lim h→0 [f(x + h) − f(x)] / h and cancel h cleanly.',
    nepaliHint: 'f(x+h) − f(x) बाट h साझा झिकेर h → 0 राख्नुहोस्।',
    frequency: 'NEB Board Pick',
  },
];

interface SureShotVaultProps {
  gradeBand: GradeBand;
  practicedIds: string[];
  onTogglePracticed: (id: string, title: string) => void;
  onAskWithHints: (question: string, subject: string) => void;
}

export function SureShotVault({
  gradeBand,
  practicedIds,
  onTogglePracticed,
  onAskWithHints,
}: SureShotVaultProps) {
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [openHintId, setOpenHintId] = useState<string | null>(null);

  const gradeItems = useMemo(
    () => SURE_SHOT_BANK.filter((item) => item.gradeBand === gradeBand),
    [gradeBand],
  );

  const subjects = useMemo(
    () => ['All', ...Array.from(new Set(gradeItems.map((i) => i.subject)))],
    [gradeItems],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return gradeItems.filter((item) => {
      const matchSub = subjectFilter === 'All' || item.subject === subjectFilter;
      const matchText =
        !q ||
        item.question.toLowerCase().includes(q) ||
        item.chapter.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q);
      return matchSub && matchText;
    });
  }, [gradeItems, subjectFilter, search]);

  const doneCount = gradeItems.filter((i) => practicedIds.includes(i.id)).length;

  return (
    <section
      id="sureshot"
      className="py-14 sm:py-20 px-4 sm:px-6 border-t border-slate-200/80 dark:border-white/10"
    >
      <div className="max-w-[1200px] mx-auto space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="flex items-start gap-4">
            <Mascot id="coach" size="sm" reaction={doneCount === gradeItems.length ? 'happy' : 'idle'} />
            <div>
              <p className="text-xs font-medium text-[#4B5563] dark:text-slate-400 mb-1">
                High-yield board exam bank · {doneCount} / {gradeItems.length} practiced in Class {gradeBand}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#111827] dark:text-white [text-wrap:balance]">
                Sure-Shot Exam Questions
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search chapter or topic..."
                aria-label="Search sure-shot questions"
                className="pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB] w-52"
              />
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] border border-black/[0.06] dark:border-white/10">
              {subjects.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSubjectFilter(sub)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    subjectFilter === sub
                      ? 'bg-white dark:bg-[#FBBF24] text-[#111827] dark:text-[#0B1021] shadow-sm'
                      : 'text-[#4B5563] dark:text-slate-300'
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Question Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const isDone = practicedIds.includes(item.id);
            const showHint = openHintId === item.id;
            return (
              <div
                key={item.id}
                className={`rounded-3xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                  isDone
                    ? 'bg-[#F0FDF4] dark:bg-[#0F2A24] border-[#BBF7D0] dark:border-[#10B981]/35'
                    : 'bg-white dark:bg-[#131A33] border-slate-200 dark:border-white/10'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#6B7280] dark:text-slate-400">
                    <span>
                      {item.subject} · {item.chapter} · {item.frequency}
                    </span>
                    <span className="font-mono font-bold tabular-nums text-[#2563EB] dark:text-[#FBBF24] shrink-0">
                      {item.marks} Marks
                    </span>
                  </div>
                  <p className="text-sm sm:text-base font-semibold text-[#111827] dark:text-white leading-snug">
                    {item.question}
                  </p>

                  {showHint && (
                    <div className="rounded-2xl bg-[#EFF6FF] dark:bg-[#1E294D] border border-[#BFDBFE] dark:border-[#60A5FA]/30 p-3.5 text-xs space-y-1">
                      <div className="text-[#1D4ED8] dark:text-[#93C5FD] font-semibold">Quick Hint</div>
                      <p className="text-[#111827] dark:text-slate-100">{item.quickHint}</p>
                      <p className="text-[#059669] dark:text-[#6EE7B7]">नेपाली: {item.nepaliHint}</p>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => onTogglePracticed(item.id, item.chapter)}
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
                      isDone
                        ? 'text-[#059669] dark:text-[#10B981]'
                        : 'text-[#4B5563] dark:text-slate-300 hover:text-[#111827] dark:hover:text-white'
                    }`}
                  >
                    {isDone ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                    {isDone ? 'Practiced (+10 XP)' : 'Mark Practiced'}
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setOpenHintId(showHint ? null : item.id)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-medium text-[#111827] dark:text-white cursor-pointer"
                    >
                      {showHint ? 'Hide Hint' : 'Quick Hint'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onAskWithHints(item.question, item.subject)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer"
                    >
                      <Lightbulb className="w-3.5 h-3.5" />
                      AI Walkthrough
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-8 text-sm text-[#6B7280] dark:text-slate-400">
            No matching Sure-Shot questions found. Try clearing your search filter.
          </div>
        )}
      </div>
    </section>
  );
}
