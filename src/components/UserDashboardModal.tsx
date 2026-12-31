import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BookMarked,
  Check,
  CheckCircle2,
  Cloud,
  CloudOff,
  Coins,
  Edit3,
  FileCheck2,
  Flame,
  GraduationCap,
  Layers,
  Lightbulb,
  Lock,
  LogOut,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Timer,
  Trophy,
  WifiOff,
  X,
} from 'lucide-react';
import { GradeBand, ProgressState } from '../types/study';
import { AccountRole } from './AuthModal';
import { Mascot } from './Mascot';

interface UserDashboardModalProps {
  open: boolean;
  onClose: () => void;
  user: {
    displayName: string | null;
    email: string | null;
    emailVerified: boolean;
    photoURL?: string | null;
  } | null;
  role: AccountRole;
  onChangeRole: (role: AccountRole) => void;
  gradeBand: GradeBand;
  onChangeGradeBand: (band: GradeBand) => void;
  progress: ProgressState;
  practicedSureShotCount: number;
  proPlanName: string | null;
  isPro: boolean;
  cloudStatus: 'local' | 'syncing' | 'synced' | 'error';
  lastSyncedLabel: string | null;
  onManualSync: () => void;
  onUpdateDisplayName: (nextName: string) => Promise<void>;
  onResendVerification: () => Promise<void>;
  onToggleFocusLock: () => void;
  onToggleOffline: () => void;
  onNavigateTool: (target: 'tutor' | 'checker' | 'mocks' | 'packs' | 'explorers' | 'parent' | 'timer' | 'upgrade') => void;
  onSignIn: (mode: 'signin' | 'signup') => void;
  onSignOut: () => void;
}

