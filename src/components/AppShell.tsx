import { ReactNode, useEffect, useState } from 'react';
import {
  Atom,
  BookOpen,
  ClipboardCheck,
  Clock,
  FileCheck2,
  Film,
  Home,
  LayoutDashboard,
  Lightbulb,
  LogIn,
  Menu,
  Moon,
  Rocket,
  Settings,
  ShieldCheck,
  Sun,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import { GradeBand, ThemeMode } from '../types/study';

export type WorkspacePath =
  | '/dashboard'
  | '/tutor'
  | '/checker'
  | '/packs'
  | '/labs'
  | '/mocks'
  | '/vault'
  | '/league'
  | '/parents'
  | '/reels'
  | '/launch'
  | '/settings';

interface NavItem {
  path: WorkspacePath;
  label: string;
  icon: typeof LayoutDashboard;
}

const NAV_GROUPS: { heading: string; items: NavItem[] }[] = [
  {
    heading: 'Learn',
    items: [
      { path: '/dashboard', label: 'Overview', icon: LayoutDashboard },
      { path: '/tutor', label: 'AI Tutor', icon: Lightbulb },
      { path: '/checker', label: 'Answer Checker', icon: FileCheck2 },
      { path: '/packs', label: 'Study Packs', icon: BookOpen },
      { path: '/labs', label: '3D Labs', icon: Atom },
    ],
  },
  {
    heading: 'Exams & Family',
    items: [
      { path: '/mocks', label: 'Mock Quizzes', icon: ClipboardCheck },
      { path: '/vault', label: 'Sure-Shot Vault', icon: Target },
      { path: '/league', label: 'Mock League', icon: Trophy },
      { path: '/parents', label: 'Parent Center', icon: ShieldCheck },
    ],
  },
  {
    heading: 'Workspace',
    items: [
      { path: '/reels', label: 'Launch Reels', icon: Film },
      { path: '/launch', label: 'Launch Status', icon: Rocket },
      { path: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export const PAGE_TITLES: Record<WorkspacePath, string> = {
  '/dashboard': 'Overview',
  '/tutor': 'AI Homework Tutor',
  '/checker': 'Answer Sheet Checker',
  '/packs': 'Study Packs & Mistake Vault',
  '/labs': 'Interactive 3D Labs',
  '/mocks': 'Mock Quiz Studio',
  '/vault': 'Sure-Shot Question Vault',
  '/league': 'Sunday Mock League',
  '/parents': 'Parent Center',
  '/reels': 'Launch Reels',
  '/launch': 'Launch Status',
  '/settings': 'Settings',
};

const GRADE_BANDS: GradeBand[] = ['1-5', '6-8', '9-10', '11-12'];

interface AppShellProps {
  currentPath: WorkspacePath;
  onNavigate: (path: string) => void;
  gradeBand: GradeBand;
  onChangeGrade: (band: GradeBand) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  accountName: string | null;
  isPro: boolean;
  onOpenAuth: () => void;
  onOpenPlans: () => void;
  onOpenFocusTimer: () => void;
  children: ReactNode;
}

export function AppShell({
  currentPath,
  onNavigate,
  gradeBand,
  onChangeGrade,
  theme,
  onToggleTheme,
  accountName,
  isPro,
  onOpenAuth,
  onOpenPlans,
  onOpenFocusTimer,
  children,
}: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [currentPath]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const initials = accountName
    ? accountName
        .split(/\s+/)
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : '';

  const renderSidebarBody = () => (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-white/10 shrink-0">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="inline-flex items-center gap-2.5 font-display text-base font-extrabold tracking-tight text-[#111827] dark:text-white whitespace-nowrap shrink-0"
        >
          <span className="w-8 h-8 rounded-lg bg-white ring-1 ring-black/10 dark:ring-white/20 inline-flex items-center justify-center overflow-hidden shrink-0">
            <img
              src="/assets/aistudio/image_5b3e3bce_9112a767.jpg"
              alt="Study Sathi logo"
              className="w-full h-full object-contain scale-110"
            />
          </span>
          <span>Study Sathi</span>
        </a>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close navigation"
          className="md:hidden p-2 rounded-lg text-[#6B7280] hover:text-[#111827] dark:hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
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
                  className={`flex items-center gap-2.5 px-3 py-2.5 md:py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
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

      <div className="p-3 border-t border-slate-200 dark:border-white/10 space-y-2 shrink-0">
        <button
          type="button"
          onClick={onOpenPlans}
          className="w-full py-2.5 px-3 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          {isPro ? 'Manage Pro Plan' : 'Upgrade with eSewa'}
        </button>

        <div className="flex items-center justify-between px-2 pt-1 text-xs text-[#6B7280] dark:text-slate-400">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="inline-flex items-center gap-1.5 hover:text-[#111827] dark:hover:text-white"
          >
            <Home className="w-3.5 h-3.5" />
            Home
          </a>
          <a
            href="https://wa.me/9779803800080?text=Namaste%20Study%20Sathi%2C%20I%20need%20help."
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[#059669] dark:text-[#10B981] hover:underline whitespace-nowrap"
          >
            Help: 9803800080
          </a>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-[#F8FAFC] transition-colors duration-200">
      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-60 shrink-0 bg-white dark:bg-[#0F162C] border-r border-slate-200 dark:border-white/10 sticky top-0 h-screen">
        {renderSidebarBody()}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full bg-white dark:bg-[#0F162C] border-r border-slate-200 dark:border-white/10 shadow-2xl">
            {renderSidebarBody()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on left, compact controls on right */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#0F162C]/95 backdrop-blur border-b border-slate-200 dark:border-white/10 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open workspace menu"
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-[#111827] dark:text-white shrink-0 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/');
                }}
                className="hidden sm:inline text-[#6B7280] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white whitespace-nowrap shrink-0"
              >
                Study Sathi
              </a>
              <span aria-hidden="true" className="hidden sm:inline text-slate-300 dark:text-slate-600">
                /
              </span>
              <span className="font-display font-bold text-[#111827] dark:text-white truncate">
                {PAGE_TITLES[currentPath]}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Grade Band Switcher */}
            <div className="hidden lg:flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#131A33] border border-slate-200/80 dark:border-white/10">
              {GRADE_BANDS.map((band) => (
                <button
                  key={band}
                  type="button"
                  onClick={() => onChangeGrade(band)}
                  className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    gradeBand === band
                      ? 'bg-white dark:bg-[#2563EB] text-[#111827] dark:text-white shadow-xs'
                      : 'text-[#6B7280] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white'
                  }`}
                >
                  {band}
                </button>
              ))}
            </div>

            <select
              aria-label="Select grade band"
              value={gradeBand}
              onChange={(e) => onChangeGrade(e.target.value as GradeBand)}
              className="lg:hidden h-9 px-2 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-xs font-mono font-semibold text-[#111827] dark:text-white"
            >
              {GRADE_BANDS.map((band) => (
                <option key={band} value={band}>
                  Class {band}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onOpenFocusTimer}
              title="Open Focus Timer"
              aria-label="Open Focus Timer"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-[#374151] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer shrink-0"
            >
              <Clock className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              title={theme === 'night' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle color theme"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-[#374151] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer shrink-0"
            >
              {theme === 'night' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-xs font-semibold text-[#111827] dark:text-white hover:border-[#2563EB] dark:hover:border-[#FBBF24] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {accountName ? (
                <>
                  <span className="w-5 h-5 rounded-full bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-[10px] font-bold inline-flex items-center justify-center shrink-0">
                    {initials || 'S'}
                  </span>
                  <span className="hidden sm:inline max-w-[96px] truncate">
                    {accountName.split(' ')[0]}
                  </span>
                  {isPro && (
                    <span className="hidden sm:inline font-mono text-[10px] text-[#059669] dark:text-[#10B981]">
                      Pro
                    </span>
                  )}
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

        {/* Active Page Viewport */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>

        {/* Quiet Workspace Footer */}
        <footer className="border-t border-slate-200 dark:border-white/10 py-5 px-4 sm:px-6 lg:px-8 text-xs text-[#6B7280] dark:text-slate-400">
          <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
            <span>Study Sathi · Classes 1–12 (CDC, BLE, SEE &amp; NEB)</span>
            <div className="flex flex-wrap items-center gap-4">
              <a
                href="/about"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/about');
                }}
                className="hover:text-[#111827] dark:hover:text-white"
              >
                About
              </a>
              <a
                href="/faq"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/faq');
                }}
                className="hover:text-[#111827] dark:hover:text-white"
              >
                FAQ
              </a>
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/contact');
                }}
                className="hover:text-[#111827] dark:hover:text-white"
              >
                Contact
              </a>
              <a
                href="/privacy"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/privacy');
                }}
                className="hover:text-[#111827] dark:hover:text-white"
              >
                Privacy
              </a>
              <a
                href="/terms"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/terms');
                }}
                className="hover:text-[#111827] dark:hover:text-white"
              >
                Terms
              </a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
