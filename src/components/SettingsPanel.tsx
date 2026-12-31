import { useEffect, useState } from 'react';
import {
  Check,
  Cloud,
  CloudOff,
  Download,
  Lock,
  LogOut,
  MailCheck,
  RefreshCw,
  Shield,
  WifiOff,
} from 'lucide-react';
import { AccountRole } from './AuthModal';
import { GradeBand, ProgressState } from '../types/study';

interface SettingsPanelProps {
  user: {
    displayName: string | null;
    email: string | null;
    emailVerified: boolean;
  } | null;
  role: AccountRole;
  onChangeRole: (role: AccountRole) => void;
  gradeBand: GradeBand;
  onChangeGradeBand: (band: GradeBand) => void;
  progress: ProgressState;
  proStatus: { isPro: boolean; proPlan: string | null; pendingCount: number };
  cloudStatus: 'local' | 'syncing' | 'synced' | 'error';
  lastSyncedLabel: string | null;
  onManualSync: () => void;
  onUpdateDisplayName: (nextName: string) => Promise<void>;
  onResendVerification: () => Promise<void>;
  onUpdateFocusLock: (next: ProgressState['focusLock']) => void;
  onUpdateRewardGoal: (next: ProgressState['rewardGoal']) => void;
  onToggleOffline: () => void;
  onOpenPlans: () => void;
  onOpenAdmin: () => void;
  onOpenAuth: (mode: 'signin' | 'signup') => void;
  onSignOut: () => void;
  onExportData?: () => void;
  onResetLocalData: () => void;
}

