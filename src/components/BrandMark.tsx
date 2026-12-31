interface BrandMarkProps {
  variant?: 'horizontal' | 'vertical' | 'symbol' | 'wordmark';
  size?: 'sm' | 'md' | 'lg';
  tone?: 'auto' | 'light' | 'dark';
  className?: string;
}

export const BRAND_LOGO_SRC = '/assets/aistudio/image_5b3e3bce_9112a767.jpg';

const SYMBOL_SIZES = {
  sm: 'w-7 h-7 rounded-lg',
  md: 'w-8 h-8 rounded-xl',
  lg: 'w-12 h-12 rounded-2xl',
};

const TEXT_SIZES = {
  sm: 'text-sm',
  md: 'text-base sm:text-lg',
  lg: 'text-xl sm:text-2xl',
};

export function BrandMark({
  variant = 'horizontal',
  size = 'md',
  tone = 'auto',
  className = '',
}: BrandMarkProps) {
  const textTone =
    tone === 'light'
      ? 'text-[#111827]'
      : tone === 'dark'
        ? 'text-white'
        : 'text-[#111827] dark:text-white';

  const ringTone =
    tone === 'dark'
      ? 'ring-white/20'
      : tone === 'light'
        ? 'ring-black/10'
        : 'ring-black/10 dark:ring-white/20';

  const symbol = (
    <span
      className={`${SYMBOL_SIZES[size]} bg-white ring-1 ${ringTone} inline-flex items-center justify-center overflow-hidden shrink-0 shadow-xs`}
    >
      <img
        src={BRAND_LOGO_SRC}
        alt="Study Sathi emblem"
        className="w-full h-full object-contain scale-110"
      />
    </span>
  );

  const wordmark = (
    <span
      className={`font-display font-extrabold tracking-[-0.03em] leading-none whitespace-nowrap ${TEXT_SIZES[size]} ${textTone}`}
    >
      Study <span className={tone === 'dark' ? 'text-[#FBBF24]' : 'text-[#2563EB] dark:text-[#FBBF24]'}>Sathi</span>
    </span>
  );

  if (variant === 'symbol') {
    return <span className={`inline-flex ${className}`}>{symbol}</span>;
  }

  if (variant === 'wordmark') {
    return <span className={`inline-flex items-center ${className}`}>{wordmark}</span>;
  }

  if (variant === 'vertical') {
    return (
      <span className={`inline-flex flex-col items-center gap-2 ${className}`}>
        {symbol}
        {wordmark}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      {symbol}
      {wordmark}
    </span>
  );
}
