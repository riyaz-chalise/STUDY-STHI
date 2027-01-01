import { useState } from 'react';
import { Check, Copy, Plus, School, Users, X } from 'lucide-react';

interface TeacherAssignment {
  id: string;
  title: string;
  grade: string;
  minutes: number;
  completedBy: number;
  totalStudents: number;
}

const INITIAL_ASSIGNMENTS: TeacherAssignment[] = [];

const CLASS_WEAK_SPOTS: { chapter: string; avg: number; status: string }[] = [];

interface TeacherPortalModalProps {
  open: boolean;
  onClose: () => void;
}

export function TeacherPortalModal({ open, onClose }: TeacherPortalModalProps) {
  const [assignments, setAssignments] = useState<TeacherAssignment[]>(INITIAL_ASSIGNMENTS);
  const [title, setTitle] = useState('');
  const [grade, setGrade] = useState('Class 10 A');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!open) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setAssignments((prev) => [
      {
        id: `ta-${Date.now()}`,
        title: title.trim(),
        grade,
        minutes: 10,
        completedBy: 0,
        totalStudents: 0,
      },
      ...prev,
    ]);
    setTitle('');
  };

  const handleCopyLink = async (a: TeacherAssignment) => {
    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : 'https://gyanzy.pages.dev';
      await navigator.clipboard.writeText(
        `${origin}/?hw=${encodeURIComponent(a.id)}&g=${encodeURIComponent(a.grade)}&t=${encodeURIComponent(a.title)}`,
      );
      setCopiedId(a.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="teacher-portal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 shadow-2xl space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#2563EB]/10 dark:bg-[#FBBF24]/15 text-[#2563EB] dark:text-[#FBBF24] flex items-center justify-center">
              <School className="w-5 h-5" />
            </div>
            <div>
              <h3 id="teacher-portal-title" className="font-display text-xl font-bold text-[#111827] dark:text-white">
                School &amp; Tuition Partner Portal
              </h3>
              <p className="text-xs text-[#6B7280] dark:text-slate-400">
                Create 10-minute homework share links for your classes.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close teacher portal"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Create new assignment */}
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="New 10-min homework (e.g. Ohm's Law Quiz)"
            className="sm:col-span-6 px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-white"
          />
          <select
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            className="sm:col-span-3 px-3 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-white"
          >
            <option>Class 8 B</option>
            <option>Class 9 A</option>
            <option>Class 10 A</option>
            <option>Class 12 Sci</option>
          </select>
          <button
            type="submit"
            className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Assign
          </button>
        </form>

        {/* Active assignments */}
        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-[#374151] dark:text-slate-200">
            Active Homework Links ({assignments.length})
          </div>
          {assignments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-white/15 py-7 px-4 text-center text-xs text-[#6B7280] dark:text-slate-400">
              No homework links created yet. Use the form above to generate a link for your class.
            </div>
          ) : (
            assignments.map((a) => (
              <div
                key={a.id}
                className="rounded-2xl bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200 dark:border-white/10 p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-semibold text-[#111827] dark:text-white">{a.title}</div>
                  <div className="text-xs text-[#6B7280] dark:text-slate-400 flex items-center gap-2 mt-0.5 tabular-nums">
                    <span>{a.grade}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3 h-3" /> {a.completedBy} submitted
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyLink(a)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-xs font-semibold text-[#111827] dark:text-white cursor-pointer"
                >
                  {copiedId === a.id ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedId === a.id ? 'Copied' : 'Copy Link'}
                </button>
              </div>
            ))
          )}
        </div>

        {/* Class-wide Weak Spot Summary */}
        <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-white/10">
          <div className="text-xs font-semibold text-[#374151] dark:text-slate-200">
            Class Weak Spot Summary
          </div>
          {CLASS_WEAK_SPOTS.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-white/15 py-6 px-4 text-center text-xs text-[#6B7280] dark:text-slate-400">
              No student submissions recorded yet. Weak chapter averages appear automatically once students complete assigned quizzes.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {CLASS_WEAK_SPOTS.map((spot) => (
                <div
                  key={spot.chapter}
                  className="rounded-xl p-3 border border-slate-200 dark:border-white/10 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-semibold text-[#111827] dark:text-white">{spot.chapter}</div>
                    <div
                      className={`text-[11px] font-medium ${
                        spot.avg < 70
                          ? 'text-[#B91C1C] dark:text-red-300'
                          : 'text-[#059669] dark:text-[#10B981]'
                      }`}
                    >
                      {spot.status}
                    </div>
                  </div>
                  <span className="font-mono font-bold tabular-nums text-[#111827] dark:text-white">
                    {spot.avg}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
