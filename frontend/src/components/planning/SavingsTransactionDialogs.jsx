import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  Coins,
  FileText,
  PiggyBank,
  Wallet,
} from 'lucide-react'
import { createElement, useEffect, useMemo, useRef, useState } from 'react'
import { extractApiError } from '../../services/api'
import { fetchSavingsGoals, fetchSavingsTransactions } from '../../services/savingsService'
import { formatCurrency, formatDisplayDate, getCurrencyIcon, getTodayIsoDate } from '../../utils/ledger'
import {
  AmountStepperInput,
  ChampagneSubmitButton,
  ComposerModal,
  SearchableDropdown,
} from '../common/ComposerModal'
import {
  AlertBanner,
  Badge,
  Button,
  Dialog,
  EmptyState,
  ErrorState,
  Input,
  SkeletonBlock,
} from '../ui'

/**
 * Compact Contribute / Withdraw transaction modal launched from a specific goal card on SavingsPage.
 */
export function SavingsTransactionDialog({
  isOpen,
  onClose,
  goal,
  transactionType = 'CONTRIBUTION',
  onSubmit,
}) {
  const [amount, setAmount] = useState('')
  const [transactionDate, setTransactionDate] = useState(() => getTodayIsoDate())
  const [description, setDescription] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saveSuccess, setSaveSuccess] = useState('')
  const [confirmingWithdrawal, setConfirmingWithdrawal] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const closeTimerRef = useRef(null)
  const isWithdrawal = transactionType === 'WITHDRAWAL'
  const available = Number(goal?.currentAmount ?? 0)

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current)
      }
    }
  }, [])

  const handleAdjustAmount = (delta) => {
    if (isSubmitting) return
    const parsed = Number(amount || 0)
    const base = Number.isNaN(parsed) || parsed < 0 ? 0 : parsed
    const next = Math.max(0, Number((base + delta).toFixed(2)))
    setAmount(String(next))
    setFieldErrors((p) => ({ ...p, amount: '' }))
    setFormError('')
    setConfirmingWithdrawal(false)
  }

  const validate = () => {
    const errors = {}
    const parsed = Number(amount)
    if (!amount || Number.isNaN(parsed) || parsed <= 0) {
      errors.amount = 'Enter a valid amount greater than zero.'
    } else if (isWithdrawal && parsed > available) {
      errors.amount = `Withdrawal amount cannot exceed available saved balance (${formatCurrency(available)}).`
    }
    if (!transactionDate || Number.isNaN(Date.parse(transactionDate))) {
      errors.transactionDate = 'Transaction date is required.'
    }
    if (description && description.trim().length > 255) {
      errors.description = 'Note must not exceed 255 characters.'
    }
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (isSubmitting || saveSuccess || !goal) return
    setFormError('')
    if (!validate()) return

    if (isWithdrawal && !confirmingWithdrawal) {
      setConfirmingWithdrawal(true)
      return
    }

    setIsSubmitting(true)
    try {
      await onSubmit(goal.id, {
        amount: Number(Number(amount).toFixed(2)),
        transactionType,
        transactionDate,
        description: description.trim() || null,
      })
      setSaveSuccess(
        isWithdrawal
          ? `Withdrew ${formatCurrency(amount)} from ${goal.goalName}.`
          : `Added ${formatCurrency(amount)} to ${goal.goalName}.`,
      )
      window.dispatchEvent(new Event('et:savings-updated'))
      closeTimerRef.current = window.setTimeout(() => {
        onClose()
      }, 280)
    } catch (error) {
      const parsed = extractApiError(error, 'Unable to record transaction.')
      if (Object.keys(parsed.validationErrors).length > 0) {
        setFieldErrors(parsed.validationErrors)
      }
      setFormError(parsed.message)
      setConfirmingWithdrawal(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const currencyIconNode = createElement(getCurrencyIcon(), { className: 'h-4 w-4' })

  return (
    <ComposerModal
      isOpen={isOpen}
      onClose={() => !isSubmitting && onClose()}
      title={isWithdrawal ? 'Withdraw Savings' : 'Contribute to Savings'}
      subtitle={
        isWithdrawal
          ? 'Reduce your saved reserve cleanly without altering income or expense ledgers.'
          : 'Add money toward your savings goal target.'
      }
      iconNode={
        isWithdrawal ? (
          <ArrowUpRight className="h-5 w-5" strokeWidth={2.1} />
        ) : (
          <ArrowDownLeft className="h-5 w-5" strokeWidth={2.1} />
        )
      }
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
        {(formError || saveSuccess) && (
          <div>
            <AlertBanner type="error" message={formError} />
            <AlertBanner type="success" message={saveSuccess} />
          </div>
        )}

        {/* Selected Goal & Balance Snapshot */}
        {goal && (
          <div className="rounded-xl border border-[#D8B58A]/35 bg-gradient-to-r from-[#4A1021]/90 via-[#310812] to-[#260710] px-4 py-3 text-[#F8EBDD]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#D8B58A]">
                  Selected Savings Goal
                </span>
                <p className="text-sm font-bold truncate">{goal.goalName}</p>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#D4BCB1]">
                  {isWithdrawal ? 'Available to Withdraw' : 'Current Saved'}
                </span>
                <p className="text-base font-bold tabular-nums text-[#D8B58A]">
                  {formatCurrency(available)}
                </p>
              </div>
            </div>
            {isWithdrawal && (
              <p className="mt-1.5 pt-1.5 border-t border-[#713044]/55 text-[11px] text-[#D4BCB1]">
                Current Saved Amount: <strong className="text-[#F8EBDD]">{formatCurrency(available)}</strong> · Target: {formatCurrency(goal.targetAmount)}
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
          <AmountStepperInput
            id="savings-tx-amount"
            name="amount"
            label={isWithdrawal ? 'Withdrawal Amount' : 'Contribution Amount'}
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value)
              setFieldErrors((p) => ({ ...p, amount: '' }))
              setFormError('')
              setConfirmingWithdrawal(false)
            }}
            onStep={handleAdjustAmount}
            currencyIcon={currencyIconNode}
            error={fieldErrors.amount}
            disabled={isSubmitting}
            required
            autoFocus
          />

          <Input
            id="savings-tx-date"
            name="transactionDate"
            label={isWithdrawal ? 'Withdrawal Date' : 'Contribution Date'}
            type="date"
            value={transactionDate}
            onChange={(e) => {
              setTransactionDate(e.target.value)
              setFieldErrors((p) => ({ ...p, transactionDate: '' }))
              setConfirmingWithdrawal(false)
            }}
            icon={Calendar}
            error={fieldErrors.transactionDate}
            disabled={isSubmitting}
            required
          />
        </div>

        <Input
          id="savings-tx-description"
          name="description"
          label="Note (optional)"
          type="text"
          value={description}
          onChange={(e) => {
            setDescription(e.target.value)
            setFieldErrors((p) => ({ ...p, description: '' }))
          }}
          placeholder={isWithdrawal ? 'Reason for withdrawal...' : 'e.g., Monthly transfer'}
          icon={FileText}
          error={fieldErrors.description}
          disabled={isSubmitting}
        />

        {/* Explicit Withdrawal Confirmation Prompt */}
        {isWithdrawal && confirmingWithdrawal && (
          <div
            role="alert"
            className="rounded-xl border border-[var(--et-warning-border)] bg-[var(--et-warning-bg)] p-3 flex items-start gap-2.5 text-xs text-[var(--et-text)]"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--et-warning)] mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-semibold">
                Confirm withdrawal of {formatCurrency(amount)} from &ldquo;{goal?.goalName}&rdquo;?
              </p>
              <p className="text-[var(--et-muted)]">
                Your goal balance will decrease without creating any income or expense entry.
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--et-border)]">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              if (confirmingWithdrawal) {
                setConfirmingWithdrawal(false)
              } else {
                onClose()
              }
            }}
            disabled={isSubmitting}
          >
            {confirmingWithdrawal ? 'Back' : 'Cancel'}
          </Button>
          {isWithdrawal ? (
            <Button
              type="submit"
              variant="danger"
              size="sm"
              loading={isSubmitting}
              disabled={Boolean(saveSuccess)}
            >
              {confirmingWithdrawal ? 'Confirm Withdrawal' : 'Review Withdrawal'}
            </Button>
          ) : (
            <ChampagneSubmitButton
              loading={isSubmitting}
              saved={Boolean(saveSuccess)}
              idleLabel="Confirm Contribution"
              loadingLabel="Saving..."
            />
          )}
        </div>
      </form>
    </ComposerModal>
  )
}

