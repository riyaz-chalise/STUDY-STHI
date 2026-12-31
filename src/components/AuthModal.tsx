import { useState } from 'react';
import { CheckCircle2, Mail, X } from 'lucide-react';
import {
  formatAuthError,
  resetPasswordWithEmail,
  signInWithEmail,
  signInWithFacebook,
  signInWithGoogle,
  signUpWithEmail,
} from '../lib/firebase';

export type AccountRole = 'student' | 'parent' | 'teacher';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function AuthModal({ open, onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (!open) return null;

  const finishSuccess = () => {
    setError(null);
    setNotice(null);
    setPassword('');
    onSuccess?.();
    onClose();
  };

  const handleGoogle = async () => {
    setError(null);
    setNotice(null);
    setLoading('google');
    try {
      await signInWithGoogle();
      finishSuccess();
    } catch (err) {
      setError(formatAuthError(err, 'Google Sign-In'));
    } finally {
      setLoading(null);
    }
  };

  const handleFacebook = async () => {
    setError(null);
    setNotice(null);
    setLoading('facebook');
    try {
      await signInWithFacebook();
      finishSuccess();
    } catch (err) {
      setError(formatAuthError(err, 'Facebook Login'));
    } finally {
      setLoading(null);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    setLoading('email');
    try {
      if (mode === 'reset') {
        await resetPasswordWithEmail(email);
        setNotice('Password reset link sent! Check your inbox and spam folder.');
      } else if (mode === 'signup') {
        if (password.length < 6) {
          setError('Password must be at least 6 characters long.');
          setLoading(null);
          return;
        }
        await signUpWithEmail(email, password, name);
        setPassword('');
        setNotice(
          'Account created! We sent a verification email so cloud sync unlocks once you click the link.',
        );
        onSuccess?.();
        return;
      } else {
        await signInWithEmail(email, password);
        finishSuccess();
      }
    } catch (err) {
      setError(formatAuthError(err, 'Email Sign-In'));
    } finally {
      setLoading(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#059669] dark:text-[#10B981]">
              30-Day Free Trial · No Card or eSewa Needed
            </p>
            <h3
              id="auth-modal-title"
              className="font-display text-2xl font-bold text-[#111827] dark:text-white mt-0.5"
            >
              {mode === 'signup'
                ? 'Create Family Account'
                : mode === 'reset'
                  ? 'Reset Password'
                  : 'Sign In to Study Sathi'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign-in modal"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Social Providers */}
        {mode !== 'reset' && (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => void handleGoogle()}
              disabled={loading !== null}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0B1021] hover:bg-slate-50 dark:hover:bg-white/5 text-sm font-semibold text-[#111827] dark:text-white flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              {loading === 'google' ? 'Connecting to Google…' : 'Continue with Google'}
            </button>

            <button
              type="button"
              onClick={() => void handleFacebook()}
              disabled={loading !== null}
              className="w-full py-2.5 px-4 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-sm font-semibold flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
            >
              <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
              </svg>
              {loading === 'facebook' ? 'Connecting to Facebook…' : 'Continue with Facebook'}
            </button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-slate-200 dark:border-white/10" />
              <span className="shrink-0 mx-3 text-[11px] font-medium text-[#6B7280] dark:text-slate-400">
                or use email
              </span>
              <div className="flex-grow border-t border-slate-200 dark:border-white/10" />
            </div>
          </div>
        )}

        {/* Mode Switcher */}
        {mode !== 'reset' && (
          <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-[#0B1021] text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
              }}
              className={`py-1.5 rounded-lg cursor-pointer ${
                mode === 'signin'
                  ? 'bg-white dark:bg-[#131A33] text-[#111827] dark:text-white shadow-xs'
                  : 'text-[#6B7280] dark:text-slate-400'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`py-1.5 rounded-lg cursor-pointer ${
                mode === 'signup'
                  ? 'bg-white dark:bg-[#131A33] text-[#111827] dark:text-white shadow-xs'
                  : 'text-[#6B7280] dark:text-slate-400'
              }`}
            >
              Create Free Account
            </button>
          </div>
        )}

        {/* Email / Password Form */}
        <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-3">
          {mode === 'signup' && (
            <div>
              <label
                htmlFor="auth-name"
                className="block text-xs font-semibold text-[#374151] dark:text-slate-200 mb-1"
              >
                Student or Parent Name
              </label>
              <input
                id="auth-name"
                type="text"
                placeholder="e.g., Aarav Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full text-sm rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-white px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-xs font-semibold text-[#374151] dark:text-slate-200 mb-1"
            >
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              placeholder="family@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full text-sm rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-white px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="auth-password"
                  className="text-xs font-semibold text-[#374151] dark:text-slate-200"
                >
                  Password
                </label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('reset');
                      setError(null);
                      setNotice(null);
                    }}
                    className="text-[11px] font-medium text-[#2563EB] dark:text-[#FBBF24] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full text-sm rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-white px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-[#FEF2F2] dark:bg-[#3A1618] border border-[#FECACA] dark:border-[#EF4444]/30 px-3 py-2 text-xs text-[#991B1B] dark:text-[#FCA5A5]">
              {error}
            </div>
          )}

          {notice && (
            <div className="rounded-xl bg-[#ECFDF5] dark:bg-[#064E3B]/40 border border-[#A7F3D0] dark:border-[#10B981]/30 px-3 py-2 text-xs text-[#065F46] dark:text-[#6EE7B7] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading !== null}
            className="w-full py-2.5 px-4 rounded-xl bg-[#111827] hover:bg-black dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Mail className="w-4 h-4" />
            {loading === 'email'
              ? 'Please wait…'
              : mode === 'reset'
                ? 'Send Reset Link'
                : mode === 'signup'
                  ? 'Create Free Account'
                  : 'Sign In with Email'}
          </button>

          {mode === 'reset' && (
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
                setNotice(null);
              }}
              className="w-full text-center text-xs font-medium text-[#6B7280] dark:text-slate-400 hover:underline cursor-pointer"
            >
              Back to Sign In
            </button>
          )}
        </form>

        <p className="text-[11px] text-center text-[#6B7280] dark:text-slate-400">
          Prefer not to sign in yet? You can use Study Sathi’s 30-day free trial immediately with no login or payment required.
        </p>
      </div>
    </div>
  );
}
