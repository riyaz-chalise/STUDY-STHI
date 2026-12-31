import { ShieldCheck, X } from 'lucide-react';

interface LegalModalProps {
  open: boolean;
  tab: 'privacy' | 'terms';
  onChangeTab: (tab: 'privacy' | 'terms') => void;
  onClose: () => void;
}

export function LegalModal({ open, tab, onChangeTab, onClose }: LegalModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#059669] dark:text-[#10B981]">
              <ShieldCheck className="w-4 h-4" /> Study Sathi Trust &amp; Policies
            </div>
            <h3
              id="legal-modal-title"
              className="font-display text-2xl font-bold text-[#111827] dark:text-white mt-0.5"
            >
              {tab === 'privacy' ? 'Privacy Policy & Data Protection' : 'Terms of Service'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal policy modal"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex gap-2 p-1 rounded-xl bg-slate-100 dark:bg-[#0B1021] text-xs font-semibold w-fit">
          <button
            type="button"
            onClick={() => onChangeTab('privacy')}
            className={`px-3.5 py-1.5 rounded-lg cursor-pointer ${
              tab === 'privacy'
                ? 'bg-white dark:bg-[#131A33] text-[#111827] dark:text-white shadow-xs'
                : 'text-[#6B7280] dark:text-slate-400'
            }`}
          >
            Privacy Policy
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('terms')}
            className={`px-3.5 py-1.5 rounded-lg cursor-pointer ${
              tab === 'terms'
                ? 'bg-white dark:bg-[#131A33] text-[#111827] dark:text-white shadow-xs'
                : 'text-[#6B7280] dark:text-slate-400'
            }`}
          >
            Terms of Service
          </button>
        </div>

        {tab === 'privacy' ? (
          <div className="space-y-3 text-xs sm:text-sm text-[#374151] dark:text-slate-200 leading-relaxed">
            <p className="text-xs text-[#6B7280] dark:text-slate-400">
              Last updated: December 31, 2026 · Official site: https://studysathi.pages.dev
            </p>
            <p>
              <strong>Student-First Privacy:</strong> Study Sathi collects only the minimum data needed to run tutoring, progress sync, and manual eSewa verification. We do not sell personal data or display third-party ads to students.
            </p>
            <p>
              <strong>What We Store:</strong> Guest study progress (XP, streaks, Focus Lock schedule, and theme) stays in your browser&apos;s local storage. If you choose to sign in via Firebase Authentication (Google, Facebook, or Email), your profile and learning settings sync privately to Cloud Firestore protected by owner-only access rules.
            </p>
            <p>
              <strong>AI Study Queries:</strong> Questions and textbook photos sent to Study Sathi&apos;s AI endpoints are processed server-side with `store: false` and are never exposed to other users. Avoid uploading IDs, phone numbers, or sensitive personal photos.
            </p>
            <p>
              <strong>Manual eSewa Verification:</strong> If you submit an eSewa QR payment proof, we store your email, selected plan, amount, unique transaction code, and optional receipt screenshot strictly for manual verification. Screenshots are accessible only to the password-protected admin view.
            </p>
            <p>
              <strong>Account &amp; Data Deletion:</strong> Signed-in users can permanently delete their Firebase account and synced profile directly inside <strong>Account Settings → Delete Account</strong>. For payment-record deletion requests, email{' '}
              <a href="mailto:riyazchalise2@gmail.com" className="font-semibold text-[#2563EB] dark:text-[#FBBF24] hover:underline">
                riyazchalise2@gmail.com
              </a>{' '}
              or message WhatsApp{' '}
              <a
                href="https://wa.me/9779803800080"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#059669] dark:text-[#10B981] hover:underline"
              >
                9803800080
              </a>
              .
            </p>
          </div>
        ) : (
          <div className="space-y-3 text-xs sm:text-sm text-[#374151] dark:text-slate-200 leading-relaxed">
            <p className="text-xs text-[#6B7280] dark:text-slate-400">
              Last updated: December 31, 2026 · Official site: https://studysathi.pages.dev
            </p>
            <p>
              <strong>Educational Use:</strong> Study Sathi provides hint-first tutoring, practice quizzes, and study planning aligned with Nepal CDC, BLE, SEE, and NEB topics. AI outputs may occasionally contain mistakes and should complement—not replace—teachers, textbooks, and official exam notices.
            </p>
            <p>
              <strong>Academic Integrity:</strong> Students agree to use Study Sathi to learn and practice honestly rather than to cheat on exams or graded assessments.
            </p>
            <p>
              <strong>Free Trial &amp; Paid Plans:</strong> New learners can start the 30-day free experience with no payment card required. Manual eSewa QR upgrades unlock Pro once the submitted transaction code is verified by the Study Sathi team. Reusing duplicate transaction codes is blocked automatically.
            </p>
            <p>
              <strong>Support &amp; Contact:</strong> Questions, billing inquiries, or feedback can be sent to WhatsApp{' '}
              <a
                href="https://wa.me/9779803800080"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#059669] dark:text-[#10B981] hover:underline"
              >
                9803800080
              </a>{' '}
              or{' '}
              <a href="mailto:riyazchalise2@gmail.com" className="font-semibold text-[#2563EB] dark:text-[#FBBF24] hover:underline">
                riyazchalise2@gmail.com
              </a>
              .
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
