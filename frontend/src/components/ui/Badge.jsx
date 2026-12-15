const BADGE_VARIANTS = {
  sage: 'bg-[var(--et-sage-soft)] text-[var(--et-sage)] border-[var(--et-sage)]/30',
  neutral: 'bg-[var(--et-elevated)] text-[var(--et-muted)] border-[var(--et-border)]',
  success: 'bg-[var(--et-success-bg)] text-[var(--et-success)] border-[var(--et-success-border)]',
  warning: 'bg-[var(--et-warning-bg)] text-[var(--et-warning)] border-[var(--et-warning-border)]',
  error: 'bg-[var(--et-error-bg)] text-[var(--et-error)] border-[var(--et-error-border)]',
  outline: 'bg-transparent text-[var(--et-text)] border-[var(--et-border)]',
}

export default function Badge({
  variant = 'sage',
  dot = false,
  className = '',
  children,
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${
        BADGE_VARIANTS[variant] || BADGE_VARIANTS.sage
      } ${className}`}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}