export function UserDashboardModal({
  open,
  onClose,
  user,
  role,
  onChangeRole,
  gradeBand,
  onChangeGradeBand,
  progress,
  practicedSureShotCount,
  proPlanName,
  isPro,
  cloudStatus,
  lastSyncedLabel,
  onManualSync,
  onUpdateDisplayName,
  onResendVerification,
  onToggleFocusLock,
  onToggleOffline,
  onNavigateTool,
  onSignIn,
  onSignOut,
}: UserDashboardModalProps) {
  const [tab, setTab] = useState<'overview' | 'progress' | 'account'>('overview');
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(user?.displayName || '');
  const [savingName, setSavingName] = useState(false);
  const [verifySent, setVerifySent] = useState(false);
  const [verifyBusy, setVerifyBusy] = useState(false);

  useEffect(() => {
    setDraftName(user?.displayName || '');
    setEditingName(false);
  }, [user?.displayName, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const activeName =
    user?.displayName || user?.email?.split('@')[0] || 'Study Sathi Learner';
  const initials = activeName
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const pendingMistakes = progress.mistakeVault.filter((m) => !m.mastered);
  const rewardPct = Math.min(
    100,
    Math.round((progress.streakDays / Math.max(1, progress.rewardGoal.targetStreakDays)) * 100),
  );

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftName.trim() || !user) return;
    setSavingName(true);
    try {
      await onUpdateDisplayName(draftName.trim());
      setEditingName(false);
    } finally {
      setSavingName(false);
    }
  };

  const handleSendVerify = async () => {
    setVerifyBusy(true);
    try {
      await onResendVerification();
      setVerifySent(true);
    } finally {
      setVerifyBusy(false);
    }
  };

  const jump = (target: Parameters<UserDashboardModalProps['onNavigateTool']>[0]) => {
    onClose();
    onNavigateTool(target);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#0B1021]/70 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dashboard-modal-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-[960px] max-h-[92vh] overflow-y-auto rounded-[28px] bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200 dark:border-white/10 shadow-[0_32px_90px_rgba(11,16,33,0.45)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Dark Hero Profile Header */}
            <div className="bg-[#11141C] dark:bg-[#131A33] text-white p-6 sm:p-7 border-b border-white/10 relative overflow-hidden">
              <div className="absolute -top-20 -right-16 w-72 h-72 rounded-full bg-[#2563EB]/20 blur-3xl pointer-events-none" />
              <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  {user?.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={activeName}
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 rounded-2xl object-cover border-2 border-[#FBBF24]/50 shrink-0"
                    />
                  ) : (
                    <div
                      className="w-14 h-14 rounded-2xl bg-[#F4F3EE] overflow-hidden border-2 border-[#FBBF24]/50 shrink-0 shadow-sm"
                      aria-label={initials || 'Study Sathi'}
                    >
                      <img
                        src="/assets/aistudio/image_5b3e3bce_9112a767.jpg"
                        alt="Study Sathi logo"
                        className="w-full h-full object-contain bg-white p-1"
                      />
                    </div>
                  )}

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {editingName && user ? (
                        <form onSubmit={(e) => void handleSaveName(e)} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={draftName}
                            onChange={(e) => setDraftName(e.target.value)}
                            maxLength={80}
                            autoFocus
                            className="px-2.5 py-1 text-sm font-bold rounded-lg bg-white/10 border border-white/25 text-white focus:outline-none focus:ring-2 focus:ring-[#FBBF24]"
                          />
                          <button
                            type="submit"
                            disabled={savingName}
                            className="p-1.5 rounded-lg bg-[#10B981] text-[#0B1021] cursor-pointer"
                            aria-label="Save display name"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </form>
                      ) : (
                        <>
                          <h2
                            id="dashboard-modal-title"
                            className="font-display text-xl sm:text-2xl font-extrabold tracking-tight truncate"
                          >
                            {activeName}
                          </h2>
                          {user && (
                            <button
                              type="button"
                              onClick={() => setEditingName(true)}
                              aria-label="Edit display name"
                              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </>
                      )}
                      <span
                        className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-md ${
                          isPro
                            ? 'bg-[#10B981]/20 text-[#6EE7B7] border border-[#10B981]/30'
                            : 'bg-white/10 text-[#FBBF24] border border-white/15'
                        }`}
                      >
                        {isPro ? `PRO · ${proPlanName || 'Active'}` : 'Starter Free'}
                      </span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300">
                      <span className="truncate">{user?.email || 'Local device mode · not signed in'}</span>
                      <span className="text-slate-500">·</span>
                      <span className="capitalize">{role} view</span>
                      <span className="text-slate-500">·</span>
                      <span className="inline-flex items-center gap-1">
                        {user ? (
                          <Cloud className="w-3.5 h-3.5 text-[#10B981]" />
                        ) : (
                          <CloudOff className="w-3.5 h-3.5 text-slate-400" />
                        )}
                        {user
                          ? cloudStatus === 'syncing'
                            ? 'Syncing…'
                            : cloudStatus === 'synced'
                              ? lastSyncedLabel || 'Synced'
                              : cloudStatus === 'error'
                                ? 'Sync retry needed'
                                : 'Connected'
                          : 'Local only'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {user && (
                    <button
                      type="button"
                      onClick={onManualSync}
                      disabled={cloudStatus === 'syncing'}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${cloudStatus === 'syncing' ? 'animate-spin' : ''}`} />
                      Sync
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close dashboard"
                    className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Navigation Tabs */}
              <div className="relative z-10 mt-6 flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center p-1 rounded-2xl bg-white/[0.07] border border-white/10 text-xs font-semibold">
                  {(
                    [
                      { id: 'overview', label: 'Overview' },
                      { id: 'progress', label: 'Progress & Vault' },
                      { id: 'account', label: 'Account & Controls' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTab(t.id)}
                      className={`px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                        tab === t.id
                          ? 'bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] shadow-sm'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {!user && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSignIn('signin');
                      }}
                      className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold cursor-pointer"
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSignIn('signup');
                      }}
                      className="px-3.5 py-2 rounded-xl bg-[#FBBF24] text-[#0B1021] text-xs font-bold cursor-pointer"
                    >
                      Sign Up Free
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Body */}
            <div className="p-6 sm:p-7 space-y-6">
              {/* Unverified Email Banner */}
              {user && !user.emailVerified && (
                <div className="rounded-2xl bg-[#FEF3C7] dark:bg-[#2E2410] border border-[#FDE68A] dark:border-[#FBBF24]/35 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-3 text-xs text-[#78350F] dark:text-amber-100">
                    <MailCheck className="w-5 h-5 text-[#D97706] dark:text-[#FBBF24] shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold">Verify your email to enable Firestore cloud backup</div>
                      <p className="mt-0.5 opacity-90">
                        We sent a verification link to {user.email}. Click it, then refresh to sync progress across devices.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={verifyBusy || verifySent}
                    onClick={() => void handleSendVerify()}
                    className="px-3.5 py-2 rounded-xl bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    {verifySent ? 'Verification Sent ✓' : verifyBusy ? 'Sending…' : 'Resend Link'}
                  </button>
                </div>
              )}

              {/* Tab 1: Overview */}
              {tab === 'overview' && (
                <div className="space-y-6">
                  {/* 4 KPI Cards */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-4">
                      <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-slate-400">
                        <span>Total XP</span>
                        <Trophy className="w-4 h-4 text-[#2563EB] dark:text-[#FBBF24]" />
                      </div>
                      <div className="mt-2 font-display text-2xl font-extrabold tabular-nums text-[#111827] dark:text-white">
                        {progress.xp.toLocaleString()}
                      </div>
                      <div className="text-[11px] text-[#059669] dark:text-[#10B981] mt-0.5">
                        {progress.doubtsSolved} doubts solved
                      </div>
                    </div>

                    <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-4">
                      <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-slate-400">
                        <span>Study Streak</span>
                        <Flame className="w-4 h-4 text-[#EF4444] dark:text-[#FBBF24]" />
                      </div>
                      <div className="mt-2 font-display text-2xl font-extrabold tabular-nums text-[#111827] dark:text-white">
                        {progress.streakDays} <span className="text-sm font-medium text-[#6B7280]">days</span>
                      </div>
                      <div className="text-[11px] text-[#4B5563] dark:text-slate-300 mt-0.5">
                        Goal: {progress.rewardGoal.targetStreakDays} days
                      </div>
                    </div>

                    <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-4">
                      <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-slate-400">
                        <span>Study Coins</span>
                        <Coins className="w-4 h-4 text-[#D97706] dark:text-[#FBBF24]" />
                      </div>
                      <div className="mt-2 font-display text-2xl font-extrabold tabular-nums text-[#111827] dark:text-white">
                        {progress.coins}
                      </div>
                      <div className="text-[11px] text-[#4B5563] dark:text-slate-300 mt-0.5">
                        Earned from quizzes
                      </div>
                    </div>

                    <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-4">
                      <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-slate-400">
                        <span>Quizzes Done</span>
                        <CheckCircle2 className="w-4 h-4 text-[#059669] dark:text-[#10B981]" />
                      </div>
                      <div className="mt-2 font-display text-2xl font-extrabold tabular-nums text-[#111827] dark:text-white">
                        {progress.completedQuizzes}
                      </div>
                      <div className="text-[11px] text-[#4B5563] dark:text-slate-300 mt-0.5">
                        {practicedSureShotCount} sure-shots done
                      </div>
                    </div>
                  </div>

                  {/* Active Grade Band + Reward Jar Progress */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 text-xs font-bold text-[#111827] dark:text-white">
                          <GraduationCap className="w-4 h-4 text-[#2563EB] dark:text-[#FBBF24]" />
                          Active Curriculum Band
                        </span>
                        <span className="text-[11px] font-mono text-[#6B7280] dark:text-slate-400">
                          CDC &amp; NEB
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {(
                          [
                            { id: '1-5', label: 'Class 1–5', sub: 'Primary' },
                            { id: '6-8', label: 'Class 6–8', sub: 'BLE' },
                            { id: '9-10', label: 'Class 9–10', sub: 'SEE' },
                            { id: '11-12', label: 'Class 11–12', sub: 'NEB' },
                          ] as { id: GradeBand; label: string; sub: string }[]
                        ).map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => onChangeGradeBand(b.id)}
                            className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                              gradeBand === b.id
                                ? 'bg-[#EFF6FF] dark:bg-[#1E294D] border-[#2563EB] dark:border-[#FBBF24]'
                                : 'border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5'
                            }`}
                          >
                            <div className="text-xs font-bold text-[#111827] dark:text-white">{b.label}</div>
                            <div className="text-[11px] text-[#6B7280] dark:text-slate-400">{b.sub}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="lg:col-span-5 rounded-2xl bg-[#FFF8EB] dark:bg-[#241E14] border border-[#F5E1B8] dark:border-[#FBBF24]/25 p-5 flex flex-col justify-between gap-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[11px] font-semibold text-[#92400E] dark:text-[#FBBF24]">
                            Family Reward Goal
                          </div>
                          <div className="text-sm font-bold text-[#111827] dark:text-white mt-0.5">
                            {progress.rewardGoal.title}
                          </div>
                        </div>
                        <Mascot id="coach" size="xs" reaction="happy" />
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-[11px] font-mono text-[#78350F] dark:text-amber-200">
                          <span>{progress.streakDays} / {progress.rewardGoal.targetStreakDays} days</span>
                          <span>{rewardPct}%</span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-[#F5E1B8] dark:bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#D97706] dark:bg-[#FBBF24] transition-all"
                            style={{ width: `${rewardPct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Quick Launch Studio Grid */}
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#6B7280] dark:text-slate-400 mb-3">
                      Quick Launch Study Tools
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {[
                        {
                          id: 'tutor' as const,
                          title: 'Hint-First AI Tutor',
                          desc: 'Step-by-step EN + नेपाली homework coaching',
                          icon: Lightbulb,
                          tone: 'text-[#2563EB] dark:text-[#60A5FA]',
                        },
                        {
                          id: 'checker' as const,
                          title: 'Answer Sheet Checker',
                          desc: 'BLE, SEE & NEB rubric step grading',
                          icon: FileCheck2,
                          tone: 'text-[#059669] dark:text-[#10B981]',
                        },
                        {
                          id: 'packs' as const,
                          title: 'Flashcards & Vault',
                          desc: `${pendingMistakes.length} mistake cards due to clear`,
                          icon: Layers,
                          tone: 'text-[#D97706] dark:text-[#FBBF24]',
                        },
                        {
                          id: 'timer' as const,
                          title: 'Focus Sprint Timer',
                          desc: 'Live Study Pulse synced to parent view',
                          icon: Timer,
                          tone: 'text-[#7C3AED] dark:text-[#A78BFA]',
                        },
                        {
                          id: 'mocks' as const,
                          title: 'Timed Mock Exam',
                          desc: 'Practice curated or AI-generated quizzes',
                          icon: Sparkles,
                          tone: 'text-[#DC2626] dark:text-[#F87171]',
                        },
                        {
                          id: 'parent' as const,
                          title: 'Parent Center',
                          desc: 'Heatmap, Focus Lock & WhatsApp proof',
                          icon: ShieldCheck,
                          tone: 'text-[#059669] dark:text-[#10B981]',
                        },
                      ].map((tool) => {
                        const Icon = tool.icon;
                        return (
                          <button
                            key={tool.id}
                            type="button"
                            onClick={() => jump(tool.id)}
                            className="group text-left rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-4 hover:border-[#2563EB] dark:hover:border-[#FBBF24] transition-all cursor-pointer flex items-start justify-between gap-3"
                          >
                            <div className="space-y-1">
                              <Icon className={`w-5 h-5 ${tool.tone}`} />
                              <div className="text-sm font-bold text-[#111827] dark:text-white pt-1">
                                {tool.title}
                              </div>
                              <div className="text-xs text-[#6B7280] dark:text-slate-400">
                                {tool.desc}
                              </div>
                            </div>
                            <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-[#2563EB] dark:group-hover:text-[#FBBF24] transition-transform group-hover:translate-x-0.5 shrink-0 mt-1" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: Progress & Vault */}
              {tab === 'progress' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-sm font-bold text-[#111827] dark:text-white">
                        <BookMarked className="w-4 h-4 text-[#DC2626] dark:text-red-400" />
                        Pending Mistake Vault ({pendingMistakes.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => jump('packs')}
                        className="text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24] hover:underline cursor-pointer"
                      >
                        Practice Vault →
                      </button>
                    </div>

                    {pendingMistakes.length === 0 ? (
                      <div className="rounded-xl bg-[#ECFDF5] dark:bg-[#0F2A24] p-4 text-xs text-[#047857] dark:text-[#6EE7B7]">
                        All clear! No pending mistakes in your vault right now.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {pendingMistakes.slice(0, 4).map((m) => (
                          <div
                            key={m.id}
                            className="rounded-xl bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200 dark:border-white/10 p-3.5"
                          >
                            <div className="flex justify-between text-[11px] text-[#6B7280] dark:text-slate-400">
                              <span>{m.subject}</span>
                              <span>{m.nextReviewLabel}</span>
                            </div>
                            <div className="text-xs font-semibold text-[#111827] dark:text-white mt-1">
                              {m.question}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 space-y-4">
                    <h3 className="text-sm font-bold text-[#111827] dark:text-white">
                      Mastery Snapshot
                    </h3>
                    <div className="space-y-3 text-xs">
                      <div className="flex items-center justify-between p-3 rounded-xl bg-[#F8F9FA] dark:bg-[#0B1021]">
                        <span className="text-[#4B5563] dark:text-slate-300">Flashcards Mastered</span>
                        <span className="font-mono font-bold text-[#059669] dark:text-[#10B981]">
                          {progress.masteredFlashcards.length}
                        </span>
                      </div>
                      <div className="flex items-center justify-between p-3 rounded-xl bg-[#F8F9FA] dark:bg-[#0B1021]">
                        <span className="text-[#4B5563] dark:text-slate-300">Sure-Shot Questions Done</span>
                        <span className="font-mono font-bold text-[#2563EB] dark:text-[#FBBF24]">
                          {practicedSureShotCount}
                        </span>
                      </div>
                      <div className="flex items-center justify-between p-3 rounded-xl bg-[#F8F9FA] dark:bg-[#0B1021]">
                        <span className="text-[#4B5563] dark:text-slate-300">Chapters Practiced</span>
                        <span className="font-mono font-bold text-[#111827] dark:text-white">
                          {progress.chaptersPracticed.length}
                        </span>
                      </div>
                    </div>

                    {progress.chaptersPracticed.length > 0 && (
                      <div>
                        <div className="text-[11px] font-semibold text-[#6B7280] dark:text-slate-400 mb-2">
                          Recent Topics
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {progress.chaptersPracticed.slice(-6).map((ch) => (
                            <span
                              key={ch}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/[0.08] text-[11px] font-medium text-[#374151] dark:text-slate-200"
                            >
                              {ch}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 3: Account & Controls */}
              {tab === 'account' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 space-y-4">
                    <h3 className="text-sm font-bold text-[#111827] dark:text-white">
                      Dashboard Role Preference
                    </h3>
                    <div className="grid grid-cols-3 gap-2">
                      {(['student', 'parent', 'teacher'] as AccountRole[]).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => onChangeRole(r)}
                          className={`py-2 px-2 rounded-xl border text-xs font-semibold capitalize cursor-pointer ${
                            role === r
                              ? 'bg-[#EFF6FF] dark:bg-[#1E294D] border-[#2563EB] dark:border-[#FBBF24] text-[#1D4ED8] dark:text-[#FBBF24]'
                              : 'border-slate-200 dark:border-white/15 text-[#4B5563] dark:text-slate-300'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-white/10">
                      <button
                        type="button"
                        onClick={onToggleFocusLock}
                        className="w-full flex items-center justify-between p-3 rounded-xl bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200 dark:border-white/10 text-xs font-semibold text-[#111827] dark:text-white cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Lock className="w-4 h-4 text-[#059669] dark:text-[#10B981]" />
                          Evening Focus Lock ({progress.focusLock.startTime}–{progress.focusLock.endTime})
                        </span>
                        <span className={progress.focusLock.enabled ? 'text-[#059669] dark:text-[#10B981]' : 'text-slate-400'}>
                          {progress.focusLock.enabled ? 'ON' : 'OFF'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={onToggleOffline}
                        className="w-full flex items-center justify-between p-3 rounded-xl bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200 dark:border-white/10 text-xs font-semibold text-[#111827] dark:text-white cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2">
                          <WifiOff className="w-4 h-4 text-[#2563EB] dark:text-[#FBBF24]" />
                          Offline Bus Cache
                        </span>
                        <span className={progress.offlineEnabled ? 'text-[#059669] dark:text-[#10B981]' : 'text-slate-400'}>
                          {progress.offlineEnabled ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <h3 className="text-sm font-bold text-[#111827] dark:text-white">
                        Plan &amp; Session
                      </h3>
                      <div className="rounded-xl bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200 dark:border-white/10 p-4 space-y-1">
                        <div className="text-xs font-bold text-[#111827] dark:text-white">
                          {isPro ? `${proPlanName || 'Pro'} Plan Active` : 'Free Forever Plan'}
                        </div>
                        <p className="text-[11px] text-[#6B7280] dark:text-slate-400">
                          {isPro
                            ? 'Expanded allowances unlocked across Study Sathi learning tools.'
                            : 'No credit card required. Upgrade anytime from NPR 299/mo via eSewa QR.'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => jump('upgrade')}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021] text-xs font-bold cursor-pointer"
                      >
                        {isPro ? 'Manage Plan' : 'Upgrade / View Plans'}
                      </button>

                      {user ? (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSignOut();
                          }}
                          className="inline-flex items-center gap-1.5 py-2.5 px-4 rounded-xl border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-300 text-xs font-semibold hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          Sign Out
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSignIn('signin');
                          }}
                          className="py-2.5 px-4 rounded-xl border border-slate-200 dark:border-white/15 text-[#111827] dark:text-white text-xs font-semibold cursor-pointer"
                        >
                          Sign In
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
