import { Calendar, CheckCircle2, FileText } from 'lucide-react'
import { useEffect, useState } from 'react'
import { extractApiError } from '../../services/api'
import { fetchEmiPayments } from '../../services/loanService'
import { formatCurrency, formatDisplayDate, getCurrencyIcon, getTodayIsoDate } from '../../utils/ledger'
import {
  AlertBanner,
  Badge,
  Button,
  ConfirmDialog,
  Dialog,
  EmptyState,
  ErrorState,
  Input,
  SkeletonBlock,
} from '../ui'

function getSuggestedAmount(loan) {
  if (!loan) return ''
  const emi = Number(loan.monthlyEmi ?? 0)
  const outstanding = Number(loan.outstandingAmount ?? 0)
  const suggested = outstanding > 0 && emi > outstanding ? outstanding : emi
  return suggested > 0 ? suggested.toFixed(2) : ''
}

export function EmiPaymentDialog({ isOpen, onClose, loan, onConfirmPayment }) {
  const [amountPaid, setAmountPaid] = useState(() => getSuggestedAmount(loan))
  const [paymentDate, setPaymentDate] = useState(() => getTodayIsoDate())
  const [notes, setNotes] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const CurrencyIcon = getCurrencyIcon()

  const validate = () => {
    const errors = {}
    const parsed = Number(amountPaid)
    if (!amountPaid || Number.isNaN(parsed) || parsed <= 0) {
      errors.amountPaid = 'Enter a payment amount greater than zero.'
    }
    if (!paymentDate) {
      errors.paymentDate = 'Payment date is required.'
    }
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleReviewSubmit = (e) => {
    e.preventDefault()
    setFormError('')
    if (!validate()) return
    setConfirmOpen(true)
  }

  const handleExecuteConfirmedPayment = async () => {
    if (isSubmitting || !loan) return
    setIsSubmitting(true)
    setFormError('')
    try {
      await onConfirmPayment(loan.id, {
        amountPaid: Number(Number(amountPaid).toFixed(2)),
        paymentDate,
        notes: notes.trim() || null,
      })
      setConfirmOpen(false)
      onClose()
    } catch (error) {
      setConfirmOpen(false)
      const parsed = extractApiError(error, 'Unable to record EMI payment.')
      if (Object.keys(parsed.validationErrors).length > 0) {
        setFieldErrors(parsed.validationErrors)
      }
      setFormError(parsed.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const outstanding = Number(loan?.outstandingAmount ?? 0)
  const projectedRemaining = Math.max(0, outstanding - Number(amountPaid || 0))

  return (
    <>
      <Dialog
        isOpen={isOpen}
        onClose={() => !isSubmitting && onClose()}
        title="Record EMI Payment"
        description={
          loan
            ? `${loan.loanName} · Outstanding: ${formatCurrency(outstanding)}`
            : ''
        }
      >
        <form onSubmit={handleReviewSubmit} className="space-y-4" noValidate>
          <AlertBanner type="error" message={formError} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="emi-amount"
              name="amountPaid"
              label="Payment Amount"
              type="number"
              step="0.01"
              min="0.01"
              value={amountPaid}
              onChange={(e) => {
                setAmountPaid(e.target.value)
                setFieldErrors((p) => ({ ...p, amountPaid: '' }))
              }}
              icon={CurrencyIcon}
              error={fieldErrors.amountPaid}
              disabled={isSubmitting}
              required
            />

            <Input
              id="emi-date"
              name="paymentDate"
              label="Payment Date"
              type="date"
              value={paymentDate}
              onChange={(e) => {
                setPaymentDate(e.target.value)
                setFieldErrors((p) => ({ ...p, paymentDate: '' }))
              }}
              icon={Calendar}
              error={fieldErrors.paymentDate}
              disabled={isSubmitting}
              required
            />
          </div>

          <Input
            id="emi-notes"
            name="notes"
            label="Notes (optional)"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., December installment via UPI"
            icon={FileText}
            disabled={isSubmitting}
          />

          <div className="rounded-xl border border-[var(--et-border)] bg-[var(--et-subtle)] px-3.5 py-2.5 text-xs text-[var(--et-muted)] flex items-center justify-between">
            <span>Projected balance after payment</span>
            <span className="font-semibold tabular-nums text-[var(--et-text)]">
              {formatCurrency(projectedRemaining)}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[var(--et-border)]">
            <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={isSubmitting}>
              Review &amp; Confirm
            </Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => !isSubmitting && setConfirmOpen(false)}
        onConfirm={handleExecuteConfirmedPayment}
        title="Confirm EMI Payment"
        description={`Record an EMI payment of ${formatCurrency(amountPaid)} for "${loan?.loanName}" on ${formatDisplayDate(paymentDate)}? Outstanding balance will update to ${formatCurrency(projectedRemaining)}.`}
        confirmLabel="Confirm & Record Payment"
        variant="primary"
        loading={isSubmitting}
      />
    </>
  )
}

export function EmiHistoryDialog({ isOpen, onClose, loan }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isOpen || !loan?.id) return undefined
    let active = true
    fetchEmiPayments(loan.id)
      .then((res) => {
        if (!active) return
        setItems(res)
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setError(extractApiError(err, 'Unable to load payment history.').message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [isOpen, loan?.id])

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={loan ? `${loan.loanName} — Payment History` : 'EMI Payment History'}
      description="All confirmed EMI installments recorded for this loan."
      maxWidth="max-w-lg"
    >
      {loading ? (
        <div className="space-y-2.5">
          <SkeletonBlock className="h-14 w-full" />
          <SkeletonBlock className="h-14 w-full" />
        </div>
      ) : error ? (
        <ErrorState title="Failed to load payment history" message={error} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No EMI payments recorded yet"
          description="Use Record EMI Payment when you make an installment so your balance updates accurately."
        />
      ) : (
        <div className="max-h-80 overflow-y-auto space-y-2.5 pr-1">
          {items.map((payment) => (
            <div
              key={payment.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-[var(--et-border)] bg-[var(--et-subtle)] px-3.5 py-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Badge variant="success">{payment.paymentStatus}</Badge>
                  <span className="text-xs text-[var(--et-muted)]">
                    {formatDisplayDate(payment.paymentDate)}
                  </span>
                </div>
                {payment.notes && (
                  <p className="mt-1 text-xs text-[var(--et-text)] truncate">{payment.notes}</p>
                )}
              </div>

              <span className="text-sm font-bold tabular-nums text-[var(--et-text)] shrink-0">
                {formatCurrency(payment.amountPaid)}
              </span>
            </div>
          ))}
        </div>
      )}
    </Dialog>
  )
}
