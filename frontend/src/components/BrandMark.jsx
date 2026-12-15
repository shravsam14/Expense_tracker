import BrandLogo from './auth/BrandLogo'

export default function BrandMark({
  size = 'md',
  showWordmark = true,
  subtitle = '',
  wordmarkColor = 'var(--et-text)',
  accentColor = 'var(--et-sage)',
  markColor = '#F3DFCC',
  className = '',
}) {
  const titleClass = {
    sm: 'text-base',
    md: 'text-lg',
    lg: 'text-xl',
  }[size] || 'text-lg'

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <BrandLogo size={size} color={markColor} />

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-display ${titleClass} font-medium tracking-tight`}
            style={{ color: wordmarkColor }}
          >
            Expense<span style={{ color: accentColor }}>Tracker</span>
          </span>
          {subtitle && (
            <span className="mt-1 text-[11px] font-medium tracking-wide uppercase text-[var(--et-muted)]">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
