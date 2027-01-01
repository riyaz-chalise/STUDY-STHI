import { ReactNode, useEffect, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  ClipboardCheck,
  Home,
  LayoutDashboard,
  LogIn,
  Menu,
  MessageSquare,
  Moon,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { GradeBand, ThemeMode } from '../types/study';

export type StudentAppPath =
  | '/app/dashboard'
  | '/app/studio'
  | '/app/tutor'
  | '/app/mock-tests'
  | '/app/saved'
  | '/app/settings';

export const STUDENT_APP_PATHS: StudentAppPath[] = [
  '/app/dashboard',
  '/app/studio',
  '/app/tutor',
  '/app/mock-tests',
  '/app/saved',
  '/app/settings',
];

export const STUDENT_PAGE_TITLES: Record<StudentAppPath, string> = {
  '/app/dashboard': 'Home',
  '/app/studio': 'Learning Studio',
  '/app/tutor': 'AI Tutor',
  '/app/mock-tests': 'Mock Tests',
  '/app/saved': 'Saved Learning',
  '/app/settings': 'Profile & Settings',
};

const PRIMARY_NAV: {
  path: StudentAppPath;
  label: string;
  icon: typeof LayoutDashboard;
  iconBg: string;
  activeClass: string;
}[] = [
  {
    path: '/app/dashboard',
    label: 'Home',
    icon: LayoutDashboard,
    iconBg: 'text-[#2563EB] dark:text-[#60A5FA]',
    activeClass:
      'bg-[#EFF6FF] dark:bg-[#1E294D] text-[#1D4ED8] dark:text-[#FBBF24] border-[#93C5FD] dark:border-[#3B82F6]/40 border-b-[#2563EB] dark:border-b-[#FBBF24]',
  },
  {
    path: '/app/studio',
    label: 'Learning Studio',
    icon: BookOpen,
    iconBg: 'text-[#0284C7] dark:text-[#38BDF8]',
    activeClass:
      'bg-[#F0F9FF] dark:bg-[#112A46] text-[#0369A1] dark:text-[#7DD3FC] border-[#7DD3FC] dark:border-[#0284C7]/50 border-b-[#0284C7] dark:border-b-[#38BDF8]',
  },
  {
    path: '/app/tutor',
    label: 'AI Tutor',
    icon: MessageSquare,
    iconBg: 'text-[#059669] dark:text-[#34D399]',
    activeClass:
      'bg-[#ECFDF5] dark:bg-[#0D2E24] text-[#047857] dark:text-[#6EE7B7] border-[#6EE7B7] dark:border-[#059669]/50 border-b-[#059669] dark:border-b-[#10B981]',
  },
  {
    path: '/app/mock-tests',
    label: 'Mock Tests',
    icon: ClipboardCheck,
    iconBg: 'text-[#7C3AED] dark:text-[#A78BFA]',
    activeClass:
      'bg-[#F5F3FF] dark:bg-[#221740] text-[#6D28D9] dark:text-[#C4B5FD] border-[#C4B5FD] dark:border-[#7C3AED]/50 border-b-[#7C3AED] dark:border-b-[#8B5CF6]',
  },
  {
    path: '/app/saved',
    label: 'Saved Learning',
    icon: Bookmark,
    iconBg: 'text-[#D97706] dark:text-[#FBBF24]',
    activeClass:
      'bg-[#FFFBEB] dark:bg-[#2F2410] text-[#B45309] dark:text-[#FCD34D] border-[#FCD34D] dark:border-[#D97706]/50 border-b-[#D97706] dark:border-b-[#FBBF24]',
  },
  {
    path: '/app/settings',
    label: 'Profile / Settings',
    icon: Settings,
    iconBg: 'text-[#475569] dark:text-slate-300',
    activeClass:
      'bg-slate-100 dark:bg-[#1E293B] text-[#0F172A] dark:text-white border-slate-300 dark:border-white/25 border-b-slate-500 dark:border-b-slate-400',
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
  children,
}: StudentAppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [currentPath]);

  const initials = accountName
    ? accountName.split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase()
    : '';

  const renderSidebar = () => (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 flex items-center justify-between border-b-2 border-slate-100 dark:border-white/10 shrink-0">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="inline-flex items-center gap-2.5 font-display text-lg font-extrabold tracking-tight whitespace-nowrap shrink-0 text-[#111827] dark:text-white"
        >
          <img
            src="/assets/aistudio/image_5b3e3bce_9112a767.jpg"
            alt="Gyanzy"
            className="w-8 h-8 rounded-xl bg-white object-contain ring-2 ring-[#2563EB]/20 dark:ring-[#FBBF24]/30 shrink-0"
          />
          <span>Gyanzy</span>
        </a>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close menu"
          className="md:hidden p-2 rounded-xl border-2 border-slate-200 dark:border-white/15 text-slate-500 dark:text-slate-300 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="Primary workspace navigation" className="flex-1 overflow-y-auto px-3 py-5 space-y-2">
        {PRIMARY_NAV.map((item) => {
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
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm whitespace-nowrap transition-all border-2 ${
                active
                  ? `${item.activeClass} border-b-[4px] font-display font-extrabold`
                  : 'border-transparent text-[#4B5563] dark:text-slate-300 font-semibold hover:bg-slate-100 dark:hover:bg-white/5 hover:text-[#111827] dark:hover:text-white'
              }`}
            >
              <Icon className={`w-5 h-5 shrink-0 ${active ? '' : item.iconBg}`} />
              <span className="truncate">{item.label}</span>
            </a>
          );
        })}
      </nav>

      <div className="p-3.5 border-t-2 border-slate-100 dark:border-white/10 text-xs font-bold text-[#6B7280] dark:text-slate-400 flex items-center justify-between px-4">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="inline-flex items-center gap-1.5 hover:text-[#1D4ED8] dark:hover:text-[#FBBF24] transition-colors"
        >
          <Home className="w-4 h-4" /> Public Site
        </a>
        <a
          href="/contact"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/contact');
          }}
          className="hover:text-[#1D4ED8] dark:hover:text-[#FBBF24] transition-colors"
        >
          Support
        </a>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F3F6FB] dark:bg-[#0B1021] text-[#111827] dark:text-[#F8FAFC]">
      <aside className="hidden md:block w-64 shrink-0 bg-white dark:bg-[#0F162C] border-r-2 border-slate-200/80 dark:border-white/10 sticky top-0 h-screen">
        {renderSidebar()}
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full bg-white dark:bg-[#0F162C] border-r-2 border-slate-200 dark:border-white/10 shadow-2xl">
            {renderSidebar()}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#0F162C]/95 backdrop-blur border-b-2 border-slate-200/80 dark:border-white/10 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border-2 border-slate-200 dark:border-white/15 border-b-[3px] border-b-slate-300 dark:border-b-white/10 cursor-pointer shrink-0 active:border-b-2 active:translate-y-[1px]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-display font-extrabold text-base sm:text-lg tracking-tight truncate">
              {STUDENT_PAGE_TITLES[currentPath]}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              aria-label="Class band"
              value={gradeBand}
              onChange={(e) => onChangeGrade(e.target.value as GradeBand)}
              className="h-10 px-3 rounded-xl border-2 border-slate-200 dark:border-white/15 border-b-[3px] border-b-slate-300 dark:border-b-white/10 bg-white dark:bg-[#131A33] text-xs font-mono font-bold cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#FBBF24]"
            >
              {GRADE_BANDS.map((band) => (
                <option key={band} value={band}>Class {band}</option>
              ))}
            </select>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle color theme"
              className="inline-flex items-center justify-center w-10 h-10 rounded-xl border-2 border-slate-200 dark:border-white/15 border-b-[3px] border-b-slate-300 dark:border-b-white/10 bg-white dark:bg-[#131A33] hover:bg-slate-50 dark:hover:bg-white/5 active:border-b-2 active:translate-y-[1px] transition-all cursor-pointer"
            >
              {theme === 'night' ? (
                <Sun className="w-4 h-4 text-[#FBBF24]" />
              ) : (
                <Moon className="w-4 h-4 text-[#1E3A8A]" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-2 h-10 px-3.5 rounded-xl border-2 border-slate-200 dark:border-white/15 border-b-[3px] border-b-slate-300 dark:border-b-white/10 bg-white dark:bg-[#131A33] hover:bg-slate-50 dark:hover:bg-white/5 active:border-b-2 active:translate-y-[1px] text-xs font-display font-bold cursor-pointer whitespace-nowrap transition-all"
            >
              {accountName ? (
                <>
                  <span className="w-6 h-6 rounded-full bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-[10px] font-extrabold inline-flex items-center justify-center">
                    {initials || 'S'}
                  </span>
                  <span className="hidden sm:inline max-w-[96px] truncate">{accountName.split(' ')[0]}</span>
                  {isPro && <span className="hidden sm:inline font-mono text-[10px] font-bold text-[#059669] dark:text-[#34D399]">Pro</span>}
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4 text-[#2563EB] dark:text-[#FBBF24]" />
                  <span className="hidden sm:inline">Sign In</span>
                </>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
