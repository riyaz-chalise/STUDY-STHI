import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, FileText, ListTodo, MessageSquare, Search, X } from 'lucide-react';
import type { ChatConversation } from './ChatTutorWorkspace';
import type { StudyNote, StudyTask } from './NotesAndTasksPanel';
import type { MistakeItem } from '../types/study';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  conversations: ChatConversation[];
  notes: StudyNote[];
  tasks: StudyTask[];
  mistakes: MistakeItem[];
  onSelectTarget: (target: 'tutor' | 'notes' | 'tasks' | 'packs') => void;
}

export function GlobalSearchModal({
  open,
  onClose,
  conversations,
  notes,
  tasks,
  mistakes,
  onSelectTarget,
}: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'chats' | 'notes' | 'tasks' | 'mistakes'>('all');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list: { id: string; kind: 'chats' | 'notes' | 'tasks' | 'mistakes'; title: string; subtitle: string; target: 'tutor' | 'notes' | 'tasks' | 'packs' }[] = [];

    if (filter === 'all' || filter === 'chats') {
      conversations.forEach((c) => {
        if (!q || c.title.toLowerCase().includes(q) || c.subject.toLowerCase().includes(q)) {
          list.push({ id: c.id, kind: 'chats', title: c.title, subtitle: `${c.subject} · AI Chat`, target: 'tutor' });
        }
      });
    }
    if (filter === 'all' || filter === 'notes') {
      notes.forEach((n) => {
        if (!q || n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q) || n.subject.toLowerCase().includes(q)) {
          list.push({ id: n.id, kind: 'notes', title: n.title || 'Untitled note', subtitle: `${n.subject} · Note`, target: 'notes' });
        }
      });
    }
    if (filter === 'all' || filter === 'tasks') {
      tasks.forEach((t) => {
        if (!q || t.title.toLowerCase().includes(q) || t.subject.toLowerCase().includes(q)) {
          list.push({ id: t.id, kind: 'tasks', title: t.title, subtitle: `${t.subject} · ${t.done ? 'Done' : 'Task'}`, target: 'tasks' });
        }
      });
    }
    if (filter === 'all' || filter === 'mistakes') {
      mistakes.forEach((m) => {
        if (!q || m.question.toLowerCase().includes(q) || m.subject.toLowerCase().includes(q)) {
          list.push({ id: m.id, kind: 'mistakes', title: m.question, subtitle: `${m.subject} · Mistake Vault`, target: 'packs' });
        }
      });
    }
    return list.slice(0, 20);
  }, [query, filter, conversations, notes, tasks, mistakes]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4 bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Global workspace search"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/15 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-white/10">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search conversations, notes, tasks, or mistakes…"
            className="flex-1 bg-transparent text-sm text-[#111827] dark:text-white focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="text-[11px] font-mono px-2 py-0.5 rounded border border-slate-200 dark:border-white/15 text-[#6B7280] cursor-pointer"
          >
            Esc
          </button>
        </div>

        <div className="px-4 py-2 border-b border-slate-100 dark:border-white/5 flex flex-wrap gap-1.5 text-[11px] font-semibold">
          {(['all', 'chats', 'notes', 'tasks', 'mistakes'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-2.5 py-1 rounded-md capitalize cursor-pointer ${
                filter === tab
                  ? 'bg-[#EFF6FF] dark:bg-[#1E294D] text-[#1D4ED8] dark:text-[#FBBF24]'
                  : 'text-[#6B7280] dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="max-h-[360px] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#6B7280] dark:text-slate-400">
              {query ? `No results for "${query}".` : 'Your chats, notes, tasks, and Mistake Vault items will appear here.'}
            </div>
          ) : (
            results.map((item) => {
              const Icon =
                item.kind === 'chats'
                  ? MessageSquare
                  : item.kind === 'notes'
                    ? FileText
                    : item.kind === 'tasks'
                      ? ListTodo
                      : BookOpen;
              return (
                <button
                  key={`${item.kind}-${item.id}`}
                  type="button"
                  onClick={() => {
                    onSelectTarget(item.target);
                    onClose();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 text-left cursor-pointer"
                >
                  <Icon className="w-4 h-4 text-[#2563EB] dark:text-[#FBBF24] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[#111827] dark:text-white truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-[#6B7280] dark:text-slate-400">
                      {item.subtitle}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
