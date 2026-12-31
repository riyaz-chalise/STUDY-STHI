import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Clock,
  Globe,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { BrandAlert, BrandButton, BrandCard, SectionHeading } from './BrandPrimitives';
import { ThemeMode } from '../types/study';

export interface PlanLimits {
  aiMessagesPerDay: number;
  quizGenerationsPerDay: number;
  answerChecksPerDay: number;
  podcastsPerDay: number;
  examPlansPerDay: number;
  storageMb: number;
}

export interface ApiPlan {
  id: 'free' | 'plus' | 'premium' | 'school';
  name: string;
  tagline: string;
  bestFor: string;
  priceMonthlyNpr: number;
  priceYearlyNpr: number;
  currency: string;
  enabled: boolean;
  availableNow: boolean;
  recommended?: boolean;
  isFree?: boolean;
  badge?: string;
  features: string[];
  limits: PlanLimits;
}

interface PricingPageProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (path: string) => void;
  onStartFree: () => void;
  onSelectPaidPlan: (planId: string, billingCycle: 'monthly' | 'yearly', priceNpr: number, planName: string) => void;
}

const PRICING_FAQ = [
  {
    q: 'Is the Free Forever plan really free with no expiry?',
    a: 'Yes. Free Forever is NPR 0 with no credit card, no forced trial countdown, and no expiry date. When you reach a daily AI allowance, your notes, flashcards, quiz history, and Mistake Vault stay completely saved and your daily limits reset at 00:00 UTC.',
  },
  {
    q: 'Can students outside Nepal use Study Sathi?',
    a: 'Yes. Study Sathi welcomes learners anywhere in the world. The core AI Tutor, quiz builder, flashcards, answer checker, focus timer, and Mistake Vault work for any subject, with optional regional tracks for Nepal CDC, BLE, SEE, and NEB exams.',
  },
  {
    q: 'What happens if I hit a daily AI usage limit?',
    a: 'You receive a clear notice showing how many requests were used, your current plan allowance, and the exact UTC reset time. Nothing you saved is deleted, and you can continue reviewing existing flashcards, notes, and history while waiting for reset or choosing a higher plan.',
  },
  {
    q: 'How do upgrades, payments, and cancellations work right now?',
    a: 'Paid plans in Nepal currently support manual eSewa QR verification with duplicate transaction-code protection. International card checkout and automated Khalti/ConnectIPS billing are not live yet. You can cancel renewal anytime from Settings → Plan & Billing and keep paid access until the end of your current verified period.',
  },
  {
    q: 'When will the School plan be available?',
    a: 'The School plan is planned for a future release with teacher accounts, classroom groups, assignments, and shared resource libraries. It is not open for checkout today—schools interested in early discussions can reach us through the Contact page.',
  },
];

