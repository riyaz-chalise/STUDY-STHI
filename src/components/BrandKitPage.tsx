import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Moon,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import {
  BrandAlert,
  BrandButton,
  BrandCard,
  SectionHeading,
} from './BrandPrimitives';
import { ThemeMode } from '../types/study';

interface BrandKitPageProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (path: string) => void;
}

const BRAND_COLORS = [
  { name: 'Cobalt Primary', token: '--brand-primary', hex: '#2563EB', rgb: '37, 99, 235', usage: 'Primary buttons, active links, light-mode brand accent' },
  { name: 'Cobalt Hover', token: '--brand-primary-hover', hex: '#1D4ED8', rgb: '29, 78, 216', usage: 'Interactive hover and active press states' },
  { name: 'Night Gold', token: '--brand-gold', hex: '#FBBF24', rgb: '251, 191, 36', usage: 'Dark-mode primary accent, highlights, key CTAs' },
  { name: 'Emerald Success', token: '--brand-accent', hex: '#10B981', rgb: '16, 185, 129', usage: 'Mastered cards, Free Forever indicators, verified state' },
  { name: 'Obsidian Ink', token: '--brand-secondary', hex: '#11141C', rgb: '17, 20, 28', usage: 'Floating nav bar, prompt studio, recommended plan card' },
  { name: 'Day Canvas', token: '--brand-canvas', hex: '#F8F9FA', rgb: '248, 249, 250', usage: 'Primary light-mode background surface' },
  { name: 'Night Canvas', token: '--brand-canvas (dark)', hex: '#0B1021', rgb: '11, 16, 33', usage: 'Primary dark-mode Night Owl background' },
  { name: 'Night Surface', token: '--brand-surface (dark)', hex: '#131A33', rgb: '19, 26, 51', usage: 'Dark-mode cards, modals, and panel containers' },
  { name: 'Error / Alert', token: '--brand-error', hex: '#DC2626', rgb: '220, 38, 38', usage: 'Validation errors, destructive confirmations' },
];

