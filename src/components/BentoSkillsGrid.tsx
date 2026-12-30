import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Clock, MessageSquare, ShieldCheck } from 'lucide-react';
import { BENTO_SKILLS } from '../data/curriculum';
import { BentoSkillCard } from '../types/study';
import { Mascot } from './Mascot';

interface BentoSkillsGridProps {
  onSelectCard: (target: BentoSkillCard['targetSection']) => void;
}

function CardPreview({ card }: { card: BentoSkillCard }) {
  if (card.previewType === 'hint') {
    return (
      <div className="rounded-xl bg-black/30 p-3.5 text-left space-y-2 border border-white/10">
        <div className="text-[11px] font-mono text-white/60">Class 8 · Factorization</div>
        <div className="text-sm font-semibold text-white">x² − 7x + 12 = ?</div>
        <div className="pt-2 border-t border-white/10 text-xs text-blue-200">
          Hint 1: Find two numbers that multiply to +12 and add to −7.
        </div>
        <div className="text-[11px] text-white/60">
          नेपालीमा बुझ्नुहोस् → (x − 3)(x − 4)
        </div>
      </div>
    );
  }

  if (card.previewType === 'rubric') {
    return (
      <div className="rounded-xl bg-white/95 text-[#111827] p-3.5 text-left space-y-2 shadow-sm">
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
          <span>SEE Rubric</span>
          <span className="font-semibold text-[#2563EB]">3.5 / 4.0</span>
        </div>
        <div className="space-y-1.5 text-xs">
          <div className="flex justify-between">
            <span>Formula written</span>
            <span className="font-mono tabular-nums text-[#059669]">1 / 1</span>
          </div>
          <div className="flex justify-between">
            <span>Substitution &amp; steps</span>
            <span className="font-mono tabular-nums text-[#059669]">2 / 2</span>
          </div>
          <div className="flex justify-between">
            <span>Final unit stated</span>
            <span className="font-mono tabular-nums text-[#D97706]">0.5 / 1</span>
          </div>
        </div>
      </div>
    );
  }

  if (card.previewType === 'mock') {
    return (
      <div className="rounded-xl bg-[#111827] text-white p-3.5 text-left space-y-2.5 border border-white/10">
        <div className="flex items-center justify-between text-[11px] font-mono text-[#FBBF24]">
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3 h-3" /> 09:42 left
          </span>
          <span>Q2 / 4</span>
        </div>
        <div className="text-xs font-semibold leading-snug">
          If sin θ = 1/2 (acute), what is the value of θ?
        </div>
        <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono">
          <div className="px-2 py-1 rounded-md bg-[#10B981]/25 text-[#6EE7B7] border border-[#10B981]/40">A. 30°</div>
          <div className="px-2 py-1 rounded-md bg-white/5 text-white/70">B. 45°</div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-white/95 text-[#111827] p-3.5 text-left space-y-2 shadow-sm">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#059669]">
        <MessageSquare className="w-3.5 h-3.5" /> Friday 5:00 PM · WhatsApp
      </div>
      <p className="text-xs leading-relaxed text-slate-700">
        Aarav studied <span className="font-semibold tabular-nums">8.5 hrs</span> this week. Scored <span className="font-semibold tabular-nums">62%</span> in Class 8 Algebra — needs practice on Factorization.
      </p>
      <div className="flex items-center gap-1 text-[11px] text-[#059669] font-medium">
        <CheckCircle2 className="w-3 h-3" /> Sent automatically to parent
      </div>
    </div>
  );
}

const SURFACE_MAP: Record<BentoSkillCard['surfaceTone'], string> = {
  dark: 'bg-[#11141C] text-white border-white/10',
  blue: 'bg-[#2563EB] text-white border-[#1D4ED8]',
  warm: 'bg-[#F5EFE6] dark:bg-[#19223E] text-[#111827] dark:text-white border-slate-200 dark:border-white/10',
  emerald: 'bg-[#0F2F28] text-white border-[#10B981]/25',
};

export function BentoSkillsGrid({ onSelectCard }: BentoSkillsGridProps) {
  return (
    <section className="py-12 sm:py-16 px-4 sm:px-6 max-w-[1200px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div>
          <p className="text-xs font-medium text-[#4B5563] dark:text-slate-400 mb-2">
            Built for Nepali families · Zero ads · Parent-verified
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#111827] dark:text-white [text-wrap:balance]">
            Four study pillars. One tuition replacement.
          </h2>
        </div>
        <p className="text-sm text-[#4B5563] dark:text-slate-300 max-w-sm">
          Every tool works directly inside the app — from hint-first textbook coaching to Friday WhatsApp proof.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
        {BENTO_SKILLS.map((card, i) => {
          const isWarm = card.surfaceTone === 'warm';
          return (
            <motion.button
              key={card.id}
              type="button"
              onClick={() => onSelectCard(card.targetSection)}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: i * 0.06, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -6 }}
              className={`group text-left rounded-[24px] p-5 border flex flex-col justify-between min-h-[340px] cursor-pointer transition-shadow hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#FBBF24] ${SURFACE_MAP[card.surfaceTone]}`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-5">
                  <span
                    className={`text-[11px] font-medium ${
                      isWarm ? 'text-[#4B5563] dark:text-slate-300' : 'text-white/75'
                    }`}
                  >
                    {card.kicker}
                  </span>
                  <Mascot id={card.mascot} size="sm" reaction="idle" />
                </div>

                <CardPreview card={card} />
              </div>

              <div className="mt-6">
                <h3 className="font-display text-xl font-bold tracking-tight">
                  {card.title}
                </h3>
                <p
                  className={`mt-1.5 text-sm leading-relaxed ${
                    isWarm ? 'text-[#4B5563] dark:text-slate-300' : 'text-white/80'
                  }`}
                >
                  {card.subtitle}
                </p>
                <div
                  className={`mt-4 inline-flex items-center gap-1.5 text-xs font-semibold ${
                    isWarm ? 'text-[#2563EB] dark:text-[#FBBF24]' : 'text-white'
                  }`}
                >
                  Open tool
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Subtle Trust Strip directly adjacent */}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-[#4B5563] dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#059669] dark:text-[#10B981]" />
          No YouTube or TikTok rabbit holes
        </span>
        <span aria-hidden="true" className="hidden sm:inline">·</span>
        <span>Works smoothly on budget Android phones</span>
        <span aria-hidden="true" className="hidden sm:inline">·</span>
        <span>Pay safely with eSewa, Khalti, or ConnectIPS</span>
      </div>
    </section>
  );
}
