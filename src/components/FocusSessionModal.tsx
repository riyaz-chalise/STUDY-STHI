import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Timer, X } from 'lucide-react';
import { Mascot } from './Mascot';

interface FocusSessionModalProps {
  open: boolean;
  onClose: () => void;
  onPulseUpdate: (subject: string, minsElapsed: number, active: boolean) => void;
  onCompleteSprint: (subject: string) => void;
}

const SUBJECT_CHOICES = ['Mathematics', 'Science', 'English', 'Nepali', 'Social Studies', 'Physics / Acc.'];
const DURATION_CHOICES = [15, 25, 45];

export function FocusSessionModal({
  open,
  onClose,
  onPulseUpdate,
  onCompleteSprint,
}: FocusSessionModalProps) {
  const [subject, setSubject] = useState('Mathematics');
  const [minutesPreset, setMinutesPreset] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) {
      onPulseUpdate(subject, Math.max(1, Math.floor((minutesPreset * 60 - secondsLeft) / 60)), false);
      return;
    }

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          onCompleteSprint(subject);
          onPulseUpdate(subject, minutesPreset, false);
          return 0;
        }
        const elapsedMins = Math.max(1, Math.ceil((minutesPreset * 60 - (prev - 1)) / 60));
        onPulseUpdate(subject, elapsedMins, true);
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, subject, minutesPreset]);

  const handlePreset = (mins: number) => {
    setRunning(false);
    setMinutesPreset(mins);
    setSecondsLeft(mins * 60);
  };

  if (!open) return null;

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const pct = Math.round(((minutesPreset * 60 - secondsLeft) / (minutesPreset * 60)) * 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="focus-timer-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-[#0D1328] text-white border border-white/10 p-6 shadow-2xl space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <Mascot id="science" size="xs" reaction={running ? 'thinking' : 'idle'} />
            <div>
              <p className="text-[11px] font-medium text-[#10B981]">
                {running ? 'Live Study Pulse synced to Parent View' : 'Distraction-Free Sprint'}
              </p>
              <h3 id="focus-timer-title" className="font-display text-xl font-bold">
                Focus Study Timer
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close focus timer"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Timer circle */}
        <div className="text-center py-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-3">
          <div className="inline-flex items-center gap-1.5 text-xs text-[#FBBF24]">
            <Timer className="w-4 h-4" />
            {subject}
          </div>
          <div className="font-mono text-6xl font-bold tracking-tight tabular-nums text-white">
            {mm}:{ss}
          </div>
          <div className="max-w-[220px] mx-auto h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#10B981] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Subject chips */}
        <div>
          <div className="text-[11px] text-slate-400 mb-2">Studying now</div>
          <div className="flex flex-wrap gap-1.5">
            {SUBJECT_CHOICES.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => {
                  setSubject(sub);
                  if (running) {
                    onPulseUpdate(sub, Math.max(1, Math.ceil((minutesPreset * 60 - secondsLeft) / 60)), true);
                  }
                }}
                className={`px-2.5 py-1 text-xs rounded-lg border cursor-pointer ${
                  subject === sub
                    ? 'bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] border-transparent font-semibold'
                    : 'border-white/15 text-slate-300 hover:bg-white/10'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        </div>

        {/* Duration presets */}
        <div className="flex items-center justify-center gap-2">
          {DURATION_CHOICES.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => handlePreset(m)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono cursor-pointer border ${
                minutesPreset === m
                  ? 'border-[#FBBF24] text-[#FBBF24] bg-[#FBBF24]/10'
                  : 'border-white/15 text-slate-300'
              }`}
            >
              {m}m
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              const next = !running;
              setRunning(next);
              if (next) {
                onPulseUpdate(subject, Math.max(1, Math.ceil((minutesPreset * 60 - secondsLeft) / 60)), true);
              }
            }}
            className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#10B981] hover:bg-[#059669] text-[#0B1021] text-sm font-bold cursor-pointer"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {running ? 'Pause Session' : 'Start Focus Sprint'}
          </button>

          <button
            type="button"
            onClick={() => handlePreset(minutesPreset)}
            aria-label="Reset focus timer"
            className="p-3 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        <p className="text-center text-[11px] text-slate-400">
          Completing a sprint awards +50 XP and updates your parent’s weekly report automatically.
        </p>
      </div>
    </div>
  );
}
