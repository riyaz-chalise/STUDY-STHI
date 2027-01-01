import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  List,
  Loader2,
  RotateCcw,
  Sparkles,
  Square,
  XCircle,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { GradeBand, LanguagePref } from '../types/study';
import { saveExamAttemptToCloud, saveMockAttemptToCloud } from '../lib/firebase';

export type QuestionFormat = 'mcq' | 'true_false' | 'short_answer' | 'long_answer';

export interface MockQuestion {
  id: string;
  type: QuestionFormat;
  prompt: string;
  subtopic: string;
  marks: number;
  options?: string[];
  correctIndex?: number;
  correctBoolean?: boolean;
  expectedKeyPoints?: string[];
  explanation: string;
}

export interface GeneratedMockTest {
  id: string;
  title: string;
  instructions: string;
  subject: string;
  topic: string;
  classLevel: string;
  difficulty: string;
  language: LanguagePref;
  durationMinutes: number;
  questions: MockQuestion[];
}

export interface MockEvalResult {
  id: string;
  type: string;
  subtopic: string;
  marksAwarded: number;
  maxMarks: number;
  isCorrect: boolean;
  feedback: string;
  explanation: string;
  studentAnswer: string;
}

export interface SavedMockAttempt {
  id: string;
  title: string;
  subject: string;
  topic: string;
  classLevel: string;
  difficulty: string;
  percentage: number;
  totalAwarded: number;
  totalMax: number;
  weakTopics: { subtopic: string; percent: number }[];
  results: MockEvalResult[];
  evaluatedAt: string;
}

export const SAVED_MOCKS_KEY = 'gyanzy-saved-mocks-v1';

