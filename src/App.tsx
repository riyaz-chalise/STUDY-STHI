import { useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import type { User } from 'firebase/auth';
import { Navbar } from './components/Navbar';
import { HeroStudio } from './components/HeroStudio';
import { ScrollRevealManifesto } from './components/ScrollRevealManifesto';
import { BentoSkillsGrid } from './components/BentoSkillsGrid';
import { AiHomeworkWorkspace } from './components/AiHomeworkWorkspace';
import { StudyPackHub } from './components/StudyPackHub';
import { InteractiveExplorers } from './components/InteractiveExplorers';
import { GradeMockStudio } from './components/GradeMockStudio';
import { EcosystemHub } from './components/EcosystemHub';
import { ParentDashboard } from './components/ParentDashboard';
import { ParentReportModal } from './components/ParentReportModal';
import { TrialModal } from './components/TrialModal';
import { SureShotVault } from './components/SureShotVault';
import { FocusSessionModal } from './components/FocusSessionModal';
import { TeacherPortalModal } from './components/TeacherPortalModal';
import { LaunchDashboard } from './components/LaunchDashboard';
import { OfflineIndicator } from './components/PWAInstallButton';
import { AuthModal } from './components/AuthModal';
import { EsewaPaymentModal } from './components/EsewaPaymentModal';
import { AdminPanelModal } from './components/AdminPanelModal';
import { INITIAL_CHILDREN } from './data/curriculum';
import {
  loadStudyProfileFromCloud,
  saveStudyProfileToCloud,
  signOutUser,
  auth,
} from './lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import {
  ChildReportProfile,
  FocusSchedule,
  GradeBand,
  LanguagePref,
  MistakeItem,
  ProgressState,
  ThemeMode,
  VibeMode,
} from './types/study';

const STORAGE_KEY = 'study-sahi-state-v2';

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

const INITIAL_MISTAKES: MistakeItem[] = [
  {
    id: 'mv-seed-1',
    question: 'Factorize completely: x² − 7x + 12',
    correctAnswer: '(x − 3)(x − 4)',
    explanation: 'Pick two numbers multiplying to +12 and adding to −7.',
    subject: 'Class 8 Algebra',
    nextReviewLabel: 'Due in 3 days',
    mastered: false,
    addedAt: Date.now() - 86400000,
  },
  {
    id: 'mv-seed-2',
    question: 'State the missing phrase in Ohm’s Law: V = I × R holds true at _______.',
    correctAnswer: 'Constant temperature',
    explanation: 'Board examiners deduct 0.5 mark when constant temperature is omitted.',
    subject: 'SEE Science',
    nextReviewLabel: 'Due today',
    mastered: false,
    addedAt: Date.now() - 172800000,
  },
];

