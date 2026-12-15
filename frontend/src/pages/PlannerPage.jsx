import {
  ArrowUpRight,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Edit3,
  PiggyBank,
  Plus,
  Receipt,
  ShoppingBag,
  Sparkles,
  Trash2,
  TrendingUp,
  Wallet,
  XCircle,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import PlannerFormDialog from '../components/workspace/PlannerFormDialog'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Select,
  SkeletonBlock,
} from '../components/ui'
import { extractApiError } from '../services/api'
import { fetchBudgets } from '../services/budgetService'
import {
  createPlannedTransaction,
  deletePlannedTransaction,
  fetchPlannedTransactions,
  updatePlannedStatus,
  updatePlannedTransaction,
} from '../services/plannerService'
import { fetchSavingsGoals } from '../services/savingsService'
import { formatCurrency, formatDisplayDate, getTodayIsoDate } from '../utils/ledger'

const TYPE_META = {
  BILL: {
    label: 'Bill',
    dot: '#D8B58A',
    accentBorder: 'border-l-[#D8B58A]',
    pillBg: 'bg-[#D8B58A]/18 text-[#7C5324] border-[#D8B58A]/45',
    icon: Receipt,
  },
  EMI: {
    label: 'EMI',
    dot: '#9E3A50',
    accentBorder: 'border-l-[#9E3A50]',
    pillBg: 'bg-[#9E3A50]/15 text-[#7A182E] border-[#9E3A50]/40',
    icon: CreditCard,
  },
  EXPENSE: {
    label: 'Planned Purchase',
    dot: '#6F1B33',
    accentBorder: 'border-l-[#6F1B33]',
    pillBg: 'bg-[#6F1B33]/14 text-[#4A1021] border-[#6F1B33]/35',
    icon: ShoppingBag,
  },
  INCOME: {
    label: 'Income',
    dot: '#2E7D5B',
    accentBorder: 'border-l-[#2E7D5B]',
    pillBg: 'bg-[#2E7D5B]/14 text-[#1E5B41] border-[#2E7D5B]/35',
    icon: TrendingUp,
  },
  SAVINGS: {
    label: 'Savings',
    dot: '#B99768',
    accentBorder: 'border-l-[#B99768]',
    pillBg: 'bg-[#B99768]/18 text-[#6E4D1F] border-[#B99768]/45',
    icon: PiggyBank,
  },
}

function getTypeMeta(type) {
  return TYPE_META[type] || TYPE_META.EXPENSE
}

function toIsoDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function getMonthGrid(anchorDate) {
  const year = anchorDate.getFullYear()
  const month = anchorDate.getMonth()
  const firstOfMonth = new Date(year, month, 1)
  const startOffset = firstOfMonth.getDay() // 0 = Sun
  const gridStart = new Date(year, month, 1 - startOffset)
  const days = []
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart)
    d.setDate(gridStart.getDate() + i)
    days.push({
      date: d,
      iso: toIsoDate(d),
      inCurrentMonth: d.getMonth() === month,
    })
  }
  return days
}

