import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Download,
  MessageSquare,
  Search,
  Trash2,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  StudioResult,
  loadLocalStudioItems,
  saveLocalStudioItems,
} from './LearningStudioPage';
import {
  TutorThread,
  loadLocalTutorThreads,
  saveLocalTutorThreads,
} from './AiTutorPage';
import {
  SavedMockAttempt,
  loadLocalMockAttempts,
  saveLocalMockAttempts,
} from './MockTestPage';
import {
  deleteMockAttemptFromCloud,
  deleteStudioItemFromCloud,
  deleteTutorThreadFromCloud,
} from '../lib/firebase';

type SavedTab = 'all' | 'studio' | 'tutor' | 'mocks';

interface SavedLearningPageProps {
  cloudUser: User | null;
  onOpenStudioItem: (item: StudioResult) => void;
  onOpenTutorThread: (thread: TutorThread) => void;
  onOpenMockAttempt: (attempt: SavedMockAttempt) => void;
  onNavigate: (path: string) => void;
}

export function SavedLearningPage({
  cloudUser,
  onOpenStudioItem,
  onOpenTutorThread,
  onOpenMockAttempt,
  onNavigate,
}: SavedLearningPageProps) {
  const [tab, setTab] = useState<SavedTab>('all');
  const [query, setQuery] = useState('');
  const [studioItems, setStudioItems] = useState<StudioResult[]>(() => loadLocalStudioItems());
  const [tutorThreads, setTutorThreads] = useState<TutorThread[]>(() => loadLocalTutorThreads());
  const [mockAttempts, setMockAttempts] = useState<SavedMockAttempt[]>(() => loadLocalMockAttempts());

  const q = query.trim().toLowerCase();

  const filteredStudio = useMemo(
    () =>
      studioItems.filter(
        (i) =>
          !q ||
          i.title.toLowerCase().includes(q) ||
          i.subject.toLowerCase().includes(q) ||
          i.topic.toLowerCase().includes(q),
      ),
    [studioItems, q],
  );

  const filteredThreads = useMemo(
    () =>
      tutorThreads.filter(
        (t) =>
          !q ||
          t.title.toLowerCase().includes(q) ||
          t.subject.toLowerCase().includes(q),
      ),
    [tutorThreads, q],
  );

  const filteredMocks = useMemo(
    () =>
      mockAttempts.filter(
        (m) =>
          !q ||
          m.title.toLowerCase().includes(q) ||
          m.subject.toLowerCase().includes(q) ||
          m.topic.toLowerCase().includes(q),
      ),
    [mockAttempts, q],
  );

  const deleteStudio = async (id: string) => {
    const next = studioItems.filter((i) => i.id !== id);
    setStudioItems(next);
    saveLocalStudioItems(next);
    if (cloudUser?.emailVerified) {
      await deleteStudioItemFromCloud(cloudUser.uid, id).catch(() => {});
    }
  };

  const deleteThread = async (id: string) => {
    const next = tutorThreads.filter((t) => t.id !== id);
    setTutorThreads(next);
    saveLocalTutorThreads(next);
    if (cloudUser?.emailVerified) {
      await deleteTutorThreadFromCloud(cloudUser.uid, id).catch(() => {});
    }
  };

  const deleteMock = async (id: string) => {
    const next = mockAttempts.filter((m) => m.id !== id);
    setMockAttempts(next);
    saveLocalMockAttempts(next);
    if (cloudUser?.emailVerified) {
      await deleteMockAttemptFromCloud(cloudUser.uid, id).catch(() => {});
    }
  };

  const exportAllJson = () => {
    const blob = new Blob(
      [JSON.stringify({ studioItems, tutorThreads, mockAttempts }, null, 2)],
      { type: 'application/json;charset=utf-8' },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gyanzy-saved-learning-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalCount = studioItems.length + tutorThreads.length + mockAttempts.length;
  const visibleEmpty =
    (tab === 'all' && filteredStudio.length + filteredThreads.length + filteredMocks.length === 0) ||
    (tab === 'studio' && filteredStudio.length === 0) ||
    (tab === 'tutor' && filteredThreads.length === 0) ||
    (tab === 'mocks' && filteredMocks.length === 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
            Saved Learning
          </h1>
          <p className="text-sm text-[#6B7280] dark:text-slate-400 mt-1">
            {totalCount === 0
              ? 'Save study notes, diagrams, tutor conversations, and mock test reports here.'
              : `${studioItems.length} study items · ${tutorThreads.length} tutor chats · ${mockAttempts.length} mock reports`}
          </p>
        </div>
        {totalCount > 0 && (
          <button
            type="button"
            onClick={exportAllJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export All (JSON)
          </button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#131A33] self-start">
          {([
            { id: 'all', label: 'All' },
            { id: 'studio', label: 'Studio' },
            { id: 'tutor', label: 'Tutor' },
            { id: 'mocks', label: 'Mock Tests' },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
                tab === t.id
                  ? 'bg-white dark:bg-[#1E294D] text-[#111827] dark:text-white shadow-xs'
                  : 'text-[#6B7280] dark:text-slate-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search saved learning…"
            className="w-full text-xs rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] pl-9 pr-3 py-2"
          />
        </div>
      </div>

      {visibleEmpty ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-white dark:bg-[#131A33] py-14 px-6 text-center space-y-4">
          <div className="text-sm font-semibold text-[#111827] dark:text-white">
            Nothing saved here yet
          </div>
          <p className="text-xs text-[#6B7280] dark:text-slate-400 max-w-sm mx-auto">
            Generate notes, flashcards, flowcharts, ask your AI Tutor, or complete a Mock Test to build your personal revision library.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('/app/studio')}
              className="px-4 py-2 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer"
            >
              Open Learning Studio
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/app/tutor')}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold cursor-pointer"
            >
              Ask AI Tutor
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {(tab === 'all' || tab === 'studio') && filteredStudio.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-sm font-bold text-[#111827] dark:text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#2563EB] dark:text-[#FBBF24]" /> Learning Studio ({filteredStudio.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredStudio.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="text-[11px] text-[#6B7280] dark:text-slate-400">
                        {item.subject} · {item.classLevel} · {item.contentType.replace(/_/g, ' ')}
                      </div>
                      <div className="font-display font-bold text-sm text-[#111827] dark:text-white line-clamp-1">
                        {item.title}
                      </div>
                      <p className="text-xs text-[#6B7280] dark:text-slate-400 line-clamp-2">{item.summary}</p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-white/5">
                      <button
                        type="button"
                        onClick={() => onOpenStudioItem(item)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24] hover:underline cursor-pointer"
                      >
                        Open <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteStudio(item.id)}
                        aria-label={`Delete ${item.title}`}
                        className="p-1 text-slate-400 hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(tab === 'all' || tab === 'tutor') && filteredThreads.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-sm font-bold text-[#111827] dark:text-white flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#059669] dark:text-[#10B981]" /> AI Tutor Conversations ({filteredThreads.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredThreads.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-4 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenTutorThread(t)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <div className="font-display font-bold text-sm text-[#111827] dark:text-white truncate">
                        {t.title}
                      </div>
                      <div className="text-[11px] text-[#6B7280] dark:text-slate-400 mt-0.5">
                        {t.subject} · {t.messages.length} messages
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteThread(t.id)}
                      aria-label={`Delete ${t.title}`}
                      className="p-1.5 text-slate-400 hover:text-red-500 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(tab === 'all' || tab === 'mocks') && filteredMocks.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-sm font-bold text-[#111827] dark:text-white flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-[#7C3AED] dark:text-[#A78BFA]" /> Mock Test Reports ({filteredMocks.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredMocks.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-4 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenMockAttempt(m)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <div className="font-display font-bold text-sm text-[#111827] dark:text-white truncate">
                        {m.title}
                      </div>
                      <div className="text-[11px] text-[#6B7280] dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                        {m.subject} · {m.percentage}% ({m.totalAwarded}/{m.totalMax} marks)
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteMock(m.id)}
                      aria-label={`Delete ${m.title}`}
                      className="p-1.5 text-slate-400 hover:text-red-500 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
