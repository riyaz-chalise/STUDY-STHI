import { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Mail,
  Moon,
  Send,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { ThemeMode } from '../types/study';
import { BrandMark } from './BrandMark';

export type InfoPageKind = 'about' | 'faq' | 'contact' | 'privacy' | 'terms' | 'not-found';

interface InfoPagesProps {
  page: InfoPageKind;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (path: string) => void;
}

const FAQ_ITEMS = [
  {
    q: 'How does Study Sathi prevent students from copying homework answers?',
    a: 'Study Sathi follows a hint-first teaching method. Instead of handing out a raw answer immediately, the AI tutor explains the key formula or rule, provides step-by-step hints in English or Nepali, and asks a reflection question before letting the student reveal the final check answer.',
  },
  {
    q: 'Which classes and curricula are supported?',
    a: 'Study Sathi welcomes students worldwide for everyday homework, revision, quizzes, and concept coaching. Optional regional tracks are aligned around Nepal CDC school chapters, Class 8 BLE, Class 10 SEE, and Classes 11–12 NEB exam patterns.',
  },
  {
    q: 'How much does Study Sathi cost?',
    a: 'Every student can use the Free Forever plan (NPR 0, no credit card, no expiry) with configurable daily AI allowances. Optional paid tiers are Plus (NPR 299/month or NPR 2,990/year) and Premium (NPR 499/month or NPR 4,990/year). A School plan is planned for a future release.',
  },
  {
    q: 'Do I need an account to explore the dashboard?',
    a: 'No forced registration barrier blocks you. You can open the dashboard in local browser mode immediately, or sign in with Google or Email/Password to sync your progress, Mistake Vault, and verified quiz scores privately to Firebase Firestore.',
  },
  {
    q: 'What data does Study Sathi store and how can I delete it?',
    a: 'Local mode stores progress strictly in your browser storage (resettable anytime in Settings). Signed-in accounts store study progress, preferences, and Mistake Vault entries privately under your Firebase UID. You can request account or data removal anytime through the Contact form.',
  },
  {
    q: 'Does Study Sathi guarantee exam grades or rankings?',
    a: 'No. Study Sathi is an educational practice and tutoring tool designed to support consistent study habits and concept clarity. Actual exam performance depends on each student’s effort, school instruction, and official board exams.',
  },
];

export function InfoPages({ page, theme, onToggleTheme, onNavigate }: InfoPagesProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Contact form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('General Question');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactDone, setContactDone] = useState(false);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError(null);
    setSubmitting(true);
    try {
      const resp = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setContactError(data.error || 'Could not send your message right now.');
        return;
      }
      setContactDone(true);
      setName('');
      setEmail('');
      setMessage('');
    } catch {
      setContactError('Network error while sending message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-[#F8FAFC] flex flex-col">
      {/* Shared Public Header */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#0F162C]/90 backdrop-blur border-b border-slate-200 dark:border-white/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center cursor-pointer"
            >
              <BrandMark variant="horizontal" size="md" />
            </button>
          </div>

          <nav aria-label="Information pages" className="hidden md:flex items-center gap-5 text-xs font-semibold text-[#4B5563] dark:text-slate-300">
            {[
              { path: '/pricing', label: 'Pricing' },
              { path: '/brand', label: 'Brand' },
              { path: '/about', label: 'About' },
              { path: '/faq', label: 'FAQ' },
              { path: '/contact', label: 'Contact' },
              { path: '/privacy', label: 'Privacy' },
              { path: '/terms', label: 'Terms' },
            ].map((item) => (
              <button
                key={item.path}
                type="button"
                aria-current={page === item.path.slice(1) ? 'page' : undefined}
                onClick={() => onNavigate(item.path)}
                className={`cursor-pointer hover:text-[#111827] dark:hover:text-white ${
                  page === item.path.slice(1) ? 'text-[#2563EB] dark:text-[#FBBF24]' : ''
                }`}
              >
                {item.label}
              </button>
            ))}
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
            <button
              type="button"
              onClick={() => onNavigate('/login')}
              className="px-3.5 py-2 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              Sign In
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <nav aria-label="Breadcrumb" className="mb-6">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B7280] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Home
          </button>
        </nav>

        {page === 'about' && (
          <article className="space-y-6">
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
              About Study Sathi
            </h1>
            <p className="text-base leading-relaxed text-[#4B5563] dark:text-slate-300">
              Study Sathi is an independent, global-ready educational platform built for students everywhere—with optional regional tracks structured around Nepal CDC, BLE, SEE, and NEB curricula. Our goal is straightforward: make calm, hint-first revision accessible on everyday phones and laptops with a permanent Free Forever plan and zero ads.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {[
                {
                  title: 'Hint-First Tutoring',
                  desc: 'Students learn concepts and steps in English or Nepali (Devanagari) before checking the final answer.',
                },
                {
                  title: 'Nepal Curriculum Structure',
                  desc: 'Organized around CDC school chapters, Class 8 BLE, Class 10 SEE, and Classes 11–12 NEB exam patterns.',
                },
                {
                  title: 'Transparent Progress',
                  desc: 'Dashboards display only real user activity—starting at zero until students solve doubts, flashcards, or mock quizzes.',
                },
                {
                  title: 'Student-Safe Design',
                  desc: 'No third-party ad feeds, no public student email exposure, and strict owner-only database rules.',
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 space-y-1.5"
                >
                  <h2 className="font-display text-base font-bold">{card.title}</h2>
                  <p className="text-xs leading-relaxed text-[#6B7280] dark:text-slate-400">{card.desc}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-[#6B7280] dark:text-slate-400 pt-2">
              Note: Study Sathi is an independent study tool and is not officially affiliated with or endorsed by CDC, NEB, or the Government of Nepal.
            </p>
          </article>
        )}

        {page === 'faq' && (
          <article className="space-y-6">
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
                Frequently Asked Questions
              </h1>
              <p className="text-sm text-[#6B7280] dark:text-slate-400 mt-2">
                Direct answers about Study Sathi’s hint-first tutoring, curriculum coverage, pricing, and privacy.
              </p>
            </div>
            <div className="space-y-3">
              {FAQ_ITEMS.map((item, idx) => {
                const open = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? null : idx)}
                      aria-expanded={open}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left font-display text-sm sm:text-base font-bold cursor-pointer"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {open && (
                      <div className="px-5 pb-5 text-sm leading-relaxed text-[#4B5563] dark:text-slate-300 border-t border-slate-100 dark:border-white/5 pt-3">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </article>
        )}

        {page === 'contact' && (
          <article className="space-y-6 max-w-2xl">
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
                Contact &amp; Support
              </h1>
              <p className="text-sm text-[#6B7280] dark:text-slate-400 mt-2">
                Send feedback, report a bug, ask about school homework links, or request account data deletion.
              </p>
            </div>

            {contactDone ? (
              <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/30 p-6 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#059669] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h2 className="font-semibold text-sm text-emerald-900 dark:text-emerald-100">
                    Message received
                  </h2>
                  <p className="text-xs text-emerald-800 dark:text-emerald-200/90">
                    Thank you for writing to Study Sathi. Your message has been saved securely for review.
                  </p>
                  <button
                    type="button"
                    onClick={() => setContactDone(false)}
                    className="mt-2 text-xs font-semibold underline cursor-pointer"
                  >
                    Send another message
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={(e) => void handleContactSubmit(e)}
                className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-semibold mb-1">
                      Full Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full text-sm rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2.5"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="block text-xs font-semibold mb-1">
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      maxLength={160}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full text-sm rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2.5"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-subject" className="block text-xs font-semibold mb-1">
                    Topic
                  </label>
                  <select
                    id="contact-subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full text-sm rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2.5"
                  >
                    <option>General Question</option>
                    <option>Technical Support / Bug Report</option>
                    <option>Billing &amp; eSewa Verification</option>
                    <option>School / Teacher Inquiry</option>
                    <option>Data Privacy or Account Deletion Request</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="contact-msg" className="block text-xs font-semibold mb-1">
                    Message
                  </label>
                  <textarea
                    id="contact-msg"
                    rows={5}
                    required
                    minLength={10}
                    maxLength={2000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full text-sm rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2.5"
                  />
                </div>

                {contactError && (
                  <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 p-3 text-xs text-red-700 dark:text-red-300">
                    {contactError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021] text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  {submitting ? 'Sending…' : 'Send Message'}
                </button>
              </form>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#6B7280] dark:text-slate-400">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 shrink-0" />
                <span>Messages submitted above are validated and rate-limited server-side.</span>
              </div>
              <a
                href="https://wa.me/9779803800080?text=Namaste%20Study%20Sathi%2C%20I%20have%20a%20question."
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#059669] dark:text-[#10B981] hover:underline whitespace-nowrap"
              >
                WhatsApp Support: 9803800080
              </a>
            </div>
          </article>
        )}

        {page === 'privacy' && (
          <article className="space-y-5 max-w-3xl text-sm leading-relaxed text-[#374151] dark:text-slate-300">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#111827] dark:text-white">
              Privacy Policy
            </h1>
            <p className="text-xs text-[#6B7280] dark:text-slate-400">Last updated: December 30, 2026</p>
            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#111827] dark:text-white">1. Data We Collect</h2>
              <p>
                Study Sathi collects only the information needed to run the study workspace: optional account identity via Firebase Authentication (Google or Email/Password), study progress and preferences stored privately under your user ID in Firebase Firestore, Mistake Vault items you save, and manual eSewa payment proof details if you submit a billing upgrade request.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#111827] dark:text-white">2. AI Processing &amp; Third-Party Services</h2>
              <p>
                When you submit a homework doubt, handwritten answer photo, quiz request, podcast topic, or exam plan request, that input is sent through our server-side API to Google’s Gemini API solely to generate the requested educational response. Authentication and cloud storage are provided by Google Firebase. We do not sell personal data or run third-party advertising trackers.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#111827] dark:text-white">3. Student &amp; Child Safety</h2>
              <p>
                User profiles (`users/&#123;uid&#125;`) are private and unreadable by other users. Public leaderboard entries store only a display name, district, grade band, quiz score, and XP—never email addresses, phone numbers, or payment data. Younger students should use Study Sathi with parent or guardian awareness.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#111827] dark:text-white">4. Cookies &amp; Local Storage</h2>
              <p>
                Study Sathi uses essential browser `localStorage` for theme preference, grade band, privacy notice acknowledgment, and offline local study progress. We do not use advertising cookies.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#111827] dark:text-white">5. Your Controls &amp; Data Deletion</h2>
              <p>
                You can clear all browser-stored progress anytime inside <strong>Settings → Reset Local Progress</strong>. To request deletion of your Firebase account, Firestore documents, or submitted payment/contact records, send a message through the Contact page using the same email address.
              </p>
            </section>
          </article>
        )}

        {page === 'terms' && (
          <article className="space-y-5 max-w-3xl text-sm leading-relaxed text-[#374151] dark:text-slate-300">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#111827] dark:text-white">
              Terms of Service
            </h1>
            <p className="text-xs text-[#6B7280] dark:text-slate-400">Last updated: December 30, 2026</p>
            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#111827] dark:text-white">1. Educational Use &amp; Accuracy</h2>
              <p>
                Study Sathi provides AI-assisted study hints, sample quizzes, and rubric feedback aligned with general Nepal school curricula. AI-generated outputs can occasionally contain mistakes; always double-check critical definitions, formulas, and exam rules against your official textbook or teacher.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#111827] dark:text-white">2. Academic Integrity</h2>
              <p>
                You agree to use Study Sathi for genuine learning and revision, not to cheat on live exams or submit abusive, unlawful, or copyrighted third-party material you do not have rights to share.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#111827] dark:text-white">3. Accounts &amp; Manual Payments</h2>
              <p>
                You are responsible for maintaining access to your account credentials. Manual eSewa QR payment proofs are verified before paid plan status is activated. Duplicate transaction codes are automatically rejected.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#111827] dark:text-white">4. Cancellation, Downgrade &amp; Refunds</h2>
              <p>
                Paid renewals can be canceled anytime inside <strong>Settings → Plan &amp; Billing</strong>. Canceling stops renewal at the end of your current verified period and smoothly returns your account to Free Forever with all saved notes, flashcards, quiz history, and Mistake Vault data preserved. For duplicate or mistaken verified manual payments, submit a request through the Contact page within 7 days with your transaction code.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#111827] dark:text-white">5. Service Availability</h2>
              <p>
                Features that depend on external services (including AI tutoring and cloud sync) may be temporarily unavailable if API keys, quotas, or network connections are interrupted. The platform is provided “as is” without guarantees of specific grades or uninterrupted uptime.
              </p>
            </section>
          </article>
        )}

        {page === 'not-found' && (
          <div className="py-16 text-center space-y-4">
            <div className="font-mono text-5xl font-bold text-[#2563EB] dark:text-[#FBBF24]">404</div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">Page not found</h1>
            <p className="text-sm text-[#6B7280] dark:text-slate-400 max-w-md mx-auto">
              The page you requested does not exist or may have moved.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className="px-5 py-2.5 rounded-xl bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-sm font-semibold cursor-pointer"
              >
                Go Home
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/dashboard')}
                className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 text-sm font-semibold cursor-pointer"
              >
                Open Dashboard
              </button>
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 dark:border-white/10 py-8 px-4 sm:px-6 text-xs text-[#6B7280] dark:text-slate-400">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#059669]" />
            <span>Study Sathi · Honest, hint-first education platform</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => onNavigate('/pricing')} className="hover:underline cursor-pointer">Pricing</button>
            <button type="button" onClick={() => onNavigate('/brand')} className="hover:underline cursor-pointer">Brand</button>
            <button type="button" onClick={() => onNavigate('/about')} className="hover:underline cursor-pointer">About</button>
            <button type="button" onClick={() => onNavigate('/faq')} className="hover:underline cursor-pointer">FAQ</button>
            <button type="button" onClick={() => onNavigate('/contact')} className="hover:underline cursor-pointer">Contact</button>
            <button type="button" onClick={() => onNavigate('/privacy')} className="hover:underline cursor-pointer">Privacy</button>
            <button type="button" onClick={() => onNavigate('/terms')} className="hover:underline cursor-pointer">Terms</button>
            <a
              href="https://wa.me/9779803800080?text=Namaste%20Study%20Sathi%2C%20I%20have%20a%20question."
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#059669] dark:text-[#10B981] hover:underline whitespace-nowrap"
            >
              WhatsApp: 9803800080
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
