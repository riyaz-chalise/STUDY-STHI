import { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Film,
  Pause,
  Play,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AD_VIDEOS,
  AD_VIDEO_DIMENSIONS,
  AdAspectRatio,
  AdAssets,
  AdVideoId,
  loadAdAssets,
  renderAdFrame,
  startAdSoundtrack,
} from '../lib/adVideoEngine';
import { useEffect } from 'react';

interface SocialReel {
  id: AdVideoId;
  order: string;
  tag: string;
  title: string;
  durationLabel: string;
  sizeLabel: string;
  hookLine: string;
  mp4Src: string;
  posterSrc: string;
  downloadName: string;
  caption: string;
  beats: string[];
}

const SOCIAL_REELS: SocialReel[] = [
  {
    id: 'launching-soon',
    order: '01',
    tag: 'Launch Teaser',
    title: 'Launching Soon',
    durationLabel: '0:14',
    sizeLabel: '5.5 MB',
    hookLine: 'Something smarter is coming soon.',
    mp4Src: '/reels/study-sathi-launching-soon-reel.mp4',
    posterSrc: '/reels/study-sathi-launching-soon-reel.jpg',
    downloadName: 'study-sathi-launching-soon-reel.mp4',
    caption: `Something smarter is coming to Nepal.

Meet Study Sathi — the hint-first AI study companion parents actually trust.
• Step-by-step EN & Nepali hints (zero copy-paste cheating)
• SEE & NEB rubric answer grading
• Evening Focus Lock (7–9 PM)
• Friday WhatsApp proof reports for parents

Classes 1–12 · Launching Soon.
Save this Reel & follow for early access!

#StudySathi #LaunchingSoon #NepalEdTech #SEE2083 #NEB #BLE #NepaliStudents #StudyReels`,
    beats: ['Aperture Hook', 'Felt Mascot Duo', '4-Feature Stack', 'Brand Reveal', 'Waitlist CTA'],
  },
  {
    id: 'hooked-homework',
    order: '02',
    tag: 'Hook Reel 01',
    title: '10:42 PM Homework Fight',
    durationLabel: '0:14',
    sizeLabel: '4.8 MB',
    hookLine: '10:42 PM. Still stuck on SEE Math?',
    mp4Src: '/reels/study-sathi-homework-hook-reel.mp4',
    posterSrc: '/reels/study-sathi-homework-hook-reel.jpg',
    downloadName: 'study-sathi-homework-hook-reel.mp4',
    caption: `10:42 PM. Still stuck on SEE Math?

Copying raw answers fails board exams. Study Sathi guides your child with calm step-by-step hints and checks handwritten sheets with real SEE/NEB rubrics—saving every mistake into their vault.

No more homework fights. Try 30 days free at studysathi.np.

#StudySathi #SEEPrep #HomeworkHelp #MathNepal #ParentApproved #NEBExams #EdTechNepal`,
    beats: ['10:42 PM Hook', 'Copy Strikeout', 'Hint-First Steps', '3.5/4 Rubric Ring', '30-Day Free CTA'],
  },
  {
    id: 'hooked-parent',
    order: '03',
    tag: 'Hook Reel 02',
    title: 'The Parent Superpower',
    durationLabel: '0:15',
    sizeLabel: '4.9 MB',
    hookLine: "They say they're studying... are they really?",
    mp4Src: '/reels/study-sathi-parent-hook-reel.mp4',
    posterSrc: '/reels/study-sathi-parent-hook-reel.jpg',
    downloadName: 'study-sathi-parent-hook-reel.mp4',
    caption: `They say they're studying... are they really?

Turn 7–9 PM into real focus with Study Sathi:
• Focus Lock blocks YouTube, TikTok & games with a parent PIN
• Live chapter mastery heatmap (Math, Science, English, Nepali)
• Friday 6 PM WhatsApp proof report delivered automatically

NPR 299/mo vs. NPR 5,000+ home tuition. eSewa & Khalti ready.

#StudySathi #NepaliParents #FocusLock #SEE #NEB #SmartParenting #NepalEducation`,
    beats: ['Distraction Hook', 'Focus Lock Shield', 'Mastery Heatmap', 'WhatsApp Report', 'NPR 299 Value'],
  },
];

