import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { VibeMode } from '../types/study';

interface NavbarProps {
  onOpenTrial: () => void;
  onNavigate: (sectionId: string, mode?: VibeMode) => void;
}

const NAV_LINKS: { label: string; section: string; mode?: VibeMode }[] = [
  { label: 'Studio', section: 'studio', mode: 'student' },
  { label: 'Packs', section: 'packs', mode: 'student' },
  { label: 'Labs', section: 'explorers', mode: 'student' },
  { label: 'Mocks', section: 'mocks', mode: 'student' },
  { label: 'Parent', section: 'parent', mode: 'parent' },
];

export function Navbar({ onOpenTrial, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLink = (section: string, mode?: VibeMode) => {
    setMobileOpen(false);
    onNavigate(section, mode);
  };

  return (
    <header className="sticky top-0 z-40 w-full px-4 sm:px-6 pt-3 pb-2 pointer-events-none">
      <div className="max-w-[1200px] mx-auto flex items-center justify-between gap-4 sm:gap-8">
        <a
          href="#studio"
          onClick={(e) => {
            e.preventDefault();
            handleLink('studio', 'student');
          }}
          className="pointer-events-auto font-display text-lg font-extrabold tracking-tight text-[#111827] dark:text-[#F8FAFC] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-md px-1"
        >
          Study Sathi
        </a>

        <nav
          aria-label="Primary navigation"
          className="pointer-events-auto hidden md:flex items-center gap-6 px-6 py-2.5 rounded-full bg-[#111111] dark:bg-[#171E36] text-white shadow-[0_10px_28px_rgba(17,17,17,0.16)] border border-white/10"
        >
          {NAV_LINKS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleLink(item.section, item.mode)}
              className="text-sm font-medium text-white/80 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:underline underline-offset-4"
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenTrial}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] dark:text-[#0B1021] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
          >
            30-Day Free
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#111111] text-white shrink-0 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="pointer-events-auto md:hidden mt-2 max-w-[1200px] mx-auto rounded-2xl bg-[#111111] text-white p-4 shadow-xl border border-white/10">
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
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenTrial();
              }}
              className="mt-2 w-full py-2.5 px-4 rounded-xl text-sm font-semibold bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021]"
            >
              Start 30-Day Free Plan
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
