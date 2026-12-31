import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import type { LucideIcon } from 'lucide-react';
import { AlertCircle, CheckCircle2, Info, Loader2 } from 'lucide-react';

function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

export const BRAND_LOGO_SRC = '/assets/aistudio/image_5b3e3bce_9112a767.jpg';

export function BrandMark({
  size = 'md',
  subtitle,
  className,
}: {
  size?: 'sm' | 'md';
  subtitle?: string;
  className?: string;
}) {
  const imgSize = size === 'sm' ? 'w-6 h-6' : 'w-7 h-7';
  const textSize = size === 'sm' ? 'text-base' : 'text-lg';
  return (
    <span className={cx('inline-flex items-center gap-2 shrink-0', className)}>
      <img
        src={BRAND_LOGO_SRC}
        alt="Study Sathi"
        className={cx(imgSize, 'rounded-md object-contain bg-white ring-1 ring-black/10 shrink-0')}
      />
      <span className="leading-tight min-w-0">
        <span
          className={cx(
            'block font-display font-extrabold tracking-tight text-[var(--ss-ink)] whitespace-nowrap',
            textSize,
          )}
        >
          Study Sathi
        </span>
        {subtitle && (
          <span className="block text-[11px] font-medium text-[var(--ss-ink-muted)] truncate">
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'success' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021] border border-transparent',
  secondary:
    'bg-white dark:bg-[#131A33] hover:bg-slate-50 dark:hover:bg-white/5 text-[#111827] dark:text-[#F8FAFC] border border-slate-300 dark:border-white/20',
  tertiary:
    'bg-transparent hover:bg-slate-100 dark:hover:bg-white/10 text-[#4B5563] dark:text-slate-300 border border-transparent',
  success:
    'bg-[#059669] hover:bg-[#047857] text-white border border-transparent',
  danger:
    'bg-white dark:bg-red-950/30 hover:bg-red-50 dark:hover:bg-red-950/50 text-[#DC2626] dark:text-red-300 border border-red-200 dark:border-red-500/30',
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs gap-1.5 rounded-[10px]',
  md: 'px-4 py-2 text-xs sm:text-sm gap-2 rounded-[10px]',
  lg: 'px-5 py-2.5 text-sm gap-2 rounded-[10px]',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  disabled,
  children,
  type = 'button',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cx(
        'inline-flex items-center justify-center font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap',
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES[size],
        className,
      )}
      {...rest}
    >
      {loading && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
      {children}
    </button>
  );
}

export function SurfaceCard({
  padding = 'md',
  interactive = false,
  className,
  children,
}: {
  padding?: 'none' | 'sm' | 'md' | 'lg';
  interactive?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const padMap = {
    none: '',
    sm: 'p-4',
    md: 'p-5 sm:p-6',
    lg: 'p-6 sm:p-8',
  };
  return (
    <div
      className={cx(
        'rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 shadow-[0_1px_2px_rgba(15,23,42,0.03)]',
        interactive && 'transition-all hover:border-[#2563EB]/60 dark:hover:border-[#FBBF24]/60 hover:shadow-md',
        padMap[padding],
        className,
      )}
    >
      {children}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx('flex flex-col sm:flex-row sm:items-end justify-between gap-4', className)}>
      <div className="space-y-1 min-w-0">
        {eyebrow && (
          <p className="text-xs font-medium text-[#2563EB] dark:text-[#FBBF24]">{eyebrow}</p>
        )}
        <h1 className="font-display text-2xl sm:text-[1.75rem] font-bold tracking-[-0.025em] text-[#111827] dark:text-white [text-wrap:balance]">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-[#6B7280] dark:text-slate-400 leading-relaxed max-w-2xl">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function SectionHeader({
  title,
  description,
  icon: Icon,
  actions,
  className,
}: {
  title: string;
  description?: string;
  icon?: LucideIcon;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx('flex flex-wrap items-center justify-between gap-3', className)}>
      <div className="min-w-0">
        <h2 className="font-display text-base font-bold text-[#111827] dark:text-white inline-flex items-center gap-2">
          {Icon && <Icon className="w-4 h-4 text-[#2563EB] dark:text-[#FBBF24] shrink-0" />}
          <span>{title}</span>
        </h2>
        {description && (
          <p className="text-xs text-[#6B7280] dark:text-slate-400 mt-0.5">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: LucideIcon;
}) {
  return (
    <SurfaceCard padding="sm" className="p-5 flex flex-col justify-between gap-2">
      <div className="flex items-center justify-between gap-2 text-xs text-[#6B7280] dark:text-slate-400">
        <span className="truncate font-medium">{label}</span>
        {Icon && <Icon className="w-4 h-4 text-[#94A3B8] dark:text-slate-500 shrink-0" />}
      </div>
      <div className="font-mono tabular-nums text-2xl font-bold tracking-tight text-[#111827] dark:text-white">
        {value}
      </div>
      {hint && <div className="text-[11px] text-[#6B7280] dark:text-slate-400">{hint}</div>}
    </SurfaceCard>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cx(
        'rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-white/50 dark:bg-[#131A33]/40 p-8 sm:p-10 text-center space-y-2.5',
        className,
      )}
    >
      <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/5 text-[#6B7280] dark:text-slate-400 mx-auto flex items-center justify-center">
        <Icon className="w-5 h-5" />
      </div>
      <div className="font-display text-sm font-bold text-[#111827] dark:text-white">{title}</div>
      <p className="text-xs text-[#6B7280] dark:text-slate-400 max-w-md mx-auto leading-relaxed">
        {description}
      </p>
      {action && <div className="pt-2 flex justify-center">{action}</div>}
    </div>
  );
}

type NoticeTone = 'info' | 'warning' | 'success' | 'danger';

const NOTICE_STYLES: Record<NoticeTone, string> = {
  info: 'bg-[#EFF6FF] dark:bg-[#1E294D]/70 border-[#BFDBFE] dark:border-[#2563EB]/35 text-[#1E3A8A] dark:text-blue-100',
  warning:
    'bg-amber-50 dark:bg-[#2B2110] border-amber-200 dark:border-amber-500/30 text-amber-900 dark:text-amber-100',
  success:
    'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-500/30 text-emerald-900 dark:text-emerald-100',
  danger:
    'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-500/30 text-red-800 dark:text-red-200',
};

const NOTICE_ICONS: Record<NoticeTone, LucideIcon> = {
  info: Info,
  warning: AlertCircle,
  success: CheckCircle2,
  danger: AlertCircle,
};

export function NoticeBanner({
  tone = 'info',
  title,
  children,
  className,
}: {
  tone?: NoticeTone;
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const Icon = NOTICE_ICONS[tone];
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cx(
        'rounded-xl border p-3.5 sm:p-4 text-xs leading-relaxed flex items-start gap-2.5',
        NOTICE_STYLES[tone],
        className,
      )}
    >
      <Icon className="w-4 h-4 shrink-0 mt-0.5" />
      <div className="min-w-0 space-y-0.5">
        {title && <div className="font-semibold">{title}</div>}
        <div>{children}</div>
      </div>
    </div>
  );
}

export function FieldLabel({
  htmlFor,
  children,
  className,
}: {
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className={cx('block text-xs font-semibold text-[#374151] dark:text-slate-200 mb-1', className)}
    >
      {children}
    </label>
  );
}

const CONTROL_BASE =
  'w-full text-sm rounded-[10px] border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-[#F8FAFC] placeholder:text-[#9CA3AF] dark:placeholder:text-slate-500 px-3.5 py-2.5 transition-colors focus:border-[#2563EB] dark:focus:border-[#FBBF24] focus:outline-none';

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx(CONTROL_BASE, className)} {...rest} />;
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(CONTROL_BASE, className)} {...rest} />;
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cx(CONTROL_BASE, className)} {...rest}>
      {children}
    </select>
  );
}

