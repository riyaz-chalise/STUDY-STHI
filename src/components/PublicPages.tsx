import { ReactNode, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Atom,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Clock,
  FileCheck2,
  Lightbulb,
  Loader2,
  Menu,
  Moon,
  School,
  Send,
  ShieldCheck,
  Sun,
  Target,
  Users,
  X,
} from 'lucide-react';
import { GradeBand, LanguagePref, ThemeMode, VibeMode } from '../types/study';
import { InteractiveExplorers } from './InteractiveExplorers';
import { HeroStudio } from './HeroStudio';
import { ScrollRevealManifesto } from './ScrollRevealManifesto';
import { BentoSkillsGrid } from './BentoSkillsGrid';

export type PublicPath =
  | '/'
  | '/features'
  | '/study-packs'
  | '/ai-tutor'
  | '/mock-exams'
  | '/labs'
  | '/for-parents'
  | '/for-schools'
  | '/pricing'
  | '/about'
  | '/contact'
  | '/faq'
  | '/privacy'
  | '/terms';

export const PUBLIC_PATHS: PublicPath[] = [
  '/',
  '/features',
  '/study-packs',
  '/ai-tutor',
  '/mock-exams',
  '/labs',
  '/for-parents',
  '/for-schools',
  '/pricing',
  '/about',
  '/contact',
  '/faq',
  '/privacy',
  '/terms',
];

interface PublicPagesProps {
  path: PublicPath | 'not-found';
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (path: string) => void;
  isSignedIn: boolean;
  userRole: 'student' | 'parent' | 'teacher';
  onOpenEsewa: (planName: string, amountNpr: number) => void;
  gradeBand?: GradeBand;
  onChangeGrade?: (band: GradeBand) => void;
  streakDays?: number;
  xp?: number;
  coins?: number;
  accountLabel?: string | null;
  onLaunchPrompt?: (prompt: string, language?: LanguagePref, imageDataUrl?: string) => void;
  onOpenTutorTab?: (tab: 'tutor' | 'checker') => void;
  onOpenFocusTimer?: () => void;
}

const PRICING_TIERS = [
  {
    id: 'free',
    name: 'Starter',
    audience: 'For trying Gyanzy first',
    price: 0,
    period: '30-day free tier',
    features: [
      'Hint-first AI homework tutor (rate-limited)',
      'Classes 1–12 study packs & flashcards',
      'Interactive Ohm’s Law, Geometry & Chemistry labs',
      'Personal Mistake Vault & Focus Timer',
      'Local browser storage or verified Firebase sync',
    ],
  },
  {
    id: 'sathi',
    name: 'Gyanzy Pass',
    audience: 'For Classes 1–8 (BLE)',
    price: 299,
    period: 'per month',
    features: [
      'Expanded English & Nepali AI tutoring',
      'Class 1–8 chapter mock quizzes & scoring',
      'Linked Parent Portal progress access',
      'Study calendar & focus session history',
      'Manual eSewa QR payment verification',
    ],
  },
  {
    id: 'board-pro',
    name: 'Board Pro',
    audience: 'For Classes 9–10 (SEE)',
    price: 399,
    period: 'per month',
    highlight: true,
    features: [
      'SEE-focused mock exams & explanations',
      'Handwritten answer sheet rubric checker',
      'Sure-Shot exam question vault',
      'Parent Portal linked exam & weak-topic views',
      'Manual eSewa QR payment verification',
    ],
  },
  {
    id: 'topper-plus',
    name: 'Topper Plus',
    audience: 'For Classes 11–12 (NEB)',
    price: 499,
    period: 'per month',
    features: [
      'NEB Science & Management mock exam practice',
      'AI handwritten answer rubric feedback',
      'Nepanglish audio study podcast generator',
      '30-day BS exam crash study planner',
      'Manual eSewa QR payment verification',
    ],
  },
];

const FAQ_DATA = [
  {
    q: 'How does hint-first tutoring stop homework copying?',
    a: 'Instead of printing the final answer immediately, Gyanzy breaks the problem into the relevant formula or rule, reveals step-by-step hints in English or Nepali, and prompts the student to think before checking the worked solution.',
  },
  {
    q: 'Which Nepal school classes and exams are supported?',
    a: 'Content is organized into four curriculum bands: Classes 1–5 (Primary foundations), Classes 6–8 (BLE preparation), Classes 9–10 (SEE preparation), and Classes 11–12 (NEB preparation). Gyanzy is independent and not officially affiliated with CDC or NEB.',
  },
  {
    q: 'How does the Parent Portal keep student data private?',
    a: 'Parents cannot search or view arbitrary student accounts. A parent submits a request using the student’s 6-character link code, and Firestore security rules block all read access until the student explicitly approves the link.',
  },
  {
    q: 'Can Gyanzy block YouTube or TikTok on my child’s phone?',
    a: 'No. Web browsers cannot remotely lock or block other applications on Android or iOS devices. The web app provides an honest Focus Timer and session logger; device-level app blocking would require a separate native Android application.',
  },
  {
    q: 'How do paid subscriptions and payments work right now?',
    a: 'Paid plans use manual eSewa QR verification. You scan the QR, pay the exact NPR amount, submit your transaction code and optional receipt screenshot, and Pro activates after manual verification. Khalti and ConnectIPS automated checkout are not yet live.',
  },
  {
    q: 'How do I delete my account or student data?',
    a: 'Signed-in users can permanently delete their Firebase account and profile from Settings inside the app, clear local browser data anytime, or submit a data removal request via the Contact page.',
  },
];

