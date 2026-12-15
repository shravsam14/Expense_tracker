import {
  BarChart3,
  Lock,
  PiggyBank,
  Scale,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import SageTooltip from '../components/charts/SageTooltip'
import SpendingTrendCard from '../components/dashboard/SpendingTrendCard'
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  Input,
  Select,
  SkeletonBlock,
} from '../components/ui'
import {
  fetchCustomRangeReport,
  fetchIncomeVsExpenses,
  fetchMemberComparison,
  fetchMonthlyTrends,
  fetchSavingsTrends,
} from '../services/analyticsService'
import { extractApiError } from '../services/api'
import { formatCurrency, formatDisplayDate } from '../utils/ledger'

function formatCompactInrAxis(val) {
  const num = Number(val || 0)
  if (Math.abs(num) >= 100000) return `₹${(num / 100000).toFixed(1)}L`
  if (Math.abs(num) >= 1000) return `₹${(num / 1000).toFixed(num % 1000 === 0 ? 0 : 1)}k`
  return `₹${Math.round(num)}`
}

async function fetchTrendSeries(periodKey) {
  if (periodKey === 'LAST_3_MONTHS') {
    const res = await fetchMonthlyTrends(3)
    return (res?.months || []).map((m) => ({
      label: m.monthLabel,
      income: Number(m.income || 0),
      expenses: Number(m.expenses || 0),
    }))
  }
  if (periodKey === 'LAST_6_MONTHS') {
    const res = await fetchMonthlyTrends(6)
    return (res?.months || []).map((m) => ({
      label: m.monthLabel,
      income: Number(m.income || 0),
      expenses: Number(m.expenses || 0),
    }))
  }
  const res = await fetchIncomeVsExpenses({ period: 'MONTHLY' })
  return (res?.points || []).map((p) => ({
    label: p.label,
    income: Number(p.income || 0),
    expenses: Number(p.expenses || 0),
  }))
}

const PERIOD_OPTIONS = [
  { value: 'DAILY', label: 'Daily (7 Days)' },
  { value: 'WEEKLY', label: 'Weekly' },
  { value: 'MONTHLY', label: 'Monthly' },
  { value: 'YEARLY', label: 'Yearly' },
  { value: 'CUSTOM', label: 'Custom Range' },
]

const REPORT_TABS = [
  { value: 'OVERVIEW', label: 'Overview & Cashflow' },
  { value: 'CATEGORIES', label: 'Categories & Budgets' },
  { value: 'SAVINGS', label: 'Savings Trends' },
  { value: 'FAMILY', label: 'Family Shared' },
]

const PIE_COLORS = [
  '#7A182E',
  '#D8B58A',
  '#9E4A5D',
  '#B99768',
  '#F3DFCC',
  '#713044',
  '#C97A8B',
]

