import { Calculator, Calendar, Landmark, Percent } from 'lucide-react'
import { useState } from 'react'
import { extractApiError } from '../../services/api'
import { getCurrencyIcon, getTodayIsoDate } from '../../utils/ledger'
import { AlertBanner, Button, Dialog, Input, Select } from '../ui'

function addOneMonth(isoDate) {
  if (!isoDate) return ''
  const [y, m, d] = isoDate.split('-').map(Number)
  if (!y || !m || !d) return ''
  const dt = new Date(y, m - 1, d)
  dt.setMonth(dt.getMonth() + 1)
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
}

function buildInitialState(loan) {
  if (loan) {
    return {
      loanName: loan.loanName || '',
      principalAmount: String(loan.principalAmount ?? ''),
      outstandingAmount: String(loan.outstandingAmount ?? ''),
      interestRate: String(loan.interestRate ?? ''),
      durationMonths: String(loan.durationMonths ?? ''),
      monthlyEmi: String(loan.monthlyEmi ?? ''),
      startDate: loan.startDate || getTodayIsoDate(),
      nextDueDate: loan.nextDueDate || '',
      status: loan.status || 'ACTIVE',
    }
  }
  const today = getTodayIsoDate()
  return {
    loanName: '',
    principalAmount: '',
    outstandingAmount: '',
    interestRate: '8.50',
    durationMonths: '12',
    monthlyEmi: '',
    startDate: today,
    nextDueDate: addOneMonth(today),
    status: 'ACTIVE',
  }
}