function PublicShell({
  path,
  theme,
  onToggleTheme,
  onNavigate,
  isSignedIn,
  userRole,
  children,
}: {
  path: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (path: string) => void;
  isSignedIn: boolean;
  userRole: 'student' | 'parent' | 'teacher';
  children: ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: '/features', label: 'Features' },
    { href: '/ai-tutor', label: 'AI Tutor' },
    { href: '/mock-exams', label: 'Exams' },
    { href: '/for-parents', label: 'Parents' },
    { href: '/pricing', label: 'Pricing' },
  ];

  const portalPath =
    userRole === 'parent'
      ? '/parent/dashboard'
      : userRole === 'teacher'
        ? '/teacher/dashboard'
        : '/app/dashboard';

  const handleLink = (href: string) => {
    setMobileOpen(false);
    onNavigate(href);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-[#F8FAFC] transition-colors">
      {/* Top Bar Contract: 1-line brand, 5 nav links, 1 primary CTA */}
      <header className="sticky top-0 z-40 h-16 bg-white/95 dark:bg-[#0F162C]/95 backdrop-blur border-b border-slate-200 dark:border-white/10">
        <div className="max-w-[1200px] h-full mx-auto px-4 sm:px-6 flex items-center justify-between gap-8">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              handleLink('/');
            }}
            className="inline-flex items-center gap-2 font-display text-lg font-extrabold tracking-tight text-[#111827] dark:text-white whitespace-nowrap shrink-0"
          >
            <img
              src="/assets/aistudio/image_5b3e3bce_9112a767.jpg"
              alt="Gyanzy"
              className="w-7 h-7 rounded-md object-contain bg-white ring-1 ring-black/10 shrink-0"
            />
            <span>Gyanzy</span>
          </a>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
            {navLinks.map((item) => {
              const active = path === item.href;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLink(item.href);
                  }}
                  className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors hover:underline underline-offset-4 ${
                    active
                      ? 'text-[#2563EB] dark:text-[#FBBF24] font-semibold'
                      : 'text-[#4B5563] dark:text-slate-300 hover:text-[#111827] dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle color theme"
              className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-[#374151] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer shrink-0"
            >
              {theme === 'night' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <a
              href={isSignedIn ? portalPath : '/login'}
              onClick={(e) => {
                e.preventDefault();
                handleLink(isSignedIn ? portalPath : '/login');
              }}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              {isSignedIn ? 'Open Workspace' : 'Sign In'}
            </a>

            <button
              type="button"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F162C] px-4 py-4 space-y-1 shadow-xl">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleLink(item.href);
                }}
                className={`block px-3 py-2.5 rounded-lg text-sm font-medium ${
                  path === item.href
                    ? 'bg-[#EFF6FF] dark:bg-[#1E294D] text-[#1D4ED8] dark:text-[#FBBF24]'
                    : 'text-[#374151] dark:text-slate-200'
                }`}
              >
                {item.label}
              </a>
            ))}
            <a
              href="/study-packs"
              onClick={(e) => {
                e.preventDefault();
                handleLink('/study-packs');
              }}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-[#374151] dark:text-slate-200"
            >
              Study Packs
            </a>
            <a
              href="/labs"
              onClick={(e) => {
                e.preventDefault();
                handleLink('/labs');
              }}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-[#374151] dark:text-slate-200"
            >
              Interactive Labs
            </a>
            <a
              href="/for-schools"
              onClick={(e) => {
                e.preventDefault();
                handleLink('/for-schools');
              }}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-[#374151] dark:text-slate-200"
            >
              For Schools
            </a>
            <div className="pt-3 mt-2 border-t border-slate-100 dark:border-white/10 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onToggleTheme}
                className="py-2.5 px-3 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold cursor-pointer"
              >
                {theme === 'night' ? 'Light Mode' : 'Dark Mode'}
              </button>
              <a
                href={isSignedIn ? portalPath : '/signup'}
                onClick={(e) => {
                  e.preventDefault();
                  handleLink(isSignedIn ? portalPath : '/signup');
                }}
                className="py-2.5 px-3 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold text-center"
              >
                {isSignedIn ? 'Open Workspace' : 'Create Account'}
              </a>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F162C] py-12 px-4 sm:px-6 mt-12">
        <div className="max-w-[1200px] mx-auto grid grid-cols-2 md:grid-cols-5 gap-8 text-xs">
          <div className="col-span-2 md:col-span-1 space-y-2.5">
            <div className="font-display font-bold text-base text-[#111827] dark:text-white">
              Gyanzy
            </div>
            <p className="text-[#6B7280] dark:text-slate-400 leading-relaxed">
              Independent hint-first learning platform for Nepali students in Classes 1–12.
            </p>
            <a
              href="https://wa.me/9779803800080?text=Namaste%20Gyanzy%2C%20I%20have%20a%20question."
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block font-semibold text-[#059669] dark:text-[#10B981] hover:underline pt-1"
            >
              WhatsApp: 9803800080
            </a>
          </div>

          <div className="space-y-2.5">
            <div className="font-semibold text-[#111827] dark:text-white">Product</div>
            <ul className="space-y-2 text-[#6B7280] dark:text-slate-400">
              {[
                ['/features', 'Features'],
                ['/ai-tutor', 'AI Tutor'],
                ['/study-packs', 'Study Packs'],
                ['/mock-exams', 'Mock Exams'],
                ['/labs', 'Interactive Labs'],
                ['/pricing', 'Pricing'],
              ].map(([href, label]) => (
                <li key={href}>
                  <a href={href} onClick={(e) => { e.preventDefault(); onNavigate(href); }} className="hover:text-[#111827] dark:hover:text-white">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5">
            <div className="font-semibold text-[#111827] dark:text-white">Portals</div>
            <ul className="space-y-2 text-[#6B7280] dark:text-slate-400">
              {[
                ['/app/dashboard', 'Student Workspace'],
                ['/parent/dashboard', 'Parent Portal'],
                ['/teacher/dashboard', 'Teacher Portal'],
                ['/for-parents', 'For Parents'],
                ['/for-schools', 'For Schools'],
              ].map(([href, label]) => (
                <li key={href}>
                  <a href={href} onClick={(e) => { e.preventDefault(); onNavigate(href); }} className="hover:text-[#111827] dark:hover:text-white">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5">
            <div className="font-semibold text-[#111827] dark:text-white">Account</div>
            <ul className="space-y-2 text-[#6B7280] dark:text-slate-400">
              {[
                ['/login', 'Sign In'],
                ['/signup', 'Create Account'],
                ['/forgot-password', 'Forgot Password'],
                ['/admin/dashboard', 'Admin Console'],
              ].map(([href, label]) => (
                <li key={href}>
                  <a href={href} onClick={(e) => { e.preventDefault(); onNavigate(href); }} className="hover:text-[#111827] dark:hover:text-white">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5">
            <div className="font-semibold text-[#111827] dark:text-white">Company</div>
            <ul className="space-y-2 text-[#6B7280] dark:text-slate-400">
              {[
                ['/about', 'About'],
                ['/faq', 'FAQ'],
                ['/contact', 'Contact'],
                ['/privacy', 'Privacy Policy'],
                ['/terms', 'Terms of Service'],
              ].map(([href, label]) => (
                <li key={href}>
                  <a href={href} onClick={(e) => { e.preventDefault(); onNavigate(href); }} className="hover:text-[#111827] dark:hover:text-white">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="max-w-[1200px] mx-auto mt-10 pt-6 border-t border-slate-100 dark:border-white/5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#6B7280] dark:text-slate-400">
          <span>© 2027 Gyanzy · gyanzy.pages.dev</span>
          <span>Independent study platform — not officially affiliated with CDC, NEB, or the Government of Nepal.</span>
        </div>
      </footer>
    </div>
  );
}

function ContactForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('General Question');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const resp = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data.error || 'Could not send your message right now.');
        return;
      }
      setDone(true);
      setName('');
      setEmail('');
      setMessage('');
    } catch {
      setError('Network error while sending message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/30 p-6 flex items-start gap-3">
        <CheckCircle2 className="w-5 h-5 text-[#059669] shrink-0 mt-0.5" />
        <div className="space-y-1.5">
          <h2 className="font-display text-base font-bold text-emerald-900 dark:text-emerald-100">
            Message saved
          </h2>
          <p className="text-xs text-emerald-800 dark:text-emerald-200/90 leading-relaxed">
            Your message has been recorded in the Gyanzy support queue for review.
          </p>
          <button
            type="button"
            onClick={() => setDone(false)}
            className="text-xs font-semibold underline cursor-pointer text-emerald-900 dark:text-emerald-200"
          >
            Send another message
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-4"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="pub-contact-name" className="block text-xs font-semibold mb-1">
            Full Name
          </label>
          <input
            id="pub-contact-name"
            type="text"
            required
            minLength={2}
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2.5"
          />
        </div>
        <div>
          <label htmlFor="pub-contact-email" className="block text-xs font-semibold mb-1">
            Email Address
          </label>
          <input
            id="pub-contact-email"
            type="email"
            required
            maxLength={160}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2.5"
          />
        </div>
      </div>

      <div>
        <label htmlFor="pub-contact-subject" className="block text-xs font-semibold mb-1">
          Topic
        </label>
        <select
          id="pub-contact-subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="w-full text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2.5"
        >
          <option>General Question</option>
          <option>Technical Support / Bug Report</option>
          <option>Billing &amp; eSewa Verification</option>
          <option>School / Teacher Inquiry</option>
          <option>Data Privacy or Account Deletion Request</option>
        </select>
      </div>

      <div>
        <label htmlFor="pub-contact-msg" className="block text-xs font-semibold mb-1">
          Message
        </label>
        <textarea
          id="pub-contact-msg"
          rows={5}
          required
          minLength={10}
          maxLength={2000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2.5"
        />
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 p-3 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021] text-sm font-semibold cursor-pointer disabled:opacity-60"
      >
        {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        {submitting ? 'Sending…' : 'Send Message'}
      </button>
    </form>
  );
}

function FaqAccordion() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  return (
    <div className="space-y-3">
      {FAQ_DATA.map((item, idx) => {
        const open = openIdx === idx;
        return (
          <div
            key={item.q}
            className="rounded-xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 overflow-hidden"
          >
            <button
              type="button"
              onClick={() => setOpenIdx(open ? null : idx)}
              aria-expanded={open}
              className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left font-display text-sm sm:text-base font-bold cursor-pointer"
            >
              <span>{item.q}</span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
              />
            </button>
            {open && (
              <div className="px-5 pb-5 pt-3 border-t border-slate-100 dark:border-white/5 text-sm leading-relaxed text-[#4B5563] dark:text-slate-300">
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function PublicPages({
  path,
  theme,
  onToggleTheme,
  onNavigate,
  isSignedIn,
  userRole,
  onOpenEsewa,
  gradeBand = '9-10',
  onChangeGrade,
  streakDays = 0,
  xp = 0,
  coins = 0,
  accountLabel = null,
  onLaunchPrompt,
  onOpenTutorTab,
  onOpenFocusTimer,
}: PublicPagesProps) {
  const [vibeMode, setVibeMode] = useState<VibeMode>('student');
  const [localGrade, setLocalGrade] = useState<GradeBand>(gradeBand);
  const activeGrade = onChangeGrade ? gradeBand : localGrade;
  const handleChangeGrade = onChangeGrade ?? setLocalGrade;

  const portalPath =
    userRole === 'parent'
      ? '/parent/dashboard'
      : userRole === 'teacher'
        ? '/teacher/dashboard'
        : '/app/dashboard';

  const renderPricingGrid = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
      {PRICING_TIERS.map((tier) => (
        <div
          key={tier.id}
          className={`rounded-2xl p-6 flex flex-col justify-between gap-6 border ${
            tier.highlight
              ? 'bg-[#111827] dark:bg-[#171E36] text-white border-[#111827] dark:border-[#FBBF24]/50'
              : 'bg-white dark:bg-[#131A33] text-[#111827] dark:text-white border-slate-200 dark:border-white/10'
          }`}
        >
          <div className="space-y-4">
            <div>
              <div className="font-display text-lg font-bold">{tier.name}</div>
              <div className={`text-xs mt-0.5 ${tier.highlight ? 'text-slate-300' : 'text-[#6B7280] dark:text-slate-400'}`}>
                {tier.audience}
              </div>
            </div>
            <div>
              <span className="font-mono tabular-nums text-3xl font-bold">
                NPR {tier.price.toLocaleString()}
              </span>
              <span className={`text-xs ml-1.5 ${tier.highlight ? 'text-slate-300' : 'text-[#6B7280] dark:text-slate-400'}`}>
                / {tier.period}
              </span>
            </div>
            <ul className={`space-y-2.5 text-xs leading-relaxed ${tier.highlight ? 'text-slate-200' : 'text-[#4B5563] dark:text-slate-300'}`}>
              {tier.features.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${tier.highlight ? 'text-[#FBBF24]' : 'text-[#059669] dark:text-[#10B981]'}`} />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>

          {tier.price === 0 ? (
            <button
              type="button"
              onClick={() => onNavigate('/signup')}
              className="w-full py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
            >
              Start Free Account
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenEsewa(tier.name, tier.price)}
              className={`w-full py-2.5 rounded-lg text-xs font-semibold cursor-pointer ${
                tier.highlight
                  ? 'bg-[#FBBF24] hover:bg-[#F59E0B] text-[#0B1021]'
                  : 'bg-[#111827] dark:bg-white/10 hover:opacity-90 text-white'
              }`}
            >
              Pay with eSewa QR
            </button>
          )}
        </div>
      ))}
    </div>
  );

  const renderContent = () => {
    if (path === '/') {
      return (
        <div>
          {/* Original Animated Gyanzy Hero (cycling phrase, starry Night Owl horizon, dark AI prompt bar, 5 tactile mascots) */}
          <HeroStudio
            gradeBand={activeGrade}
            onChangeGrade={handleChangeGrade}
            vibeMode={vibeMode}
            onChangeVibe={(mode) => setVibeMode(mode)}
            theme={theme}
            onToggleTheme={onToggleTheme}
            streakDays={streakDays}
            xp={xp}
            coins={coins}
            focusLockEnabled={false}
            accountLabel={accountLabel}
            startLabel={isSignedIn ? 'Open Workspace' : 'Create Free Account'}
            onStart={() => onNavigate(isSignedIn ? portalPath : '/signup')}
            onOpenAuth={() => onNavigate(isSignedIn ? portalPath : '/login')}
            onOpenFocusTimer={() => {
              if (onOpenFocusTimer) onOpenFocusTimer();
              else onNavigate('/app/focus');
            }}
            onOpenReportPreview={() => onNavigate('/for-parents')}
            onSubmitPrompt={(prompt, language, imageDataUrl) => {
              if (onLaunchPrompt) {
                onLaunchPrompt(prompt, language, imageDataUrl);
              } else {
                onNavigate('/app/ai-tutor');
              }
            }}
            onQuickAction={(action) => {
              if (action === 'nepali') {
                if (onLaunchPrompt) {
                  onLaunchPrompt(
                    activeGrade === '11-12'
                      ? 'Explain projectile motion in simple Nepanglish with one NEB numerical.'
                      : 'Explain Class 10 Trigonometry (sin, cos, tan) in simple Nepanglish.',
                    'ne',
                  );
                } else {
                  onNavigate('/app/ai-tutor');
                }
              } else if (action === 'grade') {
                if (onOpenTutorTab) onOpenTutorTab('checker');
                else onNavigate('/app/ai-tutor');
              } else if (action === 'mock') {
                onNavigate('/app/exams');
              } else {
                onNavigate('/app/ai-tutor');
              }
            }}
          />

          {/* Scroll-linked word + mascot reveal manifesto */}
          <ScrollRevealManifesto />

          {/* Tactile animated 4-pillar Bento grid */}
          <BentoSkillsGrid
            onSelectCard={(target) => {
              if (target === 'checker') {
                if (onOpenTutorTab) onOpenTutorTab('checker');
                else onNavigate('/app/ai-tutor');
              } else if (target === 'mocks') {
                onNavigate('/app/exams');
              } else if (target === 'parent') {
                onNavigate('/parent/dashboard');
              } else {
                if (onOpenTutorTab) onOpenTutorTab('tutor');
                else onNavigate('/app/ai-tutor');
              }
            }}
          />

          {/* 3-role separation band with smooth reveal */}
          <section className="border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F162C] py-16 px-4 sm:px-6">
            <div className="max-w-[1200px] mx-auto space-y-10">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="max-w-2xl space-y-2"
              >
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                  Separate workspaces for students, parents, and teachers
                </h2>
                <p className="text-sm text-[#6B7280] dark:text-slate-400">
                  Each role has dedicated navigation, strict Firestore access rules, and real saved records starting from zero.
                </p>
              </motion.div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  {
                    icon: Lightbulb,
                    title: 'Student Application',
                    desc: 'Hint-first AI tutor, study packs, flashcards, Mistake Vault, mock exams, interactive labs, focus timer, and study calendar.',
                    href: '/app/dashboard',
                    cta: 'Go to Student App',
                  },
                  {
                    icon: ShieldCheck,
                    title: 'Parent Portal',
                    desc: 'Link your child’s account using their approval code to inspect real mock exam scores, study duration logs, and weak subjects.',
                    href: '/parent/dashboard',
                    cta: 'Go to Parent Portal',
                  },
                  {
                    icon: School,
                    title: 'Teacher Portal',
                    desc: 'Create classes with join codes, draft homework and quiz assignments, and share direct practice links with your students.',
                    href: '/teacher/dashboard',
                    cta: 'Go to Teacher Portal',
                  },
                ].map((card, i) => {
                  const Icon = card.icon;
                  return (
                    <motion.div
                      key={card.title}
                      initial={{ opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ delay: i * 0.06, duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                      whileHover={{ y: -4 }}
                      className="rounded-2xl border border-slate-200 dark:border-white/10 bg-[#F8F9FA] dark:bg-[#131A33] p-6 flex flex-col justify-between gap-6 transition-shadow hover:shadow-lg"
                    >
                      <div className="space-y-3">
                        <Icon className="w-5 h-5 text-[#2563EB] dark:text-[#FBBF24]" />
                        <h3 className="font-display text-lg font-bold">{card.title}</h3>
                        <p className="text-sm leading-relaxed text-[#4B5563] dark:text-slate-300">
                          {card.desc}
                        </p>
                      </div>
                      <a
                        href={card.href}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(card.href);
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24] hover:underline"
                      >
                        {card.cta}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </a>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Core Tools Directory */}
          <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-10">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
            >
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                  Built around actual exam preparation
                </h2>
                <p className="text-sm text-[#6B7280] dark:text-slate-400 mt-1">
                  Explore dedicated product pages for every core workflow.
                </p>
              </div>
              <a
                href="/features"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/features');
                }}
                className="text-sm font-semibold text-[#2563EB] dark:text-[#FBBF24] hover:underline whitespace-nowrap"
              >
                See all features →
              </a>
            </motion.div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                { href: '/ai-tutor', icon: Lightbulb, title: 'Hint-First AI Tutor', desc: 'Step-by-step English and Nepali guidance powered by server-side Gemini endpoints.' },
                { href: '/study-packs', icon: BookOpen, title: 'Study Packs & Vault', desc: 'Class-organized notes, flashcards, and spaced-repetition Mistake Vault.' },
                { href: '/mock-exams', icon: ClipboardCheck, title: 'Mock Exams & Question Bank', desc: 'Timed quizzes with real scoring, explanations, and saved attempt history.' },
                { href: '/labs', icon: Atom, title: 'Interactive Science Labs', desc: 'Browser simulations for Ohm’s Law, 3D Geometry, and Chemical Equation balancing.' },
                { href: '/for-parents', icon: Users, title: 'Verified Parent Access', desc: 'Private child linking requires explicit student approval before progress is shared.' },
                { href: '/for-schools', icon: FileCheck2, title: 'Teacher Class Tools', desc: 'Create classes, issue homework links, and manage assignments from one dashboard.' },
              ].map((item, i) => {
                const Icon = item.icon;
                return (
                  <motion.a
                    key={item.href}
                    href={item.href}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(item.href);
                    }}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ delay: i * 0.05, duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                    whileHover={{ y: -4 }}
                    className="group rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#131A33] hover:border-[#2563EB] dark:hover:border-[#FBBF24] p-6 space-y-2.5 transition-all hover:shadow-md"
                  >
                    <Icon className="w-5 h-5 text-[#2563EB] dark:text-[#FBBF24]" />
                    <h3 className="font-display text-base font-bold group-hover:text-[#2563EB] dark:group-hover:text-[#FBBF24]">
                      {item.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#6B7280] dark:text-slate-400">
                      {item.desc}
                    </p>
                  </motion.a>
                );
              })}
            </div>
          </section>

          {/* Transparent Pricing Preview */}
          <section className="border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F162C] py-16 px-4 sm:px-6">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-[1200px] mx-auto space-y-8"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                    Clear pricing in NPR
                  </h2>
                  <p className="text-sm text-[#6B7280] dark:text-slate-400 mt-1">
                    Start free. Paid tiers use manual eSewa QR verification; Khalti and ConnectIPS are not yet active.
                  </p>
                </div>
                <a
                  href="/pricing"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/pricing');
                  }}
                  className="text-sm font-semibold text-[#2563EB] dark:text-[#FBBF24] hover:underline whitespace-nowrap"
                >
                  Full pricing details →
                </a>
              </div>
              {renderPricingGrid()}
            </motion.div>
          </section>
        </div>
      );
    }

    if (path === '/features') {
      return (
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 space-y-12">
          <div className="max-w-3xl space-y-3">
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">Platform Features</h1>
            <p className="text-base text-[#4B5563] dark:text-slate-300 leading-relaxed">
              Every tool in Gyanzy is designed around honest academic progress—starting from empty personal records and recording only real practice.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              { icon: Lightbulb, title: 'Hint-First AI Tutor', desc: 'Guided hints in English and Nepali with formula scaffolding and server-side Gemini failover protection.', href: '/app/ai-tutor' },
              { icon: FileCheck2, title: 'Handwritten Answer Checker', desc: 'Upload a JPG/PNG/WebP photo of a worked solution for step-by-step rubric feedback aligned with board marking.', href: '/app/ai-tutor' },
              { icon: BookOpen, title: 'Study Packs & Flashcards', desc: 'Class 1–12 subject organization, flip cards, mastery checkboxes, and offline caching preferences.', href: '/app/study-packs' },
              { icon: Target, title: 'Mistake Vault', desc: 'Capture wrong quiz answers automatically, review explanations, mark mastered items, or delete entries.', href: '/app/mistake-vault' },
              { icon: ClipboardCheck, title: 'Timed Mock Exams', desc: 'Answer real multiple-choice sets with timer tracking, instant scoring, and saved attempt history.', href: '/app/exams' },
              { icon: Atom, title: 'Interactive Science & Math Labs', desc: 'Adjust live sliders for Ohm’s Law, rotate 3D cubes to verify surface area/volume, and balance chemical equations.', href: '/app/labs' },
              { icon: Clock, title: 'Focus Session Timer', desc: 'Start, pause, and complete study sprints saved directly to your personal history.', href: '/app/focus' },
              { icon: ShieldCheck, title: 'Verified Multi-Role Portals', desc: 'Dedicated Student, Parent (approval-gated), Teacher, and server-authenticated Admin dashboards.', href: '/parent/dashboard' },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <Icon className="w-5 h-5 text-[#2563EB] dark:text-[#FBBF24]" />
                    <h2 className="font-display text-lg font-bold">{f.title}</h2>
                    <p className="text-sm text-[#4B5563] dark:text-slate-300 leading-relaxed">{f.desc}</p>
                  </div>
                  <a href={f.href} onClick={(e) => { e.preventDefault(); onNavigate(f.href); }} className="text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24] hover:underline">
                    Open tool →
                  </a>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (path === '/ai-tutor') {
      return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 space-y-8">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
            Hint-First AI Tutor (English &amp; Nepali)
          </h1>
          <p className="text-base leading-relaxed text-[#4B5563] dark:text-slate-300">
            Rather than giving raw answers students copy blindly, Gyanzy breaks every homework question into its underlying concept, a first step, and a check prompt—so students genuinely understand the method.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              ['01. Ask or Upload', 'Type a doubt in English or Nepali, or attach a clear JPG/PNG/WebP photo of a textbook question.'],
              ['02. Follow Guided Hints', 'Review the core formula, work through step-by-step hints, and try the reflection check.'],
              ['03. Verify Solution', 'Check your final worked answer against the guided rubric and save weak questions to your Mistake Vault.'],
            ].map(([title, desc]) => (
              <div key={title} className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 space-y-2">
                <h2 className="font-display text-base font-bold">{title}</h2>
                <p className="text-xs text-[#6B7280] dark:text-slate-400 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-[#6B7280] dark:text-slate-400">
            AI requests are processed securely server-side with rate limits and multi-key failover. Always double-check critical exam rules against your official textbook or teacher.
          </p>
          <a href="/app/ai-tutor" onClick={(e) => { e.preventDefault(); onNavigate('/app/ai-tutor'); }} className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-sm font-semibold">
            Launch AI Tutor <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      );
    }

    if (path === '/study-packs') {
      return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 space-y-8">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">Study Packs &amp; Flashcards</h1>
          <p className="text-base leading-relaxed text-[#4B5563] dark:text-slate-300">
            Organized across Nepal’s four grade bands so students focus only on the chapters and exam patterns that matter for their current class.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              ['Classes 1–5 · Primary', 'Clear foundational Math, Science, English, and Nepali concepts with approachable examples.'],
              ['Classes 6–8 · BLE Preparation', 'Algebra basics, geometry proofs, grammar, and interactive concept labs.'],
              ['Classes 9–10 · SEE Preparation', 'High-weight formulas, Sure-Shot revision banks, and structured mock quizzes.'],
              ['Classes 11–12 · NEB Preparation', 'Focused Physics, Chemistry, Math, and Management revision packs.'],
            ].map(([title, desc]) => (
              <div key={title} className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 space-y-1.5">
                <h2 className="font-display text-base font-bold">{title}</h2>
                <p className="text-xs leading-relaxed text-[#6B7280] dark:text-slate-400">{desc}</p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            <a href="/app/study-packs" onClick={(e) => { e.preventDefault(); onNavigate('/app/study-packs'); }} className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-sm font-semibold">
              Open Study Packs <ArrowRight className="w-4 h-4" />
            </a>
            <a href="/app/flashcards" onClick={(e) => { e.preventDefault(); onNavigate('/app/flashcards'); }} className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-300 dark:border-white/20 text-sm font-semibold">
              Practice Flashcards
            </a>
          </div>
        </div>
      );
    }

    if (path === '/mock-exams') {
      return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 space-y-8">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">Mock Exams &amp; Question Bank</h1>
          <p className="text-base leading-relaxed text-[#4B5563] dark:text-slate-300">
            Practice realistic chapter quizzes, track actual elapsed time, review explanations for missed items, and persist every completed attempt to your progress dashboard.
          </p>
          <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-3 text-sm text-[#4B5563] dark:text-slate-300">
            <p>• Every wrong answer can be added directly into your personal Mistake Vault for spaced review.</p>
            <p>• Scores are recorded only when you actually finish and submit a quiz—never pre-filled.</p>
            <p>• Generate custom chapter mock sets dynamically with the server-side Gemini endpoint.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href="/app/exams" onClick={(e) => { e.preventDefault(); onNavigate('/app/exams'); }} className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-sm font-semibold">
              Start Mock Exam <ArrowRight className="w-4 h-4" />
            </a>
            <a href="/app/question-bank" onClick={(e) => { e.preventDefault(); onNavigate('/app/question-bank'); }} className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-300 dark:border-white/20 text-sm font-semibold">
              Browse Question Bank
            </a>
          </div>
        </div>
      );
    }

    if (path === '/labs') {
      return (
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-4">
          <div className="max-w-3xl space-y-2 pb-2">
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">Interactive Science &amp; Math Labs</h1>
            <p className="text-sm sm:text-base text-[#4B5563] dark:text-slate-300">
              Try all three live browser simulations right here—Ohm’s Law, 3D Geometry Explorer, and Chemical Equation Balancer.
            </p>
          </div>
          <InteractiveExplorers onEarnXp={() => {}} />
        </div>
      );
    }

    if (path === '/for-parents') {
      return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 space-y-8">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">For Parents &amp; Guardians</h1>
          <p className="text-base leading-relaxed text-[#4B5563] dark:text-slate-300">
            Stay informed about real study habits without guessing or snooping. Gyanzy’s Parent Portal requires explicit student approval before any data is visible.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              ['Explicit Student Linking', 'Students share a 6-character code from their Settings page and approve each parent request individually.'],
              ['Real Progress Only', 'See actual completed mock exam scores, saved study session durations, and pending Mistake Vault subjects.'],
              ['Honest Focus Limits', 'Web browsers cannot block other mobile apps remotely. App-level blocking requires a separate native Android build.'],
              ['Private by Default', 'No parent can query or browse unlinked student accounts. Firestore rules block unauthorized reads server-side.'],
            ].map(([title, desc]) => (
              <div key={title} className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 space-y-1.5">
                <h2 className="font-display text-base font-bold">{title}</h2>
                <p className="text-xs text-[#6B7280] dark:text-slate-400 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
          <a href="/parent/dashboard" onClick={(e) => { e.preventDefault(); onNavigate('/parent/dashboard'); }} className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-sm font-semibold">
            Open Parent Portal <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      );
    }

    if (path === '/for-schools') {
      return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 space-y-8">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">For Teachers &amp; Schools</h1>
          <p className="text-base leading-relaxed text-[#4B5563] dark:text-slate-300">
            Manage classes, issue structured homework links, and keep tuition or school batches organized from the dedicated Teacher Portal.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              ['Class Creation & Join Codes', 'Create classes per grade band and subject with automatically generated unique join codes.'],
              ['Assignment Management', 'Draft homework or quiz instructions with target duration and due dates saved directly to Firestore.'],
              ['Shareable Practice Links', 'Copy clean links pointing to https://gyanzy.pages.dev for class groups or Viber/WhatsApp broadcasts.'],
              ['Teacher-Isolated Data', 'Firestore security rules ensure teachers can only read or modify classes and assignments they own.'],
            ].map(([title, desc]) => (
              <div key={title} className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 space-y-1.5">
                <h2 className="font-display text-base font-bold">{title}</h2>
                <p className="text-xs text-[#6B7280] dark:text-slate-400 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
          <a href="/teacher/dashboard" onClick={(e) => { e.preventDefault(); onNavigate('/teacher/dashboard'); }} className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-sm font-semibold">
            Open Teacher Portal <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      );
    }

    if (path === '/pricing') {
      return (
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 space-y-10">
          <div className="max-w-2xl space-y-2">
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">Pricing Plans</h1>
            <p className="text-base text-[#4B5563] dark:text-slate-300">
              Honest monthly plans proposed for Nepal families. Manual eSewa QR payment verification is live today. Automated Khalti and ConnectIPS checkout are unavailable until merchant credentials are connected.
            </p>
          </div>
          {renderPricingGrid()}
        </div>
      );
    }

    if (path === '/about') {
      return (
        <article className="max-w-4xl mx-auto px-4 sm:px-6 py-14 space-y-6">
          <nav aria-label="Breadcrumb" className="text-xs text-[#6B7280] dark:text-slate-400">
            <a href="/" onClick={(e) => { e.preventDefault(); onNavigate('/'); }} className="hover:underline">Home</a>
            <span aria-hidden="true" className="mx-2">/</span>
            <span className="text-[#111827] dark:text-white font-medium">About</span>
          </nav>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">About Gyanzy</h1>
          <p className="text-base leading-relaxed text-[#4B5563] dark:text-slate-300">
            Gyanzy is an independent educational technology platform built for Nepali students in Classes 1–12, their families, and teachers. It pairs hint-first AI tutoring in English and Nepali with study packs, mock exams, interactive browser labs, and privacy-first parent linking.
          </p>
          <section className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-3">
            <h2 className="font-display text-lg font-bold">Quick Summary</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <div>
                <dt className="text-xs text-[#6B7280] dark:text-slate-400">What Gyanzy is</dt>
                <dd className="font-medium text-[#111827] dark:text-white">Independent web-based AI learning platform</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7280] dark:text-slate-400">Primary audience</dt>
                <dd className="font-medium text-[#111827] dark:text-white">Students (Classes 1–12), parents, and teachers in Nepal</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7280] dark:text-slate-400">Supported languages</dt>
                <dd className="font-medium text-[#111827] dark:text-white">English and Nepali (Devanagari)</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7280] dark:text-slate-400">Affiliation</dt>
                <dd className="font-medium text-[#111827] dark:text-white">Independent (not affiliated with CDC or NEB)</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7280] dark:text-slate-400">Official website</dt>
                <dd className="font-medium text-[#111827] dark:text-white">https://gyanzy.pages.dev</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7280] dark:text-slate-400">Support contact</dt>
                <dd className="font-medium text-[#111827] dark:text-white">
                  <a href="/contact" onClick={(e) => { e.preventDefault(); onNavigate('/contact'); }} className="text-[#2563EB] dark:text-[#FBBF24] hover:underline">Contact form</a> · WhatsApp +977-9803800080
                </dd>
              </div>
            </dl>
          </section>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            {[
              ['Hint-First Learning', 'We guide students step-by-step instead of encouraging copy-paste homework answers.'],
              ['Zero Fabricated Data', 'Dashboards start at zero and reflect only real completed sessions, quizzes, and saved items.'],
              ['Student Safety', 'Private records are protected by owner-only Firestore rules; students create a 6-character code in Settings and approve each parent request.'],
              ['Transparent Status', 'Features that depend on external credentials or native mobile APIs are labeled honestly.'],
            ].map(([title, desc]) => (
              <div key={title} className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 space-y-1.5">
                <h2 className="font-display text-base font-bold">{title}</h2>
                <p className="text-xs leading-relaxed text-[#6B7280] dark:text-slate-400">{desc}</p>
              </div>
            ))}
          </div>
        </article>
      );
    }

    if (path === '/faq') {
      return (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 space-y-8">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">Frequently Asked Questions</h1>
            <p className="text-sm text-[#6B7280] dark:text-slate-400 mt-2">
              Direct answers about tutoring, privacy, parent linking, pricing, and platform limits.
            </p>
          </div>
          <FaqAccordion />
        </div>
      );
    }

    if (path === '/contact') {
      return (
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-14 space-y-6">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">Contact &amp; Support</h1>
            <p className="text-sm text-[#6B7280] dark:text-slate-400 mt-2">
              Reach out for technical support, billing verification, school partnerships, or data removal requests.
            </p>
          </div>
          <ContactForm />
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#6B7280] dark:text-slate-400">
            <span>Email alerts route to the platform owner for review.</span>
            <a
              href="https://wa.me/9779803800080?text=Namaste%20Gyanzy%2C%20I%20need%20help."
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#059669] dark:text-[#10B981] hover:underline"
            >
              WhatsApp: 9803800080
            </a>
          </div>
        </div>
      );
    }

    if (path === '/privacy') {
      return (
        <article className="max-w-3xl mx-auto px-4 sm:px-6 py-14 space-y-5 text-sm leading-relaxed text-[#374151] dark:text-slate-300">
          <nav aria-label="Breadcrumb" className="text-xs text-[#6B7280] dark:text-slate-400">
            <a href="/" onClick={(e) => { e.preventDefault(); onNavigate('/'); }} className="hover:underline">Home</a>
            <span aria-hidden="true" className="mx-2">/</span>
            <span className="text-[#111827] dark:text-white font-medium">Privacy Policy</span>
          </nav>
          <h1 className="font-display text-3xl font-extrabold text-[#111827] dark:text-white">Privacy Policy</h1>
          <p className="text-xs text-[#6B7280] dark:text-slate-400">Last updated: January 1, 2027</p>
          <p>Gyanzy collects only the data required to provide educational features: optional Firebase Authentication identity, private Firestore study records keyed to your user ID, saved mistakes, mock exam attempts, study session logs, and manual eSewa payment proof details if submitted.</p>
          <p>When you submit a homework question, photo, quiz request, or exam plan request, that input is sent through our server-side API to the configured AI provider strictly to generate the response. We do not sell personal information or run third-party advertising trackers.</p>
          <p><strong>Safety for Minors:</strong> User profiles are unreadable by other accounts. Parents can view a student’s progress only after submitting the student’s 6-character link code (created by the student in Settings) and receiving explicit approval.</p>
          <p><strong>Your Controls:</strong> Clear local storage or delete your Firebase account and cloud profile inside Settings, or contact us via <a href="/contact" onClick={(e) => { e.preventDefault(); onNavigate('/contact'); }} className="underline">Contact</a> or WhatsApp 9803800080.</p>
        </article>
      );
    }

    if (path === '/terms') {
      return (
        <article className="max-w-3xl mx-auto px-4 sm:px-6 py-14 space-y-5 text-sm leading-relaxed text-[#374151] dark:text-slate-300">
          <nav aria-label="Breadcrumb" className="text-xs text-[#6B7280] dark:text-slate-400">
            <a href="/" onClick={(e) => { e.preventDefault(); onNavigate('/'); }} className="hover:underline">Home</a>
            <span aria-hidden="true" className="mx-2">/</span>
            <span className="text-[#111827] dark:text-white font-medium">Terms of Service</span>
          </nav>
          <h1 className="font-display text-3xl font-extrabold text-[#111827] dark:text-white">Terms of Service</h1>
          <p className="text-xs text-[#6B7280] dark:text-slate-400">Last updated: January 1, 2027</p>
          <p>Gyanzy provides AI-assisted hints, sample quizzes, and interactive simulations for educational revision. AI outputs can contain mistakes; always confirm critical formulas and exam policies with your official textbook or teacher.</p>
          <p>You agree to use Gyanzy honestly for learning and revision, not to cheat on live exams, and not to submit unlawful or abusive content.</p>
          <p>Manual eSewa QR payment proofs are verified before paid plan status is activated. Duplicate transaction codes are rejected automatically. Features requiring external APIs or connectivity are provided as available without guaranteed exam scores or uninterrupted uptime.</p>
        </article>
      );
    }

    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <div className="font-mono text-5xl font-bold text-[#2563EB] dark:text-[#FBBF24]">404</div>
        <h1 className="font-display text-2xl font-bold">Page not found</h1>
        <p className="text-sm text-[#6B7280] dark:text-slate-400">
          The page you requested does not exist or may have moved.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button type="button" onClick={() => onNavigate('/')} className="px-5 py-2.5 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-sm font-semibold cursor-pointer">
            Go Home
          </button>
          <button type="button" onClick={() => onNavigate('/app/dashboard')} className="px-5 py-2.5 rounded-lg border border-slate-300 dark:border-white/20 text-sm font-semibold cursor-pointer">
            Open Workspace
          </button>
        </div>
      </div>
    );
  };

  return (
    <PublicShell
      path={path}
      theme={theme}
      onToggleTheme={onToggleTheme}
      onNavigate={onNavigate}
      isSignedIn={isSignedIn}
      userRole={userRole}
    >
      {renderContent()}
    </PublicShell>
  );
}
