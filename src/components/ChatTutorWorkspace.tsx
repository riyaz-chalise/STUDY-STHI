import { useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  Check,
  Copy,
  Image as ImageIcon,
  MessageSquare,
  PanelLeft,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Square,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { GradeBand, LanguagePref } from '../types/study';

export type ExplanationStyle = 'hint-first' | 'step-by-step' | 'simple' | 'exam-ready' | 'socratic';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  imageDataUrl?: string;
  createdAt: number;
  feedback?: 'up' | 'down';
  error?: boolean;
}

export interface ChatConversation {
  id: string;
  title: string;
  subject: string;
  gradeBand: string;
  language: LanguagePref;
  style: ExplanationStyle;
  saved: boolean;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}

interface ChatTutorWorkspaceProps {
  userKey: string;
  userEmail?: string | null;
  defaultGradeBand: GradeBand;
  initialPrompt?: { text: string; language?: LanguagePref; imageDataUrl?: string; nonce: number } | null;
  onEarnXp?: (amount: number, topic?: string) => void;
  onOpenPlans?: () => void;
  onSwitchToChecker?: () => void;
  onConversationsChange?: (conversations: ChatConversation[]) => void;
}

const SUBJECTS = [
  'General',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'English',
  'Nepali',
  'Computer Science',
  'Economics',
  'History',
];

const GRADE_OPTIONS = [
  { value: '1-5', label: 'Grades 1–5' },
  { value: '6-8', label: 'Grades 6–8' },
  { value: '9-10', label: 'Grades 9–10' },
  { value: '11-12', label: 'Grades 11–12' },
  { value: 'university', label: 'University' },
];

const STYLE_OPTIONS: { value: ExplanationStyle; label: string }[] = [
  { value: 'hint-first', label: 'Hint-First' },
  { value: 'step-by-step', label: 'Step-by-Step' },
  { value: 'simple', label: 'Simple' },
  { value: 'exam-ready', label: 'Exam-Ready' },
  { value: 'socratic', label: 'Socratic' },
];

const SUGGESTED_PROMPTS = [
  {
    subject: 'Mathematics',
    prompt: 'Guide me through solving quadratic equations using the quadratic formula with one worked example.',
  },
  {
    subject: 'Physics',
    prompt: 'Explain Newton’s three laws of motion using everyday examples and a quick check question.',
  },
  {
    subject: 'Chemistry',
    prompt: 'Show a comparison table of ionic vs covalent bonds with real examples.',
  },
  {
    subject: 'Computer Science',
    prompt: 'Explain binary search vs linear search with Python code and time complexity.',
  },
  {
    subject: 'English',
    prompt: 'Help me structure a clear argumentative essay introduction in 4 simple steps.',
  },
  {
    subject: 'Nepali',
    prompt: 'Explain active and passive voice (कर्तृवाच्य र कर्मवाच्य) simply in Nepali and English.',
  },
];

function getStorageKey(userKey: string) {
  return `study-sathi-chats-v1-${userKey}`;
}

export function loadUserConversations(userKey: string): ChatConversation[] {
  try {
    const raw = localStorage.getItem(getStorageKey(userKey));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function buildTitleFromMessage(text: string): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'Image study question';
  return cleaned.length > 46 ? `${cleaned.slice(0, 44)}…` : cleaned;
}

function getDateGroup(ts: number): string {
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dayMs = 86_400_000;
  if (ts >= startToday) return 'Today';
  if (ts >= startToday - dayMs) return 'Yesterday';
  if (ts >= startToday - 7 * dayMs) return 'Previous 7 days';
  return 'Older';
}

function MarkdownCodeBlock({ className, children }: { className?: string; children?: React.ReactNode }) {
  const [copied, setCopied] = useState(false);
  const codeText = String(children ?? '').replace(/\n$/, '');
  const match = /language-(\w+)/.exec(className || '');
  const lang = match?.[1] || 'code';

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-slate-200 dark:border-white/10 bg-[#0D1328] text-slate-100">
      <div className="flex items-center justify-between px-3.5 py-2 bg-white/5 border-b border-white/10 text-[11px] font-mono text-slate-300">
        <span>{lang}</span>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(codeText);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
          }}
          className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="p-3.5 overflow-x-auto text-xs font-mono leading-relaxed">
        <code>{codeText}</code>
      </pre>
    </div>
  );
}

