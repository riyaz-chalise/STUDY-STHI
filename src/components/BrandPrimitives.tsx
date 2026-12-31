import { type ButtonHTMLAttributes, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, Loader2 } from 'lucide-react';

interface BrandButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  children: ReactNode;
}

const BUTTON_VARIANTS = {
  primary:
    'bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021] shadow-sm border border-transparent',
  secondary:
    'bg-white dark:bg-[#131A33] hover:bg-slate-50 dark:hover:bg-white/5 text-[#111827] dark:text-white border border-slate-200 dark:border-white/15',
  ghost:
    'bg-transparent hover:bg-slate-100 dark:hover:bg-white/5 text-[#374151] dark:text-slate-200 border border-transparent',
  danger:
    'bg-[#DC2626] hover:bg-[#B91C1C] text-white border border-transparent',
};

const BUTTON_SIZES = {
  sm: 'px-3.5 py-2 text-xs rounded-lg',
  md: 'px-5 py-2.5 text-sm rounded-xl',
  lg: 'px-6 py-3 text-sm rounded-xl',
};

export function BrandButton({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  children,
  ...rest
}: BrandButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
      {children}
    </button>
  );
}

interface BrandCardProps {
  children: ReactNode;
  className?: string;
}

export function BrandCard({ children, className = '' }: BrandCardProps) {
  return (
    <div
      className={`rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 ${className}`}
    >
      {children}
    </div>
  );
}

interface SectionHeadingProps {
  kicker?: string;
  title: string;
  description?: string;
  align?: 'left' | 'center';
}

export function SectionHeading({
  kicker,
  title,
  description,
  align = 'left',
}: SectionHeadingProps) {
  return (
    <div className={align === 'center' ? 'text-center max-w-2xl mx-auto' : 'max-w-2xl'}>
      {kicker && (
        <p className="text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24] mb-2">
          {kicker}
        </p>
      )}
      <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#111827] dark:text-white [text-wrap:balance]">
        {title}
      </h2>
      {description && (
        <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#4B5563] dark:text-slate-300">
          {description}
        </p>
      )}
    </div>
  );
}

interface BrandAlertProps {
  tone?: 'info' | 'success' | 'error';
  title?: string;
  children: ReactNode;
}

export function BrandAlert({ tone = 'info', title, children }: BrandAlertProps) {
  const styles = {
    info: 'bg-[#EFF6FF] dark:bg-[#1E294D]/60 border-blue-200 dark:border-blue-400/25 text-[#1E3A8A] dark:text-blue-100',
    success:
      'bg-[#ECFDF5] dark:bg-[#064E3B]/35 border-emerald-200 dark:border-emerald-500/30 text-[#065F46] dark:text-emerald-100',
    error:
      'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-200',
  };
  const Icon = tone === 'success' ? CheckCircle2 : tone === 'error' ? AlertCircle : Info;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-xl border p-3.5 text-xs flex items-start gap-2.5 leading-relaxed ${styles[tone]}`}
    >
      <Icon className="w-4 h-4 shrink-0 mt-0.5" />
      <div className="space-y-0.5">
        {title && <div className="font-semibold">{title}</div>}
        <div>{children}</div>
      </div>
    </div>
  );
}

interface BrandEmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function BrandEmptyState({ icon, title, description, action }: BrandEmptyStateProps) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-white/60 dark:bg-[#131A33]/60 px-6 py-10 text-center space-y-3">
      <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/5 text-[#6B7280] dark:text-slate-300 inline-flex items-center justify-center mx-auto">
        {icon}
      </div>
      <h3 className="font-display text-base font-bold text-[#111827] dark:text-white">{title}</h3>
      <p className="text-xs sm:text-sm text-[#6B7280] dark:text-slate-400 max-w-md mx-auto leading-relaxed">
        {description}
      </p>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}
