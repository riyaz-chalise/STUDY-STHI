import { useEffect, useState } from 'react';
import {
  BookMarked,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Layers,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Users,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { GradeBand, MistakeItem } from '../types/study';
import {
  LinkRecord,
  deleteParentLink,
  ensureStudentLinkCode,
  loadMyLinks,
  respondToParentLink,
} from '../lib/firebase';
import { FLASHCARDS_BY_GRADE } from '../data/phase2';
import {
  Button,
  EmptyState,
  FieldLabel,
  Input,
  NoticeBanner,
  PageHeader,
  SectionHeader,
  SegmentedTabs,
  Select,
  StatCard,
  SurfaceCard,
} from './ui/DesignSystem';

export interface LocalTask {
  id: string;
  title: string;
  subject: string;
  dueDate: string;
  completed: boolean;
}

export interface LocalFocusSession {
  id: string;
  subject: string;
  durationMinutes: number;
  completedAt: number;
}

// 1. Dedicated Flashcards Practice View (/app/flashcards)
export function FlashcardsPage({
  gradeBand,
  masteredIds,
  onMaster,
}: {
  gradeBand: GradeBand;
  masteredIds: string[];
  onMaster: (id: string, title: string) => void;
}) {
  const cards = FLASHCARDS_BY_GRADE[gradeBand] || [];
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    setIndex(0);
    setFlipped(false);
  }, [gradeBand]);

  const card = cards[index];
  if (!card) {
    return (
      <div className="max-w-3xl space-y-6">
        <PageHeader
          eyebrow={`Class ${gradeBand}`}
          title="Flashcards"
          description="Practice key formulas, definitions, and board exam traps."
        />
        <EmptyState
          icon={Layers}
          title={`No flashcards available for Class ${gradeBand} yet`}
          description="Switch to another class band in the top bar to review available decks."
        />
      </div>
    );
  }

  const isMastered = masteredIds.includes(card.id);
  const bandMasteredCount = masteredIds.filter((id) => cards.some((c) => c.id === id)).length;

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        eyebrow={`Class ${gradeBand} · Card ${index + 1} of ${cards.length}`}
        title="Flashcards"
        description={`${bandMasteredCount} of ${cards.length} mastered in this class band. Click the card to reveal the explanation and exam tip.`}
      />

      <button
        type="button"
        onClick={() => setFlipped((prev) => !prev)}
        className="w-full min-h-[260px] rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-6 sm:p-8 text-left flex flex-col justify-between gap-6 cursor-pointer hover:border-[#2563EB] dark:hover:border-[#FBBF24] transition-colors"
      >
        <div className="text-xs font-mono text-[#6B7280] dark:text-slate-400">
          {card.subject} · {flipped ? 'Explanation & Exam Tip' : 'Prompt — click to reveal'}
        </div>
        {flipped ? (
          <div className="space-y-3">
            <div className="font-display text-lg sm:text-xl font-bold leading-snug text-[#111827] dark:text-white">
              {card.backExplanation}
            </div>
            {card.nepaliTip && (
              <div className="text-sm text-[#4B5563] dark:text-slate-300">{card.nepaliTip}</div>
            )}
            {card.boardTrap && (
              <NoticeBanner tone="warning" title="Exam trap">
                {card.boardTrap}
              </NoticeBanner>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <div className="font-display text-xl sm:text-2xl font-bold leading-snug text-[#111827] dark:text-white">
              {card.frontTitle}
            </div>
            <div className="font-mono text-base sm:text-lg text-[#2563EB] dark:text-[#FBBF24]">
              {card.formulaOrTerm}
            </div>
          </div>
        )}
        <div className="text-xs text-[#2563EB] dark:text-[#FBBF24] font-semibold">
          {flipped ? 'Click to flip back' : 'Click to reveal answer'}
        </div>
      </button>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="md"
            disabled={index === 0}
            onClick={() => { setIndex((i) => Math.max(0, i - 1)); setFlipped(false); }}
          >
            Previous
          </Button>
          <Button
            variant="secondary"
            size="md"
            disabled={index >= cards.length - 1}
            onClick={() => { setIndex((i) => Math.min(cards.length - 1, i + 1)); setFlipped(false); }}
          >
            Next
          </Button>
        </div>

        <Button
          variant={isMastered ? 'success' : 'primary'}
          size="md"
          onClick={() => onMaster(card.id, `${card.subject}: ${card.frontTitle}`)}
        >
          <CheckCircle2 className="w-4 h-4" />
          {isMastered ? 'Mastered' : 'Mark Mastered'}
        </Button>
      </div>
    </div>
  );
}

