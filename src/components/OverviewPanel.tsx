import {
  ArrowRight,
  BookMarked,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Flame,
  Lightbulb,
  MailCheck,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { GradeBand, MistakeItem } from '../types/study';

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
  xp: number;
  doubtsSolved: number;
  completedQuizzes: number;
  streakDays: number;
  mistakeVault: MistakeItem[];
  masteredFlashcardsCount: number;
  practicedSureShotCount: number;
  quizHistory: QuizAttempt[];
  activityLog: ActivityEvent[];
  pendingPaymentsCount: number;
  tasks?: { id: string; title: string; subject: string; dueDate: string; completed: boolean }[];
  onResendVerification: () => Promise<void>;
  onNavigateTab: (tab: 'tutor' | 'checker' | 'packs' | 'mocks' | 'vault' | 'league' | 'settings' | 'flashcards' | 'calendar' | 'mistake-vault') => void;
  onOpenFocusTimer: () => void;
  onOpenAuth: () => void;
}

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function OverviewPanel({
  userName,
  isSignedIn,
  emailVerified,
  gradeBand,
  xp,
  doubtsSolved,
  completedQuizzes,
  streakDays,
  mistakeVault,
  masteredFlashcardsCount,
  practicedSureShotCount,
  quizHistory,
  activityLog,
  pendingPaymentsCount,
  tasks = [],
  onResendVerification,
  onNavigateTab,
  onOpenFocusTimer,
  onOpenAuth,
}: OverviewPanelProps) {
  const pendingMistakes = mistakeVault.filter((m) => !m.mastered);
  const recentQuizzes = quizHistory.slice(-7);
  const avgQuizScore =
    quizHistory.length > 0
      ? Math.round(quizHistory.reduce((sum, q) => sum + q.scorePercent, 0) / quizHistory.length)
      : 0;
  const openTasks = tasks
    .filter((t) => !t.completed)
    .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
            Welcome back, {userName}
          </h1>
          <p className="text-sm text-[#6B7280] dark:text-slate-400 mt-1">
            Class {gradeBand} workspace · {isSignedIn ? 'Synced to your account' : 'Local browser workspace'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenFocusTimer}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-xs font-semibold text-[#111827] dark:text-white hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer whitespace-nowrap"
          >
            <Clock className="w-3.5 h-3.5" />
            Focus Timer
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('tutor')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Lightbulb className="w-3.5 h-3.5" />
            Ask AI Tutor
          </button>
        </div>
      </div>

      {/* Real Action Banners */}
      {isSignedIn && !emailVerified && (
        <div className="rounded-xl bg-amber-50 dark:bg-[#2B2110] border border-amber-200 dark:border-amber-500/30 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3 text-xs text-amber-900 dark:text-amber-100">
            <MailCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-[#FBBF24]" />
            <div>
              <div className="font-semibold">Email verification required for cloud writes</div>
              <p className="opacity-85 mt-0.5">
                Firestore rules allow saving your profile, mistakes, and leaderboard scores after your email is verified.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void onResendVerification()}
            className="px-3.5 py-2 rounded-lg bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Resend Email
          </button>
        </div>
      )}

      {!isSignedIn && (
        <div className="rounded-xl bg-slate-100 dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#374151] dark:text-slate-300">
            <strong className="text-[#111827] dark:text-white">Local mode active.</strong> Sign in to save your real progress, mistake vault, and quiz history to Firestore across devices.
          </div>
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-3.5 py-2 rounded-lg bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Sign In / Sign Up
          </button>
        </div>
      )}

      {pendingPaymentsCount > 0 && (
        <div className="rounded-xl bg-blue-50 dark:bg-[#152242] border border-blue-200 dark:border-blue-500/30 p-3.5 text-xs text-blue-900 dark:text-blue-100 flex items-center justify-between gap-3">
          <span>You have {pendingPaymentsCount} eSewa payment proof awaiting admin verification.</span>
          <button
            type="button"
            onClick={() => onNavigateTab('settings')}
            className="font-semibold underline cursor-pointer whitespace-nowrap"
          >
            View Billing
          </button>
        </div>
      )}

      {/* 4 Real KPI Cards (all start at 0 until earned) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
          <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-slate-400">
            <span>Total XP</span>
            <Trophy className="w-4 h-4 text-[#2563EB] dark:text-[#FBBF24]" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold tabular-nums text-[#111827] dark:text-white">
            {xp.toLocaleString()}
          </div>
          <div className="text-[11px] text-[#6B7280] dark:text-slate-400 mt-1">
            {masteredFlashcardsCount} flashcards mastered
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
          <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-slate-400">
            <span>Doubts Solved</span>
            <Lightbulb className="w-4 h-4 text-[#059669] dark:text-[#10B981]" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold tabular-nums text-[#111827] dark:text-white">
            {doubtsSolved}
          </div>
          <div className="text-[11px] text-[#6B7280] dark:text-slate-400 mt-1">
            {practicedSureShotCount} exam questions done
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
          <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-slate-400">
            <span>Quizzes Taken</span>
            <ClipboardCheck className="w-4 h-4 text-[#7C3AED] dark:text-[#A78BFA]" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold tabular-nums text-[#111827] dark:text-white">
            {completedQuizzes}
          </div>
          <div className="text-[11px] text-[#6B7280] dark:text-slate-400 mt-1">
            {quizHistory.length > 0 ? `Avg score: ${avgQuizScore}%` : 'No scores recorded yet'}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
          <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-slate-400">
            <span>Active Streak</span>
            <Flame className="w-4 h-4 text-[#DC2626] dark:text-[#F87171]" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold tabular-nums text-[#111827] dark:text-white">
            {streakDays} <span className="text-sm font-normal text-[#6B7280] dark:text-slate-400">days</span>
          </div>
          <div className="text-[11px] text-[#6B7280] dark:text-slate-400 mt-1">
            {pendingMistakes.length} pending mistakes
          </div>
        </div>
      </div>

      {/* Main Grid: Real Quiz Score Chart + Real Activity History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Quiz Score History Chart */}
        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
                Quiz Score History
              </h2>
              <p className="text-xs text-[#6B7280] dark:text-slate-400 mt-0.5">
                Calculated strictly from quizzes you actually complete.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('mocks')}
              className="text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24] hover:underline cursor-pointer whitespace-nowrap"
            >
              Take Quiz →
            </button>
          </div>

          {recentQuizzes.length === 0 ? (
            <div className="flex-1 min-h-[200px] rounded-xl border border-dashed border-slate-200 dark:border-white/15 flex flex-col items-center justify-center text-center p-6 gap-2">
              <Sparkles className="w-5 h-5 text-[#9CA3AF]" />
              <div className="text-sm font-semibold text-[#111827] dark:text-white">
                No quiz data yet
              </div>
              <p className="text-xs text-[#6B7280] dark:text-slate-400 max-w-xs">
                Complete your first mock quiz to see your real score trend plotted here.
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab('mocks')}
                className="mt-2 px-4 py-2 rounded-lg bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer"
              >
                Start First Quiz
              </button>
            </div>
          ) : (
            <div className="h-[220px] flex items-end gap-3 pt-6 px-2 border-b border-slate-100 dark:border-white/10">
              {recentQuizzes.map((attempt) => {
                const barHeight = Math.max(8, attempt.scorePercent);
                const barColor =
                  attempt.scorePercent >= 80
                    ? 'bg-[#059669] dark:bg-[#10B981]'
                    : attempt.scorePercent >= 50
                      ? 'bg-[#2563EB] dark:bg-[#FBBF24]'
                      : 'bg-[#DC2626] dark:bg-red-400';
                return (
                  <div
                    key={attempt.id}
                    className="flex-1 flex flex-col items-center justify-end h-full gap-1.5 min-w-0"
                    title={`${attempt.topic}: ${attempt.scorePercent}%`}
                  >
                    <span className="font-mono tabular-nums text-[11px] font-semibold text-[#111827] dark:text-white">
                      {attempt.scorePercent}%
                    </span>
                    <div className="w-full max-w-[54px] flex-1 flex items-end">
                      <div
                        className={`w-full rounded-t-lg transition-all ${barColor}`}
                        style={{ height: `${barHeight}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-[#6B7280] dark:text-slate-400 truncate max-w-full pb-2">
                      {attempt.topic}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Real Activity Log */}
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
              Recent Activity
            </h2>
            <span className="font-mono text-[11px] text-[#6B7280] dark:text-slate-400">
              {activityLog.length} events
            </span>
          </div>

          {activityLog.length === 0 ? (
            <div className="flex-1 min-h-[200px] rounded-xl border border-dashed border-slate-200 dark:border-white/15 flex flex-col items-center justify-center text-center p-6 gap-1.5">
              <div className="text-sm font-semibold text-[#111827] dark:text-white">
                No activity yet
              </div>
              <p className="text-xs text-[#6B7280] dark:text-slate-400 max-w-xs">
                Your real tutor queries, quiz submissions, and saved mistakes appear here automatically.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/5 overflow-y-auto max-h-[260px]">
              {activityLog.slice(0, 8).map((evt) => (
                <div key={evt.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#111827] dark:text-white truncate">
                      {evt.title}
                    </div>
                    <div className="text-[11px] text-[#6B7280] dark:text-slate-400 truncate mt-0.5">
                      {evt.detail}
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-[#9CA3AF] whitespace-nowrap shrink-0 mt-0.5">
                    {formatRelativeTime(evt.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Grid: Pending Mistake Vault + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 font-display text-base font-bold text-[#111827] dark:text-white">
              <BookMarked className="w-4 h-4 text-[#DC2626] dark:text-red-400" />
              Mistake Vault ({pendingMistakes.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('packs')}
              className="text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24] hover:underline cursor-pointer"
            >
              Open Packs →
            </button>
          </div>

          {pendingMistakes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-white/15 py-7 px-4 text-center text-xs text-[#6B7280] dark:text-slate-400 flex flex-col items-center gap-1.5">
              <CheckCircle2 className="w-5 h-5 text-[#059669] dark:text-[#10B981]" />
              <span>No pending mistakes saved yet. Wrong quiz answers are automatically logged here.</span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {pendingMistakes.slice(0, 3).map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200/80 dark:border-white/10 p-3.5"
                >
                  <div className="flex items-center justify-between text-[11px] text-[#6B7280] dark:text-slate-400">
                    <span>{m.subject}</span>
                    <span>{m.nextReviewLabel}</span>
                  </div>
                  <div className="text-xs font-semibold text-[#111827] dark:text-white mt-1 line-clamp-2">
                    {m.question}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
              Today’s Learning Plan &amp; Deadlines
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('calendar')}
              className="text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24] hover:underline cursor-pointer"
            >
              Open Calendar →
            </button>
          </div>
          {openTasks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-white/15 py-7 px-4 text-center text-xs text-[#6B7280] dark:text-slate-400 space-y-2">
              <p>No upcoming deadlines or study tasks scheduled yet.</p>
              <button
                type="button"
                onClick={() => onNavigateTab('calendar')}
                className="px-3.5 py-2 rounded-lg bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] font-semibold cursor-pointer"
              >
                Add First Task
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {openTasks.slice(0, 4).map((t) => (
                <div key={t.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-[#111827] dark:text-white truncate">{t.title}</div>
                    <div className="text-[11px] text-[#6B7280] dark:text-slate-400">{t.subject}</div>
                  </div>
                  <span className="font-mono text-[11px] text-[#6B7280] dark:text-slate-400 whitespace-nowrap shrink-0">
                    {t.dueDate || 'No date'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Continue Learning & Quick Access */}
      <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
          Continue Learning
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            { id: 'tutor' as const, label: 'AI Tutor', desc: 'Hint-first EN / Nepali help' },
            { id: 'packs' as const, label: 'Study Packs', desc: 'Chapter notes & offline mode' },
            { id: 'flashcards' as const, label: 'Flashcards', desc: 'Quick recall practice' },
            { id: 'mocks' as const, label: 'Mock Exams', desc: 'Timed BLE, SEE & NEB tests' },
            { id: 'mistake-vault' as const, label: 'Mistake Vault', desc: 'Review wrong answers' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigateTab(item.id)}
              className="group text-left rounded-xl bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200/80 dark:border-white/10 hover:border-[#2563EB] dark:hover:border-[#FBBF24] p-3.5 transition-colors cursor-pointer flex items-start justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#111827] dark:text-white">{item.label}</div>
                <div className="text-[11px] text-[#6B7280] dark:text-slate-400 mt-0.5">{item.desc}</div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#2563EB] dark:group-hover:text-[#FBBF24] shrink-0 mt-0.5" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
