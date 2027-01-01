import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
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
      <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-10 text-center text-sm text-[#6B7280] dark:text-slate-400">
        No flashcards available for Class {gradeBand} yet.
      </div>
    );
  }

  const isMastered = masteredIds.includes(card.id);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Flashcards · Class {gradeBand}</h1>
          <p className="text-xs text-[#6B7280] dark:text-slate-400 mt-1">
            Card {index + 1} of {cards.length} · {masteredIds.filter((id) => cards.some((c) => c.id === id)).length} mastered in this band
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setFlipped((prev) => !prev)}
        className="w-full min-h-[260px] rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-8 text-left flex flex-col justify-between gap-6 cursor-pointer hover:border-[#2563EB] dark:hover:border-[#FBBF24] transition-colors"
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
              <div className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 rounded-lg px-3 py-2">
                Exam trap: {card.boardTrap}
              </div>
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
          <button
            type="button"
            disabled={index === 0}
            onClick={() => { setIndex((i) => Math.max(0, i - 1)); setFlipped(false); }}
            className="px-4 py-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold cursor-pointer disabled:opacity-40"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={index >= cards.length - 1}
            onClick={() => { setIndex((i) => Math.min(cards.length - 1, i + 1)); setFlipped(false); }}
            className="px-4 py-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold cursor-pointer disabled:opacity-40"
          >
            Next
          </button>
        </div>

        <button
          type="button"
          onClick={() => onMaster(card.id, `${card.subject}: ${card.frontTitle}`)}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
            isMastered
              ? 'bg-[#ECFDF5] dark:bg-[#0F2A24] text-[#059669] dark:text-[#10B981] border border-[#A7F3D0] dark:border-[#10B981]/30'
              : 'bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021]'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          {isMastered ? 'Mastered' : 'Mark Mastered'}
        </button>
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
      <div>
        <h1 className="font-display text-2xl font-bold">Mistake Vault</h1>
        <p className="text-sm text-[#6B7280] dark:text-slate-400 mt-1">
          Save real questions you missed, review corrections, and mark them mastered once you solve them cleanly.
        </p>
      </div>

      <form onSubmit={handleCreate} className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 space-y-3">
        <div className="text-xs font-semibold">Add a mistake to review</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            placeholder="Question or problem"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            className="sm:col-span-2 text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2"
          />
          <input
            type="text"
            placeholder="Subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            placeholder="Correct answer or formula"
            value={correctAnswer}
            onChange={(e) => setCorrectAnswer(e.target.value)}
            className="text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2"
          />
          <input
            type="text"
            placeholder="Short note / why it went wrong (optional)"
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            className="text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2"
          />
        </div>
        <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer">
          <Plus className="w-4 h-4" /> Save Mistake
        </button>
      </form>

      <div className="flex items-center gap-2">
        {(['all', 'pending', 'mastered'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
              filter === tab
                ? 'bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021]'
                : 'border border-slate-200 dark:border-white/15 text-[#4B5563] dark:text-slate-300'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 p-10 text-center text-xs text-[#6B7280] dark:text-slate-400">
          No mistakes saved in this view yet.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((m) => (
            <div key={m.id} className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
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
                  <button type="button" onClick={() => onToggleMastered(m.id)} className="px-3 py-1.5 rounded-lg bg-[#059669] text-white text-xs font-semibold cursor-pointer">
                    Mark Mastered
                  </button>
                )}
                <button type="button" onClick={() => onRemove(m.id)} aria-label="Remove mistake" className="p-2 rounded-lg border border-slate-200 dark:border-white/15 text-red-500 cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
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
      <div>
        <h1 className="font-display text-2xl font-bold">Focus Timer</h1>
        <p className="text-sm text-[#6B7280] dark:text-slate-400 mt-1">
          Track real study duration. Completed sessions are saved to your progress history.
        </p>
      </div>

      <div className="rounded-xl bg-amber-50 dark:bg-[#2B2110] border border-amber-200 dark:border-amber-500/30 p-4 text-xs text-amber-900 dark:text-amber-100 leading-relaxed">
        <strong>Honest browser limit:</strong> A web browser cannot remotely lock or block YouTube, TikTok, or games on your phone. Phone-level app blocking requires a separate native Android application.
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-8 text-center space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md mx-auto">
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject"
            className="text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3 py-2"
          />
          <select
            value={targetMins}
            disabled={running}
            onChange={(e) => {
              const m = Number(e.target.value);
              setTargetMins(m);
              setSecondsLeft(m * 60);
            }}
            className="text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3 py-2"
          >
            {[15, 25, 45, 60].map((m) => (
              <option key={m} value={m}>{m} minutes</option>
            ))}
          </select>
        </div>

        <div className="font-mono tabular-nums text-6xl sm:text-7xl font-bold tracking-tight text-[#111827] dark:text-white">
          {mm}:{ss}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-sm font-semibold cursor-pointer"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {running ? 'Pause' : 'Start'}
          </button>
          <button
            type="button"
            onClick={handleFinishNow}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-white/20 text-sm font-semibold cursor-pointer"
          >
            <Check className="w-4 h-4" /> Finish &amp; Save
          </button>
          <button
            type="button"
            onClick={() => { setRunning(false); setSecondsLeft(targetMins * 60); }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-white/15 text-sm font-medium text-[#6B7280] dark:text-slate-400 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> Reset
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold inline-flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#2563EB] dark:text-[#FBBF24]" /> Completed Sessions ({sessions.length})
          </h2>
          <span className="font-mono text-xs text-[#6B7280] dark:text-slate-400">
            Total: {sessions.reduce((sum, s) => sum + s.durationMinutes, 0)} min
          </span>
        </div>
        {sessions.length === 0 ? (
          <p className="text-xs text-[#6B7280] dark:text-slate-400">No focus sessions saved yet. Complete a timer sprint to log your first session.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-white/5">
            {sessions.slice(0, 10).map((s) => (
              <div key={s.id} className="py-2.5 flex items-center justify-between text-xs">
                <span className="font-semibold">{s.subject}</span>
                <span className="font-mono tabular-nums text-[#6B7280] dark:text-slate-400">
                  {s.durationMinutes} min · {new Date(s.completedAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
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
      <div>
        <h1 className="font-display text-2xl font-bold">Learning Progress</h1>
        <p className="text-sm text-[#6B7280] dark:text-slate-400 mt-1">
          Every figure below comes strictly from your actual completed activities—starting at zero.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          ['Total Study Time', `${totalMinutes} min`],
          ['Mock Quizzes Taken', String(completedQuizzes)],
          ['Average Quiz Score', avgScore === null ? '—' : `${avgScore}%`],
          ['Doubts / XP', `${doubtsSolved} · ${xp} XP`],
        ].map(([label, val]) => (
          <div key={label} className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
            <div className="text-xs text-[#6B7280] dark:text-slate-400">{label}</div>
            <div className="mt-2 font-mono tabular-nums text-2xl font-bold">{val}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-3">
          <h2 className="font-display text-base font-bold">Flashcards &amp; Mistakes</h2>
          <div className="text-xs text-[#4B5563] dark:text-slate-300 space-y-1.5">
            <div>Flashcards mastered: <strong className="font-mono">{masteredFlashcardsCount}</strong></div>
            <div>Mistakes saved: <strong className="font-mono">{mistakeVault.length}</strong></div>
            <div>Mistakes resolved: <strong className="font-mono">{masteredMistakes}</strong></div>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-3">
          <h2 className="font-display text-base font-bold">Recent Exam Scores</h2>
          {quizHistory.length === 0 ? (
            <p className="text-xs text-[#6B7280] dark:text-slate-400">No exam attempts recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {quizHistory.slice(-8).reverse().map((q) => (
                <div key={q.id} className="py-2 flex items-center justify-between text-xs">
                  <span className="truncate pr-2">{q.topic}</span>
                  <span className="font-mono tabular-nums font-semibold">{q.scorePercent}%</span>
                </div>
              ))}
            </div>
          )}
        </div>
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
      <div>
        <h1 className="font-display text-2xl font-bold">Study Calendar &amp; Tasks</h1>
        <p className="text-sm text-[#6B7280] dark:text-slate-400 mt-1">
          Plan homework deadlines and revision targets. Saved to your device and synced when signed in.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
        <div className="sm:col-span-5">
          <label className="block text-xs font-semibold mb-1">Task title</label>
          <input
            type="text"
            required
            placeholder="e.g., Revise Trigonometry identities"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3 py-2"
          />
        </div>
        <div className="sm:col-span-3">
          <label className="block text-xs font-semibold mb-1">Subject</label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3 py-2"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold mb-1">Due date</label>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full text-xs rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-2.5 py-2.5"
          />
        </div>
        <button type="submit" className="sm:col-span-2 py-2.5 px-3 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer">
          Add
        </button>
      </form>

      {tasks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 p-10 text-center text-xs text-[#6B7280] dark:text-slate-400">
          No upcoming study tasks yet.
        </div>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 divide-y divide-slate-100 dark:divide-white/5">
          {tasks.map((t) => (
            <div key={t.id} className="p-4 flex items-center justify-between gap-3">
              <button type="button" onClick={() => onToggle(t.id)} className="flex items-center gap-3 text-left min-w-0 cursor-pointer">
                <span className={`w-5 h-5 rounded-md border inline-flex items-center justify-center shrink-0 ${t.completed ? 'bg-[#059669] border-[#059669] text-white' : 'border-slate-300 dark:border-white/25'}`}>
                  {t.completed && <Check className="w-3.5 h-3.5" />}
                </span>
                <div className="min-w-0">
                  <div className={`text-sm font-medium truncate ${t.completed ? 'line-through text-[#9CA3AF]' : ''}`}>{t.title}</div>
                  <div className="text-xs text-[#6B7280] dark:text-slate-400">{t.subject} · Due {t.dueDate}</div>
                </div>
              </button>
              <button type="button" onClick={() => onDelete(t.id)} aria-label="Delete task" className="p-1.5 text-slate-400 hover:text-red-500 cursor-pointer">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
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
    <section className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-4 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold inline-flex items-center gap-2">
            <Users className="w-4 h-4 text-[#2563EB] dark:text-[#FBBF24]" />
            Parent Account Linking
          </h2>
          <p className="text-xs text-[#6B7280] dark:text-slate-400 mt-0.5">
            Share your 6-character code with a parent. They can view your progress only after you approve the request.
          </p>
        </div>
        <button
          type="button"
          disabled={busy || !user?.emailVerified}
          onClick={() => void handleGenerate()}
          className="px-3.5 py-2 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer disabled:opacity-50"
        >
          {code ? 'Refresh Code' : 'Generate Link Code'}
        </button>
      </div>

      {!user?.emailVerified && (
        <p className="text-xs text-[#6B7280] dark:text-slate-400">
          Sign in with a verified email address to enable parent account linking.
        </p>
      )}

      {error && <div className="text-xs text-red-600 dark:text-red-400">{error}</div>}

      {code && (
        <div className="flex items-center gap-3 p-3.5 rounded-xl bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200 dark:border-white/10">
          <span className="font-mono text-lg font-bold tracking-widest">{code}</span>
          <button type="button" onClick={() => void handleCopy()} className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24] cursor-pointer">
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      )}

      {links.length > 0 && (
        <div className="divide-y divide-slate-100 dark:divide-white/5 pt-2">
          {links.map((l) => (
            <div key={l.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-semibold">{l.parentName || 'Parent'}</span>
                <span className="text-[#6B7280] dark:text-slate-400"> · Status: {l.status}</span>
              </div>
              <div className="flex items-center gap-2">
                {l.status === 'pending' && (
                  <>
                    <button type="button" onClick={() => void handleRespond(l.id, 'approved')} className="px-3 py-1 rounded-md bg-[#059669] text-white font-semibold cursor-pointer">
                      Approve
                    </button>
                    <button type="button" onClick={() => void handleRespond(l.id, 'rejected')} className="px-3 py-1 rounded-md border border-slate-200 dark:border-white/15 cursor-pointer">
                      Reject
                    </button>
                  </>
                )}
                <button type="button" onClick={() => { void deleteParentLink(l.id).then(refresh); }} className="text-red-500 hover:underline cursor-pointer">
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