function getWeekDays(anchorDate) {
  const start = new Date(anchorDate)
  start.setDate(anchorDate.getDate() - anchorDate.getDay())
  const days = []
  for (let i = 0; i < 7; i++) {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    days.push({
      date: d,
      iso: toIsoDate(d),
      inCurrentMonth: true,
    })
  }
  return days
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function PlannerPage() {
  const [calendarMode, setCalendarMode] = useState('monthly') // 'monthly' | 'weekly'
  const [anchorDate, setAnchorDate] = useState(() => new Date())
  const [selectedIso, setSelectedIso] = useState(() => getTodayIsoDate())
  const [typeFilter, setTypeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const [items, setItems] = useState([])
  const [weeklyBudgets, setWeeklyBudgets] = useState(null)
  const [savingsSummary, setSavingsSummary] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [deletingItem, setDeletingItem] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const calendarDays = useMemo(
    () => (calendarMode === 'weekly' ? getWeekDays(anchorDate) : getMonthGrid(anchorDate)),
    [calendarMode, anchorDate],
  )

  const rangeStart = calendarDays[0].iso
  const rangeEnd = calendarDays[calendarDays.length - 1].iso

  const loadPlanner = useCallback(async () => {
    setIsLoading(true)
    setError('')
    try {
      const [plannerRes, budgetsRes, savingsRes] = await Promise.all([
        fetchPlannedTransactions({
          startDate: rangeStart,
          endDate: rangeEnd,
          type: typeFilter,
          status: statusFilter,
        }),
        fetchBudgets('WEEKLY').catch(() => null),
        fetchSavingsGoals().catch(() => null),
      ])
      setItems(plannerRes)
      if (budgetsRes) setWeeklyBudgets(budgetsRes)
      if (savingsRes) setSavingsSummary(savingsRes)
    } catch (err) {
      setError(extractApiError(err, 'Unable to load planner schedule.').message)
    } finally {
      setIsLoading(false)
    }
  }, [rangeStart, rangeEnd, typeFilter, statusFilter])

  useEffect(() => {
    let active = true
    Promise.all([
      fetchPlannedTransactions({
        startDate: rangeStart,
        endDate: rangeEnd,
        type: typeFilter,
        status: statusFilter,
      }),
      fetchBudgets('WEEKLY').catch(() => null),
      fetchSavingsGoals().catch(() => null),
    ])
      .then(([plannerRes, budgetsRes, savingsRes]) => {
        if (!active) return
        setItems(plannerRes)
        if (budgetsRes) setWeeklyBudgets(budgetsRes)
        if (savingsRes) setSavingsSummary(savingsRes)
        setError('')
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load planner schedule.').message)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [rangeStart, rangeEnd, typeFilter, statusFilter])

  const itemsByDate = useMemo(() => {
    const map = new Map()
    for (const item of items) {
      const list = map.get(item.plannedDate) || []
      list.push(item)
      map.set(item.plannedDate, list)
    }
    return map
  }, [items])

  const selectedDayItems = itemsByDate.get(selectedIso) || []
  const upcomingReminders = useMemo(
    () =>
      items.filter(
        (i) => i.status === 'PLANNED' && (i.transactionType === 'BILL' || i.transactionType === 'EMI'),
      ),
    [items],
  )

  const rangeMetrics = useMemo(() => {
    const pendingOutflows = items.filter(
      (i) =>
        i.status === 'PLANNED' &&
        (i.transactionType === 'BILL' || i.transactionType === 'EMI' || i.transactionType === 'EXPENSE'),
    )
    const pendingInflows = items.filter(
      (i) => i.status === 'PLANNED' && (i.transactionType === 'INCOME' || i.transactionType === 'SAVINGS'),
    )
    const completedCount = items.filter((i) => i.status === 'COMPLETED').length
    return {
      outflowCount: pendingOutflows.length,
      outflowAmount: pendingOutflows.reduce((s, i) => s + Number(i.amount || 0), 0),
      inflowCount: pendingInflows.length,
      inflowAmount: pendingInflows.reduce((s, i) => s + Number(i.amount || 0), 0),
      completedCount,
      totalCount: items.length,
    }
  }, [items])

  const shiftPeriod = (dir) => {
    const next = new Date(anchorDate)
    if (calendarMode === 'weekly') {
      next.setDate(next.getDate() + dir * 7)
    } else {
      next.setMonth(next.getMonth() + dir)
    }
    setAnchorDate(next)
  }

  const periodTitle =
    calendarMode === 'weekly'
      ? `${formatDisplayDate(rangeStart)} – ${formatDisplayDate(rangeEnd)}`
      : new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(anchorDate)

  const handleSaveItem = async (payload) => {
    if (editingItem) {
      await updatePlannedTransaction(editingItem.id, payload)
    } else {
      await createPlannedTransaction(payload)
    }
    await loadPlanner()
  }

  const handleStatusChange = async (id, status) => {
    try {
      await updatePlannedStatus(id, status)
      await loadPlanner()
    } catch (err) {
      setError(extractApiError(err, 'Unable to update planner item status.').message)
    }
  }

  const handleDeleteItem = async () => {
    if (!deletingItem || isDeleting) return
    setIsDeleting(true)
    try {
      await deletePlannedTransaction(deletingItem.id)
      setDeletingItem(null)
      await loadPlanner()
    } catch (err) {
      setError(extractApiError(err, 'Unable to delete planned item.').message)
      setDeletingItem(null)
    } finally {
      setIsDeleting(false)
    }
  }

  const statusBadgeVariant = (status) => {
    if (status === 'COMPLETED') return 'success'
    if (status === 'CANCELLED') return 'error'
    return 'sage'
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--et-sage)]">
            Financial Calendar
          </p>
          <h1 className="font-display mt-1 text-3xl font-medium tracking-tight text-[var(--et-text)]">
            Planner
          </h1>
          <p className="mt-1 text-sm text-[var(--et-muted)]">
            Schedule bills, EMIs, planned purchases, and inflows. Completing items updates planner status only.
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={() => {
            setEditingItem(null)
            setFormOpen(true)
          }}
        >
          <Plus className="h-4 w-4" />
          <span>Plan Item</span>
        </Button>
      </div>

      {/* Guardrails & Financial Context Strip */}
      {(() => {
        const weeklyLimit = Number(weeklyBudgets?.overallBudgetLimit || weeklyBudgets?.categoryBudgetLimit || 0)
        const weeklySpent = Number(weeklyBudgets?.deduplicatedSpent || 0)
        const weeklyPct = weeklyLimit > 0 ? Math.min(100, (weeklySpent / weeklyLimit) * 100) : 0
        const savedTotal = Number(savingsSummary?.totalActiveSaved || 0)
        const targetTotal = Number(savingsSummary?.totalTargetAmount || 0)
        const savingsPct = targetTotal > 0 ? Math.min(100, (savedTotal / targetTotal) * 100) : 0

        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <Card className="p-4 border-[#D8B58A]/30">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--et-muted)]">
                  Pending Outflows
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#9E3A50]/12 text-[#7A182E]">
                  <Receipt className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--et-text)]">
                {formatCurrency(rangeMetrics.outflowAmount)}
              </p>
              <p className="mt-1 text-xs text-[var(--et-muted)]">
                {rangeMetrics.outflowCount} upcoming bill, EMI or planned spend
              </p>
            </Card>

            <Card className="p-4 border-[#D8B58A]/30">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--et-muted)]">
                  Planned Inflows &amp; Savings
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#2E7D5B]/12 text-[#2E7D5B]">
                  <Sparkles className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--et-text)]">
                {formatCurrency(rangeMetrics.inflowAmount)}
              </p>
              <p className="mt-1 text-xs text-[var(--et-muted)]">
                {rangeMetrics.inflowCount} scheduled · {rangeMetrics.completedCount}/{rangeMetrics.totalCount} completed
              </p>
            </Card>

            <Card className="p-4 border-[#D8B58A]/30">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--et-muted)]">
                  Weekly Spending Limit
                </span>
                <Link
                  to="/budgets"
                  className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#7A182E] hover:underline"
                >
                  <span>Budgets</span>
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
              {weeklyLimit > 0 ? (
                <>
                  <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--et-text)]">
                    {formatCurrency(weeklyLimit)}
                  </p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--et-subtle)]">
                    <div
                      className="h-full rounded-full bg-[#9E3A50] transition-all duration-500"
                      style={{ width: `${weeklyPct}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-[var(--et-muted)]">
                    {formatCurrency(weeklySpent)} spent this week ({weeklyPct.toFixed(0)}%)
                  </p>
                </>
              ) : (
                <div className="mt-2 flex items-center gap-2 text-xs text-[var(--et-muted)]">
                  <Wallet className="h-4 w-4 shrink-0 text-[#B99768]" />
                  <span>No weekly limit set yet.</span>
                </div>
              )}
            </Card>

            <Card className="p-4 border-[#D8B58A]/30">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--et-muted)]">
                  Monthly Savings Target
                </span>
                <Link
                  to="/savings"
                  className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#7A182E] hover:underline"
                >
                  <span>Savings</span>
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
              {targetTotal > 0 ? (
                <>
                  <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--et-text)]">
                    {formatCurrency(targetTotal)}
                  </p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--et-subtle)]">
                    <div
                      className="h-full rounded-full bg-[#B99768] transition-all duration-500"
                      style={{ width: `${savingsPct}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-[var(--et-muted)]">
                    {formatCurrency(savedTotal)} saved ({savingsPct.toFixed(0)}% of goal)
                  </p>
                </>
              ) : (
                <div className="mt-2 flex items-center gap-2 text-xs text-[var(--et-muted)]">
                  <PiggyBank className="h-4 w-4 shrink-0 text-[#B99768]" />
                  <span>Add a savings goal to track targets.</span>
                </div>
              )}
            </Card>
          </div>
        )
      })()}

      {/* Upcoming Bills & EMI Reminders Strip */}
      {upcomingReminders.length > 0 && (
        <Card variant="forest" className="p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#D8B58A]">
              <Clock className="h-4 w-4 text-[#E2BE83]" />
              <span>Upcoming Bill &amp; EMI Reminders ({upcomingReminders.length})</span>
            </div>
            <span className="text-[11px] text-[#D4BCB1]">Click any reminder to inspect its day</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {upcomingReminders.slice(0, 3).map((rem) => {
              const meta = getTypeMeta(rem.transactionType)
              return (
                <button
                  key={rem.id}
                  type="button"
                  onClick={() => setSelectedIso(rem.plannedDate)}
                  className="rounded-xl border border-[#713044]/60 bg-[#310812]/80 px-3.5 py-3 flex items-center justify-between gap-3 text-left transition-colors hover:border-[#D8B58A]/55 hover:bg-[#4A1021]/85 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: meta.dot }}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#F8EBDD] truncate">{rem.title}</p>
                      <p className="text-xs text-[#D4BCB1]">
                        {meta.label} · {formatDisplayDate(rem.plannedDate)}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-bold tabular-nums text-[#D8B58A] shrink-0">
                    {formatCurrency(rem.amount)}
                  </span>
                </button>
              )
            })}
          </div>
        </Card>
      )}

      {/* Calendar Controls & Filters */}
      <Card className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-[var(--et-border)] bg-[var(--et-subtle)] p-1">
            {['monthly', 'weekly'].map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setCalendarMode(mode)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                  calendarMode === mode
                    ? 'bg-[var(--et-btn-primary-bg)] text-[var(--et-btn-primary-text)]'
                    : 'text-[var(--et-muted)] hover:text-[var(--et-text)]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => shiftPeriod(-1)}
              aria-label="Previous period"
              className="rounded-xl border border-[var(--et-border)] bg-[var(--et-elevated)] p-2 text-[var(--et-text)] hover:border-[var(--et-sage)] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const now = new Date()
                setAnchorDate(now)
                setSelectedIso(toIsoDate(now))
              }}
              className="rounded-xl border border-[var(--et-border)] bg-[var(--et-elevated)] px-3 py-2 text-xs font-semibold text-[var(--et-text)] hover:border-[var(--et-sage)] cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => shiftPeriod(1)}
              aria-label="Next period"
              className="rounded-xl border border-[var(--et-border)] bg-[var(--et-elevated)] p-2 text-[var(--et-text)] hover:border-[var(--et-sage)] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <h2 className="text-sm sm:text-base font-bold text-[var(--et-text)] ml-1">
            {periodTitle}
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3 w-full lg:w-80">
          <Select
            id="planner-filter-type"
            name="typeFilter"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            placeholder=""
            options={[
              { value: '', label: 'All types' },
              { value: 'EXPENSE', label: 'Expense' },
              { value: 'BILL', label: 'Bill' },
              { value: 'EMI', label: 'EMI' },
              { value: 'INCOME', label: 'Income' },
              { value: 'SAVINGS', label: 'Savings' },
            ]}
          />
          <Select
            id="planner-filter-status"
            name="statusFilter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            placeholder=""
            options={[
              { value: '', label: 'All statuses' },
              { value: 'PLANNED', label: 'Planned' },
              { value: 'COMPLETED', label: 'Completed' },
              { value: 'CANCELLED', label: 'Cancelled' },
            ]}
          />
        </div>
      </Card>

      {/* Calendar + Selected Day Detail */}
      {isLoading ? (
        <SkeletonBlock className="h-72 w-full" />
      ) : error ? (
        <ErrorState title="Unable to load planner" message={error} onRetry={loadPlanner} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Responsive Calendar Grid */}
          <Card className="lg:col-span-8 p-4 sm:p-5 min-w-0">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--et-border)] pb-3">
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-[var(--et-muted)]">
                {Object.entries(TYPE_META).map(([key, meta]) => (
                  <span key={key} className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: meta.dot }}
                    />
                    <span>{meta.label}</span>
                  </span>
                ))}
              </div>
              <span className="text-[11px] text-[var(--et-muted)]">
                Faded strikethrough = completed
              </span>
            </div>

            <div className="overflow-x-auto">
              <div className="min-w-[540px]">
                <div className="grid grid-cols-7 gap-1.5 mb-2">
                  {WEEKDAYS.map((day) => (
                    <div
                      key={day}
                      className="text-center text-[11px] font-semibold uppercase tracking-wider text-[var(--et-muted)] py-1"
                    >
                      {day}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1.5">
                  {calendarDays.map((cell) => {
                    const dayItems = itemsByDate.get(cell.iso) || []
                    const isSelected = cell.iso === selectedIso
                    const isToday = cell.iso === getTodayIsoDate()
                    const visibleLimit = calendarMode === 'weekly' ? 4 : 2

                    return (
                      <button
                        key={cell.iso}
                        type="button"
                        onClick={() => setSelectedIso(cell.iso)}
                        className={`${
                          calendarMode === 'weekly' ? 'min-h-[146px]' : 'min-h-[84px]'
                        } rounded-xl border p-2 text-left transition-all flex flex-col justify-between cursor-pointer ${
                          isSelected
                            ? 'border-[#7A182E] bg-[#F3DFCC]/55 ring-2 ring-[#D8B58A]/65 shadow-xs'
                            : 'border-[var(--et-border)] bg-[var(--et-subtle)]/75 hover:border-[#D8B58A] hover:bg-[var(--et-surface)]'
                        } ${!cell.inCurrentMonth ? 'opacity-45' : ''}`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`text-xs font-bold ${
                              isToday
                                ? 'inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--et-btn-primary-bg)] text-[var(--et-btn-primary-text)]'
                                : 'text-[var(--et-text)]'
                            }`}
                          >
                            {cell.date.getDate()}
                          </span>
                          {dayItems.length > 0 && (
                            <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#4A1021]/10 px-1 text-[10px] font-bold text-[#4A1021]">
                              {dayItems.length}
                            </span>
                          )}
                        </div>

                        <div className="space-y-1 mt-1.5">
                          {dayItems.slice(0, visibleLimit).map((entry) => {
                            const meta = getTypeMeta(entry.transactionType)
                            const isDone = entry.status === 'COMPLETED'
                            const isCancelled = entry.status === 'CANCELLED'
                            return (
                              <div
                                key={entry.id}
                                className={`flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium border border-[var(--et-border)] bg-[var(--et-surface)] ${
                                  isDone || isCancelled ? 'opacity-60 line-through' : ''
                                }`}
                              >
                                <span
                                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                                  style={{ backgroundColor: meta.dot }}
                                />
                                <span className="truncate flex-1 text-[var(--et-text)]">
                                  {entry.title}
                                </span>
                                {calendarMode === 'weekly' && (
                                  <span className="shrink-0 font-semibold tabular-nums text-[var(--et-muted)]">
                                    {formatCurrency(entry.amount)}
                                  </span>
                                )}
                              </div>
                            )
                          })}
                          {dayItems.length > visibleLimit && (
                            <span className="block text-[10px] font-medium text-[var(--et-muted)]">
                              +{dayItems.length - visibleLimit} more
                            </span>
                          )}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </Card>

          {/* Day Agenda & Upcoming List */}
          <Card className="lg:col-span-4 min-w-0">
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle>{formatDisplayDate(selectedIso)}</CardTitle>
                <p className="text-xs text-[var(--et-muted)] mt-0.5">
                  {selectedDayItems.length} planned item(s)
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setEditingItem(null)
                  setFormOpen(true)
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {selectedDayItems.length === 0 ? (
                <EmptyState
                  icon={CalendarIcon}
                  title="Nothing planned for this day"
                  description="Select another date or add a planned bill, EMI, purchase, or income entry."
                />
              ) : (
                selectedDayItems.map((entry) => {
                  const meta = getTypeMeta(entry.transactionType)
                  const TypeIcon = meta.icon
                  const isCompleted = entry.status === 'COMPLETED'
                  const isCancelled = entry.status === 'CANCELLED'

                  return (
                    <div
                      key={entry.id}
                      className={`rounded-xl border border-[var(--et-border)] border-l-4 ${meta.accentBorder} p-3.5 space-y-2.5 transition-all ${
                        isCompleted
                          ? 'bg-[var(--et-subtle)]/55 opacity-85'
                          : isCancelled
                            ? 'bg-[var(--et-subtle)]/40 opacity-65'
                            : 'bg-[var(--et-surface)] shadow-xs'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${meta.pillBg}`}
                          >
                            <TypeIcon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-bold text-[var(--et-text)] truncate ${
                                isCompleted || isCancelled ? 'line-through text-[var(--et-muted)]' : ''
                              }`}
                            >
                              {entry.title}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.pillBg}`}
                              >
                                <span
                                  className="h-1.5 w-1.5 rounded-full"
                                  style={{ backgroundColor: meta.dot }}
                                />
                                {meta.label}
                              </span>
                              <Badge variant={statusBadgeVariant(entry.status)}>{entry.status}</Badge>
                            </div>
                          </div>
                        </div>
                        <span className="text-sm font-bold tabular-nums text-[var(--et-text)] shrink-0">
                          {formatCurrency(entry.amount)}
                        </span>
                      </div>

                      {entry.description && (
                        <p className="text-xs text-[var(--et-muted)] pl-10">{entry.description}</p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--et-border)]">
                        <div className="flex items-center gap-1.5">
                          {entry.status === 'PLANNED' ? (
                            <>
                              <Button
                                variant="primary"
                                size="sm"
                                onClick={() => handleStatusChange(entry.id, 'COMPLETED')}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>Mark Complete</span>
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleStatusChange(entry.id, 'CANCELLED')}
                                title="Cancel planned item"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                              </Button>
                            </>
                          ) : (
                            <span className="text-[11px] font-medium text-[var(--et-muted)]">
                              {isCompleted ? 'Completed (planner only)' : 'Cancelled'}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingItem(entry)
                              setFormOpen(true)
                            }}
                            aria-label={`Edit ${entry.title}`}
                            className="rounded-lg p-1.5 text-[var(--et-muted)] hover:bg-[var(--et-elevated)] hover:text-[var(--et-text)] cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingItem(entry)}
                            aria-label={`Delete ${entry.title}`}
                            className="rounded-lg p-1.5 text-[var(--et-muted)] hover:bg-[var(--et-error-bg)] hover:text-[var(--et-error)] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <PlannerFormDialog
        key={formOpen ? `plan-${editingItem?.id || selectedIso}` : 'closed'}
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false)
          setEditingItem(null)
        }}
        item={editingItem}
        defaultDate={selectedIso}
        onSubmit={handleSaveItem}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingItem)}
        onClose={() => !isDeleting && setDeletingItem(null)}
        onConfirm={handleDeleteItem}
        title="Delete planned item?"
        description={deletingItem ? `Remove "${deletingItem.title}" from your planner?` : ''}
        confirmLabel="Delete"
        variant="danger"
        loading={isDeleting}
      />
    </div>
  )
}
