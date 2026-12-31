import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  FileText,
  ListTodo,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { BrandButton, BrandCard, BrandEmptyState } from './BrandPrimitives';

export interface StudyNote {
  id: string;
  title: string;
  subject: string;
  body: string;
  updatedAt: number;
}

export interface StudyTask {
  id: string;
  title: string;
  subject: string;
  dueDate: string;
  done: boolean;
  createdAt: number;
}

interface NotesAndTasksPanelProps {
  userKey: string;
  initialMode?: 'notes' | 'tasks';
  onNotesChange?: (notes: StudyNote[]) => void;
  onTasksChange?: (tasks: StudyTask[]) => void;
}

const SUBJECT_LIST = ['General', 'Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'Nepali', 'Computer Science'];

export function loadUserNotes(userKey: string): StudyNote[] {
  try {
    const raw = localStorage.getItem(`study-sathi-notes-v1-${userKey}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function loadUserTasks(userKey: string): StudyTask[] {
  try {
    const raw = localStorage.getItem(`study-sathi-tasks-v1-${userKey}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function NotesAndTasksPanel({
  userKey,
  initialMode = 'notes',
  onNotesChange,
  onTasksChange,
}: NotesAndTasksPanelProps) {
  const [mode, setMode] = useState<'notes' | 'tasks'>(initialMode);
  const [notes, setNotes] = useState<StudyNote[]>(() => loadUserNotes(userKey));
  const [tasks, setTasks] = useState<StudyTask[]>(() => loadUserTasks(userKey));
  const [activeNoteId, setActiveNoteId] = useState<string | null>(() => loadUserNotes(userKey)[0]?.id ?? null);
  const [noteQuery, setNoteQuery] = useState('');

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskSubject, setNewTaskSubject] = useState('General');
  const [newTaskDue, setNewTaskDue] = useState('');

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    const n = loadUserNotes(userKey);
    const t = loadUserTasks(userKey);
    setNotes(n);
    setTasks(t);
    setActiveNoteId(n[0]?.id ?? null);
  }, [userKey]);

  useEffect(() => {
    try {
      localStorage.setItem(`study-sathi-notes-v1-${userKey}`, JSON.stringify(notes));
    } catch {
      // Ignore storage error
    }
    onNotesChange?.(notes);
  }, [notes, userKey, onNotesChange]);

  useEffect(() => {
    try {
      localStorage.setItem(`study-sathi-tasks-v1-${userKey}`, JSON.stringify(tasks));
    } catch {
      // Ignore storage error
    }
    onTasksChange?.(tasks);
  }, [tasks, userKey, onTasksChange]);

  const activeNote = notes.find((n) => n.id === activeNoteId) ?? null;

  const filteredNotes = useMemo(() => {
    const q = noteQuery.trim().toLowerCase();
    return notes
      .filter(
        (n) =>
          !q ||
          n.title.toLowerCase().includes(q) ||
          n.subject.toLowerCase().includes(q) ||
          n.body.toLowerCase().includes(q),
      )
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [notes, noteQuery]);

  const handleCreateNote = () => {
    const now = Date.now();
    const note: StudyNote = {
      id: `note-${now}`,
      title: 'Untitled note',
      subject: 'General',
      body: '',
      updatedAt: now,
    };
    setNotes((prev) => [note, ...prev]);
    setActiveNoteId(note.id);
  };

  const handleUpdateNote = (patch: Partial<StudyNote>) => {
    if (!activeNote) return;
    setNotes((prev) =>
      prev.map((n) => (n.id === activeNote.id ? { ...n, ...patch, updatedAt: Date.now() } : n)),
    );
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTaskTitle.trim();
    if (!title) return;
    const task: StudyTask = {
      id: `task-${Date.now()}`,
      title,
      subject: newTaskSubject,
      dueDate: newTaskDue,
      done: false,
      createdAt: Date.now(),
    };
    setTasks((prev) => [task, ...prev]);
    setNewTaskTitle('');
    setNewTaskDue('');
  };

  const openTasksCount = tasks.filter((t) => !t.done).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#111827] dark:text-white">
            {mode === 'notes' ? 'Notes & Study Summaries' : 'Homework & Study Tasks'}
          </h1>
          <p className="text-sm text-[#6B7280] dark:text-slate-400 mt-0.5">
            {mode === 'notes'
              ? 'Capture chapter notes, key formulas, and revision summaries.'
              : `${openTasksCount} open task${openTasksCount === 1 ? '' : 's'} remaining.`}
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMode('notes')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg cursor-pointer ${
              mode === 'notes'
                ? 'bg-white dark:bg-[#FBBF24] text-[#111827] dark:text-[#0B1021] shadow-xs'
                : 'text-[#6B7280] dark:text-slate-300'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Notes ({notes.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('tasks')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg cursor-pointer ${
              mode === 'tasks'
                ? 'bg-white dark:bg-[#FBBF24] text-[#111827] dark:text-[#0B1021] shadow-xs'
                : 'text-[#6B7280] dark:text-slate-300'
            }`}
          >
            <ListTodo className="w-3.5 h-3.5" />
            Homework ({openTasksCount})
          </button>
        </div>
      </div>

      {mode === 'notes' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[480px]">
          <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-3 space-y-3 flex flex-col">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={noteQuery}
                  onChange={(e) => setNoteQuery(e.target.value)}
                  placeholder="Search notes…"
                  className="w-full text-xs rounded-lg border border-slate-200 dark:border-white/10 bg-[#F8F9FA] dark:bg-[#0B1021] pl-8 pr-3 py-2"
                />
              </div>
              <BrandButton size="sm" onClick={handleCreateNote} aria-label="Create note">
                <Plus className="w-4 h-4" />
              </BrandButton>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5">
              {filteredNotes.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#6B7280] dark:text-slate-400">
                  No notes yet. Click + to create one.
                </div>
              ) : (
                filteredNotes.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => setActiveNoteId(n.id)}
                    className={`w-full text-left rounded-xl p-3 border transition-colors cursor-pointer ${
                      n.id === activeNoteId
                        ? 'bg-[#EFF6FF] dark:bg-[#1E294D] border-[#2563EB] dark:border-[#FBBF24]'
                        : 'border-transparent hover:bg-slate-50 dark:hover:bg-white/5'
                    }`}
                  >
                    <div className="text-xs font-bold text-[#111827] dark:text-white truncate">
                      {n.title || 'Untitled note'}
                    </div>
                    <div className="text-[11px] text-[#6B7280] dark:text-slate-400 mt-0.5 truncate">
                      {n.subject} · {new Date(n.updatedAt).toLocaleDateString()}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-8">
            {activeNote ? (
              <BrandCard className="h-full flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-white/10">
                  <input
                    type="text"
                    value={activeNote.title}
                    onChange={(e) => handleUpdateNote({ title: e.target.value })}
                    placeholder="Note title"
                    className="flex-1 min-w-[200px] font-display text-xl font-bold bg-transparent text-[#111827] dark:text-white focus:outline-none"
                  />
                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Note subject"
                      value={activeNote.subject}
                      onChange={(e) => handleUpdateNote({ subject: e.target.value })}
                      className="text-xs rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-2.5 py-1.5"
                    >
                      {SUBJECT_LIST.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      aria-label="Delete note"
                      onClick={() => {
                        setNotes((prev) => prev.filter((n) => n.id !== activeNote.id));
                        setActiveNoteId(null);
                      }}
                      className="p-2 rounded-lg text-red-600 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <textarea
                  value={activeNote.body}
                  onChange={(e) => handleUpdateNote({ body: e.target.value })}
                  placeholder="Write formulas, summaries, key definitions, or revision notes…"
                  className="flex-1 min-h-[340px] bg-transparent text-sm leading-7 text-[#1F2937] dark:text-slate-100 resize-none focus:outline-none"
                />
              </BrandCard>
            ) : (
              <BrandEmptyState
                icon={<FileText className="w-5 h-5" />}
                title="Create your first study note"
                description="Keep chapter summaries, formulas, and exam reminders organized by subject. Notes are saved locally under your profile and included in JSON exports."
                action={<BrandButton onClick={handleCreateNote}>New Note</BrandButton>}
              />
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <BrandCard>
            <form onSubmit={handleAddTask} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-5">
                <label className="block text-xs font-medium text-[#6B7280] dark:text-slate-400 mb-1">
                  Homework / Task
                </label>
                <input
                  type="text"
                  required
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="e.g., Finish trigonometry exercise 4.2"
                  className="w-full text-sm rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3 py-2.5"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-[#6B7280] dark:text-slate-400 mb-1">
                  Subject
                </label>
                <select
                  value={newTaskSubject}
                  onChange={(e) => setNewTaskSubject(e.target.value)}
                  className="w-full text-sm rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3 py-2.5"
                >
                  {SUBJECT_LIST.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#6B7280] dark:text-slate-400 mb-1">
                  Due Date
                </label>
                <input
                  type="date"
                  value={newTaskDue}
                  onChange={(e) => setNewTaskDue(e.target.value)}
                  className="w-full text-sm rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-2.5 py-2.5"
                />
              </div>
              <div className="sm:col-span-2">
                <BrandButton type="submit" className="w-full">
                  <Plus className="w-4 h-4" />
                  Add
                </BrandButton>
              </div>
            </form>
          </BrandCard>

          {tasks.length === 0 ? (
            <BrandEmptyState
              icon={<ListTodo className="w-5 h-5" />}
              title="No homework tasks yet"
              description="Add assignments, revision goals, or practice sheets with due dates to keep your study week calm and structured."
            />
          ) : (
            <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 divide-y divide-slate-100 dark:divide-white/5">
              {tasks.map((t) => (
                <div key={t.id} className="p-4 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setTasks((prev) =>
                        prev.map((item) => (item.id === t.id ? { ...item, done: !item.done } : item)),
                      )
                    }
                    className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                  >
                    {t.done ? (
                      <CheckCircle2 className="w-5 h-5 text-[#059669] dark:text-[#10B981] shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-300 dark:text-slate-600 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div
                        className={`text-sm font-medium truncate ${
                          t.done ? 'line-through text-[#9CA3AF]' : 'text-[#111827] dark:text-white'
                        }`}
                      >
                        {t.title}
                      </div>
                      <div className="text-[11px] text-[#6B7280] dark:text-slate-400">
                        {t.subject}
                        {t.dueDate ? ` · Due ${t.dueDate}` : ''}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    aria-label="Delete task"
                    onClick={() => setTasks((prev) => prev.filter((item) => item.id !== t.id))}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
