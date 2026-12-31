import { ReactNode, useEffect, useState } from 'react';
import {
  Atom,
  BarChart3,
  Bell,
  BookMarked,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  Clock,
  Compass,
  FileText,
  Gift,
  Home,
  Layers,
  LayoutDashboard,
  Lightbulb,
  LogIn,
  Menu,
  Mic,
  Moon,
  Search,
  Settings,
  Sun,
  Target,
  Users,
  X,
} from 'lucide-react';
import { GradeBand, ThemeMode } from '../types/study';
import { BrandMark } from './ui/DesignSystem';

export type StudentAppPath =
  | '/app/dashboard'
  | '/app/ai-tutor'
  | '/app/voice-tutor'
  | '/app/notes'
  | '/app/curriculum'
  | '/app/study-packs'
  | '/app/flashcards'
  | '/app/mistake-vault'
  | '/app/exams'
  | '/app/question-bank'
  | '/app/labs'
  | '/app/focus'
  | '/app/community'
  | '/app/referrals'
  | '/app/progress'
  | '/app/calendar'
  | '/app/settings';

export const STUDENT_APP_PATHS: StudentAppPath[] = [
  '/app/dashboard',
  '/app/ai-tutor',
  '/app/voice-tutor',
  '/app/notes',
  '/app/curriculum',
  '/app/study-packs',
  '/app/flashcards',
  '/app/mistake-vault',
  '/app/exams',
  '/app/question-bank',
  '/app/labs',
  '/app/focus',
  '/app/community',
  '/app/referrals',
  '/app/progress',
  '/app/calendar',
  '/app/settings',
];

export const STUDENT_PAGE_TITLES: Record<StudentAppPath, string> = {
  '/app/dashboard': 'Dashboard',
  '/app/ai-tutor': 'AI Tutor',
  '/app/voice-tutor': 'Voice & Chat Tutor',
  '/app/notes': 'Notes & Writing',
  '/app/curriculum': 'Subjects & Chapters',
  '/app/study-packs': 'Study Packs',
  '/app/flashcards': 'Flashcards',
  '/app/mistake-vault': 'Mistake Vault',
  '/app/exams': 'Mock Exams',
  '/app/question-bank': 'Question Bank',
  '/app/labs': 'Interactive Labs',
  '/app/focus': 'Focus Timer',
  '/app/community': 'Study Groups',
  '/app/referrals': 'Referrals',
  '/app/progress': 'Progress',
  '/app/calendar': 'Study Calendar',
  '/app/settings': 'Settings',
};