export default function LoanFormDialog({ isOpen, onClose, loan = null, onSubmit }) {
  const [formData, setFormData] = useState(() => buildInitialState(loan))
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isEditing = Boolean(loan?.id)
  const CurrencyIcon = getCurrencyIcon()

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => {
      const next = { ...prev, [name]: value }
      if (!isEditing && name === 'principalAmount' && prev.outstandingAmount === prev.principalAmount) {
        next.outstandingAmount = value
      }
      if (!isEditing && name === 'startDate') {
        next.nextDueDate = addOneMonth(value)
      }
      return next
    })
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }))
    }
    if (formError) setFormError('')
  }

  const handleCalculateEmi = () => {
    const p = Number(formData.principalAmount)
    const annualRate = Number(formData.interestRate)
    const n = Number(formData.durationMonths)
    if (!p || p <= 0 || !n || n < 1 || Number.isNaN(annualRate) || annualRate < 0) {
      return
    }
    let emi
    if (annualRate === 0) {
      emi = p / n
    } else {
      const r = annualRate / 12 / 100
      const factor = Math.pow(1 + r, n)
      emi = (p * r * factor) / (factor - 1)
    }
    setFormData((prev) => ({ ...prev, monthlyEmi: emi.toFixed(2) }))
    setFieldErrors((prev) => ({ ...prev, monthlyEmi: '' }))
  }

  const validate = () => {
    const errors = {}
    if (!formData.loanName.trim()) {
      errors.loanName = 'Loan name is required.'
    }
    const principal = Number(formData.principalAmount)
    if (!formData.principalAmount || Number.isNaN(principal) || principal <= 0) {
      errors.principalAmount = 'Enter a principal amount greater than zero.'
    }
    if (formData.outstandingAmount !== '') {
      const out = Number(formData.outstandingAmount)
      if (Number.isNaN(out) || out < 0) {
        errors.outstandingAmount = 'Outstanding amount cannot be negative.'
      }
    }
    const rate = Number(formData.interestRate)
    if (formData.interestRate === '' || Number.isNaN(rate) || rate < 0 || rate > 100) {
      errors.interestRate = 'Interest rate must be between 0 and 100%.'
    }
    const months = Number(formData.durationMonths)
    if (!formData.durationMonths || Number.isNaN(months) || months < 1) {
      errors.durationMonths = 'Duration must be at least 1 month.'
    }
    const emi = Number(formData.monthlyEmi)
    if (!formData.monthlyEmi || Number.isNaN(emi) || emi <= 0) {
      errors.monthlyEmi = 'Enter a monthly EMI greater than zero.'
    }
    if (!formData.startDate) {
      errors.startDate = 'Start date is required.'
    }
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (isSubmitting) return
    setFormError('')
    if (!validate()) return

    setIsSubmitting(true)
    try {
      const principal = Number(Number(formData.principalAmount).toFixed(2))
      const outstanding =
        formData.outstandingAmount === ''
          ? principal
          : Number(Number(formData.outstandingAmount).toFixed(2))

      await onSubmit({
        loanName: formData.loanName.trim(),
        principalAmount: principal,
        outstandingAmount: outstanding,
        interestRate: Number(Number(formData.interestRate).toFixed(2)),
        durationMonths: parseInt(formData.durationMonths, 10),
        monthlyEmi: Number(Number(formData.monthlyEmi).toFixed(2)),
        startDate: formData.startDate,
        nextDueDate: formData.status === 'CLOSED' ? null : formData.nextDueDate || null,
        status: isEditing ? formData.status : 'ACTIVE',
      })
      onClose()
    } catch (error) {
      const parsed = extractApiError(error, 'Unable to save loan details.')
      if (Object.keys(parsed.validationErrors).length > 0) {
        setFieldErrors(parsed.validationErrors)
      }
      setFormError(parsed.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog
      isOpen={isOpen}
      onClose={() => !isSubmitting && onClose()}
      title={isEditing ? 'Edit Loan' : 'Add Loan / EMI'}
      description="Track principal, interest, monthly EMI, and due schedule. Payments are only recorded when confirmed by you."
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <AlertBanner type="error" message={formError} />

        <Input
          id="loan-name"
          name="loanName"
          label="Loan Name"
          type="text"
          value={formData.loanName}
          onChange={handleChange}
          placeholder="e.g., Education Loan or Home Loan"
          icon={Landmark}
          error={fieldErrors.loanName}
          disabled={isSubmitting}
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            id="loan-principal"
            name="principalAmount"
            label="Principal Amount"
            type="number"
            step="0.01"
            min="0.01"
            value={formData.principalAmount}
            onChange={handleChange}
            placeholder="0.00"
            icon={CurrencyIcon}
            error={fieldErrors.principalAmount}
            disabled={isSubmitting}
            required
          />

          <Input
            id="loan-outstanding"
            name="outstandingAmount"
            label="Outstanding Amount"
            type="number"
            step="0.01"
            min="0.00"
            value={formData.outstandingAmount}
            onChange={handleChange}
            placeholder="Defaults to principal"
            icon={CurrencyIcon}
            error={fieldErrors.outstandingAmount}
            disabled={isSubmitting}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            id="loan-rate"
            name="interestRate"
            label="Interest (% p.a.)"
            type="number"
            step="0.01"
            min="0"
            max="100"
            value={formData.interestRate}
            onChange={handleChange}
            icon={Percent}
            error={fieldErrors.interestRate}
            disabled={isSubmitting}
            required
          />

          <Input
            id="loan-duration"
            name="durationMonths"
            label="Duration (months)"
            type="number"
            min="1"
            value={formData.durationMonths}
            onChange={handleChange}
            error={fieldErrors.durationMonths}
            disabled={isSubmitting}
            required
          />

          <div className="space-y-1.5">
            <Input
              id="loan-emi"
              name="monthlyEmi"
              label="Monthly EMI"
              type="number"
              step="0.01"
              min="0.01"
              value={formData.monthlyEmi}
              onChange={handleChange}
              placeholder="0.00"
              icon={CurrencyIcon}
              error={fieldErrors.monthlyEmi}
              disabled={isSubmitting}
              required
            />
            <button
              type="button"
              onClick={handleCalculateEmi}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--et-sage)] hover:text-[var(--et-sage-hover)] cursor-pointer"
            >
              <Calculator className="h-3 w-3" />
              <span>Estimate EMI from principal &amp; rate</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            id="loan-start-date"
            name="startDate"
            label="Start Date"
            type="date"
            value={formData.startDate}
            onChange={handleChange}
            icon={Calendar}
            error={fieldErrors.startDate}
            disabled={isSubmitting}
            required
          />

          <Input
            id="loan-next-due"
            name="nextDueDate"
            label="Next Due Date"
            type="date"
            value={formData.nextDueDate}
            onChange={handleChange}
            icon={Calendar}
            error={fieldErrors.nextDueDate}
            disabled={isSubmitting || formData.status === 'CLOSED'}
          />
        </div>

        {isEditing && (
          <Select
            id="loan-status"
            name="status"
            label="Loan Status"
            value={formData.status}
            onChange={handleChange}
            placeholder=""
            options={[
              { value: 'ACTIVE', label: 'Active' },
              { value: 'CLOSED', label: 'Closed' },
            ]}
            disabled={isSubmitting}
          />
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[var(--et-border)]">
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" loading={isSubmitting}>
            {isEditing ? 'Save Loan' : 'Add Loan'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
