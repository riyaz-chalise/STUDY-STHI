import { useEffect, useMemo, useState } from 'react';
import { BookMarked, CheckCircle2, Circle, Clock, Compass, Plus, Trash2 } from 'lucide-react';
import type { User } from 'firebase/auth';
import { GradeBand } from '../types/study';
import {
  ChapterStatus,
  CurriculumChapterRecord,
  CurriculumId,
  deleteChapterFromCloud,
  loadChaptersFromCloud,
  saveChapterToCloud,
  updateChapterStatusInCloud,
} from '../lib/firebase';
import {
  Button,
  EmptyState,
  FieldLabel,
  Input,
  LoadingBlock,
  NoticeBanner,
  PageHeader,
  SectionHeader,
  Select,
  StatCard,
  SurfaceCard,
} from './ui/DesignSystem';

interface CurriculumPageProps {
  gradeBand: GradeBand;
  cloudUser: User | null;
  onNavigate: (path: string) => void;
}

const LOCAL_CHAPTERS_KEY = 'study_sathi_chapters_v1';

const TRACK_INFO: { id: CurriculumId; title: string; scope: string; note: string }[] = [
  {
    id: 'nepal-cdc',
    title: 'Nepal Classes 1–12',
    scope: 'Core school subjects',
    note: 'Track your own chapters alongside your school textbook in English or Nepali.',
  },
  {
    id: 'see',
    title: 'SEE Preparation',
    scope: 'Class 10 board revision',
    note: 'Organize revision units, weak areas, and timed practice goals before exams.',
  },
  {
    id: 'neb',
    title: 'NEB (+2) Track',
    scope: 'Classes 11–12 Science / Mgmt',
    note: 'Structure Physics, Chemistry, Biology, Math, Accountancy, or Economics chapters.',
  },
  {
    id: 'custom',
    title: 'Custom / Future Track',
    scope: 'Self-paced & school sets',
    note: 'Add your own subjects or coaching chapters. International curricula support is planned for a future release.',
  },
];

