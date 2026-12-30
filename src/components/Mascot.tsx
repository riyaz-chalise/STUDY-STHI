import { useState } from 'react';
import { motion } from 'framer-motion';
import { MASCOTS } from '../data/curriculum';
import { MascotId } from '../types/study';
import { BookOpen } from 'lucide-react';

interface MascotProps {
  id: MascotId;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'inline';
  reaction?: 'idle' | 'happy' | 'thinking';
  className?: string;
  onClick?: () => void;
  title?: string;
}

const SIZE_CLASSES: Record<NonNullable<MascotProps['size']>, string> = {
  inline: 'w-9 h-9 sm:w-11 sm:h-11 rounded-xl align-middle',
  xs: 'w-8 h-8 rounded-lg',
  sm: 'w-14 h-14 rounded-2xl',
  md: 'w-24 h-24 rounded-3xl',
  lg: 'w-32 h-32 sm:w-36 sm:h-36 rounded-3xl',
};

export function Mascot({
  id,
  size = 'md',
  reaction = 'idle',
  className = '',
  onClick,
  title,
}: MascotProps) {
  const [imgError, setImgError] = useState(false);
  const info = MASCOTS[id];

  const animateProps =
    reaction === 'happy'
      ? { y: [0, -10, 0, -5, 0], rotate: [0, -6, 6, -3, 0], scale: [1, 1.08, 1] }
      : reaction === 'thinking'
        ? { rotate: [-3, 3, -3], y: [0, -3, 0] }
        : { y: [0, -2, 0] };

  const transitionProps =
    reaction === 'happy'
      ? { duration: 0.7, ease: 'easeOut' as const }
      : reaction === 'thinking'
        ? { duration: 1.6, repeat: Infinity, ease: 'easeInOut' as const }
        : { duration: 3.4, repeat: Infinity, ease: 'easeInOut' as const };

  const isInline = size === 'inline';

  const inner = (
    <motion.div
      whileHover={{ y: -4, rotate: id === 'math' ? -3 : 3, scale: 1.04 }}
      whileTap={{ scale: 0.95 }}
      animate={animateProps}
      transition={transitionProps}
      className={`relative overflow-hidden flex items-center justify-center shrink-0 select-none ${
        SIZE_CLASSES[size]
      } ${
        isInline
          ? 'bg-[#F4F3EE] dark:bg-[#F4F3EE] ring-1 ring-black/5 dark:ring-[#FBBF24]/40 shadow-sm'
          : 'bg-[#F4F3EE] dark:bg-[#F4F3EE] dark:ring-2 dark:ring-[#FBBF24]/25'
      } ${onClick ? 'cursor-pointer' : ''} ${className}`}
      title={title ?? `${info.name} — ${info.subject}`}
    >
      {imgError ? (
        <div
          className="w-full h-full flex items-center justify-center text-white"
          style={{ backgroundColor: info.accentDay }}
        >
          <BookOpen className="w-1/2 h-1/2" />
        </div>
      ) : (
        <img
          src={info.image}
          alt={`${info.name} — ${info.subject} Study Buddy`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover mix-blend-multiply"
        />
      )}
    </motion.div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`Ask ${info.name} about ${info.subject}`}
        className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#FBBF24] rounded-3xl"
      >
        {inner}
      </button>
    );
  }

  return inner;
}