export default function AnalyticsPage() {
  const [period, setPeriod] = useState('MONTHLY')
  const [reportType, setReportType] = useState('OVERVIEW')
  const [customDates, setCustomDates] = useState({ startDate: '', endDate: '' })
  const [selectedFamilyId, setSelectedFamilyId] = useState('')
  const [trendMonths, setTrendMonths] = useState(6)

  const [trendPeriod, setTrendPeriod] = useState('THIS_MONTH')
  const [trendPoints, setTrendPoints] = useState([])
  const [trendLoading, setTrendLoading] = useState(false)

  const [report, setReport] = useState(null)
  const [monthlyTrends, setMonthlyTrends] = useState(null)
  const [savingsTrends, setSavingsTrends] = useState(null)
  const [familyComparison, setFamilyComparison] = useState(null)

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const loadAnalytics = useCallback(
    async (
      overrideFamilyId = selectedFamilyId,
      overrideTrendMonths = trendMonths,
      overrideTrendPeriod = trendPeriod,
    ) => {
      setIsLoading(true)
      setError('')
      try {
        const rangeParams =
          period === 'CUSTOM' && customDates.startDate && customDates.endDate
            ? {
                period: 'CUSTOM',
                startDate: customDates.startDate,
                endDate: customDates.endDate,
                reportType,
              }
            : { period, reportType }

        const [customRes, monthlyRes, savingsRes, familyRes, spendingTrendPts] =
          await Promise.all([
            fetchCustomRangeReport(rangeParams),
            fetchMonthlyTrends(overrideTrendMonths),
            fetchSavingsTrends(),
            fetchMemberComparison(overrideFamilyId || undefined),
            fetchTrendSeries(overrideTrendPeriod),
          ])

        setReport(customRes)
        setMonthlyTrends(monthlyRes)
        setSavingsTrends(savingsRes)
        setFamilyComparison(familyRes)
        setTrendPoints(spendingTrendPts)
      } catch (err) {
        setError(extractApiError(err, 'Unable to load analytics reports.').message)
      } finally {
        setIsLoading(false)
      }
    },
    [
      period,
      reportType,
      customDates.startDate,
      customDates.endDate,
      selectedFamilyId,
      trendMonths,
      trendPeriod,
    ],
  )

  useEffect(() => {
    if (period === 'CUSTOM' && (!customDates.startDate || !customDates.endDate)) {
      return undefined
    }
    let active = true
    const rangeParams =
      period === 'CUSTOM'
        ? {
            period: 'CUSTOM',
            startDate: customDates.startDate,
            endDate: customDates.endDate,
            reportType,
          }
        : { period, reportType }

    Promise.all([
      fetchCustomRangeReport(rangeParams),
      fetchMonthlyTrends(trendMonths),
      fetchSavingsTrends(),
      fetchMemberComparison(selectedFamilyId || undefined),
      fetchTrendSeries(trendPeriod),
    ])
      .then(([customRes, monthlyRes, savingsRes, familyRes, spendingTrendPts]) => {
        if (!active) return
        setReport(customRes)
        setMonthlyTrends(monthlyRes)
        setSavingsTrends(savingsRes)
        setFamilyComparison(familyRes)
        setTrendPoints(spendingTrendPts)
        setError('')
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load analytics reports.').message)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [period, reportType, customDates.startDate, customDates.endDate, selectedFamilyId, trendMonths, trendPeriod])

  const handleTrendPeriodChange = async (nextPeriod) => {
    setTrendPeriod(nextPeriod)
    setTrendLoading(true)
    try {
      const pts = await fetchTrendSeries(nextPeriod)
      setTrendPoints(pts)
    } catch {
      // Keep previous points if switch fails transiently
    } finally {
      setTrendLoading(false)
    }
  }

  const summary = report?.summary
  const cashflowPoints = report?.incomeVsExpenses?.points || []
  const categorySlices = report?.categorySpending?.categories || []
  const budgetItems = report?.budgetPerformance || []
  const monthlyPoints = monthlyTrends?.months || []
  const savingsTimeline = savingsTrends?.timeline || []

  const renderDelta = (pct, invert = false) => {
    const val = Number(pct || 0)
    const positive = val >= 0
    const good = invert ? val <= 0 : val >= 0
    return (
      <span
        className={`inline-flex items-center gap-1 text-xs font-semibold tabular-nums ${
          good ? 'text-[var(--et-success)]' : 'text-[var(--et-warning)]'
        }`}
      >
        {positive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
        {positive ? '+' : ''}
        {val.toFixed(1)}% vs prior
      </span>
    )
  }

  const showSection = (key) => reportType === 'OVERVIEW' || reportType === key

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--et-sage)]">
            Interactive Financial Intelligence
          </p>
          <h1 className="font-display mt-1 text-3xl font-medium tracking-tight text-[var(--et-text)]">
            Analytics
          </h1>
          <p className="mt-1 text-sm text-[var(--et-muted)]">
            Live multi-period reports, cashflow trends, budget accuracy, and authorized shared-family comparisons.
          </p>
        </div>
      </div>

      {/* Controls & Custom Date Range Bar */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="flex flex-wrap gap-1.5">
            {REPORT_TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setReportType(tab.value)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  reportType === tab.value
                    ? 'border-transparent bg-[var(--et-btn-primary-bg)] text-[var(--et-btn-primary-text)]'
                    : 'border-[var(--et-border)] bg-[var(--et-subtle)] text-[var(--et-muted)] hover:text-[var(--et-text)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full lg:w-auto">
            <Select
              id="analytics-period"
              name="period"
              label="Time Period"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              placeholder=""
              options={PERIOD_OPTIONS}
            />

            {period === 'CUSTOM' && (
              <>
                <Input
                  id="analytics-start"
                  name="startDate"
                  label="Start Date"
                  type="date"
                  value={customDates.startDate}
                  onChange={(e) =>
                    setCustomDates((p) => ({ ...p, startDate: e.target.value }))
                  }
                />
                <Input
                  id="analytics-end"
                  name="endDate"
                  label="End Date"
                  type="date"
                  value={customDates.endDate}
                  onChange={(e) =>
                    setCustomDates((p) => ({ ...p, endDate: e.target.value }))
                  }
                />
              </>
            )}
          </div>
        </div>

        {summary && (
          <div className="pt-3 border-t border-[var(--et-border)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--et-muted)]">
            <span>
              Window:{' '}
              <strong className="text-[var(--et-text)]">
                {formatDisplayDate(summary.startDate)} – {formatDisplayDate(summary.endDate)}
              </strong>
            </span>
            <span>
              Previous comparison:{' '}
              {formatDisplayDate(summary.previousStartDate)} –{' '}
              {formatDisplayDate(summary.previousEndDate)}
            </span>
          </div>
        )}
      </Card>

      {isLoading ? (
        <div className="space-y-4">
          <SkeletonBlock className="h-32 w-full" />
          <SkeletonBlock className="h-80 w-full" />
        </div>
      ) : error ? (
        <ErrorState title="Unable to load analytics" message={error} onRetry={() => loadAnalytics()} />
      ) : (
        <div className="space-y-6">
          {/* Summary Comparison Band */}
          {summary && (
            <Card variant="forest" className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#D4BCB1]">
                    Period Income ({summary.incomeCount})
                  </p>
                  <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#75B38E]">
                    {formatCurrency(summary.totalIncome)}
                  </p>
                  <div className="mt-1">{renderDelta(summary.incomeChangePercent, false)}</div>
                </div>

                <div className="sm:border-l sm:border-[#713044]/60 sm:pl-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#D4BCB1]">
                    Period Expenses ({summary.expenseCount})
                  </p>
                  <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#F8EBDD]">
                    {formatCurrency(summary.totalExpenses)}
                  </p>
                  <div className="mt-1">{renderDelta(summary.expenseChangePercent, true)}</div>
                </div>

                <div className="lg:border-l lg:border-[#713044]/60 lg:pl-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#D4BCB1]">
                    Net Cashflow
                  </p>
                  <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#F3DFCC]">
                    {formatCurrency(summary.netCashflow)}
                  </p>
                  <p className="mt-1 text-xs text-[#D4BCB1]">
                    Prior net: {formatCurrency(Number(summary.previousIncome || 0) - Number(summary.previousExpenses || 0))}
                  </p>
                </div>

                <div className="sm:border-l sm:border-[#713044]/60 sm:pl-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#D4BCB1]">
                    Savings Rate
                  </p>
                  <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#D8B58A]">
                    {Number(summary.savingsRatePercent || 0).toFixed(1)}%
                  </p>
                  <p className="mt-1 text-xs text-[#D4BCB1]">Net flow ÷ period income</p>
                </div>
              </div>
            </Card>
          )}

          {/* Spending Trend + Income vs Expenses + Monthly/Yearly Trends */}
          {showSection('OVERVIEW') && (
            <div className="space-y-5">
              <div className="min-w-0">
                <SpendingTrendCard
                  selectedPeriod={trendPeriod}
                  onPeriodChange={handleTrendPeriodChange}
                  points={trendPoints}
                  isLoading={trendLoading}
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <Card>
                  <CardHeader>
                    <CardTitle>Income vs Expenses ({period})</CardTitle>
                    <CardDescription>Period-bucketed cash inflows and outflows.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {cashflowPoints.every((p) => Number(p.income) === 0 && Number(p.expenses) === 0) ? (
                      <EmptyState
                        icon={BarChart3}
                        title="No cashflow data in this range"
                        description="Record income or expenses within the selected dates to render this chart."
                      />
                    ) : (
                      <div className="h-72 w-full min-w-0">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={cashflowPoints} margin={{ top: 10, right: 14, left: 2, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--et-border)" vertical={false} />
                            <XAxis dataKey="label" stroke="var(--et-muted)" fontSize={11} tickLine={false} axisLine={false} />
                            <YAxis
                              stroke="var(--et-muted)"
                              fontSize={11}
                              tickLine={false}
                              axisLine={false}
                              width={56}
                              tickFormatter={formatCompactInrAxis}
                            />
                            <Tooltip content={<SageTooltip />} />
                            <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />
                            <Bar
                              dataKey="income"
                              name="Income"
                              fill="#D8B58A"
                              radius={[7, 7, 0, 0]}
                              maxBarSize={38}
                              animationDuration={550}
                            />
                            <Bar
                              dataKey="expenses"
                              name="Expenses"
                              fill="#9E3A50"
                              radius={[7, 7, 0, 0]}
                              maxBarSize={38}
                              animationDuration={550}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div>
                      <CardTitle>
                        {trendMonths === 12 ? '12-Month Yearly Cashflow Trend' : '6-Month Cashflow Trend'}
                      </CardTitle>
                      <CardDescription>Monthly income and expense trajectory over time.</CardDescription>
                    </div>
                    <div
                      role="group"
                      aria-label="Trend window"
                      className="inline-flex items-center gap-1 rounded-full bg-[var(--et-subtle)] p-1 border border-[var(--et-border)] self-start"
                    >
                      {[
                        { months: 6, label: '6 Months' },
                        { months: 12, label: '1 Year' },
                      ].map((opt) => {
                        const active = trendMonths === opt.months
                        return (
                          <button
                            key={opt.months}
                            type="button"
                            onClick={() => setTrendMonths(opt.months)}
                            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                              active
                                ? 'bg-[var(--et-btn-primary-bg)] text-[var(--et-btn-primary-text)]'
                                : 'text-[var(--et-muted)] hover:text-[var(--et-text)]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        )
                      })}
                    </div>
                  </CardHeader>
                  <CardContent>
                    {monthlyPoints.every((m) => Number(m.income) === 0 && Number(m.expenses) === 0) ? (
                      <EmptyState
                        icon={TrendingUp}
                        title="Insufficient monthly history"
                        description="Monthly trends populate automatically as transactions span across months."
                      />
                    ) : (
                      <div className="h-72 w-full min-w-0">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={monthlyPoints} margin={{ top: 10, right: 14, left: 2, bottom: 0 }}>
                            <defs>
                              <linearGradient id="analyticsMonthIncome" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#D8B58A" stopOpacity={0.36} />
                                <stop offset="95%" stopColor="#D8B58A" stopOpacity={0.03} />
                              </linearGradient>
                              <linearGradient id="analyticsMonthExpense" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#9E3A50" stopOpacity={0.32} />
                                <stop offset="95%" stopColor="#9E3A50" stopOpacity={0.03} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--et-border)" vertical={false} />
                            <XAxis dataKey="monthLabel" stroke="var(--et-muted)" fontSize={11} tickLine={false} axisLine={false} />
                            <YAxis
                              stroke="var(--et-muted)"
                              fontSize={11}
                              tickLine={false}
                              axisLine={false}
                              width={56}
                              tickFormatter={formatCompactInrAxis}
                            />
                            <Tooltip content={<SageTooltip />} />
                            <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />
                            <Area
                              type="monotone"
                              dataKey="income"
                              name="Income"
                              stroke="#D8B58A"
                              fill="url(#analyticsMonthIncome)"
                              strokeWidth={2.5}
                              dot={{ r: 3, fill: '#D8B58A', strokeWidth: 0 }}
                              activeDot={{ r: 5 }}
                              animationDuration={550}
                            />
                            <Area
                              type="monotone"
                              dataKey="expenses"
                              name="Expenses"
                              stroke="#9E3A50"
                              fill="url(#analyticsMonthExpense)"
                              strokeWidth={2.5}
                              dot={{ r: 3, fill: '#9E3A50', strokeWidth: 0 }}
                              activeDot={{ r: 5 }}
                              animationDuration={550}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {/* Category Spending & Budget Performance */}
          {showSection('CATEGORIES') && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <Card>
                <CardHeader>
                  <CardTitle>Category Spending Distribution</CardTitle>
                  <CardDescription>
                    Total: {formatCurrency(report?.categorySpending?.totalAmount)}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {categorySlices.length === 0 ? (
                    <EmptyState
                      icon={Scale}
                      title="No category expenses in this range"
                      description="Expenses within the chosen period will break down by category here."
                    />
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                      <div className="h-64 w-full min-w-0 relative">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={categorySlices}
                              dataKey="amount"
                              nameKey="category"
                              innerRadius={56}
                              outerRadius={88}
                              paddingAngle={2.5}
                              stroke="var(--et-surface)"
                              strokeWidth={2}
                              animationDuration={550}
                            >
                              {categorySlices.map((entry, idx) => (
                                <Cell key={entry.category} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip content={<SageTooltip />} />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--et-muted)]">
                            {categorySlices.length} Categories
                          </span>
                          <span className="text-sm font-bold tabular-nums text-[var(--et-text)]">
                            {formatCurrency(report?.categorySpending?.totalAmount)}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                        {categorySlices.map((cat, idx) => {
                          const color = PIE_COLORS[idx % PIE_COLORS.length]
                          const pct = Math.min(100, Math.max(0, Number(cat.percentage || 0)))
                          return (
                            <div key={cat.category} className="space-y-1 text-xs">
                              <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-2 text-[var(--et-text)] truncate">
                                  <span
                                    className="h-2.5 w-2.5 rounded-full shrink-0"
                                    style={{ backgroundColor: color }}
                                  />
                                  <span className="font-medium truncate">{cat.category}</span>
                                </span>
                                <span className="font-semibold tabular-nums text-[var(--et-muted)] shrink-0">
                                  {formatCurrency(cat.amount)} ({pct.toFixed(0)}%)
                                </span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--et-subtle)]">
                                <div
                                  className="h-full rounded-full transition-all duration-500"
                                  style={{ width: `${pct}%`, backgroundColor: color }}
                                />
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Budget Performance</CardTitle>
                  <CardDescription>Actual expense spend vs. configured budget limits.</CardDescription>
                </CardHeader>
                <CardContent>
                  {budgetItems.length === 0 ? (
                    <EmptyState
                      icon={Scale}
                      title="No budgets configured"
                      description="Create weekly or monthly budgets to compare limits against actual spending."
                    />
                  ) : (
                    <div className="h-64 w-full min-w-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={budgetItems.map((b) => ({
                            name: b.name,
                            limit: Number(b.amountLimit),
                            spent: Number(b.spentAmount),
                          }))}
                          margin={{ top: 10, right: 14, left: 2, bottom: 0 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--et-border)" vertical={false} />
                          <XAxis dataKey="name" stroke="var(--et-muted)" fontSize={11} tickLine={false} axisLine={false} />
                          <YAxis
                            stroke="var(--et-muted)"
                            fontSize={11}
                            tickLine={false}
                            axisLine={false}
                            width={56}
                            tickFormatter={formatCompactInrAxis}
                          />
                          <Tooltip content={<SageTooltip />} />
                          <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />
                          <Bar dataKey="limit" name="Budget Limit" fill="#D8B58A" radius={[7, 7, 0, 0]} maxBarSize={36} animationDuration={550} />
                          <Bar dataKey="spent" name="Actual Spent" fill="#9E3A50" radius={[7, 7, 0, 0]} maxBarSize={36} animationDuration={550} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* Savings Trends */}
          {showSection('SAVINGS') && (
            <Card>
              <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <CardTitle>Savings Trajectory</CardTitle>
                  <CardDescription>
                    Cumulative net savings from actual contributions and withdrawals.
                  </CardDescription>
                </div>
                {savingsTrends && (
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="success">
                      Contributed: {formatCurrency(savingsTrends.totalContributions)}
                    </Badge>
                    <Badge variant="neutral">
                      Withdrawn: {formatCurrency(savingsTrends.totalWithdrawals)}
                    </Badge>
                  </div>
                )}
              </CardHeader>
              <CardContent>
                {savingsTimeline.length === 0 ? (
                  <EmptyState
                    icon={PiggyBank}
                    title="No savings transaction history yet"
                    description="Record contributions or withdrawals on your savings goals to view your cumulative savings curve."
                  />
                ) : (
                  <div className="h-72 w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={savingsTimeline} margin={{ top: 10, right: 14, left: 2, bottom: 0 }}>
                        <defs>
                          <linearGradient id="analyticsSavingsGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#D8B58A" stopOpacity={0.38} />
                            <stop offset="95%" stopColor="#D8B58A" stopOpacity={0.04} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--et-border)" vertical={false} />
                        <XAxis dataKey="label" stroke="var(--et-muted)" fontSize={11} tickLine={false} axisLine={false} />
                        <YAxis
                          stroke="var(--et-muted)"
                          fontSize={11}
                          tickLine={false}
                          axisLine={false}
                          width={56}
                          tickFormatter={formatCompactInrAxis}
                        />
                        <Tooltip content={<SageTooltip />} />
                        <Area
                          type="monotone"
                          dataKey="cumulativeBalance"
                          name="Cumulative Saved"
                          stroke="#D8B58A"
                          fill="url(#analyticsSavingsGradient)"
                          strokeWidth={2.5}
                          dot={{ r: 3.5, fill: '#D8B58A', strokeWidth: 0 }}
                          activeDot={{ r: 5 }}
                          animationDuration={550}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Authorized Family Shared Comparison */}
          {showSection('FAMILY') && (
            <Card>
              <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <CardTitle>Family Shared Spending Comparison</CardTitle>
                    <Badge variant="outline">
                      <Lock className="h-3 w-3" />
                      Shared Records Only
                    </Badge>
                  </div>
                  <CardDescription>
                    Compares only explicitly shared expenses across authorized members of your family group.
                  </CardDescription>
                </div>

                {familyComparison?.availableFamilies?.length > 1 && (
                  <div className="w-full sm:w-56">
                    <Select
                      id="analytics-family"
                      name="familyId"
                      value={selectedFamilyId || String(familyComparison.familyId || '')}
                      onChange={(e) => setSelectedFamilyId(e.target.value)}
                      placeholder=""
                      options={familyComparison.availableFamilies.map((f) => ({
                        value: String(f.id),
                        label: f.familyName,
                      }))}
                    />
                  </div>
                )}
              </CardHeader>
              <CardContent>
                {!familyComparison?.hasFamily ? (
                  <EmptyState
                    icon={Users}
                    title="No active family workspace"
                    description="Create or join a family group to compare explicitly shared household spending."
                  />
                ) : Number(familyComparison.combinedSharedExpenses || 0) === 0 ? (
                  <EmptyState
                    icon={Users}
                    title={`No shared expenses in ${familyComparison.familyName}`}
                    description="Members must explicitly opt in to share individual expenses before they appear in family analytics."
                  />
                ) : (
                  <div className="h-72 w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={familyComparison.members.map((m) => ({
                          name: m.memberName,
                          sharedSpent: Number(m.sharedSpent),
                        }))}
                        margin={{ top: 10, right: 14, left: 2, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--et-border)" vertical={false} />
                        <XAxis dataKey="name" stroke="var(--et-muted)" fontSize={11} tickLine={false} axisLine={false} />
                        <YAxis
                          stroke="var(--et-muted)"
                          fontSize={11}
                          tickLine={false}
                          axisLine={false}
                          width={56}
                          tickFormatter={formatCompactInrAxis}
                        />
                        <Tooltip content={<SageTooltip />} />
                        <Bar
                          dataKey="sharedSpent"
                          name="Shared Spend"
                          fill="#D8B58A"
                          radius={[7, 7, 0, 0]}
                          maxBarSize={44}
                          animationDuration={550}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