export function PricingPage({
  theme,
  onToggleTheme,
  onNavigate,
  onStartFree,
  onSelectPaidPlan,
}: PricingPageProps) {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [plans, setPlans] = useState<ApiPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const resp = await fetch('/api/plans');
        if (!resp.ok) throw new Error('Could not load plans.');
        const data = (await resp.json()) as { plans?: ApiPlan[] };
        if (active && Array.isArray(data.plans)) {
          setPlans(data.plans);
        }
      } catch {
        if (active) {
          setError('Live plan configuration could not be loaded from the server. Please refresh or try again shortly.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const availablePlans = plans.filter((p) => p.availableNow);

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
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="cursor-pointer"
          >
            <BrandMark variant="horizontal" size="md" />
          </button>

          <nav aria-label="Public navigation" className="hidden md:flex items-center gap-5 text-xs font-semibold text-[#4B5563] dark:text-slate-300">
            <button type="button" onClick={() => onNavigate('/pricing')} aria-current="page" className="text-[#2563EB] dark:text-[#FBBF24] cursor-pointer">
              Pricing
            </button>
            <button type="button" onClick={() => onNavigate('/brand')} className="hover:text-[#111827] dark:hover:text-white cursor-pointer">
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
            <BrandButton size="sm" onClick={onStartFree}>
              Start Free
            </BrandButton>
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-16">
        <div className="space-y-6 text-center max-w-3xl mx-auto">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B7280] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Home
          </button>

          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-[-0.04em] leading-[1.08] [text-wrap:balance]">
            Simple, honest pricing for students worldwide
          </h1>
          <p className="text-base sm:text-lg text-[#4B5563] dark:text-slate-300 leading-relaxed">
            Start free forever with no credit card and no forced trial. Upgrade only when you want higher daily AI capacity, more rubric checks, and expanded revision tools.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-[#4B5563] dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#FBBF24]" />
              Open to students globally
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
              Daily allowances reset 00:00 UTC
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
            <span>Saved work preserved when limits are reached</span>
          </div>

          <div className="inline-flex items-center p-1 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] border border-black/[0.06] dark:border-white/10">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                billingCycle === 'monthly'
                  ? 'bg-white dark:bg-[#FBBF24] text-[#111827] dark:text-[#0B1021] shadow-xs'
                  : 'text-[#4B5563] dark:text-slate-300'
              }`}
            >
              Monthly billing
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('yearly')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                billingCycle === 'yearly'
                  ? 'bg-white dark:bg-[#FBBF24] text-[#111827] dark:text-[#0B1021] shadow-xs'
                  : 'text-[#4B5563] dark:text-slate-300'
              }`}
            >
              Yearly billing · 2 months free
            </button>
          </div>
        </div>

        {error && <BrandAlert tone="error" title="Pricing unavailable">{error}</BrandAlert>}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-[420px] rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <section aria-label="Subscription plans" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
            {plans.map((plan) => {
              const price = billingCycle === 'yearly' ? plan.priceYearlyNpr : plan.priceMonthlyNpr;
              const monthlyEquivalent =
                billingCycle === 'yearly' && plan.priceYearlyNpr > 0
                  ? Math.round(plan.priceYearlyNpr / 12)
                  : plan.priceMonthlyNpr;
              const yearlySavings =
                plan.priceMonthlyNpr > 0 && plan.priceYearlyNpr > 0
                  ? Math.max(0, plan.priceMonthlyNpr * 12 - plan.priceYearlyNpr)
                  : 0;

              return (
                <div
                  key={plan.id}
                  className={`rounded-2xl p-6 flex flex-col border transition-colors ${
                    plan.recommended
                      ? 'bg-[#11141C] dark:bg-[#171E36] text-white border-[#2563EB] dark:border-[#FBBF24] shadow-lg'
                      : 'bg-white dark:bg-[#131A33] text-[#111827] dark:text-white border-slate-200 dark:border-white/10'
                  }`}
                >
                  <div className="space-y-2 mb-5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-xl font-bold">{plan.name}</h2>
                      {plan.badge && (
                        <span
                          className={`text-[11px] font-semibold ${
                            plan.recommended
                              ? 'text-[#60A5FA] dark:text-[#FBBF24]'
                              : plan.isFree
                                ? 'text-[#059669] dark:text-[#10B981]'
                                : 'text-[#6B7280] dark:text-slate-400'
                          }`}
                        >
                          {plan.badge}
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-xs leading-relaxed ${
                        plan.recommended ? 'text-slate-300' : 'text-[#6B7280] dark:text-slate-400'
                      }`}
                    >
                      {plan.tagline}
                    </p>
                  </div>

                  <div className="pb-5 mb-5 border-b border-current/10">
                    {!plan.availableNow ? (
                      <div>
                        <div className="font-display text-3xl font-extrabold tracking-tight">
                          Future Plan
                        </div>
                        <p className="text-xs text-[#6B7280] dark:text-slate-400 mt-1">
                          Not yet launched · institutional pricing TBD
                        </p>
                      </div>
                    ) : plan.isFree ? (
                      <div>
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-display text-4xl font-extrabold tabular-nums">
                            NPR 0
                          </span>
                          <span className="text-xs font-medium text-[#6B7280] dark:text-slate-400">
                            / forever
                          </span>
                        </div>
                        <p className="text-xs text-[#059669] dark:text-[#10B981] mt-1 font-medium">
                          No credit card · no forced trial
                        </p>
                      </div>
                    ) : (
                      <div>
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-display text-4xl font-extrabold tabular-nums">
                            NPR {price.toLocaleString()}
                          </span>
                          <span
                            className={`text-xs font-medium ${
                              plan.recommended ? 'text-slate-300' : 'text-[#6B7280] dark:text-slate-400'
                            }`}
                          >
                            /{billingCycle === 'yearly' ? 'year' : 'month'}
                          </span>
                        </div>
                        <p
                          className={`text-xs mt-1 tabular-nums ${
                            plan.recommended ? 'text-slate-300' : 'text-[#6B7280] dark:text-slate-400'
                          }`}
                        >
                          {billingCycle === 'yearly'
                            ? `Equals NPR ${monthlyEquivalent}/mo · saves NPR ${yearlySavings.toLocaleString()}/yr`
                            : `Or NPR ${plan.priceYearlyNpr.toLocaleString()}/yr (2 months free)`}
                        </p>
                      </div>
                    )}
                  </div>

                  <ul className="space-y-2.5 text-xs flex-1 mb-6">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            plan.recommended
                              ? 'text-[#60A5FA] dark:text-[#FBBF24]'
                              : plan.isFree
                                ? 'text-[#059669] dark:text-[#10B981]'
                                : 'text-[#2563EB] dark:text-[#FBBF24]'
                          }`}
                        />
                        <span className={plan.recommended ? 'text-slate-200' : 'text-[#374151] dark:text-slate-200'}>
                          {feat}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {plan.availableNow && (
                    <div
                      className={`text-[11px] font-mono tabular-nums mb-5 pt-3 border-t border-current/10 space-y-1 ${
                        plan.recommended ? 'text-slate-300' : 'text-[#6B7280] dark:text-slate-400'
                      }`}
                    >
                      <div className="flex justify-between">
                        <span>AI tutor / day</span>
                        <span>{plan.limits.aiMessagesPerDay}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Quizzes / day</span>
                        <span>{plan.limits.quizGenerationsPerDay}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Rubric checks / day</span>
                        <span>{plan.limits.answerChecksPerDay}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Cloud storage cap</span>
                        <span>{plan.limits.storageMb} MB</span>
                      </div>
                    </div>
                  )}

                  {!plan.availableNow ? (
                    <BrandButton
                      variant="secondary"
                      className="w-full"
                      onClick={() => onNavigate('/contact')}
                    >
                      Ask About Future Release
                    </BrandButton>
                  ) : plan.isFree ? (
                    <BrandButton
                      variant="primary"
                      className="w-full"
                      onClick={onStartFree}
                    >
                      Start Free Forever
                      <ArrowRight className="w-4 h-4" />
                    </BrandButton>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectPaidPlan(plan.id, billingCycle, price, plan.name)}
                      className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        plan.recommended
                          ? 'bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021]'
                          : 'bg-[#111827] hover:bg-[#1F2937] dark:bg-white dark:hover:bg-slate-100 text-white dark:text-[#0B1021]'
                      }`}
                    >
                      Choose {plan.name}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </section>
        )}

        {/* Side-by-side daily allowance comparison table */}
        {availablePlans.length > 0 && (
          <section className="space-y-6">
            <SectionHeading
              kicker="Live Allowance Table"
              title="Compare exact daily limits"
              description="All daily allowances are enforced server-side and reset automatically at 00:00 UTC. Plans and limits can be adjusted transparently by the Study Sathi admin configuration."
            />

            <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm min-w-[600px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-white/10 text-[#6B7280] dark:text-slate-400">
                    <th className="py-4 px-5 font-semibold">Capability</th>
                    {availablePlans.map((p) => (
                      <th key={p.id} className="py-4 px-5 font-display font-bold text-[#111827] dark:text-white">
                        {p.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5 tabular-nums">
                  {[
                    { label: 'AI Tutor questions per day', key: 'aiMessagesPerDay' as const, suffix: '' },
                    { label: 'Quiz generations per day', key: 'quizGenerationsPerDay' as const, suffix: '' },
                    { label: 'Handwritten answer rubric checks per day', key: 'answerChecksPerDay' as const, suffix: '' },
                    { label: 'Audio revision podcasts per day', key: 'podcastsPerDay' as const, suffix: '' },
                    { label: 'Structured exam roadmaps per day', key: 'examPlansPerDay' as const, suffix: '' },
                    { label: 'Planned cloud storage allowance', key: 'storageMb' as const, suffix: ' MB' },
                  ].map((row) => (
                    <tr key={row.key}>
                      <td className="py-3.5 px-5 text-[#374151] dark:text-slate-200 font-medium">
                        {row.label}
                      </td>
                      {availablePlans.map((p) => (
                        <td key={p.id} className="py-3.5 px-5 font-mono font-semibold text-[#111827] dark:text-white">
                          {p.limits[row.key]}{row.suffix}
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr>
                    <td className="py-3.5 px-5 text-[#374151] dark:text-slate-200 font-medium">
                      Saved data when limit is reached
                    </td>
                    {availablePlans.map((p) => (
                      <td key={p.id} className="py-3.5 px-5 font-semibold text-[#059669] dark:text-[#10B981]">
                        Always preserved
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Billing transparency */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <BrandCard className="space-y-2">
            <h2 className="font-display text-lg font-bold">Multi-currency ready, NPR live today</h2>
            <p className="text-sm text-[#4B5563] dark:text-slate-300 leading-relaxed">
              Prices are currently published in Nepalese Rupees (NPR) and paid upgrades run through verified manual eSewa QR submission. International card billing and automated wallet checkouts are planned next—no fake checkout flows are shown here.
            </p>
          </BrandCard>
          <BrandCard className="space-y-2">
            <h2 className="font-display text-lg font-bold">Clear cancellation &amp; refund policy</h2>
            <p className="text-sm text-[#4B5563] dark:text-slate-300 leading-relaxed">
              Cancel renewal anytime inside Settings → Plan &amp; Billing. When a verified paid period ends, your account returns smoothly to Free Forever with all saved notes, flashcards, and progress intact. Review our{' '}
              <button
                type="button"
                onClick={() => onNavigate('/terms')}
                className="underline font-semibold text-[#2563EB] dark:text-[#FBBF24] cursor-pointer"
              >
                Terms &amp; Refund Policy
              </button>
              .
            </p>
          </BrandCard>
        </section>

        {/* Pricing FAQ */}
        <section className="space-y-6 max-w-3xl mx-auto w-full">
          <SectionHeading
            align="center"
            kicker="Billing Questions"
            title="Straight answers on pricing"
          />
          <div className="space-y-3">
            {PRICING_FAQ.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left font-display text-sm sm:text-base font-bold cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-slate-400 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 pt-3 border-t border-slate-100 dark:border-white/5 text-sm leading-relaxed text-[#4B5563] dark:text-slate-300">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 dark:border-white/10 py-8 px-4 sm:px-6 text-xs text-[#6B7280] dark:text-slate-400">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#059669]" />
            <span>Study Sathi · Honest learning for students worldwide</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => onNavigate('/brand')} className="hover:underline cursor-pointer">Brand</button>
            <button type="button" onClick={() => onNavigate('/about')} className="hover:underline cursor-pointer">About</button>
            <button type="button" onClick={() => onNavigate('/faq')} className="hover:underline cursor-pointer">FAQ</button>
            <button type="button" onClick={() => onNavigate('/contact')} className="hover:underline cursor-pointer">Contact</button>
            <button type="button" onClick={() => onNavigate('/privacy')} className="hover:underline cursor-pointer">Privacy</button>
            <button type="button" onClick={() => onNavigate('/terms')} className="hover:underline cursor-pointer">Terms</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
