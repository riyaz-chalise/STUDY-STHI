import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  KeyRound,
  LogOut,
  MailCheck,
  RefreshCw,
  ShieldAlert,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  deleteAccountAndData,
  reloadCurrentUser,
  resendVerificationEmail,
  resetPasswordWithEmail,
  updateAccountDisplayName,
} from '../lib/firebase';

interface AccountSettingsModalProps {
  open: boolean;
  user: User | null;
  proStatus: { isPro: boolean; proPlan: string | null; pendingCount: number };
  onClose: () => void;
  onSignOut: () => void;
  onUserUpdated: () => void;
  onClearLocalData: () => void;
}

export function AccountSettingsModal({
  open,
  user,
  proStatus,
  onClose,
  onSignOut,
  onUserUpdated,
  onClearLocalData,
}: AccountSettingsModalProps) {
  const [nameInput, setNameInput] = useState(user?.displayName || '');
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!open || !user) return null;

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy('name');
    try {
      await updateAccountDisplayName(nameInput);
      onUserUpdated();
      setNotice('Profile name updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update profile name.');
    } finally {
      setBusy(null);
    }
  };

  const handleResendVerification = async () => {
    setError(null);
    setNotice(null);
    setBusy('verify');
    try {
      await resendVerificationEmail();
      setNotice('Verification email sent. Check your inbox and spam folder.');
    } catch {
      setError('Could not send verification email right now. Please wait a minute and retry.');
    } finally {
      setBusy(null);
    }
  };

  const handleRefreshVerification = async () => {
    setError(null);
    setNotice(null);
    setBusy('reload');
    try {
      const updated = await reloadCurrentUser();
      onUserUpdated();
      setNotice(
        updated?.emailVerified
          ? 'Email verified! Cloud sync is now active.'
          : 'Still waiting for verification. Click the link in your email first.',
      );
    } catch {
      setError('Could not refresh account status.');
    } finally {
      setBusy(null);
    }
  };

  const handleResetPassword = async () => {
    if (!user.email) return;
    setError(null);
    setNotice(null);
    setBusy('reset');
    try {
      await resetPasswordWithEmail(user.email);
      setNotice(`Password reset link sent to ${user.email}.`);
    } catch {
      setError('Could not send password reset email right now.');
    } finally {
      setBusy(null);
    }
  };

  const handleDeleteAccount = async () => {
    setError(null);
    setNotice(null);
    setBusy('delete');
    try {
      await deleteAccountAndData();
      onClearLocalData();
      setConfirmDelete(false);
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('requires-recent-login')) {
        setError('For your security, please sign out, sign back in, and try deleting again.');
      } else {
        setError('Could not delete account right now. Please sign in again or contact WhatsApp 9803800080.');
      }
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-settings-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24]">
              Account &amp; Privacy Settings
            </p>
            <h3
              id="account-settings-title"
              className="font-display text-2xl font-bold text-[#111827] dark:text-white mt-0.5"
            >
              {user.displayName || 'Study Sathi Member'}
            </h3>
            <p className="text-xs text-[#6B7280] dark:text-slate-400 break-all">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account settings"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-2xl bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200 dark:border-white/10 p-3.5">
            <div className="text-[#6B7280] dark:text-slate-400">Email Status</div>
            <div
              className={`mt-1 font-semibold inline-flex items-center gap-1.5 ${
                user.emailVerified
                  ? 'text-[#059669] dark:text-[#10B981]'
                  : 'text-[#D97706] dark:text-[#FBBF24]'
              }`}
            >
              <MailCheck className="w-3.5 h-3.5" />
              {user.emailVerified ? 'Verified (Cloud Sync Active)' : 'Verification Pending'}
            </div>
          </div>

          <div className="rounded-2xl bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200 dark:border-white/10 p-3.5">
            <div className="text-[#6B7280] dark:text-slate-400">Plan Status</div>
            <div className="mt-1 font-semibold text-[#111827] dark:text-white">
              {proStatus.isPro
                ? `Pro Active (${proStatus.proPlan || 'Verified'})`
                : proStatus.pendingCount > 0
                  ? `${proStatus.pendingCount} eSewa payment pending`
                  : '30-Day Free Starter'}
            </div>
          </div>
        </div>

        {!user.emailVerified && (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-[#FFFBEB] dark:bg-[#2E2410] border border-[#FDE68A] dark:border-[#FBBF24]/30 p-3.5 text-xs text-[#92400E] dark:text-[#FCD34D]">
            <span className="flex-1 min-w-[200px]">
              Verify your email address to enable secure cross-device cloud backup.
            </span>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void handleResendVerification()}
              className="px-3 py-1.5 rounded-lg bg-[#92400E] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] font-semibold cursor-pointer disabled:opacity-60"
            >
              {busy === 'verify' ? 'Sending…' : 'Resend Link'}
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void handleRefreshVerification()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#92400E]/30 dark:border-[#FBBF24]/40 font-semibold cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3 h-3 ${busy === 'reload' ? 'animate-spin' : ''}`} />
              Check
            </button>
          </div>
        )}

        {/* Profile Display Name Form */}
        <form onSubmit={(e) => void handleSaveName(e)} className="space-y-2.5">
          <label
            htmlFor="account-display-name"
            className="text-xs font-semibold text-[#374151] dark:text-slate-200 inline-flex items-center gap-1.5"
          >
            <UserIcon className="w-3.5 h-3.5" /> Display Name
          </label>
          <div className="flex gap-2">
            <input
              id="account-display-name"
              type="text"
              maxLength={80}
              required
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Student or parent name"
              className="flex-1 rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-sm text-[#111827] dark:text-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
            <button
              type="submit"
              disabled={busy !== null}
              className="px-4 py-2 rounded-xl bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {busy === 'name' ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>

        {notice && (
          <div className="rounded-xl bg-[#ECFDF5] dark:bg-[#064E3B]/40 border border-[#A7F3D0] dark:border-[#10B981]/30 px-3 py-2 text-xs text-[#065F46] dark:text-[#6EE7B7] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}
        {error && (
          <div className="rounded-xl bg-[#FEF2F2] dark:bg-[#3A1618] border border-[#FECACA] dark:border-[#EF4444]/30 px-3 py-2 text-xs text-[#991B1B] dark:text-[#FCA5A5]">
            {error}
          </div>
        )}

        {/* Security Actions */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void handleResetPassword()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold text-[#111827] dark:text-white hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer disabled:opacity-60"
          >
            <KeyRound className="w-3.5 h-3.5" />
            Send Password Reset
          </button>
          <button
            type="button"
            onClick={() => {
              onSignOut();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold text-[#374151] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>

        {/* Account Deletion Zone */}
        <div className="rounded-2xl bg-[#FEF2F2] dark:bg-[#2A151B] border border-[#FECACA] dark:border-[#EF4444]/30 p-4 space-y-2.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C] dark:text-red-300">
            <ShieldAlert className="w-4 h-4" /> Data &amp; Account Deletion
          </div>
          <p className="text-[11px] text-[#7F1D1D] dark:text-red-200/80 leading-relaxed">
            Deleting your account permanently removes your Firebase login and synced profile data. Local device data is also cleared.
          </p>
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DC2626]/40 text-xs font-semibold text-[#B91C1C] dark:text-red-300 hover:bg-[#FEE2E2] dark:hover:bg-red-900/30 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete Account
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void handleDeleteAccount()}
                className="px-3.5 py-1.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {busy === 'delete' ? 'Deleting…' : 'Confirm Permanent Delete'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#374151] dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