// 2. Dedicated Mistake Vault View (/app/mistake-vault)
export function MistakeVaultPage({
  items,
  onAdd,
  onToggleMastered,
  onRemove,
}: {
  items: MistakeItem[];
  onAdd: (item: Omit<MistakeItem, 'id' | 'addedAt' | 'mastered'>) => void;
  onToggleMastered: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const [question, setQuestion] = useState('');
  const [correctAnswer, setCorrectAnswer] = useState('');
  const [subject, setSubject] = useState('Mathematics');
  const [explanation, setExplanation] = useState('');
  const [filter, setFilter] = useState<'all' | 'pending' | 'mastered'>('all');

  const pendingCount = items.filter((m) => !m.mastered).length;
  const masteredCount = items.length - pendingCount;
  const filtered = items.filter((m) =>
    filter === 'all' ? true : filter === 'mastered' ? m.mastered : !m.mastered,
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || !correctAnswer.trim()) return;
    onAdd({
      question: question.trim(),
      correctAnswer: correctAnswer.trim(),
      subject: subject.trim() || 'General',
      explanation: explanation.trim(),
      nextReviewLabel: 'Review soon',
    });
    setQuestion('');
    setCorrectAnswer('');
    setExplanation('');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        eyebrow="Spaced Review"
        title="Mistake Vault"
        description="Save real questions you missed, review corrections, and mark them mastered once you solve them cleanly."
      />

      <SurfaceCard padding="md" className="space-y-4">
        <SectionHeader title="Add a mistake to review" />
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <FieldLabel htmlFor="mv-question">Question or problem</FieldLabel>
              <Input
                id="mv-question"
                type="text"
                required
                placeholder="e.g., Factorize x² − 7x + 12"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="mv-subject">Subject</FieldLabel>
              <Input
                id="mv-subject"
                type="text"
                placeholder="Mathematics"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="mv-answer">Correct answer or formula</FieldLabel>
              <Input
                id="mv-answer"
                type="text"
                required
                placeholder="(x − 3)(x − 4)"
                value={correctAnswer}
                onChange={(e) => setCorrectAnswer(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="mv-note">Short note (optional)</FieldLabel>
              <Input
                id="mv-note"
                type="text"
                placeholder="Why it went wrong"
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
              />
            </div>
          </div>
          <Button type="submit" variant="primary" size="md">
            <Plus className="w-4 h-4" /> Save Mistake
          </Button>
        </form>
      </SurfaceCard>

      <SegmentedTabs
        ariaLabel="Filter mistakes"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'All', count: items.length },
          { value: 'pending', label: 'Needs Review', count: pendingCount },
          { value: 'mastered', label: 'Mastered', count: masteredCount },
        ]}
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={BookMarked}
          title="No mistakes in this view"
          description="Questions you miss during Mock Exams or save manually above will appear here for focused revision."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((m) => (
            <SurfaceCard key={m.id} padding="md" className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="text-xs text-[#6B7280] dark:text-slate-400">
                  {m.subject} · {m.mastered ? 'Mastered' : 'Needs Review'}
                </div>
                <div className="text-sm font-semibold text-[#111827] dark:text-white">{m.question}</div>
                <div className="text-xs text-[#059669] dark:text-[#10B981]">Answer: {m.correctAnswer}</div>
                {m.explanation && <div className="text-xs text-[#6B7280] dark:text-slate-400">{m.explanation}</div>}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {!m.mastered && (
                  <Button variant="success" size="sm" onClick={() => onToggleMastered(m.id)}>
                    Mark Mastered
                  </Button>
                )}
                <Button variant="danger" size="sm" onClick={() => onRemove(m.id)} aria-label="Remove mistake">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </SurfaceCard>
          ))}
        </div>
      )}
    </div>
  );
}

