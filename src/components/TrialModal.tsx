import { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import type { ApiPlan } from './PricingPage';

interface TrialModalProps {
  open: boolean;
  initialPlanId?: string;
  initialSibling?: boolean;
  onClose: () => void;
  onSelectPlan?: (planId: string) => void;
  onPayWithEsewa?: (planName: string, amountNpr: number) => void;
}

const FALLBACK_PLANS: ApiPlan[] = [
  {
    id: 'free',
    name: 'Free Forever',
    tagline: 'Core study workspace open to students worldwide.',
    bestFor: 'Any student globally',
    priceMonthlyNpr: 0,
    priceYearlyNpr: 0,
    currency: 'NPR',
    enabled: true,
    availableNow: true,
    isFree: true,
    badge: 'Forever Free',
    features: ['Hint-first AI Tutor', 'Quizzes & flashcards', 'Mistake Vault & export'],
    limits: {
      aiMessagesPerDay: 15,
      quizGenerationsPerDay: 5,
      answerChecksPerDay: 3,
      podcastsPerDay: 1,
      examPlansPerDay: 1,
      storageMb: 25,
    },
  },
  {
    id: 'plus',
    name: 'Plus',
    tagline: 'Higher daily AI capacity for active learners.',
    bestFor: 'Regular homework & mocks',
    priceMonthlyNpr: 299,
    priceYearlyNpr: 2990,
    currency: 'NPR',
    enabled: true,
    availableNow: true,
    recommended: true,
    badge: 'Recommended',
    features: ['Higher daily AI allowance', 'More rubric checks', 'Evening Focus Lock'],
    limits: {
      aiMessagesPerDay: 80,
      quizGenerationsPerDay: 25,
      answerChecksPerDay: 15,
      podcastsPerDay: 5,
      examPlansPerDay: 5,
      storageMb: 250,
    },
  },
  {
    id: 'premium',
    name: 'Premium',
    tagline: 'Maximum daily capacity for exam seasons.',
    bestFor: 'Intensive exam prep',
    priceMonthlyNpr: 499,
    priceYearlyNpr: 4990,
    currency: 'NPR',
    enabled: true,
    availableNow: true,
    features: ['Highest daily AI allowance', 'More audio podcasts', 'More 30-day exam plans'],
    limits: {
      aiMessagesPerDay: 250,
      quizGenerationsPerDay: 80,
      answerChecksPerDay: 50,
      podcastsPerDay: 15,
      examPlansPerDay: 15,
      storageMb: 1000,
    },
  },
];

export function TrialModal({
  open,
  initialPlanId = 'plus',
  initialSibling = false,
  onClose,
  onSelectPlan,
  onPayWithEsewa,
}: TrialModalProps) {
  const [plans, setPlans] = useState<ApiPlan[]>(FALLBACK_PLANS);
  const [planId, setPlanId] = useState(initialPlanId);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [sibling, setSibling] = useState(initialSibling);
  const [wallet, setWallet] = useState<'esewa' | 'khalti' | 'connectips'>('esewa');
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    setPlanId(initialPlanId === 'board-pro' ? 'plus' : initialPlanId);
    setSibling(initialSibling);
  }, [initialPlanId, initialSibling, open]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    void (async () => {
      try {
        const resp = await fetch('/api/plans');
        if (!resp.ok) return;
        const data = (await resp.json()) as { plans?: ApiPlan[] };
        if (active && Array.isArray(data.plans)) {
          const live = data.plans.filter((p) => p.availableNow);
          if (live.length > 0) setPlans(live);
        }
      } catch {
        // Keep fallback
      }
    })();
    return () => {
      active = false;
    };
  }, [open]);

  if (!open) return null;

  const selectedPlan = plans.find((p) => p.id === planId) ?? plans[0];
  const basePrice =
    billingCycle === 'yearly' ? selectedPlan.priceYearlyNpr : selectedPlan.priceMonthlyNpr;
  const price = selectedPlan.isFree
    ? 0
    : sibling
      ? Math.round(basePrice * 1.5)
      : basePrice;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSelectPlan?.(selectedPlan.id);
    if (!selectedPlan.isFree && wallet === 'esewa' && onPayWithEsewa) {
      const cycleLabel = billingCycle === 'yearly' ? 'Yearly' : 'Monthly';
      const displayPlan = `${selectedPlan.name} (${cycleLabel}${sibling ? ' + Sibling' : ''})`;
      onPayWithEsewa(displayPlan, price);
      return;
    }
    setConfirmed(true);
  };

  const resetAndClose = () => {
    setConfirmed(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="trial-modal-title"
      onClick={resetAndClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 shadow-2xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <p className="text-xs font-medium text-[#059669] dark:text-[#10B981]">
              {selectedPlan.isFree
                ? 'Free Forever · No Card, No Expiry'
                : 'Upgrade Plan · Verified eSewa QR Live Today'}
            </p>
            <h3
              id="trial-modal-title"
              className="font-display text-2xl font-bold text-[#111827] dark:text-white mt-0.5"
            >
              {confirmed ? `${selectedPlan.name} Selected` : 'Choose Your Study Plan'}
            </h3>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close plan modal"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {confirmed ? (
          <div className="space-y-4 text-center py-4">
            <div className="w-12 h-12 rounded-2xl bg-[#ECFDF5] dark:bg-[#0F2A24] text-[#059669] dark:text-[#10B981] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <p className="text-sm text-[#374151] dark:text-slate-200 leading-relaxed">
              {selectedPlan.isFree
                ? 'You are on Free Forever (NPR 0) with no card and no expiry date. Your daily AI allowances reset at 00:00 UTC and all saved work is preserved.'
                : `${wallet.toUpperCase()} automated checkout is not live yet. No charge was made today. Select eSewa QR to submit a verified payment proof instead.`}
            </p>
            <button
              type="button"
              onClick={resetAndClose}
              className="w-full py-2.5 px-4 rounded-xl bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-sm font-semibold cursor-pointer"
            >
              Back to Workspace
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {plans.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPlanId(p.id)}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    planId === p.id
                      ? 'border-[#2563EB] dark:border-[#FBBF24] bg-[#EFF6FF] dark:bg-[#1E294D]'
                      : 'border-slate-200 dark:border-white/10'
                  }`}
                >
                  <div className="text-xs font-bold text-[#111827] dark:text-white">{p.name}</div>
                  <div className="font-mono text-[11px] font-bold tabular-nums text-[#2563EB] dark:text-[#FBBF24] mt-1">
                    {p.isFree
                      ? 'NPR 0'
                      : `NPR ${(billingCycle === 'yearly' ? p.priceYearlyNpr : p.priceMonthlyNpr).toLocaleString()}`}
                  </div>
                </button>
              ))}
            </div>

            {selectedPlan.isFree ? (
              <div className="rounded-2xl bg-[#ECFDF5] dark:bg-[#064E3B]/35 border border-[#A7F3D0] dark:border-[#10B981]/30 p-3.5 text-xs text-[#065F46] dark:text-[#A7F3D0] leading-relaxed">
                <strong>No card, no expiry:</strong> Free Forever includes{' '}
                {selectedPlan.limits.aiMessagesPerDay} AI tutor questions,{' '}
                {selectedPlan.limits.quizGenerationsPerDay} quizzes, and{' '}
                {selectedPlan.limits.answerChecksPerDay} answer checks per day (resets 00:00 UTC).
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-[#0B1021] text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setBillingCycle('monthly')}
                    className={`py-2 rounded-lg cursor-pointer ${
                      billingCycle === 'monthly'
                        ? 'bg-white dark:bg-[#1E2749] text-[#111827] dark:text-white shadow-xs'
                        : 'text-[#6B7280] dark:text-slate-400'
                    }`}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingCycle('yearly')}
                    className={`py-2 rounded-lg cursor-pointer ${
                      billingCycle === 'yearly'
                        ? 'bg-white dark:bg-[#1E2749] text-[#111827] dark:text-white shadow-xs'
                        : 'text-[#6B7280] dark:text-slate-400'
                    }`}
                  >
                    Yearly · 2 mo free
                  </button>
                </div>

                <label className="flex items-center justify-between p-3 rounded-xl bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200 dark:border-white/10 text-xs font-medium text-[#111827] dark:text-slate-200 cursor-pointer">
                  <span>Include 2nd student (50% off additional seat)</span>
                  <input
                    type="checkbox"
                    checked={sibling}
                    onChange={(e) => setSibling(e.target.checked)}
                    className="w-4 h-4 accent-[#2563EB]"
                  />
                </label>

                <div className="rounded-xl bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200 dark:border-white/10 p-3 text-[11px] font-mono tabular-nums space-y-1 text-[#4B5563] dark:text-slate-300">
                  <div className="flex justify-between">
                    <span>AI Tutor / day</span>
                    <span>{selectedPlan.limits.aiMessagesPerDay}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Quiz generations / day</span>
                    <span>{selectedPlan.limits.quizGenerationsPerDay}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Rubric answer checks / day</span>
                    <span>{selectedPlan.limits.answerChecksPerDay}</span>
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-[#374151] dark:text-slate-200 mb-2">
                    Payment Method
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'esewa', label: 'eSewa QR (Live)' },
                        { id: 'khalti', label: 'Khalti (Soon)' },
                        { id: 'connectips', label: 'ConnectIPS (Soon)' },
                      ] as const
                    ).map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => setWallet(w.id)}
                        className={`py-2 px-1.5 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                          wallet === w.id
                            ? 'bg-[#111827] dark:bg-white text-white dark:text-[#0B1021] border-transparent'
                            : 'border-slate-200 dark:border-white/15 text-[#374151] dark:text-slate-300'
                        }`}
                      >
                        {w.label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021] text-sm font-semibold transition-colors cursor-pointer"
            >
              {selectedPlan.isFree
                ? 'Continue on Free Forever (NPR 0)'
                : wallet === 'esewa'
                  ? `Pay with eSewa QR (NPR ${price.toLocaleString()})`
                  : `Check ${wallet.toUpperCase()} Availability (NPR 0 today)`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
