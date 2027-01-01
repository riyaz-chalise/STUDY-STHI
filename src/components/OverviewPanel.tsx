import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Circle,
  ClipboardCheck,
  Cloud,
  HardDrive,
  MailCheck,
  MessageSquare,
  Play,
  Receipt,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { GradeBand } from '../types/study';
import { Mascot } from './Mascot';
import { loadLocalStudioItems } from './LearningStudioPage';
import { loadLocalTutorThreads } from './AiTutorPage';
import { loadLocalMockAttempts } from './MockTestPage';

export interface ActivityEvent {
  id: string;
  type: 'tutor' | 'quiz' | 'mistake' | 'flashcard' | 'sync' | 'settings' | 'payment' | 'timer';
  title: string;
  detail: string;
  timestamp: number;
}

export interface QuizAttempt {
  id: string;
  topic: string;
  scorePercent: number;
  timestamp: number;
}

interface OverviewPanelProps {
  userName: string;
  isSignedIn: boolean;
  emailVerified: boolean;
  gradeBand: GradeBand;
  pendingPaymentsCount: number;
  onResendVerification: () => Promise<void>;
  onNavigate: (path: string) => void;
  onOpenAuth: () => void;
}

interface RecentItem {
  id: string;
  kind: 'studio' | 'tutor' | 'mock';
  title: string;
  meta: string;
  badge?: string;
  timestamp: number;
  path: string;
}

const STUDY_TIPS = [
  'Read a hint first — your brain remembers solutions you figure out yourself.',
  'Try explaining a hard chapter aloud in English or Nepali to lock it in.',
  'A 10-minute mock test finds weak spots way faster than rereading notes.',
  'Save short revision sheets before exams so you never cram at midnight.',
];

const STUDIO_TYPE_LABELS: Record<string, string> = {
  detailed_notes: 'Notes',
  short_notes: 'Short Notes',
  flashcards: 'Flashcards',
  flowchart: 'Flowchart',
  mind_map: 'Mind Map',
  key_concepts: 'Key Concepts',
  diagram_image: 'Diagram',
};

const SPRING_BOUNCE = { type: 'spring' as const, stiffness: 420, damping: 24 };

