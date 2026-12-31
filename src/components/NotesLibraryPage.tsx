import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  FileText,
  PenTool,
  Printer,
  Save,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { GradeBand, LanguagePref } from '../types/study';
import {
  deleteStudyNoteFromCloud,
  loadStudyNotesFromCloud,
  saveStudyNoteToCloud,
  StudyNoteRecord,
} from '../lib/firebase';
import { trackEvent } from '../lib/analytics';
import {
  Button,
  EmptyState,
  FieldLabel,
  Input,
  LoadingBlock,
  NoticeBanner,
  PageHeader,
  SectionHeader,
  SegmentedTabs,
  Select,
  SurfaceCard,
  Textarea,
} from './ui/DesignSystem';

interface GeneratedNotes {
  title: string;
  summary: string;
  keyDefinitions: { term: string; meaning: string }[];
  formulasOrRules: string[];
  bulletNotes: string[];
  examTips: string[];
  nepaliRecap: string;
}

interface WritingFeedback {
  overallSummary: string;
  scores: { clarity: number; structure: number; grammar: number; relevance: number };
  strengths: string[];
  fixes: string[];
  sampleOpeningImprovement: string;
}

interface NotesLibraryPageProps {
  gradeBand: GradeBand;
  cloudUser: User | null;
  onNavigate: (path: string) => void;
  onEarnXp?: (xp: number, label: string) => void;
}

const LOCAL_NOTES_KEY = 'study_sathi_personal_notes_v1';
const SUBJECT_OPTIONS = ['Mathematics', 'Science', 'English', 'Nepali', 'Social Studies', 'Computer', 'Accountancy', 'Physics', 'Chemistry', 'Biology', 'Economics'];

