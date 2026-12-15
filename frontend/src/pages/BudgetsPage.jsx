import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Edit3,
  Plus,
  Scale,
  ShieldAlert,
  Trash2,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import BudgetFormDialog from '../components/planning/BudgetFormDialog'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  SkeletonBlock,
} from '../components/ui'
import { extractApiError } from '../services/api'
import {
  createBudget,
  deleteBudget,
  fetchBudgets,
  updateBudget,
} from '../services/budgetService'
import { formatCurrency, formatDisplayDate } from '../utils/ledger'

const PERIOD_TABS = [
  { value: '', label: 'All Budgets' },
  { value: 'MONTHLY', label: 'Monthly' },
  { value: 'WEEKLY', label: 'Weekly' },
]

export default function BudgetsPage() {
  const [periodFilter, setPeriodFilter] = useState('')
  const [data, setData] = useState({
    items: [],
    totalCount: 0,
    overallBudgetLimit: 0,
    categoryBudgetLimit: 0,
    deduplicatedSpent: 0,
    approachingCount: 0,
    exceededCount: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editingBudget, setEditingBudget] = useState(null)
  const [deletingBudget, setDeletingBudget] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [actionError, setActionError] = useState('')

  const loadBudgets = useCallback(async () => {
    setIsLoading(true)
    setError('')
    try {
      const response = await fetchBudgets(periodFilter)
      setData(response)
    } catch (err) {
      setError(extractApiError(err, 'Unable to load budgets.').message)
    } finally {
      setIsLoading(false)
    }
  }, [periodFilter])

  useEffect(() => {
    let active = true
    fetchBudgets(periodFilter)
      .then((response) => {
        if (!active) return
        setData(response)
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setError(extractApiError(err, 'Unable to load budgets.').message)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [periodFilter])

  const overallBudgets = useMemo(
    () => data.items.filter((item) => item.overall),
    [data.items],
  )
  const categoryBudgets = useMemo(
    () => data.items.filter((item) => !item.overall),
    [data.items],
  )

  const handleSaveBudget = async (payload) => {
    setActionError('')
    if (editingBudget) {
      await updateBudget(editingBudget.id, payload)
    } else {
      await createBudget(payload)
    }
    await loadBudgets()
  }

  const handleDeleteBudget = async () => {
    if (!deletingBudget || isDeleting) return
    setIsDeleting(true)
    setActionError('')
    try {
      await deleteBudget(deletingBudget.id)
      setDeletingBudget(null)
      await loadBudgets()
    } catch (err) {
      setActionError(extractApiError(err, 'Unable to delete budget.').message)
      setDeletingBudget(null)
    } finally {
      setIsDeleting(false)
    }
  }

  const renderBudgetCard = (budget) => {
    const pct = Math.min(100, Number(budget.percentageUsed || 0))
    const rawPct = Number(budget.percentageUsed || 0)
    const isExceeded = budget.alertStatus === 'EXCEEDED'
    const isApproaching = budget.alertStatus === 'APPROACHING'

    const barColor = isExceeded
      ? 'bg-[var(--et-error)]'
      : isApproaching
        ? 'bg-[var(--et-warning)]'
        : 'bg-[var(--et-sage)]'

    const statusBadge = isExceeded ? (
      <Badge variant="error" dot>
        Exceeded ({rawPct.toFixed(0)}%)
      </Badge>
    ) : isApproaching ? (
      <Badge variant="warning" dot>
        Approaching ({rawPct.toFixed(0)}%)
      </Badge>
    ) : (
      <Badge variant="success" dot>
        On Track ({rawPct.toFixed(0)}%)
      </Badge>
    )

    return (
      <Card
        key={budget.id}
        className={`p-5 transition-colors ${
          isExceeded
            ? 'border-[var(--et-error-border)]'
            : isApproaching
              ? 'border-[var(--et-warning-border)]'
              : ''
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-[var(--et-text)] break-words">
                {budget.name}
              </h3>
              <Badge variant={budget.overall ? 'outline' : 'sage'}>
                {budget.overall ? 'Overall' : budget.category}
              </Badge>
              <Badge variant="neutral">{budget.period}</Badge>
              {budget.shared && <Badge variant="outline">Shared</Badge>}
            </div>
            <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-[var(--et-muted)]">
              <Calendar className="h-3.5 w-3.5" />
              <span>
                {formatDisplayDate(budget.startDate)} – {formatDisplayDate(budget.endDate)}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            {statusBadge}
            <button
              type="button"
              onClick={() => {
                setEditingBudget(budget)
                setFormOpen(true)
              }}
              aria-label={`Edit ${budget.name}`}
              className="rounded-xl p-2 text-[var(--et-muted)] hover:bg-[var(--et-elevated)] hover:text-[var(--et-text)] transition-colors cursor-pointer"
            >
              <Edit3 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setDeletingBudget(budget)}
              aria-label={`Delete ${budget.name}`}
              className="rounded-xl p-2 text-[var(--et-muted)] hover:bg-[var(--et-error-bg)] hover:text-[var(--et-error)] transition-colors cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-5 space-y-2">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--et-elevated)]">
            <div
              className={`h-full rounded-full transition-all duration-300 ${barColor}`}
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[var(--et-muted)]">
              Spent:{' '}
              <strong className="tabular-nums text-[var(--et-text)]">
                {formatCurrency(budget.spentAmount)}
              </strong>{' '}
              of{' '}
              <span className="tabular-nums">{formatCurrency(budget.amountLimit)}</span>
            </span>

            {isExceeded ? (
              <span className="font-semibold tabular-nums text-[var(--et-error)]">
                Over by {formatCurrency(budget.overBudgetAmount)}
              </span>
            ) : (
              <span className="font-semibold tabular-nums text-[var(--et-success)]">
                {formatCurrency(budget.remainingAmount)} remaining
              </span>
            )}
          </div>
        </div>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--et-sage)]">
            Spending Guardrails
          </p>
          <h1 className="font-display mt-1 text-3xl font-medium tracking-tight text-[var(--et-text)]">
            Budgets
          </h1>
          <p className="mt-1 text-sm text-[var(--et-muted)]">
            Weekly and monthly limits calculated live from your recorded expenses.
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={() => {
            setEditingBudget(null)
            setFormOpen(true)
          }}
        >
          <Plus className="h-4 w-4" />
          <span>Create Budget</span>
        </Button>
      </div>

      {/* Overview Band */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card variant="forest" className="lg:col-span-7 p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#D4BCB1]">
              Actual Spending Across Active Windows (Deduplicated)
            </p>
            <p className="mt-2 text-3xl sm:text-4xl font-bold tabular-nums text-[#F8EBDD]">
              {formatCurrency(data.deduplicatedSpent)}
            </p>
            <p className="mt-1.5 text-xs text-[#D4BCB1]">
              Expenses matching both overall and category budgets are counted only once here.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-[#713044]/60 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-[#D4BCB1]">Overall Budget Caps</span>
              <p className="mt-1 text-base font-bold tabular-nums text-[#F8EBDD]">
                {formatCurrency(data.overallBudgetLimit)}
              </p>
            </div>
            <div>
              <span className="text-[#D4BCB1]">Category Budget Caps</span>
              <p className="mt-1 text-base font-bold tabular-nums text-[#F3DFCC]">
                {formatCurrency(data.categoryBudgetLimit)}
              </p>
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Threshold Watch</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between rounded-xl border border-[var(--et-border)] bg-[var(--et-subtle)] px-3.5 py-2.5">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--et-text)]">
                <CheckCircle2 className="h-4 w-4 text-[var(--et-success)]" />
                Active Budgets
              </span>
              <span className="text-sm font-bold tabular-nums text-[var(--et-text)]">
                {data.totalCount}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[var(--et-warning-border)] bg-[var(--et-warning-bg)] px-3.5 py-2.5">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--et-text)]">
                <AlertTriangle className="h-4 w-4 text-[var(--et-warning)]" />
                Approaching Limit (&ge; 80%)
              </span>
              <span className="text-sm font-bold tabular-nums text-[var(--et-warning)]">
                {data.approachingCount}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[var(--et-error-border)] bg-[var(--et-error-bg)] px-3.5 py-2.5">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--et-text)]">
                <ShieldAlert className="h-4 w-4 text-[var(--et-error)]" />
                Exceeded Limit
              </span>
              <span className="text-sm font-bold tabular-nums text-[var(--et-error)]">
                {data.exceededCount}
              </span>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Period Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {PERIOD_TABS.map((tab) => {
          const active = periodFilter === tab.value
          return (
            <button
              key={tab.label}
              type="button"
              onClick={() => setPeriodFilter(tab.value)}
              className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'border-transparent bg-[var(--et-btn-primary-bg)] text-[var(--et-btn-primary-text)]'
                  : 'border-[var(--et-border)] bg-[var(--et-surface)] text-[var(--et-muted)] hover:text-[var(--et-text)] hover:border-[var(--et-sage)]'
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      <AlertBanner type="error" message={actionError} />

      {/* Budget Lists */}
      {isLoading ? (
        <div className="space-y-3">
          <SkeletonBlock className="h-32 w-full" />
          <SkeletonBlock className="h-32 w-full" />
        </div>
      ) : error ? (
        <ErrorState title="Unable to load budgets" message={error} onRetry={loadBudgets} />
      ) : data.items.length === 0 ? (
        <EmptyState
          icon={Scale}
          title="No budgets configured yet"
          description="Create an overall or category-specific weekly/monthly budget to monitor spending against real expenses."
          actionLabel="Create Budget"
          onAction={() => {
            setEditingBudget(null)
            setFormOpen(true)
          }}
        />
      ) : (
        <div className="space-y-6">
          {overallBudgets.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--et-muted)]">
                Overall Budgets
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {overallBudgets.map(renderBudgetCard)}
              </div>
            </section>
          )}

          {categoryBudgets.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--et-muted)]">
                Category-Wise Budgets
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {categoryBudgets.map(renderBudgetCard)}
              </div>
            </section>
          )}
        </div>
      )}

      <BudgetFormDialog
        key={formOpen ? `budget-${editingBudget?.id || 'new'}` : 'closed'}
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false)
          setEditingBudget(null)
        }}
        budget={editingBudget}
        onSubmit={handleSaveBudget}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingBudget)}
        onClose={() => !isDeleting && setDeletingBudget(null)}
        onConfirm={handleDeleteBudget}
        title="Delete this budget?"
        description={
          deletingBudget
            ? `Remove "${deletingBudget.name}" (${formatCurrency(deletingBudget.amountLimit)})? Your recorded expenses will not be deleted.`
            : ''
        }
        confirmLabel="Delete Budget"
        variant="danger"
        loading={isDeleting}
      />
    </div>
  )
}
