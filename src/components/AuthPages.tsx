import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Loader2,
  MailCheck,
  Moon,
  Shield,
  Sun,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  confirmPasswordResetWithCode,
  formatAuthError,
  reloadCurrentUser,
  resendVerificationEmail,
  requestParentStudentLink,
  resetPasswordWithEmail,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
  verifyEmailWithCode,
} from '../lib/firebase';
import { GradeBand, LanguagePref, ThemeMode } from '../types/study';
import { AccountRole } from './AuthModal';

export type AuthRoutePath =
  | '/login'
  | '/signup'
  | '/forgot-password'
  | '/reset-password'
  | '/verify-email';

interface AuthPagesProps {
  path: AuthRoutePath;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (path: string) => void;
  currentUser: User | null;
  onUserUpdated: (user: User | null) => void;
  onRoleChosen: (role: AccountRole) => void;
  onAuthSuccess?: (user: User, explicitRole?: AccountRole) => void;
  gradeBand?: GradeBand;
  onGradeChosen?: (band: GradeBand) => void;
}

export function AuthPages({
  path,
  theme,
  onToggleTheme,
  onNavigate,
  currentUser,
  onUserUpdated,
  onRoleChosen,
  onAuthSuccess,
  gradeBand = '9-10',
  onGradeChosen,
}: AuthPagesProps) {
  const [role, setRole] = useState<'student' | 'parent'>('student');
  const [selectedGrade, setSelectedGrade] = useState<GradeBand>(gradeBand);
  const [preferredLang, setPreferredLang] = useState<LanguagePref>('both');
  const [childLinkCode, setChildLinkCode] = useState('');
  const [parentSignupEnabled, setParentSignupEnabled] = useState(true);
  const [maintenanceBanner, setMaintenanceBanner] = useState('');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [oobCode, setOobCode] = useState('');
  const [nextQuery, setNextQuery] = useState('');

  useEffect(() => {
    setError(null);
    setNotice(null);
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      setOobCode(params.get('oobCode') || '');
      const rawNext = params.get('next') || '';
      setNextQuery(rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '');
    }
    if (path === '/signup') {
      fetch('/api/auth/parent-code-status')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d) {
            setParentSignupEnabled(d.parentSignupEnabled !== false);
            setMaintenanceBanner(String(d.maintenanceBanner || ''));
          }
        })
        .catch(() => {});
    }
  }, [path]);

  // Auto-handle ?oobCode= on /verify-email
  useEffect(() => {
    if (path !== '/verify-email' || !oobCode) return;
    let active = true;
    setLoading('verify-code');
    verifyEmailWithCode(oobCode)
      .then(() => {
        if (!active) return;
        setNotice('Email verified successfully. Cloud sync and workspace access are now enabled.');
        if (currentUser) {
          void reloadCurrentUser().then((u) => onUserUpdated(u));
        }
      })
      .catch(() => {
        if (!active) return;
        setError('This verification link is invalid or expired. Request a fresh link below.');
      })
      .finally(() => {
        if (active) setLoading(null);
      });
    return () => {
      active = false;
    };
  }, [path, oobCode, currentUser, onUserUpdated]);

  const redirectForRole = (selectedRole: AccountRole) => {
    if (nextQuery) {
      onNavigate(nextQuery);
      return;
    }
    if (selectedRole === 'parent') onNavigate('/parent/dashboard');
    else onNavigate('/app/dashboard');
  };

  const buildAuthLink = (target: '/login' | '/signup') =>
    nextQuery ? `${target}?next=${encodeURIComponent(nextQuery)}` : target;

  const tryLinkChildAccount = async (user: User) => {
    const cleaned = childLinkCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!cleaned) return;
    try {
      await requestParentStudentLink(user, cleaned);
    } catch {
      // Non-blocking: account is already created; parent can retry code inside Parent Portal
    }
  };

  const registerProfileOnServer = async (
    user: User,
    targetRole: 'student' | 'parent',
  ): Promise<AccountRole> => {
    const resp = await fetch('/api/auth/register-profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        uid: user.uid,
        email: user.email || '',
        displayName: user.displayName || name.trim() || 'Gyanzy Learner',
        role: targetRole,
        gradeBand: selectedGrade,
        language: preferredLang,
      }),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      throw new Error(data.error || 'Could not complete account setup.');
    }
    const confirmedRole = (data.user?.role === 'parent' ? 'parent' : 'student') as AccountRole;
    return confirmedRole;
  };

  const handleGoogle = async () => {
    setError(null);
    setNotice(null);
    setLoading('google');
    try {
      const user = await signInWithGoogle();
      onUserUpdated(user);

      let resolvedRole: AccountRole | undefined;
      if (path === '/signup') {
        resolvedRole = await registerProfileOnServer(user, role);
        if (resolvedRole === 'parent' && childLinkCode.trim()) {
          await tryLinkChildAccount(user);
        }
        onRoleChosen(resolvedRole);
        onGradeChosen?.(selectedGrade);
      } else {
        // Login: fetch existing role from server registry if available
        const statusResp = await fetch(`/api/auth/profile-status?uid=${encodeURIComponent(user.uid)}`);
        if (statusResp.ok) {
          const st = await statusResp.json();
          if (st.found && st.status === 'suspended') {
            setError('This account has been suspended. Please contact support.');
            return;
          }
          if (st.found && (st.role === 'parent' || st.role === 'student' || st.role === 'teacher')) {
            resolvedRole = st.role;
            onRoleChosen(st.role);
          } else {
            await registerProfileOnServer(user, 'student');
            resolvedRole = 'student';
          }
        }
      }

      if (onAuthSuccess) {
        onAuthSuccess(user, resolvedRole);
      } else {
        redirectForRole(resolvedRole || 'student');
      }
    } catch (err) {
      setError(err instanceof Error && !err.message.includes('Firebase:') ? err.message : formatAuthError(err, 'Google Sign-In'));
    } finally {
      setLoading(null);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!email.trim() || !password) {
      setError('Enter your email address and password.');
      return;
    }
    setLoading('login');
    try {
      const user = await signInWithEmail(email, password);
      onUserUpdated(user);

      let resolvedRole: AccountRole | undefined;
      const statusResp = await fetch(`/api/auth/profile-status?uid=${encodeURIComponent(user.uid)}`);
      if (statusResp.ok) {
        const st = await statusResp.json();
        if (st.found && st.status === 'suspended') {
          setError('This account has been suspended. Please contact support.');
          return;
        }
        if (st.found && (st.role === 'parent' || st.role === 'student' || st.role === 'teacher')) {
          resolvedRole = st.role;
          onRoleChosen(st.role);
        }
      }

      if (onAuthSuccess) {
        onAuthSuccess(user, resolvedRole);
      } else {
        redirectForRole(resolvedRole || 'student');
      }
    } catch (err) {
      setError(formatAuthError(err, 'Email Sign-In'));
    } finally {
      setLoading(null);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!name.trim()) {
      setError('Enter your full name.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading('signup');
    try {
      const user = await signUpWithEmail(email, password, name);
      const confirmedRole = await registerProfileOnServer(user, role);
      if (confirmedRole === 'parent' && childLinkCode.trim()) {
        await tryLinkChildAccount(user);
      }
      onRoleChosen(confirmedRole);
      onGradeChosen?.(selectedGrade);
      onUserUpdated(user);
      onNavigate('/verify-email');
    } catch (err) {
      setError(err instanceof Error && !err.message.includes('Firebase:') ? err.message : formatAuthError(err, 'Registration'));
    } finally {
      setLoading(null);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!email.trim()) {
      setError('Enter the email address registered to your account.');
      return;
    }
    setLoading('forgot');
    try {
      await resetPasswordWithEmail(email);
      setNotice('If an account exists for that email, a password reset link has been sent.');
    } catch (err) {
      setError(formatAuthError(err, 'Password Reset'));
    } finally {
      setLoading(null);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!oobCode.trim()) {
      setError('Missing reset code. Open the full link sent to your email or request a new reset link.');
      return;
    }
    if (password.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading('reset');
    try {
      await confirmPasswordResetWithCode(oobCode, password);
      setNotice('Password updated. You can now sign in with your new password.');
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(formatAuthError(err, 'Password Reset'));
    } finally {
      setLoading(null);
    }
  };

  const handleResend = async () => {
    setError(null);
    setNotice(null);
    setLoading('resend');
    try {
      await resendVerificationEmail();
      setNotice('Verification link sent to your email inbox.');
    } catch (err) {
      setError(formatAuthError(err, 'Email Verification'));
    } finally {
      setLoading(null);
    }
  };

  const handleRefreshVerified = async () => {
    setError(null);
    setNotice(null);
    setLoading('refresh');
    try {
      const refreshed = await reloadCurrentUser();
      onUserUpdated(refreshed);
      if (refreshed?.emailVerified) {
        setNotice('Email confirmed! Redirecting to your workspace…');
        window.setTimeout(() => {
          if (onAuthSuccess) onAuthSuccess(refreshed);
          else onNavigate('/app/dashboard');
        }, 700);
      } else {
        setError('Not verified yet. Click the link inside your email inbox first.');
      }
    } catch {
      setError('Could not refresh account status right now.');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-[#F8FAFC]">
      <header className="w-full max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B5563] dark:text-slate-300 hover:text-[#111827] dark:hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Home
          </button>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">/</span>
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="inline-flex items-center gap-2 font-display font-bold text-base"
          >
            <img
              src="/assets/aistudio/image_5b3e3bce_9112a767.jpg"
              alt="Gyanzy"
              className="w-6 h-6 rounded-md bg-white object-contain"
            />
            <span>Gyanzy</span>
          </a>
        </div>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label="Toggle color theme"
          className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] cursor-pointer"
        >
          {theme === 'night' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 sm:p-8 shadow-xs space-y-6">
          {maintenanceBanner && path === '/signup' && (
            <div className="rounded-lg bg-amber-50 dark:bg-[#2B2110] border border-amber-200 dark:border-amber-500/30 p-3 text-xs text-amber-900 dark:text-amber-100">
              {maintenanceBanner}
            </div>
          )}

          {(path === '/login' || path === '/signup') && (
            <>
              <div className="space-y-1">
                <h1 className="font-display text-2xl font-bold tracking-tight">
                  {path === '/signup' ? 'How will you use Gyanzy?' : 'Sign in to Gyanzy'}
                </h1>
                <p className="text-xs text-[#6B7280] dark:text-slate-400">
                  {path === '/signup'
                    ? 'Choose your account type. Roles are locked after registration for security.'
                    : 'Sign in with your account to access saved learning, tutor history, and mock tests.'}
                </p>
              </div>

              {path === '/signup' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setRole('student');
                        setError(null);
                      }}
                      className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        role === 'student'
                          ? 'bg-[#EFF6FF] dark:bg-[#1E294D] border-[#2563EB] dark:border-[#FBBF24]'
                          : 'border-slate-200 dark:border-white/15 hover:bg-slate-50 dark:hover:bg-white/5'
                      }`}
                    >
                      <GraduationCap
                        className={`w-5 h-5 mb-2 ${
                          role === 'student' ? 'text-[#2563EB] dark:text-[#FBBF24]' : 'text-slate-500'
                        }`}
                      />
                      <div className="text-sm font-bold text-[#111827] dark:text-white">Student</div>
                      <div className="text-[11px] text-[#6B7280] dark:text-slate-400 mt-0.5">
                        Learn, ask AI Tutor &amp; practice mocks
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setRole('parent');
                        setError(null);
                      }}
                      className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        role === 'parent'
                          ? 'bg-[#EFF6FF] dark:bg-[#1E294D] border-[#2563EB] dark:border-[#FBBF24]'
                          : 'border-slate-200 dark:border-white/15 hover:bg-slate-50 dark:hover:bg-white/5'
                      }`}
                    >
                      <Shield
                        className={`w-5 h-5 mb-2 ${
                          role === 'parent' ? 'text-[#2563EB] dark:text-[#FBBF24]' : 'text-slate-500'
                        }`}
                      />
                      <div className="text-sm font-bold text-[#111827] dark:text-white">Parent</div>
                      <div className="text-[11px] text-[#6B7280] dark:text-slate-400 mt-0.5">
                        Requires access code
                      </div>
                    </button>
                  </div>

                  {role === 'student' && (
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div>
                        <label htmlFor="signup-grade" className="block text-[11px] font-semibold mb-1 text-[#4B5563] dark:text-slate-300">
                          Class / Grade Band
                        </label>
                        <select
                          id="signup-grade"
                          value={selectedGrade}
                          onChange={(e) => setSelectedGrade(e.target.value as GradeBand)}
                          className="w-full text-xs rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-2.5 py-2"
                        >
                          <option value="1-5">Classes 1–5</option>
                          <option value="6-8">Classes 6–8 (BLE)</option>
                          <option value="9-10">Classes 9–10 (SEE)</option>
                          <option value="11-12">Classes 11–12 (NEB)</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="signup-lang" className="block text-[11px] font-semibold mb-1 text-[#4B5563] dark:text-slate-300">
                          Preferred Language
                        </label>
                        <select
                          id="signup-lang"
                          value={preferredLang}
                          onChange={(e) => setPreferredLang(e.target.value as LanguagePref)}
                          className="w-full text-xs rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-2.5 py-2"
                        >
                          <option value="both">English + Nepali</option>
                          <option value="en">English</option>
                          <option value="ne">Nepali</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {role === 'parent' && (
                    <div className="space-y-2 rounded-xl bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200 dark:border-white/10 p-3.5">
                      <label
                        htmlFor="child-link-code"
                        className="flex items-center gap-1.5 text-xs font-semibold text-[#111827] dark:text-white"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#FBBF24]" />
                        Child&apos;s link code (optional now)
                      </label>
                      <input
                        id="child-link-code"
                        type="text"
                        autoComplete="off"
                        maxLength={8}
                        value={childLinkCode}
                        onChange={(e) => setChildLinkCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                        placeholder="e.g. A7K9P2"
                        className="w-full text-sm font-mono tracking-widest uppercase rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] px-3 py-2"
                      />
                      <p className="text-[11px] text-[#6B7280] dark:text-slate-400">
                        {!parentSignupEnabled
                          ? 'Parent registration is currently paused by the administrator.'
                          : 'Your child can create this 6-character code inside Student Settings. You can also enter it later in your Parent Portal. Progress is shared only after your child approves your request.'}
                      </p>
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                disabled={Boolean(loading) || (path === '/signup' && role === 'parent' && !parentSignupEnabled)}
                onClick={() => void handleGoogle()}
                className="w-full py-2.5 px-4 rounded-lg border border-slate-300 dark:border-white/20 bg-white dark:bg-[#0B1021] hover:bg-slate-50 dark:hover:bg-white/5 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {loading === 'google' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <span className="font-bold text-[#2563EB]">G</span>
                )}
                Continue with Google
              </button>

              <div className="flex items-center gap-3 text-[11px] text-[#6B7280] dark:text-slate-400">
                <div className="flex-1 h-px bg-slate-200 dark:bg-white/10" />
                <span>or with email</span>
                <div className="flex-1 h-px bg-slate-200 dark:bg-white/10" />
              </div>

              <form onSubmit={(e) => void (path === '/signup' ? handleSignup(e) : handleLogin(e))} className="space-y-3.5">
                {path === '/signup' && (
                  <div>
                    <label htmlFor="auth-name" className="block text-xs font-semibold mb-1">Full name</label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      maxLength={80}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2.5"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="block text-xs font-semibold mb-1">Email address</label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2.5"
                  />
                </div>

                <div>
                  <label htmlFor="auth-password" className="block text-xs font-semibold mb-1">Password</label>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2.5 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {path === '/signup' && (
                  <div>
                    <label htmlFor="auth-confirm" className="block text-xs font-semibold mb-1">Confirm password</label>
                    <input
                      id="auth-confirm"
                      type="password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2.5"
                    />
                  </div>
                )}

                {error && (
                  <div role="alert" className="rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 p-3 text-xs text-red-700 dark:text-red-300">
                    {error}
                  </div>
                )}

                {notice && (
                  <div role="status" className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/30 p-3 text-xs text-emerald-800 dark:text-emerald-200">
                    {notice}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={Boolean(loading) || (path === '/signup' && role === 'parent' && !parentSignupEnabled)}
                  className="w-full py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021] text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {loading === 'login' || loading === 'signup'
                    ? 'Please wait…'
                    : path === '/signup'
                      ? role === 'parent'
                        ? 'Create Parent Account'
                        : 'Create Student Account'
                      : 'Sign In'}
                </button>
              </form>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B7280] dark:text-slate-400">
                {path === '/login' ? (
                  <>
                    <button type="button" onClick={() => onNavigate('/forgot-password')} className="hover:underline cursor-pointer">
                      Forgot password?
                    </button>
                    <button type="button" onClick={() => onNavigate(buildAuthLink('/signup'))} className="font-semibold text-[#2563EB] dark:text-[#FBBF24] hover:underline cursor-pointer">
                      Create account
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={() => onNavigate(buildAuthLink('/login'))} className="font-semibold text-[#2563EB] dark:text-[#FBBF24] hover:underline cursor-pointer">
                    Already have an account? Sign in
                  </button>
                )}
              </div>
            </>
          )}

          {path === '/forgot-password' && (
            <form onSubmit={(e) => void handleForgot(e)} className="space-y-4">
              <div className="space-y-1">
                <h1 className="font-display text-2xl font-bold tracking-tight">Recover password</h1>
                <p className="text-xs text-[#6B7280] dark:text-slate-400">
                  We’ll send a Firebase password reset link to your email address.
                </p>
              </div>
              <div>
                <label htmlFor="forgot-email" className="block text-xs font-semibold mb-1">Email address</label>
                <input
                  id="forgot-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2.5"
                />
              </div>
              {error && <div className="rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 p-3 text-xs text-red-700 dark:text-red-300">{error}</div>}
              {notice && <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/30 p-3 text-xs text-emerald-800 dark:text-emerald-200">{notice}</div>}
              <button type="submit" disabled={Boolean(loading)} className="w-full py-2.5 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-sm font-semibold cursor-pointer disabled:opacity-60">
                {loading === 'forgot' ? 'Sending…' : 'Send Reset Link'}
              </button>
              <button type="button" onClick={() => onNavigate('/login')} className="w-full text-xs text-[#6B7280] dark:text-slate-400 hover:underline cursor-pointer">
                Back to Sign In
              </button>
            </form>
          )}

          {path === '/reset-password' && (
            <form onSubmit={(e) => void handleResetPassword(e)} className="space-y-4">
              <div className="space-y-1">
                <h1 className="font-display text-2xl font-bold tracking-tight">Set a new password</h1>
                <p className="text-xs text-[#6B7280] dark:text-slate-400">
                  Enter your new password below using the recovery link from your inbox.
                </p>
              </div>
              {!oobCode && (
                <div>
                  <label htmlFor="reset-code" className="block text-xs font-semibold mb-1">Reset code (from email link)</label>
                  <input
                    id="reset-code"
                    type="text"
                    required
                    value={oobCode}
                    onChange={(e) => setOobCode(e.target.value)}
                    className="w-full text-sm font-mono rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2.5"
                  />
                </div>
              )}
              <div>
                <label htmlFor="new-pass" className="block text-xs font-semibold mb-1">New password</label>
                <input
                  id="new-pass"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2.5"
                />
              </div>
              <div>
                <label htmlFor="confirm-new-pass" className="block text-xs font-semibold mb-1">Confirm new password</label>
                <input
                  id="confirm-new-pass"
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2.5"
                />
              </div>
              {error && <div className="rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 p-3 text-xs text-red-700 dark:text-red-300">{error}</div>}
              {notice && <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/30 p-3 text-xs text-emerald-800 dark:text-emerald-200">{notice}</div>}
              <button type="submit" disabled={Boolean(loading)} className="w-full py-2.5 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-sm font-semibold cursor-pointer disabled:opacity-60">
                {loading === 'reset' ? 'Updating…' : 'Update Password'}
              </button>
              <button type="button" onClick={() => onNavigate('/login')} className="w-full text-xs text-[#6B7280] dark:text-slate-400 hover:underline cursor-pointer">
                Return to Sign In
              </button>
            </form>
          )}

          {path === '/verify-email' && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <MailCheck className="w-6 h-6 text-[#2563EB] dark:text-[#FBBF24]" />
                <h1 className="font-display text-2xl font-bold tracking-tight">Verify your email</h1>
              </div>
              <p className="text-xs leading-relaxed text-[#6B7280] dark:text-slate-400">
                Cloud sync and saved history require a verified email address.
                {currentUser?.email ? ` Sent to ${currentUser.email}.` : ''}
              </p>

              {error && <div className="rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 p-3 text-xs text-red-700 dark:text-red-300">{error}</div>}
              {notice && (
                <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/30 p-3 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{notice}</span>
                </div>
              )}

              {currentUser && !currentUser.emailVerified && (
                <div className="space-y-2.5">
                  <button
                    type="button"
                    disabled={Boolean(loading)}
                    onClick={() => void handleRefreshVerified()}
                    className="w-full py-2.5 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-sm font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {loading === 'refresh' ? 'Checking…' : 'I’ve verified — continue'}
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(loading)}
                    onClick={() => void handleResend()}
                    className="w-full py-2.5 rounded-lg border border-slate-300 dark:border-white/20 text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {loading === 'resend' ? 'Sending…' : 'Resend verification email'}
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  if (currentUser && onAuthSuccess) onAuthSuccess(currentUser);
                  else onNavigate('/login');
                }}
                className="w-full py-2 rounded-lg text-xs font-medium text-[#6B7280] dark:text-slate-400 hover:underline cursor-pointer"
              >
                {currentUser ? 'Continue to your dashboard' : 'Go to Sign In'}
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