const NAV_GROUPS: { heading: string; items: { path: StudentAppPath; label: string; icon: typeof LayoutDashboard }[] }[] = [
  {
    heading: 'Learn',
    items: [
      { path: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { path: '/app/ai-tutor', label: 'AI Tutor', icon: Lightbulb },
      { path: '/app/voice-tutor', label: 'Voice & Chat', icon: Mic },
      { path: '/app/notes', label: 'Notes & Writing', icon: FileText },
      { path: '/app/curriculum', label: 'Curriculum', icon: Compass },
      { path: '/app/study-packs', label: 'Study Packs', icon: BookOpen },
    ],
  },
  {
    heading: 'Practice',
    items: [
      { path: '/app/flashcards', label: 'Flashcards', icon: Layers },
      { path: '/app/mistake-vault', label: 'Mistake Vault', icon: BookMarked },
      { path: '/app/exams', label: 'Mock Exams', icon: ClipboardCheck },
      { path: '/app/question-bank', label: 'Question Bank', icon: Target },
      { path: '/app/labs', label: 'Interactive Labs', icon: Atom },
      { path: '/app/focus', label: 'Focus Timer', icon: Clock },
    ],
  },
  {
    heading: 'Collaborate & Grow',
    items: [
      { path: '/app/community', label: 'Study Groups', icon: Users },
      { path: '/app/referrals', label: 'Referrals', icon: Gift },
    ],
  },
  {
    heading: 'Plan & Account',
    items: [
      { path: '/app/progress', label: 'Progress', icon: BarChart3 },
      { path: '/app/calendar', label: 'Calendar', icon: CalendarDays },
      { path: '/app/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const GRADE_BANDS: GradeBand[] = ['1-5', '6-8', '9-10', '11-12'];

interface StudentAlert {
  id: string;
  label: string;
  detail: string;
  targetPath: string;
}

interface StudentAppShellProps {
  currentPath: StudentAppPath;
  onNavigate: (path: string) => void;
  gradeBand: GradeBand;
  onChangeGrade: (band: GradeBand) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  accountName: string | null;
  isPro: boolean;
  onOpenAuth: () => void;
  alerts?: StudentAlert[];
  children: ReactNode;
}

export function StudentAppShell({
  currentPath,
  onNavigate,
  gradeBand,
  onChangeGrade,
  theme,
  onToggleTheme,
  accountName,
  isPro,
  onOpenAuth,
  alerts = [],
  children,
}: StudentAppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
    setAlertsOpen(false);
    setSearchQuery('');
    setSearchFocused(false);
  }, [currentPath]);

  const allNavItems = NAV_GROUPS.flatMap((g) => g.items.map((item) => ({ ...item, group: g.heading })));
  const searchMatches = searchQuery.trim()
    ? allNavItems.filter(
        (item) =>
          item.label.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
          item.group.toLowerCase().includes(searchQuery.trim().toLowerCase()),
      )
    : allNavItems.slice(0, 6);

  const initials = accountName
    ? accountName.split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase()
    : '';

  const renderSidebar = () => (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-white/10 shrink-0">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="shrink-0"
        >
          <BrandMark size="sm" />
        </a>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close menu"
          className="md:hidden p-1.5 rounded-lg text-slate-400 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="Student application navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.heading} className="space-y-1">
            <div className="px-3 pb-1 text-[11px] font-semibold text-[#6B7280] dark:text-slate-400">
              {group.heading}
            </div>
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = currentPath === item.path;
              return (
                <a
                  key={item.path}
                  href={item.path}
                  aria-current={active ? 'page' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(item.path);
                  }}
                  className={`flex items-center gap-2.5 px-3 py-2.5 md:py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#EFF6FF] dark:bg-[#1E294D] text-[#1D4ED8] dark:text-[#FBBF24] font-semibold'
                      : 'text-[#4B5563] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-[#111827] dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </a>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-white/10 space-y-2 text-xs text-[#6B7280] dark:text-slate-400">
        <div className="flex items-center justify-between px-2">
          <a href="/" onClick={(e) => { e.preventDefault(); onNavigate('/'); }} className="inline-flex items-center gap-1 hover:text-[#111827] dark:hover:text-white">
            <Home className="w-3.5 h-3.5" /> Home
          </a>
          <a href="/parent/dashboard" onClick={(e) => { e.preventDefault(); onNavigate('/parent/dashboard'); }} className="hover:text-[#111827] dark:hover:text-white">
            Parent Portal
          </a>
        </div>
        <div className="flex items-center justify-between px-2">
          <a href="/teacher/dashboard" onClick={(e) => { e.preventDefault(); onNavigate('/teacher/dashboard'); }} className="hover:text-[#111827] dark:hover:text-white">
            Teacher Portal
          </a>
          <a href="https://wa.me/9779803800080" target="_blank" rel="noopener noreferrer" className="text-[#059669] dark:text-[#10B981] font-medium hover:underline">
            Help
          </a>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-[#F8FAFC]">
      <aside className="hidden md:block w-60 shrink-0 bg-white dark:bg-[#0F162C] border-r border-slate-200 dark:border-white/10 sticky top-0 h-screen">
        {renderSidebar()}
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full bg-white dark:bg-[#0F162C] border-r border-slate-200 dark:border-white/10 shadow-2xl">
            {renderSidebar()}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#0F162C]/95 backdrop-blur border-b border-slate-200 dark:border-white/10 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 dark:border-white/15 cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[#6B7280] dark:text-slate-400 whitespace-nowrap">Student App</span>
              <span aria-hidden="true" className="hidden sm:inline text-slate-300 dark:text-slate-600">/</span>
              <span className="font-display font-bold truncate">{STUDENT_PAGE_TITLES[currentPath]}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Real quick page search */}
            <div className="relative hidden xl:block w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                aria-label="Jump to student page"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => window.setTimeout(() => setSearchFocused(false), 140)}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchMatches[0]) {
                    onNavigate(searchMatches[0].path);
                  }
                }}
                placeholder="Jump to page…"
                className="w-full h-9 text-xs rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#131A33] pl-8 pr-3 focus:outline-none focus:ring-2 focus:ring-[#2563EB] dark:focus:ring-[#FBBF24]"
              />
              {searchFocused && (
                <div className="absolute left-0 right-0 mt-1.5 rounded-xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 shadow-lg py-1.5 z-40">
                  {searchMatches.length === 0 ? (
                    <div className="px-3 py-2 text-xs text-[#6B7280] dark:text-slate-400">
                      No matching pages
                    </div>
                  ) : (
                    searchMatches.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.path}
                          type="button"
                          onMouseDown={() => onNavigate(item.path)}
                          className="w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-2 font-medium">
                            <Icon className="w-3.5 h-3.5 text-[#6B7280]" />
                            {item.label}
                          </span>
                          <span className="text-[10px] text-[#9CA3AF]">{item.group}</span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            <div className="hidden lg:flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#131A33] border border-slate-200/80 dark:border-white/10">
              {GRADE_BANDS.map((band) => (
                <button
                  key={band}
                  type="button"
                  onClick={() => onChangeGrade(band)}
                  className={`px-2 py-1 rounded-md text-xs font-mono font-semibold cursor-pointer whitespace-nowrap ${
                    gradeBand === band
                      ? 'bg-white dark:bg-[#2563EB] text-[#111827] dark:text-white shadow-xs'
                      : 'text-[#6B7280] dark:text-slate-400'
                  }`}
                >
                  {band}
                </button>
              ))}
            </div>

            <select
              aria-label="Class band"
              value={gradeBand}
              onChange={(e) => onChangeGrade(e.target.value as GradeBand)}
              className="lg:hidden h-9 px-2 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-xs font-mono font-semibold"
            >
              {GRADE_BANDS.map((band) => (
                <option key={band} value={band}>Class {band}</option>
              ))}
            </select>

            {/* Real actionable alerts menu (zero fake notifications) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setAlertsOpen((prev) => !prev)}
                aria-label={`Notifications (${alerts.length})`}
                aria-expanded={alertsOpen}
                className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {alerts.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-mono font-bold inline-flex items-center justify-center">
                    {alerts.length}
                  </span>
                )}
              </button>
              {alertsOpen && (
                <div className="absolute right-0 mt-1.5 w-72 rounded-xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 shadow-xl p-3 z-40 space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-bold">Notifications</span>
                    <button
                      type="button"
                      onClick={() => setAlertsOpen(false)}
                      aria-label="Close notifications"
                      className="text-slate-400 hover:text-[#111827] dark:hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {alerts.length === 0 ? (
                    <div className="py-5 px-2 text-center text-xs text-[#6B7280] dark:text-slate-400">
                      You are all caught up. No pending alerts.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-white/5">
                      {alerts.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => {
                            setAlertsOpen(false);
                            onNavigate(a.targetPath);
                          }}
                          className="w-full py-2.5 px-1.5 text-left hover:bg-slate-50 dark:hover:bg-white/5 rounded-lg cursor-pointer"
                        >
                          <div className="text-xs font-semibold text-[#111827] dark:text-white">{a.label}</div>
                          <div className="text-[11px] text-[#6B7280] dark:text-slate-400 mt-0.5">{a.detail}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('/app/settings')}
              aria-label="Account settings"
              className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle color theme"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] cursor-pointer"
            >
              {theme === 'night' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              {accountName ? (
                <>
                  <span className="w-5 h-5 rounded-full bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-[10px] font-bold inline-flex items-center justify-center">
                    {initials || 'S'}
                  </span>
                  <span className="hidden sm:inline max-w-[96px] truncate">{accountName.split(' ')[0]}</span>
                  {isPro && <span className="hidden sm:inline font-mono text-[10px] text-[#059669] dark:text-[#10B981]">Pro</span>}
                </>
              ) : (
                <>
                  <LogIn className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign In</span>
                </>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
