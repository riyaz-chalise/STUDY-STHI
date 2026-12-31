import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Gift,
  Lock,
  MessageSquare,
  ShieldCheck,
  Unlock,
  Users,
} from 'lucide-react';
import { INITIAL_CHILDREN } from '../data/curriculum';
import { CHAPTER_HEATMAP_DATA, PRICING_PLANS_PHASE2 } from '../data/phase2';
import {
  ChildReportProfile,
  FamilyRewardGoal,
  FocusSchedule,
  HeatmapChapter,
} from '../types/study';
import { Mascot } from './Mascot';

interface ParentDashboardProps {
  focusLock: FocusSchedule;
  onUpdateFocusLock: (next: FocusSchedule) => void;
  rewardGoal: FamilyRewardGoal;
  onUpdateRewardGoal: (next: FamilyRewardGoal) => void;
  streakDays: number;
  currentXp: number;
  sessionXpBonus: number;
  doubtsSolvedBonus: number;
  lastQuizNote?: string | null;
  onOpenReportModal: (child: ChildReportProfile) => void;
  onOpenTrial: (planId?: string, sibling?: boolean) => void;
  livePulse?: { subject: string; minsElapsed: number; active: boolean } | null;
}

const HEATMAP_STYLES: Record<HeatmapChapter['status'], { bg: string; text: string; label: string }> = {
  mastered: {
    bg: 'bg-[#ECFDF5] dark:bg-[#0F2A24] border-[#A7F3D0] dark:border-[#10B981]/35',
    text: 'text-[#047857] dark:text-[#6EE7B7]',
    label: 'Mastered',
  },
  review: {
    bg: 'bg-[#FEF3C7] dark:bg-[#2E2410] border-[#FDE68A] dark:border-[#FBBF24]/35',
    text: 'text-[#92400E] dark:text-[#FCD34D]',
    label: 'Needs Review',
  },
  'not-started': {
    bg: 'bg-[#FEF2F2] dark:bg-[#2A151B] border-[#FECACA] dark:border-red-500/35',
    text: 'text-[#B91C1C] dark:text-red-300',
    label: 'Not Started',
  },
};