export function ChatTutorWorkspace({
  userKey,
  userEmail,
  defaultGradeBand,
  initialPrompt,
  onEarnXp,
  onOpenPlans,
  onSwitchToChecker,
  onConversationsChange,
}: ChatTutorWorkspaceProps) {
  const [conversations, setConversations] = useState<ChatConversation[]>(() =>
    loadUserConversations(userKey),
  );
  const [activeId, setActiveId] = useState<string | null>(() => {
    const existing = loadUserConversations(userKey);
    return existing[0]?.id ?? null;
  });
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);

  const [subject, setSubject] = useState('General');
  const [gradeBand, setGradeBand] = useState<string>(defaultGradeBand);
  const [language, setLanguage] = useState<LanguagePref>('both');
  const [style, setStyle] = useState<ExplanationStyle>('hint-first');

  const [draft, setDraft] = useState('');
  const [attachment, setAttachment] = useState<string | undefined>(undefined);
  const [streaming, setStreaming] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [limitNotice, setLimitNotice] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const lastNonceRef = useRef<number | null>(null);

  // Reload when authenticated user changes
  useEffect(() => {
    const loaded = loadUserConversations(userKey);
    setConversations(loaded);
    setActiveId(loaded[0]?.id ?? null);
  }, [userKey]);

  // Persist user-scoped conversations
  useEffect(() => {
    try {
      localStorage.setItem(getStorageKey(userKey), JSON.stringify(conversations));
    } catch {
      // Ignore quota errors gracefully
    }
    onConversationsChange?.(conversations);
  }, [conversations, userKey, onConversationsChange]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId],
  );

  // Sync context selectors when switching conversations
  useEffect(() => {
    if (activeConversation) {
      setSubject(activeConversation.subject);
      setGradeBand(activeConversation.gradeBand);
      setLanguage(activeConversation.language);
      setStyle(activeConversation.style);
    }
  }, [activeConversation?.id]);

  // Auto-grow textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [draft]);

  const scrollToBottom = (smooth = true) => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
  };

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBottom(distanceFromBottom > 140);
  };

  const handleNewChat = () => {
    abortRef.current?.abort();
    setStreaming(false);
    setActiveId(null);
    setDraft('');
    setAttachment(undefined);
    setLimitNotice(null);
    setMobileDrawerOpen(false);
    textareaRef.current?.focus();
  };

  const streamReply = async (
    convId: string,
    historyForRequest: ChatMessage[],
    assistantMsgId: string,
    reqMeta: { subject: string; gradeBand: string; language: LanguagePref; style: ExplanationStyle },
    imageDataUrl?: string,
  ) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    let timedOut = false;
    const timeoutId = globalThis.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 35_000);
    setStreaming(true);
    setLimitNotice(null);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (userEmail) headers['x-study-email'] = userEmail;

      const resp = await fetch('/api/chat/stream', {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          messages: historyForRequest.map((m) => ({ role: m.role, content: m.content })),
          subject: reqMeta.subject,
          gradeBand: reqMeta.gradeBand,
          language: reqMeta.language,
          style: reqMeta.style,
          imageDataUrl,
        }),
      });
      globalThis.clearTimeout(timeoutId);

      if (resp.status === 429) {
        const errData = await resp.json().catch(() => ({}));
        const msg = errData.error || 'Daily AI allowance reached. Your conversations remain saved.';
        setLimitNotice(msg);
        setConversations((prev) =>
          prev.map((c) =>
            c.id === convId
              ? {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantMsgId ? { ...m, content: msg, error: true } : m,
                  ),
                }
              : c,
          ),
        );
        return;
      }

      if (!resp.ok || !resp.body) {
        const errData = await resp.json().catch(() => ({}));
        const fallback =
          resp.status === 405
            ? 'AI Tutor API endpoint is not accepting POST requests on this deployment yet. Ensure the latest Cloudflare Pages Functions are deployed.'
            : resp.status === 404
              ? 'AI Tutor API endpoint was not found on this server.'
              : resp.status === 503
                ? 'AI Tutor service is temporarily unconfigured or unavailable. Please try again shortly.'
                : timedOut
                  ? 'The AI Tutor took too long to respond. Please try again.'
                  : `Request failed (${resp.status}). Please retry.`;
        throw new Error(errData.error || fallback);
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split('\n\n');
        buffer = parts.pop() || '';

        for (const chunk of parts) {
          const line = chunk.trim();
          if (!line.startsWith('data:')) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;
          const event = JSON.parse(jsonStr) as { type: string; text?: string; error?: string };
          if (event.type === 'delta' && event.text) {
            accumulated += event.text;
            setConversations((prev) =>
              prev.map((c) =>
                c.id === convId
                  ? {
                      ...c,
                      updatedAt: Date.now(),
                      messages: c.messages.map((m) =>
                        m.id === assistantMsgId ? { ...m, content: accumulated, error: false } : m,
                      ),
                    }
                  : c,
              ),
            );
            const el = scrollContainerRef.current;
            if (el && el.scrollHeight - el.scrollTop - el.clientHeight < 180) {
              el.scrollTop = el.scrollHeight;
            }
          } else if (event.type === 'error') {
            throw new Error(event.error || 'Streaming interrupted.');
          }
        }
      }

      if (accumulated.trim().length > 0) {
        onEarnXp?.(15, reqMeta.subject);
      }
    } catch (err) {
      if ((err as Error)?.name === 'AbortError' && !timedOut) {
        return;
      }
      const message = timedOut
        ? 'The AI Tutor took too long to respond. Please check your connection and retry.'
        : err instanceof Error
          ? err.message
          : 'Network error reaching the AI Tutor.';
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === assistantMsgId
                    ? { ...m, content: m.content || message, error: true }
                    : m,
                ),
              }
            : c,
        ),
      );
    } finally {
      globalThis.clearTimeout(timeoutId);
      setStreaming(false);
    }
  };

  const handleSend = (overrideText?: string, overrideSubject?: string, overrideLang?: LanguagePref, overrideImage?: string) => {
    if (streaming) return;
    const text = (overrideText ?? draft).trim();
    const img = overrideImage ?? attachment;
    if (!text && !img) return;

    const useSubject = overrideSubject ?? subject;
    const useLang = overrideLang ?? language;
    const now = Date.now();
    const userMsg: ChatMessage = {
      id: `u-${now}`,
      role: 'user',
      content: text || 'Please help me understand this attached image.',
      imageDataUrl: img,
      createdAt: now,
    };
    const assistantMsg: ChatMessage = {
      id: `a-${now + 1}`,
      role: 'assistant',
      content: '',
      createdAt: now + 1,
    };

    let convId = activeId;
    let historyForRequest: ChatMessage[] = [userMsg];

    if (!convId || !conversations.some((c) => c.id === convId)) {
      convId = `chat-${now}-${Math.random().toString(36).slice(2, 6)}`;
      const newConv: ChatConversation = {
        id: convId,
        title: buildTitleFromMessage(userMsg.content),
        subject: useSubject,
        gradeBand,
        language: useLang,
        style,
        saved: false,
        createdAt: now,
        updatedAt: now,
        messages: [userMsg, assistantMsg],
      };
      setConversations((prev) => [newConv, ...prev]);
      setActiveId(convId);
    } else {
      const target = conversations.find((c) => c.id === convId)!;
      historyForRequest = [...target.messages.filter((m) => !m.error), userMsg];
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? {
                ...c,
                subject: useSubject,
                gradeBand,
                language: useLang,
                style,
                updatedAt: now,
                messages: [...c.messages, userMsg, assistantMsg],
              }
            : c,
        ),
      );
    }

    setDraft('');
    setAttachment(undefined);
    window.setTimeout(() => scrollToBottom(true), 40);
    void streamReply(
      convId,
      historyForRequest,
      assistantMsg.id,
      { subject: useSubject, gradeBand, language: useLang, style },
      img,
    );
  };

  // Accept queued prompt from landing hero
  useEffect(() => {
    if (!initialPrompt || initialPrompt.nonce === lastNonceRef.current) return;
    lastNonceRef.current = initialPrompt.nonce;
    if (initialPrompt.language) setLanguage(initialPrompt.language);
    handleSend(initialPrompt.text, subject, initialPrompt.language ?? language, initialPrompt.imageDataUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt?.nonce]);

  const handleRegenerate = (assistantMsgId: string) => {
    if (!activeConversation || streaming) return;
    const idx = activeConversation.messages.findIndex((m) => m.id === assistantMsgId);
    if (idx <= 0) return;
    const historyBefore = activeConversation.messages.slice(0, idx).filter((m) => !m.error);
    const lastUser = [...historyBefore].reverse().find((m) => m.role === 'user');
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === assistantMsgId ? { ...m, content: '', error: false } : m,
              ),
            }
          : c,
      ),
    );
    void streamReply(
      activeConversation.id,
      historyBefore,
      assistantMsgId,
      {
        subject: activeConversation.subject,
        gradeBand: activeConversation.gradeBand,
        language: activeConversation.language,
        style: activeConversation.style,
      },
      lastUser?.imageDataUrl,
    );
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setStreaming(false);
  };

  const handleCopyMessage = (id: string, text: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedMsgId(id);
    window.setTimeout(() => setCopiedMsgId(null), 1500);
  };

  const handleFeedback = (msgId: string, feedback: 'up' | 'down') => {
    if (!activeConversation) return;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === msgId ? { ...m, feedback: m.feedback === feedback ? undefined : feedback } : m,
              ),
            }
          : c,
      ),
    );
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setLimitNotice('Image must be under 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setAttachment(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const filteredConversations = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return conversations
      .filter((c) => (savedOnly ? c.saved : true))
      .filter(
        (c) =>
          !q ||
          c.title.toLowerCase().includes(q) ||
          c.subject.toLowerCase().includes(q) ||
          c.messages.some((m) => m.content.toLowerCase().includes(q)),
      )
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [conversations, searchTerm, savedOnly]);

  const groupedConversations = useMemo(() => {
    const groups: Record<string, ChatConversation[]> = {};
    for (const c of filteredConversations) {
      const label = getDateGroup(c.updatedAt);
      if (!groups[label]) groups[label] = [];
      groups[label].push(c);
    }
    return ['Today', 'Yesterday', 'Previous 7 days', 'Older']
      .filter((k) => groups[k]?.length)
      .map((label) => ({ label, items: groups[label] }));
  }, [filteredConversations]);

  const SidebarInner = (
    <div className="flex flex-col h-full bg-[#F8F9FA] dark:bg-[#0D1328] border-r border-slate-200 dark:border-white/10">
      <div className="p-3 space-y-2.5 border-b border-slate-200/80 dark:border-white/10">
        <div className="flex items-center justify-between">
          <BrandMark variant="horizontal" size="sm" />
          <button
            type="button"
            onClick={() => {
              setSidebarOpen(false);
              setMobileDrawerOpen(false);
            }}
            aria-label="Hide conversations panel"
            className="p-1.5 rounded-lg text-[#6B7280] hover:bg-slate-200/70 dark:hover:bg-white/10 cursor-pointer"
          >
            <PanelLeft className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleNewChat}
          className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Chat
        </button>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search chats…"
            aria-label="Search conversations"
            className="w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#131A33] pl-8 pr-7 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex gap-1 text-[11px] font-medium">
          <button
            type="button"
            onClick={() => setSavedOnly(false)}
            className={`flex-1 py-1 rounded-md cursor-pointer ${
              !savedOnly ? 'bg-slate-200/80 dark:bg-white/10 text-[#111827] dark:text-white font-semibold' : 'text-[#6B7280]'
            }`}
          >
            All ({conversations.length})
          </button>
          <button
            type="button"
            onClick={() => setSavedOnly(true)}
            className={`flex-1 py-1 rounded-md cursor-pointer ${
              savedOnly ? 'bg-slate-200/80 dark:bg-white/10 text-[#111827] dark:text-white font-semibold' : 'text-[#6B7280]'
            }`}
          >
            Saved ({conversations.filter((c) => c.saved).length})
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-4">
        {groupedConversations.length === 0 ? (
          <div className="px-3 py-8 text-center text-xs text-[#6B7280] dark:text-slate-400">
            {searchTerm || savedOnly ? 'No matching conversations.' : 'Start a chat to build your history.'}
          </div>
        ) : (
          groupedConversations.map((group) => (
            <div key={group.label} className="space-y-1">
              <div className="px-2 text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                {group.label}
              </div>
              {group.items.map((conv) => {
                const isActive = conv.id === activeId;
                const isEditing = editingId === conv.id;
                const isConfirmDel = confirmDeleteId === conv.id;

                return (
                  <div
                    key={conv.id}
                    className={`group rounded-lg px-2 py-2 transition-colors ${
                      isActive
                        ? 'bg-[#EFF6FF] dark:bg-[#1E294D] text-[#1D4ED8] dark:text-[#FBBF24]'
                        : 'hover:bg-slate-200/60 dark:hover:bg-white/5 text-[#374151] dark:text-slate-200'
                    }`}
                  >
                    {isEditing ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const next = editTitle.trim();
                          if (next) {
                            setConversations((prev) =>
                              prev.map((c) => (c.id === conv.id ? { ...c, title: next } : c)),
                            );
                          }
                          setEditingId(null);
                        }}
                        className="flex items-center gap-1"
                      >
                        <input
                          autoFocus
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          onBlur={() => setEditingId(null)}
                          className="w-full text-xs rounded border border-[#2563EB] bg-white dark:bg-[#0B1021] px-1.5 py-1 text-[#111827] dark:text-white"
                        />
                      </form>
                    ) : isConfirmDel ? (
                      <div className="flex items-center justify-between gap-1 text-[11px]">
                        <span className="text-red-600 dark:text-red-300 font-semibold">Delete?</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setConversations((prev) => prev.filter((c) => c.id !== conv.id));
                              if (activeId === conv.id) setActiveId(null);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2 py-0.5 rounded bg-red-600 text-white font-semibold cursor-pointer"
                          >
                            Yes
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-1.5 py-0.5 rounded border border-slate-300 dark:border-white/20 cursor-pointer"
                          >
                            No
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveId(conv.id);
                            setMobileDrawerOpen(false);
                          }}
                          className="flex-1 min-w-0 flex items-center gap-2 text-left text-xs font-medium cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-70" />
                          <span className="truncate">{conv.title}</span>
                        </button>
                        <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            aria-label="Save conversation"
                            onClick={() =>
                              setConversations((prev) =>
                                prev.map((c) => (c.id === conv.id ? { ...c, saved: !c.saved } : c)),
                              )
                            }
                            className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                          >
                            <Bookmark
                              className={`w-3 h-3 ${conv.saved ? 'fill-current text-[#2563EB] dark:text-[#FBBF24]' : ''}`}
                            />
                          </button>
                          <button
                            type="button"
                            aria-label="Rename conversation"
                            onClick={() => {
                              setEditingId(conv.id);
                              setEditTitle(conv.title);
                            }}
                            className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            aria-label="Delete conversation"
                            onClick={() => setConfirmDeleteId(conv.id)}
                            className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/40 text-red-600 dark:text-red-300 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))
        )}
      </div>

      {onSwitchToChecker && (
        <div className="p-3 border-t border-slate-200/80 dark:border-white/10">
          <button
            type="button"
            onClick={onSwitchToChecker}
            className="w-full py-2 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-xs font-semibold text-[#111827] dark:text-white hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
          >
            Open Answer Sheet Grader
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="relative flex h-[calc(100vh-8.5rem)] min-h-[580px] rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#131A33] overflow-hidden shadow-xs">
      {/* Desktop collapsible sidebar */}
      {sidebarOpen && <aside className="hidden md:block w-[264px] shrink-0 h-full">{SidebarInner}</aside>}

      {/* Mobile conversation drawer */}
      {mobileDrawerOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileDrawerOpen(false)} />
          <aside className="relative z-10 w-[280px] max-w-[85vw] h-full shadow-2xl">{SidebarInner}</aside>
        </div>
      )}

      {/* Main chat surface */}
      <div className="flex-1 min-w-0 flex flex-col h-full bg-white dark:bg-[#0B1021]">
        {/* Top chat controls bar */}
        <div className="px-3 sm:px-5 py-2.5 border-b border-slate-200/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-[#0F162C]">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (window.innerWidth < 768) {
                  setMobileDrawerOpen(true);
                } else {
                  setSidebarOpen((v) => !v);
                }
              }}
              aria-label="Toggle conversations list"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-[#4B5563] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
            <h2 className="font-display text-sm font-bold text-[#111827] dark:text-white truncate">
              {activeConversation ? activeConversation.title : 'Gyanzy AI Tutor'}
            </h2>
          </div>

          {/* Genuine context selectors passed to server */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <select
              aria-label="Subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#131A33] px-2 py-1 font-medium cursor-pointer"
            >
              {SUBJECTS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select
              aria-label="Class or grade level"
              value={gradeBand}
              onChange={(e) => setGradeBand(e.target.value)}
              className="rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#131A33] px-2 py-1 font-medium cursor-pointer"
            >
              {GRADE_OPTIONS.map((g) => (
                <option key={g.value} value={g.value}>{g.label}</option>
              ))}
            </select>
            <select
              aria-label="Language preference"
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguagePref)}
              className="rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#131A33] px-2 py-1 font-medium cursor-pointer"
            >
              <option value="both">EN + नेपाली</option>
              <option value="en">English</option>
              <option value="ne">नेपाली</option>
            </select>
            <select
              aria-label="Explanation style"
              value={style}
              onChange={(e) => setStyle(e.target.value as ExplanationStyle)}
              className="rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#131A33] px-2 py-1 font-medium cursor-pointer"
            >
              {STYLE_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Messages stream */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="relative flex-1 overflow-y-auto px-4 sm:px-6 py-6"
        >
          {!activeConversation || activeConversation.messages.length === 0 ? (
            <div className="max-w-2xl mx-auto h-full flex flex-col justify-center py-6 space-y-8">
              <div className="text-center space-y-2.5">
                <div className="inline-flex justify-center mb-1">
                  <BrandMark variant="symbol" size="lg" />
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827] dark:text-white">
                  What are we learning today?
                </h3>
                <p className="text-sm text-[#6B7280] dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                  Ask any math, science, language, or exam question. Choose your subject, grade level, language, and explanation style above.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {SUGGESTED_PROMPTS.map((item) => (
                  <button
                    key={item.prompt}
                    type="button"
                    onClick={() => handleSend(item.prompt, item.subject)}
                    className="text-left rounded-xl border border-slate-200 dark:border-white/10 bg-[#F8F9FA] dark:bg-[#131A33] hover:border-[#2563EB] dark:hover:border-[#FBBF24] p-3.5 transition-colors cursor-pointer space-y-1"
                  >
                    <div className="text-[11px] font-semibold text-[#2563EB] dark:text-[#FBBF24]">
                      {item.subject}
                    </div>
                    <div className="text-xs leading-relaxed text-[#374151] dark:text-slate-200">
                      {item.prompt}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-7">
              {activeConversation.messages.map((msg, idx) => {
                const isLast = idx === activeConversation.messages.length - 1;
                if (msg.role === 'user') {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl bg-[#F1F5F9] dark:bg-[#1A2342] text-[#111827] dark:text-white px-4 py-3 text-sm leading-relaxed space-y-2">
                        {msg.imageDataUrl && (
                          <img
                            src={msg.imageDataUrl}
                            alt="Uploaded study question"
                            className="max-h-52 rounded-xl object-contain border border-slate-200 dark:border-white/10"
                          />
                        )}
                        <div className="whitespace-pre-wrap break-words">{msg.content}</div>
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className="group flex items-start gap-3">
                    <div className="shrink-0 mt-0.5">
                      <BrandMark variant="symbol" size="sm" />
                    </div>
                    <div className="flex-1 min-w-0 space-y-2">
                      {msg.error ? (
                        <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 p-3.5 text-xs text-red-700 dark:text-red-200 flex flex-wrap items-center justify-between gap-3">
                          <span>{msg.content}</span>
                          <button
                            type="button"
                            onClick={() => handleRegenerate(msg.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 text-white font-semibold cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" /> Retry
                          </button>
                        </div>
                      ) : !msg.content && streaming && isLast ? (
                        <div className="flex items-center gap-1.5 py-2 text-xs text-[#6B7280] dark:text-slate-400">
                          <span className="w-2 h-2 rounded-full bg-[#2563EB] dark:bg-[#FBBF24] animate-pulse" />
                          Thinking…
                        </div>
                      ) : (
                        <div className="text-sm leading-7 text-[#1F2937] dark:text-slate-100 break-words space-y-2">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm, remarkMath]}
                            rehypePlugins={[rehypeKatex]}
                            components={{
                              h1: ({ children }) => <h1 className="font-display text-xl font-bold mt-4 mb-2">{children}</h1>,
                              h2: ({ children }) => <h2 className="font-display text-lg font-bold mt-4 mb-1.5">{children}</h2>,
                              h3: ({ children }) => <h3 className="font-display text-base font-bold mt-3 mb-1">{children}</h3>,
                              p: ({ children }) => <p className="my-2">{children}</p>,
                              ul: ({ children }) => <ul className="list-disc pl-5 space-y-1 my-2">{children}</ul>,
                              ol: ({ children }) => <ol className="list-decimal pl-5 space-y-1 my-2">{children}</ol>,
                              blockquote: ({ children }) => (
                                <blockquote className="my-3 pl-4 border-l-2 border-[#2563EB] dark:border-[#FBBF24] text-[#4B5563] dark:text-slate-300 italic">
                                  {children}
                                </blockquote>
                              ),
                              table: ({ children }) => (
                                <div className="my-3 overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10">
                                  <table className="w-full text-left text-xs">{children}</table>
                                </div>
                              ),
                              thead: ({ children }) => (
                                <thead className="bg-slate-100 dark:bg-white/5 font-semibold">{children}</thead>
                              ),
                              th: ({ children }) => <th className="px-3 py-2 border-b border-slate-200 dark:border-white/10">{children}</th>,
                              td: ({ children }) => <td className="px-3 py-2 border-b border-slate-100 dark:border-white/5">{children}</td>,
                              a: ({ href, children }) => (
                                <a
                                  href={href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[#2563EB] dark:text-[#FBBF24] underline underline-offset-2"
                                >
                                  {children}
                                </a>
                              ),
                              code: ({ className, children }) => {
                                const isBlock = Boolean(className) || String(children).includes('\n');
                                if (isBlock) {
                                  return <MarkdownCodeBlock className={className}>{children}</MarkdownCodeBlock>;
                                }
                                return (
                                  <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 font-mono text-[12px]">
                                    {children}
                                  </code>
                                );
                              },
                            }}
                          >
                            {msg.content}
                          </ReactMarkdown>
                        </div>
                      )}

                      {msg.content && !msg.error && (
                        <div className="flex items-center gap-1 pt-0.5 text-[#6B7280] dark:text-slate-400">
                          <button
                            type="button"
                            onClick={() => handleCopyMessage(msg.id, msg.content)}
                            aria-label="Copy response"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
                          >
                            {copiedMsgId === msg.id ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5" />}
                            {copiedMsgId === msg.id ? 'Copied' : 'Copy'}
                          </button>
                          {isLast && !streaming && (
                            <button
                              type="button"
                              onClick={() => handleRegenerate(msg.id)}
                              aria-label="Regenerate response"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              Regenerate
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleFeedback(msg.id, 'up')}
                            aria-label="Helpful answer"
                            className={`p-1 rounded-md hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer ${
                              msg.feedback === 'up' ? 'text-[#059669]' : ''
                            }`}
                          >
                            <ThumbsUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleFeedback(msg.id, 'down')}
                            aria-label="Needs improvement"
                            className={`p-1 rounded-md hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer ${
                              msg.feedback === 'down' ? 'text-red-500' : ''
                            }`}
                          >
                            <ThumbsDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {showScrollBottom && (
            <button
              type="button"
              onClick={() => scrollToBottom(true)}
              aria-label="Scroll to latest message"
              className="sticky bottom-3 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/20 shadow-md inline-flex items-center justify-center cursor-pointer"
            >
              <ArrowDown className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Bottom Composer */}
        <div className="px-3 sm:px-6 pb-3 pt-2 border-t border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0F162C]">
          <div className="max-w-3xl mx-auto space-y-2">
            {limitNotice && (
              <div className="rounded-xl bg-amber-50 dark:bg-[#2B2110] border border-amber-200 dark:border-amber-500/30 px-3 py-2 text-xs text-amber-900 dark:text-amber-100 flex flex-wrap items-center justify-between gap-2">
                <span>{limitNotice}</span>
                {onOpenPlans && (
                  <button
                    type="button"
                    onClick={onOpenPlans}
                    className="font-semibold underline cursor-pointer"
                  >
                    View Plans
                  </button>
                )}
              </div>
            )}

            <div className="rounded-2xl border border-slate-300 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#131A33] focus-within:border-[#2563EB] dark:focus-within:border-[#FBBF24] transition-colors p-2.5">
              {attachment && (
                <div className="flex items-center gap-2.5 pb-2 mb-2 border-b border-slate-200 dark:border-white/10">
                  <img
                    src={attachment}
                    alt="Attached problem preview"
                    className="w-12 h-12 rounded-lg object-cover border border-slate-200 dark:border-white/10"
                  />
                  <span className="text-xs text-[#6B7280] dark:text-slate-300 flex-1 truncate">
                    Image attached for analysis
                  </span>
                  <button
                    type="button"
                    onClick={() => setAttachment(undefined)}
                    aria-label="Remove attachment"
                    className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="flex items-end gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFilePick}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  aria-label="Attach textbook photo"
                  className="p-2 rounded-xl text-[#6B7280] hover:bg-slate-200/70 dark:hover:bg-white/10 cursor-pointer shrink-0"
                >
                  <ImageIcon className="w-4 h-4" />
                </button>

                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder={`Ask a ${subject} question… (Enter to send, Shift+Enter for new line)`}
                  aria-label="Message Gyanzy AI Tutor"
                  className="flex-1 bg-transparent text-sm text-[#111827] dark:text-white placeholder:text-[#9CA3AF] resize-none focus:outline-none py-1.5 max-h-[180px]"
                />

                {streaming ? (
                  <button
                    type="button"
                    onClick={handleStop}
                    aria-label="Stop generating"
                    className="w-9 h-9 rounded-xl bg-[#111827] dark:bg-white text-white dark:text-[#0B1021] inline-flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!draft.trim() && !attachment}
                    onClick={() => handleSend()}
                    aria-label="Send message"
                    className="w-9 h-9 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021] inline-flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-[#6B7280] dark:text-slate-400 px-1">
              <span>AI can make mistakes. Double-check key formulas with your textbook.</span>
              {draft.length > 0 && <span className="font-mono tabular-nums">{draft.length}/4000</span>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
