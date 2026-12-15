import { Loader2 } from 'lucide-react'

const VARIANTS = {
  primary:
    'bg-[var(--et-btn-primary-bg)] text-[var(--et-btn-primary-text)] hover:bg-[var(--et-btn-primary-hover)] shadow-sm border border-transparent',
  secondary:
    'bg-[var(--et-elevated)] text-[var(--et-text)] hover:border-[var(--et-sage)] border border-[var(--et-border)]',
  outline:
    'bg-transparent text-[var(--et-text)] hover:bg-[var(--et-sage-soft)] border border-[var(--et-border)] hover:border-[var(--et-sage)]',
  ghost:
    'bg-transparent text-[var(--et-muted)] hover:text-[var(--et-text)] hover:bg-[var(--et-sage-soft)] border border-transparent',
  danger:
    'bg-[var(--et-error-bg)] text-[var(--et-error)] border border-[var(--et-error-border)] hover:opacity-90',
}

const SIZES = {
  sm: 'h-9 px-3.5 text-xs rounded-xl gap-1.5',
  md: 'h-10.5 px-4.5 text-sm rounded-xl gap-2',
  lg: 'h-11.5 px-5.5 text-sm rounded-xl gap-2',
}

export default function Button({
  type = 'button',
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  className = '',
  children,
  ...props
}) {
  const isDisabled = disabled || loading

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center font-semibold transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--et-sage)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--et-bg)] active:scale-[0.99] disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
      {children}
    </button>
  )
}