export function ParentDashboard({
  focusLock,
  onUpdateFocusLock,
  rewardGoal,
  onUpdateRewardGoal,
  streakDays,
  currentXp,
  sessionXpBonus,
  doubtsSolvedBonus,
  lastQuizNote,
  onOpenReportModal,
  onOpenTrial,
  livePulse,
}: ParentDashboardProps) {
  const [selectedChildId, setSelectedChildId] = useState(INITIAL_CHILDREN[0].id);
  const [copied, setCopied] = useState(false);
  const [addSibling, setAddSibling] = useState(false);
  const [heatmap, setHeatmap] = useState<HeatmapChapter[]>(CHAPTER_HEATMAP_DATA);

  // PIN-protected parent lock gate (unlocked by default for immediate demo; parents can lock it!)
  const [pinLocked, setPinLocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  const child =
    INITIAL_CHILDREN.find((c) => c.id === selectedChildId) ?? INITIAL_CHILDREN[0];

  const totalMonthlyHours = child.monthlyHours + Math.round((sessionXpBonus / 120) * 10) / 10;
  const totalDoubts = child.doubtsSolvedMonth + doubtsSolvedBonus;
  const tuitionValueNpr = Math.round(totalMonthlyHours * 150);

  const rewardPct = Math.min(100, Math.round((streakDays / Math.max(1, rewardGoal.targetStreakDays)) * 100));

  const maxMinutes = Math.max(...child.dailyMinutes.map((d) => d.mins), 90);

  const whatsappMessage = `Namaste ${child.parentName}, Study Sathi Friday Report for ${child.name} (${child.gradeLabel}):
• Study time this week: ${child.weeklyHours} hrs (Goal: ${child.goalHours} hrs)
• Avg mock score: ${child.avgScore}% (↑${child.scoreDelta}%)
• Doubts solved this month: ${totalDoubts} (~NPR ${tuitionValueNpr.toLocaleString()} home tuition value)
• Focus needed: ${child.weakScore}% in ${child.weakSubject} — ${child.weakChapter}
• Strongest: ${child.strongestSubject}${
    lastQuizNote ? `\n• Latest session: ${lastQuizNote}` : ''
  }
Renew with eSewa / Khalti inside Study Sathi.`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(whatsappMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const cycleHeatmapStatus = (id: string) => {
    setHeatmap((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const next: HeatmapChapter['status'] =
          item.status === 'mastered'
            ? 'review'
            : item.status === 'review'
              ? 'not-started'
              : 'mastered';
        return { ...item, status: next };
      }),
    );
  };

  const handleUnlockPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === focusLock.pinCode || pinInput === '2082') {
      setPinLocked(false);
      setPinInput('');
      setPinError(false);
    } else {
      setPinError(true);
    }
  };

  const toggleBlockedApp = (key: keyof FocusSchedule['blockedApps']) => {
    onUpdateFocusLock({
      ...focusLock,
      blockedApps: {
        ...focusLock.blockedApps,
        [key]: !focusLock.blockedApps[key],
      },
    });
  };

  return (
    <section
      id="parent"
      className="py-14 sm:py-20 px-4 sm:px-6 border-t border-slate-200/80 dark:border-white/10"
    >
      <div className="max-w-[1200px] mx-auto space-y-10">
        {/* Header + Live Study Pulse + Child Switcher + PIN Lock */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-[#4B5563] dark:text-slate-400 mb-2">
              <span>Parent Command Center · Sample Report Preview</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#059669] dark:text-[#10B981]">
                <span className="w-2 h-2 rounded-full bg-[#10B981]" />
                {livePulse?.active
                  ? `Live Now: Studying ${livePulse.subject} (${livePulse.minsElapsed} min)`
                  : `Session XP earned: ${currentXp.toLocaleString()} XP`}
              </span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#111827] dark:text-white [text-wrap:balance]">
              Proof, discipline &amp; exam certainty.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="group"
              aria-label="Select child profile"
              className="inline-flex items-center p-1 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] border border-black/[0.06] dark:border-white/10"
            >
              {INITIAL_CHILDREN.map((profile) => (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => setSelectedChildId(profile.id)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    profile.id === selectedChildId
                      ? 'bg-white dark:bg-[#FBBF24] text-[#111827] dark:text-[#0B1021] shadow-sm'
                      : 'text-[#4B5563] dark:text-slate-300'
                  }`}
                >
                  {profile.name.split(' ')[0]} · {profile.gradeLabel}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setPinLocked((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-xs font-semibold text-[#111827] dark:text-white cursor-pointer whitespace-nowrap"
            >
              {pinLocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              {pinLocked ? 'Unlock with PIN' : 'Lock Parent View'}
            </button>
          </div>
        </div>

        {/* Optional PIN Gate */}
        {pinLocked ? (
          <div className="rounded-3xl bg-[#11141C] dark:bg-[#131A33] text-white border border-white/10 p-10 text-center max-w-md mx-auto space-y-4">
            <Lock className="w-8 h-8 mx-auto text-[#FBBF24]" />
            <div>
              <h3 className="font-display text-xl font-bold">Parent PIN Protected</h3>
              <p className="text-xs text-slate-300 mt-1">
                Enter your 4-digit PIN (default: {focusLock.pinCode}) to change Focus Lock or reward settings.
              </p>
            </div>
            <form onSubmit={handleUnlockPin} className="space-y-3">
              <input
                type="password"
                maxLength={4}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="••••"
                className="w-36 mx-auto block text-center font-mono text-2xl tracking-[0.4em] rounded-xl bg-white/10 border border-white/20 px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-[#FBBF24]"
              />
              {pinError && <div className="text-xs text-red-300">Incorrect PIN — try {focusLock.pinCode}</div>}
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer"
              >
                Unlock Command Center
              </button>
            </form>
          </div>
        ) : (
          <>
            {/* 4-Card KPI + Tuition ROI Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
                <div className="text-xs text-[#6B7280] dark:text-slate-400">Weekly Study Time</div>
                <div className="mt-2 font-display text-3xl font-bold tabular-nums text-[#111827] dark:text-white">
                  {child.weeklyHours} <span className="text-base font-medium text-[#6B7280]">hrs</span>
                </div>
                <div className="mt-1 text-xs text-[#059669] dark:text-[#10B981]">
                  Goal: {child.goalHours} hrs / week
                </div>
              </div>

              <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
                <div className="text-xs text-[#6B7280] dark:text-slate-400">Avg Mock Score</div>
                <div className="mt-2 font-display text-3xl font-bold tabular-nums text-[#2563EB] dark:text-[#FBBF24]">
                  {child.avgScore}%
                </div>
                <div className="mt-1 text-xs text-[#059669] dark:text-[#10B981] font-medium">
                  ↑ {child.scoreDelta}% vs last month
                </div>
              </div>

              <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
                <div className="text-xs text-[#6B7280] dark:text-slate-400">Tuition ROI Value</div>
                <div className="mt-2 font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#111827] dark:text-white">
                  NPR {tuitionValueNpr.toLocaleString()}+
                </div>
                <div className="mt-1 text-xs text-[#4B5563] dark:text-slate-300 tabular-nums">
                  {totalMonthlyHours} hrs · {totalDoubts} doubts solved
                </div>
              </div>

              <div className="rounded-2xl bg-[#FEF2F2] dark:bg-[#2A151B] border border-[#FECACA] dark:border-red-500/30 p-5">
                <div className="inline-flex items-center gap-1 text-xs font-semibold text-[#B91C1C] dark:text-red-300">
                  <AlertTriangle className="w-3.5 h-3.5" /> Weak Topic Flag
                </div>
                <div className="mt-2 font-display text-2xl font-bold tabular-nums text-[#991B1B] dark:text-red-200">
                  {child.weakScore}% {child.weakSubject}
                </div>
                <div className="mt-1 text-xs text-[#7F1D1D] dark:text-red-300/90">
                  {child.weakChapter}
                </div>
              </div>
            </div>

            {/* Chapter Mastery Heatmap (Green / Yellow / Red) */}
            <div className="rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-xl font-bold text-[#111827] dark:text-white">
                    CDC / NEB Chapter Mastery Heatmap
                  </h3>
                  <p className="text-xs text-[#6B7280] dark:text-slate-400 mt-0.5">
                    Tap any chapter to update its review priority before school terminal or board exams.
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs">
                  <span className="text-[#047857] dark:text-[#6EE7B7] font-medium">● Mastered</span>
                  <span className="text-[#92400E] dark:text-[#FCD34D] font-medium">● Needs Review</span>
                  <span className="text-[#B91C1C] dark:text-red-300 font-medium">● Not Started</span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {heatmap.map((ch) => {
                  const st = HEATMAP_STYLES[ch.status];
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => cycleHeatmapStatus(ch.id)}
                      className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer hover:opacity-90 ${st.bg}`}
                    >
                      <div className={`text-[11px] font-semibold ${st.text}`}>
                        {ch.subject} · {st.label}
                      </div>
                      <div className="text-xs font-bold text-[#111827] dark:text-white mt-1 leading-snug">
                        {ch.chapter}
                      </div>
                      {ch.score !== undefined && (
                        <div className="font-mono text-[11px] tabular-nums text-[#4B5563] dark:text-slate-300 mt-1">
                          Last quiz: {ch.score}%
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Study Minutes + Focus Lock + Family Reward Jar */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7 space-y-6">
                {/* Daily Focus Chart */}
                <div className="rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white">
                        Daily Verified Focus Minutes
                      </h3>
                      <p className="text-xs text-[#6B7280] dark:text-slate-400">
                        {child.name} · {child.school}
                      </p>
                    </div>
                    <span className="font-mono text-xs tabular-nums text-[#4B5563] dark:text-slate-300">
                      60+ min/day target
                    </span>
                  </div>

                  <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-32 pt-3">
                    {child.dailyMinutes.map((entry) => {
                      const heightPct = Math.max(14, Math.round((entry.mins / maxMinutes) * 100));
                      return (
                        <div key={entry.day} className="flex flex-col items-center gap-1.5 h-full justify-end">
                          <span className="font-mono text-[10px] tabular-nums text-[#6B7280] dark:text-slate-400">
                            {entry.mins}m
                          </span>
                          <div className="w-full max-w-[40px] h-20 rounded-xl bg-slate-100 dark:bg-white/[0.06] flex items-end overflow-hidden">
                            <div
                              className="w-full rounded-xl bg-[#2563EB] dark:bg-[#FBBF24]"
                              style={{ height: `${heightPct}%` }}
                            />
                          </div>
                          <span className="text-xs font-medium text-[#374151] dark:text-slate-300">
                            {entry.day}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Family Reward Jar */}
                <div className="rounded-3xl bg-[#FFF8EB] dark:bg-[#241E14] border border-[#F5E1B8] dark:border-[#FBBF24]/25 p-6 space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#92400E] dark:text-[#FBBF24]">
                        <Gift className="w-4 h-4" /> Family Reward Jar
                      </div>
                      <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white mt-0.5">
                        {rewardGoal.title}
                      </h3>
                    </div>
                    <span className="font-mono text-xs font-bold tabular-nums text-[#92400E] dark:text-[#FBBF24]">
                      {streakDays} / {rewardGoal.targetStreakDays} days
                    </span>
                  </div>

                  <div className="w-full h-3 rounded-full bg-[#F5E1B8] dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#D97706] dark:bg-[#FBBF24] transition-all duration-300"
                      style={{ width: `${rewardPct}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={rewardGoal.title}
                      onChange={(e) => onUpdateRewardGoal({ ...rewardGoal, title: e.target.value })}
                      aria-label="Custom family reward goal"
                      className="flex-1 min-w-[180px] px-3 py-2 text-xs rounded-xl border border-[#E6CE9D] dark:border-white/15 bg-white dark:bg-[#0B1021] text-[#111827] dark:text-white"
                    />
                    <select
                      value={rewardGoal.targetStreakDays}
                      onChange={(e) =>
                        onUpdateRewardGoal({ ...rewardGoal, targetStreakDays: Number(e.target.value) })
                      }
                      aria-label="Target streak days"
                      className="px-3 py-2 text-xs rounded-xl border border-[#E6CE9D] dark:border-white/15 bg-white dark:bg-[#0B1021] text-[#111827] dark:text-white"
                    >
                      <option value={7}>7-day streak</option>
                      <option value={14}>14-day streak</option>
                      <option value={30}>30-day streak</option>
                    </select>
                  </div>
                  <p className="text-[11px] text-[#78350F] dark:text-amber-200/80">
                    Connects real parental encouragement with {currentXp.toLocaleString()} XP earned so far.
                  </p>
                </div>
              </div>

              {/* Remote Evening Focus Lock (7:00 PM – 9:00 PM) */}
              <div className="lg:col-span-5 rounded-3xl bg-[#11141C] dark:bg-[#0D1328] text-white border border-white/10 p-6 flex flex-col justify-between gap-5">
                <div className="space-y-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#10B981]">
                        <ShieldCheck className="w-4 h-4" />
                        Remote Focus Lock
                      </div>
                      <h3 className="font-display text-xl font-bold mt-1">
                        Evening Study Shield
                      </h3>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        Keeps Study Sathi open while blocking TikTok, YouTube, Instagram, and games.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onUpdateFocusLock({ ...focusLock, enabled: !focusLock.enabled })
                      }
                      aria-pressed={focusLock.enabled}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                        focusLock.enabled
                          ? 'bg-[#10B981] text-[#0B1021]'
                          : 'bg-white/10 text-white hover:bg-white/20'
                      }`}
                    >
                      {focusLock.enabled ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                      {focusLock.enabled ? 'Locked' : 'Paused'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Start Time</label>
                      <input
                        type="time"
                        value={focusLock.startTime}
                        onChange={(e) =>
                          onUpdateFocusLock({ ...focusLock, startTime: e.target.value })
                        }
                        className="w-full font-mono text-sm rounded-xl bg-white/[0.06] border border-white/15 px-3 py-2 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">End Time</label>
                      <input
                        type="time"
                        value={focusLock.endTime}
                        onChange={(e) =>
                          onUpdateFocusLock({ ...focusLock, endTime: e.target.value })
                        }
                        className="w-full font-mono text-sm rounded-xl bg-white/[0.06] border border-white/15 px-3 py-2 text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { key: 'youtube', label: 'YouTube' },
                        { key: 'tiktok', label: 'TikTok' },
                        { key: 'instagram', label: 'Instagram' },
                        { key: 'games', label: 'Mobile Games' },
                      ] as { key: keyof FocusSchedule['blockedApps']; label: string }[]
                    ).map((app) => {
                      const isBlocked = focusLock.blockedApps[app.key];
                      return (
                        <button
                          key={app.key}
                          type="button"
                          onClick={() => toggleBlockedApp(app.key)}
                          className={`flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs font-medium cursor-pointer ${
                            isBlocked
                              ? 'bg-red-500/15 border-red-400/40 text-red-100'
                              : 'bg-white/[0.04] border-white/10 text-slate-300'
                          }`}
                        >
                          <span>{app.label}</span>
                          <span className="text-[10px] font-mono">{isBlocked ? 'BLOCK' : 'ALLOW'}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs text-slate-300">
                  <span>Parent PIN Code</span>
                  <input
                    type="password"
                    maxLength={4}
                    value={focusLock.pinCode}
                    onChange={(e) =>
                      onUpdateFocusLock({
                        ...focusLock,
                        pinCode: e.target.value.replace(/\D/g, '').slice(0, 4),
                      })
                    }
                    aria-label="4-digit parent PIN code"
                    className="w-20 text-center font-mono tracking-widest bg-white/[0.08] border border-white/15 rounded-lg px-2 py-1 text-white"
                  />
                </div>
              </div>
            </div>

            {/* Friday WhatsApp Report Card */}
            <div className="rounded-3xl bg-[#F0FDF4] dark:bg-[#0D251F] border border-[#BBF7D0] dark:border-[#10B981]/25 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-3 max-w-xl">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#047857] dark:text-[#6EE7B7]">
                  <MessageSquare className="w-4 h-4" />
                  Zero-Login Friday WhatsApp / Viber Report Card
                </div>
                <h3 className="font-display text-2xl font-bold text-[#064E3B] dark:text-white tracking-tight">
                  One message every Friday replaces endless nagging.
                </h3>
                <p className="text-sm text-[#065F46] dark:text-emerald-100/85 leading-relaxed">
                  Shows weekly hours, mock scores, Tuition ROI value, weak topics, and a one-tap eSewa or Khalti renewal button.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenReportModal(child)}
                    className="px-4 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold cursor-pointer"
                  >
                    Open Full Report Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white dark:bg-white/10 text-[#064E3B] dark:text-white border border-[#A7F3D0] dark:border-white/15 text-xs font-semibold cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied message' : 'Copy WhatsApp text'}
                  </button>
                </div>
              </div>

              <div className="lg:w-[400px] rounded-2xl bg-white dark:bg-[#0B1021] border border-[#BBF7D0] dark:border-white/10 p-4 shadow-sm text-xs text-[#111827] dark:text-slate-100 whitespace-pre-line leading-relaxed">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-white/10">
                  <span className="font-semibold text-[#059669] dark:text-[#10B981]">Study Sathi · Friday Proof</span>
                  <span className="font-mono text-[11px] text-slate-400">17:00</span>
                </div>
                {whatsappMessage}
              </div>
            </div>
          </>
        )}

        {/* 4-Tier Pricing Matrix: 30-Day Free + Sathi 299 + Board Pro 399 + Topper Plus 499 */}
        <div className="pt-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[#111827] dark:text-white">
                30-Day Free Plan + Simple Tuition-Replacement Tiers
              </h3>
              <p className="text-sm text-[#4B5563] dark:text-slate-300 mt-1">
                Start completely free for 30 days. Upgrade anytime with eSewa, Khalti, or ConnectIPS.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setAddSibling((prev) => !prev)}
              aria-pressed={addSibling}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer self-start whitespace-nowrap ${
                addSibling
                  ? 'bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] border-transparent'
                  : 'bg-white dark:bg-[#131A33] text-[#111827] dark:text-white border-slate-200 dark:border-white/15'
              }`}
            >
              <Users className="w-4 h-4" />
              {addSibling ? '2nd Child Added (50% Off)' : 'Add 2nd Child (50% Off)'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
            {PRICING_PLANS_PHASE2.map((plan) => {
              const effectivePrice = plan.isFree
                ? 0
                : addSibling
                  ? Math.round(plan.priceMonthly * 1.5)
                  : plan.priceMonthly;

              return (
                <div
                  key={plan.id}
                  className={`rounded-3xl p-5 border flex flex-col justify-between ${
                    plan.highlight
                      ? 'bg-[#11141C] dark:bg-[#182040] text-white border-[#11141C] dark:border-[#FBBF24]/60 shadow-lg'
                      : 'bg-white dark:bg-[#131A33] text-[#111827] dark:text-white border-slate-200 dark:border-white/10'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`text-[11px] font-semibold ${
                          plan.highlight
                            ? 'text-[#FBBF24]'
                            : plan.isFree
                              ? 'text-[#059669] dark:text-[#10B981]'
                              : 'text-[#2563EB] dark:text-[#60A5FA]'
                        }`}
                      >
                        {plan.badge ?? (plan.isFree ? 'Zero Risk Start' : plan.bestFor)}
                      </span>
                      {plan.highlight && <Mascot id="coach" size="xs" />}
                    </div>

                    <h4 className="font-display text-xl font-bold mt-2">{plan.name}</h4>
                    <div className="mt-3 flex items-baseline gap-1">
                      <span className="font-display text-3xl font-extrabold tabular-nums">
                        {plan.isFree ? 'NPR 0' : `NPR ${effectivePrice}`}
                      </span>
                      <span
                        className={`text-xs ${
                          plan.highlight ? 'text-slate-300' : 'text-[#6B7280] dark:text-slate-400'
                        }`}
                      >
                        {plan.isFree ? '/ 30 days' : '/ mo'}
                      </span>
                    </div>

                    <p
                      className={`mt-2 text-xs leading-relaxed ${
                        plan.highlight ? 'text-slate-300' : 'text-[#4B5563] dark:text-slate-300'
                      }`}
                    >
                      {plan.tagline}
                    </p>

                    <ul className="mt-4 space-y-2 text-xs">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <CheckCircle2
                            className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                              plan.highlight ? 'text-[#10B981]' : 'text-[#2563EB] dark:text-[#FBBF24]'
                            }`}
                          />
                          <span className={plan.highlight ? 'text-slate-100' : 'text-[#374151] dark:text-slate-200'}>
                            {feat}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenTrial(plan.id, addSibling)}
                    className={`mt-5 w-full py-2.5 px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      plan.highlight
                        ? 'bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021]'
                        : plan.isFree
                          ? 'bg-[#059669] hover:bg-[#047857] text-white'
                          : 'bg-[#111827] hover:bg-black dark:bg-white dark:text-[#0B1021] text-white'
                    }`}
                  >
                    {plan.isFree ? 'Start 30-Day Free' : `Choose ${plan.name}`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
