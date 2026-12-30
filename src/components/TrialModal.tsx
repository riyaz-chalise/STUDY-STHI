import { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { PRICING_PLANS_PHASE2 } from '../data/phase2';

interface TrialModalProps {
  open: boolean;
  initialPlanId?: string;
  initialSibling?: boolean;
  onClose: () => void;
  onSelectPlan?: (planId: string) => void;
  onPayWithEsewa?: (planName: string, amountNpr: number) => void;
}

export function TrialModal({
  open,
  initialPlanId = 'board-pro',
  initialSibling = false,
  onClose,
  onSelectPlan,
  onPayWithEsewa,
}: TrialModalProps) {
  const [planId, setPlanId] = useState(initialPlanId);
  const [sibling, setSibling] = useState(initialSibling);
  const [wallet, setWallet] = useState<'esewa' | 'khalti' | 'connectips'>('esewa');
  const [phone, setPhone] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    setPlanId(initialPlanId);
    setSibling(initialSibling);
  }, [initialPlanId, initialSibling, open]);

  if (!open) return null;

  const selectedPlan =
    PRICING_PLANS_PHASE2.find((p) => p.id === planId) ?? PRICING_PLANS_PHASE2[2];
  const price = selectedPlan.isFree
    ? 0
    : sibling
      ? Math.round(selectedPlan.priceMonthly * 1.5)
      : selectedPlan.priceMonthly;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSelectPlan?.(selectedPlan.id);
    if (!selectedPlan.isFree && wallet === 'esewa' && onPayWithEsewa) {
      const displayPlan = sibling ? `${selectedPlan.name} (Sibling Bundle)` : selectedPlan.name;
      onPayWithEsewa(displayPlan, price);
      return;
    }
    setConfirmed(true);
  };

  const resetAndClose = () => {
    setConfirmed(false);
    setPhone('');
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
        className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <p className="text-xs font-medium text-[#059669] dark:text-[#10B981]">
              {selectedPlan.isFree
                ? '30-Day Free Start · Nothing Required Today'
                : 'Reserve Plan · eSewa / Khalti / ConnectIPS Coming Soon'}
            </p>
            <h3
              id="trial-modal-title"
              className="font-display text-2xl font-bold text-[#111827] dark:text-white mt-0.5"
            >
              {confirmed ? `${selectedPlan.name} Activated` : 'Choose Your Family Plan'}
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
                ? 'Your 30-Day Free Starter plan is active—no card, no eSewa, and no login needed. Enjoy every learning studio tool immediately.'
                : `Your ${selectedPlan.name} preference is saved with NPR 0 due today. Once live ${wallet.toUpperCase()} merchant checkout opens, you will be able to upgrade smoothly (NPR ${price.toLocaleString()}/month).`}
            </p>
            <button
              type="button"
              onClick={resetAndClose}
              className="w-full py-2.5 px-4 rounded-xl bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-sm font-semibold cursor-pointer"
            >
              Start Studying Now
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-2.5">
              {PRICING_PLANS_PHASE2.map((p) => (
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
                  <div className="font-mono text-xs font-bold tabular-nums text-[#2563EB] dark:text-[#FBBF24] mt-1">
                    {p.isFree ? 'NPR 0 / 30d' : `NPR ${p.priceMonthly} / mo`}
                  </div>
                </button>
              ))}
            </div>

            {selectedPlan.isFree ? (
              <div className="rounded-2xl bg-[#ECFDF5] dark:bg-[#064E3B]/35 border border-[#A7F3D0] dark:border-[#10B981]/30 p-3.5 text-xs text-[#065F46] dark:text-[#A7F3D0] leading-relaxed">
                <strong>Zero setup required:</strong> Start your 30-day free trial immediately—no credit card, no eSewa/Khalti, and no forced sign-up.
              </div>
            ) : (
              <>
                <label className="flex items-center justify-between p-3 rounded-xl bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200 dark:border-white/10 text-xs font-medium text-[#111827] dark:text-slate-200 cursor-pointer">
                  <span>Include 2nd child (Sibling 50% off)</span>
                  <input
                    type="checkbox"
                    checked={sibling}
                    onChange={(e) => setSibling(e.target.checked)}
                    className="w-4 h-4 accent-[#2563EB]"
                  />
                </label>

                <div>
                  <div className="text-xs font-semibold text-[#374151] dark:text-slate-200 mb-2">
                    Preferred Payment Method (Live billing coming soon)
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'esewa', label: 'eSewa' },
                        { id: 'khalti', label: 'Khalti' },
                        { id: 'connectips', label: 'ConnectIPS' },
                      ] as const
                    ).map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => setWallet(w.id)}
                        className={`py-2 px-2 rounded-xl border text-xs font-semibold cursor-pointer ${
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

            <div>
              <label
                htmlFor="parent-whatsapp-p2"
                className="block text-xs font-semibold text-[#374151] dark:text-slate-200 mb-1"
              >
                Parent WhatsApp / Viber Number{' '}
                <span className="font-normal text-[#6B7280] dark:text-slate-400">
                  ({selectedPlan.isFree || wallet === 'esewa' ? 'optional' : 'for receipt updates'})
                </span>
              </label>
              <input
                id="parent-whatsapp-p2"
                type="tel"
                required={!selectedPlan.isFree && wallet !== 'esewa'}
                placeholder="98XXXXXXXX (optional)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full font-mono text-sm rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-white px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021] text-sm font-semibold transition-colors cursor-pointer"
            >
              {selectedPlan.isFree
                ? 'Start 30-Day Free Trial (NPR 0)'
                : wallet === 'esewa'
                  ? `Pay with eSewa QR (Rs ${price.toLocaleString()})`
                  : `Reserve ${selectedPlan.name} (Rs ${price.toLocaleString()}/mo)`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
