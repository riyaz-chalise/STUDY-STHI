import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Loader2,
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

interface TeacherPortalPageProps {
  user: User | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (path: string) => void;
}

export function TeacherPortalPage({
  user,
  theme,
  onToggleTheme,
  onNavigate,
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
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-[#F8FAFC]">
      <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#0F162C]/95 backdrop-blur border-b border-slate-200 dark:border-white/10 px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button type="button" onClick={() => onNavigate('/')} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B7280] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white cursor-pointer">
            <ArrowLeft className="w-4 h-4" /> Home
          </button>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">/</span>
          <span className="font-display font-bold truncate">Teacher Portal</span>
        </div>
        <button type="button" onClick={onToggleTheme} aria-label="Toggle color theme" className="w-9 h-9 rounded-lg border border-slate-200 dark:border-white/15 inline-flex items-center justify-center cursor-pointer">
          {theme === 'night' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">Teacher Dashboard</h1>
          <p className="text-sm text-[#6B7280] dark:text-slate-400 mt-1">
            Create classes, manage homework assignments, and share study links stored privately under your teacher account.
          </p>
        </div>

        {!user ? (
          <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-10 text-center space-y-4">
            <School className="w-8 h-8 mx-auto text-[#2563EB] dark:text-[#FBBF24]" />
            <h2 className="font-display text-lg font-bold">Sign in as a teacher</h2>
            <p className="text-xs text-[#6B7280] dark:text-slate-400 max-w-md mx-auto">
              Classes and assignments are protected by teacher-only Firestore ownership rules.
            </p>
            <div className="flex justify-center gap-3">
              <button type="button" onClick={() => onNavigate('/login')} className="px-5 py-2.5 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-sm font-semibold cursor-pointer">Sign In</button>
              <button type="button" onClick={() => onNavigate('/signup')} className="px-5 py-2.5 rounded-lg border border-slate-300 dark:border-white/20 text-sm font-semibold cursor-pointer">Create Teacher Account</button>
            </div>
          </div>
        ) : !user.emailVerified ? (
          <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-8 text-center space-y-3">
            <h2 className="font-display text-lg font-bold">Verify your email to manage classes</h2>
            <button type="button" onClick={() => onNavigate('/verify-email')} className="px-4 py-2 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer">
              Open Verification Page
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Classes */}
            <div className="lg:col-span-4 space-y-4">
              <form onSubmit={(e) => void handleCreateClass(e)} className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 space-y-3">
                <h2 className="font-display text-sm font-bold">Create New Class</h2>
                <input
                  type="text"
                  required
                  placeholder="Class name (e.g., Grade 10 Section A)"
                  value={classTitle}
                  onChange={(e) => setClassTitle(e.target.value)}
                  className="w-full text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3 py-2"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Subject"
                    value={classSubject}
                    onChange={(e) => setClassSubject(e.target.value)}
                    className="text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3 py-2"
                  />
                  <select
                    value={classGrade}
                    onChange={(e) => setClassGrade(e.target.value as GradeBand)}
                    className="text-xs rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-2.5 py-2"
                  >
                    {(['1-5', '6-8', '9-10', '11-12'] as GradeBand[]).map((b) => (
                      <option key={b} value={b}>Class {b}</option>
                    ))}
                  </select>
                </div>
                <button type="submit" className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer">
                  <Plus className="w-4 h-4" /> Create Class
                </button>
              </form>

              {error && <div className="text-xs text-red-600 dark:text-red-400">{error}</div>}

              <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-4 space-y-2">
                <div className="text-xs font-semibold px-1">Your Classes ({classes.length})</div>
                {loading ? (
                  <div className="p-4 text-xs text-[#6B7280] flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" /> Loading…
                  </div>
                ) : classes.length === 0 ? (
                  <p className="text-xs text-[#6B7280] dark:text-slate-400 px-1 py-2">No classes created yet.</p>
                ) : (
                  classes.map((c) => (
                    <div
                      key={c.id}
                      className={`p-3 rounded-xl border flex items-start justify-between gap-2 ${
                        selectedClassId === c.id
                          ? 'bg-[#EFF6FF] dark:bg-[#1E294D] border-[#2563EB] dark:border-[#FBBF24]'
                          : 'border-slate-200/80 dark:border-white/10'
                      }`}
                    >
                      <button type="button" onClick={() => setSelectedClassId(c.id)} className="text-left min-w-0 flex-1 cursor-pointer">
                        <div className="text-sm font-semibold truncate">{c.title}</div>
                        <div className="text-xs text-[#6B7280] dark:text-slate-400">
                          {c.subject} · Class {c.gradeBand} · Code: <span className="font-mono font-semibold">{c.joinCode}</span>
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
                        className="p-1 text-slate-400 hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Right: Assignments */}
            <div className="lg:col-span-8 space-y-4">
              {!selectedClass ? (
                <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 p-12 text-center text-xs text-[#6B7280] dark:text-slate-400">
                  Create or select a class on the left to manage homework assignments.
                </div>
              ) : (
                <>
                  <form onSubmit={(e) => void handleCreateAssignment(e)} className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-base font-bold">
                        New Assignment · {selectedClass.title}
                      </h2>
                      <span className="font-mono text-xs text-[#6B7280] dark:text-slate-400">
                        Join Code: {selectedClass.joinCode}
                      </span>
                    </div>
                    <input
                      type="text"
                      required
                      placeholder="Assignment title (e.g., Ohm's Law practice problems)"
                      value={asgTitle}
                      onChange={(e) => setAsgTitle(e.target.value)}
                      className="w-full text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2"
                    />
                    <textarea
                      rows={2}
                      placeholder="Instructions for students (optional)"
                      value={asgInstructions}
                      onChange={(e) => setAsgInstructions(e.target.value)}
                      className="w-full text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2"
                    />
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 items-end">
                      <div>
                        <label className="block text-[11px] font-semibold mb-1">Due date</label>
                        <input type="date" value={asgDue} onChange={(e) => setAsgDue(e.target.value)} className="w-full text-xs rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-2.5 py-2" />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold mb-1">Target minutes</label>
                        <input type="number" min={5} max={180} value={asgMins} onChange={(e) => setAsgMins(Number(e.target.value))} className="w-full text-xs font-mono rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-2.5 py-2" />
                      </div>
                      <button type="submit" className="col-span-2 sm:col-span-1 py-2.5 rounded-lg bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer">
                        Assign Homework
                      </button>
                    </div>
                  </form>

                  <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-3">
                    <h3 className="font-display text-base font-bold">Assignments ({assignments.length})</h3>
                    {assignments.length === 0 ? (
                      <p className="text-xs text-[#6B7280] dark:text-slate-400">No assignments yet for this class.</p>
                    ) : (
                      <div className="divide-y divide-slate-100 dark:divide-white/5">
                        {assignments.map((a) => (
                          <div key={a.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="space-y-0.5 min-w-0">
                              <div className="text-sm font-semibold truncate">{a.title}</div>
                              <div className="text-xs text-[#6B7280] dark:text-slate-400">
                                Due {a.dueDate} · {a.minutes || 15} min
                              </div>
                              {a.instructions && <p className="text-xs text-[#4B5563] dark:text-slate-300 mt-1">{a.instructions}</p>}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => void handleCopyLink(a)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold cursor-pointer"
                              >
                                {copiedId === a.id ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5" />}
                                {copiedId === a.id ? 'Copied' : 'Copy Link'}
                              </button>
                              <button
                                type="button"
                                aria-label="Delete assignment"
                                onClick={() => {
                                  void deleteClassAssignment(selectedClass.id, a.id).then(() =>
                                    setAssignments((prev) => prev.filter((item) => item.id !== a.id)),
                                  );
                                }}
                                className="p-1.5 text-slate-400 hover:text-red-500 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
