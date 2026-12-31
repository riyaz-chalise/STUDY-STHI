import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  LogOut,
  Moon,
  Plus,
  School,
  Sun,
  Trash2,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  ClassAssignmentRecord,
  TeacherClassRecord,
  createClassAssignment,
  createTeacherClass,
  deleteClassAssignment,
  deleteTeacherClass,
  loadClassAssignments,
  loadTeacherClasses,
} from '../lib/firebase';
import { GradeBand, ThemeMode } from '../types/study';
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
  Select,
  SurfaceCard,
  Textarea,
} from './ui/DesignSystem';

interface TeacherPortalPageProps {
  user: User | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (path: string) => void;
  onSignOut?: () => void;
}

export function TeacherPortalPage({
  user,
  theme,
  onToggleTheme,
  onNavigate,
  onSignOut,
}: TeacherPortalPageProps) {
  const [classes, setClasses] = useState<TeacherClassRecord[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [assignments, setAssignments] = useState<ClassAssignmentRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const [classTitle, setClassTitle] = useState('');
  const [classSubject, setClassSubject] = useState('Mathematics');
  const [classGrade, setClassGrade] = useState<GradeBand>('9-10');

  const [asgTitle, setAsgTitle] = useState('');
  const [asgInstructions, setAsgInstructions] = useState('');
  const [asgDue, setAsgDue] = useState(() => new Date().toISOString().slice(0, 10));
  const [asgMins, setAsgMins] = useState(20);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refreshClasses = async () => {
    if (!user?.emailVerified) return;
    setLoading(true);
    try {
      const list = await loadTeacherClasses(user.uid);
      setClasses(list);
      if (list.length > 0 && !selectedClassId) {
        setSelectedClassId(list[0].id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refreshClasses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid, user?.emailVerified]);

  useEffect(() => {
    if (!selectedClassId) {
      setAssignments([]);
      return;
    }
    let active = true;
    void loadClassAssignments(selectedClassId).then((res) => {
      if (active) setAssignments(res);
    });
    return () => {
      active = false;
    };
  }, [selectedClassId]);

  const selectedClass = classes.find((c) => c.id === selectedClassId) || null;

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.emailVerified || !classTitle.trim()) return;
    setError(null);
    try {
      const created = await createTeacherClass(user.uid, classTitle, classSubject, classGrade);
      setClasses((prev) => [created, ...prev]);
      setSelectedClassId(created.id);
      setClassTitle('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create class.');
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.emailVerified || !selectedClass || !asgTitle.trim()) return;
    setError(null);
    try {
      const created = await createClassAssignment(user.uid, selectedClass.id, {
        title: asgTitle,
        subject: selectedClass.subject,
        instructions: asgInstructions,
        dueDate: asgDue,
        minutes: asgMins,
      });
      setAssignments((prev) => [created, ...prev]);
      setAsgTitle('');
      setAsgInstructions('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create assignment.');
    }
  };

  const handleCopyLink = async (a: ClassAssignmentRecord) => {
    const url = `https://studysathi.pages.dev/app/ai-tutor?assignment=${encodeURIComponent(a.id)}&topic=${encodeURIComponent(a.title)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(a.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard issue
    }
  };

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
              <BrandMark size="sm" subtitle="Teacher Portal" />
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
          eyebrow="Classroom Management"
          title="Teacher Dashboard"
          description="Create classes, manage homework assignments, and share study links stored privately under your teacher account."
        />

        {!user ? (
          <SurfaceCard padding="lg" className="text-center space-y-4">
            <div className="w-11 h-11 rounded-xl bg-[#EFF6FF] dark:bg-[#1E294D] text-[#2563EB] dark:text-[#FBBF24] mx-auto flex items-center justify-center">
              <School className="w-6 h-6" />
            </div>
            <h2 className="font-display text-lg font-bold">Sign in as a teacher</h2>
            <p className="text-xs text-[#6B7280] dark:text-slate-400 max-w-md mx-auto">
              Classes and assignments are protected by teacher-only Firestore ownership rules.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Button variant="primary" size="lg" onClick={() => onNavigate('/login')}>
                Sign In
              </Button>
              <Button variant="secondary" size="lg" onClick={() => onNavigate('/signup')}>
                Create Teacher Account
              </Button>
            </div>
          </SurfaceCard>
        ) : !user.emailVerified ? (
          <SurfaceCard padding="lg" className="text-center space-y-3">
            <h2 className="font-display text-lg font-bold">Verify your email to manage classes</h2>
            <p className="text-xs text-[#6B7280] dark:text-slate-400 max-w-md mx-auto">
              Firestore rules require a verified email before creating classes or issuing assignments.
            </p>
            <div className="pt-1 flex justify-center">
              <Button variant="primary" onClick={() => onNavigate('/verify-email')}>
                Open Verification Page
              </Button>
            </div>
          </SurfaceCard>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Classes */}
            <div className="lg:col-span-4 space-y-4">
              <SurfaceCard padding="md" className="space-y-3">
                <SectionHeader title="Create New Class" />
                <form onSubmit={(e) => void handleCreateClass(e)} className="space-y-3">
                  <div>
                    <FieldLabel htmlFor="teacher-class-name">Class name</FieldLabel>
                    <Input
                      id="teacher-class-name"
                      type="text"
                      required
                      placeholder="e.g., Grade 10 Section A"
                      value={classTitle}
                      onChange={(e) => setClassTitle(e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <FieldLabel htmlFor="teacher-class-subject">Subject</FieldLabel>
                      <Input
                        id="teacher-class-subject"
                        type="text"
                        required
                        placeholder="Subject"
                        value={classSubject}
                        onChange={(e) => setClassSubject(e.target.value)}
                      />
                    </div>
                    <div>
                      <FieldLabel htmlFor="teacher-class-grade">Class band</FieldLabel>
                      <Select
                        id="teacher-class-grade"
                        value={classGrade}
                        onChange={(e) => setClassGrade(e.target.value as GradeBand)}
                      >
                        {(['1-5', '6-8', '9-10', '11-12'] as GradeBand[]).map((b) => (
                          <option key={b} value={b}>Class {b}</option>
                        ))}
                      </Select>
                    </div>
                  </div>
                  <Button type="submit" variant="primary" className="w-full">
                    <Plus className="w-4 h-4" /> Create Class
                  </Button>
                </form>
              </SurfaceCard>

              {error && <NoticeBanner tone="danger">{error}</NoticeBanner>}

              <SurfaceCard padding="sm" className="space-y-2.5">
                <div className="px-1">
                  <SectionHeader title={`Your Classes (${classes.length})`} />
                </div>
                {loading ? (
                  <LoadingBlock label="Loading classes…" />
                ) : classes.length === 0 ? (
                  <p className="text-xs text-[#6B7280] dark:text-slate-400 px-1 py-2">
                    No classes created yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {classes.map((c) => (
                      <div
                        key={c.id}
                        className={`p-3 rounded-xl border flex items-start justify-between gap-2 transition-colors ${
                          selectedClassId === c.id
                            ? 'bg-[#EFF6FF] dark:bg-[#1E294D] border-[#2563EB] dark:border-[#FBBF24]'
                            : 'border-slate-200 dark:border-white/10'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedClassId(c.id)}
                          className="text-left min-w-0 flex-1 cursor-pointer"
                        >
                          <div className="text-sm font-semibold truncate">{c.title}</div>
                          <div className="text-xs text-[#6B7280] dark:text-slate-400">
                            {c.subject} · Class {c.gradeBand} · Code:{' '}
                            <span className="font-mono font-semibold">{c.joinCode}</span>
                          </div>
                        </button>
                        <button
                          type="button"
                          aria-label="Delete class"
                          onClick={() => {
                            void deleteTeacherClass(c.id).then(() => {
                              setClasses((prev) => prev.filter((item) => item.id !== c.id));
                              if (selectedClassId === c.id) setSelectedClassId(null);
                            });
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </SurfaceCard>
            </div>

            {/* Right: Assignments */}
            <div className="lg:col-span-8 space-y-4">
              {!selectedClass ? (
                <EmptyState
                  icon={School}
                  title="Select or create a class"
                  description="Choose a class from the left column to create homework assignments and share direct practice links."
                />
              ) : (
                <>
                  <SurfaceCard padding="md" className="space-y-4">
                    <SectionHeader
                      title={`New Assignment · ${selectedClass.title}`}
                      actions={
                        <span className="font-mono text-xs text-[#6B7280] dark:text-slate-400">
                          Join Code: <strong className="text-[#111827] dark:text-white">{selectedClass.joinCode}</strong>
                        </span>
                      }
                    />
                    <form onSubmit={(e) => void handleCreateAssignment(e)} className="space-y-3">
                      <div>
                        <FieldLabel htmlFor="teacher-asg-title">Assignment title</FieldLabel>
                        <Input
                          id="teacher-asg-title"
                          type="text"
                          required
                          placeholder="e.g., Ohm's Law practice problems"
                          value={asgTitle}
                          onChange={(e) => setAsgTitle(e.target.value)}
                        />
                      </div>
                      <div>
                        <FieldLabel htmlFor="teacher-asg-notes">Instructions (optional)</FieldLabel>
                        <Textarea
                          id="teacher-asg-notes"
                          rows={2}
                          placeholder="Short guidance for students"
                          value={asgInstructions}
                          onChange={(e) => setAsgInstructions(e.target.value)}
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                        <div>
                          <FieldLabel htmlFor="teacher-asg-due">Due date</FieldLabel>
                          <Input id="teacher-asg-due" type="date" value={asgDue} onChange={(e) => setAsgDue(e.target.value)} />
                        </div>
                        <div>
                          <FieldLabel htmlFor="teacher-asg-mins">Target minutes</FieldLabel>
                          <Input
                            id="teacher-asg-mins"
                            type="number"
                            min={5}
                            max={180}
                            value={asgMins}
                            onChange={(e) => setAsgMins(Number(e.target.value))}
                            className="font-mono"
                          />
                        </div>
                        <Button type="submit" variant="primary" size="lg" className="w-full">
                          Assign Homework
                        </Button>
                      </div>
                    </form>
                  </SurfaceCard>

                  <SurfaceCard padding="md" className="space-y-3">
                    <SectionHeader title={`Assignments (${assignments.length})`} />
                    {assignments.length === 0 ? (
                      <p className="text-xs text-[#6B7280] dark:text-slate-400">
                        No assignments yet for this class.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100 dark:divide-white/5">
                        {assignments.map((a) => (
                          <div key={a.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="space-y-0.5 min-w-0">
                              <div className="text-sm font-semibold truncate">{a.title}</div>
                              <div className="text-xs text-[#6B7280] dark:text-slate-400">
                                Due {a.dueDate} · {a.minutes || 15} min
                              </div>
                              {a.instructions && (
                                <p className="text-xs text-[#4B5563] dark:text-slate-300 mt-1">
                                  {a.instructions}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => void handleCopyLink(a)}
                              >
                                {copiedId === a.id ? (
                                  <Check className="w-3.5 h-3.5 text-[#059669]" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                                {copiedId === a.id ? 'Copied' : 'Copy Link'}
                              </Button>
                              <button
                                type="button"
                                aria-label="Delete assignment"
                                onClick={() => {
                                  void deleteClassAssignment(selectedClass.id, a.id).then(() =>
                                    setAssignments((prev) => prev.filter((item) => item.id !== a.id)),
                                  );
                                }}
                                className="p-2 rounded-[10px] text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </SurfaceCard>
                </>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