export function OverviewPanel({
  userName,
  isSignedIn,
  emailVerified,
  gradeBand,
  pendingPaymentsCount,
  onResendVerification,
  onNavigate,
  onOpenAuth,
}: OverviewPanelProps) {
  const [mascotHappy, setMascotHappy] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);

  const firstName = userName.trim().split(/\s+/)[0] || 'Student';

  const studioItems = useMemo(() => loadLocalStudioItems(), []);
  const tutorThreads = useMemo(() => loadLocalTutorThreads(), []);
  const mockAttempts = useMemo(() => loadLocalMockAttempts(), []);

  const avgScore = useMemo(() => {
    if (mockAttempts.length === 0) return null;
    return Math.round(
      mockAttempts.reduce((sum, attempt) => sum + attempt.percentage, 0) / mockAttempts.length,
    );
  }, [mockAttempts]);

  const milestones = useMemo(
    () => [
      {
        id: 'studio',
        title: 'Build your first study pack',
        done: studioItems.length > 0,
        status:
          studioItems.length > 0
            ? `${studioItems.length} saved in Studio`
            : 'Notes, flashcards & maps',
        actionLabel: studioItems.length > 0 ? 'Open Studio' : 'Create pack',
        path: '/app/studio',
      },
      {
        id: 'tutor',
        title: 'Ask the AI Tutor a question',
        done: tutorThreads.length > 0,
        status:
          tutorThreads.length > 0
            ? `${tutorThreads.length} ${tutorThreads.length === 1 ? 'chat' : 'chats'} saved`
            : 'Hint-first in EN & NE',
        actionLabel: tutorThreads.length > 0 ? 'Open Tutor' : 'Say hi',
        path: '/app/tutor',
      },
      {
        id: 'mock',
        title: 'Finish a mock test',
        done: mockAttempts.length > 0,
        status:
          mockAttempts.length > 0
            ? `${mockAttempts.length} done${avgScore !== null ? ` · avg ${avgScore}%` : ''}`
            : 'Timed MCQ & short answers',
        actionLabel: mockAttempts.length > 0 ? 'Take another' : 'Start test',
        path: '/app/mock-tests',
      },
    ],
    [studioItems.length, tutorThreads.length, mockAttempts.length, avgScore],
  );

  const completedSteps = milestones.filter((m) => m.done).length;
  const progressFraction = completedSteps / milestones.length;

  const recentItems = useMemo<RecentItem[]>(() => {
    const combined: RecentItem[] = [];

    for (const item of studioItems) {
      const ts = item.savedAt ? Date.parse(item.savedAt) : 0;
      const typeLabel = STUDIO_TYPE_LABELS[item.contentType] ?? 'Study Pack';
      combined.push({
        id: `studio-${item.id}`,
        kind: 'studio',
        title: item.title || item.topic || 'Untitled study pack',
        meta: `${typeLabel} · ${item.subject || 'General'} · Class ${item.classLevel || gradeBand}`,
        timestamp: Number.isFinite(ts) ? ts : 0,
        path: '/app/studio',
      });
    }

    for (const thread of tutorThreads) {
      const ts = thread.updatedAt ? Date.parse(thread.updatedAt) : 0;
      const messageCount = Array.isArray(thread.messages) ? thread.messages.length : 0;
      combined.push({
        id: `tutor-${thread.id}`,
        kind: 'tutor',
        title: thread.title || thread.chapter || 'Tutor conversation',
        meta: `AI Tutor · ${thread.subject || 'General'} · ${messageCount} msgs`,
        timestamp: Number.isFinite(ts) ? ts : 0,
        path: '/app/tutor',
      });
    }

    for (const attempt of mockAttempts) {
      const ts = attempt.evaluatedAt ? Date.parse(attempt.evaluatedAt) : 0;
      combined.push({
        id: `mock-${attempt.id}`,
        kind: 'mock',
        title: attempt.title || attempt.topic || 'Mock test attempt',
        meta: `Mock Test · ${attempt.subject || 'General'} · ${attempt.totalAwarded}/${attempt.totalMax}`,
        badge: `${Math.round(attempt.percentage)}%`,
        timestamp: Number.isFinite(ts) ? ts : 0,
        path: '/app/mock-tests',
      });
    }

    return combined.sort((a, b) => b.timestamp - a.timestamp).slice(0, 4);
  }, [studioItems, tutorThreads, mockAttempts, gradeBand]);

  const handleMascotCheer = () => {
    setMascotHappy(true);
    setTipIndex((prev) => (prev + 1) % STUDY_TIPS.length);
    window.setTimeout(() => setMascotHappy(false), 900);
  };

  return (
    <div className="space-y-6 sm:space-y-7 max-w-5xl pb-6">
      {/* Playful Hero Banner */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="relative overflow-hidden rounded-[2rem] bg-[#1565D8] dark:bg-[#1E3A8A] border-2 border-[#0E4EAD] dark:border-[#2563EB]/40 border-b-[6px] border-b-[#0D47A1] dark:border-b-[#0F2357] text-white p-6 sm:p-8"
      >
        {/* Soft decorative geometric shapes (compositor-friendly, zero blur clutter) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-12 w-48 h-48 rounded-full bg-white/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 right-28 w-40 h-40 rounded-full bg-[#FFC800]/15"
        />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-4 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-[11px] font-bold tracking-wide uppercase">
              {isSignedIn ? (
                <Cloud className="w-3.5 h-3.5 text-[#FFC800]" />
              ) : (
                <HardDrive className="w-3.5 h-3.5 text-[#FFC800]" />
              )}
              <span>Class {gradeBand}</span>
              <span aria-hidden="true" className="opacity-60">•</span>
              <span>{isSignedIn ? 'Cloud synced' : 'Local mode'}</span>
            </div>

            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                Hey {firstName}, ready to learn?
              </h1>
              <p className="mt-2 text-sm sm:text-base text-blue-50/95 font-medium leading-relaxed">
                {STUDY_TIPS[tipIndex]}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97, y: 3 }}
                transition={SPRING_BOUNCE}
                onClick={() => onNavigate('/app/studio')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#FFC800] hover:bg-[#FFD43B] text-[#111827] font-display font-extrabold text-sm border-2 border-[#E5B200] border-b-[5px] border-b-[#C99A00] active:border-b-2 transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Open Learning Studio
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97, y: 2 }}
                transition={SPRING_BOUNCE}
                onClick={() => onNavigate('/app/tutor')}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-display font-bold text-sm border-2 border-white/30 border-b-[4px] border-b-white/20 active:border-b-2 transition-colors cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                Ask AI Tutor
              </motion.button>
            </div>
          </div>

          {/* Interactive Cheerleader Mascot */}
          <div className="flex sm:flex-col items-center gap-3 shrink-0 self-start sm:self-center">
            <div className="p-2 rounded-[2rem] bg-white/95 dark:bg-white/90 border-2 border-white border-b-[5px] border-b-[#C7D2FE] rotate-2">
              <Mascot
                id="coach"
                size="lg"
                reaction={mascotHappy ? 'happy' : 'idle'}
                onClick={handleMascotCheer}
                title="Tap for a quick study tip"
              />
            </div>
            <button
              type="button"
              onClick={handleMascotCheer}
              className="text-xs font-bold text-blue-50/95 hover:text-[#FFC800] transition-colors inline-flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#FFC800]" />
              Tap for another tip
            </button>
          </div>
        </div>
      </motion.section>

      {/* Honest Conditional Account Alerts */}
      {isSignedIn && !emailVerified && (
        <div className="rounded-2xl bg-[#FFF7DB] dark:bg-[#2B2110] border-2 border-[#FCD34D] dark:border-amber-500/40 border-b-[4px] border-b-[#D97706] dark:border-b-amber-600 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3 text-xs sm:text-sm text-[#78350F] dark:text-amber-100">
            <span className="w-9 h-9 rounded-xl bg-[#FDE68A] dark:bg-amber-500/20 inline-flex items-center justify-center shrink-0">
              <MailCheck className="w-5 h-5 text-[#B45309] dark:text-[#FBBF24]" />
            </span>
            <div>
              <div className="font-display font-bold">Verify your email to unlock cloud sync</div>
              <p className="text-xs opacity-90 mt-0.5">
                Your notes, tutor chats, and mock test reports sync across devices once verified.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void onResendVerification()}
            className="px-4 py-2.5 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-extrabold border-b-[4px] border-[#92400E] active:border-b-0 active:translate-y-[3px] transition-all cursor-pointer whitespace-nowrap"
          >
            Resend link
          </button>
        </div>
      )}

      {!isSignedIn && (
        <div className="rounded-2xl bg-white dark:bg-[#131A33] border-2 border-slate-200 dark:border-white/15 border-b-[4px] border-b-slate-300 dark:border-b-[#0A0F20] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs sm:text-sm text-[#374151] dark:text-slate-300">
            <span className="w-9 h-9 rounded-xl bg-[#EFF6FF] dark:bg-[#1E294D] inline-flex items-center justify-center shrink-0">
              <Cloud className="w-5 h-5 text-[#2563EB] dark:text-[#FBBF24]" />
            </span>
            <div>
              <strong className="font-display font-bold text-[#111827] dark:text-white">
                Studying in local browser mode.
              </strong>{' '}
              Sign in to back up your saved notes and mock scores.
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021] text-xs font-extrabold border-b-[4px] border-[#1E40AF] dark:border-[#B45309] active:border-b-0 active:translate-y-[3px] transition-all cursor-pointer whitespace-nowrap"
          >
            Sign in / Sign up
          </button>
        </div>
      )}

      {pendingPaymentsCount > 0 && (
        <div className="rounded-2xl bg-[#EFF6FF] dark:bg-[#152242] border-2 border-[#93C5FD] dark:border-blue-500/40 border-b-[4px] border-b-[#2563EB] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs sm:text-sm text-[#1E3A8A] dark:text-blue-100">
            <Receipt className="w-5 h-5 shrink-0 text-[#2563EB] dark:text-blue-300" />
            <span className="font-medium">
              You have {pendingPaymentsCount} eSewa payment proof awaiting review.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/app/settings')}
            className="px-3.5 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-extrabold border-b-[3px] border-[#1E40AF] active:border-b-0 active:translate-y-[2px] cursor-pointer whitespace-nowrap"
          >
            View settings
          </button>
        </div>
      )}

      {/* Three Vibrant Chunky Tool Cards */}
      <section aria-label="Core learning tools" className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Learning Studio */}
        <motion.div
          whileHover={{ y: -5 }}
          whileTap={{ scale: 0.99 }}
          transition={SPRING_BOUNCE}
          className="rounded-3xl bg-white dark:bg-[#12203E] border-2 border-[#BFDBFE] dark:border-[#1E40AF] border-b-[6px] border-b-[#2563EB] dark:border-b-[#3B82F6] p-5 flex flex-col justify-between gap-5"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#DBEAFE] dark:bg-[#1E3A8A] border-2 border-[#93C5FD] dark:border-[#3B82F6]/40 text-[#1D4ED8] dark:text-[#93C5FD] inline-flex items-center justify-center shrink-0">
                <BookOpen className="w-6 h-6" />
              </div>
              <Mascot id="math" size="sm" />
            </div>
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-extrabold text-[#111827] dark:text-white">
                  Learning Studio
                </h2>
              </div>
              <p className="text-sm text-[#4B5563] dark:text-slate-300 mt-1.5 leading-snug">
                Notes, short revision sheets, flashcards, flowcharts, and mind maps.
              </p>
              <p className="mt-2.5 text-xs font-mono font-semibold text-[#1D4ED8] dark:text-[#93C5FD] tabular-nums">
                {studioItems.length === 0
                  ? 'Ready for your first pack'
                  : `${studioItems.length} saved ${studioItems.length === 1 ? 'pack' : 'packs'}`}
              </p>
            </div>
          </div>

          <motion.button
            type="button"
            whileTap={{ y: 3 }}
            onClick={() => onNavigate('/app/studio')}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-display font-extrabold text-sm border-b-[4px] border-[#1E40AF] active:border-b-0 transition-colors cursor-pointer"
          >
            Make Notes <ArrowRight className="w-4 h-4" />
          </motion.button>
        </motion.div>

        {/* AI Tutor */}
        <motion.div
          whileHover={{ y: -5 }}
          whileTap={{ scale: 0.99 }}
          transition={SPRING_BOUNCE}
          className="rounded-3xl bg-white dark:bg-[#0D261F] border-2 border-[#A7F3D0] dark:border-[#047857] border-b-[6px] border-b-[#059669] dark:border-b-[#10B981] p-5 flex flex-col justify-between gap-5"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#D1FAE5] dark:bg-[#065F46] border-2 border-[#6EE7B7] dark:border-[#10B981]/40 text-[#047857] dark:text-[#6EE7B7] inline-flex items-center justify-center shrink-0">
                <MessageSquare className="w-6 h-6" />
              </div>
              <Mascot id="science" size="sm" />
            </div>
            <div>
              <h2 className="font-display text-xl font-extrabold text-[#111827] dark:text-white">
                AI Tutor
              </h2>
              <p className="text-sm text-[#4B5563] dark:text-slate-300 mt-1.5 leading-snug">
                Hint-first live chat in English and Nepali that helps you think step by step.
              </p>
              <p className="mt-2.5 text-xs font-mono font-semibold text-[#047857] dark:text-[#6EE7B7] tabular-nums">
                {tutorThreads.length === 0
                  ? 'No conversations yet'
                  : `${tutorThreads.length} saved ${tutorThreads.length === 1 ? 'chat' : 'chats'}`}
              </p>
            </div>
          </div>

          <motion.button
            type="button"
            whileTap={{ y: 3 }}
            onClick={() => onNavigate('/app/tutor')}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#059669] hover:bg-[#047857] text-white font-display font-extrabold text-sm border-b-[4px] border-[#065F46] active:border-b-0 transition-colors cursor-pointer"
          >
            Ask Tutor <ArrowRight className="w-4 h-4" />
          </motion.button>
        </motion.div>

        {/* Mock Tests */}
        <motion.div
          whileHover={{ y: -5 }}
          whileTap={{ scale: 0.99 }}
          transition={SPRING_BOUNCE}
          className="rounded-3xl bg-white dark:bg-[#1D1536] border-2 border-[#DDD6FE] dark:border-[#5B21B6] border-b-[6px] border-b-[#7C3AED] dark:border-b-[#8B5CF6] p-5 flex flex-col justify-between gap-5"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#EDE9FE] dark:bg-[#4C1D95] border-2 border-[#C4B5FD] dark:border-[#8B5CF6]/40 text-[#6D28D9] dark:text-[#C4B5FD] inline-flex items-center justify-center shrink-0">
                <ClipboardCheck className="w-6 h-6" />
              </div>
              <Mascot id="english" size="sm" />
            </div>
            <div>
              <h2 className="font-display text-xl font-extrabold text-[#111827] dark:text-white">
                Mock Tests
              </h2>
              <p className="text-sm text-[#4B5563] dark:text-slate-300 mt-1.5 leading-snug">
                Timed practice across MCQ, True/False, short, and long answers.
              </p>
              <p className="mt-2.5 text-xs font-mono font-semibold text-[#6D28D9] dark:text-[#C4B5FD] tabular-nums">
                {mockAttempts.length === 0
                  ? 'Take your first checkup'
                  : `${mockAttempts.length} completed${avgScore !== null ? ` · avg ${avgScore}%` : ''}`}
              </p>
            </div>
          </div>

          <motion.button
            type="button"
            whileTap={{ y: 3 }}
            onClick={() => onNavigate('/app/mock-tests')}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-display font-extrabold text-sm border-b-[4px] border-[#5B21B6] active:border-b-0 transition-colors cursor-pointer"
          >
            Build a Test <ArrowRight className="w-4 h-4" />
          </motion.button>
        </motion.div>
      </section>

      {/* Honest Study Checklist (100% real counts, zero fake XP/streaks) */}
      <section className="rounded-3xl bg-white dark:bg-[#131A33] border-2 border-slate-200 dark:border-white/10 border-b-[6px] border-b-slate-300 dark:border-b-[#080D1C] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-2xl bg-[#FEF3C7] dark:bg-[#3A2B0E] border-2 border-[#FCD34D] dark:border-amber-500/40 inline-flex items-center justify-center text-[#B45309] dark:text-[#FBBF24]">
              <Trophy className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#111827] dark:text-white">
                Your Study Checklist
              </h2>
              <p className="text-xs text-[#6B7280] dark:text-slate-400">
                Real progress across your three core tools on this device
              </p>
            </div>
          </div>

          <span className="font-mono text-xs font-bold tabular-nums px-3 py-1.5 rounded-xl bg-[#ECFDF5] dark:bg-[#0D2E24] text-[#047857] dark:text-[#34D399] border border-[#A7F3D0] dark:border-[#10B981]/30">
            {completedSteps} / {milestones.length} done
          </span>
        </div>

        {/* Playful Chunky Progress Bar */}
        <div
          role="progressbar"
          aria-valuenow={completedSteps}
          aria-valuemin={0}
          aria-valuemax={milestones.length}
          aria-label="Core study tools tried"
          className="h-4 w-full rounded-full bg-slate-100 dark:bg-[#0B1021] border-2 border-slate-200 dark:border-white/10 overflow-hidden p-0.5"
        >
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: Math.max(progressFraction, 0.04) }}
            transition={{ type: 'spring', stiffness: 220, damping: 24 }}
            className="h-full w-full origin-left rounded-full bg-[#10B981]"
            style={{ opacity: completedSteps === 0 ? 0.35 : 1 }}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {milestones.map((step) => (
            <button
              key={step.id}
              type="button"
              onClick={() => onNavigate(step.path)}
              className={`group text-left rounded-2xl border-2 border-b-[4px] p-4 transition-all active:border-b-2 active:translate-y-[2px] flex flex-col justify-between gap-3 cursor-pointer ${
                step.done
                  ? 'bg-[#ECFDF5] dark:bg-[#0C2920] border-[#6EE7B7] dark:border-[#047857] border-b-[#10B981]'
                  : 'bg-[#F8FAFC] dark:bg-[#0B1021] border-slate-200 dark:border-white/10 border-b-slate-300 dark:border-b-white/15 hover:border-[#2563EB] dark:hover:border-[#FBBF24]'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {step.done ? (
                  <CheckCircle2 className="w-5 h-5 text-[#059669] dark:text-[#34D399] shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-5 h-5 text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <div className="font-display font-bold text-sm text-[#111827] dark:text-white leading-snug">
                    {step.title}
                  </div>
                  <div className="text-xs text-[#4B5563] dark:text-slate-400 mt-1 tabular-nums">
                    {step.status}
                  </div>
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1 text-xs font-extrabold ${
                  step.done
                    ? 'text-[#047857] dark:text-[#34D399]'
                    : 'text-[#1D4ED8] dark:text-[#FBBF24]'
                }`}
              >
                {step.actionLabel}
                <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </button>
          ))}
        </div>

        {completedSteps === milestones.length && (
          <div className="rounded-2xl bg-[#ECFDF5] dark:bg-[#0C2920] border border-[#6EE7B7] dark:border-[#047857] px-4 py-3 flex items-center gap-3 text-sm font-bold text-[#065F46] dark:text-[#6EE7B7]">
            <Mascot id="nepali" size="xs" reaction="happy" />
            <span>Nice work — you have used all three core Gyanzy study tools.</span>
          </div>
        )}
      </section>

      {/* Jump Back In (Real Recent Saved Items) */}
      <section className="rounded-3xl bg-white dark:bg-[#131A33] border-2 border-slate-200 dark:border-white/10 border-b-[6px] border-b-slate-300 dark:border-b-[#080D1C] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-extrabold text-[#111827] dark:text-white flex items-center gap-2">
            <Bookmark className="w-5 h-5 text-[#2563EB] dark:text-[#FBBF24]" />
            Jump Back In
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('/app/saved')}
            className="text-xs font-extrabold text-[#1D4ED8] dark:text-[#FBBF24] hover:underline cursor-pointer whitespace-nowrap"
          >
            All saved →
          </button>
        </div>

        {recentItems.length === 0 ? (
          <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#0B1021] border-2 border-dashed border-slate-200 dark:border-white/15 p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
            <Mascot id="math" size="md" reaction="thinking" />
            <div className="space-y-3">
              <div>
                <h3 className="font-display text-base sm:text-lg font-extrabold text-[#111827] dark:text-white">
                  Your study shelf is ready for chapter one
                </h3>
                <p className="text-xs sm:text-sm text-[#4B5563] dark:text-slate-400 mt-1 max-w-md">
                  Saved notes, tutor conversations, and mock test reports appear right here so you can continue anytime.
                </p>
              </div>
              <div className="flex flex-wrap justify-center sm:justify-start gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('/app/studio')}
                  className="px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-extrabold border-b-[4px] border-[#1E40AF] active:border-b-0 active:translate-y-[3px] transition-all cursor-pointer"
                >
                  Create first notes
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/app/mock-tests')}
                  className="px-4 py-2.5 rounded-xl bg-white dark:bg-[#131A33] text-[#111827] dark:text-white text-xs font-extrabold border-2 border-slate-200 dark:border-white/15 border-b-[4px] border-b-slate-300 dark:border-b-white/10 active:border-b-2 active:translate-y-[2px] transition-all cursor-pointer"
                >
                  Try a quick quiz
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {recentItems.map((item) => {
              const Icon =
                item.kind === 'studio'
                  ? BookOpen
                  : item.kind === 'tutor'
                    ? MessageSquare
                    : ClipboardCheck;
              const iconStyle =
                item.kind === 'studio'
                  ? 'bg-[#DBEAFE] text-[#1D4ED8] dark:bg-[#1E3A8A] dark:text-[#93C5FD]'
                  : item.kind === 'tutor'
                    ? 'bg-[#D1FAE5] text-[#047857] dark:bg-[#065F46] dark:text-[#6EE7B7]'
                    : 'bg-[#EDE9FE] text-[#6D28D9] dark:bg-[#4C1D95] dark:text-[#C4B5FD]';

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.path)}
                  className="group text-left rounded-2xl bg-[#F8FAFC] dark:bg-[#0B1021] border-2 border-slate-200 dark:border-white/10 border-b-[4px] border-b-slate-300 dark:border-b-white/15 hover:border-[#2563EB] dark:hover:border-[#FBBF24] active:border-b-2 active:translate-y-[2px] p-4 flex items-center justify-between gap-3 transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-10 h-10 rounded-xl inline-flex items-center justify-center shrink-0 ${iconStyle}`}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <div className="font-display font-bold text-sm text-[#111827] dark:text-white truncate">
                        {item.title}
                      </div>
                      <div className="text-xs text-[#6B7280] dark:text-slate-400 truncate mt-0.5">
                        {item.meta}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {item.badge && (
                      <span className="font-mono text-xs font-extrabold tabular-nums px-2.5 py-1 rounded-lg bg-[#EDE9FE] dark:bg-[#4C1D95]/60 text-[#5B21B6] dark:text-[#DDD6FE]">
                        {item.badge}
                      </span>
                    )}
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#1D4ED8] dark:group-hover:text-[#FBBF24] group-hover:translate-x-0.5 transition-all" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