export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: {
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cx(
        'inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/10',
        className,
      )}
    >
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cx(
              'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
              active
                ? 'bg-white dark:bg-[#FBBF24] text-[#111827] dark:text-[#0B1021] shadow-xs'
                : 'text-[#4B5563] dark:text-slate-300 hover:text-[#111827] dark:hover:text-white',
            )}
          >
            {opt.label}
            {typeof opt.count === 'number' && (
              <span
                className={cx(
                  'ml-1.5 font-mono tabular-nums text-[11px]',
                  active ? 'opacity-80' : 'text-[#9CA3AF] dark:text-slate-500',
                )}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function LoadingBlock({ label = 'Loading…' }: { label?: string }) {
  return (
    <SurfaceCard padding="md" className="space-y-3">
      <div className="h-4 w-36 rounded bg-slate-200 dark:bg-white/10 animate-pulse" />
      <div className="h-3.5 w-full rounded bg-slate-100 dark:bg-white/5 animate-pulse" />
      <div className="h-3.5 w-2/3 rounded bg-slate-100 dark:bg-white/5 animate-pulse" />
      <div className="inline-flex items-center gap-2 text-xs text-[#6B7280] dark:text-slate-400 pt-1">
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
        <span>{label}</span>
      </div>
    </SurfaceCard>
  );
}
