import { useEffect, useState } from 'react';
import { ArrowRight, Check, ChevronDown, Globe, ShieldCheck, Sparkles } from 'lucide-react';
import type { ApiPlan } from './PricingPage';
import { BrandButton, SectionHeading } from './BrandPrimitives';

interface LandingPricingFaqProps {
  onStartFree: () => void;
  onViewPricing: () => void;
  onViewBrand: () => void;
}

const LANDING_FAQS = [
  {
    q: 'Who can join Study Sathi?',
    a: 'Any student worldwide can join Study Sathi. While we maintain dedicated regional tracks for Nepal CDC, BLE, SEE, and NEB exams, our hint-first AI Tutor, quizzes, flashcards, answer checker, focus timer, and Mistake Vault work across school and university subjects globally.',
  },
  {
    q: 'Is the Free Forever plan limited by a trial countdown?',
    a: 'No. Free Forever is NPR 0 with no credit card and no expiry date. Daily AI allowances reset automatically at 00:00 UTC, and everything you save stays available even when you reach a daily cap.',
  },
  {
    q: 'How does hint-first tutoring help students learn better?',
    a: 'Instead of returning a bare answer to copy, Study Sathi breaks the problem into core concepts, step-by-step hints in English or Nepali, and a quick check question before revealing the final check answer.',
  },
  {
    q: 'Do you show fake reviews, user counts, or leaderboards?',
    a: 'No. Dashboards start at zero for new learners, and the Sunday Mock League displays only real signed-in quiz submissions stored in Firestore.',
  },
];

export function LandingPricingFaq({
  onStartFree,
  onViewPricing,
  onViewBrand,
}: LandingPricingFaqProps) {
  const [plans, setPlans] = useState<ApiPlan[]>([]);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const resp = await fetch('/api/plans');
        if (!resp.ok) return;
        const data = (await resp.json()) as { plans?: ApiPlan[] };
        if (active && Array.isArray(data.plans)) setPlans(data.plans);
      } catch {
        // Silent fallback on landing preview
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-20 py-14 sm:py-20 px-4 sm:px-6 max-w-[1200px] mx-auto">
      {/* Global Learning Brand Pillars */}
      <section aria-labelledby="global-pillars-title" className="space-y-10">
        <SectionHeading
          align="center"
          kicker="Global Student Brand"
          title="Built for calm learning, open to every student"
          description="Study Sathi combines hint-first AI coaching, bilingual English & Nepali clarity, and distraction-free study tools without ads or inflated promises."
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              icon: Globe,
              title: 'Open globally, rooted locally',
              desc: 'Any student anywhere can study with our core workspace. Optional regional tracks support Nepal CDC, Class 8 BLE, Class 10 SEE, and NEB curricula.',
            },
            {
              icon: Sparkles,
              title: 'Understand before answering',
              desc: 'Hint-first tutoring guides reasoning step by step so students build real exam confidence instead of copying shortcuts.',
            },
            {
              icon: ShieldCheck,
              title: 'Zero fake metrics or ad feeds',
              desc: 'Real zero-start progress tracking, owner-only Firestore privacy rules, JSON data export, and transparent daily usage caps.',
            },
          ].map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-3"
              >
                <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-[#1E294D] text-[#2563EB] dark:text-[#FBBF24] inline-flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white">
                  {pillar.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#4B5563] dark:text-slate-300">
                  {pillar.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Free Forever & Transparent Plans Preview */}
      {plans.length > 0 && (
        <section id="pricing-preview" aria-labelledby="pricing-preview-title" className="space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <SectionHeading
              kicker="Transparent Pricing"
              title="Start Free Forever. Grow when ready."
              description="No credit card, no expiry date, and your saved notes stay intact if you hit a daily allowance."
            />
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <BrandButton variant="secondary" size="sm" onClick={onViewBrand}>
                Brand Kit
              </BrandButton>
              <BrandButton size="sm" onClick={onViewPricing}>
                Compare All Plans
                <ArrowRight className="w-4 h-4" />
              </BrandButton>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={`rounded-2xl p-5 flex flex-col border ${
                  plan.recommended
                    ? 'bg-[#11141C] dark:bg-[#171E36] text-white border-[#2563EB] dark:border-[#FBBF24]'
                    : 'bg-white dark:bg-[#131A33] text-[#111827] dark:text-white border-slate-200 dark:border-white/10'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <h3 className="font-display text-lg font-bold">{plan.name}</h3>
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

                <div className="my-3 tabular-nums">
                  {!plan.availableNow ? (
                    <div className="font-display text-2xl font-extrabold">Future Release</div>
                  ) : plan.isFree ? (
                    <div className="flex items-baseline gap-1">
                      <span className="font-display text-3xl font-extrabold">NPR 0</span>
                      <span className="text-xs text-[#6B7280] dark:text-slate-400">/ forever</span>
                    </div>
                  ) : (
                    <div className="flex items-baseline gap-1">
                      <span className="font-display text-3xl font-extrabold">
                        NPR {plan.priceMonthlyNpr}
                      </span>
                      <span
                        className={`text-xs ${
                          plan.recommended ? 'text-slate-300' : 'text-[#6B7280] dark:text-slate-400'
                        }`}
                      >
                        / month
                      </span>
                    </div>
                  )}
                </div>

                <ul className="space-y-2 text-xs flex-1 mb-5">
                  {plan.features.slice(0, 4).map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check
                        className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                          plan.recommended
                            ? 'text-[#60A5FA] dark:text-[#FBBF24]'
                            : 'text-[#059669] dark:text-[#10B981]'
                        }`}
                      />
                      <span className={plan.recommended ? 'text-slate-200' : 'text-[#374151] dark:text-slate-300'}>
                        {f}
                      </span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={plan.isFree ? onStartFree : onViewPricing}
                  className={`w-full py-2 px-3 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                    plan.recommended
                      ? 'bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021]'
                      : 'border border-slate-200 dark:border-white/15 hover:bg-slate-50 dark:hover:bg-white/5 text-[#111827] dark:text-white'
                  }`}
                >
                  {!plan.availableNow
                    ? 'Learn More'
                    : plan.isFree
                      ? 'Start Free Forever'
                      : `See ${plan.name} Details`}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* FAQ Accordion */}
      <section aria-labelledby="landing-faq-title" className="max-w-3xl mx-auto space-y-8">
        <SectionHeading
          align="center"
          kicker="FAQ"
          title="Questions students & families ask first"
        />

        <div className="space-y-3">
          {LANDING_FAQS.map((item, idx) => {
            const open = openFaq === idx;
            return (
              <div
                key={item.q}
                className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenFaq(open ? null : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left font-display text-sm sm:text-base font-bold text-[#111827] dark:text-white cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 text-slate-400 transition-transform ${
                      open ? 'rotate-180' : ''
                    }`}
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
      </section>
    </div>
  );
}
