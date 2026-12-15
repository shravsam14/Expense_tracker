import { BarChart3, Loader2 } from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatCurrency } from '../../utils/ledger'

const TREND_PERIODS = [
  { key: 'THIS_MONTH', label: 'This Month' },
  { key: 'LAST_3_MONTHS', label: 'Last 3 Months' },
  { key: 'LAST_6_MONTHS', label: 'Last 6 Months' },
]

function TrendTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null
  return (
    <div className="rounded-xl border border-[#D8B58A]/70 bg-[#FBF3EA] px-3.5 py-2.5 shadow-lg text-xs text-[#32151B]">
      {label && <p className="mb-1.5 font-semibold text-[#32151B]">{label}</p>}
      <div className="space-y-1">
        {payload.map((entry) => (
          <div
            key={entry.dataKey || entry.name}
            className="flex items-center justify-between gap-4"
          >
            <span className="inline-flex items-center gap-1.5 text-[#6E4D52]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-bold tabular-nums text-[#32151B]">
              {formatCurrency(entry.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function formatCompactAxis(val) {
  const num = Number(val || 0)
  if (Math.abs(num) >= 100000) return `₹${(num / 100000).toFixed(1)}L`
  if (Math.abs(num) >= 1000) return `₹${(num / 1000).toFixed(num % 1000 === 0 ? 0 : 1)}k`
  return `₹${Math.round(num)}`
}

export default function SpendingTrendCard({
  selectedPeriod,
  onPeriodChange,
  points = [],
  isLoading = false,
}) {
  const hasValues = points.some(
    (p) => Number(p.income || 0) > 0 || Number(p.expenses || 0) > 0,
  )

  return (
    <div className="et-ivory-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between h-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <BarChart3 className="h-5 w-5 text-[#4A1021]" strokeWidth={2} />
            <h2 className="font-display text-lg font-semibold tracking-tight text-[#32151B]">
              Your Spending Trend
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[#6E4D52]">
            Compare income inflows against spending outflows across recent horizons.
          </p>
        </div>

        {/* Period Filter Pills */}
        <div
          role="group"
          aria-label="Spending trend period"
          className="inline-flex flex-wrap items-center gap-1 rounded-full bg-[#ECD8C5] p-1 self-start sm:self-auto"
        >
          {TREND_PERIODS.map((item) => {
            const active = selectedPeriod === item.key
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onPeriodChange(item.key)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#4A1021] text-[#F8EBDD] shadow-xs'
                    : 'text-[#5C3A3F] hover:text-[#32151B]'
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-3 flex items-center justify-end gap-5 text-xs font-medium text-[#5D3C41]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#D8B58A] ring-2 ring-[#D8B58A]/30" />
          Income
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#7A182E] ring-2 ring-[#7A182E]/25" />
          Expenses
        </span>
      </div>

      {/* Recharts Smooth Area Chart */}
      <div className="mt-2 h-[250px] w-full min-w-0 relative">
        {isLoading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-[#F8EBDD]/60 backdrop-blur-[1px]">
            <Loader2 className="h-5 w-5 animate-spin text-[#4A1021]" />
          </div>
        )}

        {!hasValues ? (
          <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-[#D6BA9F] bg-[#FAF1E8]/60 px-4 text-center">
            <BarChart3 className="h-7 w-7 text-[#9E745B] mb-2" strokeWidth={1.6} />
            <p className="text-sm font-semibold text-[#32151B]">
              No income or spending activity in this period
            </p>
            <p className="mt-1 text-xs text-[#6E4D52] max-w-sm">
              Record an income or expense entry to visualize your cashflow curve.
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={points} margin={{ top: 10, right: 16, left: 2, bottom: 0 }}>
              <defs>
                <linearGradient id="dashIncomeFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#D8B58A" stopOpacity={0.38} />
                  <stop offset="95%" stopColor="#D8B58A" stopOpacity={0.04} />
                </linearGradient>
                <linearGradient id="dashExpenseFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#7A182E" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#7A182E" stopOpacity={0.03} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5CEBB" vertical={false} />
              <XAxis
                dataKey="label"
                stroke="#6E4D52"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="#6E4D52"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                width={56}
                tickFormatter={formatCompactAxis}
              />
              <Tooltip content={<TrendTooltip />} />
              <Area
                type="monotone"
                dataKey="income"
                name="Income"
                stroke="#D8B58A"
                strokeWidth={2.5}
                fill="url(#dashIncomeFill)"
                dot={{ r: 3.5, fill: '#D8B58A', strokeWidth: 0 }}
                activeDot={{ r: 5 }}
                animationDuration={550}
              />
              <Area
                type="monotone"
                dataKey="expenses"
                name="Expenses"
                stroke="#7A182E"
                strokeWidth={2.5}
                fill="url(#dashExpenseFill)"
                dot={{ r: 3.5, fill: '#7A182E', strokeWidth: 0 }}
                activeDot={{ r: 5 }}
                animationDuration={550}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}
