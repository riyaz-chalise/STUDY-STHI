import { useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import type { User } from 'firebase/auth';
import { onAuthStateChanged } from 'firebase/auth';
import { AiHomeworkWorkspace } from './components/AiHomeworkWorkspace';
import { StudyPackHub } from './components/StudyPackHub';
import { InteractiveExplorers } from './components/InteractiveExplorers';
import { GradeMockStudio } from './components/GradeMockStudio';
import { SureShotVault } from './components/SureShotVault';
import { TrialModal } from './components/TrialModal';
import { FocusSessionModal } from './components/FocusSessionModal';
import { OfflineIndicator } from './components/PWAInstallButton';
import { AccountRole } from './components/AuthModal';
import { AuthPages, AuthRoutePath } from './components/AuthPages';
import { EsewaPaymentModal } from './components/EsewaPaymentModal';
import { AdminPanelModal } from './components/AdminPanelModal';
import { AccountSettingsModal } from './components/AccountSettingsModal';
import { LegalModal } from './components/LegalModal';
import { ActivityEvent, OverviewPanel, QuizAttempt } from './components/OverviewPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { PUBLIC_PATHS, PublicPath, PublicPages } from './components/PublicPages';
import {
  STUDENT_APP_PATHS,
  StudentAppPath,
  StudentAppShell,
} from './components/StudentAppShell';
import {
  CalendarTasksPage,
  FlashcardsPage,
  FocusTimerPage,
  LocalFocusSession,
  LocalTask,
  MistakeVaultPage,
  ProgressPage,
  StudentParentLinkCard,
} from './components/StudentPages';
import { ParentPortalPage } from './components/ParentPortalPage';
import { TeacherPortalPage } from './components/TeacherPortalPage';
import { AdminDashboardPage } from './components/AdminDashboardPage';
import { NotesLibraryPage } from './components/NotesLibraryPage';
import { CurriculumPage } from './components/CurriculumPage';
import { VoiceTutorPage } from './components/VoiceTutorPage';
import { CommunityPage } from './components/CommunityPage';
import { ReferralsPage } from './components/ReferralsPage';
import {
  clearPendingReferralCode,
  getPendingReferralCode,
  savePendingReferralCode,
  trackEvent,
} from './lib/analytics';
import { applyRouteSeo } from './lib/seo';
import {
  auth,
  deleteTaskFromCloud,
  loadExamAttemptsFromCloud,
  loadStudyProfileFromCloud,
  loadStudySessionsFromCloud,
  loadTasksFromCloud,
  resendVerificationEmail,
  saveExamAttemptToCloud,
  saveStudyProfileToCloud,
  saveStudySessionToCloud,
  saveTaskToCloud,
  signOutUser,
  toggleTaskInCloud,
  updateAccountDisplayName,
} from './lib/firebase';
import {
  FocusSchedule,
  GradeBand,
  LanguagePref,
  MistakeItem,
  ProgressState,
  ThemeMode,
} from './types/study';

const STORAGE_KEY = 'study-sahi-state-v2';
const ACTIVITY_STORAGE_KEY = 'study-sathi-activity-v1';
const QUIZ_HISTORY_STORAGE_KEY = 'study-sathi-quiz-history-v1';
const TASKS_STORAGE_KEY = 'study-sathi-tasks-v1';
const SESSIONS_STORAGE_KEY = 'study-sathi-sessions-v1';
const ROLE_STORAGE_KEY = 'study-sathi-role-v1';

const DEFAULT_FOCUS_LOCK: FocusSchedule = {
  enabled: true,
  startTime: '19:00',
  endTime: '21:00',
  pinCode: '2082',
  blockedApps: {
    youtube: true,
    tiktok: true,
    instagram: true,
    games: true,
  },
};

const DEFAULT_PROGRESS: ProgressState = {
  xp: 0,
  streakDays: 0,
  coins: 0,
  completedQuizzes: 0,
  doubtsSolved: 0,
  chaptersPracticed: [],
  masteredFlashcards: [],
  mistakeVault: [],
  focusLock: DEFAULT_FOCUS_LOCK,
  rewardGoal: {
    title: 'Weekly family reward goal',
    targetStreakDays: 7,
    targetXp: 500,
  },
  offlineEnabled: false,
  leagueRegistered: false,
  selectedPlanId: 'free',
};

const AUTH_PATHS: AuthRoutePath[] = [
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
];

const LEGACY_REDIRECTS: Record<string, string> = {
  '/dashboard': '/app/dashboard',
  '/tutor': '/app/ai-tutor',
  '/checker': '/app/ai-tutor',
  '/packs': '/app/study-packs',
  '/mocks': '/app/exams',
  '/vault': '/app/question-bank',
  '/focus': '/app/focus',
  '/progress': '/app/progress',
  '/calendar': '/app/calendar',
  '/settings': '/app/settings',
  '/parents': '/parent/dashboard',
  '/parent': '/parent/dashboard',
  '/teacher': '/teacher/dashboard',
  '/admin': '/admin/dashboard',
  '/launch': '/admin/dashboard',
};

function normalizePath(raw: string): string {
  const clean = (raw || '/').split('?')[0].split('#')[0].replace(/\/+$/, '');
  return clean === '' ? '/' : clean.toLowerCase();
}

function isPublicPath(path: string): path is PublicPath {
  return PUBLIC_PATHS.includes(path as PublicPath);
}

function isAuthPath(path: string): path is AuthRoutePath {
  return AUTH_PATHS.includes(path as AuthRoutePath);
}

function ReferralLandingView({ code, onNavigate }: { code: string; onNavigate: (path: string) => void }) {
  useEffect(() => {
    savePendingReferralCode(code);
    void fetch('/api/referrals/track-click', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    }).catch(() => {});
    trackEvent('referral_click', code);
  }, [code]);

  return (
    <div className="min-h-screen bg-[var(--ss-canvas)] text-[var(--ss-ink)] flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-[var(--ss-radius-panel)] bg-[var(--ss-surface)] border border-[var(--ss-border)] p-8 text-center space-y-4">
        <div className="text-xs font-mono font-semibold text-[var(--ss-accent)]">INVITE CODE · {code}</div>
        <h1 className="text-2xl font-bold tracking-tight">You’re invited to Study Sathi</h1>
        <p className="text-sm text-[var(--ss-ink-secondary)]">
          Your referral code has been saved automatically. Create your free account to unlock hint-first AI tutoring, chapter notes, and exam prep.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/signup')}
          className="w-full h-11 rounded-[var(--ss-radius-control)] bg-[var(--ss-accent)] text-[var(--ss-accent-fg)] text-sm font-semibold cursor-pointer hover:opacity-95"
        >
          Create Free Account
        </button>
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="w-full text-xs text-[var(--ss-ink-muted)] hover:underline cursor-pointer"
        >
          Explore Study Sathi first
        </button>
      </div>
    </div>
  );
}

