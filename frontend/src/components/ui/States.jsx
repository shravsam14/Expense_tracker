import { AlertCircle, CheckCircle2, Info, Loader2, RefreshCw } from 'lucide-react'
import BrandMark from '../BrandMark'
import Button from './Button'

export function LoadingScreen({ message = 'Preparing your workspace...' }) {
  return (
    <div className="min-h-screen bg-[var(--et-bg)] text-[var(--et-text)] flex flex-col items-center justify-center px-4">
      <div className="flex flex-col items-center gap-5 rounded-2xl border border-[var(--et-border)] bg-[var(--et-surface)] px-8 py-7 shadow-[var(--et-shadow-card)]">
        <BrandMark size="lg" subtitle="Personal Ledger" />
        <div className="flex items-center gap-2.5 text-sm text-[var(--et-muted)]">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--et-sage)]" />
          <span>{message}</span>
        </div>
      </div>
    </div>
  )
}

export function LoadingSpinner({ label = 'Loading...', className = '' }) {
  return (
    <div className={`inline-flex items-center gap-2 text-sm text-[var(--et-muted)] ${className}`}>
      <Loader2 className="h-4 w-4 animate-spin text-[var(--et-sage)]" />
      <span>{label}</span>
    </div>
  )
}

export function SkeletonBlock({ className = 'h-6 w-full' }) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-[var(--et-elevated)] ${className}`}
      aria-hidden="true"
    />
  )
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  badge,
  className = '',
}) {
  return (
    <div
      className={`rounded-2xl border border-dashed border-[var(--et-border-strong)] bg-[var(--et-surface)]/70 px-6 py-12 text-center ${className}`}
    >
      {Icon && (
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--et-border)] bg-[var(--et-elevated)] text-[var(--et-sage)]">
          <Icon className="h-5 w-5" />
        </div>
      )}
      {badge && <div className="mb-3 flex justify-center">{badge}</div>}
      <h3 className="text-base font-semibold text-[var(--et-text)]">{title}</h3>
      {description && (
        <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--et-muted)] leading-relaxed">
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <div className="mt-5">
          <Button variant="primary" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  )
}

export function ErrorState({
  title = 'Something went wrong',
  message = 'Unable to load this section right now.',
  onRetry,
  className = '',
}) {
  return (
    <div
      role="alert"
      className={`rounded-2xl border border-[var(--et-error-border)] bg-[var(--et-error-bg)] px-6 py-8 text-center ${className}`}
    >
      <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--et-error-border)] bg-[var(--et-surface)] text-[var(--et-error)]">
        <AlertCircle className="h-5 w-5" />
      </div>
      <h3 className="text-base font-semibold text-[var(--et-text)]">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-[var(--et-muted)]">{message}</p>
      {onRetry && (
        <div className="mt-4">
          <Button variant="outline" size="sm" onClick={onRetry}>
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Try again</span>
          </Button>
        </div>
      )}
    </div>
  )
}

export function AlertBanner({ type = 'error', message, className = '' }) {
  if (!message) return null

  const styles = {
    error: {
      box: 'border-[var(--et-error-border)] bg-[var(--et-error-bg)] text-[var(--et-error)]',
      Icon: AlertCircle,
    },
    success: {
      box: 'border-[var(--et-success-border)] bg-[var(--et-success-bg)] text-[var(--et-success)]',
      Icon: CheckCircle2,
    },
    warning: {
      box: 'border-[var(--et-warning-border)] bg-[var(--et-warning-bg)] text-[var(--et-warning)]',
      Icon: Info,
    },
    info: {
      box: 'border-[var(--et-border-strong)] bg-[var(--et-sage-soft)] text-[var(--et-text)]',
      Icon: Info,
    },
  }[type] || {
    box: 'border-[var(--et-error-border)] bg-[var(--et-error-bg)] text-[var(--et-error)]',
    Icon: AlertCircle,
  }

  const { box, Icon } = styles

  return (
    <div
      role="alert"
      className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm ${box} ${className}`}
    >
      <Icon className="h-4 w-4 mt-0.5 shrink-0" />
      <span className="text-[var(--et-text)]">{message}</span>
    </div>
  )
}