export function SettingsPanel({
  user,
  role,
  onChangeRole,
  gradeBand,
  onChangeGradeBand,
  progress,
  proStatus,
  cloudStatus,
  lastSyncedLabel,
  onManualSync,
  onUpdateDisplayName,
  onResendVerification,
  onUpdateFocusLock,
  onUpdateRewardGoal,
  onToggleOffline,
  onOpenPlans,
  onOpenAdmin,
  onOpenAuth,
  onSignOut,
  onExportData,
  onResetLocalData,
}: SettingsPanelProps) {
  const [nameInput, setNameInput] = useState(user?.displayName || '');
  const [savingName, setSavingName] = useState(false);
  const [nameSaved, setNameSaved] = useState(false);
  const [verifySent, setVerifySent] = useState(false);
  const [pinInput, setPinInput] = useState(progress.focusLock.pinCode);
  const [pinError, setPinError] = useState<string | null>(null);
  const [goalTitle, setGoalTitle] = useState(progress.rewardGoal.title);
  const [goalDays, setGoalDays] = useState(progress.rewardGoal.targetStreakDays);
  const [goalSaved, setGoalSaved] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setNameInput(user?.displayName || '');
  }, [user?.displayName]);

  useEffect(() => {
    setPinInput(progress.focusLock.pinCode);
  }, [progress.focusLock.pinCode]);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !nameInput.trim()) return;
    setSavingName(true);
    try {
      await onUpdateDisplayName(nameInput.trim());
      setNameSaved(true);
      window.setTimeout(() => setNameSaved(false), 1800);
    } finally {
      setSavingName(false);
    }
  };

  const handleSavePin = () => {
    if (!/^\d{4}$/.test(pinInput)) {
      setPinError('PIN must be exactly 4 digits.');
      return;
    }
    setPinError(null);
    onUpdateFocusLock({ ...progress.focusLock, pinCode: pinInput });
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateRewardGoal({
      ...progress.rewardGoal,
      title: goalTitle.trim() || 'Study milestone',
      targetStreakDays: Math.max(1, Math.min(365, Number(goalDays) || 7)),
    });
    setGoalSaved(true);
    window.setTimeout(() => setGoalSaved(false), 1800);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#111827] dark:text-white">
          Settings
        </h1>
        <p className="text-sm text-[#6B7280] dark:text-slate-400 mt-1">
          Manage your profile, curriculum band, focus schedule, billing, and data storage.
        </p>
      </div>

      {/* Account & Profile */}
      <section className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
              Account &amp; Sync
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
              {user ? <Cloud className="w-3.5 h-3.5 text-[#059669]" /> : <CloudOff className="w-3.5 h-3.5" />}
              {user
                ? `${user.email} · ${cloudStatus === 'syncing' ? 'Syncing…' : lastSyncedLabel || cloudStatus}`
                : 'Not signed in — data stored only in this browser'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={onManualSync}
                  disabled={cloudStatus === 'syncing'}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold text-[#111827] dark:text-white cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${cloudStatus === 'syncing' ? 'animate-spin' : ''}`} />
                  Sync Now
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 dark:border-red-500/30 text-xs font-semibold text-red-600 dark:text-red-300 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAuth('signin')}
                className="px-4 py-2 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer"
              >
                Sign In / Sign Up
              </button>
            )}
          </div>
        </div>

        {user && !user.emailVerified && (
          <div className="rounded-xl bg-amber-50 dark:bg-[#2B2110] border border-amber-200 dark:border-amber-500/30 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-100">
            <span className="inline-flex items-center gap-2">
              <MailCheck className="w-4 h-4 shrink-0" />
              Email not verified yet. Cloud writes require verification.
            </span>
            <button
              type="button"
              disabled={verifySent}
              onClick={async () => {
                await onResendVerification();
                setVerifySent(true);
              }}
              className="px-3 py-1.5 rounded-lg bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] font-semibold cursor-pointer disabled:opacity-60"
            >
              {verifySent ? 'Link Sent' : 'Send Verification Link'}
            </button>
          </div>
        )}

        {user && (
          <form onSubmit={(e) => void handleSaveName(e)} className="flex flex-wrap items-end gap-3 pt-2 border-t border-slate-100 dark:border-white/10">
            <div className="flex-1 min-w-[200px]">
              <label htmlFor="settings-name" className="block text-xs font-semibold text-[#374151] dark:text-slate-200 mb-1">
                Display Name
              </label>
              <input
                id="settings-name"
                type="text"
                maxLength={80}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-white px-3 py-2"
              />
            </div>
            <button
              type="submit"
              disabled={savingName}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {nameSaved ? <Check className="w-3.5 h-3.5" /> : null}
              {nameSaved ? 'Saved' : savingName ? 'Saving…' : 'Save Name'}
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-white/10">
          <div>
            <span className="block text-xs font-semibold text-[#374151] dark:text-slate-200 mb-2">Role</span>
            <div className="grid grid-cols-3 gap-2">
              {(['student', 'parent', 'teacher'] as AccountRole[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => onChangeRole(r)}
                  className={`py-2 rounded-lg border text-xs font-semibold capitalize cursor-pointer ${
                    role === r
                      ? 'bg-[#EFF6FF] dark:bg-[#1E294D] border-[#2563EB] dark:border-[#FBBF24] text-[#1D4ED8] dark:text-[#FBBF24]'
                      : 'border-slate-200 dark:border-white/15 text-[#4B5563] dark:text-slate-300'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#374151] dark:text-slate-200 mb-2">Curriculum Band</span>
            <div className="grid grid-cols-4 gap-1.5">
              {(['1-5', '6-8', '9-10', '11-12'] as GradeBand[]).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => onChangeGradeBand(b)}
                  className={`py-2 rounded-lg border text-xs font-mono font-semibold cursor-pointer ${
                    gradeBand === b
                      ? 'bg-[#EFF6FF] dark:bg-[#1E294D] border-[#2563EB] dark:border-[#FBBF24] text-[#1D4ED8] dark:text-[#FBBF24]'
                      : 'border-slate-200 dark:border-white/15 text-[#4B5563] dark:text-slate-300'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Focus Schedule & Reward Goal */}
      <section className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
              Focus Schedule &amp; Preferences
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-slate-400 mt-0.5">
              Configure study hours, parent PIN, and personal milestone goal.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onUpdateFocusLock({ ...progress.focusLock, enabled: !progress.focusLock.enabled })
            }
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              progress.focusLock.enabled
                ? 'bg-[#059669] text-white'
                : 'bg-slate-200 dark:bg-white/10 text-[#111827] dark:text-white'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            {progress.focusLock.enabled ? 'Focus Lock ON' : 'Focus Lock OFF'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#6B7280] dark:text-slate-400 mb-1">Start Time</label>
            <input
              type="time"
              value={progress.focusLock.startTime}
              onChange={(e) => onUpdateFocusLock({ ...progress.focusLock, startTime: e.target.value })}
              className="w-full text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-white px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#6B7280] dark:text-slate-400 mb-1">End Time</label>
            <input
              type="time"
              value={progress.focusLock.endTime}
              onChange={(e) => onUpdateFocusLock({ ...progress.focusLock, endTime: e.target.value })}
              className="w-full text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-white px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#6B7280] dark:text-slate-400 mb-1">4-Digit Parent PIN</label>
            <div className="flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="w-full text-sm font-mono rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-white px-3 py-2"
              />
              <button
                type="button"
                onClick={handleSavePin}
                className="px-3 py-2 rounded-lg bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer"
              >
                Set
              </button>
            </div>
            {pinError && <p className="text-[11px] text-red-500 mt-1">{pinError}</p>}
          </div>
        </div>

        <form onSubmit={handleSaveGoal} className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-3 border-t border-slate-100 dark:border-white/10 items-end">
          <div className="sm:col-span-7">
            <label className="block text-xs font-medium text-[#6B7280] dark:text-slate-400 mb-1">Personal Study Goal</label>
            <input
              type="text"
              maxLength={100}
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              placeholder="e.g., Complete Chapter 4 algebra practice"
              className="w-full text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-white px-3 py-2"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-[#6B7280] dark:text-slate-400 mb-1">Target Days</label>
            <input
              type="number"
              min={1}
              max={365}
              value={goalDays}
              onChange={(e) => setGoalDays(Number(e.target.value))}
              className="w-full text-sm font-mono rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-white px-3 py-2"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full py-2.5 px-3 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer"
            >
              {goalSaved ? 'Saved' : 'Save Goal'}
            </button>
          </div>
        </form>

        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-white/10">
          <div className="inline-flex items-center gap-2 text-xs text-[#374151] dark:text-slate-300">
            <WifiOff className="w-4 h-4 text-[#2563EB] dark:text-[#FBBF24]" />
            <span>Offline Cache Mode</span>
          </div>
          <button
            type="button"
            onClick={onToggleOffline}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              progress.offlineEnabled
                ? 'bg-[#059669] text-white'
                : 'border border-slate-200 dark:border-white/15 text-[#4B5563] dark:text-slate-300'
            }`}
          >
            {progress.offlineEnabled ? 'Enabled' : 'Disabled'}
          </button>
        </div>
      </section>

      {/* Billing & Admin */}
      <section className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
            Plan &amp; Billing
          </h2>
          <p className="text-xs text-[#6B7280] dark:text-slate-400">
            Current status:{' '}
            <strong className="text-[#111827] dark:text-white">
              {proStatus.isPro ? `${proStatus.proPlan || 'Pro'} (Active)` : 'Starter Free'}
            </strong>
            {proStatus.pendingCount > 0 ? ` · ${proStatus.pendingCount} pending review` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenPlans}
            className="px-4 py-2 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer"
          >
            {proStatus.isPro ? 'Manage Plan' : 'View Plans / eSewa'}
          </button>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold text-[#111827] dark:text-white cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5" />
            Admin Panel
          </button>
          {onExportData && (
            <button
              type="button"
              onClick={onExportData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold text-[#111827] dark:text-white cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export My Data (JSON)
            </button>
          )}
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-3.5 py-2 rounded-lg border border-red-200 dark:border-red-500/30 text-xs font-semibold text-red-600 dark:text-red-300 cursor-pointer"
            >
              Reset Local Progress
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onResetLocalData();
                  setConfirmReset(false);
                }}
                className="px-3.5 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold text-[#4B5563] dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
