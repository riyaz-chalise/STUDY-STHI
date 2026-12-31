import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Trash2, Volume2, VolumeX } from 'lucide-react';
import type { User } from 'firebase/auth';
import { GradeBand, LanguagePref } from '../types/study';
import { trackEvent } from '../lib/analytics';
import {
  Button,
  NoticeBanner,
  PageHeader,
  SegmentedTabs,
  Select,
  SurfaceCard,
  Textarea,
} from './ui/DesignSystem';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

interface VoiceTutorPageProps {
  gradeBand: GradeBand;
  cloudUser: User | null;
  onEarnXp?: (xp: number, label: string) => void;
}

export function VoiceTutorPage({ gradeBand, cloudUser, onEarnXp }: VoiceTutorPageProps) {
  const [mode, setMode] = useState<'tutor' | 'voice' | 'exam' | 'writing'>('tutor');
  const [subject, setSubject] = useState('General');
  const [language, setLanguage] = useState<LanguagePref>('both');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [speakReplies, setSpeakReplies] = useState(true);
  const [speechSupported, setSpeechSupported] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    setSpeechSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const speakText = (text: string) => {
    if (!speakReplies || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = language === 'ne' ? 'ne-NP' : 'en-US';
    utter.rate = 1.0;
    window.speechSynthesis.speak(utter);
  };

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || sending) return;
    setError(null);
    const userMsg: ChatMessage = { id: `u_${Date.now()}`, role: 'user', text };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);
    try {
      const resp = await fetch('/api/study/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gradeBand,
          subject,
          mode,
          language,
          messages: nextHistory.slice(-10).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data?.error || 'Could not reach the AI tutor right now.');
        return;
      }
      const replyText = String(data.reply || '').trim();
      if (replyText) {
        setMessages((prev) => [...prev, { id: `a_${Date.now()}`, role: 'assistant', text: replyText }]);
        if (mode === 'voice') speakText(replyText);
        trackEvent(mode === 'voice' ? 'voice_turn' : 'ai_chat', subject, cloudUser?.uid);
        onEarnXp?.(10, 'Tutor turn');
      }
    } catch {
      setError('Network error while contacting the AI tutor. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const toggleMic = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      setError('Voice input is not supported in this browser. Try Chrome or Edge, or type your question below.');
      return;
    }
    setError(null);
    const rec = new Ctor();
    rec.lang = language === 'ne' ? 'ne-NP' : 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript || '';
      if (transcript.trim()) {
        setMode('voice');
        void sendMessage(transcript.trim());
      }
    };
    rec.onerror = () => {
      setError('Could not access microphone. Please allow microphone permission in your browser.');
      setListening(false);
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`Class ${gradeBand} · Live Chat & Voice`}
        title="Conversational & Voice Tutor"
        description="Have a multi-turn study conversation or tap the microphone to ask questions aloud with spoken explanations."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSpeakReplies((prev) => !prev)}
            >
              {speakReplies ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              {speakReplies ? 'Voice On' : 'Muted'}
            </Button>
            {messages.length > 0 && (
              <Button variant="tertiary" size="sm" onClick={() => setMessages([])}>
                <Trash2 className="w-4 h-4" /> Clear
              </Button>
            )}
          </div>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          value={mode}
          onChange={setMode}
          options={[
            { value: 'tutor', label: 'Hint-First Tutor' },
            { value: 'voice', label: 'Voice Mode' },
            { value: 'exam', label: 'Exam Coach' },
            { value: 'writing', label: 'Writing Help' },
          ]}
        />
        <div className="flex items-center gap-2">
          <Select value={subject} onChange={(e) => setSubject(e.target.value)} className="w-36">
            <option value="General">General</option>
            <option value="Mathematics">Mathematics</option>
            <option value="Science">Science</option>
            <option value="English">English</option>
            <option value="Nepali">Nepali</option>
            <option value="Social Studies">Social Studies</option>
          </Select>
          <Select value={language} onChange={(e) => setLanguage(e.target.value as LanguagePref)} className="w-36">
            <option value="both">EN + Nepali</option>
            <option value="en">English</option>
            <option value="ne">Nepali</option>
          </Select>
        </div>
      </div>

      {!speechSupported && (
        <NoticeBanner tone="warning">
          Browser speech recognition isn't available here—you can still use full multi-turn text chat below, or open Study Sathi in Chrome/Edge for voice input.
        </NoticeBanner>
      )}

      <SurfaceCard padding="none" className="flex flex-col overflow-hidden min-h-[460px]">
        <div className="flex-1 p-4 sm:p-6 space-y-4 overflow-y-auto max-h-[540px]">
          {messages.length === 0 ? (
            <div className="py-12 text-center max-w-md mx-auto space-y-3">
              <div className="text-base font-bold">Start a study conversation</div>
              <p className="text-xs text-[var(--ss-ink-secondary)]">
                Ask any concept question, follow up as many times as you need, or tap the mic button to speak your doubt aloud.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                {[
                  'Explain Ohm’s Law with a simple example',
                  'Help me outline an essay on deforestation',
                  'Quiz me on Class 10 Trigonometry basics',
                ].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => void sendMessage(sample)}
                    className="px-3 py-1.5 rounded-[var(--ss-radius-control)] border border-[var(--ss-border)] bg-[var(--ss-surface-muted)] text-xs font-medium hover:border-[var(--ss-accent)] cursor-pointer"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-[var(--ss-radius-card)] px-4 py-3 text-sm whitespace-pre-line leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[var(--ss-accent)] text-[var(--ss-accent-fg)]'
                      : 'bg-[var(--ss-surface-muted)] border border-[var(--ss-border)] text-[var(--ss-ink)]'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))
          )}
          {sending && (
            <div className="flex justify-start">
              <div className="px-4 py-2.5 rounded-[var(--ss-radius-card)] bg-[var(--ss-surface-muted)] border border-[var(--ss-border)] text-xs text-[var(--ss-ink-muted)]">
                Thinking through a clear explanation…
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div className="border-t border-[var(--ss-border)] p-3 sm:p-4 bg-[var(--ss-surface)] space-y-2.5">
          {error && <NoticeBanner tone="danger">{error}</NoticeBanner>}
          <div className="flex items-end gap-2">
            <Button
              variant={listening ? 'danger' : 'secondary'}
              onClick={toggleMic}
              aria-label={listening ? 'Stop voice input' : 'Start voice input'}
              className="shrink-0 h-11 w-11 p-0"
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </Button>
            <Textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage(input);
                }
              }}
              placeholder={listening ? 'Listening… speak your question clearly.' : 'Ask a question or follow-up (Enter to send)…'}
              className="flex-1 min-h-[44px] max-h-32 resize-none"
            />
            <Button
              onClick={() => void sendMessage(input)}
              loading={sending}
              disabled={!input.trim()}
              aria-label="Send message"
              className="shrink-0 h-11 px-4"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </SurfaceCard>
    </div>
  );
}
