import { Check, Copy, MessageSquare, X } from 'lucide-react';
import { useState } from 'react';
import { ChildReportProfile } from '../types/study';

interface ParentReportModalProps {
  open: boolean;
  child: ChildReportProfile;
  onClose: () => void;
  onOpenTrial: () => void;
}

export function ParentReportModal({
  open,
  child,
  onClose,
  onOpenTrial,
}: ParentReportModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const messageText = `Namaste ${child.parentName}, here is ${child.name}’s Day-6 / Friday Study Sathi Report (${child.gradeLabel}):
• Hours studied: ${child.weeklyHours} hrs of ${child.goalHours} hrs goal
• Chapters completed: ${child.chaptersCompleted} / ${child.totalChapters}
• Average mock score: ${child.avgScore}%
• Weak chapter flagged: ${child.weakScore}% in ${child.weakSubject} (${child.weakChapter})
• Strongest subject: ${child.strongestSubject}

Unlock the rest of the term with eSewa, Khalti, or ConnectIPS.`;

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(messageText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#075E54] text-white">
          <div className="flex items-center gap-2.5">
            <MessageSquare className="w-5 h-5" />
            <div>
              <h3 id="report-modal-title" className="font-display text-sm font-bold">
                WhatsApp / Viber Parent Report Preview
              </h3>
              <p className="text-[11px] text-emerald-100">Delivered automatically every Friday · 5:00 PM</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report preview"
            className="p-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 bg-[#ECE5DD] dark:bg-[#0B1021]">
          <div className="rounded-2xl rounded-tl-sm bg-white dark:bg-[#16213E] p-4 shadow-sm text-sm text-[#111827] dark:text-slate-100 whitespace-pre-line leading-relaxed">
            {messageText}
            <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-white/10 flex items-center justify-between text-[11px] text-[#6B7280] dark:text-slate-400">
              <span>Sent via Study Sathi Parent Proof</span>
              <span className="font-mono">Friday 17:00 ✓✓</span>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#131A33] border-t border-slate-100 dark:border-white/10">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void copyText()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold text-[#111827] dark:text-white cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-[#059669]" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied' : 'Copy Report'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold text-[#111827] dark:text-white cursor-pointer"
            >
              Print / PDF
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenTrial();
            }}
            className="px-4 py-2 rounded-xl bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer"
          >
            Start Free Forever
          </button>
        </div>
      </div>
    </div>
  );
}
