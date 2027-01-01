import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Atom,
  Award,
  BookOpen,
  Calendar,
  ClipboardCheck,
  FileText,
  Film,
  Home,
  LayoutDashboard,
  Layers,
  Lightbulb,
  Loader2,
  Menu,
  MessageSquare,
  Moon,
  PanelLeft,
  Search,
  Settings,
  Sun,
  Trophy,
  X,
} from 'lucide-react';
import { Navbar } from './components/Navbar';
import { HeroStudio } from './components/HeroStudio';
import { ScrollRevealManifesto } from './components/ScrollRevealManifesto';
import { BentoSkillsGrid } from './components/BentoSkillsGrid';
import { AuthGate } from './components/AuthGate';
import { OverviewPanel, type ActivityEvent, type QuizAttempt } from './components/OverviewPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { SureShotVault } from './components/SureShotVault';
import { TrialModal } from './components/TrialModal';
import { FocusSessionModal } from './components/FocusSessionModal';
import { TeacherPortalModal } from './components/TeacherPortalModal';
import { AuthModal, type AccountRole } from './components/AuthModal';
import { EsewaPaymentModal } from './components/EsewaPaymentModal';
import { InfoPages, type InfoPageKind } from './components/InfoPages';
import { OfflineIndicator } from './components/PWAInstallButton';
import { BrandMark } from './components/BrandMark';
import { LandingPricingFaq } from './components/LandingPricingFaq';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { loadUserConversations, type ChatConversation } from './components/ChatTutorWorkspace';
import { loadUserNotes, loadUserTasks, type StudyNote, type StudyTask } from './components/NotesAndTasksPanel';

const PricingPage = lazy(() =>
  import('./components/PricingPage').then((m) => ({ default: m.PricingPage })),
);
const BrandKitPage = lazy(() =>
  import('./components/BrandKitPage').then((m) => ({ default: m.BrandKitPage })),
);
const ChatTutorWorkspace = lazy(() =>
  import('./components/ChatTutorWorkspace').then((m) => ({ default: m.ChatTutorWorkspace })),
);
const NotesAndTasksPanel = lazy(() =>
  import('./components/NotesAndTasksPanel').then((m) => ({ default: m.NotesAndTasksPanel })),
);

const AiHomeworkWorkspace = lazy(() =>
  import('./components/AiHomeworkWorkspace').then((m) => ({ default: m.AiHomeworkWorkspace })),
);
const StudyPackHub = lazy(() =>
  import('./components/StudyPackHub').then((m) => ({ default: m.StudyPackHub })),
);
const InteractiveExplorers = lazy(() =>
  import('./components/InteractiveExplorers').then((m) => ({ default: m.InteractiveExplorers })),
);
const GradeMockStudio = lazy(() =>
  import('./components/GradeMockStudio').then((m) => ({ default: m.GradeMockStudio })),
);
const EcosystemHub = lazy(() =>
  import('./components/EcosystemHub').then((m) => ({ default: m.EcosystemHub })),
);
const AdVideoStudio = lazy(() =>
  import('./components/AdVideoStudio').then((m) => ({ default: m.AdVideoStudio })),
);
import { NotificationBell } from './components/NotificationBell';

const AdminPanelModal = lazy(() =>
  import('./components/AdminPanelModal').then((m) => ({ default: m.AdminPanelModal })),
);
const CommunityHub = lazy(() =>
  import('./components/CommunityHub').then((m) => ({ default: m.CommunityHub })),
);
const EventsAndCertificatesHub = lazy(() =>
  import('./components/EventsAndCertificatesHub').then((m) => ({
    default: m.EventsAndCertificatesHub,
  })),
);
const CertificateVerifyPage = lazy(() =>
  import('./components/CertificateVerifyPage').then((m) => ({
    default: m.CertificateVerifyPage,
  })),
);
const StudentIdentityCard = lazy(() =>
  import('./components/StudentIdentityCard').then((m) => ({ default: m.StudentIdentityCard })),
);
import {
  auth,
  createMistakeInCloud,
  deleteMistakeInCloud,
  loadMistakesFromCloud,
  loadStudyProfileFromCloud,
  saveStudyProfileToCloud,
  sendVerificationEmailToUser,
  signOutUser,
  updateMistakeInCloud,
  updateUserDisplayName,
} from './lib/firebase';
import {
  FocusSchedule,
  GradeBand,
  LanguagePref,
  MistakeItem,
  ProgressState,
  ThemeMode,
  VibeMode,
} from './types/study';

type NavTab =
  | 'overview'
  | 'tutor'
  | 'checker'
  | 'notes'
  | 'packs'
  | 'mocks'
  | 'vault'
  | 'labs'
  | 'league'
  | 'community'
  | 'events'
  | 'achievements'
  | 'reels'
  | 'settings';

const STORAGE_KEY = 'study-sathi-dashboard-v1';
const QUIZ_HISTORY_KEY = 'study-sathi-quiz-history-v1';
const ACTIVITY_KEY = 'study-sathi-activity-v1';
const SURESHOT_KEY = 'study-sathi-sureshot-v2';
const LAST_ACTIVE_DAY_KEY = 'study-sathi-last-active-day-v1';
const THEME_KEY = 'study-sahi-theme';
const ROLE_KEY = 'study-sathi-role';
const LAST_EMAIL_KEY = 'study-sathi-last-email';
const PRIVACY_ACK_KEY = 'study-sathi-privacy-ack-v1';
const SIDEBAR_COLLAPSE_KEY = 'study-sathi-sidebar-collapsed-v1';

type AppView =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'info'
  | 'pricing'
  | 'brand'
  | 'community'
  | 'events'
  | 'verify';

interface ParsedRoute {
  view: AppView;
  authMode: 'signin' | 'signup';
  infoPage: InfoPageKind;
  canonicalPath: string;
  certId?: string;
}

function parsePathname(rawPath: string): ParsedRoute {
  const path = (rawPath || '/').replace(/\/+$/, '') || '/';
  if (path.startsWith('/verify/')) {
    const rawCertId = decodeURIComponent(path.slice('/verify/'.length)).trim();
    return {
      view: 'verify',
      authMode: 'signin',
      infoPage: 'about',
      canonicalPath: `/verify/${encodeURIComponent(rawCertId)}`,
      certId: rawCertId,
    };
  }
  switch (path) {
    case '/':
      return { view: 'landing', authMode: 'signin', infoPage: 'about', canonicalPath: '/' };
    case '/pricing':
      return { view: 'pricing', authMode: 'signin', infoPage: 'about', canonicalPath: '/pricing' };
    case '/brand':
      return { view: 'brand', authMode: 'signin', infoPage: 'about', canonicalPath: '/brand' };
    case '/community':
      return { view: 'community', authMode: 'signin', infoPage: 'about', canonicalPath: '/community' };
    case '/events':
      return { view: 'events', authMode: 'signin', infoPage: 'about', canonicalPath: '/events' };
    case '/verify':
      return { view: 'verify', authMode: 'signin', infoPage: 'about', canonicalPath: '/verify', certId: '' };
    case '/login':
      return { view: 'auth', authMode: 'signin', infoPage: 'about', canonicalPath: '/login' };
    case '/signup':
      return { view: 'auth', authMode: 'signup', infoPage: 'about', canonicalPath: '/signup' };
    case '/dashboard':
      return { view: 'dashboard', authMode: 'signin', infoPage: 'about', canonicalPath: '/dashboard' };
    case '/about':
      return { view: 'info', authMode: 'signin', infoPage: 'about', canonicalPath: '/about' };
    case '/faq':
      return { view: 'info', authMode: 'signin', infoPage: 'faq', canonicalPath: '/faq' };
    case '/contact':
      return { view: 'info', authMode: 'signin', infoPage: 'contact', canonicalPath: '/contact' };
    case '/privacy':
      return { view: 'info', authMode: 'signin', infoPage: 'privacy', canonicalPath: '/privacy' };
    case '/terms':
      return { view: 'info', authMode: 'signin', infoPage: 'terms', canonicalPath: '/terms' };
    default:
      return { view: 'info', authMode: 'signin', infoPage: 'not-found', canonicalPath: path };
  }
}

