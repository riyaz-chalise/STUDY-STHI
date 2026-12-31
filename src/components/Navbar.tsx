import { useState } from 'react';
import { LayoutDashboard, LogIn, Menu, X } from 'lucide-react';
import { VibeMode } from '../types/study';

interface NavbarProps {
  onOpenTrial: () => void;
  onNavigate: (sectionId: string, mode?: VibeMode) => void;
  accountName?: string | null;
  isPro?: boolean;
  onOpenAuth?: (mode: 'signin' | 'signup') => void;
  onOpenDashboard?: () => void;
}

const NAV_LINKS: { label: string; section: string; path: string; mode?: VibeMode }[] = [
  { label: 'Workspace', section: 'dashboard', path: '/dashboard', mode: 'student' },
  { label: 'Packs', section: 'packs', path: '/packs', mode: 'student' },
  { label: 'Labs', section: 'labs', path: '/labs', mode: 'student' },
  { label: 'Mocks', section: 'mocks', path: '/mocks', mode: 'student' },
  { label: 'Reels', section: 'reels', path: '/reels', mode: 'student' },
  { label: 'Parents', section: 'parents', path: '/parents', mode: 'parent' },
];

export function Navbar({
  onOpenTrial,
  onNavigate,
  accountName,
  isPro,
  onOpenAuth,
  onOpenDashboard,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLink = (section: string, mode?: VibeMode) => {
    setMobileOpen(false);
    onNavigate(section, mode);
  };

  const initials = accountName
    ? accountName
        .split(/\s+/)
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : '';

  return (
    <header className="sticky top-0 z-40 w-full px-4 sm:px-6 pt-3 pb-2 pointer-events-none">
      <div className="max-w-[1200px] mx-auto flex items-center justify-between gap-3 sm:gap-6">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleLink('home', 'student');
          }}
          className="pointer-events-auto inline-flex items-center gap-2 font-display text-lg font-extrabold tracking-tight text-[#111827] dark:text-[#F8FAFC] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-lg px-1"
        >
          <span className="w-8 h-8 rounded-xl bg-white ring-1 ring-black/10 dark:ring-white/20 inline-flex items-center justify-center overflow-hidden shadow-xs shrink-0">
            <img
              src="/assets/aistudio/image_5b3e3bce_9112a767.jpg"
              alt="Study Sathi logo"
              className="w-full h-full object-contain scale-110"
            />
          </span>
          <span>Study Sathi</span>
        </a>

        <nav
          aria-label="Primary navigation"
          className="pointer-events-auto hidden md:flex items-center gap-6 px-6 py-2.5 rounded-full bg-[#111111] dark:bg-[#171E36] text-white shadow-[0_10px_28px_rgba(17,17,17,0.16)] border border-white/10"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.label}
              href={item.path}
              onClick={(e) => {
                e.preventDefault();
                handleLink(item.section, item.mode);
              }}
              className="text-sm font-medium text-white/80 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:underline underline-offset-4"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          {accountName ? (
            <button
              type="button"
              onClick={onOpenDashboard}
              className="hidden sm:inline-flex items-center gap-2 pl-1.5 pr-3.5 py-1.5 text-sm font-semibold rounded-full bg-white dark:bg-[#171E36] text-[#111827] dark:text-white border border-slate-200/90 dark:border-white/15 hover:border-[#2563EB] dark:hover:border-[#FBBF24] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <span className="w-6 h-6 rounded-full bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-[11px] font-bold inline-flex items-center justify-center">
                {initials || 'S'}
              </span>
              <span className="max-w-[96px] truncate">{accountName.split(' ')[0]}</span>
              {isPro && (
                <span className="text-[10px] font-mono font-bold text-[#059669] dark:text-[#10B981]">
                  PRO
                </span>
              )}
              <LayoutDashboard className="w-3.5 h-3.5 text-slate-400" />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onOpenAuth?.('signin')}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold rounded-full bg-white/95 dark:bg-[#171E36] text-[#111827] dark:text-white border border-slate-200/90 dark:border-white/15 hover:border-[#2563EB] dark:hover:border-[#FBBF24] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In
              </button>
              <button
                type="button"
                onClick={() => (onOpenAuth ? onOpenAuth('signup') : onOpenTrial())}
                className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] dark:text-[#0B1021] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
              >
                Sign Up Free
              </button>
            </>
          )}

          {accountName && (
            <button
              type="button"
              onClick={onOpenTrial}
              className="hidden lg:inline-flex items-center justify-center px-3.5 py-2 text-xs font-semibold rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] dark:text-[#0B1021] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              Plans
            </button>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#111111] dark:bg-[#171E36] text-white border border-white/10 shrink-0 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="pointer-events-auto md:hidden mt-2 max-w-[1200px] mx-auto rounded-2xl bg-[#111111] dark:bg-[#131A33] text-white p-4 shadow-xl border border-white/10">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleLink(item.section, item.mode)}
                className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium text-white/85 hover:bg-white/10 hover:text-white transition-colors"
              >
                {item.label}
              </button>
            ))}

            <div className="my-2 border-t border-white/10" />

            {accountName ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenDashboard?.();
                }}
                className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold bg-white/10 hover:bg-white/15 text-white flex items-center justify-center gap-2"
              >
                <LayoutDashboard className="w-4 h-4 text-[#FBBF24]" />
                My Dashboard ({accountName.split(' ')[0]})
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth?.('signin');
                  }}
                  className="py-2.5 px-3 rounded-xl text-sm font-semibold bg-white/10 hover:bg-white/15 text-white"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth?.('signup');
                  }}
                  className="py-2.5 px-3 rounded-xl text-sm font-semibold bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021]"
                >
                  Sign Up Free
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenTrial();
              }}
              className="mt-2 w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-white/80 hover:text-white border border-white/15"
            >
              View 30-Day Free &amp; Family Plans
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
