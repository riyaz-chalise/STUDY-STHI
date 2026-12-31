import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, Moon, Sun, User as UserIcon } from 'lucide-react';
import {
  formatAuthError,
  resetPasswordWithEmail,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '../lib/firebase';
import { ThemeMode } from '../types/study';
import { BrandMark } from './BrandMark';

interface AuthGateProps {
  theme: ThemeMode;
  initialMode?: 'signin' | 'signup';
  onToggleTheme: () => void;
  onContinueLocal: () => void;
  onBackToHome?: () => void;
}

export function AuthGate({
  theme,
  initialMode = 'signin',
  onToggleTheme,
  onContinueLocal,
  onBackToHome,
}: AuthGateProps) {
  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleGoogle = async () => {
    setError(null);
    setLoading('google');
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(formatAuthError(err, 'Google Sign-In'));
    } finally {
      setLoading(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!email.trim()) {
      setError('Enter your email address.');
      return;
    }
    setLoading('email');
    try {
      if (mode === 'reset') {
        await resetPasswordWithEmail(email);
        void fetch('/api/notifications/events/account', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ eventType: 'user.password_reset_requested', email: email.trim() }),
        }).catch(() => {});
        setNotice('Password reset link sent. Check your inbox.');
      } else if (mode === 'signup') {
        if (!name.trim()) {
          setError('Enter your full name.');
          setLoading(null);
          return;
        }
        if (password.length < 6) {
          setError('Password must be at least 6 characters.');
          setLoading(null);
          return;
        }
        if (password !== confirmPassword) {
          setError('Passwords do not match.');
          setLoading(null);
          return;
        }
        await signUpWithEmail(email, password, name);
        void fetch('/api/notifications/events/account', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventType: 'user.registered',
            email: email.trim(),
            displayName: name.trim(),
          }),
        }).catch(() => {});
      } else {
        await signInWithEmail(email, password);
        void fetch('/api/notifications/events/account', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ eventType: 'user.logged_in', email: email.trim() }),
        }).catch(() => {});
      }
    } catch (err) {
      setError(formatAuthError(err, 'Email Authentication'));
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-[#F8FAFC] flex flex-col">
      {/* Minimal Header */}
      <header className="w-full px-6 py-4 flex items-center justify-between max-w-5xl mx-auto">
        <div className="inline-flex items-center gap-3">
          {onBackToHome && (
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-xs font-semibold text-[#374151] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
          )}
          <button
            type="button"
            onClick={onBackToHome}
            className={`inline-flex items-center ${onBackToHome ? 'cursor-pointer' : ''}`}
          >
            <BrandMark variant="horizontal" size="md" />
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label="Toggle color theme"
          className="p-2 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-[#374151] dark:text-slate-200 cursor-pointer"
        >
          {theme === 'night' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      {/* Direct Centered Auth Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-[440px] rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold tracking-tight">
              {mode === 'signup'
                ? 'Create your account'
                : mode === 'reset'
                  ? 'Reset password'
                  : 'Sign in to Study Sathi'}
            </h1>
            <p className="text-sm text-[#6B7280] dark:text-slate-400">
              {mode === 'signup'
                ? 'Start Free Forever — open to students worldwide with no card required.'
                : mode === 'reset'
                  ? 'We will email you a password reset link.'
                  : 'Access your AI tutor, quizzes, Mistake Vault, and saved progress.'}
            </p>
          </div>

          {mode !== 'reset' && (
            <>
              <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-[#0B1021] text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setError(null);
                  }}
                  className={`py-2 rounded-lg cursor-pointer ${
                    mode === 'signin'
                      ? 'bg-white dark:bg-[#1E2749] text-[#111827] dark:text-white shadow-xs'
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
                  className={`py-2 rounded-lg cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-white dark:bg-[#1E2749] text-[#111827] dark:text-white shadow-xs'
                      : 'text-[#6B7280] dark:text-slate-400'
                  }`}
                >
                  Sign Up
                </button>
              </div>

              <button
                type="button"
                disabled={loading !== null}
                onClick={() => void handleGoogle()}
                className="w-full py-2.5 px-3 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0B1021] text-xs font-semibold flex items-center justify-center gap-2 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer disabled:opacity-60"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                {loading === 'google' ? 'Connecting to Google…' : 'Continue with Google'}
              </button>

              <div className="relative flex items-center">
                <div className="flex-grow border-t border-slate-200 dark:border-white/10" />
                <span className="mx-3 text-[11px] text-[#6B7280] dark:text-slate-400">or email</span>
                <div className="flex-grow border-t border-slate-200 dark:border-white/10" />
              </div>
            </>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
            {mode === 'signup' && (
              <div>
                <label htmlFor="gate-name" className="block text-xs font-medium mb-1">Full Name</label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="gate-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full text-sm rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] pl-9 pr-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="gate-email" className="block text-xs font-medium mb-1">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="gate-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full text-sm rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] pl-9 pr-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="gate-pw" className="text-xs font-medium">Password</label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('reset');
                        setError(null);
                      }}
                      className="text-[11px] font-medium text-[#2563EB] dark:text-[#FBBF24] hover:underline cursor-pointer"
                    >
                      Forgot?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="gate-pw"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full text-sm rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] pl-9 pr-10 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {mode === 'signup' && (
              <div>
                <label htmlFor="gate-confirm" className="block text-xs font-medium mb-1">Confirm Password</label>
                <input
                  id="gate-confirm"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full text-sm rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
            )}

            {error && (
              <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 p-3 text-xs text-red-700 dark:text-red-300">
                {error}
              </div>
            )}
            {notice && (
              <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/30 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                {notice}
              </div>
            )}

            <button
              type="submit"
              disabled={loading !== null}
              className="w-full py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021] text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {loading === 'email'
                ? 'Please wait…'
                : mode === 'reset'
                  ? 'Send Reset Link'
                  : mode === 'signup'
                    ? 'Create Account'
                    : 'Sign In'}
            </button>

            {mode === 'reset' && (
              <button
                type="button"
                onClick={() => setMode('signin')}
                className="w-full text-center text-xs text-[#6B7280] dark:text-slate-400 hover:underline cursor-pointer"
              >
                Back to Sign In
              </button>
            )}
          </form>

          <div className="pt-4 border-t border-slate-100 dark:border-white/10 text-center">
            <button
              type="button"
              onClick={onContinueLocal}
              className="text-xs font-medium text-[#6B7280] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white underline underline-offset-4 cursor-pointer"
            >
              Open dashboard in local mode (no account)
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