const ROUTE_META: Record<
  string,
  { title: string; description: string; indexable: boolean }
> = {
  '/': {
    title: 'Study Sathi — Global Hint-First AI Study Studio (Free Forever)',
    description:
      'Open to students worldwide with a permanent Free Forever plan. Hint-first bilingual AI tutor, answer checker, mock quizzes, Mistake Vault, and optional Nepal CDC/BLE/SEE/NEB tracks.',
    indexable: true,
  },
  '/pricing': {
    title: 'Pricing — Study Sathi (Free Forever, Plus & Premium)',
    description:
      'Transparent pricing for students worldwide: Free Forever (NPR 0, no card), Plus (NPR 299/mo), Premium (NPR 499/mo), and upcoming School plan.',
    indexable: true,
  },
  '/brand': {
    title: 'Brand Guidelines & Social Media Kit — Study Sathi',
    description:
      'Official Study Sathi logo lockups, HEX/RGB design tokens, English & Nepali typography, UI primitives, voice guidelines, and social media templates.',
    indexable: true,
  },
  '/community': {
    title: 'Student Community — Study Sathi',
    description:
      'A genuine, welcoming space for students to discuss concepts, share study tips, collaborate in study groups, and showcase real projects.',
    indexable: true,
  },
  '/events': {
    title: 'Events, Challenges & Certificates — Study Sathi',
    description:
      'Register for official Study Sathi learning challenges, submit projects, and view verified digital participation certificates.',
    indexable: true,
  },
  '/verify': {
    title: 'Verify Digital Certificate — Study Sathi',
    description:
      'Publicly verify Study Sathi digital certificates by certificate ID or QR code. Participation certificates are non-accredited.',
    indexable: true,
  },
  '/about': {
    title: 'About Study Sathi — Hint-First Learning for Students Worldwide',
    description:
      'Learn how Study Sathi helps students globally revise calmly with hint-first tutoring, a Free Forever plan, and optional Nepal CDC, BLE, SEE, and NEB tracks.',
    indexable: true,
  },
  '/faq': {
    title: 'FAQ — Study Sathi Questions & Answers',
    description:
      'Direct answers about Study Sathi’s hint-first method, Class 1–12 coverage, pricing, privacy, and data deletion controls.',
    indexable: true,
  },
  '/contact': {
    title: 'Contact & Support — Study Sathi',
    description:
      'Send feedback, report bugs, ask about school links, or request account data deletion from Study Sathi.',
    indexable: true,
  },
  '/privacy': {
    title: 'Privacy Policy — Study Sathi',
    description:
      'How Study Sathi handles account identity, Firestore progress storage, AI tutoring inputs, essential local storage, and student data safety.',
    indexable: true,
  },
  '/terms': {
    title: 'Terms of Service — Study Sathi',
    description:
      'Terms of use, educational accuracy disclaimer, academic integrity guidelines, and manual eSewa payment terms for Study Sathi.',
    indexable: true,
  },
  '/login': {
    title: 'Log In — Study Sathi',
    description: 'Sign in to Study Sathi with Google or Email/Password.',
    indexable: false,
  },
  '/signup': {
    title: 'Create Account — Study Sathi',
    description: 'Create your Study Sathi account to sync study progress and Mistake Vault across devices.',
    indexable: false,
  },
  '/dashboard': {
    title: 'Study Dashboard — Study Sathi',
    description: 'Your Study Sathi workspace for tutoring, quizzes, study packs, and progress.',
    indexable: false,
  },
  '/404': {
    title: 'Page Not Found — Study Sathi',
    description: 'The requested page could not be found on Study Sathi.',
    indexable: false,
  },
};

function setMetaContent(selector: string, attribute: string, value: string) {
  let el = document.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    if (selector.includes('property=')) {
      const match = selector.match(/property="([^"]+)"/);
      if (match) el.setAttribute('property', match[1]);
    } else {
      const match = selector.match(/name="([^"]+)"/);
      if (match) el.setAttribute('name', match[1]);
    }
    document.head.appendChild(el);
  }
  el.setAttribute(attribute, value);
}

function PanelLoadingFallback() {
  return (
    <div className="min-h-[260px] flex items-center justify-center rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10">
      <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#6B7280] dark:text-slate-400">
        <Loader2 className="w-4 h-4 animate-spin text-[#2563EB] dark:text-[#FBBF24]" />
        Loading workspace…
      </div>
    </div>
  );
}

const DEFAULT_FOCUS_LOCK: FocusSchedule = {
  enabled: false,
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
    title: 'Set your first study goal',
    targetStreakDays: 7,
    targetXp: 500,
  },
  offlineEnabled: false,
  leagueRegistered: false,
  selectedPlanId: 'free',
};

const NAV_ITEMS: { id: NavTab; label: string; group: 'workspace' | 'more'; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', group: 'workspace', icon: LayoutDashboard },
  { id: 'tutor', label: 'AI Tutor Chat', group: 'workspace', icon: Lightbulb },
  { id: 'checker', label: 'Answer Grader', group: 'workspace', icon: ClipboardCheck },
  { id: 'notes', label: 'Notes & Tasks', group: 'workspace', icon: FileText },
  { id: 'packs', label: 'Study Packs', group: 'workspace', icon: Layers },
  { id: 'mocks', label: 'Mock Quizzes', group: 'workspace', icon: ClipboardCheck },
  { id: 'vault', label: 'Exam Vault', group: 'workspace', icon: BookOpen },
  { id: 'labs', label: 'Interactive Labs', group: 'workspace', icon: Atom },
  { id: 'league', label: 'League & Planner', group: 'workspace', icon: Trophy },
  { id: 'community', label: 'Community', group: 'workspace', icon: MessageSquare },
  { id: 'events', label: 'Events & Certs', group: 'workspace', icon: Calendar },
  { id: 'achievements', label: 'Identity & Progress', group: 'more', icon: Award },
  { id: 'reels', label: 'Promo Reels', group: 'more', icon: Film },
  { id: 'settings', label: 'Settings', group: 'more', icon: Settings },
];

const TAB_TITLES: Record<NavTab, string> = {
  overview: 'Overview',
  tutor: 'AI Tutor Chat',
  checker: 'Answer Sheet Grader',
  notes: 'Notes & Homework Tasks',
  packs: 'Study Packs & Mistake Vault',
  mocks: 'Mock Quizzes',
  vault: 'Sure-Shot Exam Vault',
  labs: 'Interactive Labs',
  league: 'Leaderboard & Exam Planner',
  community: 'Student Community',
  events: '2027 Events & Certificates',
  achievements: 'Student Identity & Real Progress',
  reels: 'Social Media Reels',
  settings: 'Settings',
};