/**
 * Dashboard quick-action Contribute to Savings modal allowing selection across user's goals.
 */
export function ContributeSavingsDialog({
  isOpen,
  onClose,
  onSubmit,
  onCreateGoalInstead,
}) {
  const [goals, setGoals] = useState([])
  const [loadingGoals, setLoadingGoals] = useState(Boolean(isOpen))
  const [selectedGoalId, setSelectedGoalId] = useState('')
  const [amount, setAmount] = useState('')
  const [transactionDate, setTransactionDate] = useState(() => getTodayIsoDate())
  const [description, setDescription] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saveSuccess, setSaveSuccess] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const closeTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (!isOpen) return undefined
    let active = true
    fetchSavingsGoals()
      .then((res) => {
        if (!active) return
        const items = res?.items || []
        setGoals(items)
        const preferred =
          items.find((g) => g.status === 'ACTIVE') || items[0] || null
        setSelectedGoalId(preferred ? String(preferred.id) : '')
      })
      .catch((err) => {
        if (active) {
          setFormError(extractApiError(err, 'Unable to load your savings goals.').message)
        }
      })
      .finally(() => {
        if (active) setLoadingGoals(false)
      })
    return () => {
      active = false
    }
  }, [isOpen])

  const selectedGoal = useMemo(
    () => goals.find((g) => String(g.id) === String(selectedGoalId)) || null,
    [goals, selectedGoalId],
  )

  const goalOptions = useMemo(
    () =>
      goals.map((g) => ({
        value: String(g.id),
        label: `${g.goalName} — ${formatCurrency(g.currentAmount)} / ${formatCurrency(g.targetAmount)} (${Number(g.progressPercentage || 0).toFixed(0)}%)`,
        icon: PiggyBank,
      })),
    [goals],
  )

  const handleAdjustAmount = (delta) => {
    if (isSubmitting) return
    const parsed = Number(amount || 0)
    const base = Number.isNaN(parsed) || parsed < 0 ? 0 : parsed
    const next = Math.max(0, Number((base + delta).toFixed(2)))
    setAmount(String(next))
    setFieldErrors((p) => ({ ...p, amount: '' }))
    setFormError('')
  }

  const validate = () => {
    const errors = {}
    if (!selectedGoalId) {
      errors.goalId = 'Select a savings goal.'
    }
    const parsed = Number(amount)
    if (!amount || Number.isNaN(parsed) || parsed <= 0) {
      errors.amount = 'Enter a valid contribution greater than zero.'
    }
    if (!transactionDate || Number.isNaN(Date.parse(transactionDate))) {
      errors.transactionDate = 'Contribution date is required.'
    }
    if (description && description.trim().length > 255) {
      errors.description = 'Note must not exceed 255 characters.'
    }
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (isSubmitting || saveSuccess) return
    setFormError('')
    if (!validate()) return

    setIsSubmitting(true)
    try {
      await onSubmit(Number(selectedGoalId), {
        amount: Number(Number(amount).toFixed(2)),
        transactionType: 'CONTRIBUTION',
        transactionDate,
        description: description.trim() || null,
      })
      setSaveSuccess(
        `Contributed ${formatCurrency(amount)} to ${selectedGoal?.goalName || 'savings goal'}.`,
      )
      window.dispatchEvent(new Event('et:savings-updated'))
      closeTimerRef.current = window.setTimeout(() => {
        onClose()
      }, 280)
    } catch (error) {
      const parsed = extractApiError(error, 'Unable to record contribution.')
      if (Object.keys(parsed.validationErrors).length > 0) {
        setFieldErrors(parsed.validationErrors)
      }
      setFormError(parsed.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const currencyIconNode = createElement(getCurrencyIcon(), { className: 'h-4 w-4' })
  const pct = Math.min(100, Number(selectedGoal?.progressPercentage || 0))

  return (
    <ComposerModal
      isOpen={isOpen}
      onClose={() => !isSubmitting && onClose()}
      title="Contribute to Savings"
      subtitle="Boost a savings goal directly without touching your expense ledger."
      iconNode={<Coins className="h-5 w-5" strokeWidth={2} />}
      maxWidth="max-w-lg"
    >
      {loadingGoals ? (
        <div className="space-y-3 py-2">
          <SkeletonBlock className="h-12 w-full" />
          <SkeletonBlock className="h-24 w-full" />
        </div>
      ) : goals.length === 0 ? (
        <div className="py-2">
          <EmptyState
            icon={PiggyBank}
            title="No savings goals available"
            description="Create a savings goal first before recording contributions."
            actionLabel={onCreateGoalInstead ? 'Create Savings Goal' : undefined}
            onAction={onCreateGoalInstead}
          />
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
          {(formError || saveSuccess) && (
            <div>
              <AlertBanner type="error" message={formError} />
              <AlertBanner type="success" message={saveSuccess} />
            </div>
          )}

          {/* 1. Select Savings Goal */}
          <SearchableDropdown
            id="dash-contribute-goal"
            label="Select Savings Goal"
            value={selectedGoalId}
            onSelect={(val) => {
              setSelectedGoalId(val)
              setFieldErrors((p) => ({ ...p, goalId: '' }))
            }}
            options={goalOptions}
            fallbackIcon={PiggyBank}
            searchable={goals.length > 4}
            searchPlaceholder="Search your savings goals..."
            error={fieldErrors.goalId}
            disabled={isSubmitting}
            required
          />

          {/* Compact Selected Goal Progress Card */}
          {selectedGoal && (
            <div className="rounded-xl border border-[var(--et-border)] bg-[var(--et-subtle)] px-3.5 py-2.5 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--et-text)]">
                  <Wallet className="h-3.5 w-3.5 text-[var(--et-sage)]" />
                  <span>Saved: {formatCurrency(selectedGoal.currentAmount)}</span>
                </span>
                <span className="text-[var(--et-muted)]">
                  Remaining: {formatCurrency(selectedGoal.remainingAmount)} ({pct.toFixed(1)}%)
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--et-surface)]">
                <div
                  className="h-full rounded-full bg-[#D8B58A] transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          )}

          {/* 2. Contribution Amount & 3. Contribution Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
            <AmountStepperInput
              id="dash-contribute-amount"
              name="amount"
              label="Contribution Amount"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value)
                setFieldErrors((p) => ({ ...p, amount: '' }))
                setFormError('')
              }}
              onStep={handleAdjustAmount}
              currencyIcon={currencyIconNode}
              error={fieldErrors.amount}
              disabled={isSubmitting}
              required
              autoFocus
            />

            <Input
              id="dash-contribute-date"
              name="transactionDate"
              label="Contribution Date"
              type="date"
              value={transactionDate}
              onChange={(e) => {
                setTransactionDate(e.target.value)
                setFieldErrors((p) => ({ ...p, transactionDate: '' }))
              }}
              icon={Calendar}
              error={fieldErrors.transactionDate}
              disabled={isSubmitting}
              required
            />
          </div>

          {/* 4. Optional Note */}
          <Input
            id="dash-contribute-note"
            name="description"
            label="Note (optional)"
            type="text"
            value={description}
            onChange={(e) => {
              setDescription(e.target.value)
              setFieldErrors((p) => ({ ...p, description: '' }))
            }}
            placeholder="e.g., Monthly transfer or bonus set-aside"
            icon={FileText}
            error={fieldErrors.description}
            disabled={isSubmitting}
          />

          {/* 5. Footer Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--et-border)]">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <ChampagneSubmitButton
              loading={isSubmitting}
              saved={Boolean(saveSuccess)}
              idleLabel="Confirm Contribution"
              loadingLabel="Saving..."
            />
          </div>
        </form>
      )}
    </ComposerModal>
  )
}

export function SavingsHistoryDialog({ isOpen, onClose, goal }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isOpen || !goal?.id) return undefined
    let active = true
    fetchSavingsTransactions(goal.id)
      .then((res) => {
        if (!active) return
        setItems(res)
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setError(extractApiError(err, 'Unable to load transaction history.').message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [isOpen, goal?.id])

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={goal ? `${goal.goalName} — History` : 'Transaction History'}
      description="Complete ledger of contributions and withdrawals for this goal."
      maxWidth="max-w-lg"
    >
      {loading ? (
        <div className="space-y-2.5">
          <SkeletonBlock className="h-14 w-full" />
          <SkeletonBlock className="h-14 w-full" />
        </div>
      ) : error ? (
        <ErrorState title="Failed to load history" message={error} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={ArrowDownLeft}
          title="No transactions yet"
          description="Add a contribution to start building this savings goal."
        />
      ) : (
        <div className="max-h-80 overflow-y-auto space-y-2.5 pr-1">
          {items.map((tx) => {
            const isWithdrawal = tx.transactionType === 'WITHDRAWAL'
            return (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--et-border)] bg-[var(--et-subtle)] px-3.5 py-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                      isWithdrawal
                        ? 'border-[var(--et-error-border)] bg-[var(--et-error-bg)] text-[var(--et-error)]'
                        : 'border-[var(--et-success-border)] bg-[var(--et-success-bg)] text-[var(--et-success)]'
                    }`}
                  >
                    {isWithdrawal ? (
                      <ArrowUpRight className="h-4 w-4" />
                    ) : (
                      <ArrowDownLeft className="h-4 w-4" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge variant={isWithdrawal ? 'error' : 'success'}>
                        {isWithdrawal ? 'Withdrawal' : 'Contribution'}
                      </Badge>
                      <span className="text-xs text-[var(--et-muted)]">
                        {formatDisplayDate(tx.transactionDate)}
                      </span>
                    </div>
                    {tx.description && (
                      <p className="mt-1 text-xs text-[var(--et-text)] truncate">
                        {tx.description}
                      </p>
                    )}
                  </div>
                </div>

                <span
                  className={`text-sm font-bold tabular-nums shrink-0 ${
                    isWithdrawal ? 'text-[var(--et-error)]' : 'text-[var(--et-success)]'
                  }`}
                >
                  {isWithdrawal ? '-' : '+'}
                  {formatCurrency(tx.amount)}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </Dialog>
  )
}