export function BrandKitPage({ theme, onToggleTheme, onNavigate }: BrandKitPageProps) {
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const handleCopy = (hex: string) => {
    void navigator.clipboard?.writeText(hex);
    setCopiedHex(hex);
    window.setTimeout(() => setCopiedHex(null), 1500);
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-[#F8FAFC] flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#2563EB] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#0F162C]/90 backdrop-blur border-b border-slate-200 dark:border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button type="button" onClick={() => onNavigate('/')} className="cursor-pointer">
            <BrandMark variant="horizontal" size="md" />
          </button>

          <nav aria-label="Public navigation" className="hidden md:flex items-center gap-5 text-xs font-semibold text-[#4B5563] dark:text-slate-300">
            <button type="button" onClick={() => onNavigate('/pricing')} className="hover:text-[#111827] dark:hover:text-white cursor-pointer">
              Pricing
            </button>
            <button type="button" onClick={() => onNavigate('/brand')} aria-current="page" className="text-[#2563EB] dark:text-[#FBBF24] cursor-pointer">
              Brand
            </button>
            <button type="button" onClick={() => onNavigate('/about')} className="hover:text-[#111827] dark:hover:text-white cursor-pointer">
              About
            </button>
            <button type="button" onClick={() => onNavigate('/faq')} className="hover:text-[#111827] dark:hover:text-white cursor-pointer">
              FAQ
            </button>
            <button type="button" onClick={() => onNavigate('/contact')} className="hover:text-[#111827] dark:hover:text-white cursor-pointer">
              Contact
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle color theme"
              className="p-2 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] cursor-pointer"
            >
              {theme === 'night' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <BrandButton size="sm" onClick={() => onNavigate('/pricing')}>
              View Pricing
            </BrandButton>
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-20">
        {/* Intro */}
        <section className="space-y-4 max-w-3xl">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B7280] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Home
          </button>
          <p className="text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24]">
            Brand Guidelines &amp; Social Media Kit · v1.0
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-[-0.04em] leading-[1.06] [text-wrap:balance]">
            Study Sathi Brand System
          </h1>
          <p className="text-base sm:text-lg text-[#4B5563] dark:text-slate-300 leading-relaxed">
            Our master visual and verbal reference—derived directly from the Study Sathi landing page. Built for clarity, trust, and calm focus for students worldwide.
          </p>
        </section>

        {/* Brand Strategy */}
        <section className="space-y-6">
          <SectionHeading
            kicker="01 · Brand Strategy"
            title="Mission, positioning & promise"
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <BrandCard className="space-y-2">
              <h3 className="font-display text-base font-bold">Mission</h3>
              <p className="text-sm text-[#4B5563] dark:text-slate-300 leading-relaxed">
                Help every student understand concepts deeply with calm, honest, hint-first guidance—regardless of country, device, or budget.
              </p>
            </BrandCard>
            <BrandCard className="space-y-2">
              <h3 className="font-display text-base font-bold">Positioning</h3>
              <p className="text-sm text-[#4B5563] dark:text-slate-300 leading-relaxed">
                A global, distraction-free study studio with a permanent Free Forever tier and optional regional curriculum tracks including Nepal CDC, BLE, SEE, and NEB.
              </p>
            </BrandCard>
            <BrandCard className="space-y-2">
              <h3 className="font-display text-base font-bold">Brand Promise</h3>
              <p className="text-sm text-[#4B5563] dark:text-slate-300 leading-relaxed">
                No ads, no fake statistics, no answer-copying shortcuts, and saved student work is always preserved.
              </p>
            </BrandCard>
          </div>
          <BrandCard className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-[#6B7280] dark:text-slate-400">Primary Tagline</div>
              <div className="font-display text-2xl font-extrabold tracking-tight mt-0.5">
                Turn any chapter into real confidence.
              </div>
            </div>
            <div className="text-xs text-[#6B7280] dark:text-slate-400 max-w-xs">
              Personality: Encouraging, clear, honest, structured, respectful of every learner’s pace.
            </div>
          </BrandCard>
        </section>

        {/* Logo Identity */}
        <section className="space-y-6">
          <SectionHeading
            kicker="02 · Logo Identity"
            title="Primary lockups & incorrect usage"
            description="Always use the shared BrandMark component so symbol proportions, corner radii, and wordmark tracking stay identical across web, dashboard, and social assets."
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-white border border-slate-200 p-8 flex flex-col items-center justify-center gap-4 min-h-[168px]">
              <BrandMark variant="horizontal" size="md" tone="light" />
              <span className="text-[11px] font-mono text-[#6B7280]">Horizontal · Light</span>
            </div>
            <div className="rounded-2xl bg-[#0B1021] border border-white/10 p-8 flex flex-col items-center justify-center gap-4 min-h-[168px]">
              <BrandMark variant="horizontal" size="md" tone="dark" />
              <span className="text-[11px] font-mono text-slate-400">Horizontal · Dark</span>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-8 flex flex-col items-center justify-center gap-4 min-h-[168px]">
              <BrandMark variant="vertical" size="lg" tone="light" />
              <span className="text-[11px] font-mono text-[#6B7280]">Vertical / App Icon</span>
            </div>
            <div className="rounded-2xl bg-[#0B1021] border border-white/10 p-8 flex flex-col items-center justify-center gap-4 min-h-[168px]">
              <BrandMark variant="wordmark" size="lg" tone="dark" />
              <span className="text-[11px] font-mono text-slate-400">Wordmark · Dark</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              'Do not stretch, skew, or crop the emblem inside a circle without padding.',
              'Do not recolor "Study Sathi" with unapproved gradients or low-contrast neon.',
              'Do not place the dark-ink wordmark on dark photography without a solid backing.',
            ].map((rule) => (
              <div
                key={rule}
                className="rounded-xl bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-500/25 p-4 flex items-start gap-2.5 text-xs text-red-800 dark:text-red-200"
              >
                <X className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
                <span>{rule}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Color Palette */}
        <section className="space-y-6">
          <SectionHeading
            kicker="03 · Brand Colours"
            title="Design tokens with HEX & RGB"
            description="Click any swatch to copy its HEX value. Light mode pairs Day Canvas (#F8F9FA) with Cobalt (#2563EB); Night Owl mode pairs deep navy (#0B1021) with warm Gold (#FBBF24)."
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {BRAND_COLORS.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => handleCopy(c.hex)}
                className="text-left rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 overflow-hidden hover:border-[#2563EB] dark:hover:border-[#FBBF24] transition-colors cursor-pointer"
              >
                <div className="h-20 w-full" style={{ backgroundColor: c.hex }} />
                <div className="p-4 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold">{c.name}</span>
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-[#6B7280] dark:text-slate-400">
                      {copiedHex === c.hex ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedHex === c.hex ? 'Copied' : c.hex}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-[#6B7280] dark:text-slate-400">
                    RGB({c.rgb}) · {c.token}
                  </div>
                  <p className="text-xs text-[#4B5563] dark:text-slate-300 pt-1">{c.usage}</p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Typography */}
        <section className="space-y-6">
          <SectionHeading
            kicker="04 · Typography"
            title="English & Nepali font hierarchy"
            description="Plus Jakarta Sans leads headings, DM Sans powers readable body copy, IBM Plex Mono aligns metrics and prices, and Noto Sans Devanagari keeps Nepali crisp."
          />

          <BrandCard className="space-y-6">
            <div className="border-b border-slate-100 dark:border-white/10 pb-5">
              <div className="font-mono text-[11px] text-[#6B7280] dark:text-slate-400 mb-1">
                Display · Plus Jakarta Sans · 800 · -0.04em
              </div>
              <div className="font-display text-3xl sm:text-5xl font-extrabold tracking-[-0.04em]">
                Turn any chapter into real confidence.
              </div>
            </div>
            <div className="border-b border-slate-100 dark:border-white/10 pb-5">
              <div className="font-mono text-[11px] text-[#6B7280] dark:text-slate-400 mb-1">
                Body · DM Sans · 400–600
              </div>
              <p className="text-base leading-relaxed text-[#374151] dark:text-slate-200 max-w-2xl">
                Hint-first tutoring walks students through core formulas, reflection prompts, and step-by-step practice without handing out answers to copy.
              </p>
            </div>
            <div className="border-b border-slate-100 dark:border-white/10 pb-5">
              <div className="font-mono text-[11px] text-[#6B7280] dark:text-slate-400 mb-1">
                Devanagari · Noto Sans Devanagari · 400–700
              </div>
              <p className="text-lg font-medium text-[#111827] dark:text-white">
                हरेक विद्यार्थीका लागि शान्त, स्पष्ट र भरोसायोग्य सिकाइ साथी।
              </p>
            </div>
            <div>
              <div className="font-mono text-[11px] text-[#6B7280] dark:text-slate-400 mb-1">
                Mono / Tabular · IBM Plex Mono · 500–600
              </div>
              <div className="font-mono text-xl font-semibold tabular-nums">
                NPR 0 / forever · NPR 299 / mo · 15 AI msgs / day
              </div>
            </div>
          </BrandCard>
        </section>

        {/* UI Primitives & Voice */}
        <section className="space-y-6">
          <SectionHeading
            kicker="05 · UI Components & Voice"
            title="Reusable primitives & plain language"
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <BrandCard className="space-y-5">
              <div className="font-display text-sm font-bold">Buttons &amp; Alerts</div>
              <div className="flex flex-wrap gap-2.5">
                <BrandButton variant="primary" size="sm">Start Free Forever</BrandButton>
                <BrandButton variant="secondary" size="sm">Compare Plans</BrandButton>
                <BrandButton variant="ghost" size="sm">Learn More</BrandButton>
                <BrandButton variant="danger" size="sm">Reset Data</BrandButton>
              </div>
              <div className="space-y-2.5">
                <BrandAlert tone="info" title="Daily allowance">
                  Daily limits reset automatically at 00:00 UTC.
                </BrandAlert>
                <BrandAlert tone="success" title="Saved locally">
                  Your notes and Mistake Vault are preserved even when limits are reached.
                </BrandAlert>
              </div>
            </BrandCard>

            <BrandCard className="space-y-3">
              <div className="font-display text-sm font-bold">Brand Voice Guide</div>
              <div className="divide-y divide-slate-100 dark:divide-white/10 text-xs">
                {[
                  { write: 'Start Free Forever (no card)', avoid: 'Unlock your exclusive limited trial!' },
                  { write: 'Daily limit reached · resets 00:00 UTC', avoid: 'Paywall triggered!' },
                  { write: 'School plan (future release)', avoid: 'Trusted by 500+ schools' },
                  { write: 'Hint-first step-by-step guidance', avoid: 'AI does your homework instantly' },
                ].map((row) => (
                  <div key={row.write} className="py-2.5 grid grid-cols-2 gap-3">
                    <div>
                      <span className="font-semibold text-[#059669] dark:text-[#10B981]">Use: </span>
                      <span>{row.write}</span>
                    </div>
                    <div className="text-[#6B7280] dark:text-slate-400">
                      <span className="font-semibold text-[#DC2626] dark:text-red-400">Avoid: </span>
                      <span>{row.avoid}</span>
                    </div>
                  </div>
                ))}
              </div>
            </BrandCard>
          </div>
        </section>

        {/* Social Media Templates */}
        <section className="space-y-6">
          <SectionHeading
            kicker="06 · Social Media Kit"
            title="Live layout templates"
            description="Built directly with Study Sathi’s design tokens for Instagram, Reels/Stories, YouTube thumbnails, and LinkedIn/Facebook announcements."
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Instagram Post 1:1 */}
            <div className="space-y-2">
              <div className="aspect-square rounded-2xl bg-[#11141C] text-white p-8 flex flex-col justify-between border border-white/10 overflow-hidden">
                <BrandMark variant="horizontal" size="sm" tone="dark" />
                <div className="space-y-3">
                  <p className="font-mono text-xs text-[#FBBF24]">FREE FOREVER · NPR 0</p>
                  <h3 className="font-display text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] leading-[1.08]">
                    Stuck on a chapter? Learn with hints, not shortcuts.
                  </h3>
                  <p className="text-sm text-slate-300">
                    English &amp; Nepali AI tutor · Quizzes · Mistake Vault · Focus Timer
                  </p>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-400 pt-4 border-t border-white/10">
                  <span>Open to students worldwide</span>
                  <span className="text-[#10B981] font-semibold">No card required</span>
                </div>
              </div>
              <div className="text-xs font-mono text-[#6B7280] dark:text-slate-400">
                Instagram / Carousel Post (1:1 · 1080×1080)
              </div>
            </div>

            {/* Right column stacked templates */}
            <div className="space-y-6">
              {/* YouTube Thumbnail / LinkedIn 16:9 */}
              <div className="space-y-2">
                <div className="aspect-video rounded-2xl bg-[#2563EB] text-white p-6 flex flex-col justify-between overflow-hidden">
                  <div className="flex items-center justify-between">
                    <BrandMark variant="horizontal" size="sm" tone="dark" />
                    <span className="font-mono text-[11px] font-semibold text-[#FBBF24]">
                      EXAM REVISION
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                      Stop forgetting formulas before exams.
                    </h3>
                    <p className="text-xs text-blue-100">
                      How hint-first practice + Mistake Vault build calm memory.
                    </p>
                  </div>
                </div>
                <div className="text-xs font-mono text-[#6B7280] dark:text-slate-400">
                  YouTube Thumbnail / LinkedIn / Facebook Post (16:9 · 1280×720)
                </div>
              </div>

              {/* Instagram Story / Reel Cover 9:16 preview */}
              <div className="flex items-start gap-5">
                <div className="w-40 shrink-0 aspect-[9/16] rounded-2xl bg-[#0B1021] border border-[#FBBF24]/30 text-white p-4 flex flex-col justify-between">
                  <BrandMark variant="symbol" size="sm" tone="dark" />
                  <div className="space-y-2">
                    <p className="font-mono text-[10px] text-[#FBBF24]">STUDY HABIT</p>
                    <div className="font-display text-base font-extrabold leading-tight">
                      25 min calm sprint. Zero distractions.
                    </div>
                  </div>
                  <div className="text-[10px] text-slate-300 border-t border-white/10 pt-2">
                    Free Forever
                  </div>
                </div>
                <div className="space-y-2 pt-2 text-xs text-[#4B5563] dark:text-slate-300 leading-relaxed">
                  <div className="font-mono text-[#6B7280] dark:text-slate-400">
                    Story / Reel Cover (9:16 · 1080×1920)
                  </div>
                  <p>
                    Keep headline text centered inside the middle 60% safe zone so platform UI overlays do not clip captions or the emblem.
                  </p>
                  <p>
                    Use the existing vertical promotional reels inside the dashboard Promo Reels tab for motion references.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 dark:border-white/10 py-8 px-4 sm:px-6 text-xs text-[#6B7280] dark:text-slate-400">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#059669]" />
            <span>Study Sathi Brand System · Version 1.0</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => onNavigate('/pricing')} className="hover:underline cursor-pointer">Pricing</button>
            <button type="button" onClick={() => onNavigate('/about')} className="hover:underline cursor-pointer">About</button>
            <button type="button" onClick={() => onNavigate('/contact')} className="hover:underline cursor-pointer">Contact</button>
            <button type="button" onClick={() => onNavigate('/privacy')} className="hover:underline cursor-pointer">Privacy</button>
            <button type="button" onClick={() => onNavigate('/terms')} className="hover:underline cursor-pointer">Terms</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
