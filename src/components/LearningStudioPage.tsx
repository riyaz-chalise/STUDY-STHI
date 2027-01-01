import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Edit3,
  FileText,
  GitBranch,
  HelpCircle,
  Image as ImageIcon,
  KeyRound,
  Layers,
  ListChecks,
  Loader2,
  Network,
  RefreshCw,
  RotateCw,
  Save,
  Shuffle,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { GradeBand, LanguagePref } from '../types/study';
import { SafeMarkdown } from '../lib/safeMarkdown';
import {
  FlowchartEdge,
  FlowchartNode,
  InteractiveFlowchart,
  InteractiveMindMap,
  MindMapRoot,
} from './VisualDiagrams';
import { saveStudioItemToCloud } from '../lib/firebase';

export type StudioContentType =
  | 'detailed_notes'
  | 'short_notes'
  | 'flashcards'
  | 'flowchart'
  | 'mind_map'
  | 'diagram_image'
  | 'step_by_step'
  | 'important_questions'
  | 'key_concepts'
  | 'examples_summary';

export interface StudioResult {
  id: string;
  contentType: StudioContentType;
  subject: string;
  topic: string;
  classLevel: string;
  language: LanguagePref;
  level: string;
  title: string;
  summary: string;
  markdown?: string;
  keyTakeaways?: string[];
  cards?: { front: string; back: string; hint?: string; tag?: string }[];
  nodes?: FlowchartNode[];
  edges?: FlowchartEdge[];
  root?: MindMapRoot;
  imageGenerationAvailable?: boolean;
  imageFallbackNotice?: string;
  labels?: { name: string; role: string }[];
  diagramNotes?: string;
  flowchart?: { nodes: FlowchartNode[]; edges: FlowchartEdge[] };
  savedAt?: string;
  meta?: { provider: string; model: string; latencyMs: number };
}

const CONTENT_TYPES: { id: StudioContentType; label: string; icon: typeof FileText }[] = [
  { id: 'detailed_notes', label: 'Detailed Notes', icon: BookOpen },
  { id: 'short_notes', label: 'Short Revision Notes', icon: FileText },
  { id: 'flashcards', label: 'Flashcards', icon: Layers },
  { id: 'flowchart', label: 'Flowchart', icon: GitBranch },
  { id: 'mind_map', label: 'Mind Map', icon: Network },
  { id: 'diagram_image', label: 'Diagram & Visual', icon: ImageIcon },
  { id: 'step_by_step', label: 'Step-by-Step Guide', icon: ListChecks },
  { id: 'important_questions', label: 'Important Questions', icon: HelpCircle },
  { id: 'key_concepts', label: 'Key Concepts & Terms', icon: KeyRound },
  { id: 'examples_summary', label: 'Examples & Summary', icon: Sparkles },
];

const SUBJECT_SUGGESTIONS = [
  'Mathematics',
  'Science',
  'Physics',
  'Chemistry',
  'Biology',
  'English',
  'Nepali',
  'Social Studies',
  'Computer Science',
  'Economics',
  'Accountancy',
];

const GRADE_OPTIONS = [
  'Class 1–5',
  'Class 6',
  'Class 7',
  'Class 8 (BLE)',
  'Class 9',
  'Class 10 (SEE)',
  'Class 11 (NEB)',
  'Class 12 (NEB)',
  'University / General',
];

export const SAVED_STUDIO_KEY = 'gyanzy-saved-studio-v1';

