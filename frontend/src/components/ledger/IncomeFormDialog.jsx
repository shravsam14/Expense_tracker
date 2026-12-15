import { ArrowDownLeft, Building2, Calendar, FileText, Tag } from 'lucide-react'
import { createElement, useEffect, useMemo, useRef, useState } from 'react'
import { extractApiError } from '../../services/api'
import {
  INCOME_CATEGORIES,
  INCOME_CATEGORY_ICONS,
  getCurrencyIcon,
  getTodayIsoDate,
} from '../../utils/ledger'
import {
  AmountStepperInput,
  ChampagneSubmitButton,
  ComposerModal,
  SearchableDropdown,
} from '../common/ComposerModal'
import { AlertBanner, Button, Input } from '../ui'

function buildInitialState(income) {
  if (income) {
    return {
      amount: String(income.amount ?? ''),
      category: income.category || 'Salary',
      description: income.description || '',
      incomeDate: income.incomeDate || getTodayIsoDate(),
      sourceName: income.sourceName || '',
    }
  }
  return {
    amount: '',
    category: 'Salary',
    description: '',
    incomeDate: getTodayIsoDate(),
    sourceName: '',
  }
}

export default function IncomeFormDialog({ isOpen, onClose, income = null, onSubmit }) {
  const [formData, setFormData] = useState(() => buildInitialState(income))
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saveSuccess, setSaveSuccess] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const closeTimerRef = useRef(null)
  const isEditing = Boolean(income?.id)
  const initialIncomeCategory = income?.category

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current)
      }
    }
  }, [])

  const categoryOptions = useMemo(() => {
    const list = [...INCOME_CATEGORIES]
    if (
      typeof initialIncomeCategory === 'string' &&
      initialIncomeCategory.trim() &&
      !list.includes(initialIncomeCategory.trim())
    ) {
      list.push(initialIncomeCategory.trim())
    }
    return list.map((cat) => ({
      value: cat,
      label: cat,
      icon: INCOME_CATEGORY_ICONS[cat] || Tag,
    }))
  }, [initialIncomeCategory])

  const clearFieldError = (field) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }))
    }
    if (formError) setFormError('')
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    clearFieldError(name)
  }

  const handleAdjustAmount = (delta) => {
    if (isSubmitting) return
    const parsed = Number(formData.amount || 0)
    const base = Number.isNaN(parsed) || parsed < 0 ? 0 : parsed
    const next = Math.max(0, Number((base + delta).toFixed(2)))
    setFormData((prev) => ({ ...prev, amount: String(next) }))
    clearFieldError('amount')
  }

  const validate = () => {
    const errors = {}
    const parsedAmount = Number(formData.amount)
    if (!formData.amount || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      errors.amount = 'Enter a valid amount greater than zero.'
    }
    if (!formData.category) {
      errors.category = 'Select an income category.'
    }
    if (!formData.description.trim()) {
      errors.description = 'Description is required.'
    } else if (formData.description.trim().length > 255) {
      errors.description = 'Description must not exceed 255 characters.'
    }
    if (!formData.incomeDate) {
      errors.incomeDate = 'Income date is required.'
    }
    if (formData.sourceName && formData.sourceName.trim().length > 100) {
      errors.sourceName = 'Source name must not exceed 100 characters.'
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
      await onSubmit({
        amount: Number(Number(formData.amount).toFixed(2)),
        category: formData.category,
        description: formData.description.trim(),
        incomeDate: formData.incomeDate,
        sourceName: formData.sourceName.trim() || null,
      })
      setSaveSuccess(isEditing ? 'Income updated in ledger.' : 'Income added to ledger.')
      closeTimerRef.current = window.setTimeout(() => {
        onClose()
      }, 260)
    } catch (error) {
      const parsed = extractApiError(error, 'Unable to save income record. Please try again.')
      if (Object.keys(parsed.validationErrors).length > 0) {
        setFieldErrors(parsed.validationErrors)
      }
      setFormError(parsed.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const currencyIconNode = createElement(getCurrencyIcon(), {
    className: 'h-4 w-4',
  })

  return (
    <ComposerModal
      isOpen={isOpen}
      onClose={() => !isSubmitting && onClose()}
      title={isEditing ? 'Edit Income' : 'Record Income'}
      subtitle={
        isEditing
          ? 'Update the income entry in your ledger.'
          : 'Log a new incoming payment or earnings entry.'
      }
      iconNode={<ArrowDownLeft className="h-5 w-5" strokeWidth={2.1} />}
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
        {(formError || saveSuccess) && (
          <div>
            <AlertBanner type="error" message={formError} />
            <AlertBanner type="success" message={saveSuccess} />
          </div>
        )}

        {/* Amount & Income Date Side-by-Side */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
          <AmountStepperInput
            id="income-amount"
            name="amount"
            label="Amount"
            value={formData.amount}
            onChange={handleChange}
            onStep={handleAdjustAmount}
            currencyIcon={currencyIconNode}
            error={fieldErrors.amount}
            disabled={isSubmitting}
            required
            autoFocus
          />

          <Input
            id="income-date"
            name="incomeDate"
            label="Income Date"
            type="date"
            value={formData.incomeDate}
            onChange={handleChange}
            icon={Calendar}
            error={fieldErrors.incomeDate}
            disabled={isSubmitting}
            required
          />
        </div>

        {/* Full-Width Searchable Category Dropdown */}
        <SearchableDropdown
          id="income-category"
          label="Category"
          value={formData.category}
          onSelect={(val) => {
            setFormData((prev) => ({ ...prev, category: val }))
            clearFieldError('category')
          }}
          options={categoryOptions}
          fallbackIcon={Tag}
          searchable
          searchPlaceholder="Search income categories..."
          error={fieldErrors.category}
          disabled={isSubmitting}
          required
        />

        {/* Full-Width Description */}
        <Input
          id="income-description"
          name="description"
          label="Description"
          type="text"
          value={formData.description}
          onChange={handleChange}
          placeholder="e.g., Monthly salary payout or consulting fee"
          icon={FileText}
          error={fieldErrors.description}
          disabled={isSubmitting}
          required
        />

        {/* Full-Width Optional Source Name */}
        <Input
          id="income-source"
          name="sourceName"
          label="Source Name (optional)"
          type="text"
          value={formData.sourceName}
          onChange={handleChange}
          placeholder="e.g., Acme Corp or Freelance Client"
          icon={Building2}
          error={fieldErrors.sourceName}
          disabled={isSubmitting}
        />

        {/* Footer Actions */}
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
            idleLabel={isEditing ? 'Save Changes' : 'Add Income'}
            loadingLabel={isEditing ? 'Saving...' : 'Adding...'}
          />
        </div>
      </form>
    </ComposerModal>
  )
}