function loadLocalNotes(): StudyNoteRecord[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_NOTES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalNotes(notes: StudyNoteRecord[]) {
  try {
    window.localStorage.setItem(LOCAL_NOTES_KEY, JSON.stringify(notes.slice(0, 60)));
  } catch {
    // Ignore storage quota errors
  }
}

export function NotesLibraryPage({ gradeBand, cloudUser, onNavigate, onEarnXp }: NotesLibraryPageProps) {
  const [tab, setTab] = useState<'generator' | 'library' | 'writing'>('generator');
  const [notes, setNotes] = useState<StudyNoteRecord[]>([]);
  const [loadingLibrary, setLoadingLibrary] = useState(true);
  const [search, setSearch] = useState('');
  const [filterSubject, setFilterSubject] = useState('All');

  // AI Notes Generator state
  const [subject, setSubject] = useState('Science');
  const [topic, setTopic] = useState('');
  const [sourceText, setSourceText] = useState('');
  const [language, setLanguage] = useState<LanguagePref>('both');
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [generated, setGenerated] = useState<GeneratedNotes | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  // Writing & Homework Studio state
  const [writingType, setWritingType] = useState('Essay');
  const [writingPrompt, setWritingPrompt] = useState('');
  const [draft, setDraft] = useState('');
  const [checkingWriting, setCheckingWriting] = useState(false);
  const [writingError, setWritingError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<WritingFeedback | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingLibrary(true);
    if (cloudUser?.emailVerified) {
      loadStudyNotesFromCloud(cloudUser.uid)
        .then((rows) => {
          if (active) setNotes(rows);
        })
        .finally(() => {
          if (active) setLoadingLibrary(false);
        });
    } else {
      setNotes(loadLocalNotes());
      setLoadingLibrary(false);
    }
    return () => {
      active = false;
    };
  }, [cloudUser]);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter((n) => {
      if (filterSubject !== 'All' && n.subject !== filterSubject) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.subject.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q)
      );
    });
  }, [notes, search, filterSubject]);

  const persistNote = async (input: Omit<StudyNoteRecord, 'id' | 'ownerId'>) => {
    setSaveMessage(null);
    if (cloudUser?.emailVerified) {
      const saved = await saveStudyNoteToCloud(cloudUser.uid, input);
      setNotes((prev) => [saved, ...prev]);
      setSaveMessage('Saved to your cloud document library.');
    } else {
      const local: StudyNoteRecord = {
        id: `local_${Date.now()}`,
        ownerId: cloudUser?.uid || 'local',
        ...input,
      };
      setNotes((prev) => {
        const next = [local, ...prev];
        saveLocalNotes(next);
        return next;
      });
      setSaveMessage('Saved locally on this device. Verify your email to sync across devices.');
    }
    trackEvent('note_saved', input.subject, cloudUser?.uid);
    onEarnXp?.(15, 'Note saved');
  };

  const handleDeleteNote = async (noteId: string) => {
    if (cloudUser?.emailVerified && !noteId.startsWith('local_')) {
      await deleteStudyNoteFromCloud(cloudUser.uid, noteId);
    }
    setNotes((prev) => {
      const next = prev.filter((n) => n.id !== noteId);
      if (!cloudUser?.emailVerified) saveLocalNotes(next);
      return next;
    });
  };

  const handleGenerateNotes = async () => {
    setGenError(null);
    setSaveMessage(null);
    if (!topic.trim() && sourceText.trim().length < 20) {
      setGenError('Enter a chapter topic or paste at least 20 characters of textbook text.');
      return;
    }
    setGenerating(true);
    try {
      const resp = await fetch('/api/study/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gradeBand, subject, topic: topic.trim(), sourceText: sourceText.trim(), language }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setGenError(data?.error || 'Could not generate study notes right now.');
        return;
      }
      setGenerated(data as GeneratedNotes);
      trackEvent('ai_notes', subject, cloudUser?.uid);
      onEarnXp?.(20, 'Notes generated');
    } catch {
      setGenError('Network error while contacting the AI notes engine. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveGenerated = async () => {
    if (!generated) return;
    const lines: string[] = [
      generated.summary,
      '',
      'Key Definitions:',
      ...generated.keyDefinitions.map((d) => `- ${d.term}: ${d.meaning}`),
      '',
      'Formulas & Rules:',
      ...generated.formulasOrRules.map((f) => `- ${f}`),
      '',
      'Core Notes:',
      ...generated.bulletNotes.map((b) => `- ${b}`),
      '',
      'Exam Tips:',
      ...generated.examTips.map((t) => `- ${t}`),
    ];
    await persistNote({
      title: generated.title,
      subject,
      gradeBand,
      kind: 'note',
      content: lines.join('\n'),
      nepaliRecap: generated.nepaliRecap,
    });
  };

  const handleCheckWriting = async () => {
    setWritingError(null);
    if (draft.trim().length < 30) {
      setWritingError('Write at least 30 characters in your draft before requesting feedback.');
      return;
    }
    setCheckingWriting(true);
    try {
      const resp = await fetch('/api/study/writing-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gradeBand,
          writingType,
          prompt: writingPrompt.trim(),
          draft: draft.trim(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setWritingError(data?.error || 'Could not review your writing right now.');
        return;
      }
      setFeedback(data as WritingFeedback);
      trackEvent('ai_chat', 'writing-studio', cloudUser?.uid);
      onEarnXp?.(20, 'Writing reviewed');
    } catch {
      setWritingError('Network error while reviewing your draft. Please try again.');
    } finally {
      setCheckingWriting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Class ${gradeBand} · Workspace`}
        title="Notes, Library & Writing Studio"
        description="Generate crisp chapter notes, review essays and long answers without copy-paste cheating, and organize everything in your personal library."
        actions={
          <Button variant="secondary" size="sm" onClick={() => onNavigate('/app/exams')}>
            Practice Quiz
          </Button>
        }
      />

      <SegmentedTabs
        value={tab}
        onChange={setTab}
        options={[
          { value: 'generator', label: 'AI Notes Generator' },
          { value: 'library', label: `My Library (${notes.length})` },
          { value: 'writing', label: 'Writing Studio' },
        ]}
      />

      {saveMessage && (
        <NoticeBanner tone="success">{saveMessage}</NoticeBanner>
      )}

      {tab === 'generator' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <SurfaceCard className="lg:col-span-5 space-y-4">
            <SectionHeader title="Create Revision Notes" subtitle="Enter a topic or paste your textbook paragraph." />
            <div>
              <FieldLabel htmlFor="notes-subject">Subject</FieldLabel>
              <Select id="notes-subject" value={subject} onChange={(e) => setSubject(e.target.value)}>
                {SUBJECT_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="notes-topic">Chapter or Topic</FieldLabel>
              <Input
                id="notes-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Newton's Laws of Motion or Photosynthesis"
              />
            </div>
            <div>
              <FieldLabel htmlFor="notes-lang">Language</FieldLabel>
              <Select id="notes-lang" value={language} onChange={(e) => setLanguage(e.target.value as LanguagePref)}>
                <option value="both">English + Nepali recap</option>
                <option value="en">English only</option>
                <option value="ne">Nepali (Devanagari)</option>
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="notes-source">Paste source text (optional)</FieldLabel>
              <Textarea
                id="notes-source"
                rows={4}
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                placeholder="Paste a section from your own notes or summary to convert into structured revision bullets..."
              />
            </div>
            {genError && <NoticeBanner tone="danger">{genError}</NoticeBanner>}
            <Button onClick={handleGenerateNotes} loading={generating} className="w-full">
              <Sparkles className="w-4 h-4" />
              {generating ? 'Generating Notes…' : 'Generate Study Notes'}
            </Button>
          </SurfaceCard>

          <SurfaceCard className="lg:col-span-7 space-y-4">
            {!generated ? (
              <EmptyState
                icon={BookOpen}
                title="No notes generated yet"
                description="Choose a subject and chapter on the left to build structured definitions, formulas, exam tips, and a Nepali recap."
              />
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-[var(--ss-accent)]">{subject} · Class {gradeBand}</div>
                    <h2 className="text-xl font-bold tracking-tight mt-0.5">{generated.title}</h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="secondary" size="sm" onClick={() => window.print()}>
                      <Printer className="w-3.5 h-3.5" /> Print
                    </Button>
                    <Button size="sm" onClick={handleSaveGenerated}>
                      <Save className="w-3.5 h-3.5" /> Save to Library
                    </Button>
                  </div>
                </div>

                <p className="text-sm text-[var(--ss-ink-secondary)] leading-relaxed">{generated.summary}</p>

                {generated.keyDefinitions.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-[var(--ss-ink-muted)]">Key Definitions</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {generated.keyDefinitions.map((d, i) => (
                        <div key={i} className="p-3 rounded-[var(--ss-radius-control)] bg-[var(--ss-surface-muted)] border border-[var(--ss-border)]">
                          <div className="text-xs font-bold">{d.term}</div>
                          <div className="text-xs text-[var(--ss-ink-secondary)] mt-1">{d.meaning}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {generated.formulasOrRules.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-[var(--ss-ink-muted)]">Formulas & Rules</div>
                    <ul className="space-y-1.5">
                      {generated.formulasOrRules.map((f, i) => (
                        <li key={i} className="text-xs font-mono px-3 py-2 rounded-[var(--ss-radius-control)] bg-[var(--ss-accent-soft)] text-[var(--ss-ink)]">
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-[var(--ss-ink-muted)]">Revision Points</div>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-[var(--ss-ink-secondary)]">
                    {generated.bulletNotes.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>

                {generated.examTips.length > 0 && (
                  <NoticeBanner tone="info" title="Exam Tips">
                    <ul className="list-disc pl-4 space-y-0.5 mt-1">
                      {generated.examTips.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </NoticeBanner>
                )}

                {generated.nepaliRecap && (
                  <div className="p-3.5 rounded-[var(--ss-radius-control)] bg-[var(--ss-surface-muted)] border border-[var(--ss-border)]">
                    <div className="text-xs font-semibold mb-1">Nepali Recap</div>
                    <p className="text-sm text-[var(--ss-ink-secondary)]">{generated.nepaliRecap}</p>
                  </div>
                )}
              </div>
            )}
          </SurfaceCard>
        </div>
      )}

      {tab === 'library' && (
        <div className="space-y-4">
          <SurfaceCard padding="sm" className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--ss-ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search saved notes, summaries, or drafts…"
                className="pl-9"
              />
            </div>
            <Select value={filterSubject} onChange={(e) => setFilterSubject(e.target.value)} className="sm:w-48">
              <option value="All">All subjects</option>
              {SUBJECT_OPTIONS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
          </SurfaceCard>

          {loadingLibrary ? (
            <LoadingBlock label="Loading your document library…" />
          ) : filteredNotes.length === 0 ? (
            <SurfaceCard>
              <EmptyState
                icon={FileText}
                title="Your library is empty"
                description="Generate AI chapter notes or save a draft from the Writing Studio to keep all your study documents in one place."
                action={
                  <Button size="sm" onClick={() => setTab('generator')}>
                    Generate First Note
                  </Button>
                }
              />
            </SurfaceCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredNotes.map((item) => (
                <SurfaceCard key={item.id} className="flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-[var(--ss-accent)]">
                        {item.subject} · Class {item.gradeBand} · {item.kind}
                      </div>
                      <h3 className="text-base font-bold truncate mt-0.5">{item.title}</h3>
                    </div>
                    <Button
                      variant="tertiary"
                      size="sm"
                      aria-label={`Delete ${item.title}`}
                      onClick={() => handleDeleteNote(item.id)}
                    >
                      <Trash2 className="w-4 h-4 text-[var(--ss-danger)]" />
                    </Button>
                  </div>
                  <p className="text-xs text-[var(--ss-ink-secondary)] whitespace-pre-line line-clamp-6">
                    {item.content}
                  </p>
                  {item.nepaliRecap && (
                    <div className="text-xs px-3 py-2 rounded-[var(--ss-radius-control)] bg-[var(--ss-surface-muted)] text-[var(--ss-ink-secondary)]">
                      {item.nepaliRecap}
                    </div>
                  )}
                </SurfaceCard>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'writing' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <SurfaceCard className="lg:col-span-6 space-y-4">
            <SectionHeader title="Writing & Homework Studio" subtitle="Get rubric feedback on essays, letters, stories, and long answers." />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <FieldLabel htmlFor="writing-type">Format</FieldLabel>
                <Select id="writing-type" value={writingType} onChange={(e) => setWritingType(e.target.value)}>
                  <option value="Essay">Essay</option>
                  <option value="Formal Letter">Formal Letter</option>
                  <option value="Story">Story</option>
                  <option value="Long Answer">Long Answer</option>
                  <option value="Paragraph">Paragraph</option>
                </Select>
              </div>
              <div>
                <FieldLabel htmlFor="writing-subject">Subject</FieldLabel>
                <Select id="writing-subject" value={subject} onChange={(e) => setSubject(e.target.value)}>
                  <option value="English">English</option>
                  <option value="Nepali">Nepali</option>
                  <option value="Social Studies">Social Studies</option>
                  <option value="Science">Science</option>
                </Select>
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="writing-prompt">Question or Topic</FieldLabel>
              <Input
                id="writing-prompt"
                value={writingPrompt}
                onChange={(e) => setWritingPrompt(e.target.value)}
                placeholder="e.g. Importance of Renewable Energy in Nepal"
              />
            </div>
            <div>
              <FieldLabel htmlFor="writing-draft">Your Draft</FieldLabel>
              <Textarea
                id="writing-draft"
                rows={8}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write your own draft here. Study Sathi coaches structure, grammar, and clarity without replacing your voice."
              />
            </div>
            {writingError && <NoticeBanner tone="danger">{writingError}</NoticeBanner>}
            <div className="flex flex-wrap gap-2">
              <Button onClick={handleCheckWriting} loading={checkingWriting}>
                <PenTool className="w-4 h-4" />
                {checkingWriting ? 'Reviewing Draft…' : 'Get Coaching Feedback'}
              </Button>
              <Button
                variant="secondary"
                disabled={draft.trim().length < 10}
                onClick={() =>
                  persistNote({
                    title: writingPrompt.trim() || `${writingType} Draft`,
                    subject,
                    gradeBand,
                    kind: 'writing',
                    content: draft.trim(),
                  })
                }
              >
                <Save className="w-4 h-4" /> Save Draft
              </Button>
            </div>
          </SurfaceCard>

          <SurfaceCard className="lg:col-span-6 space-y-4">
            {!feedback ? (
              <EmptyState
                icon={PenTool}
                title="Ready to review your draft"
                description="Paste or write your draft on the left to receive clarity, structure, grammar, and relevance scores plus concrete edits."
              />
            ) : (
              <div className="space-y-4">
                <SectionHeader title="Writing Rubric" subtitle={feedback.overallSummary} />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {Object.entries(feedback.scores).map(([k, v]) => (
                    <div key={k} className="p-3 rounded-[var(--ss-radius-control)] bg-[var(--ss-surface-muted)] border border-[var(--ss-border)] text-center">
                      <div className="text-[11px] font-medium capitalize text-[var(--ss-ink-muted)]">{k}</div>
                      <div className="text-xl font-mono font-bold mt-0.5">{v}/10</div>
                    </div>
                  ))}
                </div>
                <div>
                  <div className="text-xs font-semibold text-[var(--ss-success)] mb-1">What works well</div>
                  <ul className="list-disc pl-5 text-sm text-[var(--ss-ink-secondary)] space-y-1">
                    {feedback.strengths.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
                <div>
                  <div className="text-xs font-semibold text-[var(--ss-warning)] mb-1">How to strengthen it</div>
                  <ul className="list-disc pl-5 text-sm text-[var(--ss-ink-secondary)] space-y-1">
                    {feedback.fixes.map((f, i) => <li key={i}>{f}</li>)}
                  </ul>
                </div>
                <NoticeBanner tone="info" title="Stronger Opening Example">
                  {feedback.sampleOpeningImprovement}
                </NoticeBanner>
              </div>
            )}
          </SurfaceCard>
        </div>
      )}
    </div>
  );
}