function loadLocalChapters(): CurriculumChapterRecord[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_CHAPTERS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalChapters(rows: CurriculumChapterRecord[]) {
  try {
    window.localStorage.setItem(LOCAL_CHAPTERS_KEY, JSON.stringify(rows.slice(0, 100)));
  } catch {
    // Ignore
  }
}

const NEXT_STATUS: Record<ChapterStatus, ChapterStatus> = {
  'not-started': 'in-progress',
  'in-progress': 'completed',
  completed: 'not-started',
};

export function CurriculumPage({ gradeBand, cloudUser, onNavigate }: CurriculumPageProps) {
  const [chapters, setChapters] = useState<CurriculumChapterRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [curriculum, setCurriculum] = useState<CurriculumId>(gradeBand === '11-12' ? 'neb' : gradeBand === '9-10' ? 'see' : 'nepal-cdc');
  const [subject, setSubject] = useState('Mathematics');
  const [chapterTitle, setChapterTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [filterTrack, setFilterTrack] = useState<'all' | CurriculumId>('all');

  useEffect(() => {
    let active = true;
    setLoading(true);
    if (cloudUser?.emailVerified) {
      loadChaptersFromCloud(cloudUser.uid)
        .then((rows) => {
          if (active) setChapters(rows);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else {
      setChapters(loadLocalChapters());
      setLoading(false);
    }
    return () => {
      active = false;
    };
  }, [cloudUser]);

  const filtered = useMemo(
    () => (filterTrack === 'all' ? chapters : chapters.filter((c) => c.curriculum === filterTrack)),
    [chapters, filterTrack],
  );

  const completedCount = chapters.filter((c) => c.status === 'completed').length;
  const inProgressCount = chapters.filter((c) => c.status === 'in-progress').length;
  const completionPct = chapters.length > 0 ? Math.round((completedCount / chapters.length) * 100) : 0;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (chapterTitle.trim().length < 2) {
      setError('Enter a chapter title (at least 2 characters).');
      return;
    }
    if (cloudUser?.emailVerified) {
      const created = await saveChapterToCloud(cloudUser.uid, {
        curriculum,
        gradeBand,
        subject: subject.trim() || 'General',
        chapterTitle: chapterTitle.trim(),
        status: 'not-started',
      });
      setChapters((prev) => [created, ...prev]);
    } else {
      const created: CurriculumChapterRecord = {
        id: `local_${Date.now()}`,
        ownerId: cloudUser?.uid || 'local',
        curriculum,
        gradeBand,
        subject: subject.trim() || 'General',
        chapterTitle: chapterTitle.trim(),
        status: 'not-started',
      };
      setChapters((prev) => {
        const next = [created, ...prev];
        saveLocalChapters(next);
        return next;
      });
    }
    setChapterTitle('');
  };

  const handleCycleStatus = async (row: CurriculumChapterRecord) => {
    const nextStatus = NEXT_STATUS[row.status];
    if (cloudUser?.emailVerified && !row.id.startsWith('local_')) {
      await updateChapterStatusInCloud(cloudUser.uid, row.id, nextStatus);
    }
    setChapters((prev) => {
      const next = prev.map((c) => (c.id === row.id ? { ...c, status: nextStatus } : c));
      if (!cloudUser?.emailVerified) saveLocalChapters(next);
      return next;
    });
  };

  const handleDelete = async (id: string) => {
    if (cloudUser?.emailVerified && !id.startsWith('local_')) {
      await deleteChapterFromCloud(cloudUser.uid, id);
    }
    setChapters((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (!cloudUser?.emailVerified) saveLocalChapters(next);
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Class ${gradeBand} · Curriculum`}
        title="Subjects & Chapter Tracker"
        description="Build your own subject-by-chapter study checklist across Nepal Classes 1–12, SEE, NEB, or custom coaching tracks."
        actions={
          <Button variant="secondary" size="sm" onClick={() => onNavigate('/app/notes')}>
            Open Notes Studio
          </Button>
        }
      />

      <NoticeBanner tone="info" title="Honest Curriculum Alignment Note">
        Study Sathi helps you organize your own syllabus and practice concepts in English or Nepali. It does not claim official government endorsement or reprint copyrighted textbooks. International tracks are planned for future expansion.
      </NoticeBanner>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Tracked Chapters" value={chapters.length} icon={BookMarked} />
        <StatCard label="In Progress" value={inProgressCount} icon={Clock} />
        <StatCard label="Completed" value={`${completionPct}%`} hint={`${completedCount} finished`} icon={CheckCircle2} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {TRACK_INFO.map((t) => (
          <SurfaceCard
            key={t.id}
            padding="sm"
            className={`cursor-pointer transition-colors ${filterTrack === t.id ? 'ring-2 ring-[var(--ss-accent)]' : ''}`}
            onClick={() => setFilterTrack((prev) => (prev === t.id ? 'all' : t.id))}
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ss-accent)]">
              <Compass className="w-3.5 h-3.5" /> {t.scope}
            </div>
            <div className="text-sm font-bold mt-1">{t.title}</div>
            <p className="text-xs text-[var(--ss-ink-secondary)] mt-1">{t.note}</p>
          </SurfaceCard>
        ))}
      </div>

      <SurfaceCard>
        <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-3">
            <FieldLabel htmlFor="ch-track">Track</FieldLabel>
            <Select id="ch-track" value={curriculum} onChange={(e) => setCurriculum(e.target.value as CurriculumId)}>
              <option value="nepal-cdc">Nepal Classes 1–12</option>
              <option value="see">SEE Preparation</option>
              <option value="neb">NEB (+2)</option>
              <option value="custom">Custom / Self-Paced</option>
            </Select>
          </div>
          <div className="md:col-span-3">
            <FieldLabel htmlFor="ch-subject">Subject</FieldLabel>
            <Input id="ch-subject" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Mathematics" />
          </div>
          <div className="md:col-span-4">
            <FieldLabel htmlFor="ch-title">Chapter Title</FieldLabel>
            <Input id="ch-title" value={chapterTitle} onChange={(e) => setChapterTitle(e.target.value)} placeholder="e.g. Trigonometry Identities" />
          </div>
          <div className="md:col-span-2">
            <Button type="submit" className="w-full">
              <Plus className="w-4 h-4" /> Add
            </Button>
          </div>
        </form>
        {error && <div className="mt-3"><NoticeBanner tone="danger">{error}</NoticeBanner></div>}
      </SurfaceCard>

      <SurfaceCard className="space-y-4">
        <SectionHeader
          title="My Chapters"
          subtitle={filterTrack === 'all' ? 'Click any chapter status icon to cycle progress.' : `Filtered by ${filterTrack}`}
          action={
            filterTrack !== 'all' ? (
              <Button variant="tertiary" size="sm" onClick={() => setFilterTrack('all')}>Show all</Button>
            ) : undefined
          }
        />
        {loading ? (
          <LoadingBlock label="Loading chapters…" />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={BookMarked}
            title="No chapters added yet"
            description="Add the chapters you are studying this term to track completion and launch AI Notes or practice quizzes quickly."
          />
        ) : (
          <div className="divide-y divide-[var(--ss-border)]">
            {filtered.map((row) => {
              const Icon = row.status === 'completed' ? CheckCircle2 : row.status === 'in-progress' ? Clock : Circle;
              const statusColor =
                row.status === 'completed'
                  ? 'text-[var(--ss-success)]'
                  : row.status === 'in-progress'
                    ? 'text-[var(--ss-warning)]'
                    : 'text-[var(--ss-ink-muted)]';
              return (
                <div key={row.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => handleCycleStatus(row)}
                    className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <Icon className={`w-5 h-5 shrink-0 ${statusColor}`} />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{row.chapterTitle}</div>
                      <div className="text-xs text-[var(--ss-ink-muted)]">
                        {row.subject} · {row.curriculum.toUpperCase()} · Class {row.gradeBand} · {row.status.replace('-', ' ')}
                      </div>
                    </div>
                  </button>
                  <div className="flex items-center gap-1.5">
                    <Button variant="secondary" size="sm" onClick={() => onNavigate('/app/ai-tutor')}>Ask Tutor</Button>
                    <Button variant="tertiary" size="sm" aria-label={`Delete ${row.chapterTitle}`} onClick={() => handleDelete(row.id)}>
                      <Trash2 className="w-4 h-4 text-[var(--ss-danger)]" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SurfaceCard>
    </div>
  );
}