function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isYesterday(dayKey: string): boolean {
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const yy = y.getFullYear();
  const mm = String(y.getMonth() + 1).padStart(2, '0');
  const dd = String(y.getDate()).padStart(2, '0');
  return dayKey === `${yy}-${mm}-${dd}`;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'night' ? 'night' : 'day';
    } catch {
      return 'day';
    }
  });

  const initialRoute = useMemo(
    () =>
      typeof window !== 'undefined'
        ? parsePathname(window.location.pathname)
        : parsePathname('/'),
    [],
  );

  const [view, setView] = useState<AppView>(initialRoute.view);
  const [infoPage, setInfoPage] = useState<InfoPageKind>(initialRoute.infoPage);
  const [verifyCertId, setVerifyCertId] = useState<string>(initialRoute.certId || '');
  const [authGateMode, setAuthGateMode] = useState<'signin' | 'signup'>(initialRoute.authMode);
  const [privacyAck, setPrivacyAck] = useState<boolean>(() => {
    try {
      return localStorage.getItem(PRIVACY_ACK_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [vibeMode, setVibeMode] = useState<VibeMode>('student');
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [localGuestMode, setLocalGuestMode] = useState(false);
  const [indexedChats, setIndexedChats] = useState<ChatConversation[]>([]);
  const [indexedNotes, setIndexedNotes] = useState<StudyNote[]>([]);
  const [indexedTasks, setIndexedTasks] = useState<StudyTask[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_COLLAPSE_KEY, sidebarCollapsed ? '1' : '0');
    } catch {
      // Ignore storage error
    }
  }, [sidebarCollapsed]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (view === 'dashboard') {
          e.preventDefault();
          setSearchOpen((prev) => !prev);
        }
      }
      if (e.key === 'Escape' && searchOpen) {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [view, searchOpen]);

  const navigatePath = useCallback((path: string, replace = false) => {
    const parsed = parsePathname(path);
    setView(parsed.view);
    setInfoPage(parsed.infoPage);
    if (parsed.view === 'verify') {
      setVerifyCertId(parsed.certId || '');
    }
    if (parsed.view === 'auth') {
      setAuthGateMode(parsed.authMode);
    }
    if (typeof window !== 'undefined' && window.location.pathname !== path) {
      if (replace) {
        window.history.replaceState({}, '', path);
      } else {
        window.history.pushState({}, '', path);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const parsed = parsePathname(window.location.pathname);
      setView(parsed.view);
      setInfoPage(parsed.infoPage);
      if (parsed.view === 'verify') {
        setVerifyCertId(parsed.certId || '');
      }
      if (parsed.view === 'auth') {
        setAuthGateMode(parsed.authMode);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Sync per-route title, meta description, Open Graph, canonical URL, and robots directive
  useEffect(() => {
    const key =
      view === 'landing'
        ? '/'
        : view === 'pricing'
          ? '/pricing'
          : view === 'brand'
            ? '/brand'
            : view === 'community'
              ? '/community'
              : view === 'events'
                ? '/events'
                : view === 'verify'
                  ? '/verify'
                  : view === 'auth'
                    ? authGateMode === 'signup'
                      ? '/signup'
                      : '/login'
                    : view === 'dashboard'
                      ? '/dashboard'
                      : infoPage === 'not-found'
                        ? '/404'
                        : `/${infoPage}`;
    const meta = ROUTE_META[key] || ROUTE_META['/404'];
    document.title = meta.title;
    setMetaContent('meta[name="description"]', 'content', meta.description);
    setMetaContent('meta[property="og:title"]', 'content', meta.title);
    setMetaContent('meta[property="og:description"]', 'content', meta.description);
    setMetaContent('meta[name="twitter:title"]', 'content', meta.title);
    setMetaContent('meta[name="twitter:description"]', 'content', meta.description);
    setMetaContent(
      'meta[name="robots"]',
      'content',
      meta.indexable ? 'index, follow, max-image-preview:large, max-snippet:-1' : 'noindex, nofollow',
    );
    const canonicalHref = `${window.location.origin}${key === '/404' ? window.location.pathname : key}`;
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalHref);
    setMetaContent('meta[property="og:url"]', 'content', canonicalHref);
  }, [view, authGateMode, infoPage]);

  const dismissPrivacyNotice = () => {
    setPrivacyAck(true);
    try {
      localStorage.setItem(PRIVACY_ACK_KEY, '1');
    } catch {
      // Ignore storage error
    }
  };

  const [gradeBand, setGradeBand] = useState<GradeBand>('9-10');
  const [workbenchTab, setWorkbenchTab] = useState<'tutor' | 'checker'>('tutor');

  const [progress, setProgress] = useState<ProgressState>(() => {
    const parsed = readJson<Partial<ProgressState> | null>(STORAGE_KEY, null);
    if (!parsed) return DEFAULT_PROGRESS;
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
      chaptersPracticed: Array.isArray(parsed.chaptersPracticed) ? parsed.chaptersPracticed : [],
      masteredFlashcards: Array.isArray(parsed.masteredFlashcards) ? parsed.masteredFlashcards : [],
      mistakeVault: Array.isArray(parsed.mistakeVault) ? parsed.mistakeVault : [],
    };
  });

  const [quizHistory, setQuizHistory] = useState<QuizAttempt[]>(() =>
    readJson<QuizAttempt[]>(QUIZ_HISTORY_KEY, []),
  );
  const [activityLog, setActivityLog] = useState<ActivityEvent[]>(() =>
    readJson<ActivityEvent[]>(ACTIVITY_KEY, []),
  );
  const [practicedSureShotIds, setPracticedSureShotIds] = useState<string[]>(() =>
    readJson<string[]>(SURESHOT_KEY, []),
  );

  const [queuedPrompt, setQueuedPrompt] = useState<{
    text: string;
    language: LanguagePref;
    imageDataUrl?: string;
    nonce: number;
  } | null>(null);

  const [trialModalState, setTrialModalState] = useState<{
    open: boolean;
    planId?: string;
    sibling?: boolean;
  }>({ open: false });
  const [focusTimerOpen, setFocusTimerOpen] = useState(false);
  const [teacherPortalOpen, setTeacherPortalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup'>('signin');
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [esewaState, setEsewaState] = useState<{
    open: boolean;
    planName: string;
    amountNpr: number;
  }>({ open: false, planName: 'Plus', amountNpr: 299 });

  const [accountRole, setAccountRole] = useState<AccountRole>(() => {
    try {
      const saved = localStorage.getItem(ROLE_KEY);
      if (saved === 'parent' || saved === 'teacher') return saved;
    } catch {
      // Ignore storage error
    }
    return 'student';
  });

  const [proStatus, setProStatus] = useState<{
    isPro: boolean;
    proPlan: string | null;
    pendingCount: number;
  }>({ isPro: false, proPlan: null, pendingCount: 0 });

  const [lastPaymentEmail, setLastPaymentEmail] = useState<string | null>(() => {
    try {
      return localStorage.getItem(LAST_EMAIL_KEY);
    } catch {
      return null;
    }
  });

  // Auth & Firestore sync state
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const userScopeKey = cloudUser?.uid || 'local';

  useEffect(() => {
    setIndexedChats(loadUserConversations(userScopeKey));
    setIndexedNotes(loadUserNotes(userScopeKey));
    setIndexedTasks(loadUserTasks(userScopeKey));
  }, [userScopeKey]);
  const [authReady, setAuthReady] = useState(false);
  const [cloudStatus, setCloudStatus] = useState<'local' | 'syncing' | 'synced' | 'error'>('local');
  const [lastSyncedLabel, setLastSyncedLabel] = useState<string | null>(null);
  const hydratedUidRef = useRef<string | null>(null);
  const latestStateRef = useRef({ gradeBand, progress });

  useEffect(() => {
    latestStateRef.current = { gradeBand, progress };
  }, [gradeBand, progress]);

  // Persist theme & local data
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'night');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage write issues
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage write issues
    }
  }, [progress]);

  useEffect(() => {
    try {
      localStorage.setItem(QUIZ_HISTORY_KEY, JSON.stringify(quizHistory));
    } catch {
      // Ignore storage write issues
    }
  }, [quizHistory]);

  useEffect(() => {
    try {
      localStorage.setItem(ACTIVITY_KEY, JSON.stringify(activityLog));
    } catch {
      // Ignore storage write issues
    }
  }, [activityLog]);

  useEffect(() => {
    try {
      localStorage.setItem(SURESHOT_KEY, JSON.stringify(practicedSureShotIds));
    } catch {
      // Ignore storage write issues
    }
  }, [practicedSureShotIds]);

  const recordActivity = useCallback(
    (type: ActivityEvent['type'], title: string, detail: string) => {
      const evt: ActivityEvent = {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type,
        title,
        detail,
        timestamp: Date.now(),
      };
      setActivityLog((prev) => [evt, ...prev].slice(0, 40));
    },
    [],
  );

  const computeNextStreak = useCallback((currentStreak: number): number => {
    const today = getTodayKey();
    try {
      const last = localStorage.getItem(LAST_ACTIVE_DAY_KEY);
      if (last === today) {
        return Math.max(1, currentStreak);
      }
      localStorage.setItem(LAST_ACTIVE_DAY_KEY, today);
      if (last && isYesterday(last)) {
        return currentStreak + 1;
      }
      return 1;
    } catch {
      return Math.max(1, currentStreak);
    }
  }, []);

  const formatSyncTime = () => {
    const now = new Date();
    return `Synced ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  const syncNowToCloud = useCallback(
    async (userToSync: User, grade: GradeBand, state: ProgressState) => {
      if (!userToSync.emailVerified) {
        setCloudStatus('local');
        return;
      }
      setCloudStatus('syncing');
      try {
        await saveStudyProfileToCloud(userToSync, grade, state);
        setCloudStatus('synced');
        setLastSyncedLabel(formatSyncTime());
      } catch {
        setCloudStatus('error');
      }
    },
    [],
  );

  // Firebase Auth listener & real Firestore hydration
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setCloudUser(user);
      setAuthReady(true);
      if (!user) {
        hydratedUidRef.current = null;
        setCloudStatus('local');
        setLastSyncedLabel(null);
        return;
      }

      setLocalGuestMode(false);
      setView((prev) => {
        if (prev === 'auth') {
          if (typeof window !== 'undefined' && window.location.pathname !== '/dashboard') {
            window.history.replaceState({}, '', '/dashboard');
          }
          return 'dashboard';
        }
        return prev;
      });
      void (async () => {
        setCloudStatus('syncing');
        try {
          const remote = await loadStudyProfileFromCloud(user.uid);
          if (remote) {
            const validGrades: GradeBand[] = ['1-5', '6-8', '9-10', '11-12'];
            if (typeof remote.gradeBand === 'string' && validGrades.includes(remote.gradeBand as GradeBand)) {
              setGradeBand(remote.gradeBand as GradeBand);
            }
            setProgress((prev) => ({
              ...prev,
              xp: typeof remote.xp === 'number' ? remote.xp : prev.xp,
              streakDays: typeof remote.streakDays === 'number' ? remote.streakDays : prev.streakDays,
              coins: typeof remote.coins === 'number' ? remote.coins : prev.coins,
              completedQuizzes:
                typeof remote.completedQuizzes === 'number' ? remote.completedQuizzes : prev.completedQuizzes,
              doubtsSolved:
                typeof remote.doubtsSolved === 'number' ? remote.doubtsSolved : prev.doubtsSolved,
              selectedPlanId:
                typeof remote.selectedPlanId === 'string' ? remote.selectedPlanId : prev.selectedPlanId,
              offlineEnabled:
                typeof remote.offlineEnabled === 'boolean' ? remote.offlineEnabled : prev.offlineEnabled,
              leagueRegistered:
                typeof remote.leagueRegistered === 'boolean' ? remote.leagueRegistered : prev.leagueRegistered,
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
                title: typeof remote.rewardTitle === 'string' ? remote.rewardTitle : prev.rewardGoal.title,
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
            );
            setCloudStatus('synced');
            setLastSyncedLabel(formatSyncTime());
          } else {
            setCloudStatus('local');
          }

          // Hydrate real Mistake Vault subcollection from Firestore
          try {
            const remoteMistakes = await loadMistakesFromCloud(user.uid);
            if (Array.isArray(remoteMistakes)) {
              const normalizedMistakes: MistakeItem[] = remoteMistakes.map((m) => ({
                id: m.id,
                question: m.question,
                correctAnswer: m.correctAnswer,
                explanation: m.explanation || '',
                subject: m.subject,
                nextReviewLabel: m.nextReviewLabel || 'Tomorrow',
                mastered: Boolean(m.mastered),
                addedAt: Date.now(),
              }));
              setProgress((prev) => ({ ...prev, mistakeVault: normalizedMistakes }));
            }
          } catch {
            // Keep local mistakes if subcollection isn't readable yet
          }

          hydratedUidRef.current = user.uid;
        } catch {
          setCloudStatus(user.emailVerified ? 'error' : 'local');
        }
      })();
    });
    return () => unsub();
  }, []);

  // Debounced auto-save to Firestore (only when signed in + verified + hydrated)
  useEffect(() => {
    if (
      !authReady ||
      !cloudUser ||
      !cloudUser.emailVerified ||
      hydratedUidRef.current !== cloudUser.uid
    ) {
      return;
    }
    const timer = globalThis.setTimeout(() => {
      void syncNowToCloud(cloudUser, gradeBand, progress);
    }, 2000);
    return () => globalThis.clearTimeout(timer);
  }, [authReady, cloudUser, gradeBand, progress, syncNowToCloud]);

  // Check real eSewa payment verification status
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
        // Keep previous state offline
      }
    },
    [cloudUser?.email, lastPaymentEmail],
  );

  useEffect(() => {
    void refreshProStatus();
  }, [refreshProStatus]);

  // Study actions wired to real counters, streak, activity log, and Firestore
  const handleEarnXp = (amount: number, topic?: string) => {
    setProgress((prev) => ({
      ...prev,
      xp: prev.xp + amount,
      coins: prev.coins + Math.round(amount / 2),
      doubtsSolved: prev.doubtsSolved + 1,
      streakDays: computeNextStreak(prev.streakDays),
      chaptersPracticed:
        topic && !prev.chaptersPracticed.includes(topic)
          ? [...prev.chaptersPracticed, topic]
          : prev.chaptersPracticed,
    }));
    recordActivity('tutor', topic ? `Studied ${topic}` : 'Completed study step', `+${amount} XP earned`);
  };

  const handleMasterFlashcard = (id: string, title: string) => {
    let added = false;
    setProgress((prev) => {
      if (prev.masteredFlashcards.includes(id)) return prev;
      added = true;
      return {
        ...prev,
        masteredFlashcards: [...prev.masteredFlashcards, id],
        xp: prev.xp + 15,
        coins: prev.coins + 8,
        streakDays: computeNextStreak(prev.streakDays),
        chaptersPracticed: prev.chaptersPracticed.includes(title)
          ? prev.chaptersPracticed
          : [...prev.chaptersPracticed, title],
      };
    });
    if (added) {
      recordActivity('flashcard', 'Flashcard mastered', `${title} · +15 XP`);
    }
  };

  const handleAddMistake = (item: Omit<MistakeItem, 'id' | 'addedAt' | 'mastered'>) => {
    const newItem: MistakeItem = {
      ...item,
      id: `mv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      addedAt: Date.now(),
      mastered: false,
    };
    let inserted = false;
    setProgress((prev) => {
      const exists = prev.mistakeVault.some(
        (m) => m.question.toLowerCase() === item.question.toLowerCase() && !m.mastered,
      );
      if (exists) return prev;
      inserted = true;
      return {
        ...prev,
        mistakeVault: [newItem, ...prev.mistakeVault],
      };
    });
    if (inserted) {
      recordActivity('mistake', 'Saved to Mistake Vault', item.subject);
      if (cloudUser?.emailVerified && hydratedUidRef.current === cloudUser.uid) {
        void createMistakeInCloud(cloudUser.uid, newItem).catch(() => {
          // Local copy remains saved
        });
      }
    }
  };

  const handleMasterMistake = (id: string) => {
    setProgress((prev) => ({
      ...prev,
      streakDays: computeNextStreak(prev.streakDays),
      mistakeVault: prev.mistakeVault.map((m) =>
        m.id === id ? { ...m, mastered: true, nextReviewLabel: 'Mastered' } : m,
      ),
    }));
    recordActivity('mistake', 'Mistake mastered', 'Marked reviewed in vault');
    if (cloudUser?.emailVerified && hydratedUidRef.current === cloudUser.uid) {
      void updateMistakeInCloud(cloudUser.uid, id, {
        mastered: true,
        nextReviewLabel: 'Mastered',
      }).catch(() => {
        // Local update remains saved
      });
    }
  };

  const handleRemoveMistake = (id: string) => {
    setProgress((prev) => ({
      ...prev,
      mistakeVault: prev.mistakeVault.filter((m) => m.id !== id),
    }));
    recordActivity('mistake', 'Removed mistake item', 'Cleared from Mistake Vault');
    if (cloudUser?.emailVerified && hydratedUidRef.current === cloudUser.uid) {
      void deleteMistakeInCloud(cloudUser.uid, id).catch(() => {
        // Local removal remains saved
      });
    }
  };

  const handleQuizComplete = (scorePercent: number, topic: string) => {
    const attempt: QuizAttempt = {
      id: `qz-${Date.now()}`,
      topic,
      scorePercent: Math.max(0, Math.min(100, Math.round(scorePercent))),
      timestamp: Date.now(),
    };
    setQuizHistory((prev) => [...prev, attempt].slice(-30));
    setProgress((prev) => ({
      ...prev,
      completedQuizzes: prev.completedQuizzes + 1,
      streakDays: computeNextStreak(prev.streakDays),
    }));
    recordActivity('quiz', `Quiz completed: ${topic}`, `Scored ${attempt.scorePercent}%`);
  };

  const handleToggleSureShot = (id: string, chapter: string) => {
    setPracticedSureShotIds((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
      if (!exists) {
        handleEarnXp(10, chapter);
      }
      return next;
    });
  };

  const handleAskWithHints = (question: string) => {
    setWorkbenchTab('tutor');
    setActiveTab('tutor');
    setQueuedPrompt({
      text: question,
      language: 'both',
      nonce: Date.now(),
    });
  };

  const handleNavigateOverviewTab = (
    target:
      | 'tutor'
      | 'checker'
      | 'packs'
      | 'mocks'
      | 'vault'
      | 'league'
      | 'settings'
      | 'flashcards'
      | 'calendar'
      | 'mistake-vault',
  ) => {
    if (target === 'checker') {
      setWorkbenchTab('checker');
      setActiveTab('checker');
      return;
    }
    if (target === 'flashcards' || target === 'mistake-vault') {
      setActiveTab('packs');
      return;
    }
    if (target === 'calendar') {
      setActiveTab('notes');
      return;
    }
    if (target === 'tutor') {
      setWorkbenchTab('tutor');
    }
    setActiveTab(target);
  };

  const handleChangeAccountRole = (nextRole: AccountRole) => {
    setAccountRole(nextRole);
    try {
      localStorage.setItem(ROLE_KEY, nextRole);
    } catch {
      // Ignore storage error
    }
    recordActivity('settings', 'Updated account role', `Switched to ${nextRole}`);
  };

  const handleUpdateDisplayName = async (nextName: string) => {
    if (!cloudUser) return;
    await updateUserDisplayName(nextName);
    recordActivity('settings', 'Updated display name', nextName);
    await syncNowToCloud(cloudUser, gradeBand, progress);
  };

  const handleResendVerification = async () => {
    if (!cloudUser) return;
    await sendVerificationEmailToUser();
    recordActivity('settings', 'Verification email sent', cloudUser.email || '');
  };

  const handleCloudSignOut = async () => {
    await signOutUser();
    setLocalGuestMode(false);
    setActiveTab('overview');
    navigatePath('/');
  };

  const handleResetLocalData = () => {
    setProgress(DEFAULT_PROGRESS);
    setQuizHistory([]);
    setActivityLog([]);
    setPracticedSureShotIds([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(QUIZ_HISTORY_KEY);
      localStorage.removeItem(ACTIVITY_KEY);
      localStorage.removeItem(SURESHOT_KEY);
      localStorage.removeItem(LAST_ACTIVE_DAY_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const handleExportData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'Study Sathi',
      gradeBand,
      role: accountRole,
      progress,
      quizHistory,
      activityLog,
      practicedSureShotIds,
      conversations: loadUserConversations(userScopeKey),
      notes: loadUserNotes(userScopeKey),
      tasks: loadUserTasks(userScopeKey),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `study-sathi-export-${getTodayKey()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    recordActivity('settings', 'Exported study data', 'Downloaded JSON backup');
  };

  const bestQuizScore = useMemo(() => {
    if (quizHistory.length === 0) return 0;
    return Math.max(...quizHistory.map((q) => q.scorePercent));
  }, [quizHistory]);

  const displayName =
    cloudUser?.displayName || cloudUser?.email?.split('@')[0] || 'Student';
  const initials = displayName
    .split(/\s+/)
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const openAuthPage = (mode: 'signin' | 'signup' = 'signin') => {
    navigatePath(mode === 'signup' ? '/signup' : '/login');
  };

  const enterDashboardOrAuth = (targetTab: NavTab = 'overview', mode: 'signin' | 'signup' = 'signup') => {
    setActiveTab(targetTab);
    if (cloudUser || localGuestMode) {
      navigatePath('/dashboard');
    } else {
      openAuthPage(mode);
    }
  };

  const handleLandingNavigate = (sectionId: string, mode?: VibeMode) => {
    if (mode) setVibeMode(mode);
    if (sectionId === 'studio') {
      document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    const tabMap: Record<string, NavTab> = {
      packs: 'packs',
      explorers: 'labs',
      mocks: 'mocks',
      videos: 'reels',
      league: 'league',
      tutor: 'tutor',
      checker: 'tutor',
      parent: 'settings',
    };
    if (sectionId === 'checker') {
      setWorkbenchTab('checker');
    }
    enterDashboardOrAuth(tabMap[sectionId] || 'overview', 'signin');
  };

  const handleLandingPromptSubmit = (
    text: string,
    language: LanguagePref = 'both',
    imageDataUrl?: string,
  ) => {
    setWorkbenchTab('tutor');
    setQueuedPrompt({
      text: text || 'Read this textbook question photo and help me solve it with hints.',
      language,
      imageDataUrl,
      nonce: Date.now(),
    });
    enterDashboardOrAuth('tutor', 'signin');
  };

  const handleLandingQuickAction = (action: 'snap' | 'mock' | 'nepali' | 'grade') => {
    if (action === 'snap') {
      setWorkbenchTab('tutor');
      enterDashboardOrAuth('tutor', 'signin');
    } else if (action === 'mock') {
      enterDashboardOrAuth('mocks', 'signin');
    } else if (action === 'grade') {
      setWorkbenchTab('checker');
      enterDashboardOrAuth('tutor', 'signin');
    } else {
      handleLandingPromptSubmit(
        gradeBand === '1-5'
          ? 'Explain fractions using sharing momos in simple Nepali'
          : gradeBand === '6-8'
            ? 'Explain Class 8 Algebra Factorization in simple Nepali'
            : gradeBand === '9-10'
              ? 'Explain Class 10 Trigonometry sin²θ + cos²θ = 1 in simple Nepali'
              : 'Explain Kirchhoff’s law in simple Nepali for NEB Class 12',
        'ne',
      );
    }
  };

  // Wait for Firebase auth resolution before rendering
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0B1021] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#2563EB] dark:text-[#FBBF24]" />
      </div>
    );
  }

  // Public Pricing & Plans page
  if (view === 'pricing') {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense fallback={<div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0B1021] flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-[#2563EB] dark:text-[#FBBF24]" /></div>}>
          <PricingPage
            theme={theme}
            onToggleTheme={() => setTheme((prev) => (prev === 'day' ? 'night' : 'day'))}
            onNavigate={navigatePath}
            onStartFree={() => enterDashboardOrAuth('overview', 'signup')}
            onSelectPaidPlan={(_planId, cycle, amountNpr, planName) => {
              setEsewaState({
                open: true,
                planName: `${planName} (${cycle === 'yearly' ? 'Yearly' : 'Monthly'})`,
                amountNpr,
              });
            }}
          />
          <EsewaPaymentModal
            open={esewaState.open}
            planName={esewaState.planName}
            amountNpr={esewaState.amountNpr}
            userEmail={cloudUser?.email || lastPaymentEmail}
            onBack={() => setEsewaState((prev) => ({ ...prev, open: false }))}
            onClose={() => setEsewaState((prev) => ({ ...prev, open: false }))}
            onSubmitted={(submittedEmail) => {
              setLastPaymentEmail(submittedEmail);
              try {
                localStorage.setItem(LAST_EMAIL_KEY, submittedEmail);
              } catch {
                // Ignore storage error
              }
              void refreshProStatus(submittedEmail);
            }}
          />
        </Suspense>
      </MotionConfig>
    );
  }

  // Public Brand Guidelines & Social Media Kit page
  if (view === 'brand') {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense fallback={<div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0B1021] flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-[#2563EB] dark:text-[#FBBF24]" /></div>}>
          <BrandKitPage
            theme={theme}
            onToggleTheme={() => setTheme((prev) => (prev === 'day' ? 'night' : 'day'))}
            onNavigate={navigatePath}
          />
        </Suspense>
      </MotionConfig>
    );
  }

  // Public Student Community page
  if (view === 'community') {
    return (
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-[#F8FAFC]">
          <Navbar
            onOpenTrial={() => navigatePath('/pricing')}
            onNavigate={handleLandingNavigate}
            onOpenRoute={(path) => navigatePath(path)}
            accountName={cloudUser ? displayName : localGuestMode ? 'Local' : null}
            isPro={proStatus.isPro}
            onOpenAuth={(mode) => openAuthPage(mode)}
            onOpenDashboard={() => {
              setActiveTab('community');
              navigatePath('/dashboard');
            }}
          />
          <main className="max-w-[1160px] mx-auto px-4 sm:px-6 py-8">
            <Suspense fallback={<PanelLoadingFallback />}>
              <CommunityHub
                studentUid={cloudUser?.uid}
                defaultDisplayName={displayName}
                onNavigateEvents={() => navigatePath('/events')}
              />
            </Suspense>
          </main>
        </div>
      </MotionConfig>
    );
  }

  // Public Events & Certificates page
  if (view === 'events') {
    return (
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-[#F8FAFC]">
          <Navbar
            onOpenTrial={() => navigatePath('/pricing')}
            onNavigate={handleLandingNavigate}
            onOpenRoute={(path) => navigatePath(path)}
            accountName={cloudUser ? displayName : localGuestMode ? 'Local' : null}
            isPro={proStatus.isPro}
            onOpenAuth={(mode) => openAuthPage(mode)}
            onOpenDashboard={() => {
              setActiveTab('events');
              navigatePath('/dashboard');
            }}
          />
          <main className="max-w-[1160px] mx-auto px-4 sm:px-6 py-8">
            <Suspense fallback={<PanelLoadingFallback />}>
              <EventsAndCertificatesHub
                studentUid={cloudUser?.uid}
                defaultDisplayName={cloudUser?.displayName || ''}
                defaultGradeBand={gradeBand}
                onOpenVerify={(certId) =>
                  navigatePath(certId ? `/verify/${encodeURIComponent(certId)}` : '/verify')
                }
              />
            </Suspense>
          </main>
        </div>
      </MotionConfig>
    );
  }

  // Public Certificate Verification page
  if (view === 'verify') {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense fallback={<div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0B1021] flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-[#2563EB] dark:text-[#FBBF24]" /></div>}>
          <CertificateVerifyPage initialCertId={verifyCertId} onNavigate={navigatePath} />
        </Suspense>
      </MotionConfig>
    );
  }

  // Public trust, info, legal, and 404 pages
  if (view === 'info') {
    return (
      <MotionConfig reducedMotion="user">
        <InfoPages
          page={infoPage}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'day' ? 'night' : 'day'))}
          onNavigate={navigatePath}
        />
      </MotionConfig>
    );
  }

  // Dedicated Login / Sign Up Page (Google + Email/Password only)
  if (view === 'auth') {
    return (
      <MotionConfig reducedMotion="user">
        <AuthGate
          theme={theme}
          initialMode={authGateMode}
          onToggleTheme={() => setTheme((prev) => (prev === 'day' ? 'night' : 'day'))}
          onBackToHome={() => navigatePath('/')}
          onContinueLocal={() => {
            setLocalGuestMode(true);
            navigatePath('/dashboard');
          }}
        />
      </MotionConfig>
    );
  }

  // Original Study Sathi Landing Page with Start Free & Log In / Sign Up CTAs
  if (view === 'landing') {
    return (
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-[#F8FAFC] transition-colors duration-200">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#2563EB] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
          >
            Skip to main content
          </a>
          <Navbar
            onOpenTrial={() => navigatePath('/pricing')}
            onNavigate={handleLandingNavigate}
            onOpenRoute={(path) => navigatePath(path)}
            accountName={cloudUser ? displayName : localGuestMode ? 'Local' : null}
            isPro={proStatus.isPro}
            onOpenAuth={(mode) => openAuthPage(mode)}
            onOpenDashboard={() => {
              setActiveTab('overview');
              navigatePath('/dashboard');
            }}
          />

          <main id="main-content">
            <HeroStudio
              gradeBand={gradeBand}
              onChangeGrade={setGradeBand}
              vibeMode={vibeMode}
              onChangeVibe={setVibeMode}
              theme={theme}
              onToggleTheme={() => setTheme((prev) => (prev === 'day' ? 'night' : 'day'))}
              streakDays={progress.streakDays}
              xp={progress.xp}
              coins={progress.coins}
              focusLockEnabled={progress.focusLock.enabled}
              onSubmitPrompt={handleLandingPromptSubmit}
              onQuickAction={handleLandingQuickAction}
              onOpenReportPreview={() => enterDashboardOrAuth('overview', 'signin')}
              onOpenFocusTimer={() => enterDashboardOrAuth('overview', 'signin')}
              onStart={() => enterDashboardOrAuth('overview', 'signup')}
              startLabel={cloudUser || localGuestMode ? 'Open Dashboard' : 'Start Studying Free'}
              onOpenAuth={() =>
                cloudUser || localGuestMode ? navigatePath('/dashboard') : openAuthPage('signin')
              }
              accountLabel={cloudUser ? displayName.split(' ')[0] : localGuestMode ? 'Local' : null}
            />

            <ScrollRevealManifesto />

            <BentoSkillsGrid
              onSelectCard={(target) => {
                if (target === 'checker') {
                  setWorkbenchTab('checker');
                  enterDashboardOrAuth('tutor', 'signin');
                } else if (target === 'mocks') {
                  enterDashboardOrAuth('mocks', 'signin');
                } else if (target === 'parent') {
                  enterDashboardOrAuth('settings', 'signin');
                } else {
                  enterDashboardOrAuth('tutor', 'signin');
                }
              }}
            />
            <LandingPricingFaq
              onStartFree={() => enterDashboardOrAuth('overview', 'signup')}
              onViewPricing={() => navigatePath('/pricing')}
              onViewBrand={() => navigatePath('/brand')}
            />
          </main>

          <footer className="border-t border-slate-200 dark:border-white/10 py-10 px-4 sm:px-6 mt-8">
            <div className="max-w-[1200px] mx-auto flex flex-col md:flex-row items-center justify-between gap-5 text-xs text-[#6B7280] dark:text-slate-400">
              <div className="flex items-center gap-3">
                <BrandMark variant="horizontal" size="sm" />
                <span aria-hidden="true">·</span>
                <span>Hint-first study studio for students worldwide</span>
              </div>
              <nav aria-label="Footer navigation" className="flex flex-wrap items-center justify-center gap-4 sm:gap-5">
                <button
                  type="button"
                  onClick={() => enterDashboardOrAuth('overview', 'signup')}
                  className="font-semibold text-[#2563EB] dark:text-[#FBBF24] hover:underline cursor-pointer"
                >
                  {cloudUser || localGuestMode ? 'Open Dashboard' : 'Start Free Forever'}
                </button>
                <button
                  type="button"
                  onClick={() => navigatePath('/pricing')}
                  className="hover:text-[#111827] dark:hover:text-white cursor-pointer"
                >
                  Pricing
                </button>
                <button
                  type="button"
                  onClick={() => navigatePath('/community')}
                  className="hover:text-[#111827] dark:hover:text-white cursor-pointer"
                >
                  Community
                </button>
                <button
                  type="button"
                  onClick={() => navigatePath('/events')}
                  className="hover:text-[#111827] dark:hover:text-white cursor-pointer"
                >
                  Events
                </button>
                <button
                  type="button"
                  onClick={() => navigatePath('/verify')}
                  className="hover:text-[#111827] dark:hover:text-white cursor-pointer"
                >
                  Verify Certificate
                </button>
                <button
                  type="button"
                  onClick={() => navigatePath('/brand')}
                  className="hover:text-[#111827] dark:hover:text-white cursor-pointer"
                >
                  Brand Kit
                </button>
                <button
                  type="button"
                  onClick={() => openAuthPage('signin')}
                  className="hover:text-[#111827] dark:hover:text-white cursor-pointer"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => navigatePath('/about')}
                  className="hover:text-[#111827] dark:hover:text-white cursor-pointer"
                >
                  About
                </button>
                <button
                  type="button"
                  onClick={() => navigatePath('/faq')}
                  className="hover:text-[#111827] dark:hover:text-white cursor-pointer"
                >
                  FAQ
                </button>
                <button
                  type="button"
                  onClick={() => navigatePath('/contact')}
                  className="hover:text-[#111827] dark:hover:text-white cursor-pointer"
                >
                  Contact
                </button>
                <button
                  type="button"
                  onClick={() => navigatePath('/privacy')}
                  className="hover:text-[#111827] dark:hover:text-white cursor-pointer"
                >
                  Privacy
                </button>
                <button
                  type="button"
                  onClick={() => navigatePath('/terms')}
                  className="hover:text-[#111827] dark:hover:text-white cursor-pointer"
                >
                  Terms
                </button>
              </nav>
            </div>
          </footer>

          {!privacyAck && (
            <div
              role="region"
              aria-label="Essential storage notice"
              className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-md z-40 rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/15 shadow-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3 text-xs"
            >
              <p className="text-[#4B5563] dark:text-slate-300 leading-relaxed flex-1">
                Study Sathi uses essential browser storage for theme and study progress—no ad trackers.{' '}
                <button
                  type="button"
                  onClick={() => navigatePath('/privacy')}
                  className="underline font-semibold text-[#2563EB] dark:text-[#FBBF24] cursor-pointer"
                >
                  Privacy Policy
                </button>
              </p>
              <button
                type="button"
                onClick={dismissPrivacyNotice}
                className="shrink-0 px-3.5 py-2 rounded-lg bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] font-semibold cursor-pointer"
              >
                Got it
              </button>
            </div>
          )}

          <OfflineIndicator />
        </div>
      </MotionConfig>
    );
  }

  const selectTab = (tab: NavTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const SidebarContent = (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className={`h-16 ${sidebarCollapsed ? 'px-2 justify-center' : 'px-4 justify-between'} flex items-center border-b border-slate-200 dark:border-white/10 shrink-0`}>
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            navigatePath('/');
          }}
          className="inline-flex items-center cursor-pointer text-left"
          title="Back to landing page"
        >
          <BrandMark variant={sidebarCollapsed ? 'symbol' : 'horizontal'} size="sm" />
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Nav Links */}
      <nav aria-label="Dashboard navigation" className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
        <div className="space-y-1">
          {!sidebarCollapsed && (
            <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
              Workspace
            </div>
          )}
          {NAV_ITEMS.filter((i) => i.group === 'workspace').map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={item.label}
                aria-current={active ? 'page' : undefined}
                onClick={() => selectTab(item.id)}
                className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center px-2' : 'gap-2.5 px-2.5'} py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EFF6FF] dark:bg-[#1E294D] text-[#1D4ED8] dark:text-[#FBBF24]'
                    : 'text-[#4B5563] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </div>

        <div className="space-y-1">
          {!sidebarCollapsed && (
            <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
              Media &amp; Account
            </div>
          )}
          {NAV_ITEMS.filter((i) => i.group === 'more').map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={item.label}
                aria-current={active ? 'page' : undefined}
                onClick={() => selectTab(item.id)}
                className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center px-2' : 'gap-2.5 px-2.5'} py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EFF6FF] dark:bg-[#1E294D] text-[#1D4ED8] dark:text-[#FBBF24]'
                    : 'text-[#4B5563] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Grade Band Quick Switcher + Sync Footnote */}
      <div className="p-3 border-t border-slate-200 dark:border-white/10 space-y-2.5 shrink-0">
        {!sidebarCollapsed && (
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF] mb-1.5">
              Class Band
            </div>
            <div className="grid grid-cols-4 gap-1">
              {(['1-5', '6-8', '9-10', '11-12'] as GradeBand[]).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setGradeBand(b)}
                  className={`py-1.5 rounded-md text-[10px] font-mono font-semibold cursor-pointer ${
                    gradeBand === b
                      ? 'bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021]'
                      : 'bg-slate-100 dark:bg-white/5 text-[#4B5563] dark:text-slate-300'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          title="Back to Home Page"
          onClick={() => {
            setMobileMenuOpen(false);
            navigatePath('/');
          }}
          className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-[11px] font-semibold text-[#374151] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
        >
          <Home className="w-3.5 h-3.5" />
          {!sidebarCollapsed && 'Back to Home Page'}
        </button>

        {!sidebarCollapsed && (
          <div className="text-[11px] text-[#6B7280] dark:text-slate-400 truncate">
            {cloudUser
              ? cloudStatus === 'syncing'
                ? 'Syncing to cloud…'
                : lastSyncedLabel || (cloudUser.emailVerified ? 'Cloud ready' : 'Verify email to sync')
              : 'Local browser mode'}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-[#F8FAFC] flex transition-colors duration-200">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#2563EB] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>
        {/* Desktop Fixed Sidebar (Collapsible) */}
        <aside className={`hidden lg:block ${sidebarCollapsed ? 'w-[68px]' : 'w-[236px]'} transition-[width] duration-200 shrink-0 bg-white dark:bg-[#0F162C] border-r border-slate-200 dark:border-white/10 sticky top-0 h-screen`}>
          {SidebarContent}
        </aside>

        {/* Mobile Slide-Over Sidebar */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <div
              className="fixed inset-0 bg-black/50 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative z-10 w-[260px] max-w-[85vw] bg-white dark:bg-[#0F162C] border-r border-slate-200 dark:border-white/10 h-full shadow-2xl">
              {SidebarContent}
            </aside>
          </div>
        )}

        {/* Main Column */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Minimal Top Bar */}
          <header className="h-16 sticky top-0 z-30 bg-white/90 dark:bg-[#0F162C]/90 backdrop-blur border-b border-slate-200 dark:border-white/10 px-4 sm:px-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                aria-expanded={mobileMenuOpen}
                className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-white/15 text-[#374151] dark:text-slate-200 cursor-pointer"
              >
                <Menu className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSidebarCollapsed((c) => !c)}
                aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="hidden lg:inline-flex p-2 rounded-lg border border-slate-200 dark:border-white/15 text-[#374151] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-2 min-w-0">
                <span className="hidden sm:inline text-xs text-[#9CA3AF]">Workspace /</span>
                <span className="font-display text-sm sm:text-base font-bold truncate">
                  {TAB_TITLES[activeTab]}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search workspace"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-xs text-[#6B7280] dark:text-slate-300 hover:border-[#2563EB] dark:hover:border-[#FBBF24] cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Search</span>
                <kbd className="hidden md:inline font-mono text-[10px] px-1 py-0.5 rounded bg-slate-100 dark:bg-white/10">⌘K</kbd>
              </button>
              <NotificationBell
                studentUid={cloudUser?.uid}
                onNavigate={navigatePath}
                onOpenPreferences={() => selectTab('settings')}
              />

              <button
                type="button"
                onClick={() => setTheme((prev) => (prev === 'day' ? 'night' : 'day'))}
                aria-label="Toggle color theme"
                className="p-2 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-[#374151] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
              >
                {theme === 'night' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => selectTab('settings')}
                aria-label="Open account settings"
                className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
              >
                <span className="w-6 h-6 rounded-md bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-[10px] font-bold flex items-center justify-center">
                  {initials || 'S'}
                </span>
                <span className="hidden sm:inline text-xs font-semibold truncate max-w-[110px]">
                  {displayName}
                </span>
              </button>
            </div>
          </header>

          {/* Active Workspace Content */}
          <main id="main-content" className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1280px] w-full mx-auto">
            {activeTab === 'overview' && (
              <OverviewPanel
                userName={displayName}
                isSignedIn={Boolean(cloudUser)}
                emailVerified={Boolean(cloudUser?.emailVerified)}
                gradeBand={gradeBand}
                pendingPaymentsCount={proStatus.pendingCount}
                onResendVerification={handleResendVerification}
                onNavigate={(path) => {
                  const targetMap: Record<string, Parameters<typeof handleNavigateOverviewTab>[0]> = {
                    '/app/studio': 'packs',
                    '/app/tutor': 'tutor',
                    '/app/mock-tests': 'mocks',
                    '/app/saved': 'calendar',
                    '/app/settings': 'settings',
                  };
                  const target = targetMap[path];
                  if (target) {
                    handleNavigateOverviewTab(target);
                  } else {
                    setActiveTab('overview');
                  }
                }}
                onOpenAuth={() => {
                  setAuthModalMode('signin');
                  setAuthModalOpen(true);
                }}
              />
            )}

            {activeTab === 'tutor' && (
              <Suspense fallback={<PanelLoadingFallback />}>
                <ChatTutorWorkspace
                  userKey={userScopeKey}
                  userEmail={cloudUser?.email}
                  defaultGradeBand={gradeBand}
                  initialPrompt={queuedPrompt}
                  onEarnXp={handleEarnXp}
                  onOpenPlans={() => setTrialModalState({ open: true, planId: 'plus', sibling: false })}
                  onSwitchToChecker={() => {
                    setWorkbenchTab('checker');
                    setActiveTab('checker');
                  }}
                  onConversationsChange={setIndexedChats}
                />
              </Suspense>
            )}

            {activeTab === 'checker' && (
              <Suspense fallback={<PanelLoadingFallback />}>
                <AiHomeworkWorkspace
                  gradeBand={gradeBand}
                  activeTab={workbenchTab}
                  onChangeTab={setWorkbenchTab}
                  queuedPrompt={queuedPrompt}
                  onEarnXp={handleEarnXp}
                />
              </Suspense>
            )}

            {activeTab === 'notes' && (
              <Suspense fallback={<PanelLoadingFallback />}>
                <NotesAndTasksPanel
                  userKey={userScopeKey}
                  onNotesChange={setIndexedNotes}
                  onTasksChange={setIndexedTasks}
                />
              </Suspense>
            )}

            {activeTab === 'packs' && (
              <Suspense fallback={<PanelLoadingFallback />}>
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
              </Suspense>
            )}

            {activeTab === 'mocks' && (
              <Suspense fallback={<PanelLoadingFallback />}>
                <GradeMockStudio
                  gradeBand={gradeBand}
                  onEarnXp={handleEarnXp}
                  onQuizComplete={handleQuizComplete}
                  onMistakeCapture={handleAddMistake}
                />
              </Suspense>
            )}

            {activeTab === 'vault' && (
              <SureShotVault
                gradeBand={gradeBand}
                practicedIds={practicedSureShotIds}
                onTogglePracticed={handleToggleSureShot}
                onAskWithHints={(question) => handleAskWithHints(question)}
              />
            )}

            {activeTab === 'labs' && (
              <Suspense fallback={<PanelLoadingFallback />}>
                <InteractiveExplorers onEarnXp={handleEarnXp} />
              </Suspense>
            )}

            {activeTab === 'league' && (
              <Suspense fallback={<PanelLoadingFallback />}>
                <EcosystemHub
                  gradeBand={gradeBand}
                  xp={progress.xp}
                  bestQuizScore={bestQuizScore}
                  cloudUser={cloudUser}
                  leagueRegistered={progress.leagueRegistered}
                  onToggleLeagueRegister={() =>
                    setProgress((prev) => ({ ...prev, leagueRegistered: !prev.leagueRegistered }))
                  }
                  onEarnXp={handleEarnXp}
                  onOpenTeacherPortal={() => setTeacherPortalOpen(true)}
                  onOpenAuth={() => {
                    setAuthModalMode('signin');
                    setAuthModalOpen(true);
                  }}
                />
              </Suspense>
            )}

            {activeTab === 'community' && (
              <Suspense fallback={<PanelLoadingFallback />}>
                <CommunityHub
                  studentUid={cloudUser?.uid}
                  defaultDisplayName={displayName}
                  onNavigateEvents={() => selectTab('events')}
                />
              </Suspense>
            )}

            {activeTab === 'events' && (
              <Suspense fallback={<PanelLoadingFallback />}>
                <EventsAndCertificatesHub
                  studentUid={cloudUser?.uid}
                  defaultDisplayName={cloudUser?.displayName || ''}
                  defaultGradeBand={gradeBand}
                  onOpenVerify={(certId) =>
                    navigatePath(certId ? `/verify/${encodeURIComponent(certId)}` : '/verify')
                  }
                />
              </Suspense>
            )}

            {activeTab === 'achievements' && (
              <Suspense fallback={<PanelLoadingFallback />}>
                <StudentIdentityCard
                  studentUid={cloudUser?.uid}
                  defaultDisplayName={displayName}
                  completedQuizzes={progress.completedQuizzes}
                  notesCount={indexedNotes.length}
                />
              </Suspense>
            )}

            {activeTab === 'reels' && (
              <Suspense fallback={<PanelLoadingFallback />}>
                <AdVideoStudio />
              </Suspense>
            )}

            {activeTab === 'settings' && (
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
                studentUid={cloudUser?.uid}
                role={accountRole}
                onChangeRole={handleChangeAccountRole}
                gradeBand={gradeBand}
                onChangeGradeBand={setGradeBand}
                progress={progress}
                proStatus={proStatus}
                cloudStatus={cloudStatus}
                lastSyncedLabel={lastSyncedLabel}
                onManualSync={() => {
                  if (cloudUser) {
                    void syncNowToCloud(cloudUser, gradeBand, progress);
                    recordActivity('sync', 'Manual cloud sync triggered', cloudUser.email || '');
                  }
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
                onOpenPlans={() =>
                  setTrialModalState({ open: true, planId: 'plus', sibling: false })
                }
                onOpenAdmin={() => setAdminPanelOpen(true)}
                onOpenAuth={(mode) => {
                  setAuthModalMode(mode);
                  setAuthModalOpen(true);
                }}
                onSignOut={() => void handleCloudSignOut()}
                onExportData={handleExportData}
                onResetLocalData={handleResetLocalData}
              />
            )}
          </main>
        </div>

        {/* Functional Modals */}
        <TrialModal
          open={trialModalState.open}
          initialPlanId={trialModalState.planId}
          initialSibling={trialModalState.sibling}
          onClose={() => setTrialModalState((prev) => ({ ...prev, open: false }))}
          onSelectPlan={(planId) => setProgress((prev) => ({ ...prev, selectedPlanId: planId }))}
          onPayWithEsewa={(planName, amountNpr) => {
            setTrialModalState((prev) => ({ ...prev, open: false }));
            setEsewaState({ open: true, planName, amountNpr });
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
              localStorage.setItem(LAST_EMAIL_KEY, submittedEmail);
            } catch {
              // Ignore storage error
            }
            recordActivity('payment', 'eSewa payment proof submitted', esewaState.planName);
            void refreshProStatus(submittedEmail);
          }}
        />

        {adminPanelOpen && (
          <Suspense fallback={null}>
            <AdminPanelModal
              open={adminPanelOpen}
              onClose={() => setAdminPanelOpen(false)}
              onPaymentsChanged={() => void refreshProStatus()}
            />
          </Suspense>
        )}

        <FocusSessionModal
          open={focusTimerOpen}
          onClose={() => setFocusTimerOpen(false)}
          onPulseUpdate={() => {}}
          onCompleteSprint={(subject) => {
            handleEarnXp(50, `Focus Sprint: ${subject}`);
            recordActivity('timer', 'Focus sprint completed', `${subject} · +50 XP`);
          }}
        />

        <TeacherPortalModal
          open={teacherPortalOpen}
          onClose={() => setTeacherPortalOpen(false)}
        />

        <AuthModal
          open={authModalOpen}
          initialMode={authModalMode}
          onClose={() => setAuthModalOpen(false)}
          onSuccess={(selectedRole) => {
            if (selectedRole) handleChangeAccountRole(selectedRole);
            setAuthModalOpen(false);
            setLocalGuestMode(false);
            setActiveTab('overview');
          }}
        />

        <GlobalSearchModal
          open={searchOpen}
          onClose={() => setSearchOpen(false)}
          conversations={indexedChats}
          notes={indexedNotes}
          tasks={indexedTasks}
          mistakes={progress.mistakeVault}
          onSelectTarget={(target) => {
            if (target === 'tasks' || target === 'notes') {
              setActiveTab('notes');
            } else {
              setActiveTab(target);
            }
          }}
        />

        <OfflineIndicator />
      </div>
    </MotionConfig>
  );
}
