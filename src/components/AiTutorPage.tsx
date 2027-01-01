import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  Check,
  Copy,
  History,
  Lightbulb,
  MessageSquarePlus,
  RefreshCw,
  Send,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { GradeBand, LanguagePref } from '../types/study';
import { SafeMarkdown } from '../lib/safeMarkdown';
import { deleteTutorThreadFromCloud, saveTutorThreadToCloud } from '../lib/firebase';

export interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface TutorThread {
  id: string;
  title: string;
  subject: string;
  classLevel: string;
  chapter: string;
  language: LanguagePref;
  hintFirst: boolean;
  messages: TutorMessage[];
  updatedAt: string;
}

export const TUTOR_THREADS_KEY = 'gyanzy-tutor-threads-v1';

export function loadLocalTutorThreads(): TutorThread[] {
  try {
    const raw = localStorage.getItem(TUTOR_THREADS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalTutorThreads(threads: TutorThread[]) {
  try {
    localStorage.setItem(TUTOR_THREADS_KEY, JSON.stringify(threads.slice(0, 40)));
  } catch {
    // Ignore storage quota error
  }
}

const SUGGESTED_PROMPTS = [
  "Explain Ohm's law with a simple real-life example and formula.",
  'Give me a hint to solve x² - 5x + 6 = 0 without giving the final answer yet.',
  'प्रकाश संश्लेषण (Photosynthesis) सरल नेपाली र English मा बुझाइदेऊ।',
  'Help me understand Newton’s Third Law vs action-reaction pairs.',
];

interface AiTutorPageProps {
  gradeBand: GradeBand;
  cloudUser: User | null;
  initialPrompt?: { text: string; subject?: string; nonce: number } | null;
  initialThread?: TutorThread | null;
  onThreadsChange?: () => void;
}

export function AiTutorPage({
  gradeBand,
  cloudUser,
  initialPrompt,
  initialThread,
  onThreadsChange,
}: AiTutorPageProps) {
  const defaultClass =
    gradeBand === '1-5'
      ? 'Class 1–5'
      : gradeBand === '6-8'
        ? 'Class 8 (BLE)'
        : gradeBand === '11-12'
          ? 'Class 12 (NEB)'
          : 'Class 10 (SEE)';

  const [threads, setThreads] = useState<TutorThread[]>(() => loadLocalTutorThreads());
  const [activeThreadId, setActiveThreadId] = useState<string>(
    () => initialThread?.id || `thread_${Date.now()}`,
  );
  const [messages, setMessages] = useState<TutorMessage[]>(() => initialThread?.messages || []);
  const [subject, setSubject] = useState(initialThread?.subject || 'General');
  const [classLevel, setClassLevel] = useState(initialThread?.classLevel || defaultClass);
  const [chapter, setChapter] = useState(initialThread?.chapter || '');
  const [language, setLanguage] = useState<LanguagePref>(initialThread?.language || 'both');
  const [hintFirst, setHintFirst] = useState(initialThread?.hintFirst !== false);

  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialThread) {
      setActiveThreadId(initialThread.id);
      setMessages(initialThread.messages);
      setSubject(initialThread.subject);
      setClassLevel(initialThread.classLevel);
      setChapter(initialThread.chapter);
      setLanguage(initialThread.language);
      setHintFirst(initialThread.hintFirst);
    }
  }, [initialThread]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, streaming]);

  useEffect(() => {
    if (!initialPrompt?.text) return;
    if (initialPrompt.subject) setSubject(initialPrompt.subject);
    setInput(initialPrompt.text);
  }, [initialPrompt?.nonce, initialPrompt?.text, initialPrompt?.subject]);

  const persistThread = async (threadId: string, nextMessages: TutorMessage[], syncCloud = false) => {
    if (nextMessages.length === 0) return;
    const firstUserMsg = nextMessages.find((m) => m.role === 'user')?.content || 'New conversation';
    const title = firstUserMsg.slice(0, 64);
    const updated: TutorThread = {
      id: threadId,
      title,
      subject,
      classLevel,
      chapter,
      language,
      hintFirst,
      messages: nextMessages,
      updatedAt: new Date().toISOString(),
    };

    const nextList = [updated, ...threads.filter((t) => t.id !== threadId)].slice(0, 40);
    setThreads(nextList);
    saveLocalTutorThreads(nextList);
    onThreadsChange?.();

    if (syncCloud && cloudUser?.emailVerified) {
      try {
        await saveTutorThreadToCloud(cloudUser.uid, {
          id: updated.id,
          title: updated.title,
          subject: updated.subject,
          classLevel: updated.classLevel,
          chapter: updated.chapter,
          language: updated.language,
          hintFirst: updated.hintFirst,
          messagesJson: JSON.stringify(updated.messages),
        });
      } catch {
        // Non-blocking cloud sync failure
      }
    }
  };

  const sendMessage = async (textOverride?: string, baseHistory?: TutorMessage[]) => {
    const cleanText = (textOverride ?? input).trim();
    if (!cleanText || streaming) return;

    setError(null);
    if (!textOverride) setInput('');

    const prior = baseHistory ?? messages;
    const userMsg: TutorMessage = {
      id: `m_${Date.now()}_u`,
      role: 'user',
      content: cleanText,
      createdAt: new Date().toISOString(),
    };
    const assistantMsgId = `m_${Date.now()}_a`;
    const placeholderAssistant: TutorMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      createdAt: new Date().toISOString(),
    };

    const withUser = [...prior, userMsg];
    setMessages([...withUser, placeholderAssistant]);
    setStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    let assembled = '';
    try {
      const resp = await fetch('/api/tutor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: withUser.map((m) => ({ role: m.role, content: m.content })),
          subject,
          classLevel,
          chapter,
          language,
          hintFirst,
          userEmail: cloudUser?.email || undefined,
        }),
      });

      if (!resp.ok) {
        const d = await resp.json().catch(() => ({}));
        throw new Error(d.error || 'Could not reach AI Tutor right now.');
      }

      if (!resp.body) {
        throw new Error('Streaming response is unavailable in this browser.');
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split('\n\n');
        buffer = frames.pop() || '';

        for (const frame of frames) {
          const lines = frame.split('\n');
          let eventType = 'message';
          let dataRaw = '';
          for (const line of lines) {
            if (line.startsWith('event:')) eventType = line.slice(6).trim();
            else if (line.startsWith('data:')) dataRaw += line.slice(5).trim();
          }
          if (!dataRaw) continue;
          try {
            const payload = JSON.parse(dataRaw);
            if (eventType === 'delta' && typeof payload.text === 'string') {
              assembled += payload.text;
              setMessages((prev) =>
                prev.map((m) => (m.id === assistantMsgId ? { ...m, content: assembled } : m)),
              );
            } else if (eventType === 'error') {
              throw new Error(payload.error || 'AI Tutor encountered an error.');
            }
          } catch (parseErr) {
            if (eventType === 'error' && parseErr instanceof Error) throw parseErr;
          }
        }
      }

      if (!assembled.trim()) {
        throw new Error('Empty reply received from AI Tutor. Please retry.');
      }

      const finalMessages = withUser.concat({
        ...placeholderAssistant,
        content: assembled,
      });
      setMessages(finalMessages);
      await persistThread(activeThreadId, finalMessages, true);
    } catch (err) {
      if (controller.signal.aborted) {
        if (assembled.trim()) {
          const partial = withUser.concat({ ...placeholderAssistant, content: assembled });
          setMessages(partial);
          await persistThread(activeThreadId, partial, false);
        } else {
          setMessages(withUser);
        }
      } else {
        setMessages(withUser);
        setError(err instanceof Error ? err.message : 'Connection interrupted while streaming reply.');
      }
    } finally {
      abortRef.current = null;
      setStreaming(false);
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleRegenerate = () => {
    if (streaming || messages.length === 0) return;
    const lastUserIdx = [...messages].map((m) => m.role).lastIndexOf('user');
    if (lastUserIdx < 0) return;
    const lastUserMsg = messages[lastUserIdx];
    const prior = messages.slice(0, lastUserIdx);
    void sendMessage(lastUserMsg.content, prior);
  };

  const handleNewConversation = () => {
    abortRef.current?.abort();
    setActiveThreadId(`thread_${Date.now()}`);
    setMessages([]);
    setError(null);
    setHistoryOpen(false);
  };

  const handleLoadThread = (t: TutorThread) => {
    abortRef.current?.abort();
    setActiveThreadId(t.id);
    setMessages(t.messages);
    setSubject(t.subject);
    setClassLevel(t.classLevel);
    setChapter(t.chapter);
    setLanguage(t.language);
    setHintFirst(t.hintFirst);
    setError(null);
    setHistoryOpen(false);
  };

  const handleDeleteThread = async (threadId: string) => {
    const next = threads.filter((t) => t.id !== threadId);
    setThreads(next);
    saveLocalTutorThreads(next);
    onThreadsChange?.();
    if (cloudUser?.emailVerified) {
      try {
        await deleteTutorThreadFromCloud(cloudUser.uid, threadId);
      } catch {
        // Non-blocking
      }
    }
    if (activeThreadId === threadId) handleNewConversation();
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleSaveThreadNow = async () => {
    if (messages.length === 0) return;
    await persistThread(activeThreadId, messages, true);
    setSavedToast(cloudUser?.emailVerified ? 'Saved & synced to cloud.' : 'Saved in browser history.');
    window.setTimeout(() => setSavedToast(null), 2200);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8.5rem)] min-h-[540px] rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 overflow-hidden">
      {/* Top Bar */}
      <div className="px-4 sm:px-5 py-3 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-[#131A33]">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setHistoryOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
          >
            <History className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">History</span>
          </button>
          <button
            type="button"
            onClick={handleNewConversation}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">New Chat</span>
          </button>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => void handleSaveThreadNow()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Save</span>
            </button>
          )}
          {savedToast && (
            <span className="text-[11px] font-medium text-[#059669] dark:text-[#10B981]">
              {savedToast}
            </span>
          )}
        </div>

        {/* Context Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Tutor class level"
            value={classLevel}
            onChange={(e) => setClassLevel(e.target.value)}
            className="h-8 px-2 rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-xs"
          >
            <option>Class 1–5</option>
            <option>Class 6–8 (BLE)</option>
            <option>Class 10 (SEE)</option>
            <option>Class 11–12 (NEB)</option>
            <option>General</option>
          </select>
          <input
            type="text"
            aria-label="Tutor subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject"
            className="h-8 w-24 sm:w-28 px-2.5 rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-xs"
          />
          <select
            aria-label="Tutor language"
            value={language}
            onChange={(e) => setLanguage(e.target.value as LanguagePref)}
            className="h-8 px-2 rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-xs"
          >
            <option value="both">EN + NE</option>
            <option value="en">English</option>
            <option value="ne">Nepali</option>
          </select>
          <button
            type="button"
            onClick={() => setHintFirst((h) => !h)}
            className={`h-8 px-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer border ${
              hintFirst
                ? 'bg-[#EFF6FF] dark:bg-[#1E294D] border-[#2563EB] dark:border-[#FBBF24] text-[#1D4ED8] dark:text-[#FBBF24]'
                : 'border-slate-200 dark:border-white/15 text-[#6B7280] dark:text-slate-400'
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5" />
            {hintFirst ? 'Hints First' : 'Full Answer'}
          </button>
        </div>
      </div>

      {/* Main Split: Collapsible History Drawer + Chat Stream */}
      <div className="flex-1 flex min-h-0 relative">
        {historyOpen && (
          <aside className="absolute inset-y-0 left-0 z-20 w-72 bg-white dark:bg-[#0F162C] border-r border-slate-200 dark:border-white/10 shadow-xl flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
              <span className="text-xs font-bold">Conversation History</span>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                aria-label="Close history"
                className="p-1 text-slate-400 hover:text-[#111827] dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {threads.length === 0 ? (
                <p className="text-xs text-[#6B7280] dark:text-slate-400 p-4 text-center">
                  No saved conversations yet.
                </p>
              ) : (
                threads.map((t) => (
                  <div
                    key={t.id}
                    className={`group flex items-start justify-between gap-2 rounded-lg p-2.5 text-xs cursor-pointer ${
                      activeThreadId === t.id
                        ? 'bg-[#EFF6FF] dark:bg-[#1E294D] text-[#1D4ED8] dark:text-[#FBBF24]'
                        : 'hover:bg-slate-100 dark:hover:bg-white/5 text-[#374151] dark:text-slate-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleLoadThread(t)}
                      className="text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <div className="font-semibold truncate">{t.title}</div>
                      <div className="text-[11px] opacity-70 truncate mt-0.5">
                        {t.subject} · {t.messages.length} msgs
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteThread(t.id)}
                      aria-label="Delete conversation"
                      className="p-1 text-slate-400 hover:text-red-500 opacity-70 group-hover:opacity-100 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </aside>
        )}

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
          {messages.length === 0 ? (
            <div className="max-w-2xl mx-auto h-full flex flex-col items-center justify-center text-center space-y-6 py-8">
              <div className="space-y-2">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-[#EFF6FF] dark:bg-[#1E294D] text-[#2563EB] dark:text-[#FBBF24] inline-flex items-center justify-center">
                  <Lightbulb className="w-6 h-6" />
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
                  Ask your AI Tutor
                </h1>
                <p className="text-sm text-[#6B7280] dark:text-slate-400 max-w-md mx-auto">
                  Ask any question in English or Nepali. {hintFirst ? 'Hint-first mode guides your thinking before revealing full solutions.' : 'Full explanation mode gives clear step-by-step walkthroughs.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full text-left">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="rounded-xl border border-slate-200 dark:border-white/10 bg-[#F8F9FA] dark:bg-[#0B1021] hover:border-[#2563EB] dark:hover:border-[#FBBF24] p-3.5 text-xs sm:text-sm text-[#374151] dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-5">
              {messages.map((msg, idx) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`rounded-2xl px-4 py-3.5 ${
                      msg.role === 'user'
                        ? 'max-w-[85%] bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-sm leading-relaxed'
                        : 'w-full bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200/80 dark:border-white/10'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <div className="whitespace-pre-wrap">{msg.content}</div>
                    ) : (
                      <div className="space-y-2">
                        {msg.content ? (
                          <SafeMarkdown content={msg.content} />
                        ) : (
                          <span className="inline-flex items-center gap-2 text-xs text-[#6B7280] dark:text-slate-400">
                            <span className="w-2 h-2 rounded-full bg-[#2563EB] dark:bg-[#FBBF24] animate-pulse" />
                            Thinking…
                          </span>
                        )}
                        {msg.content && !streaming && (
                          <div className="flex items-center gap-2 pt-2 border-t border-slate-200/60 dark:border-white/10 text-[11px] text-[#6B7280] dark:text-slate-400">
                            <button
                              type="button"
                              onClick={() => void handleCopy(msg.id, msg.content)}
                              className="inline-flex items-center gap-1 hover:text-[#111827] dark:hover:text-white cursor-pointer"
                            >
                              {copiedId === msg.id ? <Check className="w-3 h-3 text-[#059669]" /> : <Copy className="w-3 h-3" />}
                              {copiedId === msg.id ? 'Copied' : 'Copy'}
                            </button>
                            {idx === messages.length - 1 && (
                              <button
                                type="button"
                                onClick={handleRegenerate}
                                className="inline-flex items-center gap-1 hover:text-[#111827] dark:hover:text-white cursor-pointer"
                              >
                                <RefreshCw className="w-3 h-3" /> Regenerate
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              <div ref={scrollEndRef} />
            </div>
          )}
        </div>
      </div>

      {/* Error Bar */}
      {error && (
        <div
          role="alert"
          className="mx-4 mb-2 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 px-4 py-2.5 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-2"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </span>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Composer */}
      <div className="p-3 sm:p-4 border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#131A33]">
        <div className="max-w-3xl mx-auto flex items-end gap-2">
          <div className="flex-1 relative">
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage();
                }
              }}
              placeholder="Ask a doubt, paste a problem, or request a hint… (Enter to send)"
              className="w-full resize-none max-h-36 text-sm rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#2563EB] dark:focus:ring-[#FBBF24]"
            />
          </div>
          {streaming ? (
            <button
              type="button"
              onClick={handleStop}
              aria-label="Stop generation"
              className="h-11 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Stop
            </button>
          ) : (
            <button
              type="button"
              disabled={!input.trim()}
              onClick={() => void sendMessage()}
              aria-label="Send message"
              className="h-11 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
