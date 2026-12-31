import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Link2,
  Loader2,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
  Users,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  LinkRecord,
  deleteParentLink,
  loadLinkedStudentOverview,
  loadMyLinks,
  requestParentStudentLink,
} from '../lib/firebase';
import { ThemeMode } from '../types/study';

interface ParentPortalPageProps {
  user: User | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (path: string) => void;
  onOpenPlans: () => void;
}

export function ParentPortalPage({
  user,
  theme,
  onToggleTheme,
  onNavigate,
  onOpenPlans,
}: ParentPortalPageProps) {
  const [studentCode, setStudentCode] = useState('');
  const [links, setLinks] = useState<LinkRecord[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [studentData, setStudentData] = useState<{
    profile: Record<string, unknown> | null;
    attempts: Record<string, unknown>[];
    sessions: Record<string, unknown>[];
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyLink, setBusyLink] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadLinks = async () => {
    if (!user?.emailVerified) return;
    setLoading(true);
    try {
      const all = await loadMyLinks(user.uid);
      const mine = all.filter((l) => l.parentId === user.uid);
      setLinks(mine);
      const firstApproved = mine.find((l) => l.status === 'approved');
      if (firstApproved && !selectedStudentId) {
        setSelectedStudentId(firstApproved.studentId);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadLinks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid, user?.emailVerified]);

  useEffect(() => {
    if (!selectedStudentId) {
      setStudentData(null);
      return;
    }
    let active = true;
    void loadLinkedStudentOverview(selectedStudentId).then((res) => {
      if (active) setStudentData(res);
    });
    return () => {
      active = false;
    };
  }, [selectedStudentId]);

  const handleRequestLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.emailVerified) {
      setError('Sign in with a verified email address first.');
      return;
    }
    setBusyLink(true);
    setError(null);
    setNotice(null);
    try {
      const res = await requestParentStudentLink(user, studentCode);
      setNotice(`Link request sent to ${res.studentName}. Ask them to approve it under Student App → Settings.`);
      setStudentCode('');
      await loadLinks();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not request link.');
    } finally {
      setBusyLink(false);
    }
  };

  const approvedLinks = links.filter((l) => l.status === 'approved');
  const pendingLinks = links.filter((l) => l.status === 'pending' || l.status === 'rejected');

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-[#F8FAFC]">
      <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#0F162C]/95 backdrop-blur border-b border-slate-200 dark:border-white/10 px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button type="button" onClick={() => onNavigate('/')} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B7280] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white cursor-pointer">
            <ArrowLeft className="w-4 h-4" /> Home
          </button>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">/</span>
          <span className="font-display font-bold truncate">Parent Portal</span>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={onOpenPlans} className="px-3.5 py-2 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer whitespace-nowrap">
            Plans &amp; eSewa
          </button>
          <button type="button" onClick={onToggleTheme} aria-label="Toggle color theme" className="w-9 h-9 rounded-lg border border-slate-200 dark:border-white/15 inline-flex items-center justify-center cursor-pointer">
            {theme === 'night' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">Parent Dashboard</h1>
          <p className="text-sm text-[#6B7280] dark:text-slate-400 mt-1">
            View only real progress from student accounts that have explicitly approved your link request.
          </p>
        </div>

        <div className="rounded-xl bg-amber-50 dark:bg-[#2B2110] border border-amber-200 dark:border-amber-500/30 p-4 text-xs text-amber-900 dark:text-amber-100 leading-relaxed">
          <strong>Privacy &amp; device note:</strong> Parents cannot browse arbitrary students. Phone-level app blocking (YouTube/TikTok/games) cannot run inside a web browser and requires a separate native Android app.
        </div>

        {!user ? (
          <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-10 text-center space-y-4">
            <ShieldCheck className="w-8 h-8 mx-auto text-[#2563EB] dark:text-[#FBBF24]" />
            <h2 className="font-display text-lg font-bold">Sign in to link a student account</h2>
            <p className="text-xs text-[#6B7280] dark:text-slate-400 max-w-md mx-auto">
              Authorized parent access requires a verified Firebase account so Firestore rules can protect student privacy.
            </p>
            <div className="flex justify-center gap-3">
              <button type="button" onClick={() => onNavigate('/login')} className="px-5 py-2.5 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-sm font-semibold cursor-pointer">Sign In</button>
              <button type="button" onClick={() => onNavigate('/signup')} className="px-5 py-2.5 rounded-lg border border-slate-300 dark:border-white/20 text-sm font-semibold cursor-pointer">Create Parent Account</button>
            </div>
          </div>
        ) : !user.emailVerified ? (
          <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-8 text-center space-y-3">
            <h2 className="font-display text-lg font-bold">Verify your email to continue</h2>
            <p className="text-xs text-[#6B7280] dark:text-slate-400">
              Firestore rules require a verified email before requesting or reading linked student progress.
            </p>
            <button type="button" onClick={() => onNavigate('/verify-email')} className="px-4 py-2 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer">
              Go to Verification Page
            </button>
          </div>
        ) : (
          <>
            {/* Link student form */}
            <form onSubmit={(e) => void handleRequestLink(e)} className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-3">
              <h2 className="font-display text-base font-bold inline-flex items-center gap-2">
                <Link2 className="w-4 h-4 text-[#2563EB] dark:text-[#FBBF24]" />
                Link a Student Account
              </h2>
              <p className="text-xs text-[#6B7280] dark:text-slate-400">
                Ask the student to open <strong>Student App → Settings → Parent Account Linking</strong> and share their 6-character code.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  required
                  maxLength={8}
                  value={studentCode}
                  onChange={(e) => setStudentCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                  placeholder="Enter 6-character code"
                  className="flex-1 text-sm font-mono uppercase rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2.5"
                />
                <button type="submit" disabled={busyLink} className="px-5 py-2.5 rounded-lg bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer disabled:opacity-60">
                  {busyLink ? 'Sending…' : 'Send Link Request'}
                </button>
              </div>
              {error && <div className="text-xs text-red-600 dark:text-red-400">{error}</div>}
              {notice && (
                <div className="text-xs text-[#059669] dark:text-[#10B981] inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" /> {notice}
                </div>
              )}
            </form>

            {loading ? (
              <div className="p-8 text-center text-xs text-[#6B7280] flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading authorized links…
              </div>
            ) : approvedLinks.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 p-10 text-center space-y-2">
                <Users className="w-6 h-6 mx-auto text-[#9CA3AF]" />
                <div className="text-sm font-semibold">No approved students linked yet</div>
                <p className="text-xs text-[#6B7280] dark:text-slate-400">
                  Real progress reports appear here only after a student approves your link request.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex flex-wrap gap-2">
                  {approvedLinks.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => setSelectedStudentId(l.studentId)}
                      className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                        selectedStudentId === l.studentId
                          ? 'bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021]'
                          : 'bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/15'
                      }`}
                    >
                      {l.studentName || 'Student'} · Class {l.gradeBand || '—'}
                    </button>
                  ))}
                </div>

                {studentData?.profile && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      {[
                        ['Class Band', String(studentData.profile.gradeBand || '—')],
                        ['XP Earned', String(studentData.profile.xp ?? 0)],
                        ['Quizzes Completed', String(studentData.profile.completedQuizzes ?? 0)],
                        ['Doubts Solved', String(studentData.profile.doubtsSolved ?? 0)],
                      ].map(([label, val]) => (
                        <div key={label} className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
                          <div className="text-xs text-[#6B7280] dark:text-slate-400">{label}</div>
                          <div className="mt-2 font-mono tabular-nums text-2xl font-bold">{val}</div>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-3">
                        <h3 className="font-display text-base font-bold">Real Mock Exam Results</h3>
                        {studentData.attempts.length === 0 ? (
                          <p className="text-xs text-[#6B7280] dark:text-slate-400">No mock exams completed yet.</p>
                        ) : (
                          <div className="divide-y divide-slate-100 dark:divide-white/5">
                            {studentData.attempts.map((a, i) => (
                              <div key={String(a.id || i)} className="py-2.5 flex items-center justify-between text-xs">
                                <span>{String(a.topic || 'Quiz')}</span>
                                <span className="font-mono tabular-nums font-semibold">{String(a.scorePercent ?? 0)}%</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-3">
                        <h3 className="font-display text-base font-bold">Completed Focus Sessions</h3>
                        {studentData.sessions.length === 0 ? (
                          <p className="text-xs text-[#6B7280] dark:text-slate-400">No focus sessions saved yet.</p>
                        ) : (
                          <div className="divide-y divide-slate-100 dark:divide-white/5">
                            {studentData.sessions.map((s, i) => (
                              <div key={String(s.id || i)} className="py-2.5 flex items-center justify-between text-xs">
                                <span>{String(s.subject || 'Study')}</span>
                                <span className="font-mono tabular-nums">{String(s.durationMinutes ?? 0)} min</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {pendingLinks.length > 0 && (
              <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 space-y-2">
                <div className="text-xs font-semibold">Pending / Other Requests</div>
                {pendingLinks.map((l) => (
                  <div key={l.id} className="flex items-center justify-between text-xs py-1.5 border-t border-slate-100 dark:border-white/5">
                    <span>{l.studentName || 'Student'} · Status: {l.status}</span>
                    <button type="button" onClick={() => { void deleteParentLink(l.id).then(loadLinks); }} className="text-red-500 inline-flex items-center gap-1 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