function ReelCard({ reel }: { reel: SocialReel }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [copied, setCopied] = useState(false);

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play();
      setPlaying(true);
    } else {
      el.pause();
      setPlaying(false);
    }
  };

  const toggleMute = () => {
    const el = videoRef.current;
    if (!el) return;
    const next = !muted;
    el.muted = next;
    setMuted(next);
  };

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(reel.caption);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <article className="rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-4 flex flex-col justify-between gap-4 shadow-sm">
      {/* Vertical 9:16 Reel Player */}
      <div className="relative w-full aspect-[9/16] rounded-2xl overflow-hidden bg-[#080D1F] group">
        <video
          ref={videoRef}
          src={reel.mp4Src}
          poster={reel.posterSrc}
          playsInline
          loop
          muted={muted}
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onClick={togglePlay}
          className="w-full h-full object-cover cursor-pointer"
        />

        {/* Center Play / Pause Tap Overlay */}
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? `Pause ${reel.title} reel` : `Play ${reel.title} reel`}
          className={`absolute inset-0 flex items-center justify-center transition-opacity cursor-pointer ${
            playing ? 'opacity-0 group-hover:opacity-100 bg-black/15' : 'opacity-100 bg-black/20'
          }`}
        >
          <span className="w-16 h-16 rounded-full bg-white/92 text-[#0B1021] shadow-xl flex items-center justify-center transition-transform group-hover:scale-105">
            {playing ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-0.5" />}
          </span>
        </button>

        {/* Bottom Audio Toggle inside Video */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between pointer-events-none">
          <span className="font-mono tabular-nums text-[11px] font-semibold text-white bg-black/55 backdrop-blur-xs px-2.5 py-1 rounded-lg">
            9:16 · {reel.durationLabel}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleMute();
            }}
            aria-label={muted ? 'Unmute reel audio' : 'Mute reel audio'}
            className="pointer-events-auto p-2 rounded-lg bg-black/60 hover:bg-black/80 text-white cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#FBBF24]" />}
          </button>
        </div>
      </div>

      {/* Meta & Details */}
      <div className="space-y-3 px-1">
        <div>
          <div className="flex items-center justify-between text-xs font-mono text-[#6B7280] dark:text-slate-400">
            <span>
              {reel.order}. {reel.tag}
            </span>
            <span className="tabular-nums">1080×1920 · {reel.sizeLabel}</span>
          </div>
          <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white mt-1">
            {reel.title}
          </h3>
          <p className="text-xs text-[#4B5563] dark:text-slate-300 mt-1">
            “{reel.hookLine}”
          </p>
        </div>

        <div className="text-[11px] text-[#6B7280] dark:text-slate-400 leading-relaxed">
          {reel.beats.join('  ·  ')}
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <a
            href={reel.mp4Src}
            download={reel.downloadName}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021] text-xs font-bold transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            Download MP4
          </a>
          <button
            type="button"
            onClick={() => void handleCopyCaption()}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-white text-xs font-semibold hover:border-[#2563EB] dark:hover:border-[#FBBF24] transition-colors cursor-pointer whitespace-nowrap"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#10B981] shrink-0" /> : <Copy className="w-3.5 h-3.5 shrink-0" />}
            {copied ? 'Copied' : 'Copy Caption'}
          </button>
        </div>
      </div>
    </article>
  );
}