export function loadLocalMockAttempts(): SavedMockAttempt[] {
  try {
    const raw = localStorage.getItem(SAVED_MOCKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalMockAttempts(attempts: SavedMockAttempt[]) {
  try {
    localStorage.setItem(SAVED_MOCKS_KEY, JSON.stringify(attempts.slice(0, 40)));
  } catch {
    // Ignore storage error
  }
}

function formatTimer(seconds: number): string {
  const m = Math.floor(Math.max(0, seconds) / 60);
  const s = Math.max(0, seconds) % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface MockTestPageProps {
  gradeBand: GradeBand;
  cloudUser: User | null;
  initialAttempt?: SavedMockAttempt | null;
  onAttemptSaved?: (topic: string, percent: number) => void;
}

export function MockTestPage({
  gradeBand,
  cloudUser,
  initialAttempt,
  onAttemptSaved,
}: MockTestPageProps) {
  const defaultClass =
    gradeBand === '1-5'
      ? 'Class 1–5'
      : gradeBand === '6-8'
        ? 'Class 8 (BLE)'
        : gradeBand === '11-12'
          ? 'Class 12 (NEB)'
          : 'Class 10 (SEE)';

  // Setup state
  const [subject, setSubject] = useState('Mathematics');
  const [topic, setTopic] = useState('');
  const [classLevel, setClassLevel] = useState(defaultClass);
  const [difficulty, setDifficulty] = useState('Medium');
  const [language, setLanguage] = useState<LanguagePref>('both');
  const [questionCount, setQuestionCount] = useState(6);
  const [formats, setFormats] = useState<QuestionFormat[]>(['mcq', 'true_false', 'short_answer']);

  // Phase: setup | active | review | result
  const [phase, setPhase] = useState<'setup' | 'active' | 'review' | 'result'>(
    initialAttempt ? 'result' : 'setup',
  );
  const [test, setTest] = useState<GeneratedMockTest | null>(null);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [viewMode, setViewMode] = useState<'single' | 'list'>('single');
  const [remainingSec, setRemainingSec] = useState(0);
  const [result, setResult] = useState<SavedMockAttempt | null>(initialAttempt || null);
  const [busy, setBusy] = useState<'generate' | 'evaluate' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (initialAttempt) {
      setResult(initialAttempt);
      setPhase('result');
    }
  }, [initialAttempt]);

  useEffect(() => {
    if (phase !== 'active' || remainingSec <= 0) return;
    const timer = window.setInterval(() => {
      setRemainingSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, remainingSec]);

  const toggleFormat = (fmt: QuestionFormat) => {
    setFormats((prev) =>
      prev.includes(fmt) ? (prev.length > 1 ? prev.filter((x) => x !== fmt) : prev) : [...prev, fmt],
    );
  };

  const handleGenerate = async () => {
    if (!subject.trim() || !topic.trim()) {
      setError('Enter both a subject and chapter/topic.');
      return;
    }
    setError(null);
    setBusy('generate');
    try {
      const resp = await fetch('/api/mock/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: subject.trim(),
          topic: topic.trim(),
          classLevel,
          difficulty,
          language,
          questionCount,
          formats,
          userEmail: cloudUser?.email || undefined,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setError(data.error || 'Could not generate mock test.');
        return;
      }
      setTest(data);
      setAnswers({});
      setCurrentIdx(0);
      setRemainingSec((Number(data.durationMinutes) || 15) * 60);
      setPhase('active');
      setSavedNotice(null);
    } catch {
      setError('Network error while generating test. Please retry.');
    } finally {
      setBusy(null);
    }
  };

  const handleEvaluate = async () => {
    if (!test) return;
    setError(null);
    setBusy('evaluate');
    try {
      const resp = await fetch('/api/mock/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: test.subject,
          classLevel: test.classLevel,
          questions: test.questions,
          answers,
          userEmail: cloudUser?.email || undefined,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setError(data.error || 'Could not evaluate test. Your answers are preserved — please retry.');
        return;
      }

      const attempt: SavedMockAttempt = {
        id: `mock_${Date.now()}`,
        title: test.title,
        subject: test.subject,
        topic: test.topic,
        classLevel: test.classLevel,
        difficulty: test.difficulty,
        percentage: data.percentage,
        totalAwarded: data.totalAwarded,
        totalMax: data.totalMax,
        weakTopics: data.weakTopics || [],
        results: data.results || [],
        evaluatedAt: data.evaluatedAt || new Date().toISOString(),
      };
      setResult(attempt);
      setPhase('result');

      // Persist locally
      const existing = loadLocalMockAttempts();
      saveLocalMockAttempts([attempt, ...existing]);
      onAttemptSaved?.(attempt.topic, attempt.percentage);

      // Persist to Firestore if verified
      if (cloudUser?.emailVerified) {
        try {
          await saveMockAttemptToCloud(cloudUser.uid, {
            id: attempt.id,
            title: attempt.title,
            subject: attempt.subject,
            topic: attempt.topic,
            classLevel: attempt.classLevel,
            difficulty: attempt.difficulty,
            percentage: attempt.percentage,
            totalAwarded: attempt.totalAwarded,
            totalMax: attempt.totalMax,
            weakTopicsJson: JSON.stringify(attempt.weakTopics),
            payloadJson: JSON.stringify(attempt),
          });
          await saveExamAttemptToCloud(cloudUser.uid, attempt.topic, gradeBand, attempt.percentage, 0);
          setSavedNotice('Result saved to your account.');
        } catch {
          setSavedNotice('Result saved locally in this browser.');
        }
      } else {
        setSavedNotice('Result saved locally (sign in to sync across devices).');
      }
    } catch {
      setError('Network error during evaluation. Your answers are safe — please retry.');
    } finally {
      setBusy(null);
    }
  };

  const answeredCount = test
    ? test.questions.filter((q) => {
        const a = answers[q.id];
        if (q.type === 'mcq') return typeof a === 'number';
        if (q.type === 'true_false') return typeof a === 'boolean';
        return typeof a === 'string' && a.trim().length > 0;
      }).length
    : 0;

  const renderQuestionInput = (q: MockQuestion, idx: number) => {
    const val = answers[q.id];
    return (
      <div
        key={q.id}
        className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="text-[11px] font-medium text-[#6B7280] dark:text-slate-400">
              Question {idx + 1} · {q.subtopic} ·{' '}
              {q.type === 'mcq'
                ? 'Multiple Choice'
                : q.type === 'true_false'
                  ? 'True / False'
                  : q.type === 'short_answer'
                    ? 'Short Answer'
                    : 'Long Answer'}
            </div>
            <h3 className="font-display text-base sm:text-lg font-bold text-[#111827] dark:text-white leading-snug">
              {q.prompt}
            </h3>
          </div>
          <span className="font-mono tabular-nums text-xs font-semibold text-[#6B7280] dark:text-slate-400 whitespace-nowrap shrink-0">
            {q.marks} {q.marks === 1 ? 'mark' : 'marks'}
          </span>
        </div>

        {q.type === 'mcq' && (
          <div className="space-y-2">
            {(q.options || []).map((opt, oi) => {
              const selected = val === oi;
              return (
                <button
                  key={oi}
                  type="button"
                  onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                  className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#EFF6FF] dark:bg-[#1E294D] border-[#2563EB] dark:border-[#FBBF24] text-[#1D4ED8] dark:text-[#FBBF24] font-semibold'
                      : 'border-slate-200 dark:border-white/10 bg-[#F8F9FA] dark:bg-[#0B1021] hover:border-slate-300 dark:hover:border-white/25'
                  }`}
                >
                  <span className="font-mono font-bold mr-2.5">{String.fromCharCode(65 + oi)}.</span>
                  {opt}
                </button>
              );
            })}
          </div>
        )}

        {q.type === 'true_false' && (
          <div className="grid grid-cols-2 gap-3">
            {([true, false] as const).map((boolVal) => {
              const selected = val === boolVal;
              return (
                <button
                  key={String(boolVal)}
                  type="button"
                  onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: boolVal }))}
                  className={`py-3 rounded-xl border text-sm font-semibold cursor-pointer ${
                    selected
                      ? 'bg-[#EFF6FF] dark:bg-[#1E294D] border-[#2563EB] dark:border-[#FBBF24] text-[#1D4ED8] dark:text-[#FBBF24]'
                      : 'border-slate-200 dark:border-white/10 bg-[#F8F9FA] dark:bg-[#0B1021]'
                  }`}
                >
                  {boolVal ? 'True' : 'False'}
                </button>
              );
            })}
          </div>
        )}

        {(q.type === 'short_answer' || q.type === 'long_answer') && (
          <textarea
            rows={q.type === 'long_answer' ? 6 : 3}
            value={typeof val === 'string' ? val : ''}
            onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
            placeholder={
              q.type === 'long_answer'
                ? 'Write your structured answer with steps, formulas, and conclusion…'
                : 'Write your concise answer here…'
            }
            className="w-full text-sm rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] p-3.5 focus:outline-none focus:ring-2 focus:ring-[#2563EB] dark:focus:ring-[#FBBF24]"
          />
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
          AI Mock Tests
        </h1>
        <p className="text-sm text-[#6B7280] dark:text-slate-400 mt-1">
          Build custom timed tests with mixed question formats and get real evaluation with weak-topic analysis.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 p-4 text-xs sm:text-sm text-red-700 dark:text-red-300 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* SETUP PHASE */}
      {phase === 'setup' && (
        <section className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 sm:p-7 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="mock-subject" className="block text-xs font-semibold mb-1.5">Subject</label>
              <input
                id="mock-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., Mathematics, Science, English"
                className="w-full text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2.5"
              />
            </div>
            <div>
              <label htmlFor="mock-topic" className="block text-xs font-semibold mb-1.5">Chapter or Topic</label>
              <input
                id="mock-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., Trigonometry, Force & Motion"
                className="w-full text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2.5"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label htmlFor="mock-class" className="block text-xs font-semibold mb-1.5">Class</label>
              <select
                id="mock-class"
                value={classLevel}
                onChange={(e) => setClassLevel(e.target.value)}
                className="w-full text-xs rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-2.5 py-2.5"
              >
                <option>Class 1–5</option>
                <option>Class 8 (BLE)</option>
                <option>Class 9</option>
                <option>Class 10 (SEE)</option>
                <option>Class 11 (NEB)</option>
                <option>Class 12 (NEB)</option>
              </select>
            </div>
            <div>
              <label htmlFor="mock-diff" className="block text-xs font-semibold mb-1.5">Difficulty</label>
              <select
                id="mock-diff"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full text-xs rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-2.5 py-2.5"
              >
                <option>Easy</option>
                <option>Medium</option>
                <option>Hard</option>
              </select>
            </div>
            <div>
              <label htmlFor="mock-count" className="block text-xs font-semibold mb-1.5">Questions</label>
              <select
                id="mock-count"
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="w-full text-xs font-mono rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-2.5 py-2.5"
              >
                {[3, 5, 6, 8, 10, 15, 20].map((n) => (
                  <option key={n} value={n}>{n} questions</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="mock-lang" className="block text-xs font-semibold mb-1.5">Language</label>
              <select
                id="mock-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguagePref)}
                className="w-full text-xs rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-2.5 py-2.5"
              >
                <option value="both">EN + NE</option>
                <option value="en">English</option>
                <option value="ne">Nepali</option>
              </select>
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold mb-2">Question Formats</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {([
                { id: 'mcq', label: 'Multiple Choice' },
                { id: 'true_false', label: 'True / False' },
                { id: 'short_answer', label: 'Short Answer' },
                { id: 'long_answer', label: 'Long Answer' },
              ] as const).map((fmt) => {
                const active = formats.includes(fmt.id);
                return (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => toggleFormat(fmt.id)}
                    className={`py-2.5 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                      active
                        ? 'bg-[#EFF6FF] dark:bg-[#1E294D] border-[#2563EB] dark:border-[#FBBF24] text-[#1D4ED8] dark:text-[#FBBF24]'
                        : 'border-slate-200 dark:border-white/15 text-[#6B7280] dark:text-slate-400'
                    }`}
                  >
                    {fmt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            disabled={busy === 'generate'}
            onClick={() => void handleGenerate()}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {busy === 'generate' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {busy === 'generate' ? 'Generating mock test…' : 'Generate Mock Test'}
          </button>
        </section>
      )}

      {/* ACTIVE TEST PHASE */}
      {phase === 'active' && test && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-display font-bold text-sm sm:text-base truncate">{test.title}</div>
              <div className="text-xs text-[#6B7280] dark:text-slate-400 font-mono tabular-nums">
                {answeredCount}/{test.questions.length} answered
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono font-bold tabular-nums ${
                  remainingSec <= 60
                    ? 'border-red-300 text-red-600 dark:border-red-500/40 dark:text-red-300'
                    : 'border-slate-200 dark:border-white/15'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                {formatTimer(remainingSec)}
              </span>
              <button
                type="button"
                onClick={() => setViewMode((v) => (v === 'single' ? 'list' : 'single'))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold cursor-pointer"
              >
                {viewMode === 'single' ? <List className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                {viewMode === 'single' ? 'List View' : 'One-by-One'}
              </button>
              <button
                type="button"
                onClick={() => setPhase('review')}
                className="px-3.5 py-1.5 rounded-lg bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer"
              >
                Review &amp; Submit
              </button>
            </div>
          </div>

          <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full bg-[#2563EB] dark:bg-[#FBBF24] transition-all"
              style={{ width: `${Math.round((answeredCount / Math.max(1, test.questions.length)) * 100)}%` }}
            />
          </div>

          {viewMode === 'single' ? (
            <div className="space-y-4">
              {renderQuestionInput(test.questions[currentIdx], currentIdx)}
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold cursor-pointer disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" /> Previous
                </button>
                <span className="text-xs font-mono tabular-nums text-[#6B7280] dark:text-slate-400">
                  {currentIdx + 1} / {test.questions.length}
                </span>
                {currentIdx < test.questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((i) => i + 1)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer"
                  >
                    Next <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPhase('review')}
                    className="px-4 py-2 rounded-lg bg-[#059669] text-white text-xs font-semibold cursor-pointer"
                  >
                    Review Answers
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {test.questions.map((q, idx) => renderQuestionInput(q, idx))}
              <button
                type="button"
                onClick={() => setPhase('review')}
                className="w-full py-3 rounded-xl bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-sm font-semibold cursor-pointer"
              >
                Review Before Submit
              </button>
            </div>
          )}
        </div>
      )}

      {/* REVIEW PHASE */}
      {phase === 'review' && test && (
        <section className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-5">
          <div>
            <h2 className="font-display text-xl font-bold">Review Before Submit</h2>
            <p className="text-xs text-[#6B7280] dark:text-slate-400 mt-1">
              You have answered {answeredCount} of {test.questions.length} questions. Unanswered questions score 0.
            </p>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {test.questions.map((q, i) => {
              const a = answers[q.id];
              const done =
                q.type === 'mcq'
                  ? typeof a === 'number'
                  : q.type === 'true_false'
                    ? typeof a === 'boolean'
                    : typeof a === 'string' && a.trim().length > 0;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setCurrentIdx(i);
                    setViewMode('single');
                    setPhase('active');
                  }}
                  className={`py-2 rounded-lg border text-xs font-mono font-bold cursor-pointer ${
                    done
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                      : 'border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-[#2B2110] text-amber-800 dark:text-amber-200'
                  }`}
                >
                  Q{i + 1}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setPhase('active')}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold cursor-pointer"
            >
              Back to Questions
            </button>
            <button
              type="button"
              disabled={busy === 'evaluate'}
              onClick={() => void handleEvaluate()}
              className="px-6 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {busy === 'evaluate' ? <Loader2 className="w-4 h-4 animate-spin" /> : <ClipboardCheck className="w-4 h-4" />}
              {busy === 'evaluate' ? 'Evaluating…' : 'Submit & Evaluate'}
            </button>
          </div>
        </section>
      )}

      {/* RESULT PHASE */}
      {phase === 'result' && result && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs text-[#6B7280] dark:text-slate-400">
                {result.subject} · {result.classLevel} · {result.difficulty}
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold">{result.title}</h2>
              {savedNotice && (
                <div className="text-xs text-[#059669] dark:text-[#10B981] inline-flex items-center gap-1 pt-1">
                  <Bookmark className="w-3.5 h-3.5" /> {savedNotice}
                </div>
              )}
            </div>
            <div className="text-right">
              <div className="font-display text-4xl font-bold tabular-nums text-[#2563EB] dark:text-[#FBBF24]">
                {result.percentage}%
              </div>
              <div className="text-xs font-mono tabular-nums text-[#6B7280] dark:text-slate-400">
                {result.totalAwarded} / {result.totalMax} marks
              </div>
            </div>
          </div>

          {result.weakTopics.length > 0 && (
            <div className="rounded-2xl bg-amber-50 dark:bg-[#2B2110] border border-amber-200 dark:border-amber-500/30 p-5 space-y-2">
              <h3 className="font-display text-sm font-bold text-amber-900 dark:text-amber-100">
                Topics Needing Extra Practice
              </h3>
              <div className="flex flex-wrap gap-2">
                {result.weakTopics.map((wt) => (
                  <span
                    key={wt.subtopic}
                    className="px-3 py-1 rounded-lg bg-white dark:bg-[#131A33] border border-amber-200 dark:border-amber-500/30 text-xs font-semibold tabular-nums text-amber-900 dark:text-amber-100"
                  >
                    {wt.subtopic}: {wt.percent}%
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3">
            {result.results.map((r, i) => (
              <div
                key={r.id || i}
                className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 space-y-2.5 text-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2 font-semibold">
                    {r.isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                    )}
                    <span>Q{i + 1} · {r.subtopic}</span>
                  </div>
                  <span className="font-mono tabular-nums text-xs font-bold">
                    {r.marksAwarded} / {r.maxMarks}
                  </span>
                </div>
                <div className="text-xs text-[#4B5563] dark:text-slate-300">
                  <strong>Your answer:</strong> {r.studentAnswer}
                </div>
                <div className="text-xs text-[#111827] dark:text-slate-100">
                  <strong>Feedback:</strong> {r.feedback}
                </div>
                {r.explanation && (
                  <div className="text-xs text-[#6B7280] dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-white/5">
                    <strong>Explanation:</strong> {r.explanation}
                  </div>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setPhase('setup');
              setTest(null);
              setResult(null);
              setSavedNotice(null);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-sm font-semibold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> Create Another Mock Test
          </button>
        </div>
      )}
    </div>
  );
}