function isStudentAppPath(path: string): path is StudentAppPath {
  return STUDENT_APP_PATHS.includes(path as StudentAppPath);
}

function isProtectedPortalPath(path: string): boolean {
  return (
    isStudentAppPath(path) ||
    path === '/parent/dashboard' ||
    path === '/teacher/dashboard'
  );
}

function getDashboardPathForRole(accountRole: AccountRole): string {
  if (accountRole === 'parent') return '/parent/dashboard';
  if (accountRole === 'teacher') return '/teacher/dashboard';
  return '/app/dashboard';
}

function getSafeNextPath(search: string): string | null {
  try {
    const params = new URLSearchParams(search);
    const raw = params.get('next');
    if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return null;
    const norm = normalizePath(raw);
    if (AUTH_PATHS.includes(norm as AuthRoutePath)) return null;
    return raw;
  } catch {
    return null;
  }
}

export default function App() {
  const [routePath, setRoutePath] = useState<string>(() => {
    if (typeof window === 'undefined') return '/';
    const norm = normalizePath(window.location.pathname);
    return LEGACY_REDIRECTS[norm] || norm;
  });

  const navigate = useCallback((to: string) => {
    const rawPath = to.split('?')[0].split('#')[0];
    const queryAndHash = to.slice(rawPath.length);
    const norm = normalizePath(rawPath);
    const resolved = LEGACY_REDIRECTS[norm] || norm;
    const targetUrl = `${resolved}${queryAndHash}`;

    if (
      typeof window !== 'undefined' &&
      `${window.location.pathname}${window.location.search}${window.location.hash}` !== targetUrl
    ) {
      window.history.pushState({}, '', targetUrl);
    }
    setRoutePath(resolved);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const currentNorm = normalizePath(window.location.pathname);
    const mapped = LEGACY_REDIRECTS[currentNorm];
    if (mapped) {
      window.history.replaceState({}, '', `${mapped}${window.location.search}${window.location.hash}`);
    }
    const onPopState = () => {
      const next = normalizePath(window.location.pathname);
      setRoutePath(LEGACY_REDIRECTS[next] || next);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    applyRouteSeo(routePath);
    trackEvent('page_view', routePath, cloudUser?.uid);
  }, [routePath, cloudUser?.uid]);

  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('study-sahi-theme');
      return saved === 'night' ? 'night' : 'day';
    } catch {
      return 'day';
    }
  });

  const [gradeBand, setGradeBand] = useState<GradeBand>('9-10');
  const [role, setRole] = useState<AccountRole>(() => {
    try {
      const saved = localStorage.getItem(ROLE_STORAGE_KEY);
      if (saved === 'parent' || saved === 'teacher') return saved;
    } catch {
      // Ignore storage error
    }
    return 'student';
  });

  useEffect(() => {
    try {
      localStorage.setItem(ROLE_STORAGE_KEY, role);
    } catch {
      // Ignore storage error
    }
  }, [role]);

  const [progress, setProgress] = useState<ProgressState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ProgressState>;
        return {
          ...DEFAULT_PROGRESS,
          ...parsed,
          focusLock: {
            ...DEFAULT_FOCUS_LOCK,
            ...(parsed.focusLock ?? {}),
            blockedApps: {
              ...DEFAULT_FOCUS_LOCK.blockedApps,
              ...(parsed.focusLock?.blockedApps ?? {}),
            },
          },
          rewardGoal: {
            ...DEFAULT_PROGRESS.rewardGoal,
            ...(parsed.rewardGoal ?? {}),
          },
          mistakeVault: Array.isArray(parsed.mistakeVault) ? parsed.mistakeVault : [],
          masteredFlashcards: Array.isArray(parsed.masteredFlashcards)
            ? parsed.masteredFlashcards
            : [],
        };
      }
    } catch {
      // Ignore storage error
    }
    return DEFAULT_PROGRESS;
  });

  const [activityLog, setActivityLog] = useState<ActivityEvent[]>(() => {
    try {
      const raw = localStorage.getItem(ACTIVITY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return [];
  });

  const [quizHistory, setQuizHistory] = useState<QuizAttempt[]>(() => {
    try {
      const raw = localStorage.getItem(QUIZ_HISTORY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return [];
  });

  const [tasks, setTasks] = useState<LocalTask[]>(() => {
    try {
      const raw = localStorage.getItem(TASKS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return [];
  });

  const [sessions, setSessions] = useState<LocalFocusSession[]>(() => {
    try {
      const raw = localStorage.getItem(SESSIONS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return [];
  });

  const [practicedSureShotIds, setPracticedSureShotIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('study-sahi-sureshot-v1');
      if (raw) return JSON.parse(raw);
    } catch {
      // Ignore storage error
    }
    return [];
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'night') root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('study-sahi-theme', theme);
    } catch {
      // Ignore storage error
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage error
    }
  }, [progress]);

  useEffect(() => {
    try {
      localStorage.setItem(ACTIVITY_STORAGE_KEY, JSON.stringify(activityLog.slice(0, 60)));
    } catch {
      // Ignore storage error
    }
  }, [activityLog]);

  useEffect(() => {
    try {
      localStorage.setItem(QUIZ_HISTORY_STORAGE_KEY, JSON.stringify(quizHistory.slice(-40)));
    } catch {
      // Ignore storage error
    }
  }, [quizHistory]);

  useEffect(() => {
    try {
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks.slice(0, 100)));
    } catch {
      // Ignore storage error
    }
  }, [tasks]);

  useEffect(() => {
    try {
      localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions.slice(0, 100)));
    } catch {
      // Ignore storage error
    }
  }, [sessions]);

  const recordActivity = useCallback(
    (type: ActivityEvent['type'], title: string, detail: string) => {
      setActivityLog((prev) => [
        {
          id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          type,
          title,
          detail,
          timestamp: Date.now(),
        },
        ...prev.slice(0, 59),
      ]);
    },
    [],
  );

  const [queuedPrompt, setQueuedPrompt] = useState<{
    text: string;
    language: LanguagePref;
    imageDataUrl?: string;
    nonce: number;
  } | null>(null);
  const [tutorTab, setTutorTab] = useState<'tutor' | 'checker'>('tutor');

  const [trialModalState, setTrialModalState] = useState<{
    open: boolean;
    planId?: string;
    sibling?: boolean;
  }>({ open: false });
  const [focusTimerModalOpen, setFocusTimerModalOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<{ open: boolean; tab: 'privacy' | 'terms' }>({
    open: false,
    tab: 'privacy',
  });
  const [esewaState, setEsewaState] = useState<{
    open: boolean;
    planName: string;
    amountNpr: number;
  }>({ open: false, planName: 'Board Pro', amountNpr: 399 });
  const [proStatus, setProStatus] = useState<{
    isPro: boolean;
    proPlan: string | null;
    pendingCount: number;
  }>({ isPro: false, proPlan: null, pendingCount: 0 });
  const [lastPaymentEmail, setLastPaymentEmail] = useState<string | null>(() => {
    try {
      return localStorage.getItem('study-sathi-last-email');
    } catch {
      return null;
    }
  });

  // Firebase Auth + Firestore live sync
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [roleResolvedUid, setRoleResolvedUid] = useState<string | null>(null);
  const [cloudStatus, setCloudStatus] = useState<'local' | 'syncing' | 'synced' | 'error'>('local');
  const [lastSyncedLabel, setLastSyncedLabel] = useState<string | null>(null);
  const hydratedUidRef = useRef<string | null>(null);
  const latestStateRef = useRef({ gradeBand, progress, role });

  useEffect(() => {
    latestStateRef.current = { gradeBand, progress, role };
  }, [gradeBand, progress, role]);

  const formatSyncTime = () => {
    const now = new Date();
    return `Last synced ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  const syncNowToCloud = useCallback(
    async (
      userToSync: User,
      grade: GradeBand,
      state: ProgressState,
      accountRole: AccountRole = latestStateRef.current.role,
    ) => {
      if (!userToSync.emailVerified) {
        setCloudStatus('local');
        return;
      }
      setCloudStatus('syncing');
      try {
        await saveStudyProfileToCloud(userToSync, grade, state, accountRole);
        setCloudStatus('synced');
        setLastSyncedLabel(formatSyncTime());
      } catch {
        setCloudStatus('error');
      }
    },
    [],
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setCloudUser(user);
      setAuthReady(true);
      if (!user) {
        hydratedUidRef.current = null;
        setRoleResolvedUid(null);
        setCloudStatus('local');
        setLastSyncedLabel(null);
        return;
      }

      void (async () => {
        setCloudStatus('syncing');
        try {
          const remote = await loadStudyProfileFromCloud(user.uid);
          if (remote) {
            const validGrades: GradeBand[] = ['1-5', '6-8', '9-10', '11-12'];
            if (
              typeof remote.gradeBand === 'string' &&
              validGrades.includes(remote.gradeBand as GradeBand)
            ) {
              setGradeBand(remote.gradeBand as GradeBand);
            }
            if (
              remote.role === 'student' ||
              remote.role === 'parent' ||
              remote.role === 'teacher'
            ) {
              setRole(remote.role);
            }
            setProgress((prev) => ({
              ...prev,
              xp: typeof remote.xp === 'number' ? remote.xp : prev.xp,
              streakDays: typeof remote.streakDays === 'number' ? remote.streakDays : prev.streakDays,
              coins: typeof remote.coins === 'number' ? remote.coins : prev.coins,
              completedQuizzes:
                typeof remote.completedQuizzes === 'number'
                  ? remote.completedQuizzes
                  : prev.completedQuizzes,
              doubtsSolved:
                typeof remote.doubtsSolved === 'number' ? remote.doubtsSolved : prev.doubtsSolved,
              selectedPlanId:
                typeof remote.selectedPlanId === 'string'
                  ? remote.selectedPlanId
                  : prev.selectedPlanId,
              offlineEnabled:
                typeof remote.offlineEnabled === 'boolean'
                  ? remote.offlineEnabled
                  : prev.offlineEnabled,
              leagueRegistered:
                typeof remote.leagueRegistered === 'boolean'
                  ? remote.leagueRegistered
                  : prev.leagueRegistered,
              focusLock: {
                ...prev.focusLock,
                enabled:
                  typeof remote.focusLockEnabled === 'boolean'
                    ? remote.focusLockEnabled
                    : prev.focusLock.enabled,
                startTime:
                  typeof remote.focusStartTime === 'string'
                    ? remote.focusStartTime
                    : prev.focusLock.startTime,
                endTime:
                  typeof remote.focusEndTime === 'string'
                    ? remote.focusEndTime
                    : prev.focusLock.endTime,
                pinCode:
                  typeof remote.parentPin === 'string' && /^\d{4}$/.test(remote.parentPin)
                    ? remote.parentPin
                    : prev.focusLock.pinCode,
              },
              rewardGoal: {
                ...prev.rewardGoal,
                title:
                  typeof remote.rewardTitle === 'string'
                    ? remote.rewardTitle
                    : prev.rewardGoal.title,
                targetStreakDays:
                  typeof remote.rewardTargetStreak === 'number'
                    ? remote.rewardTargetStreak
                    : prev.rewardGoal.targetStreakDays,
              },
            }));
            setCloudStatus('synced');
            setLastSyncedLabel(formatSyncTime());
          } else if (user.emailVerified) {
            await saveStudyProfileToCloud(
              user,
              latestStateRef.current.gradeBand,
              latestStateRef.current.progress,
              latestStateRef.current.role,
            );
            setCloudStatus('synced');
            setLastSyncedLabel(formatSyncTime());
          } else {
            setCloudStatus('local');
          }

          if (user.emailVerified) {
            const [remoteTasks, remoteSessions, remoteAttempts] = await Promise.all([
              loadTasksFromCloud(user.uid),
              loadStudySessionsFromCloud(user.uid),
              loadExamAttemptsFromCloud(user.uid),
            ]);

            if (remoteTasks.length > 0) {
              setTasks(
                (remoteTasks as Record<string, unknown>[]).map((t) => ({
                  id: String(t.id),
                  title: String(t.title || ''),
                  subject: String(t.subject || 'General'),
                  dueDate: String(t.dueDate || ''),
                  completed: Boolean(t.completed),
                })),
              );
            }
            if (remoteSessions.length > 0) {
              setSessions(
                (remoteSessions as Record<string, unknown>[]).map((s) => ({
                  id: String(s.id),
                  subject: String(s.subject || 'Study'),
                  durationMinutes: Number(s.durationMinutes || 0),
                  completedAt:
                    typeof (s.createdAt as { toMillis?: () => number } | undefined)?.toMillis ===
                    'function'
                      ? (s.createdAt as { toMillis: () => number }).toMillis()
                      : Date.now(),
                })),
              );
            }
            if (remoteAttempts.length > 0) {
              setQuizHistory(
                (remoteAttempts as Record<string, unknown>[])
                  .map((a) => ({
                    id: String(a.id),
                    topic: String(a.topic || 'Quiz'),
                    scorePercent: Number(a.scorePercent || 0),
                    timestamp:
                      typeof (a.createdAt as { toMillis?: () => number } | undefined)?.toMillis ===
                      'function'
                        ? (a.createdAt as { toMillis: () => number }).toMillis()
                        : Date.now(),
                  }))
                  .reverse(),
              );
            }
          }

          hydratedUidRef.current = user.uid;
          setRoleResolvedUid(user.uid);
        } catch {
          setCloudStatus('error');
          setRoleResolvedUid(user.uid);
        }
      })();
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authReady || !cloudUser || hydratedUidRef.current !== cloudUser.uid) return;
    const timer = globalThis.setTimeout(() => {
      void syncNowToCloud(cloudUser, gradeBand, progress, role);
    }, 2000);
    return () => globalThis.clearTimeout(timer);
  }, [authReady, cloudUser, gradeBand, progress, role, syncNowToCloud]);

  // Strict auth-gated redirects (preserves ?next= destination, waits for authReady + role resolution)
  useEffect(() => {
    if (!authReady || typeof window === 'undefined') return;
    if (!cloudUser && isProtectedPortalPath(routePath)) {
      const intended = `${window.location.pathname}${window.location.search}`;
      const target = `/login?next=${encodeURIComponent(intended)}`;
      window.history.replaceState({}, '', target);
      setRoutePath('/login');
      return;
    }
    if (
      cloudUser &&
      roleResolvedUid === cloudUser.uid &&
      (routePath === '/login' || routePath === '/signup')
    ) {
      const nextTarget = getSafeNextPath(window.location.search) || getDashboardPathForRole(role);
      const nextPath = normalizePath(nextTarget);
      window.history.replaceState({}, '', nextTarget);
      setRoutePath(nextPath);
    }
  }, [authReady, cloudUser, role, roleResolvedUid, routePath]);

  const handleAuthSuccess = useCallback(
    async (user: User, explicitRole?: AccountRole) => {
      setCloudUser(user);
      let resolvedRole: AccountRole = explicitRole || role;
      if (explicitRole) {
        setRole(explicitRole);
        setRoleResolvedUid(user.uid);
        if (user.emailVerified) {
          void saveStudyProfileToCloud(
            user,
            latestStateRef.current.gradeBand,
            latestStateRef.current.progress,
            explicitRole,
          ).catch(() => {});
        }
      } else {
        try {
          const remote = await loadStudyProfileFromCloud(user.uid);
          if (
            remote &&
            (remote.role === 'student' || remote.role === 'parent' || remote.role === 'teacher')
          ) {
            resolvedRole = remote.role;
            setRole(remote.role);
          } else {
            resolvedRole = 'student';
          }
        } catch {
          resolvedRole = role;
        }
        setRoleResolvedUid(user.uid);
      }

      const pendingRef = getPendingReferralCode();
      if (pendingRef) {
        void fetch('/api/referrals/claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code: pendingRef,
            referredUid: user.uid,
            referredEmail: user.email || '',
            emailVerified: Boolean(user.emailVerified),
          }),
        })
          .then((r) => {
            if (r.ok || r.status === 409) clearPendingReferralCode();
          })
          .catch(() => {});
      }
      trackEvent(explicitRole ? 'signup' : 'login', resolvedRole, user.uid);

      const nextTarget =
        typeof window !== 'undefined' ? getSafeNextPath(window.location.search) : null;
      navigate(nextTarget || getDashboardPathForRole(resolvedRole));
    },
    [navigate, role],
  );

  const refreshProStatus = useCallback(
    async (emailOverride?: string | null) => {
      const emailToCheck = emailOverride || cloudUser?.email || lastPaymentEmail;
      if (!emailToCheck) {
        setProStatus({ isPro: false, proPlan: null, pendingCount: 0 });
        return;
      }
      try {
        const resp = await fetch(`/api/payments/status?email=${encodeURIComponent(emailToCheck)}`);
        if (resp.ok) {
          const data = await resp.json();
          setProStatus({
            isPro: Boolean(data.isPro),
            proPlan: data.proPlan ?? null,
            pendingCount: Number(data.pendingCount) || 0,
          });
        }
      } catch {
        // Keep previous status offline
      }
    },
    [cloudUser?.email, lastPaymentEmail],
  );

  useEffect(() => {
    void refreshProStatus();
  }, [refreshProStatus]);

  const handleOpenEsewa = (planName: string, amountNpr: number) => {
    setEsewaState({ open: true, planName, amountNpr });
  };

  const handleEarnXp = (amount: number, topic?: string) => {
    if (cloudUser?.uid) {
      void fetch('/api/referrals/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ referredUid: cloudUser.uid }),
      }).catch(() => {});
    }
    setProgress((prev) => ({
      ...prev,
      xp: prev.xp + amount,
      coins: prev.coins + Math.round(amount / 2),
      doubtsSolved: prev.doubtsSolved + 1,
      chaptersPracticed:
        topic && !prev.chaptersPracticed.includes(topic)
          ? [...prev.chaptersPracticed, topic]
          : prev.chaptersPracticed,
    }));
    recordActivity('tutor', topic ? `Practiced ${topic}` : 'Earned study XP', `+${amount} XP`);
  };

  const handleMasterFlashcard = (id: string, title: string) => {
    setProgress((prev) => {
      if (prev.masteredFlashcards.includes(id)) return prev;
      return {
        ...prev,
        masteredFlashcards: [...prev.masteredFlashcards, id],
        xp: prev.xp + 15,
        coins: prev.coins + 8,
        chaptersPracticed: prev.chaptersPracticed.includes(title)
          ? prev.chaptersPracticed
          : [...prev.chaptersPracticed, title],
      };
    });
    recordActivity('flashcard', 'Mastered flashcard', title);
  };

  const handleAddMistake = (item: Omit<MistakeItem, 'id' | 'addedAt' | 'mastered'>) => {
    setProgress((prev) => {
      const exists = prev.mistakeVault.some(
        (m) => m.question.toLowerCase() === item.question.toLowerCase() && !m.mastered,
      );
      if (exists) return prev;
      return {
        ...prev,
        mistakeVault: [
          { ...item, id: `mv-${Date.now()}`, addedAt: Date.now(), mastered: false },
          ...prev.mistakeVault,
        ],
      };
    });
    recordActivity('mistake', 'Saved to Mistake Vault', item.subject);
  };

  const handleMasterMistake = (id: string) => {
    setProgress((prev) => ({
      ...prev,
      mistakeVault: prev.mistakeVault.map((m) =>
        m.id === id ? { ...m, mastered: !m.mastered } : m,
      ),
    }));
  };

  const handleRemoveMistake = (id: string) => {
    setProgress((prev) => ({
      ...prev,
      mistakeVault: prev.mistakeVault.filter((m) => m.id !== id),
    }));
  };

  const handleQuizComplete = (scorePercent: number, topic: string) => {
    setProgress((prev) => ({
      ...prev,
      completedQuizzes: prev.completedQuizzes + 1,
    }));
    setQuizHistory((prev) => [
      ...prev.slice(-39),
      { id: `quiz-${Date.now()}`, topic, scorePercent, timestamp: Date.now() },
    ]);
    recordActivity('quiz', `Completed quiz: ${topic}`, `Scored ${scorePercent}%`);
    if (cloudUser?.emailVerified) {
      void saveExamAttemptToCloud(cloudUser.uid, topic, gradeBand, scorePercent).catch(() => {});
    }
  };

  const handleToggleSureShot = (id: string, chapter: string) => {
    setPracticedSureShotIds((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem('study-sahi-sureshot-v1', JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      if (!exists) handleEarnXp(10, chapter);
      return next;
    });
  };

  const handleCompleteFocusSession = (subject: string, durationMinutes: number) => {
    const entry: LocalFocusSession = {
      id: `sess-${Date.now()}`,
      subject,
      durationMinutes,
      completedAt: Date.now(),
    };
    setSessions((prev) => [entry, ...prev.slice(0, 99)]);
    handleEarnXp(Math.max(10, durationMinutes * 2), `Focus: ${subject}`);
    recordActivity('timer', `Focus session: ${subject}`, `${durationMinutes} minutes completed`);
    if (cloudUser?.emailVerified) {
      void saveStudySessionToCloud(cloudUser.uid, subject, durationMinutes).catch(() => {});
    }
  };

  const handleAddTask = (title: string, subject: string, dueDate: string) => {
    const tempId = `task-${Date.now()}`;
    setTasks((prev) => [{ id: tempId, title, subject, dueDate, completed: false }, ...prev]);
    recordActivity('settings', 'Added study task', `${title} · Due ${dueDate}`);
    if (cloudUser?.emailVerified) {
      void saveTaskToCloud(cloudUser.uid, title, subject, dueDate)
        .then((realId) => {
          setTasks((prev) => prev.map((t) => (t.id === tempId ? { ...t, id: realId } : t)));
        })
        .catch(() => {});
    }
  };

  const handleToggleTask = (id: string) => {
    let nextCompleted = false;
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        nextCompleted = !t.completed;
        return { ...t, completed: nextCompleted };
      }),
    );
    if (cloudUser?.emailVerified) {
      void toggleTaskInCloud(cloudUser.uid, id, nextCompleted).catch(() => {});
    }
  };

  const handleDeleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    if (cloudUser?.emailVerified) {
      void deleteTaskFromCloud(cloudUser.uid, id).catch(() => {});
    }
  };

  const handleClearLocalData = () => {
    setProgress(DEFAULT_PROGRESS);
    setPracticedSureShotIds([]);
    setActivityLog([]);
    setQuizHistory([]);
    setTasks([]);
    setSessions([]);
    setLastPaymentEmail(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem('study-sahi-sureshot-v1');
      localStorage.removeItem('study-sathi-last-email');
      localStorage.removeItem(ACTIVITY_STORAGE_KEY);
      localStorage.removeItem(QUIZ_HISTORY_STORAGE_KEY);
      localStorage.removeItem(TASKS_STORAGE_KEY);
      localStorage.removeItem(SESSIONS_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
  };

  const handleExportData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      gradeBand,
      role,
      progress,
      practicedSureShotIds,
      quizHistory,
      activityLog,
      tasks,
      sessions,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `study-sathi-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCloudSignOut = async () => {
    try {
      await signOutUser();
    } catch {
      // Ignore sign-out failure offline
    }
    if (isProtectedPortalPath(routePath)) {
      navigate('/login');
    }
  };

  const handleResendVerification = async () => {
    if (!cloudUser) return;
    await resendVerificationEmail();
  };

  const handleUpdateDisplayName = async (nextName: string) => {
    if (!cloudUser) return;
    const updated = await updateAccountDisplayName(nextName);
    setCloudUser(updated);
  };

  const accountName = cloudUser
    ? cloudUser.displayName || cloudUser.email?.split('@')[0] || 'Student'
    : null;

  // Real notification alerts derived strictly from live user state (zero fabricated notices)
  const todayIso = new Date().toISOString().slice(0, 10);
  const dueSoonTasksCount = tasks.filter(
    (t) => !t.completed && t.dueDate && t.dueDate <= todayIso,
  ).length;
  const openMistakesCount = progress.mistakeVault.filter((m) => !m.mastered).length;
  const studentAlerts = [
    ...(cloudUser && !cloudUser.emailVerified
      ? [
          {
            id: 'verify-email',
            label: 'Verify your email address',
            detail: 'Enable cloud sync and parent/teacher linking.',
            targetPath: '/verify-email',
          },
        ]
      : []),
    ...(proStatus.pendingCount > 0
      ? [
          {
            id: 'pending-payment',
            label: `${proStatus.pendingCount} eSewa receipt pending review`,
            detail: 'Verification is in progress by the admin team.',
            targetPath: '/app/settings',
          },
        ]
      : []),
    ...(dueSoonTasksCount > 0
      ? [
          {
            id: 'tasks-due',
            label: `${dueSoonTasksCount} task${dueSoonTasksCount === 1 ? '' : 's'} due today or overdue`,
            detail: 'Open your study calendar to review deadlines.',
            targetPath: '/app/calendar',
          },
        ]
      : []),
    ...(openMistakesCount > 0
      ? [
          {
            id: 'open-mistakes',
            label: `${openMistakesCount} mistake${openMistakesCount === 1 ? '' : 's'} to review`,
            detail: 'Revisit your Mistake Vault to mark them mastered.',
            targetPath: '/app/mistake-vault',
          },
        ]
      : []),
  ];

  const sharedModals = (
    <>
      <TrialModal
        open={trialModalState.open}
        initialPlanId={trialModalState.planId}
        initialSibling={trialModalState.sibling}
        onClose={() => setTrialModalState((prev) => ({ ...prev, open: false }))}
        onSelectPlan={(planId) => setProgress((prev) => ({ ...prev, selectedPlanId: planId }))}
        onPayWithEsewa={(planName, amountNpr) => {
          setTrialModalState((prev) => ({ ...prev, open: false }));
          handleOpenEsewa(planName, amountNpr);
        }}
      />

      <EsewaPaymentModal
        open={esewaState.open}
        planName={esewaState.planName}
        amountNpr={esewaState.amountNpr}
        userEmail={cloudUser?.email || lastPaymentEmail}
        onBack={() => {
          setEsewaState((prev) => ({ ...prev, open: false }));
          setTrialModalState((prev) => ({ ...prev, open: true }));
        }}
        onClose={() => setEsewaState((prev) => ({ ...prev, open: false }))}
        onSubmitted={(submittedEmail) => {
          setLastPaymentEmail(submittedEmail);
          try {
            localStorage.setItem('study-sathi-last-email', submittedEmail);
          } catch {
            // Ignore storage error
          }
          recordActivity(
            'payment',
            'Submitted eSewa proof',
            `${esewaState.planName} · Rs ${esewaState.amountNpr}`,
          );
          void refreshProStatus(submittedEmail);
        }}
      />

      <AdminPanelModal
        open={adminModalOpen}
        onClose={() => setAdminModalOpen(false)}
        onPaymentsChanged={() => void refreshProStatus()}
      />

      <FocusSessionModal
        open={focusTimerModalOpen}
        onClose={() => setFocusTimerModalOpen(false)}
        onPulseUpdate={() => {}}
        onCompleteSprint={(subject) => handleCompleteFocusSession(subject, 25)}
      />

      <AccountSettingsModal
        open={accountModalOpen}
        user={cloudUser}
        proStatus={proStatus}
        onClose={() => setAccountModalOpen(false)}
        onSignOut={() => void handleCloudSignOut()}
        onUserUpdated={() => {
          if (auth.currentUser) setCloudUser(auth.currentUser);
        }}
        onClearLocalData={handleClearLocalData}
      />

      <LegalModal
        open={legalModal.open}
        tab={legalModal.tab}
        onChangeTab={(tab) => setLegalModal({ open: true, tab })}
        onClose={() => setLegalModal((prev) => ({ ...prev, open: false }))}
      />

      <OfflineIndicator />
    </>
  );

  // 0. Public Referral Landing Route (/r/:code)
  if (/^\/r\/SS-[A-Z0-9]{6}$/i.test(routePath)) {
    const refCode = routePath.slice(3).toUpperCase();
    return <ReferralLandingView code={refCode} onNavigate={navigate} />;
  }

  // 1. Auth Portal (/login, /signup, /forgot-password, /reset-password, /verify-email)
  if (isAuthPath(routePath)) {
    return (
      <MotionConfig reducedMotion="user">
        <AuthPages
          path={routePath}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'day' ? 'night' : 'day'))}
          onNavigate={navigate}
          currentUser={cloudUser}
          onUserUpdated={setCloudUser}
          onRoleChosen={setRole}
          onAuthSuccess={(u, explicitRole) => void handleAuthSuccess(u, explicitRole)}
        />
        {sharedModals}
      </MotionConfig>
    );
  }

  // 2. Admin Portal (/admin/dashboard) — protected by server-verified ADMIN_PASSWORD gate
  if (routePath === '/admin/dashboard') {
    return (
      <MotionConfig reducedMotion="user">
        <AdminDashboardPage
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'day' ? 'night' : 'day'))}
          onNavigate={navigate}
        />
        {sharedModals}
      </MotionConfig>
    );
  }

  // Auth loading / redirect guard for protected portals (prevents dashboard flash)
  if (isProtectedPortalPath(routePath) && (!authReady || !cloudUser)) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-[#F8FAFC] flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-4">
          <div className="h-5 w-40 rounded bg-slate-200 dark:bg-white/10 animate-pulse" />
          <div className="h-3.5 w-full rounded bg-slate-100 dark:bg-white/5 animate-pulse" />
          <div className="h-3.5 w-3/4 rounded bg-slate-100 dark:bg-white/5 animate-pulse" />
          <p className="text-xs text-[#6B7280] dark:text-slate-400 pt-1">
            {!authReady ? 'Checking your session…' : 'Redirecting to sign in…'}
          </p>
        </div>
      </div>
    );
  }

  // 3. Parent Portal (/parent/dashboard)
  if (routePath === '/parent/dashboard') {
    return (
      <MotionConfig reducedMotion="user">
        <ParentPortalPage
          user={cloudUser}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'day' ? 'night' : 'day'))}
          onNavigate={navigate}
          onOpenPlans={() => setTrialModalState({ open: true, planId: 'free', sibling: false })}
          onSignOut={() => void handleCloudSignOut()}
        />
        {sharedModals}
      </MotionConfig>
    );
  }

  // 4. Teacher Portal (/teacher/dashboard)
  if (routePath === '/teacher/dashboard') {
    return (
      <MotionConfig reducedMotion="user">
        <TeacherPortalPage
          user={cloudUser}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'day' ? 'night' : 'day'))}
          onNavigate={navigate}
          onSignOut={() => void handleCloudSignOut()}
        />
        {sharedModals}
      </MotionConfig>
    );
  }

  // 5. Student Workspace (/app/*)
  if (isStudentAppPath(routePath)) {
    return (
      <MotionConfig reducedMotion="user">
        <StudentAppShell
          currentPath={routePath}
          onNavigate={navigate}
          gradeBand={gradeBand}
          onChangeGrade={setGradeBand}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'day' ? 'night' : 'day'))}
          accountName={accountName}
          isPro={proStatus.isPro}
          alerts={studentAlerts}
          onOpenAuth={() => {
            if (cloudUser) setAccountModalOpen(true);
            else navigate('/login');
          }}
        >
          {routePath === '/app/dashboard' && (
            <OverviewPanel
              userName={accountName?.split(' ')[0] || 'Student'}
              isSignedIn={Boolean(cloudUser)}
              emailVerified={Boolean(cloudUser?.emailVerified)}
              gradeBand={gradeBand}
              xp={progress.xp}
              doubtsSolved={progress.doubtsSolved}
              completedQuizzes={progress.completedQuizzes}
              streakDays={progress.streakDays}
              mistakeVault={progress.mistakeVault}
              masteredFlashcardsCount={progress.masteredFlashcards.length}
              practicedSureShotCount={practicedSureShotIds.length}
              quizHistory={quizHistory}
              activityLog={activityLog}
              pendingPaymentsCount={proStatus.pendingCount}
              tasks={tasks}
              onResendVerification={handleResendVerification}
              onNavigateTab={(tab) => {
                if (tab === 'tutor' || tab === 'checker') {
                  setTutorTab(tab);
                  navigate('/app/ai-tutor');
                } else if (tab === 'packs') {
                  navigate('/app/study-packs');
                } else if (tab === 'mocks') {
                  navigate('/app/exams');
                } else if (tab === 'vault') {
                  navigate('/app/question-bank');
                } else if (tab === 'flashcards') {
                  navigate('/app/flashcards');
                } else if (tab === 'calendar') {
                  navigate('/app/calendar');
                } else if (tab === 'mistake-vault') {
                  navigate('/app/mistake-vault');
                } else if (tab === 'settings') {
                  navigate('/app/settings');
                } else {
                  navigate('/app/dashboard');
                }
              }}
              onOpenFocusTimer={() => navigate('/app/focus')}
              onOpenAuth={() => navigate('/login')}
            />
          )}

          {routePath === '/app/ai-tutor' && (
            <AiHomeworkWorkspace
              gradeBand={gradeBand}
              activeTab={tutorTab}
              onChangeTab={setTutorTab}
              queuedPrompt={queuedPrompt}
              onEarnXp={handleEarnXp}
            />
          )}

          {routePath === '/app/study-packs' && (
            <StudyPackHub
              gradeBand={gradeBand}
              masteredFlashcards={progress.masteredFlashcards}
              mistakeVault={progress.mistakeVault}
              offlineEnabled={progress.offlineEnabled}
              onMasterFlashcard={handleMasterFlashcard}
              onAddMistake={handleAddMistake}
              onMasterMistake={handleMasterMistake}
              onRemoveMistake={handleRemoveMistake}
              onEarnXp={handleEarnXp}
              onToggleOffline={() =>
                setProgress((prev) => ({ ...prev, offlineEnabled: !prev.offlineEnabled }))
              }
            />
          )}

          {routePath === '/app/flashcards' && (
            <FlashcardsPage
              gradeBand={gradeBand}
              masteredIds={progress.masteredFlashcards}
              onMaster={handleMasterFlashcard}
            />
          )}

          {routePath === '/app/mistake-vault' && (
            <MistakeVaultPage
              items={progress.mistakeVault}
              onAdd={handleAddMistake}
              onToggleMastered={handleMasterMistake}
              onRemove={handleRemoveMistake}
            />
          )}

          {routePath === '/app/exams' && (
            <GradeMockStudio
              gradeBand={gradeBand}
              onEarnXp={handleEarnXp}
              onQuizComplete={handleQuizComplete}
              onMistakeCapture={handleAddMistake}
            />
          )}

          {routePath === '/app/question-bank' && (
            <SureShotVault
              gradeBand={gradeBand}
              practicedIds={practicedSureShotIds}
              onTogglePracticed={handleToggleSureShot}
              onAskWithHints={(question) => {
                setTutorTab('tutor');
                setQueuedPrompt({
                  text: question,
                  language: 'both',
                  nonce: Date.now(),
                });
                navigate('/app/ai-tutor');
              }}
            />
          )}

          {routePath === '/app/labs' && <InteractiveExplorers embedded onEarnXp={handleEarnXp} />}

          {routePath === '/app/focus' && (
            <FocusTimerPage
              sessions={sessions}
              onCompleteSession={handleCompleteFocusSession}
            />
          )}

          {routePath === '/app/progress' && (
            <ProgressPage
              xp={progress.xp}
              doubtsSolved={progress.doubtsSolved}
              completedQuizzes={progress.completedQuizzes}
              masteredFlashcardsCount={progress.masteredFlashcards.length}
              mistakeVault={progress.mistakeVault}
              sessions={sessions}
              quizHistory={quizHistory}
            />
          )}

          {routePath === '/app/calendar' && (
            <CalendarTasksPage
              tasks={tasks}
              onAdd={handleAddTask}
              onToggle={handleToggleTask}
              onDelete={handleDeleteTask}
            />
          )}

          {routePath === '/app/voice-tutor' && (
            <VoiceTutorPage
              gradeBand={gradeBand}
              cloudUser={cloudUser}
              onEarnXp={handleEarnXp}
            />
          )}

          {routePath === '/app/notes' && (
            <NotesLibraryPage
              gradeBand={gradeBand}
              cloudUser={cloudUser}
              onNavigate={navigate}
              onEarnXp={handleEarnXp}
            />
          )}

          {routePath === '/app/curriculum' && (
            <CurriculumPage
              gradeBand={gradeBand}
              cloudUser={cloudUser}
              onNavigate={navigate}
            />
          )}

          {routePath === '/app/community' && (
            <CommunityPage
              gradeBand={gradeBand}
              cloudUser={cloudUser}
              accountRole={role}
            />
          )}

          {routePath === '/app/referrals' && (
            <ReferralsPage
              cloudUser={cloudUser}
              onOpenAuth={() => {
                if (cloudUser) setAccountModalOpen(true);
                else navigate('/login');
              }}
            />
          )}

          {routePath === '/app/settings' && (
            <div className="space-y-6">
              <StudentParentLinkCard user={cloudUser} gradeBand={gradeBand} />
              <SettingsPanel
                user={
                  cloudUser
                    ? {
                        displayName: cloudUser.displayName,
                        email: cloudUser.email,
                        emailVerified: cloudUser.emailVerified,
                      }
                    : null
                }
                role={role}
                onChangeRole={setRole}
                gradeBand={gradeBand}
                onChangeGradeBand={setGradeBand}
                progress={progress}
                proStatus={proStatus}
                cloudStatus={cloudStatus}
                lastSyncedLabel={lastSyncedLabel}
                onManualSync={() => {
                  if (cloudUser) void syncNowToCloud(cloudUser, gradeBand, progress, role);
                }}
                onUpdateDisplayName={handleUpdateDisplayName}
                onResendVerification={handleResendVerification}
                onUpdateFocusLock={(next) =>
                  setProgress((prev) => ({ ...prev, focusLock: next }))
                }
                onUpdateRewardGoal={(next) =>
                  setProgress((prev) => ({ ...prev, rewardGoal: next }))
                }
                onToggleOffline={() =>
                  setProgress((prev) => ({ ...prev, offlineEnabled: !prev.offlineEnabled }))
                }
                onOpenPlans={() => setTrialModalState({ open: true, planId: 'free', sibling: false })}
                onOpenAdmin={() => navigate('/admin/dashboard')}
                onOpenAuth={(mode) => navigate(mode === 'signup' ? '/signup' : '/login')}
                onSignOut={() => void handleCloudSignOut()}
                onExportData={handleExportData}
                onResetLocalData={handleClearLocalData}
              />
            </div>
          )}
        </StudentAppShell>
        {sharedModals}
      </MotionConfig>
    );
  }

  // 6. Public Website Pages (/, /features, /study-packs, /ai-tutor, /mock-exams, /labs, /for-parents, /for-schools, /pricing, /about, /contact, /faq, /privacy, /terms) + 404
  return (
    <MotionConfig reducedMotion="user">
      <PublicPages
        path={isPublicPath(routePath) ? routePath : 'not-found'}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'day' ? 'night' : 'day'))}
        onNavigate={navigate}
        isSignedIn={Boolean(cloudUser)}
        userRole={role}
        onOpenEsewa={handleOpenEsewa}
        gradeBand={gradeBand}
        onChangeGrade={setGradeBand}
        streakDays={progress.streakDays}
        xp={progress.xp}
        coins={progress.coins}
        accountLabel={accountName}
        onLaunchPrompt={(prompt, language = 'both', imageDataUrl) => {
          setTutorTab('tutor');
          setQueuedPrompt({
            text: prompt,
            language,
            imageDataUrl,
            nonce: Date.now(),
          });
          navigate('/app/ai-tutor');
        }}
        onOpenTutorTab={(tab) => {
          setTutorTab(tab);
          navigate('/app/ai-tutor');
        }}
        onOpenFocusTimer={() => setFocusTimerModalOpen(true)}
      />
      {sharedModals}
    </MotionConfig>
  );
}