function CustomCanvasPreview() {
  const [selectedId, setSelectedId] = useState<AdVideoId>('launching-soon');
  const [aspectRatio, setAspectRatio] = useState<AdAspectRatio>('9:16');
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const assetsRef = useRef<AdAssets>({ vectorMascot: null, patchMascot: null, feltMascot: null });
  const timeRef = useRef(0);
  const lastRef = useRef<number | null>(null);
  const soundRef = useRef<{ stop: () => void; audioCtx: AudioContext } | null>(null);

  const activeVideo = AD_VIDEOS.find((v) => v.id === selectedId) ?? AD_VIDEOS[0];
  const dims = AD_VIDEO_DIMENSIONS[aspectRatio];

  useEffect(() => {
    let alive = true;
    void loadAdAssets().then((loaded) => {
      if (alive) assetsRef.current = loaded;
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const tick = (now: number) => {
      if (lastRef.current === null) lastRef.current = now;
      const dt = Math.min(0.08, (now - lastRef.current) / 1000);
      lastRef.current = now;
      let next = timeRef.current + dt;
      if (next >= activeVideo.duration) next = 0;
      timeRef.current = next;
      renderAdFrame(ctx, selectedId, dims.width, dims.height, next, assetsRef.current);
      if (playing) rafId = window.requestAnimationFrame(tick);
    };

    renderAdFrame(ctx, selectedId, dims.width, dims.height, timeRef.current, assetsRef.current);
    if (playing) rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      lastRef.current = null;
    };
  }, [playing, selectedId, dims.width, dims.height, activeVideo.duration]);

  useEffect(() => {
    if (playing && !muted) {
      soundRef.current?.stop();
      soundRef.current = startAdSoundtrack(selectedId, Math.max(0.5, activeVideo.duration - timeRef.current));
    } else {
      soundRef.current?.stop();
      soundRef.current = null;
    }
    return () => {
      soundRef.current?.stop();
      soundRef.current = null;
    };
  }, [playing, muted, selectedId, activeVideo.duration]);

  return (
    <div className="rounded-3xl bg-[#0B1021] border border-white/10 p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {AD_VIDEOS.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => {
                timeRef.current = 0;
                setSelectedId(v.id);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                selectedId === v.id ? 'bg-[#FBBF24] text-[#0B1021]' : 'bg-white/10 text-slate-200 hover:bg-white/15'
              }`}
            >
              {v.shortLabel}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          {(['9:16', '1:1', '16:9'] as AdAspectRatio[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setAspectRatio(r)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold cursor-pointer ${
                aspectRatio === r ? 'bg-[#2563EB] text-white' : 'bg-white/10 text-slate-300'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-center rounded-2xl bg-[#060914] p-4 overflow-hidden">
        <canvas
          ref={canvasRef}
          width={dims.width}
          height={dims.height}
          className={
            aspectRatio === '9:16'
              ? 'h-[360px] w-auto rounded-lg'
              : aspectRatio === '1:1'
                ? 'h-[320px] w-auto rounded-lg'
                : 'w-full max-w-[640px] h-auto rounded-lg'
          }
        />
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#0B1021] text-xs font-bold cursor-pointer"
        >
          {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          {playing ? 'Pause' : 'Play'}
        </button>
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 text-white text-xs font-semibold cursor-pointer"
        >
          {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-[#FBBF24]" />}
          {muted ? 'Unmute Beat' : 'Mute'}
        </button>
      </div>
    </div>
  );
}

export function AdVideoStudio() {
  const [showCustomStudio, setShowCustomStudio] = useState(false);

  return (
    <section
      id="videos"
      className="py-16 sm:py-24 px-4 sm:px-6 border-t border-slate-200/80 dark:border-white/10"
    >
      <div className="max-w-[1200px] mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-medium text-[#2563EB] dark:text-[#FBBF24] mb-2">
              <Film className="w-4 h-4" />
              <span>Social Media Reels</span>
              <span aria-hidden="true">·</span>
              <span>1080×1920 Vertical MP4</span>
              <span aria-hidden="true">·</span>
              <span>Audio Included</span>
            </div>
            <h2 className="font-display font-bold tracking-[-0.03em] text-[clamp(1.85rem,3.6vw,2.75rem)] leading-[1.1] text-[#111827] dark:text-white [text-wrap:balance]">
              3 Ready-to-Post Study Sathi Reels
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#4B5563] dark:text-slate-300 leading-relaxed">
              Rendered in full 9:16 vertical H.264/AAC MP4 format with smooth transitions and synthesized music—ready to upload directly to Instagram Reels, TikTok, Facebook Reels, and YouTube Shorts.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowCustomStudio((prev) => !prev)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-xs font-semibold text-[#111827] dark:text-white hover:border-[#2563EB] dark:hover:border-[#FBBF24] transition-colors self-start cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-4 h-4" />
            {showCustomStudio ? 'Hide Multi-Ratio Preview' : 'Preview 1:1 & 16:9 Cuts'}
          </button>
        </div>

        {/* 3 Real Vertical MP4 Reel Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {SOCIAL_REELS.map((reel) => (
            <ReelCard key={reel.id} reel={reel} />
          ))}
        </div>

        {showCustomStudio && <CustomCanvasPreview />}
      </div>
    </section>
  );
}
