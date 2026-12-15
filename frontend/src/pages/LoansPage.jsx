import {
  CalendarClock,
  CheckCircle2,
  Edit3,
  History,
  Landmark,
  Plus,
  Trash2,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import LoanFormDialog from '../components/planning/LoanFormDialog'
import {
  EmiHistoryDialog,
  EmiPaymentDialog,
} from '../components/planning/LoanPaymentDialogs'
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
  createLoan,
  deleteLoan,
  fetchLoans,
  recordEmiPayment,
  updateLoan,
} from '../services/loanService'
import { formatCurrency, formatDisplayDate } from '../utils/ledger'

export default function LoansPage() {
  const [data, setData] = useState({
    items: [],
    totalCount: 0,
    totalOutstanding: 0,
    totalMonthlyEmiCommitment: 0,
    totalPaidAcrossLoans: 0,
    activeCount: 0,
    closedCount: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const [loanFormOpen, setLoanFormOpen] = useState(false)
  const [editingLoan, setEditingLoan] = useState(null)
  const [deletingLoan, setDeletingLoan] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const [payingLoan, setPayingLoan] = useState(null)
  const [historyLoan, setHistoryLoan] = useState(null)
  const [actionError, setActionError] = useState('')

  const loadLoans = useCallback(async () => {
    setIsLoading(true)
    setError('')
    try {
      const response = await fetchLoans()
      setData(response)
    } catch (err) {
      setError(extractApiError(err, 'Unable to load loans.').message)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    fetchLoans()
      .then((response) => {
        if (!active) return
        setData(response)
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setError(extractApiError(err, 'Unable to load loans.').message)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const activeLoans = useMemo(
    () => data.items.filter((l) => l.status === 'ACTIVE'),
    [data.items],
  )
  const closedLoans = useMemo(
    () => data.items.filter((l) => l.status === 'CLOSED'),
    [data.items],
  )

  const handleSaveLoan = async (payload) => {
    setActionError('')
    if (editingLoan) {
      await updateLoan(editingLoan.id, payload)
    } else {
      await createLoan(payload)
    }
    await loadLoans()
  }

  const handleDeleteLoan = async () => {
    if (!deletingLoan || isDeleting) return
    setIsDeleting(true)
    setActionError('')
    try {
      await deleteLoan(deletingLoan.id)
      setDeletingLoan(null)
      await loadLoans()
    } catch (err) {
      setActionError(extractApiError(err, 'Unable to delete loan.').message)
      setDeletingLoan(null)
    } finally {
      setIsDeleting(false)
    }
  }

  const handleConfirmEmiPayment = async (loanId, payload) => {
    await recordEmiPayment(loanId, payload)
    await loadLoans()
  }

  const renderLoanCard = (loan) => {
    const principal = Number(loan.principalAmount || 0)
    const outstanding = Number(loan.outstandingAmount || 0)
    const paidRatio =
      principal > 0 ? Math.min(100, Math.max(0, ((principal - outstanding) / principal) * 100)) : 0
    const isClosed = loan.status === 'CLOSED'

    return (
      <Card key={loan.id} className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-[var(--et-text)] break-words">{loan.loanName}</h3>
              <Badge variant={isClosed ? 'success' : 'sage'} dot>
                {loan.status}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-[var(--et-muted)]">
              {loan.interestRate}% p.a. · {loan.durationMonths} months · Started{' '}
              {formatDisplayDate(loan.startDate)}
            </p>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setHistoryLoan(loan)}
              aria-label={`View payment history for ${loan.loanName}`}
              title="Payment history"
              className="rounded-xl p-2 text-[var(--et-muted)] hover:bg-[var(--et-elevated)] hover:text-[var(--et-text)] transition-colors cursor-pointer"
            >
              <History className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingLoan(loan)
                setLoanFormOpen(true)
              }}
              aria-label={`Edit ${loan.loanName}`}
              className="rounded-xl p-2 text-[var(--et-muted)] hover:bg-[var(--et-elevated)] hover:text-[var(--et-text)] transition-colors cursor-pointer"
            >
              <Edit3 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setDeletingLoan(loan)}
              aria-label={`Delete ${loan.loanName}`}
              className="rounded-xl p-2 text-[var(--et-muted)] hover:bg-[var(--et-error-bg)] hover:text-[var(--et-error)] transition-colors cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-[var(--et-border)] bg-[var(--et-subtle)] p-3.5 text-xs">
          <div>
            <span className="text-[var(--et-muted)]">Outstanding</span>
            <p className="mt-0.5 text-sm font-bold tabular-nums text-[var(--et-text)]">
              {formatCurrency(loan.outstandingAmount)}
            </p>
          </div>
          <div>
            <span className="text-[var(--et-muted)]">Monthly EMI</span>
            <p className="mt-0.5 text-sm font-bold tabular-nums text-[var(--et-sage)]">
              {formatCurrency(loan.monthlyEmi)}
            </p>
          </div>
          <div>
            <span className="text-[var(--et-muted)]">Total Paid</span>
            <p className="mt-0.5 text-sm font-bold tabular-nums text-[var(--et-success)]">
              {formatCurrency(loan.totalPaid)}
            </p>
          </div>
          <div>
            <span className="text-[var(--et-muted)]">Remaining EMIs</span>
            <p className="mt-0.5 text-sm font-bold tabular-nums text-[var(--et-text)]">
              {loan.remainingInstallments} ({loan.paidInstallmentsCount} paid)
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--et-elevated)]">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isClosed ? 'bg-[var(--et-success)]' : 'bg-[var(--et-sage)]'
              }`}
              style={{ width: `${paidRatio}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--et-muted)]">
            <span>Principal: {formatCurrency(loan.principalAmount)}</span>
            {isClosed ? (
              <span className="inline-flex items-center gap-1 font-semibold text-[var(--et-success)]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Fully settled
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-medium text-[var(--et-text)]">
                <CalendarClock className="h-3.5 w-3.5 text-[var(--et-sage)]" />
                Next due: {loan.nextDueDate ? formatDisplayDate(loan.nextDueDate) : 'Not scheduled'}
              </span>
            )}
          </div>
        </div>

        {!isClosed && (
          <div className="pt-2 border-t border-[var(--et-border)] flex justify-end">
            <Button variant="primary" size="sm" onClick={() => setPayingLoan(loan)}>
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Record EMI Payment</span>
            </Button>
          </div>
        )}
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--et-sage)]">
            Repayment Schedule
          </p>
          <h1 className="font-display mt-1 text-3xl font-medium tracking-tight text-[var(--et-text)]">
            Loans &amp; EMI
          </h1>
          <p className="mt-1 text-sm text-[var(--et-muted)]">
            Monitor active obligations and record EMI payments only when explicitly confirmed.
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={() => {
            setEditingLoan(null)
            setLoanFormOpen(true)
          }}
        >
          <Plus className="h-4 w-4" />
          <span>Add Loan</span>
        </Button>
      </div>

      {/* Debt & Commitment Overview */}
      <Card variant="forest" className="p-6 sm:p-7">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#D4BCB1]">
              Total Outstanding Balance
            </p>
            <p className="mt-2 text-3xl font-bold tabular-nums text-[#F8EBDD]">
              {formatCurrency(data.totalOutstanding)}
            </p>
          </div>

          <div className="sm:border-l sm:border-[#713044]/60 sm:pl-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#D4BCB1]">
              Monthly EMI Commitment
            </p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-[#F3DFCC]">
              {formatCurrency(data.totalMonthlyEmiCommitment)}
            </p>
            <p className="mt-1 text-xs text-[#D4BCB1]">
              {data.activeCount} active {data.activeCount === 1 ? 'loan' : 'loans'}
            </p>
          </div>

          <div className="sm:border-l sm:border-[#713044]/60 sm:pl-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#D4BCB1]">
              Confirmed Payments Logged
            </p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-[#75B38E]">
              {formatCurrency(data.totalPaidAcrossLoans)}
            </p>
            <p className="mt-1 text-xs text-[#D4BCB1]">
              {data.closedCount} closed {data.closedCount === 1 ? 'loan' : 'loans'}
            </p>
          </div>
        </div>
      </Card>

      <AlertBanner type="error" message={actionError} />

      {/* Loan Sections */}
      {isLoading ? (
        <div className="space-y-4">
          <SkeletonBlock className="h-48 w-full" />
          <SkeletonBlock className="h-48 w-full" />
        </div>
      ) : error ? (
        <ErrorState title="Unable to load loans" message={error} onRetry={loadLoans} />
      ) : data.items.length === 0 ? (
        <EmptyState
          icon={Landmark}
          title="No loans or EMIs tracked"
          description="Add a loan to track remaining balance, monthly EMI commitment, due dates, and confirmed payments."
          actionLabel="Add Loan"
          onAction={() => {
            setEditingLoan(null)
            setLoanFormOpen(true)
          }}
        />
      ) : (
        <div className="space-y-8">
          {activeLoans.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--et-muted)]">
                Active Loans ({activeLoans.length})
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {activeLoans.map(renderLoanCard)}
              </div>
            </section>
          )}

          {closedLoans.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--et-success)]">
                Closed Loans ({closedLoans.length})
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {closedLoans.map(renderLoanCard)}
              </div>
            </section>
          )}
        </div>
      )}

      <LoanFormDialog
        key={loanFormOpen ? `loan-${editingLoan?.id || 'new'}` : 'closed'}
        isOpen={loanFormOpen}
        onClose={() => {
          setLoanFormOpen(false)
          setEditingLoan(null)
        }}
        loan={editingLoan}
        onSubmit={handleSaveLoan}
      />

      <EmiPaymentDialog
        key={payingLoan ? `pay-${payingLoan.id}` : 'closed'}
        isOpen={Boolean(payingLoan)}
        onClose={() => setPayingLoan(null)}
        loan={payingLoan}
        onConfirmPayment={handleConfirmEmiPayment}
      />

      <EmiHistoryDialog
        key={historyLoan ? `loan-hist-${historyLoan.id}` : 'closed'}
        isOpen={Boolean(historyLoan)}
        onClose={() => setHistoryLoan(null)}
        loan={historyLoan}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingLoan)}
        onClose={() => !isDeleting && setDeletingLoan(null)}
        onConfirm={handleDeleteLoan}
        title="Delete this loan?"
        description={
          deletingLoan
            ? `Delete "${deletingLoan.loanName}" and its EMI payment history permanently?`
            : ''
        }
        confirmLabel="Delete Loan"
        variant="danger"
        loading={isDeleting}
      />
    </div>
  )
}
