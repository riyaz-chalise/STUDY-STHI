import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Plus, X } from 'lucide-react';

export const ESEWA_ACCOUNT_NAME = 'Sarina Khanal';
export const ESEWA_PHONE_NUMBER = '9861711221';
export const ESEWA_QR_IMAGE =
  '/assets/aistudio/WhatsApp_Image_2026-11-13_at_02.46.49__1__03ff25e5.jpeg';

interface EsewaPaymentModalProps {
  open: boolean;
  planName: string;
  amountNpr: number;
  userEmail?: string | null;
  onBack: () => void;
  onClose: () => void;
  onSubmitted?: (email: string) => void;
}

export function EsewaPaymentModal({
  open,
  planName,
  amountNpr,
  userEmail,
  onBack,
  onClose,
  onSubmitted,
}: EsewaPaymentModalProps) {
  const [email, setEmail] = useState(userEmail || '');
  const [txCode, setTxCode] = useState('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string | undefined>(undefined);
  const [screenshotName, setScreenshotName] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setEmail((prev) => userEmail || prev);
      setError(null);
      setSubmitted(false);
    }
  }, [open, userEmail]);

  if (!open) return null;

  const formattedAmount = amountNpr.toLocaleString();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please select a JPG, PNG, or WebP screenshot.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError('Screenshot must be smaller than 4 MB.');
      return;
    }
    setError(null);
    setScreenshotName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setScreenshotDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim();
    const cleanCode = txCode.trim().toUpperCase().replace(/\s+/g, '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!/^[A-Z0-9_-]{3,32}$/.test(cleanCode)) {
      setError('Please enter your eSewa transaction code (e.g. 0H5AB).');
      return;
    }

    setSubmitting(true);
    try {
      const resp = await fetch('/api/payments/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_email: cleanEmail,
          plan_name: planName,
          amount_npr: amountNpr,
          transaction_code: cleanCode,
          screenshot_data_url: screenshotDataUrl,
        }),
      });
      const data = (await resp.json()) as { error?: string };
      if (!resp.ok) {
        setError(data.error || 'Could not submit payment verification. Please try again.');
        return;
      }
      setSubmitted(true);
      onSubmitted?.(cleanEmail);
    } catch {
      setError('Network error while submitting payment proof. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseReset = () => {
    setTxCode('');
    setScreenshotDataUrl(undefined);
    setScreenshotName(null);
    setError(null);
    setSubmitted(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Pay with eSewa"
      onClick={handleCloseReset}
    >
      <div
        className="w-full sm:max-w-md max-h-[95vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#F8F9FA] dark:bg-[#0D1328] border border-slate-200 dark:border-white/10 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Minimal Header: <- Back & circular X */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-[#F8F9FA]/95 dark:bg-[#0D1328]/95 backdrop-blur-xs border-b border-slate-200/70 dark:border-white/10">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#374151] dark:text-slate-200 hover:text-[#111827] dark:hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <button
            type="button"
            onClick={handleCloseReset}
            aria-label="Close eSewa payment"
            className="w-8 h-8 rounded-full bg-white dark:bg-white/10 border border-slate-200 dark:border-white/15 flex items-center justify-center text-[#374151] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/20 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6">
          {submitted ? (
            /* Confirmation State */
            <div className="py-10 px-2 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] flex items-center justify-center mx-auto">
                <Check className="w-7 h-7 stroke-[2.5]" />
              </div>
              <h3 className="font-display text-2xl font-bold text-[#111827] dark:text-white">
                Payment submitted
              </h3>
              <p className="text-sm text-[#4B5563] dark:text-slate-300 leading-relaxed max-w-xs mx-auto">
                Thanks! We&apos;re checking your Rs {formattedAmount} payment in eSewa. Pro unlocks
                automatically once it&apos;s approved, usually within a few hours. Your account menu
                will show Pro.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleCloseReset}
                  className="px-7 py-3 rounded-full bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-sm font-semibold cursor-pointer hover:opacity-90"
                >
                  Keep browsing
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Centered White Rounded QR Card */}
              <div className="rounded-3xl bg-white p-4 border border-slate-200 shadow-xs text-center max-w-[260px] mx-auto">
                <img
                  src={ESEWA_QR_IMAGE}
                  alt={`eSewa QR code for ${ESEWA_ACCOUNT_NAME} (${ESEWA_PHONE_NUMBER})`}
                  className="w-full rounded-2xl object-contain"
                />
                <div className="mt-3 flex items-center justify-center gap-1.5">
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#60BB46] text-white font-display font-extrabold text-xs">
                    e
                  </span>
                  <span className="font-display font-bold text-sm text-[#111827]">eSewa</span>
                </div>
                <div className="text-xs font-semibold text-[#111827] mt-0.5">
                  {ESEWA_ACCOUNT_NAME}
                </div>
                <div className="font-mono text-xs text-[#6B7280] tabular-nums">
                  {ESEWA_PHONE_NUMBER}
                </div>
              </div>

              {/* Payment Summary */}
              <div className="text-center space-y-1">
                <div className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#6B7280] dark:text-slate-400">
                  PAY WITH ESEWA
                </div>
                <div className="font-display text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] tabular-nums text-[#111827] dark:text-white">
                  Rs {formattedAmount}
                </div>
                <p className="text-xs text-[#4B5563] dark:text-slate-300">
                  {planName} &bull; to {ESEWA_ACCOUNT_NAME} ({ESEWA_PHONE_NUMBER})
                </p>
              </div>

              {/* Numbered Instructions (1–3 dark circular badges) */}
              <ol className="space-y-2.5 text-xs text-[#374151] dark:text-slate-200">
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span>Open eSewa and scan the QR code.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span>
                    Pay exactly Rs {formattedAmount}. In remarks, write the email you enter below.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <span>Copy the transaction code from your receipt and send it below.</span>
                </li>
              </ol>

              {/* Verification Form */}
              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  aria-label="Email address"
                  className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-sm text-[#111827] dark:text-white px-3.5 py-3 focus:outline-none focus:ring-2 focus:ring-[#111827] dark:focus:ring-[#FBBF24]"
                />

                <input
                  type="text"
                  required
                  value={txCode}
                  onChange={(e) => setTxCode(e.target.value.toUpperCase())}
                  placeholder="eSewa transaction code, e.g. 0H5AB"
                  aria-label="eSewa transaction code"
                  className="w-full font-mono uppercase rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-sm text-[#111827] dark:text-white px-3.5 py-3 focus:outline-none focus:ring-2 focus:ring-[#111827] dark:focus:ring-[#FBBF24]"
                />

                {/* Optional Screenshot Upload */}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="w-full rounded-xl border border-dashed border-slate-300 dark:border-white/20 bg-white dark:bg-[#131A33] px-3.5 py-3 flex items-center justify-center gap-2 text-xs font-medium text-[#374151] dark:text-slate-200 hover:border-[#111827] dark:hover:border-[#FBBF24] cursor-pointer"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    {screenshotName
                      ? `Attached: ${screenshotName}`
                      : 'Add payment screenshot (recommended)'}
                  </span>
                </button>

                {screenshotDataUrl && (
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-2">
                    <img
                      src={screenshotDataUrl}
                      alt="Payment screenshot preview"
                      className="h-12 w-12 rounded-lg object-cover"
                    />
                    <span className="text-[11px] text-[#059669] dark:text-[#10B981] font-medium flex-1 truncate">
                      Screenshot ready to send
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setScreenshotDataUrl(undefined);
                        setScreenshotName(null);
                      }}
                      className="text-[11px] text-[#6B7280] hover:text-[#EF4444] px-2 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                )}

                {error && (
                  <div className="rounded-xl bg-[#FEF2F2] dark:bg-[#3A1618] border border-[#FECACA] dark:border-[#EF4444]/30 px-3 py-2 text-xs text-[#991B1B] dark:text-[#FCA5A5]">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 px-5 rounded-full bg-[#111827] hover:bg-black dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021] text-sm font-semibold cursor-pointer disabled:opacity-60 transition-opacity"
                >
                  {submitting ? 'Submitting payment…' : "I've paid, unlock Pro"}
                </button>

                <p className="text-[11px] text-center text-[#6B7280] dark:text-slate-400 pt-0.5">
                  We check every payment in eSewa by hand, usually within a few hours.
                </p>
                <p className="text-[11px] text-center text-[#6B7280] dark:text-slate-400">
                  Need help?{' '}
                  <a
                    href="https://wa.me/9779803800080?text=Hi%20Study%20Sathi%2C%20I%20need%20help%20with%20my%20eSewa%20payment."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#059669] dark:text-[#10B981] hover:underline"
                  >
                    WhatsApp 9803800080
                  </a>
                </p>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
