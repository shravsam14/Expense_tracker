import {
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Edit3,
  History,
  PiggyBank,
  Plus,
  Trash2,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import SavingsGoalFormDialog from '../components/planning/SavingsGoalFormDialog'
import {
  SavingsHistoryDialog,
  SavingsTransactionDialog,
} from '../components/planning/SavingsTransactionDialogs'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  SkeletonBlock,
} from '../components/ui'
import { extractApiError } from '../services/api'
import {
  createSavingsGoal,
  deleteSavingsGoal,
  fetchSavingsGoals,
  recordSavingsTransaction,
  updateSavingsGoal,
} from '../services/savingsService'
import { formatCurrency, formatDisplayDate } from '../utils/ledger'

export default function SavingsPage() {
  const [data, setData] = useState({
    items: [],
    totalCount: 0,
    totalActiveSaved: 0,
    totalTargetAmount: 0,
    activeCount: 0,
    completedCount: 0,
    pausedCount: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const [goalFormOpen, setGoalFormOpen] = useState(false)
  const [editingGoal, setEditingGoal] = useState(null)
  const [deletingGoal, setDeletingGoal] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const [txDialog, setTxDialog] = useState({ open: false, goal: null, type: 'CONTRIBUTION' })
  const [historyGoal, setHistoryGoal] = useState(null)
  const [actionError, setActionError] = useState('')
  const [actionSuccess, setActionSuccess] = useState('')

  const loadGoals = useCallback(async (silent = false) => {
    if (!silent) {
      setIsLoading(true)
      setError('')
    }
    try {
      const response = await fetchSavingsGoals()
      setData(response)
      if (!silent) setError('')
    } catch (err) {
      if (!silent) {
        setError(extractApiError(err, 'Unable to load savings goals.').message)
      }
    } finally {
      if (!silent) setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    fetchSavingsGoals()
      .then((response) => {
        if (!active) return
        setData(response)
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setError(extractApiError(err, 'Unable to load savings goals.').message)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    const refreshSilent = () => {
      if (active && !document.hidden) loadGoals(true)
    }
    window.addEventListener('et:savings-updated', refreshSilent)
    window.addEventListener('focus', refreshSilent)
    return () => {
      active = false
      window.removeEventListener('et:savings-updated', refreshSilent)
      window.removeEventListener('focus', refreshSilent)
    }
  }, [loadGoals])

  const activeGoals = useMemo(
    () => data.items.filter((g) => g.status === 'ACTIVE' || g.status === 'PAUSED'),
    [data.items],
  )
  const completedGoals = useMemo(
    () => data.items.filter((g) => g.status === 'COMPLETED'),
    [data.items],
  )

  const handleSaveGoal = async (payload) => {
    setActionError('')
    setActionSuccess('')
    if (editingGoal) {
      await updateSavingsGoal(editingGoal.id, payload)
      setActionSuccess(`Updated "${payload.goalName}".`)
    } else {
      await createSavingsGoal(payload)
      setActionSuccess(`Created savings goal "${payload.goalName}".`)
    }
    window.dispatchEvent(new Event('et:savings-updated'))
    await loadGoals(true)
  }

  const handleDeleteGoal = async () => {
    if (!deletingGoal || isDeleting) return
    setIsDeleting(true)
    setActionError('')
    setActionSuccess('')
    try {
      await deleteSavingsGoal(deletingGoal.id)
      setDeletingGoal(null)
      window.dispatchEvent(new Event('et:savings-updated'))
      await loadGoals(true)
    } catch (err) {
      setActionError(extractApiError(err, 'Unable to delete savings goal.').message)
      setDeletingGoal(null)
    } finally {
      setIsDeleting(false)
    }
  }

  const handleRecordTransaction = async (goalId, payload) => {
    setActionError('')
    await recordSavingsTransaction(goalId, payload)
    const targetName = txDialog.goal?.goalName || 'savings goal'
    setActionSuccess(
      payload.transactionType === 'WITHDRAWAL'
        ? `Withdrew ${formatCurrency(payload.amount)} from "${targetName}".`
        : `Contributed ${formatCurrency(payload.amount)} to "${targetName}".`,
    )
    window.dispatchEvent(new Event('et:savings-updated'))
    await loadGoals(true)
  }

  const renderGoalCard = (goal) => {
    const pct = Math.min(100, Number(goal.progressPercentage || 0))
    const isCompleted = goal.status === 'COMPLETED'
    const isPaused = goal.status === 'PAUSED'

    return (
      <Card key={goal.id} className="p-5 flex flex-col justify-between gap-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-[var(--et-text)] break-words">
                  {goal.goalName}
                </h3>
                <Badge
                  variant={isCompleted ? 'success' : isPaused ? 'warning' : 'sage'}
                  dot
                >
                  {goal.status}
                </Badge>
              </div>
              {goal.description && (
                <p className="mt-1 text-xs text-[var(--et-muted)] line-clamp-2">
                  {goal.description}
                </p>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setHistoryGoal(goal)}
                aria-label={`View history for ${goal.goalName}`}
                title="Transaction history"
                className="rounded-xl p-2 text-[var(--et-muted)] hover:bg-[var(--et-elevated)] hover:text-[var(--et-text)] transition-colors cursor-pointer"
              >
                <History className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingGoal(goal)
                  setGoalFormOpen(true)
                }}
                aria-label={`Edit ${goal.goalName}`}
                className="rounded-xl p-2 text-[var(--et-muted)] hover:bg-[var(--et-elevated)] hover:text-[var(--et-text)] transition-colors cursor-pointer"
              >
                <Edit3 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setDeletingGoal(goal)}
                aria-label={`Delete ${goal.goalName}`}
                className="rounded-xl p-2 text-[var(--et-muted)] hover:bg-[var(--et-error-bg)] hover:text-[var(--et-error)] transition-colors cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-xl border border-[var(--et-border)] bg-[var(--et-subtle)] p-3 text-xs">
            <div>
              <span className="text-[var(--et-muted)]">Saved</span>
              <p className="mt-0.5 font-bold tabular-nums text-[var(--et-success)]">
                {formatCurrency(goal.currentAmount)}
              </p>
            </div>
            <div>
              <span className="text-[var(--et-muted)]">Target</span>
              <p className="mt-0.5 font-bold tabular-nums text-[var(--et-text)]">
                {formatCurrency(goal.targetAmount)}
              </p>
            </div>
            <div>
              <span className="text-[var(--et-muted)]">Remaining</span>
              <p className="mt-0.5 font-bold tabular-nums text-[var(--et-text)]">
                {formatCurrency(goal.remainingAmount)}
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-1.5">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--et-elevated)]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isCompleted ? 'bg-[var(--et-success)]' : 'bg-[var(--et-sage)]'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-[var(--et-muted)]">
              <span className="font-semibold tabular-nums text-[var(--et-text)]">
                {pct.toFixed(1)}% reached
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                Target: {formatDisplayDate(goal.targetDate)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--et-border)]">
          <Button
            variant="primary"
            size="sm"
            onClick={() => setTxDialog({ open: true, goal, type: 'CONTRIBUTION' })}
          >
            <ArrowDownLeft className="h-3.5 w-3.5" />
            <span>Contribute</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={Number(goal.currentAmount || 0) <= 0}
            onClick={() => setTxDialog({ open: true, goal, type: 'WITHDRAWAL' })}
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
            <span>Withdraw</span>
          </Button>
        </div>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--et-success)]">
            Goal Reserves
          </p>
          <h1 className="font-display mt-1 text-3xl font-medium tracking-tight text-[var(--et-text)]">
            Savings Goals
          </h1>
          <p className="mt-1 text-sm text-[var(--et-muted)]">
            Build dedicated reserves, log contributions, and track target milestones.
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={() => {
            setEditingGoal(null)
            setGoalFormOpen(true)
          }}
        >
          <Plus className="h-4 w-4" />
          <span>New Goal</span>
        </Button>
      </div>

      {/* Vault Summary Card */}
      <Card variant="forest" className="p-6 sm:p-7">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#D4BCB1]">
              Total Saved Across Active Goals
            </p>
            <p className="mt-2 text-3xl sm:text-4xl font-bold tabular-nums text-[#F8EBDD]">
              {formatCurrency(data.totalActiveSaved)}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#D4BCB1]">
              Combined Goal Targets
            </p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-[#F3DFCC]">
              {formatCurrency(data.totalTargetAmount)}
            </p>
          </div>

          <div className="flex flex-wrap md:justify-end gap-2">
            <Badge variant="sage">{data.activeCount} Active</Badge>
            <Badge variant="success" dot>
              {data.completedCount} Completed
            </Badge>
            {data.pausedCount > 0 && (
              <Badge variant="warning">{data.pausedCount} Paused</Badge>
            )}
          </div>
        </div>
      </Card>

      <AlertBanner type="error" message={actionError} />
      <AlertBanner type="success" message={actionSuccess} />

      {/* Goal Sections */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SkeletonBlock className="h-56 w-full" />
          <SkeletonBlock className="h-56 w-full" />
        </div>
      ) : error ? (
        <ErrorState title="Unable to load savings goals" message={error} onRetry={loadGoals} />
      ) : data.items.length === 0 ? (
        <EmptyState
          icon={PiggyBank}
          title="No savings goals yet"
          description="Create your first savings goal with a target amount and date, then contribute whenever you set money aside."
          actionLabel="Create Savings Goal"
          onAction={() => {
            setEditingGoal(null)
            setGoalFormOpen(true)
          }}
        />
      ) : (
        <div className="space-y-8">
          {activeGoals.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--et-muted)]">
                Active &amp; Paused Goals ({activeGoals.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeGoals.map(renderGoalCard)}
              </div>
            </section>
          )}

          {completedGoals.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[var(--et-success)]" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--et-success)]">
                  Completed Goals ({completedGoals.length})
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {completedGoals.map(renderGoalCard)}
              </div>
            </section>
          )}
        </div>
      )}

      <SavingsGoalFormDialog
        key={goalFormOpen ? `goal-${editingGoal?.id || 'new'}` : 'closed'}
        isOpen={goalFormOpen}
        onClose={() => {
          setGoalFormOpen(false)
          setEditingGoal(null)
        }}
        goal={editingGoal}
        onSubmit={handleSaveGoal}
      />

      <SavingsTransactionDialog
        key={txDialog.open ? `tx-${txDialog.goal?.id}-${txDialog.type}` : 'closed'}
        isOpen={txDialog.open}
        onClose={() => setTxDialog({ open: false, goal: null, type: 'CONTRIBUTION' })}
        goal={txDialog.goal}
        transactionType={txDialog.type}
        onSubmit={handleRecordTransaction}
      />

      <SavingsHistoryDialog
        key={historyGoal ? `hist-${historyGoal.id}` : 'closed'}
        isOpen={Boolean(historyGoal)}
        onClose={() => setHistoryGoal(null)}
        goal={historyGoal}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingGoal)}
        onClose={() => !isDeleting && setDeletingGoal(null)}
        onConfirm={handleDeleteGoal}
        title="Delete this savings goal?"
        description={
          deletingGoal
            ? `Delete "${deletingGoal.goalName}" and its transaction history permanently?`
            : ''
        }
        confirmLabel="Delete Goal"
        variant="danger"
        loading={isDeleting}
      />
    </div>
  )
}