export function loadLocalStudioItems(): StudioResult[] {
  try {
    const raw = localStorage.getItem(SAVED_STUDIO_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalStudioItems(items: StudioResult[]) {
  try {
    localStorage.setItem(SAVED_STUDIO_KEY, JSON.stringify(items.slice(0, 60)));
  } catch {
    // Ignore storage quota errors
  }
}

interface LearningStudioPageProps {
  gradeBand: GradeBand;
  cloudUser: User | null;
  initialItem?: StudioResult | null;
  onSavedCountChange?: () => void;
  onAskTutor?: (topic: string, subject: string) => void;
}

export function LearningStudioPage({
  gradeBand,
  cloudUser,
  initialItem,
  onSavedCountChange,
  onAskTutor,
}: LearningStudioPageProps) {
  const defaultClass =
    gradeBand === '1-5'
      ? 'Class 1–5'
      : gradeBand === '6-8'
        ? 'Class 8 (BLE)'
        : gradeBand === '11-12'
          ? 'Class 12 (NEB)'
          : 'Class 10 (SEE)';

  const [subject, setSubject] = useState(initialItem?.subject || 'Science');
  const [topic, setTopic] = useState(initialItem?.topic || '');
  const [classLevel, setClassLevel] = useState(initialItem?.classLevel || defaultClass);
  const [language, setLanguage] = useState<LanguagePref>(initialItem?.language || 'both');
  const [level, setLevel] = useState(initialItem?.level || 'Intermediate');
  const [contentType, setContentType] = useState<StudioContentType>(
    initialItem?.contentType || 'detailed_notes',
  );

  const [result, setResult] = useState<StudioResult | null>(initialItem || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editDraft, setEditDraft] = useState('');

  // Flashcards state
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [cardOrder, setCardOrder] = useState<number[]>([]);

  useEffect(() => {
    if (initialItem) {
      setResult(initialItem);
      setSubject(initialItem.subject);
      setTopic(initialItem.topic);
      setClassLevel(initialItem.classLevel || defaultClass);
      setLanguage(initialItem.language || 'both');
      setLevel(initialItem.level || 'Intermediate');
      setContentType(initialItem.contentType);
      setCardIndex(0);
      setFlipped(false);
      setCardOrder(initialItem.cards ? initialItem.cards.map((_, i) => i) : []);
      setIsEditing(false);
    }
  }, [initialItem, defaultClass]);

  const handleGenerate = async (overrideType?: StudioContentType) => {
    const activeType = overrideType || contentType;
    if (!subject.trim() || !topic.trim()) {
      setError('Enter both a subject and a chapter or topic to generate study material.');
      return;
    }
    setError(null);
    setLoading(true);
    setIsEditing(false);
    setSavedNotice(null);

    try {
      const resp = await fetch('/api/studio/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: subject.trim(),
          topic: topic.trim(),
          classLevel,
          language,
          level,
          contentType: activeType,
          userEmail: cloudUser?.email || undefined,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setError(data.error || 'Could not generate study content right now. Please retry.');
        return;
      }

      const item: StudioResult = {
        ...data,
        id: `studio_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        savedAt: new Date().toISOString(),
      };
      setResult(item);
      setCardIndex(0);
      setFlipped(false);
      setCardOrder(Array.isArray(item.cards) ? item.cards.map((_, i) => i) : []);
    } catch {
      setError('Network error while contacting Learning Studio. Please check your connection and retry.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    const text = result.markdown
      ? `# ${result.title}\n\n${result.summary}\n\n${result.markdown}`
      : result.cards
        ? result.cards.map((c, i) => `${i + 1}. Q: ${c.front}\n   A: ${c.back}`).join('\n\n')
        : JSON.stringify(result, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Could not copy to clipboard.');
    }
  };

  const handleSave = async () => {
    if (!result) return;
    const existing = loadLocalStudioItems().filter((i) => i.id !== result.id);
    const updatedItem = { ...result, savedAt: new Date().toISOString() };
    saveLocalStudioItems([updatedItem, ...existing]);
    onSavedCountChange?.();

    if (cloudUser?.emailVerified) {
      try {
        await saveStudioItemToCloud(cloudUser.uid, {
          id: updatedItem.id,
          contentType: updatedItem.contentType,
          title: updatedItem.title,
          subject: updatedItem.subject,
          topic: updatedItem.topic,
          classLevel: updatedItem.classLevel,
          language: updatedItem.language,
          level: updatedItem.level,
          summary: updatedItem.summary,
          payloadJson: JSON.stringify(updatedItem),
        });
        setSavedNotice('Saved to your account & Saved Learning.');
      } catch {
        setSavedNotice('Saved locally in this browser.');
      }
    } else {
      setSavedNotice('Saved to Saved Learning (sign in to sync across devices).');
    }
    window.setTimeout(() => setSavedNotice(null), 3000);
  };

  const handleDownload = () => {
    if (!result) return;
    const isText = Boolean(result.markdown);
    const content = isText
      ? `# ${result.title}\n\n${result.subject} · ${result.classLevel} · ${result.level}\n\n${result.summary}\n\n${result.markdown}\n\n${
          result.keyTakeaways?.length ? `## Key Takeaways\n${result.keyTakeaways.map((t) => `- ${t}`).join('\n')}` : ''
        }`
      : JSON.stringify(result, null, 2);
    const blob = new Blob([content], {
      type: isText ? 'text/markdown;charset=utf-8' : 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${result.topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'gyanzy-note'}.${isText ? 'md' : 'json'}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteCurrent = () => {
    if (!result) return;
    const remaining = loadLocalStudioItems().filter((i) => i.id !== result.id);
    saveLocalStudioItems(remaining);
    onSavedCountChange?.();
    setResult(null);
    setSavedNotice(null);
  };

  const handleSaveEdit = () => {
    if (!result) return;
    setResult({ ...result, markdown: editDraft });
    setIsEditing(false);
  };

  const activeCard =
    result?.cards && result.cards.length > 0
      ? result.cards[cardOrder[cardIndex] ?? cardIndex]
      : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
          AI Learning Studio
        </h1>
        <p className="text-sm text-[#6B7280] dark:text-slate-400 mt-1">
          Generate structured study notes, interactive flashcards, visual SVG flowcharts, mind maps, and practice questions for any chapter.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Control Panel */}
        <section className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 space-y-4">
          <div>
            <label htmlFor="studio-subject" className="block text-xs font-semibold text-[#374151] dark:text-slate-200 mb-1.5">
              Subject
            </label>
            <input
              id="studio-subject"
              list="studio-subject-list"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Physics, Mathematics, Biology"
              className="w-full text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#2563EB] dark:focus:ring-[#FBBF24]"
            />
            <datalist id="studio-subject-list">
              {SUBJECT_SUGGESTIONS.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>

          <div>
            <label htmlFor="studio-topic" className="block text-xs font-semibold text-[#374151] dark:text-slate-200 mb-1.5">
              Chapter or Topic
            </label>
            <input
              id="studio-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !loading) void handleGenerate();
              }}
              placeholder="e.g., Ohm's Law, Quadratic Equations, Photosynthesis"
              className="w-full text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#2563EB] dark:focus:ring-[#FBBF24]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="studio-class" className="block text-xs font-semibold text-[#374151] dark:text-slate-200 mb-1.5">
                Class / Grade
              </label>
              <select
                id="studio-class"
                value={classLevel}
                onChange={(e) => setClassLevel(e.target.value)}
                className="w-full text-xs rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-2.5 py-2.5"
              >
                {GRADE_OPTIONS.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="studio-level" className="block text-xs font-semibold text-[#374151] dark:text-slate-200 mb-1.5">
                Depth Level
              </label>
              <select
                id="studio-level"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full text-xs rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-2.5 py-2.5"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Exam Mastery">Exam Mastery</option>
              </select>
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#374151] dark:text-slate-200 mb-1.5">Language</span>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-[#0B1021]">
              {([
                { id: 'both', label: 'EN + NE' },
                { id: 'en', label: 'English' },
                { id: 'ne', label: 'Nepali' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLanguage(opt.id)}
                  className={`py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    language === opt.id
                      ? 'bg-white dark:bg-[#1E294D] text-[#111827] dark:text-white shadow-xs'
                      : 'text-[#6B7280] dark:text-slate-400'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#374151] dark:text-slate-200 mb-2">
              Content Type (10 formats)
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {CONTENT_TYPES.map((ct) => {
                const Icon = ct.icon;
                const active = contentType === ct.id;
                return (
                  <button
                    key={ct.id}
                    type="button"
                    onClick={() => setContentType(ct.id)}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-left text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EFF6FF] dark:bg-[#1E294D] border-[#2563EB] dark:border-[#FBBF24] text-[#1D4ED8] dark:text-[#FBBF24] font-semibold'
                        : 'border-slate-200 dark:border-white/10 text-[#4B5563] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{ct.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void handleGenerate()}
            className="w-full py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {loading ? 'Generating…' : 'Generate Study Material'}
          </button>
        </section>

        {/* Right Result Workspace */}
        <section className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 sm:p-7 min-h-[520px] flex flex-col">
          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 p-4 text-xs sm:text-sm text-red-700 dark:text-red-300 flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={() => void handleGenerate()}
                className="shrink-0 font-semibold underline cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {savedNotice && (
            <div
              role="status"
              className="mb-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/30 px-4 py-2.5 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2"
            >
              <Check className="w-4 h-4 shrink-0" />
              {savedNotice}
            </div>
          )}

          {loading ? (
            <div className="flex-1 flex flex-col items-center justify-center py-20 gap-3 text-center">
              <Loader2 className="w-7 h-7 animate-spin text-[#2563EB] dark:text-[#FBBF24]" />
              <div className="text-sm font-semibold text-[#111827] dark:text-white">
                Creating {CONTENT_TYPES.find((c) => c.id === contentType)?.label.toLowerCase()}…
              </div>
              <p className="text-xs text-[#6B7280] dark:text-slate-400 max-w-sm">
                Structuring {subject} content for “{topic}” ({classLevel}).
              </p>
            </div>
          ) : !result ? (
            <div className="flex-1 flex flex-col items-center justify-center py-16 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] dark:bg-[#1E294D] text-[#2563EB] dark:text-[#FBBF24] inline-flex items-center justify-center">
                <BookOpen className="w-6 h-6" />
              </div>
              <div className="space-y-1 max-w-md">
                <h2 className="font-display text-lg font-bold text-[#111827] dark:text-white">
                  What would you like to study today?
                </h2>
                <p className="text-xs sm:text-sm text-[#6B7280] dark:text-slate-400">
                  Pick a subject, enter any chapter or topic, and choose a format — notes, flashcards, visual flowcharts, mind maps, or exam questions.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                {[
                  { s: 'Science', t: "Ohm's Law", ct: 'flowchart' as StudioContentType },
                  { s: 'Biology', t: 'Photosynthesis', ct: 'mind_map' as StudioContentType },
                  { s: 'Mathematics', t: 'Quadratic Equations', ct: 'flashcards' as StudioContentType },
                  { s: 'History', t: 'Unification of Nepal', ct: 'short_notes' as StudioContentType },
                ].map((ex) => (
                  <button
                    key={ex.t}
                    type="button"
                    onClick={() => {
                      setSubject(ex.s);
                      setTopic(ex.t);
                      setContentType(ex.ct);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-medium text-[#374151] dark:text-slate-200 hover:border-[#2563EB] dark:hover:border-[#FBBF24] cursor-pointer"
                  >
                    {ex.s}: {ex.t}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-5 flex-1">
              {/* Header & Action Bar */}
              <div className="pb-4 border-b border-slate-100 dark:border-white/10 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="text-[11px] font-medium text-[#6B7280] dark:text-slate-400">
                      {result.subject} · {result.classLevel} · {result.level} ·{' '}
                      {CONTENT_TYPES.find((c) => c.id === result.contentType)?.label}
                    </div>
                    <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#111827] dark:text-white">
                      {result.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#4B5563] dark:text-slate-300">
                      {result.summary}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleGenerate(result.contentType)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Regenerate
                  </button>
                  {result.markdown && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isEditing) {
                          setIsEditing(false);
                        } else {
                          setEditDraft(result.markdown || '');
                          setIsEditing(true);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> {isEditing ? 'Cancel Edit' : 'Edit'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSave()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer"
                  >
                    <Bookmark className="w-3.5 h-3.5" /> Save
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Download
                  </button>
                  {onAskTutor && (
                    <button
                      type="button"
                      onClick={() => onAskTutor(result.topic, result.subject)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24] hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
                    >
                      Ask Tutor
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleDeleteCurrent}
                    aria-label="Delete item"
                    className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Body by Content Type */}
              {result.contentType === 'flashcards' && result.cards && result.cards.length > 0 && activeCard && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-slate-400">
                    <span className="font-mono tabular-nums">
                      Card {cardIndex + 1} of {result.cards.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const shuffled = [...cardOrder].sort(() => Math.random() - 0.5);
                        setCardOrder(shuffled);
                        setCardIndex(0);
                        setFlipped(false);
                      }}
                      className="inline-flex items-center gap-1 font-semibold hover:text-[#111827] dark:hover:text-white cursor-pointer"
                    >
                      <Shuffle className="w-3.5 h-3.5" /> Shuffle
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setFlipped((f) => !f)}
                    className="w-full min-h-[240px] rounded-2xl border-2 border-slate-200 dark:border-white/15 bg-[#F8FAFC] dark:bg-[#0B1021] hover:border-[#2563EB] dark:hover:border-[#FBBF24] p-8 flex flex-col items-center justify-center text-center gap-4 transition-colors cursor-pointer"
                  >
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2563EB] dark:text-[#FBBF24]">
                      {flipped ? 'Answer' : activeCard.tag || 'Question'}
                    </span>
                    <div className="font-display text-lg sm:text-xl font-bold text-[#111827] dark:text-white max-w-xl leading-snug">
                      {flipped ? activeCard.back : activeCard.front}
                    </div>
                    {!flipped && activeCard.hint && (
                      <div className="text-xs text-[#6B7280] dark:text-slate-400">
                        Hint: {activeCard.hint}
                      </div>
                    )}
                    <span className="inline-flex items-center gap-1 text-xs text-[#6B7280] dark:text-slate-400 pt-2">
                      <RotateCw className="w-3.5 h-3.5" /> Click card to flip
                    </span>
                  </button>

                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      disabled={cardIndex === 0}
                      onClick={() => {
                        setCardIndex((i) => Math.max(0, i - 1));
                        setFlipped(false);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold cursor-pointer disabled:opacity-40"
                    >
                      <ChevronLeft className="w-4 h-4" /> Previous
                    </button>
                    <button
                      type="button"
                      disabled={cardIndex >= result.cards.length - 1}
                      onClick={() => {
                        setCardIndex((i) => Math.min(result.cards!.length - 1, i + 1));
                        setFlipped(false);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer disabled:opacity-40"
                    >
                      Next <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {result.contentType === 'flowchart' && result.nodes && result.edges && (
                <InteractiveFlowchart nodes={result.nodes} edges={result.edges} title={result.title} />
              )}

              {result.contentType === 'mind_map' && result.root && (
                <InteractiveMindMap root={result.root} title={result.title} />
              )}

              {result.contentType === 'diagram_image' && (
                <div className="space-y-4">
                  {result.imageGenerationAvailable === false && result.imageFallbackNotice && (
                    <div className="rounded-xl bg-amber-50 dark:bg-[#2B2110] border border-amber-200 dark:border-amber-500/30 p-3.5 text-xs text-amber-900 dark:text-amber-100">
                      {result.imageFallbackNotice}
                    </div>
                  )}
                  {result.flowchart && (
                    <InteractiveFlowchart
                      nodes={result.flowchart.nodes}
                      edges={result.flowchart.edges}
                      title={result.title}
                    />
                  )}
                  {result.labels && result.labels.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      {result.labels.map((lbl, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-slate-200 dark:border-white/10 bg-[#F8F9FA] dark:bg-[#0B1021] p-3.5"
                        >
                          <div className="text-xs font-bold text-[#111827] dark:text-white">{lbl.name}</div>
                          <div className="text-xs text-[#4B5563] dark:text-slate-300 mt-1">{lbl.role}</div>
                        </div>
                      ))}
                    </div>
                  )}
                  {result.diagramNotes && <SafeMarkdown content={result.diagramNotes} />}
                </div>
              )}

              {result.markdown && (
                isEditing ? (
                  <div className="space-y-3">
                    <textarea
                      value={editDraft}
                      onChange={(e) => setEditDraft(e.target.value)}
                      rows={16}
                      className="w-full font-mono text-xs sm:text-sm rounded-xl border border-slate-300 dark:border-white/20 bg-[#F8F9FA] dark:bg-[#0B1021] p-4 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSaveEdit}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" /> Apply Changes
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsEditing(false)}
                        className="px-4 py-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-5">
                    <SafeMarkdown content={result.markdown} />
                    {result.keyTakeaways && result.keyTakeaways.length > 0 && (
                      <div className="rounded-xl bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200 dark:border-white/10 p-4 space-y-2">
                        <div className="text-xs font-bold text-[#111827] dark:text-white">Key Takeaways</div>
                        <ul className="space-y-1.5 pl-4 list-disc text-xs sm:text-sm text-[#374151] dark:text-slate-200">
                          {result.keyTakeaways.map((kt, idx) => (
                            <li key={idx}>{kt}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
