import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Mascot } from './Mascot';
import { MascotId } from '../types/study';

interface Segment {
  text?: string;
  mascot?: MascotId;
}

const SEGMENTS: Segment[] = [
  { text: 'Replace' },
  { text: 'evening' },
  { text: 'tuition.' },
  { text: 'Study' },
  { text: 'Sathi' },
  { text: 'builds' },
  { mascot: 'science' },
  { text: 'deep' },
  { text: 'concepts,' },
  { text: 'guides' },
  { mascot: 'math' },
  { text: 'homework' },
  { text: 'with' },
  { text: 'hints,' },
  { text: 'grades' },
  { mascot: 'coach' },
  { text: 'handwritten' },
  { text: 'sheets,' },
  { text: 'and' },
  { text: 'tracks' },
  { mascot: 'nepali' },
  { text: 'real' },
  { text: 'progress' },
  { text: 'for' },
  { text: 'students' },
  { text: 'and' },
  { text: 'parents.' },
];

function RevealWord({
  segment,
  index,
  total,
  progress,
}: {
  segment: Segment;
  index: number;
  total: number;
  progress: ReturnType<typeof useScroll>['scrollYProgress'];
}) {
  const start = index / (total + 3);
  const end = Math.min(1, start + 0.14);
  const opacity = useTransform(progress, [start, end], [0.22, 1]);
  const scale = useTransform(progress, [start, end], [0.85, 1]);

  if (segment.mascot) {
    return (
      <motion.span
        style={{ opacity, scale }}
        className="inline-flex align-middle mx-1.5 -mt-1.5"
      >
        <Mascot id={segment.mascot} size="inline" reaction="idle" />
      </motion.span>
    );
  }

  return (
    <motion.span
      style={{ opacity }}
      className="inline-block mr-[0.26em] text-[#111827] dark:text-[#F8FAFC]"
    >
      {segment.text}
    </motion.span>
  );
}

export function ScrollRevealManifesto() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 0.85', 'end 0.45'],
  });

  return (
    <section
      ref={containerRef}
      className="py-16 sm:py-24 px-4 sm:px-6 border-t border-slate-200/80 dark:border-white/10"
    >
      <div className="max-w-4xl mx-auto text-center">
        <h2 className="font-display font-bold tracking-[-0.035em] leading-[1.22] text-[clamp(1.75rem,3.6vw,3rem)] [text-wrap:balance]">
          {SEGMENTS.map((seg, idx) => (
            <RevealWord
              key={idx}
              segment={seg}
              index={idx}
              total={SEGMENTS.length}
              progress={scrollYProgress}
            />
          ))}
        </h2>
      </div>
    </section>
  );
}
