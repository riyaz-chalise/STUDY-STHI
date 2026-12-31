import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Copy,
  Check,
  Palette,
  Sparkles,
  Type,
} from 'lucide-react';

type BrandCategory = 'all' | 'strategy' | 'voice' | 'visual' | 'market';

interface BrandChecklistItem {
  id: string;
  order: string;
  category: Exclude<BrandCategory, 'all'>;
  title: string;
  status: string;
  spec: string;
  proof: string;
}

const STORAGE_KEY = 'study-sahi-brand-checklist-v1';

const BRAND_ITEMS: BrandChecklistItem[] = [
  {
    id: 'b1',
    order: '01',
    category: 'strategy',
    title: 'Brand Strategy',
    status: 'Defined',
    spec: 'Parent-Approved, Tuition-Displacing AI Study Studio built for Classes 1–12 across Nepal CDC, BLE, SEE & NEB curricula. Growth loop: Student habit → Friday WhatsApp proof → Parent renewal & school referrals.',
    proof: 'NPR 299–499/mo vs. NPR 5,000+ home tuition.',
  },
  {
    id: 'b2',
    order: '02',
    category: 'strategy',
    title: 'Brand Positioning',
    status: 'Defined',
    spec: 'For Nepali parents who worry about mindless screen time and expensive tuition, Study Sathi is the anti-cheating AI study companion that turns daily practice into visible exam readiness and weekly WhatsApp proof.',
    proof: 'Category: Parent-Approved Exam Readiness Studio.',
  },
  {
    id: 'b3',
    order: '03',
    category: 'strategy',
    title: 'Brand Naming',
    status: 'Locked',
    spec: '“Study Sathi” blends global clarity (“Study”) with trusted Nepali warmth (“Sathi” = friend and companion). Easy to pronounce across English, Nepali, and diaspora households.',
    proof: 'Sub-tags: Sathi Pass · Board Pro · Topper Plus.',
  },
  {
    id: 'b4',
    order: '04',
    category: 'strategy',
    title: 'Brand Identity',
    status: 'Live',
    spec: 'Tactile warmth meets calm academic rigor: crisp #F8F9FA Day Studio surfaces paired with a deep #0B1021 Night Owl late-study sanctuary and 5 stitched-felt Study Buddy mascots.',
    proof: 'Unmistakably joyful without looking childish.',
  },
  {
    id: 'b5',
    order: '05',
    category: 'strategy',
    title: 'Brand Architecture',
    status: 'Defined',
    spec: 'Masterbrand architecture under Study Sathi with clear product rooms: AI Tutor (Hint-First), Sheet Checker (Rubric Grading), Study Packs (Vault & Podcasts), 3D Labs, Sunday Live League, and Parent Command Center.',
    proof: 'Unified login, shared XP & one family subscription.',
  },
  {
    id: 'b6',
    order: '06',
    category: 'visual',
    title: 'Brand Guidelines',
    status: 'Documented',
    spec: 'Maintain generous white/midnight breathing room, strict 3-zone header navigation, tabular numerals for scores/XP/NPR pricing, minimum 4.5:1 contrast in both themes, and consistent rounded-2xl/3xl radii.',
    proof: 'Enforced across Day & Night Owl themes.',
  },
  {
    id: 'b7',
    order: '07',
    category: 'voice',
    title: 'Brand Voice',
    status: 'Defined',
    spec: 'Warm older-sibling coaching (Aarav Dai & Prakriti Didi) for students; calm, transparent, proof-driven accountability for parents. Bilingual EN / Nepali / Nepanglish — never robotic or shaming.',
    proof: 'Hint-first: “Let’s solve Step 1 together” over raw answers.',
  },
  {
    id: 'b8',
    order: '08',
    category: 'voice',
    title: 'Brand Personality',
    status: 'Defined',
    spec: 'Encouraging, disciplined, culturally rooted, clever, and trustworthy. Feels like the smartest cousin at the dining table who makes tough board questions click.',
    proof: 'Archetype: The Warm Mentor + Disciplined Coach.',
  },
  {
    id: 'b9',
    order: '09',
    category: 'voice',
    title: 'Brand Storytelling',
    status: 'Ready',
    spec: 'Hero narrative: Every evening across Nepal, families spend thousands on tuition and still wonder what their child actually learned. Study Sathi turns 7–9 PM study time into visible mastery, lower exam panic, and proud Friday reports.',
    proof: 'Anchored in SEE/NEB exam moments & family rewards.',
  },
  {
    id: 'b10',
    order: '10',
    category: 'voice',
    title: 'Brand Mission & Vision',
    status: 'Locked',
    spec: 'Mission: Give every Nepali family affordable, hint-first, distraction-free AI tutoring backed by proof parents trust. Vision: Become South Asia’s standard parent-approved home study companion for 10M+ students.',
    proof: 'Education equity with measurable exam certainty.',
  },
  {
    id: 'b11',
    order: '11',
    category: 'visual',
    title: 'Logo Design',
    status: 'Live',
    spec: 'Primary wordmark “Study Sathi” set in tight-tracked Plus Jakarta Sans ExtraBold/Bold with an uncluttered minimum clearspace of 1× cap-height on all sides. Renders cleanly in Ink (#111827) on Day and Pure White on Night Owl.',
    proof: 'Legible from 16px favicon to billboard print.',
  },
  {
    id: 'b12',
    order: '12',
    category: 'visual',
    title: 'Typography System',
    status: 'Live',
    spec: 'Display: Plus Jakarta Sans (tight -0.03em tracking for bold hero punch). Body: DM Sans (clean multilingual legibility). Numerals & Data: IBM Plex Mono (tabular-nums for marks, XP, BS dates, and NPR totals).',
    proof: 'Three balanced font families loaded via Google Fonts.',
  },
  {
    id: 'b13',
    order: '13',
    category: 'visual',
    title: 'Color System',
    status: 'Live',
    spec: 'Day Canvas #F8F9FA · Night Owl #0B1021 · Surface Dark #11141C · Ink #111827 · Action Blue #2563EB · Owl Gold #FBBF24 · Verified Mint #10B981 · Alert Amber #D97706 (heatmap mastery: Green/Yellow/Red).',
    proof: 'Full semantic pairing for Day & Midnight themes.',
  },
  {
    id: 'b14',
    order: '14',
    category: 'visual',
    title: 'Design System',
    status: 'Live',
    spec: 'Tailwind v4 tokens, floating dark-pill header, reusable Bento vertical cards, 3D CSS flip flashcards, accessible modals, motion-reduced transitions, and consistent icon weights via Lucide React.',
    proof: 'Shared tokens powering all 7 app phases.',
  },
  {
    id: 'b15',
    order: '15',
    category: 'market',
    title: 'Brand Recognition',
    status: 'Active',
    spec: 'Distinctive visual & audio assets: 5 felt Study Buddy mascots (including the Nepali Dhaka Topi scroll), signature Friday WhatsApp Report Card format, and “Aarav Dai & Prakriti Didi” Nepanglish audio intros.',
    proof: 'Memorable even without seeing the logo.',
  },
  {
    id: 'b16',
    order: '16',
    category: 'market',
    title: 'Brand Differentiation',
    status: 'Moat Built',
    spec: 'Generic AI apps give answers kids copy; video apps keep kids passive. Study Sathi owns the intersection of Hint-First Pedagogy + Board-Rubric Photo Grading + Evening Focus Lock + Automated Friday Parent Proof.',
    proof: 'Built specifically around Nepali family trust & BS exams.',
  },
];

