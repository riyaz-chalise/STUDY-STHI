import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Link2,
  LogOut,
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
import {
  BrandMark,
  Button,
  EmptyState,
  FieldLabel,
  Input,
  LoadingBlock,
  NoticeBanner,
  PageHeader,
  SectionHeader,
  StatCard,
  SurfaceCard,
} from './ui/DesignSystem';

interface ParentPortalPageProps {
  user: User | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (path: string) => void;
  onOpenPlans: () => void;
  onSignOut?: () => void;
}

export function ParentPortalPage({
  user,
  theme,
  onToggleTheme,
  onNavigate,
  onOpenPlans,
  onSignOut,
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
    <div className="min-h-screen flex flex-col bg-[var(--ss-canvas)] text-[var(--ss-ink)]">
      <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#0F162C]/95 backdrop-blur border-b border-slate-200 dark:border-white/10">
        <div className="max-w-6xl h-full mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="shrink-0"
            >
              <BrandMark size="sm" subtitle="Parent Portal" />
            </a>
            <span aria-hidden="true" className="hidden sm:inline text-slate-300 dark:text-slate-600">
              /
            </span>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-[#6B7280] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Public Site
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {user?.email && (
              <span className="hidden md:inline text-xs text-[#6B7280] dark:text-slate-400 max-w-[180px] truncate">
                {user.email}
              </span>
            )}
            <Button variant="primary" size="sm" onClick={onOpenPlans}>
              Plans &amp; eSewa
            </Button>
            {user && onSignOut && (
              <Button variant="secondary" size="sm" onClick={onSignOut} aria-label="Sign out">
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </Button>
            )}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle color theme"
              className="w-9 h-9 rounded-[10px] border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] inline-flex items-center justify-center cursor-pointer"
            >
              {theme === 'night' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <PageHeader
          eyebrow="Family Visibility"
          title="Parent Dashboard"
          description="View only real progress from student accounts that have explicitly approved your link request."
        />

        <NoticeBanner tone="warning" title="Privacy & device note">
          Parents cannot browse arbitrary students. Phone-level app blocking (YouTube, TikTok, or games) cannot run inside a web browser and requires a separate native Android application.
        </NoticeBanner>

        {!user ? (
          <SurfaceCard padding="lg" className="text-center space-y-4">
            <div className="w-11 h-11 rounded-xl bg-[#EFF6FF] dark:bg-[#1E294D] text-[#2563EB] dark:text-[#FBBF24] mx-auto flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h2 className="font-display text-lg font-bold">Sign in to link a student account</h2>
            <p className="text-xs text-[#6B7280] dark:text-slate-400 max-w-md mx-auto">
              Authorized parent access requires a verified Firebase account so Firestore rules can protect student privacy.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Button variant="primary" size="lg" onClick={() => onNavigate('/login')}>
                Sign In
              </Button>
              <Button variant="secondary" size="lg" onClick={() => onNavigate('/signup')}>
                Create Parent Account
              </Button>
            </div>
          </SurfaceCard>
        ) : !user.emailVerified ? (
          <SurfaceCard padding="lg" className="text-center space-y-3">
            <h2 className="font-display text-lg font-bold">Verify your email to continue</h2>
            <p className="text-xs text-[#6B7280] dark:text-slate-400 max-w-md mx-auto">
              Firestore rules require a verified email before requesting or reading linked student progress.
            </p>
            <div className="pt-1 flex justify-center">
              <Button variant="primary" onClick={() => onNavigate('/verify-email')}>
                Go to Verification Page
              </Button>
            </div>
          </SurfaceCard>
        ) : (
          <>
            <SurfaceCard padding="md" className="space-y-4">
              <SectionHeader
                icon={Link2}
                title="Link a Student Account"
                description="Ask the student to open Student App → Settings → Parent Account Linking and share their 6-character code."
              />
              <form onSubmit={(e) => void handleRequestLink(e)} className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                <div className="flex-1">
                  <FieldLabel htmlFor="parent-student-code">Student link code</FieldLabel>
                  <Input
                    id="parent-student-code"
                    type="text"
                    required
                    maxLength={8}
                    value={studentCode}
                    onChange={(e) => setStudentCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                    placeholder="Enter 6-character code"
                    className="font-mono uppercase tracking-wider"
                  />
                </div>
                <Button type="submit" variant="primary" size="lg" loading={busyLink}>
                  {busyLink ? 'Sending…' : 'Send Link Request'}
                </Button>
              </form>
              {error && <NoticeBanner tone="danger">{error}</NoticeBanner>}
              {notice && (
                <NoticeBanner tone="success">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    {notice}
                  </span>
                </NoticeBanner>
              )}
            </SurfaceCard>

            {loading ? (
              <LoadingBlock label="Loading authorized links…" />
            ) : approvedLinks.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No approved students linked yet"
                description="Real progress reports appear here only after a student approves your link request in their settings."
              />
            ) : (
              <div className="space-y-6">
                <div className="flex flex-wrap gap-2">
                  {approvedLinks.map((l) => (
                    <Button
                      key={l.id}
                      variant={selectedStudentId === l.studentId ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => setSelectedStudentId(l.studentId)}
                    >
                      {l.studentName || 'Student'} · Class {l.gradeBand || '—'}
                    </Button>
                  ))}
                </div>

                {studentData?.profile && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      <StatCard label="Class Band" value={String(studentData.profile.gradeBand || '—')} />
                      <StatCard label="XP Earned" value={Number(studentData.profile.xp ?? 0).toLocaleString()} />
                      <StatCard label="Quizzes Completed" value={Number(studentData.profile.completedQuizzes ?? 0)} />
                      <StatCard label="Doubts Solved" value={Number(studentData.profile.doubtsSolved ?? 0)} />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <SurfaceCard padding="md" className="space-y-3">
                        <SectionHeader icon={ClipboardCheck} title="Real Mock Exam Results" />
                        {studentData.attempts.length === 0 ? (
                          <p className="text-xs text-[#6B7280] dark:text-slate-400">
                            No mock exams completed yet.
                          </p>
                        ) : (
                          <div className="divide-y divide-slate-100 dark:divide-white/5">
                            {studentData.attempts.map((a, i) => (
                              <div key={String(a.id || i)} className="py-2.5 flex items-center justify-between text-xs gap-2">
                                <span className="truncate">{String(a.topic || 'Quiz')}</span>
                                <span className="font-mono tabular-nums font-semibold text-[#111827] dark:text-white shrink-0">
                                  {String(a.scorePercent ?? 0)}%
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </SurfaceCard>

                      <SurfaceCard padding="md" className="space-y-3">
                        <SectionHeader icon={Clock} title="Completed Focus Sessions" />
                        {studentData.sessions.length === 0 ? (
                          <p className="text-xs text-[#6B7280] dark:text-slate-400">
                            No focus sessions saved yet.
                          </p>
                        ) : (
                          <div className="divide-y divide-slate-100 dark:divide-white/5">
                            {studentData.sessions.map((s, i) => (
                              <div key={String(s.id || i)} className="py-2.5 flex items-center justify-between text-xs gap-2">
                                <span className="truncate">{String(s.subject || 'Study')}</span>
                                <span className="font-mono tabular-nums shrink-0">
                                  {String(s.durationMinutes ?? 0)} min
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </SurfaceCard>
                    </div>
                  </div>
                )}
              </div>
            )}

            {pendingLinks.length > 0 && (
              <SurfaceCard padding="md" className="space-y-3">
                <SectionHeader title="Pending & Other Requests" />
                <div className="divide-y divide-slate-100 dark:divide-white/5">
                  {pendingLinks.map((l) => (
                    <div key={l.id} className="flex items-center justify-between text-xs py-2.5 gap-3">
                      <span className="min-w-0 truncate">
                        <strong className="text-[#111827] dark:text-white">{l.studentName || 'Student'}</strong>
                        <span className="text-[#6B7280] dark:text-slate-400 capitalize"> · {l.status}</span>
                      </span>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => {
                          void deleteParentLink(l.id).then(loadLinks);
                        }}
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </Button>
                    </div>
                  ))}
                </div>
              </SurfaceCard>
            )}
          </>
        )}
      </main>
    </div>
  );
}
