import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookMarked,
  CheckCircle2,
  Headphones,
  Layers,
  Loader2,
  Pause,
  Play,
  RotateCw,
  Trash2,
  WifiOff,
} from 'lucide-react';
import {
  FLASHCARDS_BY_GRADE,
  OFFLINE_PODCASTS,
} from '../data/phase2';
import {
  GradeBand,
  MistakeItem,
  PodcastEpisode,
} from '../types/study';
import { Mascot } from './Mascot';

interface StudyPackHubProps {
  gradeBand: GradeBand;
  masteredFlashcards: string[];
  mistakeVault: MistakeItem[];
  offlineEnabled: boolean;
  onMasterFlashcard: (id: string, title: string) => void;
  onAddMistake: (item: Omit<MistakeItem, 'id' | 'addedAt' | 'mastered'>) => void;
  onMasterMistake: (id: string) => void;
  onRemoveMistake: (id: string) => void;
  onEarnXp: (amount: number, topic?: string) => void;
  onToggleOffline: () => void;
}

export function StudyPackHub({
  gradeBand,
  masteredFlashcards,
  mistakeVault,
  offlineEnabled,
  onMasterFlashcard,
  onAddMistake,
  onMasterMistake,
  onRemoveMistake,
  onEarnXp,
  onToggleOffline,
}: StudyPackHubProps) {
  const [tab, setTab] = useState<'flashcards' | 'vault' | 'podcast'>('flashcards');

  // Flashcards state
  const cards = FLASHCARDS_BY_GRADE[gradeBand];
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Mistake vault 60-sec mini-game state
  const [sprintActive, setSprintActive] = useState(false);
  const [sprintIdx, setSprintIdx] = useState(0);
  const [sprintReveal, setSprintReveal] = useState(false);
  const activeMistakes = mistakeVault.filter((m) => !m.mastered);

  // Podcast state
  const [episodes, setEpisodes] = useState<PodcastEpisode[]>(OFFLINE_PODCASTS);
  const [activeEpId, setActiveEpId] = useState(OFFLINE_PODCASTS[0].id);
  const [playing, setPlaying] = useState(false);
  const [activeLineIdx, setActiveLineIdx] = useState(0);
  const [podcastTopic, setPodcastTopic] = useState('');
  const [podLoading, setPodLoading] = useState(false);
  const [podError, setPodError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lineTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setCardIndex(0);
    setFlipped(false);
  }, [gradeBand]);

  useEffect(() => {
    return () => {
      if (lineTimerRef.current) window.clearInterval(lineTimerRef.current);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const currentCard = cards[cardIndex] ?? cards[0];
  const isCardMastered = masteredFlashcards.includes(currentCard.id);
  const activeEpisode = episodes.find((e) => e.id === activeEpId) ?? episodes[0];

  const stopPlayback = () => {
    setPlaying(false);
    if (lineTimerRef.current) {
      window.clearInterval(lineTimerRef.current);
      lineTimerRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const handleTogglePlay = () => {
    if (playing) {
      stopPlayback();
      return;
    }

    setPlaying(true);
    setActiveLineIdx(0);

    // If real Gemini WAV audio exists, play it directly!
    if (activeEpisode.audioDataUrl && audioRef.current) {
      audioRef.current.currentTime = 0;
      void audioRef.current.play().catch(() => {
        setPlaying(false);
      });
      lineTimerRef.current = window.setInterval(() => {
        setActiveLineIdx((prev) =>
          prev + 1 < activeEpisode.lines.length ? prev + 1 : prev,
        );
      }, 4500);
      return;
    }

    // Offline / pre-cached episode playback using Web Speech + transcript highlight
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      let idx = 0;
      const playLine = () => {
        if (idx >= activeEpisode.lines.length) {
          setPlaying(false);
          return;
        }
        setActiveLineIdx(idx);
        const line = activeEpisode.lines[idx];
        const utter = new SpeechSynthesisUtterance(line.text);
        utter.rate = line.speaker === 'Aarav Dai' ? 1.02 : 0.96;
        utter.pitch = line.speaker === 'Aarav Dai' ? 0.92 : 1.12;
        utter.onend = () => {
          idx += 1;
          playLine();
        };
        utter.onerror = () => {
          setPlaying(false);
        };
        window.speechSynthesis.speak(utter);
      };
      playLine();
    } else {
      lineTimerRef.current = globalThis.setInterval(() => {
        setActiveLineIdx((prev) => {
          if (prev + 1 >= activeEpisode.lines.length) {
            stopPlayback();
            return 0;
          }
          return prev + 1;
        });
      }, 3000) as unknown as number;
    }
  };

  async function handleGeneratePodcast(e: React.FormEvent) {
    e.preventDefault();
    const topic = podcastTopic.trim();
    if (!topic) return;
    stopPlayback();
    setPodLoading(true);
    setPodError(null);
    try {
      const resp = await fetch('/api/study/podcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gradeBand,
          subject: gradeBand === '11-12' ? 'Physics / Economics' : 'Science / Social',
          topic,
          generateAudio: true,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setPodError(data.error || 'Could not generate audio episode right now.');
        return;
      }
      const newEp = data as PodcastEpisode;
      setEpisodes((prev) => [newEp, ...prev]);
      setActiveEpId(newEp.id);
      setActiveLineIdx(0);
      setPodcastTopic('');
      onEarnXp(30, `Podcast: ${topic}`);
    } catch {
      setPodError('Network error while generating your Nepanglish podcast.');
    } finally {
      setPodLoading(false);
    }
  }

  return (
    <section
      id="packs"
      className="py-14 sm:py-20 px-4 sm:px-6 border-t border-slate-200/80 dark:border-white/10"
    >
      <div className="max-w-[1200px] mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8">
          <div>
            <p className="text-xs font-medium text-[#4B5563] dark:text-slate-400 mb-2">
              Chapter-linked study packs · Spaced repetition &amp; Nepanglish audio
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#111827] dark:text-white [text-wrap:balance]">
              Flashcards, Mistake Vault &amp; Podcasts
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onToggleOffline}
              aria-pressed={offlineEnabled}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                offlineEnabled
                  ? 'bg-[#059669] text-white border-[#059669]'
                  : 'bg-white dark:bg-[#131A33] text-[#374151] dark:text-slate-200 border-slate-200 dark:border-white/15'
              }`}
            >
              <WifiOff className="w-3.5 h-3.5" />
              {offlineEnabled ? 'Offline Bus Cache On' : 'Save Offline'}
            </button>

            <div
              role="tablist"
              aria-label="Study pack tools"
              className="inline-flex items-center p-1 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] border border-black/[0.06] dark:border-white/10"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'flashcards'}
                onClick={() => setTab('flashcards')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                  tab === 'flashcards'
                    ? 'bg-white dark:bg-[#FBBF24] text-[#111827] dark:text-[#0B1021] shadow-sm'
                    : 'text-[#4B5563] dark:text-slate-300'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                3D Flashcards
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'vault'}
                onClick={() => setTab('vault')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                  tab === 'vault'
                    ? 'bg-white dark:bg-[#FBBF24] text-[#111827] dark:text-[#0B1021] shadow-sm'
                    : 'text-[#4B5563] dark:text-slate-300'
                }`}
              >
                <BookMarked className="w-3.5 h-3.5" />
                Mistake Vault ({activeMistakes.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'podcast'}
                onClick={() => setTab('podcast')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                  tab === 'podcast'
                    ? 'bg-white dark:bg-[#FBBF24] text-[#111827] dark:text-[#0B1021] shadow-sm'
                    : 'text-[#4B5563] dark:text-slate-300'
                }`}
              >
                <Headphones className="w-3.5 h-3.5" />
                Nepanglish Audio
              </button>
            </div>
          </div>
        </div>

        {/* Tab 1: 3D Flip Flashcards */}
        {tab === 'flashcards' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7">
              <div
                className="relative h-[300px] sm:h-[320px] w-full cursor-pointer select-none"
                style={{ perspective: '1200px' }}
                onClick={() => setFlipped((prev) => !prev)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setFlipped((prev) => !prev);
                  }
                }}
                aria-label="Flip flashcard to see explanation"
              >
                <div
                  className="relative w-full h-full transition-transform duration-500"
                  style={{
                    transformStyle: 'preserve-3d',
                    transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                  }}
                >
                  {/* Front Face */}
                  <div
                    className="absolute inset-0 rounded-3xl bg-[#11141C] dark:bg-[#131A33] text-white border border-white/10 p-7 sm:p-9 flex flex-col justify-between shadow-lg"
                    style={{ backfaceVisibility: 'hidden' }}
                  >
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>{currentCard.subject} · Card {cardIndex + 1} / {cards.length}</span>
                      <span className="inline-flex items-center gap-1 text-[#FBBF24]">
                        <RotateCw className="w-3.5 h-3.5" /> Tap to flip
                      </span>
                    </div>

                    <div className="text-center">
                      <div className="text-xs font-medium text-blue-300 dark:text-[#FBBF24] mb-2">
                        {currentCard.frontTitle}
                      </div>
                      <div className="font-mono text-2xl sm:text-4xl font-bold tracking-tight">
                        {currentCard.formulaOrTerm}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>{isCardMastered ? 'Status: Mastered' : 'Status: Reviewing'}</span>
                      <span>Class {gradeBand} CDC/NEB</span>
                    </div>
                  </div>

                  {/* Back Face */}
                  <div
                    className="absolute inset-0 rounded-3xl bg-white dark:bg-[#192347] text-[#111827] dark:text-white border border-slate-200 dark:border-[#FBBF24]/30 p-7 sm:p-9 flex flex-col justify-between shadow-lg"
                    style={{
                      backfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)',
                    }}
                  >
                    <div className="text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24]">
                      Explanation &amp; Exam Trap
                    </div>
                    <div className="space-y-3">
                      <p className="text-base sm:text-lg font-medium leading-relaxed">
                        {currentCard.backExplanation}
                      </p>
                      <p className="text-sm text-[#059669] dark:text-[#6EE7B7]">
                        नेपाली टिप: {currentCard.nepaliTip}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#FEF3C7] dark:bg-[#2E2410] px-3.5 py-2.5 text-xs text-[#92400E] dark:text-[#FCD34D]">
                      Board Trap: {currentCard.boardTrap}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onAddMistake({
                      question: `${currentCard.frontTitle}: ${currentCard.formulaOrTerm}`,
                      correctAnswer: currentCard.backExplanation,
                      explanation: currentCard.boardTrap,
                      subject: currentCard.subject,
                      nextReviewLabel: 'Due in 3 days',
                    });
                    setFlipped(false);
                    setCardIndex((prev) => (prev + 1) % cards.length);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-xs font-semibold text-[#DC2626] dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                >
                  Save to Mistake Vault
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFlipped(false);
                      setCardIndex((prev) => (prev + 1) % cards.length);
                    }}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-xs font-semibold text-[#111827] dark:text-white cursor-pointer"
                  >
                    Next Card
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onMasterFlashcard(currentCard.id, currentCard.frontTitle);
                      setFlipped(false);
                      setCardIndex((prev) => (prev + 1) % cards.length);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Mastered (+15 XP)
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-4">
              <div className="flex items-center gap-3">
                <Mascot id="english" size="sm" reaction={isCardMastered ? 'happy' : 'idle'} />
                <div>
                  <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white">
                    Chapter Deck Progress
                  </h3>
                  <p className="text-xs text-[#6B7280] dark:text-slate-400">
                    {cards.filter((c) => masteredFlashcards.includes(c.id)).length} of {cards.length} mastered in Class {gradeBand}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {cards.map((c, idx) => {
                  const done = masteredFlashcards.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setCardIndex(idx);
                        setFlipped(false);
                      }}
                      className={`w-full text-left px-4 py-3 rounded-2xl border flex items-center justify-between transition-colors cursor-pointer ${
                        idx === cardIndex
                          ? 'bg-[#EFF6FF] dark:bg-[#1E294D] border-[#2563EB] dark:border-[#FBBF24]'
                          : 'bg-[#F8F9FA] dark:bg-[#0B1021] border-slate-200 dark:border-white/10'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold text-[#111827] dark:text-white">{c.frontTitle}</div>
                        <div className="text-[11px] text-[#6B7280] dark:text-slate-400">{c.subject}</div>
                      </div>
                      <span
                        className={`text-[11px] font-semibold ${
                          done ? 'text-[#059669] dark:text-[#10B981]' : 'text-[#6B7280] dark:text-slate-400'
                        }`}
                      >
                        {done ? 'Mastered' : 'Review'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Smart Mistake Vault (Spaced Repetition) */}
        {tab === 'vault' && (
          <div className="rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-white/10">
              <div className="flex items-center gap-4">
                <Mascot id="math" size="sm" reaction={activeMistakes.length === 0 ? 'happy' : 'idle'} />
                <div>
                  <h3 className="font-display text-xl font-bold text-[#111827] dark:text-white">
                    Your Personal Mistake Vault
                  </h3>
                  <p className="text-xs text-[#6B7280] dark:text-slate-400">
                    Every missed quiz question lands here and returns in 3 days as a 60-second mastery game.
                  </p>
                </div>
              </div>

              {activeMistakes.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSprintActive((prev) => !prev);
                    setSprintIdx(0);
                    setSprintReveal(false);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  {sprintActive ? 'Back to Vault List' : 'Start 60-Sec Mastery Game'}
                </button>
              )}
            </div>

            {activeMistakes.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <p className="font-display text-lg font-bold text-[#059669] dark:text-[#10B981]">
                  Mistake Vault is clear!
                </p>
                <p className="text-sm text-[#4B5563] dark:text-slate-300">
                  Any tricky card or missed mock question will automatically save here for quick revision.
                </p>
              </div>
            ) : sprintActive ? (
              <div className="py-8 max-w-2xl mx-auto text-center space-y-5">
                {(() => {
                  const item = activeMistakes[sprintIdx % activeMistakes.length];
                  return (
                    <>
                      <div className="text-xs text-[#6B7280] dark:text-slate-400">
                        {item.subject} · {item.nextReviewLabel} · {sprintIdx + 1} / {activeMistakes.length}
                      </div>
                      <h4 className="font-display text-2xl font-bold text-[#111827] dark:text-white leading-snug">
                        {item.question}
                      </h4>
                      {!sprintReveal ? (
                        <button
                          type="button"
                          onClick={() => setSprintReveal(true)}
                          className="px-5 py-2.5 rounded-xl bg-[#111827] dark:bg-white text-white dark:text-[#0B1021] text-sm font-semibold cursor-pointer"
                        >
                          Show Answer &amp; Tip
                        </button>
                      ) : (
                        <div className="space-y-4">
                          <div className="rounded-2xl bg-[#ECFDF5] dark:bg-[#0F2A24] p-4 border border-[#A7F3D0] dark:border-[#10B981]/30 text-sm text-[#064E3B] dark:text-emerald-100">
                            <div className="font-semibold mb-1">{item.correctAnswer}</div>
                            <div className="text-xs opacity-85">{item.explanation}</div>
                          </div>
                          <div className="flex items-center justify-center gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                setSprintReveal(false);
                                setSprintIdx((p) => (p + 1) % activeMistakes.length);
                              }}
                              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold text-[#111827] dark:text-white cursor-pointer"
                            >
                              Keep Practicing
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onMasterMistake(item.id);
                                onEarnXp(30, 'Mistake Vault Cleared');
                                setSprintReveal(false);
                                if (activeMistakes.length <= 1) setSprintActive(false);
                              }}
                              className="px-4 py-2 rounded-xl bg-[#059669] text-white text-xs font-semibold cursor-pointer"
                            >
                              Got It! Clear (+30 XP)
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-6">
                {activeMistakes.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-2xl bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200 dark:border-white/10 p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-[#6B7280] dark:text-slate-400 mb-1">
                        <span>{m.subject} · {m.nextReviewLabel}</span>
                        <button
                          type="button"
                          onClick={() => onRemoveMistake(m.id)}
                          aria-label="Remove item from mistake vault"
                          className="text-slate-400 hover:text-red-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-sm font-semibold text-[#111827] dark:text-white leading-snug">
                        {m.question}
                      </p>
                      <p className="mt-1.5 text-xs text-[#4B5563] dark:text-slate-300">
                        Answer: {m.correctAnswer}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onMasterMistake(m.id);
                        onEarnXp(25, 'Mistake Mastered');
                      }}
                      className="self-start text-xs font-semibold text-[#059669] dark:text-[#10B981] hover:underline cursor-pointer"
                    >
                      Mark Mastered (+25 XP)
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Nepanglish 2-Host Audio Podcasts */}
        {tab === 'podcast' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 rounded-3xl bg-[#11141C] dark:bg-[#0D1328] text-white border border-white/10 p-6 flex flex-col justify-between gap-6">
              {activeEpisode.audioDataUrl && (
                <audio
                  ref={audioRef}
                  src={activeEpisode.audioDataUrl}
                  onEnded={() => stopPlayback()}
                  className="hidden"
                />
              )}

              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs text-[#FBBF24] font-medium">
                      {activeEpisode.subject} · {activeEpisode.durationLabel} · {activeEpisode.audioDataUrl ? 'Live Gemini Audio' : 'Offline Cached'}
                    </div>
                    <h3 className="font-display text-2xl font-bold mt-1">
                      {activeEpisode.title}
                    </h3>
                    <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                      {activeEpisode.summary}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    aria-label={playing ? 'Pause Nepanglish podcast' : 'Play Nepanglish podcast'}
                    className="w-12 h-12 rounded-2xl bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] flex items-center justify-center shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
                  >
                    {playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                  </button>
                </div>

                {/* Animated soundwave bars */}
                <div className="mt-5 flex items-end gap-1.5 h-10" aria-hidden="true">
                  {Array.from({ length: 24 }).map((_, i) => {
                    const base = 10 + ((i * 17) % 24);
                    return (
                      <div
                        key={i}
                        className="flex-1 rounded-full bg-[#2563EB] dark:bg-[#FBBF24] transition-all duration-300"
                        style={{
                          height: playing ? `${Math.min(100, base * 2.2)}%` : `${Math.max(18, base)}%`,
                          opacity: playing ? 0.95 : 0.35,
                        }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Conversational Transcript */}
              <div className="space-y-2.5 pt-4 border-t border-white/10 max-h-60 overflow-y-auto pr-1">
                {activeEpisode.lines.map((line, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl p-3 text-xs leading-relaxed transition-colors ${
                      playing && activeLineIdx === idx
                        ? 'bg-[#2563EB]/25 dark:bg-[#FBBF24]/20 border border-[#2563EB]/40 dark:border-[#FBBF24]/40 text-white'
                        : 'bg-white/[0.04] text-slate-300'
                    }`}
                  >
                    <span className="font-semibold text-white mr-2">{line.speaker}:</span>
                    {line.text}
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white">
                  Turn any chapter into a 2-min podcast
                </h3>
                <p className="text-xs text-[#4B5563] dark:text-slate-300 leading-relaxed">
                  Type a chapter from Social Studies, Science, Economics, or Nepali. Aarav Dai &amp; Prakriti Didi explain it in friendly Nepanglish audio for commutes or rest breaks.
                </p>

                <form onSubmit={handleGeneratePodcast} className="space-y-3">
                  <input
                    type="text"
                    value={podcastTopic}
                    onChange={(e) => setPodcastTopic(e.target.value)}
                    placeholder="e.g. Nepal’s Federal Structure, Acids & Bases..."
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                  <button
                    type="submit"
                    disabled={podLoading}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {podLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Recording Nepanglish hosts...
                      </>
                    ) : (
                      'Generate Live Audio Episode'
                    )}
                  </button>
                </form>

                {podError && (
                  <div className="rounded-xl bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-200 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {podError}
                  </div>
                )}
              </div>

              <div className="space-y-2 border-t border-slate-100 dark:border-white/10 pt-4">
                <div className="text-[11px] font-medium text-[#6B7280] dark:text-slate-400">
                  Saved Episodes ({episodes.length})
                </div>
                {episodes.map((ep) => (
                  <button
                    key={ep.id}
                    type="button"
                    onClick={() => {
                      stopPlayback();
                      setActiveEpId(ep.id);
                      setActiveLineIdx(0);
                    }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                      ep.id === activeEpId
                        ? 'bg-[#EFF6FF] dark:bg-[#1E294D] border-[#2563EB] dark:border-[#FBBF24] text-[#111827] dark:text-white'
                        : 'bg-[#F8F9FA] dark:bg-[#0B1021] border-slate-200 dark:border-white/10 text-[#374151] dark:text-slate-300'
                    }`}
                  >
                    <div className="font-semibold truncate">{ep.title}</div>
                    <div className="text-[11px] opacity-70 mt-0.5">{ep.subject} · {ep.durationLabel}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
