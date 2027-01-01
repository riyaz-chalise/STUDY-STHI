import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  CURATED_QUIZZES,
  GRADE_BANDS,
  PRIMARY_VISUAL_PUZZLES,
  PRIMARY_VOICE_CARDS,
} from '../data/curriculum';
import { GradeBand, QuizQuestion } from '../types/study';
import { Mascot } from './Mascot';

interface GradeMockStudioProps {
  gradeBand: GradeBand;
  onEarnXp: (amount: number, topic?: string) => void;
  onQuizComplete: (scorePercent: number, topic: string) => void;
  onMistakeCapture?: (item: {
    question: string;
    correctAnswer: string;
    explanation: string;
    subject: string;
    nextReviewLabel: string;
  }) => void;
}

export function GradeMockStudio({
  gradeBand,
  onEarnXp,
  onQuizComplete,
  onMistakeCapture,
}: GradeMockStudioProps) {
  const bandMeta = GRADE_BANDS[gradeBand];

  // Primary (Classes 1–5) interactive voice & puzzle states
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const [puzzleChoice, setPuzzleChoice] = useState<number | null>(null);
  const [speakingWord, setSpeakingWord] = useState<string | null>(null);

  // Quiz & Timed Mock states (all bands can play!)
  const [quizTitle, setQuizTitle] = useState(CURATED_QUIZZES[gradeBand].title);
  const [questions, setQuestions] = useState<QuizQuestion[]>(CURATED_QUIZZES[gradeBand].questions);
  const [qIndex, setQIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(600);
  const [timerActive, setTimerActive] = useState(true);

  // Custom AI Quiz generator
  const [customTopic, setCustomTopic] = useState(bandMeta.quizTopicDefault);
  const [genLoading, setGenLoading] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  useEffect(() => {
    setQuizTitle(CURATED_QUIZZES[gradeBand].title);
    setQuestions(CURATED_QUIZZES[gradeBand].questions);
    setCustomTopic(GRADE_BANDS[gradeBand].quizTopicDefault);
    setQIndex(0);
    setSelectedOpt(null);
    setScore(0);
    setFinished(false);
    setSecondsLeft(gradeBand === '1-5' ? 300 : 600);
    setTimerActive(true);
    setGenError(null);
  }, [gradeBand]);

  useEffect(() => {
    if (!timerActive || finished || gradeBand === '1-5') return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setFinished(true);
          setTimerActive(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timerActive, finished, gradeBand]);

  const speakWord = (text: string, roman: string) => {
    setSpeakingWord(roman);
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(`${roman}. ${text}`);
        utter.rate = 0.85;
        utter.onend = () => setSpeakingWord(null);
        window.speechSynthesis.speak(utter);
      } else {
        setTimeout(() => setSpeakingWord(null), 900);
      }
    } catch {
      setTimeout(() => setSpeakingWord(null), 900);
    }
  };

  const handleSelectOption = (idx: number) => {
    if (selectedOpt !== null) return;
    setSelectedOpt(idx);
    const q = questions[qIndex];
    const isRight = idx === q.correctIndex;
    if (isRight) {
      setScore((prev) => prev + 1);
      onEarnXp(20, quizTitle);
    } else {
      onMistakeCapture?.({
        question: q.question,
        correctAnswer: q.options[q.correctIndex],
        explanation: q.explanation,
        subject: q.sureShotTag,
        nextReviewLabel: 'Due in 3 days',
      });
    }
  };

  const handleNextQuestion = () => {
    if (qIndex + 1 >= questions.length) {
      setFinished(true);
      setTimerActive(false);
      const finalPct = Math.round(((score) / questions.length) * 100);
      onQuizComplete(finalPct, quizTitle);
    } else {
      setQIndex((prev) => prev + 1);
      setSelectedOpt(null);
    }
  };

  const handleRestartQuiz = () => {
    setQIndex(0);
    setSelectedOpt(null);
    setScore(0);
    setFinished(false);
    setSecondsLeft(gradeBand === '1-5' ? 300 : 600);
    setTimerActive(true);
  };

  async function handleGenerateAiQuiz(e: React.FormEvent) {
    e.preventDefault();
    if (!customTopic.trim()) return;
    setGenLoading(true);
    setGenError(null);
    try {
      const resp = await fetch('/api/study/generate-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gradeBand,
          subject: bandMeta.subjects[0],
          topic: customTopic.trim(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setGenError(data.error || 'Could not generate a new quiz right now.');
        return;
      }
      if (Array.isArray(data.questions) && data.questions.length > 0) {
        setQuizTitle(data.title || customTopic.trim());
        setQuestions(data.questions as QuizQuestion[]);
        setQIndex(0);
        setSelectedOpt(null);
        setScore(0);
        setFinished(false);
        setSecondsLeft(600);
        setTimerActive(true);
      }
    } catch {
      setGenError('Network error while generating chapter quiz.');
    } finally {
      setGenLoading(false);
    }
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const currentQ = questions[qIndex];
  const puzzle = PRIMARY_VISUAL_PUZZLES[puzzleIdx];

  return (
    <section
      id="mocks"
      className="py-14 sm:py-20 px-4 sm:px-6 border-t border-slate-200/80 dark:border-white/10"
    >
      <div className="max-w-[1200px] mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium text-[#4B5563] dark:text-slate-400 mb-2">
              {gradeBand === '1-5'
                ? 'Safe ad-free pronunciation & math play'
                : `${bandMeta.examTag} · Timed sprint with instant feedback`}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#111827] dark:text-white [text-wrap:balance]">
              {gradeBand === '1-5'
                ? 'Voice Words & Visual Math Play'
                : 'Mock Exams & Sure-Shot Practice'}
            </h2>
          </div>

          {/* Live custom AI chapter quiz generator */}
          <form onSubmit={handleGenerateAiQuiz} className="flex items-center gap-2 w-full md:w-auto">
            <input
              type="text"
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              placeholder="Any CDC/NEB chapter..."
              aria-label="Custom chapter topic for quiz"
              className="flex-1 md:w-56 px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
            <button
              type="submit"
              disabled={genLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-[#111827] hover:bg-black dark:bg-[#10B981] text-white dark:text-[#0B1021] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {genLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
              New AI Quiz
            </button>
          </form>
        </div>

        {genError && (
          <div className="mb-6 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 p-3.5 flex items-center gap-2 text-xs text-red-800 dark:text-red-200">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {genError}
          </div>
        )}

        {/* Primary Classes 1–5 special interactive studio */}
        {gradeBand === '1-5' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8 items-stretch">
            <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white">
                    Tap &amp; Hear Nepali–English Words
                  </h3>
                  <p className="text-xs text-[#6B7280] dark:text-slate-400">
                    Builds confident pronunciation and reading habits without ads.
                  </p>
                </div>
                <Mascot id="nepali" size="sm" reaction={speakingWord ? 'happy' : 'idle'} />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {PRIMARY_VOICE_CARDS.map((card) => {
                  const isActive = speakingWord === card.roman;
                  return (
                    <button
                      key={card.roman}
                      type="button"
                      onClick={() => speakWord(card.english, card.roman)}
                      className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#EFF6FF] dark:bg-[#1E294D] border-[#2563EB] dark:border-[#FBBF24] scale-[1.02]'
                          : 'bg-[#F8F9FA] dark:bg-[#0B1021] border-slate-200 dark:border-white/10 hover:border-[#2563EB]'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] text-[#6B7280] dark:text-slate-400">
                          {card.category}
                        </span>
                        <Volume2 className={`w-4 h-4 ${isActive ? 'text-[#2563EB] dark:text-[#FBBF24]' : 'text-slate-400'}`} />
                      </div>
                      <div className="text-lg font-bold text-[#111827] dark:text-white">{card.word}</div>
                      <div className="text-xs font-medium text-[#2563EB] dark:text-[#FBBF24]">{card.roman}</div>
                      <div className="text-xs text-[#4B5563] dark:text-slate-300 mt-1">{card.english}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-3xl bg-[#FFF8EB] dark:bg-[#1A203A] border border-[#F5E1B8] dark:border-[#FBBF24]/25 p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-semibold text-[#92400E] dark:text-[#FBBF24]">
                    Visual Math Puzzle · {puzzleIdx + 1} / {PRIMARY_VISUAL_PUZZLES.length}
                  </span>
                  <Mascot
                    id="english"
                    size="xs"
                    reaction={puzzleChoice === puzzle.correctIndex ? 'happy' : 'idle'}
                  />
                </div>
                <div className="flex flex-wrap gap-2 py-3 text-3xl select-none" aria-hidden="true">
                  {Array.from({ length: puzzle.visualCount }).map((_, idx) => (
                    <span key={idx}>{puzzle.icon}</span>
                  ))}
                </div>
                <p className="font-display text-base font-bold text-[#111827] dark:text-white leading-snug">
                  {puzzle.prompt}
                </p>

                <div className="grid grid-cols-2 gap-2.5 mt-4">
                  {puzzle.options.map((opt, idx) => {
                    const picked = puzzleChoice === idx;
                    const right = idx === puzzle.correctIndex;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          if (puzzleChoice !== null) return;
                          setPuzzleChoice(idx);
                          if (right) onEarnXp(15, 'Visual Math Puzzle');
                        }}
                        className={`py-2.5 px-3 rounded-xl text-sm font-bold border transition-colors cursor-pointer ${
                          puzzleChoice === null
                            ? 'bg-white dark:bg-[#0B1021] border-slate-200 dark:border-white/15 text-[#111827] dark:text-white hover:border-[#2563EB]'
                            : right
                              ? 'bg-[#059669] text-white border-[#059669]'
                              : picked
                                ? 'bg-[#DC2626] text-white border-[#DC2626]'
                                : 'bg-white/60 dark:bg-white/5 border-transparent text-slate-400'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              {puzzleChoice !== null && (
                <div className="mt-4 pt-3 border-t border-[#F5E1B8] dark:border-white/10 flex items-center justify-between gap-3">
                  <p className="text-xs text-[#78350F] dark:text-amber-200">{puzzle.explanation}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setPuzzleChoice(null);
                      setPuzzleIdx((p) => (p + 1) % PRIMARY_VISUAL_PUZZLES.length);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Interactive Mock Exam Card (All grade bands) */}
        <div className="rounded-3xl bg-[#11141C] dark:bg-[#131A33] text-white border border-white/10 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10">
            <div className="flex items-center gap-4">
              <Mascot
                id="science"
                size="sm"
                reaction={
                  selectedOpt !== null && selectedOpt === currentQ?.correctIndex
                    ? 'happy'
                    : 'idle'
                }
              />
              <div>
                <div className="text-xs text-slate-400">
                  {bandMeta.examTag} · {questions.length} Sure-Shot Questions
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                  {quizTitle}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-5 font-mono text-sm tabular-nums">
              {gradeBand !== '1-5' && (
                <span className="inline-flex items-center gap-1.5 text-[#FBBF24]">
                  <Clock className="w-4 h-4" />
                  {mm}:{ss}
                </span>
              )}
              <span className="text-slate-300">
                Score {score} / {questions.length}
              </span>
            </div>
          </div>

          {!finished && currentQ ? (
            <div className="pt-6 space-y-6">
              <div>
                <div className="text-xs text-slate-400 mb-2">
                  Question {qIndex + 1} of {questions.length} · {currentQ.sureShotTag}
                </div>
                <p className="font-display text-xl sm:text-2xl font-bold leading-snug max-w-3xl">
                  {currentQ.question}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentQ.options.map((opt, idx) => {
                  const isChosen = selectedOpt === idx;
                  const isCorrect = idx === currentQ.correctIndex;
                  const showState = selectedOpt !== null;
                  return (
                    <button
                      key={`${qIndex}-${idx}`}
                      type="button"
                      onClick={() => handleSelectOption(idx)}
                      className={`text-left p-4 rounded-2xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                        !showState
                          ? 'bg-white/[0.05] border-white/10 hover:bg-white/[0.1] hover:border-[#FBBF24]/60'
                          : isCorrect
                            ? 'bg-[#10B981]/20 border-[#10B981] text-white'
                            : isChosen
                              ? 'bg-[#EF4444]/20 border-[#EF4444] text-white'
                              : 'bg-white/[0.02] border-white/5 text-slate-400'
                      }`}
                    >
                      <span className="flex items-center gap-3 text-sm sm:text-base font-medium">
                        <span className="font-mono text-xs text-slate-400">
                          {String.fromCharCode(65 + idx)}.
                        </span>
                        {opt}
                      </span>
                      {showState && isCorrect && (
                        <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0" />
                      )}
                      {showState && isChosen && !isCorrect && (
                        <XCircle className="w-5 h-5 text-[#EF4444] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedOpt !== null && (
                <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="text-sm text-slate-200 leading-relaxed">
                    <span className="font-semibold text-[#FBBF24]">Why: </span>
                    {currentQ.explanation}
                  </div>
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {qIndex + 1 >= questions.length ? 'Finish Mock' : 'Next Question'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="py-10 text-center flex flex-col items-center gap-4">
              <Mascot id="coach" size="lg" reaction="happy" />
              <div>
                <div className="font-mono text-4xl font-bold text-[#FBBF24] tabular-nums">
                  {Math.round((score / questions.length) * 100)}%
                </div>
                <h4 className="font-display text-2xl font-bold mt-1">
                  {score === questions.length
                    ? 'Board-ready accuracy!'
                    : score >= Math.ceil(questions.length * 0.7)
                      ? 'Strong progress this round!'
                      : 'Good warm-up — let’s review those steps.'}
                </h4>
                <p className="text-sm text-slate-300 mt-1.5 max-w-md">
                  Your result is ready to include inside Friday’s automated WhatsApp parent report.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRestartQuiz}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#111827] text-sm font-semibold cursor-pointer hover:bg-slate-100 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Retake Mock Sprint
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
