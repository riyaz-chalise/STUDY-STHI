import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUp,
  Camera,
  Flame,
  Lock,
  Moon,
  Sun,
  Timer,
  Trophy,
  UserCircle2,
} from 'lucide-react';
import {
  GRADE_BANDS,
  MASCOT_LIST,
  NIGHT_HORIZON_IMAGE,
} from '../data/curriculum';
import {
  GradeBand,
  LanguagePref,
  MascotId,
  ThemeMode,
  VibeMode,
} from '../types/study';
import { Mascot } from './Mascot';
import { PWAInstallButton } from './PWAInstallButton';

interface HeroStudioProps {
  gradeBand: GradeBand;
  onChangeGrade: (band: GradeBand) => void;
  vibeMode: VibeMode;
  onChangeVibe: (mode: VibeMode) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  streakDays: number;
  xp: number;
  coins: number;
  focusLockEnabled: boolean;
  onSubmitPrompt: (prompt: string, language?: LanguagePref, imageDataUrl?: string) => void;
  onQuickAction: (action: 'snap' | 'mock' | 'nepali' | 'grade') => void;
  onOpenReportPreview: () => void;
  onOpenFocusTimer?: () => void;
  onOpenAuth?: () => void;
  onStart?: () => void;
  startLabel?: string;
  accountLabel?: string | null;
}

const CYCLING_PHRASES: Record<GradeBand, string[]> = {
  '1-5': ['fun stories.', 'math habits.', 'daily reading.', 'happy learning.'],
  '6-8': ['BLE confidence.', 'algebra clarity.', 'real understanding.', 'top marks.'],
  '9-10': ['SEE mastery.', 'board readiness.', 'calm revision.', 'exam confidence.'],
  '11-12': ['NEB mastery.', 'clear numericals.', 'step-by-step wins.', 'career readiness.'],
};

const PLACEHOLDER_ROTATION: Record<GradeBand, string[]> = {
  '1-5': [
    'Make a momo story to explain 1/2 and 1/4...',
    'Teach me Nepali words for animals with meanings...',
  ],
  '6-8': [
    'Guide me on Class 8 Algebra factorization...',
    'Quiz me on Class 8 Science Chapter 3 Pressure...',
  ],
  '9-10': [
    'Explain Class 10 Trigonometry in Nepali...',
    'Give hints for a SEE 4-mark compound interest question...',
  ],
  '11-12': [
    'Walk me through a Class 12 Physics projectile problem...',
    'Check how to balance a Class 11 Trial Balance...',
  ],
};