const DEFAULT_PROGRESS: ProgressState = {
  xp: 1240,
  streakDays: 6,
  coins: 185,
  completedQuizzes: 4,
  doubtsSolved: 0,
  chaptersPracticed: ['Factorization'],
  masteredFlashcards: ['fc-9-10-1'],
  mistakeVault: INITIAL_MISTAKES,
  focusLock: DEFAULT_FOCUS_LOCK,
  rewardGoal: {
    title: 'Friday momo treat & movie night',
    targetStreakDays: 14,
    targetXp: 2000,
  },
  offlineEnabled: false,
  leagueRegistered: false,
  selectedPlanId: 'free',
};

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('study-sahi-theme');
      return saved === 'night' ? 'night' : 'day';
    } catch {
      return 'day';
    }
  });

  const [gradeBand, setGradeBand] = useState<GradeBand>('9-10');
  const [vibeMode, setVibeMode] = useState<VibeMode>('student');
  const [workbenchTab, setWorkbenchTab] = useState<'tutor' | 'checker'>('tutor');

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
          mistakeVault: Array.isArray(parsed.mistakeVault)
            ? parsed.mistakeVault
            : INITIAL_MISTAKES,
          masteredFlashcards: Array.isArray(parsed.masteredFlashcards)
            ? parsed.masteredFlashcards
            : DEFAULT_PROGRESS.masteredFlashcards,
        };
      }
    } catch {
      // Ignore storage read issues
    }
    return DEFAULT_PROGRESS;
  });

  const [sessionXpBonus, setSessionXpBonus] = useState(0);
  const [lastQuizNote, setLastQuizNote] = useState<string | null>(null);
  const [queuedPrompt, setQueuedPrompt] = useState<{
    text: string;
    language: LanguagePref;
    imageDataUrl?: string;
    nonce: number;
  } | null>(null);

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportChild, setReportChild] = useState<ChildReportProfile>(INITIAL_CHILDREN[0]);
  const [trialModalState, setTrialModalState] = useState<{
    open: boolean;
    planId?: string;
    sibling?: boolean;
  }>({ open: false });

  // Phase 2 live study pulse, timer, teacher portal, and Sure-Shot practiced bank
  const [focusTimerOpen, setFocusTimerOpen] = useState(false);
  const [teacherPortalOpen, setTeacherPortalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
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
  const [livePulse, setLivePulse] = useState<{
    subject: string;
    minsElapsed: number;
    active: boolean;
  } | null>(null);
  const [practicedSureShotIds, setPracticedSureShotIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('study-sahi-sureshot-v1');
      if (raw) return JSON.parse(raw);
    } catch {
      // Ignore storage error
    }
    return ['ss-910-1'];
  });

  const handleToggleSureShot = (id: string, chapter: string) => {
    setPracticedSureShotIds((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem('study-sahi-sureshot-v1', JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      if (!exists) {
        handleEarnXp(10, chapter);
      }
      return next;
    });
  };

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'night') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('study-sahi-theme', theme);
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

  // Phase 7: Google Auth + Firestore live cloud sync
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudStatus, setCloudStatus] = useState<'local' | 'syncing' | 'synced' | 'error'>('local');
  const [cloudMessage, setCloudMessage] = useState<string | null>(null);
  const [lastSyncedLabel, setLastSyncedLabel] = useState<string | null>(null);
  const hydratedUidRef = useRef<string | null>(null);
  const latestStateRef = useRef({ gradeBand, progress });

  useEffect(() => {
    latestStateRef.current = { gradeBand, progress };
  }, [gradeBand, progress]);

  const formatSyncTime = () => {
    const now = new Date();
    return `Last synced ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  const syncNowToCloud = useCallback(
    async (userToSync: User, grade: GradeBand, state: ProgressState) => {
      setCloudStatus('syncing');
      setCloudMessage(null);
      try {
        await saveStudyProfileToCloud(userToSync, grade, state);
        setCloudStatus('synced');
        setLastSyncedLabel(formatSyncTime());
      } catch {
        setCloudStatus('error');
        setCloudMessage('Could not sync to Firestore right now. Changes stay safely saved on this device.');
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
        setCloudStatus('local');
        setCloudMessage(null);
        setLastSyncedLabel(null);
        return;
      }

      void (async () => {
        setCloudStatus('syncing');
        setCloudMessage(null);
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
                title:
                  typeof remote.rewardTitle === 'string' ? remote.rewardTitle : prev.rewardGoal.title,
                targetStreakDays:
                  typeof remote.rewardTargetStreak === 'number'
                    ? remote.rewardTargetStreak
                    : prev.rewardGoal.targetStreakDays,
              },
            }));
            setCloudStatus('synced');
            setLastSyncedLabel(formatSyncTime());
          } else {
            await saveStudyProfileToCloud(
              user,
              latestStateRef.current.gradeBand,
              latestStateRef.current.progress,
            );
            setCloudStatus('synced');
            setLastSyncedLabel(formatSyncTime());
          }
          hydratedUidRef.current = user.uid;
        } catch {
          setCloudStatus('error');
          setCloudMessage('Signed in, but cloud read/write failed. Local backup stays active.');
        }
      })();
    });
    return () => unsub();
  }, []);

  // Debounced auto-save to Firestore (2s quiet period to protect quota)
  useEffect(() => {
    if (!authReady || !cloudUser || hydratedUidRef.current !== cloudUser.uid) return;
    const timer = globalThis.setTimeout(() => {
      void syncNowToCloud(cloudUser, gradeBand, progress);
    }, 2000);
    return () => globalThis.clearTimeout(timer);
  }, [authReady, cloudUser, gradeBand, progress, syncNowToCloud]);

  const refreshProStatus = useCallback(async (emailOverride?: string | null) => {
    const emailToCheck = emailOverride || cloudUser?.email || lastPaymentEmail;
    if (!emailToCheck) {
      setProStatus({ isPro: false, proPlan: null, pendingCount: 0 });
      return;
    }
    try {
      const resp = await fetch(
        `/api/payments/status?email=${encodeURIComponent(emailToCheck)}`,
      );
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
  }, [cloudUser?.email, lastPaymentEmail]);

  useEffect(() => {
    void refreshProStatus();
  }, [refreshProStatus]);

  const handleOpenAuth = () => {
    setCloudMessage(null);
    setAuthModalOpen(true);
  };

  const handleCloudSignOut = async () => {
    try {
      await signOutUser();
    } catch {
      setCloudMessage('Could not sign out right now.');
    }
  };

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleNavigate = (sectionId: string, mode?: VibeMode) => {
    if (mode) setVibeMode(mode);
    if (sectionId === 'checker') {
      setWorkbenchTab('checker');
      scrollToSection('tutor');
      return;
    }
    scrollToSection(sectionId);
  };

  const handleEarnXp = (amount: number, topic?: string) => {
    setSessionXpBonus((prev) => prev + amount);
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
    setSessionXpBonus((prev) => prev + 15);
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
          {
            ...item,
            id: `mv-${Date.now()}`,
            addedAt: Date.now(),
            mastered: false,
          },
          ...prev.mistakeVault,
        ],
      };
    });
  };

  const handleMasterMistake = (id: string) => {
    setProgress((prev) => ({
      ...prev,
      mistakeVault: prev.mistakeVault.map((m) =>
        m.id === id ? { ...m, mastered: true } : m,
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
    setLastQuizNote(`${scorePercent}% on ${topic}`);
    setProgress((prev) => ({
      ...prev,
      completedQuizzes: prev.completedQuizzes + 1,
    }));
  };

  const handlePromptSubmit = (
    text: string,
    language: LanguagePref = 'both',
    imageDataUrl?: string,
  ) => {
    setVibeMode('student');
    setWorkbenchTab('tutor');
    setQueuedPrompt({
      text: text || 'Read this textbook question photo and help me solve it with hints.',
      language,
      imageDataUrl,
      nonce: Date.now(),
    });
    setTimeout(() => scrollToSection('tutor'), 80);
  };

  const handleQuickAction = (action: 'snap' | 'mock' | 'nepali' | 'grade') => {
    if (action === 'snap') {
      setVibeMode('student');
      setWorkbenchTab('tutor');
      scrollToSection('tutor');
    } else if (action === 'mock') {
      setVibeMode('student');
      scrollToSection('mocks');
    } else if (action === 'nepali') {
      handlePromptSubmit(
        gradeBand === '1-5'
          ? 'Explain fractions using sharing momos in simple Nepali'
          : gradeBand === '6-8'
            ? 'Explain Class 8 Algebra Factorization in simple Nepali'
            : gradeBand === '9-10'
              ? 'Explain Class 10 Trigonometry sin²θ + cos²θ = 1 in simple Nepali'
              : 'Explain Kirchhoff’s law in simple Nepali for NEB Class 12',
        'ne',
      );
    } else if (action === 'grade') {
      setVibeMode('student');
      setWorkbenchTab('checker');
      scrollToSection('tutor');
    }
  };

  const handleChangeVibe = (mode: VibeMode) => {
    setVibeMode(mode);
    if (mode === 'parent') {
      setTimeout(() => scrollToSection('parent'), 80);
    }
  };

  const handleOpenReportModal = (child?: ChildReportProfile) => {
    setReportChild(child ?? (gradeBand === '9-10' ? INITIAL_CHILDREN[1] : INITIAL_CHILDREN[0]));
    setReportModalOpen(true);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-[#F8FAFC] transition-colors duration-200">
        <Navbar
          onOpenTrial={() => setTrialModalState({ open: true, planId: 'free', sibling: false })}
          onNavigate={handleNavigate}
        />

        <main>
          <HeroStudio
            gradeBand={gradeBand}
            onChangeGrade={setGradeBand}
            vibeMode={vibeMode}
            onChangeVibe={handleChangeVibe}
            theme={theme}
            onToggleTheme={() => setTheme((prev) => (prev === 'day' ? 'night' : 'day'))}
            streakDays={progress.streakDays}
            xp={progress.xp}
            coins={progress.coins}
            focusLockEnabled={progress.focusLock.enabled}
            onSubmitPrompt={handlePromptSubmit}
            onQuickAction={handleQuickAction}
            onOpenReportPreview={() => handleOpenReportModal()}
            onOpenFocusTimer={() => setFocusTimerOpen(true)}
            onOpenAuth={handleOpenAuth}
            accountLabel={
              cloudUser
                ? `${cloudUser.displayName?.split(' ')[0] || cloudUser.email?.split('@')[0] || 'Account'}${proStatus.isPro ? ' · Pro' : ''}`
                : proStatus.isPro
                  ? 'Pro'
                  : null
            }
          />

          <ScrollRevealManifesto />

          <BentoSkillsGrid
            onSelectCard={(target) => {
              if (target === 'checker') {
                setWorkbenchTab('checker');
                scrollToSection('tutor');
              } else {
                scrollToSection(target);
              }
            }}
          />

          <AiHomeworkWorkspace
            gradeBand={gradeBand}
            activeTab={workbenchTab}
            onChangeTab={setWorkbenchTab}
            queuedPrompt={queuedPrompt}
            onEarnXp={handleEarnXp}
          />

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

          <InteractiveExplorers onEarnXp={handleEarnXp} />

          <GradeMockStudio
            gradeBand={gradeBand}
            onEarnXp={handleEarnXp}
            onQuizComplete={handleQuizComplete}
            onMistakeCapture={handleAddMistake}
          />

          <SureShotVault
            gradeBand={gradeBand}
            practicedIds={practicedSureShotIds}
            onTogglePracticed={handleToggleSureShot}
            onAskWithHints={(question) => handlePromptSubmit(question, 'both')}
          />

          <EcosystemHub
            gradeBand={gradeBand}
            leagueRegistered={progress.leagueRegistered}
            onToggleLeagueRegister={() =>
              setProgress((prev) => ({ ...prev, leagueRegistered: !prev.leagueRegistered }))
            }
            onEarnXp={handleEarnXp}
            onOpenTeacherPortal={() => setTeacherPortalOpen(true)}
          />

          <ParentDashboard
            focusLock={progress.focusLock}
            onUpdateFocusLock={(next) =>
              setProgress((prev) => ({ ...prev, focusLock: next }))
            }
            rewardGoal={progress.rewardGoal}
            onUpdateRewardGoal={(next) =>
              setProgress((prev) => ({ ...prev, rewardGoal: next }))
            }
            streakDays={progress.streakDays}
            currentXp={progress.xp}
            sessionXpBonus={sessionXpBonus}
            doubtsSolvedBonus={progress.doubtsSolved}
            lastQuizNote={lastQuizNote}
            onOpenReportModal={(child) => handleOpenReportModal(child)}
            onOpenTrial={(planId, sibling) =>
              setTrialModalState({ open: true, planId, sibling })
            }
            livePulse={livePulse}
          />

          <LaunchDashboard
            xp={progress.xp}
            mistakeCount={progress.mistakeVault.filter((m) => !m.mastered).length}
            masteredCardsCount={progress.masteredFlashcards.length}
            practicedSureShotCount={practicedSureShotIds.length}
            offlineEnabled={progress.offlineEnabled}
            onJumpSection={(id) => scrollToSection(id)}
            cloudUser={
              cloudUser
                ? { displayName: cloudUser.displayName, email: cloudUser.email }
                : null
            }
            cloudStatus={cloudStatus}
            cloudMessage={cloudMessage}
            lastSyncedLabel={lastSyncedLabel}
            onSignIn={handleOpenAuth}
            onSignOut={() => void handleCloudSignOut()}
            onManualSync={() => {
              if (cloudUser) void syncNowToCloud(cloudUser, gradeBand, progress);
            }}
            onOpenAdmin={() => setAdminPanelOpen(true)}
          />
        </main>

        <footer className="border-t border-slate-200 dark:border-white/10 py-10 px-4 sm:px-6 mt-8">
          <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6B7280] dark:text-slate-400">
            <div className="flex items-center gap-3">
              <span className="font-display font-bold text-sm text-[#111827] dark:text-white">
                Study Sathi
              </span>
              <span aria-hidden="true">·</span>
              <span>CDC, BLE, SEE &amp; NEB study studio for Nepali families (Classes 1–12)</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-5">
              <button
                type="button"
                onClick={() => handleNavigate('packs', 'student')}
                className="hover:text-[#111827] dark:hover:text-white cursor-pointer"
              >
                Study Packs
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('explorers', 'student')}
                className="hover:text-[#111827] dark:hover:text-white cursor-pointer"
              >
                3D Labs
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('league', 'student')}
                className="hover:text-[#111827] dark:hover:text-white cursor-pointer"
              >
                Mock League
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('parent', 'parent')}
                className="hover:text-[#111827] dark:hover:text-white cursor-pointer"
              >
                Parent Center
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('roadmap')}
                className="hover:text-[#111827] dark:hover:text-white cursor-pointer"
              >
                Launch Phases
              </button>
              <button
                type="button"
                onClick={() => setAdminPanelOpen(true)}
                className="hover:text-[#111827] dark:hover:text-white cursor-pointer"
              >
                Admin Panel
              </button>
            </div>
          </div>
        </footer>

        <ParentReportModal
          open={reportModalOpen}
          child={reportChild}
          onClose={() => setReportModalOpen(false)}
          onOpenTrial={() => setTrialModalState({ open: true, planId: 'free', sibling: false })}
        />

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
              localStorage.setItem('study-sathi-last-email', submittedEmail);
            } catch {
              // Ignore storage error
            }
            void refreshProStatus(submittedEmail);
          }}
        />

        <AdminPanelModal
          open={adminPanelOpen}
          onClose={() => setAdminPanelOpen(false)}
          onPaymentsChanged={() => void refreshProStatus()}
        />

        <FocusSessionModal
          open={focusTimerOpen}
          onClose={() => setFocusTimerOpen(false)}
          onPulseUpdate={(subject, minsElapsed, active) =>
            setLivePulse({ subject, minsElapsed, active })
          }
          onCompleteSprint={(subject) => handleEarnXp(50, `Focus Sprint: ${subject}`)}
        />

        <TeacherPortalModal
          open={teacherPortalOpen}
          onClose={() => setTeacherPortalOpen(false)}
        />

        <AuthModal
          open={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
        />

        <OfflineIndicator />
      </div>
    </MotionConfig>
  );
}
