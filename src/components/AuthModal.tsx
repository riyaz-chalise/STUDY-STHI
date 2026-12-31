import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  formatAuthError,
  resetPasswordWithEmail,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '../lib/firebase';

export type AccountRole = 'student' | 'parent' | 'teacher';

interface AuthModalProps {
  open: boolean;
  initialMode?: 'signin' | 'signup';
  onClose: () => void;
  onSuccess?: (role?: AccountRole, isNewSignup?: boolean) => void;
}

function getPasswordStrength(pw: string): { score: number; label: string; color: string } {
  if (!pw) return { score: 0, label: '', color: 'bg-slate-200 dark:bg-white/10' };
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-[#EF4444]' };
  if (score === 2) return { score: 2, label: 'Fair', color: 'bg-[#F59E0B]' };
  if (score === 3) return { score: 3, label: 'Good', color: 'bg-[#2563EB]' };
  return { score: 4, label: 'Strong', color: 'bg-[#10B981]' };
}

export function AuthModal({
  open,
  initialMode = 'signin',
  onClose,
  onSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>(initialMode);
  const [role, setRole] = useState<AccountRole>('student');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError(null);
      setNotice(null);
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
    }
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const strength = getPasswordStrength(password);

  const finishSuccess = (isNewSignup = false) => {
    setError(null);
    setNotice(null);
    setPassword('');
    setConfirmPassword('');
    try {
      localStorage.setItem('study-sathi-role', role);
    } catch {
      // Ignore storage error
    }
    onSuccess?.(role, isNewSignup);
    onClose();
  };

  const handleGoogle = async () => {
    setError(null);
    setNotice(null);
    setLoading('google');
    try {
      await signInWithGoogle();
      finishSuccess(mode === 'signup');
    } catch (err) {
      setError(formatAuthError(err, 'Google Sign-In'));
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
        void fetch('/api/notifications/events/account', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ eventType: 'user.password_reset_requested', email: email.trim() }),
        }).catch(() => {});
        setNotice('Password reset link sent! Check your inbox and spam folder.');
      } else if (mode === 'signup') {
        if (!name.trim()) {
          setError('Please enter your name so we can personalize your dashboard.');
          setLoading(null);
          return;
        }
        if (password.length < 6) {
          setError('Password must be at least 6 characters long.');
          setLoading(null);
          return;
        }
        if (password !== confirmPassword) {
          setError('Passwords do not match. Please re-enter carefully.');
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
        finishSuccess(true);
      } else {
        await signInWithEmail(email, password);
        void fetch('/api/notifications/events/account', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ eventType: 'user.logged_in', email: email.trim() }),
        }).catch(() => {});
        finishSuccess(false);
      }
    } catch (err) {
      setError(formatAuthError(err, 'Email Sign-In'));
    } finally {
      setLoading(null);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1021]/70 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-[820px] max-h-[92vh] overflow-y-auto rounded-[28px] bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 shadow-[0_32px_90px_rgba(11,16,33,0.45)] grid grid-cols-1 md:grid-cols-12"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Left Modern Brand Showcase Panel */}
            <div className="hidden md:flex md:col-span-5 flex-col justify-between p-7 bg-[#11141C] dark:bg-[#0B1021] text-white relative overflow-hidden">
              <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-[#2563EB]/25 blur-3xl pointer-events-none" />
              <div className="absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-[#FBBF24]/15 blur-3xl pointer-events-none" />

              <div className="relative z-10 space-y-5">
                <div className="inline-flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl bg-white inline-flex items-center justify-center overflow-hidden shadow-sm shrink-0">
                    <img
                      src="/assets/aistudio/image_5b3e3bce_9112a767.jpg"
                      alt="Study Sathi logo"
                      className="w-full h-full object-contain scale-110"
                    />
                  </span>
                  <span className="font-display font-bold text-base tracking-tight">Study Sathi</span>
                </div>

                <div className="rounded-2xl bg-[#F4F3EE] p-2 shadow-lg ring-1 ring-white/20 overflow-hidden">
                  <img
                    src="/assets/aistudio/image_ceea99f8_6fc657c2.jpg"
                    alt="Study Sathi felt mascot logo"
                    className="w-full h-44 object-cover rounded-xl"
                  />
                </div>

                <div>
                  <h4 className="font-display text-2xl font-extrabold tracking-tight leading-snug">
                    One calm account for study proof &amp; cloud sync.
                  </h4>
                  <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                    Save XP, Mistake Vault cards, Focus Lock PIN, and Friday WhatsApp reports safely across phone and laptop.
                  </p>
                </div>
              </div>

              <div className="relative z-10 space-y-2.5 pt-6 border-t border-white/10 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0" />
                  <span>Private owner-only Firestore security</span>
                </div>
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#FBBF24] shrink-0" />
                  <span>Free Forever plan included · zero ads</span>
                </div>
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#60A5FA] shrink-0" />
                  <span>Instant sync for Classes 1–12 (CDC &amp; NEB)</span>
                </div>
              </div>
            </div>

            {/* Right Auth Form Panel */}
            <div className="md:col-span-7 p-6 sm:p-8 space-y-5">
              {/* Header */}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold text-[#059669] dark:text-[#10B981] uppercase tracking-wider">
                    {mode === 'signup'
                      ? 'Start Free · 30 Seconds'
                      : mode === 'reset'
                        ? 'Account Recovery'
                        : 'Welcome Back'}
                  </p>
                  <h3
                    id="auth-modal-title"
                    className="font-display text-2xl font-extrabold tracking-tight text-[#111827] dark:text-white mt-0.5"
                  >
                    {mode === 'signup'
                      ? 'Create Your Account'
                      : mode === 'reset'
                        ? 'Reset Password'
                        : 'Sign In to Dashboard'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close sign-in modal"
                  className="p-2 rounded-xl text-slate-400 hover:text-[#111827] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Tab Switcher */}
              {mode !== 'reset' && (
                <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-100 dark:bg-[#0B1021] border border-slate-200/70 dark:border-white/10 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signin');
                      setError(null);
                      setNotice(null);
                    }}
                    className={`py-2 rounded-xl transition-all cursor-pointer ${
                      mode === 'signin'
                        ? 'bg-white dark:bg-[#1E2749] text-[#111827] dark:text-white shadow-sm'
                        : 'text-[#6B7280] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setError(null);
                      setNotice(null);
                    }}
                    className={`py-2 rounded-xl transition-all cursor-pointer ${
                      mode === 'signup'
                        ? 'bg-white dark:bg-[#1E2749] text-[#111827] dark:text-white shadow-sm'
                        : 'text-[#6B7280] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white'
                    }`}
                  >
                    Sign Up Free
                  </button>
                </div>
              )}

              {/* Social Providers */}
              {mode !== 'reset' && (
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => void handleGoogle()}
                    disabled={loading !== null}
                    className="w-full py-2.5 px-3.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0B1021] hover:bg-slate-50 dark:hover:bg-white/5 text-xs font-semibold text-[#111827] dark:text-white flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    {loading === 'google' ? 'Connecting…' : 'Continue with Google'}
                  </button>

                  <div className="relative flex items-center py-0.5">
                    <div className="flex-grow border-t border-slate-200 dark:border-white/10" />
                    <span className="shrink-0 mx-3 text-[11px] font-medium text-[#6B7280] dark:text-slate-400">
                      or continue with email
                    </span>
                    <div className="flex-grow border-t border-slate-200 dark:border-white/10" />
                  </div>
                </div>
              )}

              {/* Form */}
              <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-3.5">
                {mode === 'signup' && (
                  <>
                    <div>
                      <span className="block text-xs font-semibold text-[#374151] dark:text-slate-200 mb-1.5">
                        I am joining as a
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { id: 'student', label: 'Student' },
                            { id: 'parent', label: 'Parent' },
                            { id: 'teacher', label: 'Teacher' },
                          ] as { id: AccountRole; label: string }[]
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setRole(opt.id)}
                            className={`py-2 px-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                              role === opt.id
                                ? 'bg-[#EFF6FF] dark:bg-[#1E294D] border-[#2563EB] dark:border-[#FBBF24] text-[#1D4ED8] dark:text-[#FBBF24]'
                                : 'border-slate-200 dark:border-white/15 text-[#4B5563] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="auth-name"
                        className="block text-xs font-semibold text-[#374151] dark:text-slate-200 mb-1"
                      >
                        Full Name
                      </label>
                      <div className="relative">
                        <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="auth-name"
                          type="text"
                          required
                          placeholder="e.g., Aarav Sharma"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full text-sm rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-white pl-9 pr-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#2563EB] dark:focus:ring-[#FBBF24]"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-semibold text-[#374151] dark:text-slate-200 mb-1"
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="family@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full text-sm rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-white pl-9 pr-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#2563EB] dark:focus:ring-[#FBBF24]"
                    />
                  </div>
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
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                        placeholder="Minimum 6 characters"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full text-sm rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-white pl-9 pr-10 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#2563EB] dark:focus:ring-[#FBBF24]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#111827] dark:hover:text-white cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    {mode === 'signup' && password.length > 0 && (
                      <div className="mt-2 flex items-center gap-2">
                        <div className="flex-1 grid grid-cols-4 gap-1">
                          {[1, 2, 3, 4].map((lvl) => (
                            <div
                              key={lvl}
                              className={`h-1 rounded-full transition-colors ${
                                lvl <= strength.score
                                  ? strength.color
                                  : 'bg-slate-200 dark:bg-white/10'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-[10px] font-mono text-[#6B7280] dark:text-slate-400 w-10 text-right">
                          {strength.label}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {mode === 'signup' && (
                  <div>
                    <label
                      htmlFor="auth-confirm-password"
                      className="block text-xs font-semibold text-[#374151] dark:text-slate-200 mb-1"
                    >
                      Confirm Password
                    </label>
                    <input
                      id="auth-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      placeholder="Re-enter password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full text-sm rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-white px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#2563EB] dark:focus:ring-[#FBBF24]"
                    />
                  </div>
                )}

                {error && (
                  <div className="rounded-xl bg-[#FEF2F2] dark:bg-[#3A1618] border border-[#FECACA] dark:border-[#EF4444]/30 px-3.5 py-2.5 text-xs text-[#991B1B] dark:text-[#FCA5A5]">
                    {error}
                  </div>
                )}

                {notice && (
                  <div className="rounded-xl bg-[#ECFDF5] dark:bg-[#064E3B]/40 border border-[#A7F3D0] dark:border-[#10B981]/30 px-3.5 py-2.5 text-xs text-[#065F46] dark:text-[#6EE7B7] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{notice}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading !== null}
                  className="w-full py-3 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021] text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 shadow-sm"
                >
                  {loading === 'email'
                    ? 'Please wait…'
                    : mode === 'reset'
                      ? 'Send Password Reset Link'
                      : mode === 'signup'
                        ? 'Create Free Account & Open Dashboard'
                        : 'Sign In & Open Dashboard'}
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

              <p className="text-[11px] text-center text-[#6B7280] dark:text-slate-400 leading-relaxed">
                No card or eSewa needed today. Your Free Forever study studio stays accessible anytime.
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