export function HeroStudio({
  gradeBand,
  onChangeGrade,
  vibeMode,
  onChangeVibe,
  theme,
  onToggleTheme,
  streakDays,
  xp,
  coins,
  focusLockEnabled,
  onSubmitPrompt,
  onQuickAction,
  onOpenReportPreview,
  onOpenFocusTimer,
  onOpenAuth,
  onStart,
  startLabel = 'Start Studying Free',
  accountLabel,
}: HeroStudioProps) {
  const [wordIndex, setWordIndex] = useState(0);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [promptText, setPromptText] = useState('');
  const [attachedImage, setAttachedImage] = useState<string | undefined>(undefined);
  const [language, setLanguage] = useState<LanguagePref>('both');
  const [focused, setFocused] = useState(false);
  const [activeMascot, setActiveMascot] = useState<MascotId | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const phrases = CYCLING_PHRASES[gradeBand];
  const placeholders = PLACEHOLDER_ROTATION[gradeBand];
  const bandMeta = GRADE_BANDS[gradeBand];

  useEffect(() => {
    setWordIndex(0);
    setPlaceholderIndex(0);
  }, [gradeBand]);

  useEffect(() => {
    const t = setInterval(() => {
      setWordIndex((prev) => (prev + 1) % phrases.length);
    }, 2400);
    return () => clearInterval(t);
  }, [phrases.length]);

  useEffect(() => {
    const t = setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % placeholders.length);
    }, 3400);
    return () => clearInterval(t);
  }, [placeholders.length]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setImageError('Please attach a JPG, PNG, or WebP photo of your question.');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setImageError('Photo must be smaller than 5 MB.');
      e.target.value = '';
      return;
    }
    setImageError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachedImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = promptText.trim();
    if (!text && !attachedImage) {
      onSubmitPrompt(bandMeta.samplePrompts[0], language);
      return;
    }
    onSubmitPrompt(text, language, attachedImage);
    setPromptText('');
    setAttachedImage(undefined);
  };

  const isNight = theme === 'night';

  return (
    <section
      id="studio"
      className="relative overflow-hidden pt-4 pb-12 sm:pb-16"
    >
      {/* Night Owl starry Himalayan atmospheric backdrop */}
      {isNight && (
        <div className="pointer-events-none absolute inset-0 z-0">
          <img
            src={NIGHT_HORIZON_IMAGE}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-bottom opacity-60"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0B1021]/90 via-[#0B1021]/65 to-[#0B1021]" />
          {/* Gentle twinkling CSS stars */}
          <div className="star-twinkle absolute top-14 left-[12%] w-1 h-1 rounded-full bg-[#FBBF24]/90" />
          <div className="star-twinkle absolute top-24 left-[28%] w-1.5 h-1.5 rounded-full bg-white/80" style={{ animationDelay: '0.8s' }} />
          <div className="star-twinkle absolute top-16 right-[18%] w-1 h-1 rounded-full bg-[#FBBF24]/80" style={{ animationDelay: '1.4s' }} />
          <div className="star-twinkle absolute top-32 right-[32%] w-1 h-1 rounded-full bg-white/75" style={{ animationDelay: '2.1s' }} />
        </div>
      )}

      <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* Workspace Toolbar: Vibe Switch, Grade Selector, Streak readout, Day/Night Owl toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-10 sm:mb-12">
          <div className="flex flex-wrap items-center gap-2">
            {/* Vibe Switch */}
            <div
              role="group"
              aria-label="View mode switch"
              className="inline-flex items-center p-1 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] border border-black/[0.06] dark:border-white/10"
            >
              <button
                type="button"
                onClick={() => onChangeVibe('student')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  vibeMode === 'student'
                    ? 'bg-white dark:bg-[#FBBF24] text-[#111827] dark:text-[#0B1021] shadow-sm'
                    : 'text-[#4B5563] dark:text-slate-300 hover:text-[#111827] dark:hover:text-white'
                }`}
              >
                Student Mode
              </button>
              <button
                type="button"
                onClick={() => onChangeVibe('parent')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  vibeMode === 'parent'
                    ? 'bg-white dark:bg-[#FBBF24] text-[#111827] dark:text-[#0B1021] shadow-sm'
                    : 'text-[#4B5563] dark:text-slate-300 hover:text-[#111827] dark:hover:text-white'
                }`}
              >
                Parent Dashboard
              </button>
            </div>

            {/* Grade Selector */}
            <div
              role="group"
              aria-label="Select grade band"
              className="inline-flex items-center p-1 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] border border-black/[0.06] dark:border-white/10 overflow-x-auto max-w-full"
            >
              {(['1-5', '6-8', '9-10', '11-12'] as GradeBand[]).map((band) => (
                <button
                  key={band}
                  type="button"
                  onClick={() => onChangeGrade(band)}
                  className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    gradeBand === band
                      ? 'bg-[#111827] dark:bg-[#10B981] text-white dark:text-[#0B1021] shadow-sm'
                      : 'text-[#4B5563] dark:text-slate-300 hover:text-[#111827] dark:hover:text-white'
                  }`}
                >
                  {band === '1-5' ? '1–5' : band === '6-8' ? '6–8 BLE' : band === '9-10' ? '9–10 SEE' : '11–12 NEB'}
                </button>
              ))}
            </div>
          </div>

          {/* Right controls: Streak/XP plain tabular text + Theme toggle */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div className="hidden lg:flex items-center gap-3 text-xs font-medium text-[#4B5563] dark:text-slate-300 tabular-nums">
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <Flame className="w-3.5 h-3.5 text-[#EF4444] dark:text-[#FBBF24]" />
                {streakDays}d streak
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <Trophy className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#10B981]" />
                {xp.toLocaleString()} XP
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
              <span className="whitespace-nowrap">{coins} coins</span>
            </div>

            {focusLockEnabled && (
              <button
                type="button"
                onClick={() => onChangeVibe('parent')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#059669] dark:text-[#10B981] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                Focus Lock On
              </button>
            )}

            {onOpenFocusTimer && (
              <button
                type="button"
                onClick={onOpenFocusTimer}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-white/[0.08] text-[#111827] dark:text-white hover:border-[#2563EB] dark:hover:border-[#FBBF24] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Timer className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
                Focus Timer
              </button>
            )}

            <PWAInstallButton />

            {onOpenAuth && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-white/[0.08] text-[#111827] dark:text-white hover:border-[#2563EB] dark:hover:border-[#FBBF24] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserCircle2 className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#FBBF24]" />
                {accountLabel ? accountLabel : 'Sign In'}
              </button>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isNight ? 'Switch to Day Study Mode' : 'Switch to Night Owl Study Mode'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-white/[0.08] text-[#111827] dark:text-[#FBBF24] hover:bg-slate-50 dark:hover:bg-white/[0.14] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isNight ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              {isNight ? 'Day Mode' : 'Night Owl'}
            </button>
          </div>
        </div>

        {/* Center Hero Typography (OrionEdits tight-tracking + HolyMolly cycling accent) */}
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-xs sm:text-sm font-medium text-[#4B5563] dark:text-slate-300 mb-4">
            Nepal CDC &amp; NEB aligned · {bandMeta.fullLabel} · Parent-approved &amp; ad-free
          </p>

          <h1 className="font-display font-extrabold tracking-[-0.04em] leading-[1.06] text-[#111827] dark:text-white text-[clamp(2.35rem,5.4vw,4.5rem)] [text-wrap:balance]">
            Turn any{' '}
            <Mascot id="math" size="inline" reaction="idle" className="inline-flex mx-1 -mt-2" />{' '}
            chapter
            <br className="hidden sm:block" />{' '}
            <span className="text-[#9CA3AF] dark:text-slate-400 font-semibold">into</span>{' '}
            <Mascot id="coach" size="inline" reaction="idle" className="inline-flex mx-1 -mt-2" />{' '}
            <span className="inline-block relative align-baseline min-w-[6ch] text-left sm:text-center">
              <AnimatePresence mode="wait">
                <motion.span
                  key={`${gradeBand}-${wordIndex}`}
                  initial={{ y: 18, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -18, opacity: 0 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  className="inline-block text-[#2563EB] dark:text-[#FBBF24]"
                >
                  {phrases[wordIndex]}
                </motion.span>
              </AnimatePresence>
            </span>
          </h1>

          <p className="mt-5 max-w-2xl mx-auto text-base sm:text-lg leading-relaxed text-[#4B5563] dark:text-slate-300">
            {vibeMode === 'parent' ? bandMeta.parentValue : bandMeta.studentHook}
          </p>

          {(onStart || onOpenAuth) && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {onStart && (
                <button
                  type="button"
                  onClick={onStart}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021] text-sm font-bold shadow-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  {startLabel}
                  <ArrowUp className="w-4 h-4 rotate-45" />
                </button>
              )}
              {onOpenAuth && (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-200 dark:border-white/15 bg-white/95 dark:bg-[#131A33] text-[#111827] dark:text-white hover:border-[#2563EB] dark:hover:border-[#FBBF24] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <UserCircle2 className="w-4 h-4 text-[#2563EB] dark:text-[#FBBF24]" />
                  {accountLabel ? 'Open Dashboard' : 'Log In / Sign Up'}
                </button>
              )}
            </div>
          )}

          {/* HolyMolly-style Dark Interactive AI Prompt Bar */}
          <form
            onSubmit={handleSubmit}
            className="mt-8 max-w-2xl mx-auto text-left"
          >
            <div
              className={`relative rounded-2xl bg-[#11141C] dark:bg-[#0D1328]/95 border transition-all duration-200 shadow-[0_20px_50px_rgba(17,24,39,0.18)] ${
                focused
                  ? 'border-[#2563EB] dark:border-[#FBBF24] ring-4 ring-[#2563EB]/15 dark:ring-[#FBBF24]/15'
                  : 'border-white/10'
              }`}
            >
              {attachedImage && (
                <div className="flex items-center gap-3 px-4 pt-3 pb-1 border-b border-white/10">
                  <img
                    src={attachedImage}
                    alt="Attached textbook problem"
                    className="w-11 h-11 rounded-lg object-cover border border-white/20"
                  />
                  <div className="text-xs text-slate-300 flex-1 min-w-0 truncate">
                    Textbook photo ready for hint-first solving
                  </div>
                  <button
                    type="button"
                    onClick={() => setAttachedImage(undefined)}
                    className="text-xs text-slate-400 hover:text-white cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              )}

              {imageError && (
                <div className="mx-4 mt-3 rounded-lg bg-[#3A1618] border border-[#EF4444]/40 px-3 py-1.5 text-xs text-[#FCA5A5]">
                  {imageError}
                </div>
              )}

              <div className="flex items-center px-4 pt-4 pb-2 relative">
                {!promptText && !focused && (
                  <div className="pointer-events-none absolute left-4 right-14 top-4 text-sm sm:text-base text-slate-400 flex items-center overflow-hidden">
                    <span className="truncate">{placeholders[placeholderIndex]}</span>
                    <span className="prompt-caret inline-block w-[2px] h-4 bg-[#2563EB] dark:bg-[#FBBF24] ml-1 shrink-0" />
                  </div>
                )}
                <input
                  type="text"
                  value={promptText}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                  onChange={(e) => setPromptText(e.target.value)}
                  aria-label="Ask Study Sathi AI tutor"
                  className="w-full bg-transparent text-white text-sm sm:text-base focus:outline-none placeholder:text-slate-500 py-1 pr-2"
                  placeholder={focused ? 'Ask any CDC or NEB question...' : ''}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-3 pt-1">
                <div className="flex items-center gap-1.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    title="Attach a photo of your textbook question"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    Snap question
                  </button>

                  <div className="flex items-center rounded-lg bg-white/[0.06] p-0.5 text-[11px] font-medium">
                    {([
                      { id: 'both', label: 'EN+ने' },
                      { id: 'en', label: 'EN' },
                      { id: 'ne', label: 'नेपाली' },
                    ] as { id: LanguagePref; label: string }[]).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setLanguage(opt.id)}
                        className={`px-2 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          language === opt.id
                            ? 'bg-white/20 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021] text-xs font-semibold transition-colors cursor-pointer"
                >
                  Ask with hints
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Quick-action prompt chips */}
            <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
              {[
                { label: 'Explain in Nepanglish', action: () => onQuickAction('nepali') },
                { label: 'Grade Written Answer', action: () => onQuickAction('grade') },
                { label: `${bandMeta.examTag} Mock`, action: () => onQuickAction('mock') },
                { label: '30-Day Exam Plan', action: () => document.getElementById('league')?.scrollIntoView({ behavior: 'smooth' }) },
                { label: 'Parent Report Preview', action: onOpenReportPreview },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={chip.action}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-white/15 bg-white/90 dark:bg-white/[0.06] text-[#374151] dark:text-slate-200 hover:border-[#2563EB] dark:hover:border-[#FBBF24] hover:text-[#2563EB] dark:hover:text-[#FBBF24] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </form>
        </div>

        {/* Expressive 5-Mascot Tactile Lineup (OrionEdits signature row) */}
        <div className="mt-12 sm:mt-16 pt-4">
          <div className="flex flex-wrap sm:flex-nowrap items-end justify-center gap-3 sm:gap-5 max-w-4xl mx-auto">
            {MASCOT_LIST.map((m, idx) => (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 * idx, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col items-center gap-2 group"
                onMouseEnter={() => setActiveMascot(m.id)}
                onMouseLeave={() => setActiveMascot(null)}
              >
                <Mascot
                  id={m.id}
                  size="lg"
                  reaction={activeMascot === m.id ? 'happy' : 'idle'}
                  onClick={() => onSubmitPrompt(m.samplePrompt, m.id === 'nepali' ? 'ne' : 'both')}
                />
                <div className="text-center">
                  <div className="text-xs font-bold text-[#111827] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-[#FBBF24] transition-colors">
                    {m.name}
                  </div>
                  <div className="text-[11px] text-[#6B7280] dark:text-slate-400 whitespace-nowrap">
                    {m.subject}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Grounded cobalt/midnight ribbon directly beneath mascots */}
          <div className="mt-5 max-w-4xl mx-auto rounded-2xl bg-[#2563EB] dark:bg-[#151D38] border border-transparent dark:border-[#FBBF24]/25 px-5 py-3.5 text-center text-xs sm:text-sm font-medium text-white shadow-sm">
            30-Day Free Starter Plan included · Paid tiers from NPR 299 / 399 / 499 per month with 50% sibling discount.
          </div>
        </div>
      </div>
    </section>
  );
}
