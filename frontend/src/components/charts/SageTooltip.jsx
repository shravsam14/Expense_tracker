import { formatCurrency } from '../../utils/ledger'

export default function SageTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) {
    return null
  }

  return (
    <div className="rounded-xl border border-[var(--et-border)] bg-[var(--et-surface)] px-3.5 py-2.5 shadow-[var(--et-shadow-float)] text-xs">
      {label && (
        <p className="mb-1.5 font-semibold text-[var(--et-text)]">{label}</p>
      )}
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey || entry.name} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-[var(--et-muted)]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color || '#D8B58A' }}
              />
              {entry.name}
            </span>
            <span className="font-bold tabular-nums text-[var(--et-text)]">
              {formatCurrency(entry.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