const COLOR_TOKENS = [
  { name: 'Day Studio', hex: '#F8F9FA', textClass: 'text-[#111827]', border: true },
  { name: 'Midnight Owl', hex: '#0B1021', textClass: 'text-white', border: false },
  { name: 'Studio Ink', hex: '#111827', textClass: 'text-white', border: false },
  { name: 'Action Blue', hex: '#2563EB', textClass: 'text-white', border: false },
  { name: 'Owl Gold', hex: '#FBBF24', textClass: 'text-[#0B1021]', border: false },
  { name: 'Verified Mint', hex: '#10B981', textClass: 'text-[#0B1021]', border: false },
];

export function BrandFoundationBook() {
  const [checkedIds, setCheckedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return BRAND_ITEMS.map((item) => item.id);
  });

  const [category, setCategory] = useState<BrandCategory>('all');
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(checkedIds));
    } catch {
      // Ignore storage error
    }
  }, [checkedIds]);

  const toggleItem = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const copyHex = (hex: string) => {
    void navigator.clipboard?.writeText(hex);
    setCopiedHex(hex);
    globalThis.setTimeout(() => setCopiedHex(null), 1500);
  };

  const visibleItems =
    category === 'all'
      ? BRAND_ITEMS
      : BRAND_ITEMS.filter((item) => item.category === category);

  const completedCount = checkedIds.length;
  const pct = Math.round((completedCount / BRAND_ITEMS.length) * 100);

  return (
    <div
      id="brand-foundation"
      className="pt-8 border-t border-slate-200/80 dark:border-white/10 space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24] mb-2">
            <Sparkles className="w-4 h-4" />
            A–Z Brand Building Checklist · Section 1
          </div>
          <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#111827] dark:text-white [text-wrap:balance]">
            Brand Identity &amp; Foundation Book
          </h3>
          <p className="text-sm text-[#4B5563] dark:text-slate-300 mt-1.5 max-w-2xl">
            Complete 16-point brand foundation customized for Study Sathi—covering strategy, positioning, voice, storytelling, logo, typography, color system, and competitive moat.
          </p>
        </div>

        <div className="rounded-2xl bg-[#11141C] dark:bg-[#0D1328] text-white px-4 py-3 border border-white/10 font-mono tabular-nums shrink-0 min-w-[168px]">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Foundation Ready</span>
            <span className="text-[#10B981] font-bold">{pct}%</span>
          </div>
          <div className="text-xl font-bold mt-0.5">
            {completedCount} / {BRAND_ITEMS.length}
          </div>
          <div className="w-full h-1.5 rounded-full bg-white/10 mt-2 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#10B981] transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Live Brand Assets Strip: Logo Lockup, Typography & Color Tokens */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Official Logo Lockup Specimens */}
        <div className="lg:col-span-4 rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#131A33] p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-[11px] font-mono text-[#6B7280] dark:text-slate-400">
            <span>Official Logo Suite</span>
            <span className="text-[#059669] dark:text-[#10B981] font-semibold">3 Assets</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-2xl bg-[#F8F9FA] border border-slate-200 p-1.5 flex flex-col items-center gap-1">
              <img
                src="/assets/aistudio/image_5b3e3bce_9112a767.jpg"
                alt="Study Sathi vector logo"
                className="w-full aspect-square object-cover rounded-xl"
              />
              <span className="text-[10px] font-medium text-[#4B5563]">Primary</span>
            </div>
            <div className="rounded-2xl bg-[#F8F9FA] border border-slate-200 p-1.5 flex flex-col items-center gap-1">
              <img
                src="/assets/aistudio/image_d9e9b9da_bef9b36c.jpg"
                alt="Study Sathi app patch icon"
                className="w-full aspect-square object-cover rounded-xl"
              />
              <span className="text-[10px] font-medium text-[#4B5563]">App Icon</span>
            </div>
            <div className="rounded-2xl bg-[#F8F9FA] border border-slate-200 p-1.5 flex flex-col items-center gap-1">
              <img
                src="/assets/aistudio/image_ceea99f8_6fc657c2.jpg"
                alt="Study Sathi felt mascot lockup"
                className="w-full aspect-square object-cover rounded-xl"
              />
              <span className="text-[10px] font-medium text-[#4B5563]">Felt 3D</span>
            </div>
          </div>
          <div className="text-[11px] text-[#4B5563] dark:text-slate-300 leading-snug">
            Used across Navbar, favicon, Auth Studio, Dashboard &amp; footer.
          </div>
        </div>

        {/* Typography Specimen */}
        <div className="lg:col-span-4 rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 flex flex-col justify-between gap-4">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24]">
            <Type className="w-4 h-4" /> Typography System
          </div>
          <div className="space-y-3">
            <div>
              <div className="text-[11px] font-mono text-[#6B7280] dark:text-slate-400">
                Display · Plus Jakarta Sans
              </div>
              <div className="font-display text-xl font-bold tracking-[-0.03em] text-[#111827] dark:text-white">
                Board-ready mastery
              </div>
            </div>
            <div>
              <div className="text-[11px] font-mono text-[#6B7280] dark:text-slate-400">
                Body · DM Sans
              </div>
              <div className="text-xs text-[#374151] dark:text-slate-200">
                Hint-first explanations in clear English &amp; Nepali.
              </div>
            </div>
            <div>
              <div className="text-[11px] font-mono text-[#6B7280] dark:text-slate-400">
                Data · IBM Plex Mono (tabular)
              </div>
              <div className="font-mono tabular-nums text-xs font-semibold text-[#059669] dark:text-[#10B981]">
                NPR 299 · 1,240 XP · 2083 BS
              </div>
            </div>
          </div>
        </div>

        {/* Color Tokens */}
        <div className="lg:col-span-4 rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 flex flex-col justify-between gap-3">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24]">
            <Palette className="w-4 h-4" /> Color System (click to copy)
          </div>
          <div className="grid grid-cols-2 gap-2">
            {COLOR_TOKENS.map((c) => {
              const isCopied = copiedHex === c.hex;
              return (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => copyHex(c.hex)}
                  style={{ backgroundColor: c.hex }}
                  className={`rounded-xl px-3 py-2.5 text-left cursor-pointer transition-transform active:scale-95 ${
                    c.textClass
                  } ${c.border ? 'border border-slate-200' : ''}`}
                >
                  <div className="text-[11px] font-semibold leading-tight">{c.name}</div>
                  <div className="mt-0.5 flex items-center justify-between font-mono text-[11px] opacity-85">
                    <span>{isCopied ? 'Copied' : c.hex}</span>
                    {isCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: 'all', label: 'All 16 Pillars' },
            { id: 'strategy', label: 'Strategy & Architecture' },
            { id: 'voice', label: 'Voice & Story' },
            { id: 'visual', label: 'Visual & Design System' },
            { id: 'market', label: 'Recognition & Moat' },
          ] as { id: BrandCategory; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setCategory(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer border whitespace-nowrap ${
              category === tab.id
                ? 'bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] border-transparent font-semibold'
                : 'border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-[#4B5563] dark:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 16-Item Interactive Checklist */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        {visibleItems.map((item) => {
          const isChecked = checkedIds.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleItem(item.id)}
              className={`text-left rounded-2xl p-4 border flex flex-col justify-between gap-3 cursor-pointer transition-colors ${
                isChecked
                  ? 'bg-white dark:bg-[#131A33] border-slate-200 dark:border-white/10 hover:border-[#059669]/50 dark:hover:border-[#10B981]/50'
                  : 'bg-[#F8F9FA] dark:bg-[#0B1021] border-dashed border-slate-300 dark:border-white/20'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-[#2563EB] dark:text-[#FBBF24]">
                    {item.order}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      isChecked
                        ? 'text-[#059669] dark:text-[#10B981]'
                        : 'text-[#6B7280] dark:text-slate-400'
                    }`}
                  >
                    {isChecked ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Circle className="w-3.5 h-3.5" />
                    )}
                    {isChecked ? item.status : 'Pending'}
                  </span>
                </div>
                <h4 className="font-display text-sm font-bold text-[#111827] dark:text-white">
                  {item.title}
                </h4>
                <p className="text-[11px] text-[#4B5563] dark:text-slate-300 leading-relaxed">
                  {item.spec}
                </p>
              </div>
              <div className="pt-2 border-t border-slate-100 dark:border-white/10 text-[11px] font-mono text-[#374151] dark:text-slate-300">
                {item.proof}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