// 3. Dedicated Focus Timer View (/app/focus) — HONEST browser limits!
export function FocusTimerPage({
  sessions,
  onCompleteSession,
}: {
  sessions: LocalFocusSession[];
  onCompleteSession: (subject: string, durationMinutes: number) => void;
}) {
  const [subject, setSubject] = useState('Mathematics');
  const [targetMins, setTargetMins] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          onCompleteSession(subject, targetMins);
          return targetMins * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, subject, targetMins, onCompleteSession]);

  const elapsedMins = Math.max(1, Math.round((targetMins * 60 - secondsLeft) / 60));
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  const handleFinishNow = () => {
    setRunning(false);
    if (secondsLeft < targetMins * 60) {
      onCompleteSession(subject, elapsedMins);
    }
    setSecondsLeft(targetMins * 60);
  };

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Study Sessions"
        title="Focus Timer"
        description="Track real study duration. Completed sessions are saved to your progress history."
      />

      <NoticeBanner tone="warning" title="Honest browser limit">
        A web browser cannot remotely lock or block YouTube, TikTok, or games on your phone. Phone-level app blocking requires a separate native Android application.
      </NoticeBanner>

      <SurfaceCard padding="lg" className="text-center space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md mx-auto text-left">
          <div>
            <FieldLabel htmlFor="focus-subject">Subject</FieldLabel>
            <Input
              id="focus-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject"
            />
          </div>
          <div>
            <FieldLabel htmlFor="focus-duration">Session length</FieldLabel>
            <Select
              id="focus-duration"
              value={targetMins}
              disabled={running}
              onChange={(e) => {
                const m = Number(e.target.value);
                setTargetMins(m);
                setSecondsLeft(m * 60);
              }}
            >
              {[15, 25, 45, 60].map((m) => (
                <option key={m} value={m}>{m} minutes</option>
              ))}
            </Select>
          </div>
        </div>

        <div className="font-mono tabular-nums text-6xl sm:text-7xl font-bold tracking-tight text-[#111827] dark:text-white">
          {mm}:{ss}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button variant="primary" size="lg" onClick={() => setRunning((r) => !r)}>
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {running ? 'Pause' : 'Start'}
          </Button>
          <Button variant="secondary" size="lg" onClick={handleFinishNow}>
            <Check className="w-4 h-4" /> Finish &amp; Save
          </Button>
          <Button
            variant="tertiary"
            size="lg"
            onClick={() => { setRunning(false); setSecondsLeft(targetMins * 60); }}
          >
            <RotateCcw className="w-4 h-4" /> Reset
          </Button>
        </div>
      </SurfaceCard>

      <SurfaceCard padding="md" className="space-y-4">
        <SectionHeader
          icon={Clock}
          title={`Completed Sessions (${sessions.length})`}
          actions={
            <span className="font-mono text-xs text-[#6B7280] dark:text-slate-400">
              Total: {sessions.reduce((sum, s) => sum + s.durationMinutes, 0)} min
            </span>
          }
        />
        {sessions.length === 0 ? (
          <p className="text-xs text-[#6B7280] dark:text-slate-400">
            No focus sessions saved yet. Complete a timer sprint to log your first session.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-white/5">
            {sessions.slice(0, 10).map((s) => (
              <div key={s.id} className="py-2.5 flex items-center justify-between text-xs gap-3">
                <span className="font-semibold truncate">{s.subject}</span>
                <span className="font-mono tabular-nums text-[#6B7280] dark:text-slate-400 shrink-0">
                  {s.durationMinutes} min · {new Date(s.completedAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </SurfaceCard>
    </div>
  );
}

// 4. Dedicated Progress Page (/app/progress)
export function ProgressPage({
  xp,
  doubtsSolved,
  completedQuizzes,
  masteredFlashcardsCount,
  mistakeVault,
  sessions,
  quizHistory,
}: {
  xp: number;
  doubtsSolved: number;
  completedQuizzes: number;
  masteredFlashcardsCount: number;
  mistakeVault: MistakeItem[];
  sessions: LocalFocusSession[];
  quizHistory: { id: string; topic: string; scorePercent: number; timestamp: number }[];
}) {
  const totalMinutes = sessions.reduce((sum, s) => sum + s.durationMinutes, 0);
  const masteredMistakes = mistakeVault.filter((m) => m.mastered).length;
  const avgScore =
    quizHistory.length > 0
      ? Math.round(quizHistory.reduce((sum, q) => sum + q.scorePercent, 0) / quizHistory.length)
      : null;

  return (
    <div className="space-y-6 max-w-5xl">
      <PageHeader
        eyebrow="Activity Analytics"
        title="Learning Progress"
        description="Every figure below comes strictly from your actual completed activities — starting at zero."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Study Time" value={`${totalMinutes} min`} />
        <StatCard label="Mock Quizzes Taken" value={completedQuizzes} />
        <StatCard label="Average Quiz Score" value={avgScore === null ? '—' : `${avgScore}%`} />
        <StatCard label="Doubts Solved" value={doubtsSolved} hint={`${xp.toLocaleString()} total XP`} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <SurfaceCard padding="md" className="space-y-4">
          <SectionHeader title="Flashcards & Mistakes" />
          <div className="divide-y divide-slate-100 dark:divide-white/5 text-xs">
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-[#4B5563] dark:text-slate-300">Flashcards mastered</span>
              <strong className="font-mono tabular-nums text-sm">{masteredFlashcardsCount}</strong>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-[#4B5563] dark:text-slate-300">Mistakes saved</span>
              <strong className="font-mono tabular-nums text-sm">{mistakeVault.length}</strong>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-[#4B5563] dark:text-slate-300">Mistakes resolved</span>
              <strong className="font-mono tabular-nums text-sm text-[#059669] dark:text-[#10B981]">{masteredMistakes}</strong>
            </div>
          </div>
        </SurfaceCard>

        <SurfaceCard padding="md" className="space-y-4">
          <SectionHeader title="Recent Exam Scores" />
          {quizHistory.length === 0 ? (
            <p className="text-xs text-[#6B7280] dark:text-slate-400">
              No exam attempts recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {quizHistory.slice(-8).reverse().map((q) => (
                <div key={q.id} className="py-2.5 flex items-center justify-between text-xs gap-2">
                  <span className="truncate">{q.topic}</span>
                  <span className="font-mono tabular-nums font-semibold shrink-0">{q.scorePercent}%</span>
                </div>
              ))}
            </div>
          )}
        </SurfaceCard>
      </div>
    </div>
  );
}

// 5. Dedicated Study Calendar & Tasks Page (/app/calendar)
export function CalendarTasksPage({
  tasks,
  onAdd,
  onToggle,
  onDelete,
}: {
  tasks: LocalTask[];
  onAdd: (title: string, subject: string, dueDate: string) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Mathematics');
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().slice(0, 10));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAdd(title.trim(), subject.trim() || 'General', dueDate);
    setTitle('');
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        eyebrow="Study Planner"
        title="Study Calendar & Tasks"
        description="Plan homework deadlines and revision targets. Saved to your device and synced when signed in."
      />

      <SurfaceCard padding="md">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-5">
            <FieldLabel htmlFor="task-title">Task title</FieldLabel>
            <Input
              id="task-title"
              type="text"
              required
              placeholder="e.g., Revise Trigonometry identities"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="sm:col-span-3">
            <FieldLabel htmlFor="task-subject">Subject</FieldLabel>
            <Input
              id="task-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <FieldLabel htmlFor="task-due">Due date</FieldLabel>
            <Input
              id="task-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="text-xs px-2.5"
            />
          </div>
          <Button type="submit" variant="primary" size="lg" className="sm:col-span-2 w-full">
            Add
          </Button>
        </form>
      </SurfaceCard>

      {tasks.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No upcoming study tasks yet"
          description="Add a revision target or homework deadline above to track your daily plan."
        />
      ) : (
        <SurfaceCard padding="none" className="divide-y divide-slate-100 dark:divide-white/5 overflow-hidden">
          {tasks.map((t) => (
            <div key={t.id} className="p-4 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onToggle(t.id)}
                className="flex items-center gap-3 text-left min-w-0 cursor-pointer"
              >
                <span
                  className={`w-5 h-5 rounded-md border inline-flex items-center justify-center shrink-0 transition-colors ${
                    t.completed
                      ? 'bg-[#059669] border-[#059669] text-white'
                      : 'border-slate-300 dark:border-white/25'
                  }`}
                >
                  {t.completed && <Check className="w-3.5 h-3.5" />}
                </span>
                <div className="min-w-0">
                  <div className={`text-sm font-medium truncate ${t.completed ? 'line-through text-[#9CA3AF]' : ''}`}>
                    {t.title}
                  </div>
                  <div className="text-xs text-[#6B7280] dark:text-slate-400">
                    {t.subject} · Due {t.dueDate}
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => onDelete(t.id)}
                aria-label="Delete task"
                className="p-2 rounded-[10px] text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </SurfaceCard>
      )}
    </div>
  );
}

// 6. Parent Link Approval Card (embedded in /app/settings for verified students)
export function StudentParentLinkCard({
  user,
  gradeBand,
}: {
  user: User | null;
  gradeBand: GradeBand;
}) {
  const [code, setCode] = useState<string | null>(null);
  const [links, setLinks] = useState<LinkRecord[]>([]);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = async () => {
    if (!user?.emailVerified) return;
    const all = await loadMyLinks(user.uid);
    setLinks(all.filter((l) => l.studentId === user.uid));
  };

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid, user?.emailVerified]);

  const handleGenerate = async () => {
    if (!user?.emailVerified) {
      setError('Verify your email first to generate a parent linking code.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const next = await ensureStudentLinkCode(user, gradeBand);
      setCode(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create link code.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleRespond = async (linkId: string, status: 'approved' | 'rejected') => {
    await respondToParentLink(linkId, status);
    await refresh();
  };

  return (
    <SurfaceCard padding="md" className="space-y-4 max-w-4xl">
      <SectionHeader
        icon={Users}
        title="Parent Account Linking"
        description="Share your 6-character code with a parent. They can view your progress only after you approve the request."
        actions={
          <Button
            variant="primary"
            size="sm"
            loading={busy}
            disabled={!user?.emailVerified}
            onClick={() => void handleGenerate()}
          >
            {code ? 'Refresh Code' : 'Generate Link Code'}
          </Button>
        }
      />

      {!user?.emailVerified && (
        <NoticeBanner tone="info">
          Sign in with a verified email address to enable parent account linking.
        </NoticeBanner>
      )}

      {error && <NoticeBanner tone="danger">{error}</NoticeBanner>}

      {code && (
        <div className="flex items-center gap-3 p-3.5 rounded-xl bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200 dark:border-white/10">
          <span className="font-mono text-lg font-bold tracking-widest">{code}</span>
          <Button variant="tertiary" size="sm" onClick={() => void handleCopy()}>
            {copied ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
        </div>
      )}

      {links.length > 0 && (
        <div className="divide-y divide-slate-100 dark:divide-white/5 pt-1">
          {links.map((l) => (
            <div key={l.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-semibold">{l.parentName || 'Parent'}</span>
                <span className="text-[#6B7280] dark:text-slate-400 capitalize"> · {l.status}</span>
              </div>
              <div className="flex items-center gap-2">
                {l.status === 'pending' && (
                  <>
                    <Button variant="success" size="sm" onClick={() => void handleRespond(l.id, 'approved')}>
                      Approve
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => void handleRespond(l.id, 'rejected')}>
                      Reject
                    </Button>
                  </>
                )}
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    void deleteParentLink(l.id).then(refresh);
                  }}
                >
                  Remove
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </SurfaceCard>
  );
}
