const CARD_VARIANTS = {
  default:
    'bg-[var(--et-surface)] border border-[var(--et-border)] shadow-[var(--et-shadow-card)]',
  elevated:
    'bg-[var(--et-elevated)] border border-[var(--et-border)] shadow-[var(--et-shadow-card)]',
  subtle:
    'bg-[var(--et-subtle)] border border-[var(--et-border)]',
  forest:
    'bg-gradient-to-br from-[#4A1021] via-[#3A0B18] to-[#260710] text-[#F8EBDD] border border-[#713044]/70 shadow-[var(--et-shadow-card)]',
  ivory:
    'et-ivory-card',
}

export function Card({ variant = 'default', className = '', children, ...props }) {
  return (
    <div
      className={`min-w-0 max-w-full rounded-2xl transition-colors duration-200 ${
        CARD_VARIANTS[variant] || CARD_VARIANTS.default
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardHeader({ className = '', children }) {
  return <div className={`px-6 pt-6 pb-3 ${className}`}>{children}</div>
}

export function CardTitle({ className = '', children }) {
  return (
    <h3 className={`text-base font-semibold tracking-tight text-[var(--et-text)] ${className}`}>
      {children}
    </h3>
  )
}

export function CardDescription({ className = '', children }) {
  return (
    <p className={`mt-1 text-sm text-[var(--et-muted)] ${className}`}>
      {children}
    </p>
  )
}

export function CardContent({ className = '', children }) {
  return <div className={`px-6 pb-6 ${className}`}>{children}</div>
}

export function CardFooter({ className = '', children }) {
  return (
    <div
      className={`px-6 py-4 border-t border-[var(--et-border)] flex items-center justify-between gap-3 ${className}`}
    >
      {children}
    </div>
  )
}
