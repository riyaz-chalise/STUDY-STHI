import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  FileCheck2,
  Lightbulb,
  Loader2,
  RotateCcw,
  Send,
  Upload,
} from 'lucide-react';
import {
  GRADE_BANDS,
  SAMPLE_HANDWRITTEN_PRESET,
  SAMPLE_HOMEWORK_PRESETS,
} from '../data/curriculum';
import {
  GradeBand,
  GradedSheetResult,
  HomeworkHintResult,
  LanguagePref,
} from '../types/study';
import { Mascot } from './Mascot';

interface AiHomeworkWorkspaceProps {
  gradeBand: GradeBand;
  activeTab: 'tutor' | 'checker';
  onChangeTab: (tab: 'tutor' | 'checker') => void;
  queuedPrompt?: { text: string; language: LanguagePref; imageDataUrl?: string; nonce: number } | null;
  onEarnXp: (amount: number, topic?: string) => void;
}

export function AiHomeworkWorkspace({
  gradeBand,
  activeTab,
  onChangeTab,
  queuedPrompt,
  onEarnXp,
}: AiHomeworkWorkspaceProps) {
  const bandMeta = GRADE_BANDS[gradeBand];

  // Homework Helper state
  const [question, setQuestion] = useState(SAMPLE_HOMEWORK_PRESETS[gradeBand][0].question);
  const [subject, setSubject] = useState(bandMeta.subjects[0]);
  const [language, setLanguage] = useState<LanguagePref>('both');
  const [homeworkImage, setHomeworkImage] = useState<string | undefined>(undefined);
  const [hintLoading, setHintLoading] = useState(false);
  const [hintError, setHintError] = useState<string | null>(null);
  const [hintResult, setHintResult] = useState<HomeworkHintResult | null>(null);
  const [revealedSteps, setRevealedSteps] = useState(0);
  const [showFinalAnswer, setShowFinalAnswer] = useState(false);
  const hwFileRef = useRef<HTMLInputElement>(null);

  // Answer Sheet Checker state
  const [examLevel, setExamLevel] = useState<'BLE (Class 8)' | 'SEE (Class 10)' | 'NEB (Class 11-12)'>(
    gradeBand === '6-8' ? 'BLE (Class 8)' : gradeBand === '11-12' ? 'NEB (Class 11-12)' : 'SEE (Class 10)',
  );
  const [sheetSubject, setSheetSubject] = useState(SAMPLE_HANDWRITTEN_PRESET.subject);
  const [sheetQuestion, setSheetQuestion] = useState(SAMPLE_HANDWRITTEN_PRESET.questionPrompt);
  const [sheetAnswer, setSheetAnswer] = useState(SAMPLE_HANDWRITTEN_PRESET.studentAnswer);
  const [maxMarks, setMaxMarks] = useState(SAMPLE_HANDWRITTEN_PRESET.maxMarks);
  const [sheetImage, setSheetImage] = useState<string | undefined>(undefined);
  const [gradeLoading, setGradeLoading] = useState(false);
  const [gradeError, setGradeError] = useState<string | null>(null);
  const [gradeResult, setGradeResult] = useState<GradedSheetResult | null>(null);
  const sheetFileRef = useRef<HTMLInputElement>(null);

  // Persistent recent AI study history
  const [history, setHistory] = useState<
    { id: string; kind: 'hint' | 'grade'; title: string; meta: string; hintData?: HomeworkHintResult; gradeData?: GradedSheetResult }[]
  >(() => {
    try {
      const raw = localStorage.getItem('study-sahi-ai-history-v1');
      if (raw) return JSON.parse(raw);
    } catch {
      // Ignore storage error
    }
    return [];
  });

  const pushHistory = (entry: {
    kind: 'hint' | 'grade';
    title: string;
    meta: string;
    hintData?: HomeworkHintResult;
    gradeData?: GradedSheetResult;
  }) => {
    setHistory((prev) => {
      const next = [{ ...entry, id: `h-${Date.now()}` }, ...prev].slice(0, 6);
      try {
        localStorage.setItem('study-sahi-ai-history-v1', JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  useEffect(() => {
    setSubject(GRADE_BANDS[gradeBand].subjects[0]);
    setQuestion(SAMPLE_HOMEWORK_PRESETS[gradeBand][0].question);
    if (gradeBand === '6-8') setExamLevel('BLE (Class 8)');
    if (gradeBand === '9-10') setExamLevel('SEE (Class 10)');
    if (gradeBand === '11-12') setExamLevel('NEB (Class 11-12)');
  }, [gradeBand]);

  // Run incoming prompt from Hero AI Command Bar or Mascot click
  useEffect(() => {
    if (!queuedPrompt) return;
    onChangeTab('tutor');
    setQuestion(queuedPrompt.text);
    setLanguage(queuedPrompt.language);
    if (queuedPrompt.imageDataUrl) {
      setHomeworkImage(queuedPrompt.imageDataUrl);
    }
    void submitHomework(queuedPrompt.text, queuedPrompt.language, queuedPrompt.imageDataUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queuedPrompt?.nonce]);

  const handleImagePick = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string | undefined) => void,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setter(reader.result);
    };
    reader.readAsDataURL(file);
  };

  async function submitHomework(
    overrideQuestion?: string,
    overrideLang?: LanguagePref,
    overrideImage?: string,
  ) {
    const q = (overrideQuestion ?? question).trim();
    const img = overrideImage ?? homeworkImage;
    if (!q && !img) {
      setHintError('Type a textbook question or attach a photo first.');
      return;
    }

    setHintLoading(true);
    setHintError(null);
    setHintResult(null);
    setRevealedSteps(0);
    setShowFinalAnswer(false);

    try {
      const resp = await fetch('/api/study/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          gradeBand,
          subject,
          language: overrideLang ?? language,
          imageDataUrl: img,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setHintError(data.error || 'Could not generate hints right now.');
        return;
      }
      const typed = data as HomeworkHintResult;
      setHintResult(typed);
      pushHistory({
        kind: 'hint',
        title: typed.topicTitle,
        meta: `${subject} · Class ${gradeBand}`,
        hintData: typed,
      });
      onEarnXp(25, data.topicTitle);
    } catch {
      setHintError('Network error while contacting the AI tutor. Please try again.');
    } finally {
      setHintLoading(false);
    }
  }

  async function submitAnswerSheet() {
    if (!sheetAnswer.trim() && !sheetImage) {
      setGradeError('Upload a photo of your handwritten sheet or type your practice answer.');
      return;
    }

    setGradeLoading(true);
    setGradeError(null);
    setGradeResult(null);

    try {
      const resp = await fetch('/api/study/grade-answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examLevel,
          subject: sheetSubject,
          questionPrompt: sheetQuestion,
          studentAnswer: sheetAnswer,
          maxMarks,
          imageDataUrl: sheetImage,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setGradeError(data.error || 'Could not grade this answer sheet right now.');
        return;
      }
      const graded = data as GradedSheetResult;
      setGradeResult(graded);
      pushHistory({
        kind: 'grade',
        title: `${graded.awardedMarks}/${graded.maxMarks} · ${sheetSubject}`,
        meta: examLevel,
        gradeData: graded,
      });
      onEarnXp(40, `${examLevel} ${sheetSubject}`);
    } catch {
      setGradeError('Network error while grading your answer sheet. Please try again.');
    } finally {
      setGradeLoading(false);
    }
  }

  return (
    <section
      id="tutor"
      className="py-14 sm:py-20 px-4 sm:px-6 border-t border-slate-200/80 dark:border-white/10"
    >
      <div className="max-w-[1200px] mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-xs font-medium text-[#4B5563] dark:text-slate-400 mb-2">
              {bandMeta.fullLabel} · Hint-first learning
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#111827] dark:text-white [text-wrap:balance]">
              AI Homework &amp; Written Sheet Studio
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Study workbench mode"
            className="inline-flex items-center p-1 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] border border-black/[0.06] dark:border-white/10 self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'tutor'}
              onClick={() => onChangeTab('tutor')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'tutor'
                  ? 'bg-white dark:bg-[#FBBF24] text-[#111827] dark:text-[#0B1021] shadow-sm'
                  : 'text-[#4B5563] dark:text-slate-300 hover:text-[#111827] dark:hover:text-white'
              }`}
            >
              <Lightbulb className="w-4 h-4" />
              Hint-First Helper
            </button>
            <button
              type="button"
              role="tab"
              id="checker"
              aria-selected={activeTab === 'checker'}
              onClick={() => onChangeTab('checker')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'checker'
                  ? 'bg-white dark:bg-[#FBBF24] text-[#111827] dark:text-[#0B1021] shadow-sm'
                  : 'text-[#4B5563] dark:text-slate-300 hover:text-[#111827] dark:hover:text-white'
              }`}
            >
              <FileCheck2 className="w-4 h-4" />
              Answer Sheet Checker
            </button>
          </div>
        </div>

        {/* Tab 1: Hint-First Homework Helper */}
        {activeTab === 'tutor' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left input composer */}
            <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#374151] dark:text-slate-200">
                    Subject
                  </label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="text-xs font-medium rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#0B1021] text-[#111827] dark:text-white px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  >
                    {bandMeta.subjects.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="hw-question-input"
                    className="block text-xs font-semibold text-[#374151] dark:text-slate-200 mb-2"
                  >
                    Textbook question (type or snap photo)
                  </label>
                  <textarea
                    id="hw-question-input"
                    rows={4}
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Paste or type a CDC/NEB question..."
                    className="w-full rounded-2xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-sm text-[#111827] dark:text-white p-3.5 focus:outline-none focus:ring-2 focus:ring-[#2563EB] dark:focus:ring-[#FBBF24] resize-none"
                  />
                </div>

                {/* Preset textbook chips */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-[#6B7280] dark:text-slate-400">
                    Try a CDC textbook sample
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {SAMPLE_HOMEWORK_PRESETS[gradeBand].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setSubject(preset.subject);
                          setQuestion(preset.question);
                        }}
                        className="px-2.5 py-1 text-xs font-medium rounded-lg bg-slate-100 dark:bg-white/[0.08] text-[#111827] dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/15 transition-colors cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Optional photo upload */}
                <div>
                  <input
                    ref={hwFileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImagePick(e, setHomeworkImage)}
                  />
                  {homeworkImage ? (
                    <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-100 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10">
                      <img
                        src={homeworkImage}
                        alt="Uploaded textbook question"
                        className="w-12 h-12 rounded-lg object-cover"
                      />
                      <span className="text-xs text-[#374151] dark:text-slate-200 flex-1 truncate">
                        Textbook photo attached
                      </span>
                      <button
                        type="button"
                        onClick={() => setHomeworkImage(undefined)}
                        className="text-xs text-[#DC2626] dark:text-red-400 font-medium cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => hwFileRef.current?.click()}
                      className="w-full py-2.5 px-3 rounded-xl border border-dashed border-slate-300 dark:border-white/20 text-xs font-medium text-[#4B5563] dark:text-slate-300 hover:border-[#2563EB] dark:hover:border-[#FBBF24] hover:text-[#2563EB] dark:hover:text-[#FBBF24] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Camera className="w-4 h-4" />
                      Snap or upload textbook question photo
                    </button>
                  )}
                </div>

                {/* Language preference */}
                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs font-semibold text-[#374151] dark:text-slate-200">
                    Explanation language
                  </span>
                  <div className="inline-flex rounded-lg bg-slate-100 dark:bg-[#0B1021] p-0.5 border border-slate-200 dark:border-white/10">
                    {([
                      { id: 'both', label: 'EN + नेपाली' },
                      { id: 'en', label: 'English' },
                      { id: 'ne', label: 'नेपाली' },
                    ] as { id: LanguagePref; label: string }[]).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setLanguage(opt.id)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          language === opt.id
                            ? 'bg-white dark:bg-[#2563EB] text-[#111827] dark:text-white shadow-sm'
                            : 'text-[#6B7280] dark:text-slate-400'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={hintLoading}
                onClick={() => void submitHomework()}
                className="mt-6 w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021] text-sm font-semibold disabled:opacity-60 transition-colors cursor-pointer"
              >
                {hintLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Preparing step-by-step hints...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Get Hint-First Help
                  </>
                )}
              </button>
            </div>

            {/* Right interactive hint stage */}
            <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 flex flex-col justify-between min-h-[420px]">
              {hintError && (
                <div className="rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 p-4 flex items-start gap-3 text-sm text-red-800 dark:text-red-200">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>{hintError}</div>
                </div>
              )}

              {hintLoading && (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-12 gap-4">
                  <Mascot id="math" size="md" reaction="thinking" />
                  <div>
                    <p className="font-display font-bold text-lg text-[#111827] dark:text-white">
                      Building your hint path...
                    </p>
                    <p className="text-sm text-[#6B7280] dark:text-slate-400 mt-1">
                      Checking CDC/NEB concepts so you learn the method, not just the answer.
                    </p>
                  </div>
                </div>
              )}

              {!hintLoading && !hintResult && !hintError && (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-12 px-4 gap-4">
                  <Mascot id="math" size="md" reaction="idle" />
                  <div className="max-w-md">
                    <h3 className="font-display text-xl font-bold text-[#111827] dark:text-white">
                      No copying — real understanding first
                    </h3>
                    <p className="mt-2 text-sm text-[#4B5563] dark:text-slate-300 leading-relaxed">
                      Submit any question on the left. Study Sathi reveals a gentle first clue, key formula, guided steps one at a time, and a simple Nepali summary before showing the final answer.
                    </p>
                  </div>
                </div>
              )}

              {!hintLoading && hintResult && (
                <div className="space-y-5">
                  <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-white/10 pb-4">
                    <div>
                      <div className="text-xs font-medium text-[#6B7280] dark:text-slate-400">
                        {hintResult.difficulty} · {subject} · Class {gradeBand}
                      </div>
                      <h3 className="font-display text-xl font-bold text-[#111827] dark:text-white mt-0.5">
                        {hintResult.topicTitle}
                      </h3>
                    </div>
                    <Mascot id="coach" size="sm" reaction="happy" />
                  </div>

                  {/* Step 1: First Hint (always shown first) */}
                  <div className="rounded-2xl bg-[#EFF6FF] dark:bg-[#1E294D] p-4 border border-[#BFDBFE] dark:border-[#60A5FA]/30">
                    <div className="text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD] mb-1">
                      First Hint
                    </div>
                    <p className="text-sm text-[#111827] dark:text-slate-100 leading-relaxed">
                      {hintResult.firstHint}
                    </p>
                  </div>

                  {/* Key Concept */}
                  <div className="rounded-2xl bg-[#F8F9FA] dark:bg-[#0B1021] p-4 border border-slate-200 dark:border-white/10">
                    <div className="text-xs font-semibold text-[#4B5563] dark:text-slate-400 mb-1">
                      Key Concept / Formula
                    </div>
                    <p className="font-mono text-sm text-[#111827] dark:text-[#FBBF24]">
                      {hintResult.conceptKey}
                    </p>
                  </div>

                  {/* Progressive Guided Steps */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#374151] dark:text-slate-200">
                        Guided Steps ({revealedSteps} / {hintResult.guidedSteps.length} revealed)
                      </span>
                      {revealedSteps < hintResult.guidedSteps.length && (
                        <button
                          type="button"
                          onClick={() => setRevealedSteps((prev) => prev + 1)}
                          className="px-3 py-1.5 rounded-lg bg-[#111827] dark:bg-white text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer hover:opacity-90 transition-opacity"
                        >
                          Reveal Next Step
                        </button>
                      )}
                    </div>

                    {hintResult.guidedSteps.slice(0, revealedSteps).map((step, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl p-3.5 bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 flex gap-3 text-sm text-[#111827] dark:text-slate-100"
                      >
                        <span className="font-mono text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24] shrink-0 mt-0.5 tabular-nums">
                          0{idx + 1}
                        </span>
                        <span className="leading-relaxed">{step}</span>
                      </div>
                    ))}
                  </div>

                  {/* Nepali summary */}
                  <div className="rounded-2xl bg-[#ECFDF5] dark:bg-[#0F2A24] p-4 border border-[#A7F3D0] dark:border-[#10B981]/30">
                    <div className="text-xs font-semibold text-[#047857] dark:text-[#6EE7B7] mb-1">
                      नेपाली सारांश (Simple Recap)
                    </div>
                    <p className="text-sm text-[#064E3B] dark:text-emerald-100 leading-relaxed">
                      {hintResult.nepaliSummary}
                    </p>
                  </div>

                  {/* Final answer toggle + Exam tip */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => setShowFinalAnswer((prev) => !prev)}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold text-[#111827] dark:text-white hover:bg-slate-50 dark:hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      {showFinalAnswer ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      {showFinalAnswer ? 'Hide Final Answer' : 'Check Final Answer'}
                    </button>

                    <span className="text-xs text-[#4B5563] dark:text-slate-400">
                      Board Tip: {hintResult.examTip}
                    </span>
                  </div>

                  {showFinalAnswer && (
                    <div className="rounded-2xl bg-[#111827] dark:bg-[#0B1021] text-white p-4 border border-white/10">
                      <div className="text-xs text-slate-400 mb-1">Verified Final Answer</div>
                      <div className="text-sm font-semibold font-mono text-[#FBBF24]">
                        {hintResult.finalCheckAnswer}
                      </div>
                      <div className="mt-2 pt-2 border-t border-white/10 text-xs text-slate-300">
                        Check yourself: {hintResult.selfCheckQuestion}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Handwritten Answer Sheet Checker (Classes 8–12) */}
        {activeTab === 'checker' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#374151] dark:text-slate-200 mb-1">
                    Board Level
                  </label>
                  <select
                    value={examLevel}
                    onChange={(e) => setExamLevel(e.target.value as typeof examLevel)}
                    className="w-full text-xs font-medium rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-white px-2.5 py-2"
                  >
                    <option value="BLE (Class 8)">BLE (Class 8)</option>
                    <option value="SEE (Class 10)">SEE (Class 10)</option>
                    <option value="NEB (Class 11-12)">NEB (Class 11–12)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#374151] dark:text-slate-200 mb-1">
                    Full Marks
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={maxMarks}
                    onChange={(e) => setMaxMarks(Number(e.target.value) || 4)}
                    className="w-full text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-white px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] dark:text-slate-200 mb-1">
                  Exam Question
                </label>
                <input
                  type="text"
                  value={sheetQuestion}
                  onChange={(e) => setSheetQuestion(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-white px-3 py-2.5"
                />
              </div>

              <div>
                <input
                  ref={sheetFileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImagePick(e, setSheetImage)}
                />
                {sheetImage ? (
                  <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-100 dark:bg-white/[0.06]">
                    <img
                      src={sheetImage}
                      alt="Uploaded handwritten sheet"
                      className="w-14 h-14 rounded-lg object-cover border border-slate-200"
                    />
                    <span className="text-xs text-[#374151] dark:text-slate-200 flex-1">
                      Handwritten sheet ready to grade
                    </span>
                    <button
                      type="button"
                      onClick={() => setSheetImage(undefined)}
                      className="text-xs text-red-600 dark:text-red-400 font-medium cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => sheetFileRef.current?.click()}
                    className="w-full py-3 px-4 rounded-xl border border-dashed border-slate-300 dark:border-white/20 text-xs font-medium text-[#4B5563] dark:text-slate-300 hover:border-[#2563EB] dark:hover:border-[#FBBF24] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    Snap or upload handwritten answer photo
                  </button>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-[#374151] dark:text-slate-200">
                    Or type/edit student answer
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setExamLevel('SEE (Class 10)');
                      setSheetSubject(SAMPLE_HANDWRITTEN_PRESET.subject);
                      setSheetQuestion(SAMPLE_HANDWRITTEN_PRESET.questionPrompt);
                      setSheetAnswer(SAMPLE_HANDWRITTEN_PRESET.studentAnswer);
                      setMaxMarks(SAMPLE_HANDWRITTEN_PRESET.maxMarks);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2563EB] dark:text-[#FBBF24] hover:underline cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> Load SEE sample
                  </button>
                </div>
                <textarea
                  rows={6}
                  value={sheetAnswer}
                  onChange={(e) => setSheetAnswer(e.target.value)}
                  className="w-full font-mono text-xs rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-white p-3 resize-none focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              <button
                type="button"
                disabled={gradeLoading}
                onClick={() => void submitAnswerSheet()}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#111827] hover:bg-black dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021] text-sm font-semibold disabled:opacity-60 transition-colors cursor-pointer"
              >
                {gradeLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Checking against {examLevel} scheme...
                  </>
                ) : (
                  <>
                    <FileCheck2 className="w-4 h-4" />
                    Grade with Board Marking Scheme
                  </>
                )}
              </button>
            </div>

            <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 flex flex-col justify-between min-h-[420px]">
              {gradeError && (
                <div className="rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 p-4 flex items-start gap-3 text-sm text-red-800 dark:text-red-200">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <span>{gradeError}</span>
                </div>
              )}

              {gradeLoading && (
                <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 py-12">
                  <Mascot id="coach" size="md" reaction="thinking" />
                  <p className="font-display font-bold text-lg text-[#111827] dark:text-white">
                    Applying official {examLevel} rubric...
                  </p>
                </div>
              )}

              {!gradeLoading && !gradeResult && !gradeError && (
                <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 py-12 px-4">
                  <Mascot id="coach" size="md" reaction="idle" />
                  <div className="max-w-md">
                    <h3 className="font-display text-xl font-bold text-[#111827] dark:text-white">
                      Step marks checked like a real board examiner
                    </h3>
                    <p className="mt-2 text-sm text-[#4B5563] dark:text-slate-300 leading-relaxed">
                      Snap a notebook page or run the sample SEE compound interest answer to see partial marks for formula, substitution, units, and conclusion.
                    </p>
                  </div>
                </div>
              )}

              {!gradeLoading && gradeResult && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-white/10 pb-4">
                    <div>
                      <div className="text-xs font-medium text-[#6B7280] dark:text-slate-400">
                        {examLevel} · {gradeResult.verdict}
                      </div>
                      <h3 className="font-display text-xl font-bold text-[#111827] dark:text-white mt-0.5">
                        Score Report
                      </h3>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-3xl font-bold tabular-nums text-[#2563EB] dark:text-[#FBBF24]">
                        {gradeResult.awardedMarks} / {gradeResult.maxMarks}
                      </div>
                      <div className="text-[11px] text-[#6B7280] dark:text-slate-400">
                        Step-marked total
                      </div>
                    </div>
                  </div>

                  {/* Rubric Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-white/10 text-[#6B7280] dark:text-slate-400">
                          <th className="py-2 pr-3 font-medium">Marking Criterion</th>
                          <th className="py-2 px-3 font-medium">Marks</th>
                          <th className="py-2 pl-3 font-medium">Examiner Note</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                        {gradeResult.rubric.map((row, idx) => (
                          <tr key={idx}>
                            <td className="py-2.5 pr-3 font-semibold text-[#111827] dark:text-white">
                              {row.criterion}
                            </td>
                            <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap text-[#059669] dark:text-[#10B981]">
                              {row.earned} / {row.outOf}
                            </td>
                            <td className="py-2.5 pl-3 text-[#4B5563] dark:text-slate-300">
                              {row.note}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="rounded-2xl bg-[#ECFDF5] dark:bg-[#0F2A24] p-3.5 text-xs space-y-1.5 border border-[#A7F3D0] dark:border-[#10B981]/30">
                      <div className="font-semibold text-[#047857] dark:text-[#6EE7B7]">Earned Marks For</div>
                      {gradeResult.strengths.map((s, i) => (
                        <div key={i} className="flex items-start gap-1.5 text-[#064E3B] dark:text-emerald-100">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>{s}</span>
                        </div>
                      ))}
                    </div>
                    <div className="rounded-2xl bg-[#FEF3C7] dark:bg-[#2E2410] p-3.5 text-xs space-y-1.5 border border-[#FDE68A] dark:border-[#FBBF24]/30">
                      <div className="font-semibold text-[#92400E] dark:text-[#FCD34D]">Next Improvement</div>
                      {gradeResult.improvements.map((imp, i) => (
                        <div key={i} className="text-[#78350F] dark:text-amber-100">
                          · {imp}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#F8F9FA] dark:bg-[#0B1021] p-4 border border-slate-200 dark:border-white/10 text-xs space-y-1">
                    <div className="font-semibold text-[#111827] dark:text-white">
                      Line Ready for Friday Parent WhatsApp Report
                    </div>
                    <p className="text-[#4B5563] dark:text-slate-300 leading-relaxed">
                      “{gradeResult.parentSummary}”
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Recent AI Study History */}
        {history.length > 0 && (
          <div className="mt-6 rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-4 flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-semibold text-[#4B5563] dark:text-slate-400 mr-1">
              Recent Study History:
            </span>
            {history.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.kind === 'hint' && item.hintData) {
                    onChangeTab('tutor');
                    setHintResult(item.hintData);
                    setRevealedSteps(0);
                    setShowFinalAnswer(false);
                  } else if (item.kind === 'grade' && item.gradeData) {
                    onChangeTab('checker');
                    setGradeResult(item.gradeData);
                  }
                }}
                className="px-3 py-1.5 rounded-lg bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200 dark:border-white/10 text-xs text-[#111827] dark:text-slate-200 hover:border-[#2563EB] dark:hover:border-[#FBBF24] transition-colors cursor-pointer"
              >
                <span className="font-semibold">{item.title}</span>
                <span className="text-[#6B7280] dark:text-slate-400 ml-1.5">· {item.meta}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
