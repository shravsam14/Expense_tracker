import {
  Calendar,
  CalendarRange,
  Coins,
  FileText,
  Layers,
  Lock,
  Tag,
  Users,
} from 'lucide-react'
import { createElement, useEffect, useMemo, useRef, useState } from 'react'
import { extractApiError } from '../../services/api'
import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_ICONS,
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

function computeDefaultEndDate(startDate, period) {
  if (!startDate) return ''
  const [y, m, d] = startDate.split('-').map(Number)
  if (!y || !m || !d) return ''
  const date = new Date(y, m - 1, d)
  if (period === 'WEEKLY') {
    date.setDate(date.getDate() + 6)
  } else {
    date.setMonth(date.getMonth() + 1)
    date.setDate(date.getDate() - 1)
  }
  const yy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `${yy}-${mm}-${dd}`
}

function buildInitialState(budget) {
  if (budget) {
    return {
      name: budget.name || '',
      amountLimit: String(budget.amountLimit ?? ''),
      period: budget.period || 'MONTHLY',
      category: budget.category || '',
      startDate: budget.startDate || getTodayIsoDate(),
      endDate:
        budget.endDate ||
        computeDefaultEndDate(budget.startDate || getTodayIsoDate(), budget.period || 'MONTHLY'),
      shared: Boolean(budget.shared),
    }
  }
  const today = getTodayIsoDate()
  return {
    name: '',
    amountLimit: '',
    period: 'MONTHLY',
    category: '',
    startDate: today,
    endDate: computeDefaultEndDate(today, 'MONTHLY'),
    shared: false,
  }
}

const PERIOD_OPTIONS = [
  { value: 'MONTHLY', label: 'Monthly', icon: CalendarRange },
  { value: 'WEEKLY', label: 'Weekly', icon: Calendar },
]

export default function BudgetFormDialog({ isOpen, onClose, budget = null, onSubmit }) {
  const [formData, setFormData] = useState(() => buildInitialState(budget))
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saveSuccess, setSaveSuccess] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const closeTimerRef = useRef(null)
  const isEditing = Boolean(budget?.id)
  const initialBudgetCategory = budget?.category

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current)
      }
    }
  }, [])

  const scopeOptions = useMemo(() => {
    const categories = [...EXPENSE_CATEGORIES]
    if (
      typeof initialBudgetCategory === 'string' &&
      initialBudgetCategory.trim() &&
      !categories.includes(initialBudgetCategory.trim())
    ) {
      categories.push(initialBudgetCategory.trim())
    }
    return [
      { value: '', label: 'Overall Budget (All Categories)', icon: Layers },
      ...categories.map((cat) => ({
        value: cat,
        label: cat,
        icon: EXPENSE_CATEGORY_ICONS[cat] || Tag,
      })),
    ]
  }, [initialBudgetCategory])

  const clearFieldError = (field) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }))
    }
    if (formError) setFormError('')
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData((prev) => {
      const next = { ...prev, [name]: type === 'checkbox' ? checked : value }
      if (!isEditing && (name === 'period' || name === 'startDate')) {
        next.endDate = computeDefaultEndDate(next.startDate, next.period)
      }
      return next
    })
    clearFieldError(name)
  }

  const handleSelectPeriod = (nextPeriod) => {
    setFormData((prev) => {
      const next = { ...prev, period: nextPeriod }
      if (!isEditing) {
        next.endDate = computeDefaultEndDate(next.startDate, nextPeriod)
      }
      return next
    })
    clearFieldError('period')
  }

  const handleAdjustLimit = (delta) => {
    if (isSubmitting) return
    const parsed = Number(formData.amountLimit || 0)
    const base = Number.isNaN(parsed) || parsed < 0 ? 0 : parsed
    const next = Math.max(0, Number((base + delta).toFixed(2)))
    setFormData((prev) => ({ ...prev, amountLimit: String(next) }))
    clearFieldError('amountLimit')
  }

  const validate = () => {
    const errors = {}
    if (!formData.name.trim()) {
      errors.name = 'Budget name is required.'
    }
    const parsedLimit = Number(formData.amountLimit)
    if (!formData.amountLimit || Number.isNaN(parsedLimit) || parsedLimit <= 0) {
      errors.amountLimit = 'Enter a budget limit greater than zero.'
    }
    if (!formData.startDate) {
      errors.startDate = 'Start date is required.'
    }
    if (!formData.endDate) {
      errors.endDate = 'End date is required.'
    } else if (formData.startDate && formData.endDate < formData.startDate) {
      errors.endDate = 'End date cannot be before start date.'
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
        name: formData.name.trim(),
        amountLimit: Number(Number(formData.amountLimit).toFixed(2)),
        period: formData.period,
        category: formData.category || null,
        startDate: formData.startDate,
        endDate: formData.endDate,
        shared: Boolean(formData.shared),
      })
      setSaveSuccess(isEditing ? 'Budget updated.' : 'Budget created.')
      closeTimerRef.current = window.setTimeout(() => {
        onClose()
      }, 260)
    } catch (error) {
      const parsed = extractApiError(error, 'Unable to save budget.')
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
      title={isEditing ? 'Edit Budget' : 'Create Budget'}
      subtitle="Plan your spending with confidence."
      iconNode={
        <span className="relative flex items-center justify-center">
          <Calendar className="h-4.5 w-4.5 -translate-x-0.5 -translate-y-0.5" strokeWidth={2} />
          <Coins className="h-3.5 w-3.5 absolute -bottom-1 -right-1 text-[#F8EBDD]" strokeWidth={2.2} />
        </span>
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

        {/* Budget Name */}
        <Input
          id="budget-name"
          name="name"
          label="Budget Name"
          type="text"
          value={formData.name}
          onChange={handleChange}
          placeholder="e.g., Monthly Household Cap or Groceries"
          icon={FileText}
          error={fieldErrors.name}
          disabled={isSubmitting}
          required
          autoFocus
        />

        {/* Spending Limit & Period Side-by-Side */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
          <AmountStepperInput
            id="budget-limit"
            name="amountLimit"
            label="Spending Limit"
            value={formData.amountLimit}
            onChange={handleChange}
            onStep={handleAdjustLimit}
            currencyIcon={currencyIconNode}
            error={fieldErrors.amountLimit}
            disabled={isSubmitting}
            required
          />

          <SearchableDropdown
            id="budget-period"
            label="Period"
            value={formData.period}
            onSelect={handleSelectPeriod}
            options={PERIOD_OPTIONS}
            fallbackIcon={Layers}
            searchable={false}
            error={fieldErrors.period}
            disabled={isSubmitting}
            required
          />
        </div>

        {/* Full-Width Scope / Category Searchable Dropdown */}
        <SearchableDropdown
          id="budget-category"
          label="Scope / Category"
          value={formData.category}
          onSelect={(val) => {
            setFormData((prev) => ({ ...prev, category: val }))
            clearFieldError('category')
          }}
          options={scopeOptions}
          fallbackIcon={Tag}
          searchable
          searchPlaceholder="Search expense categories..."
          hint="Leave as Overall Budget to track spending across all categories."
          error={fieldErrors.category}
          disabled={isSubmitting}
        />

        {/* Start Date & End Date Side-by-Side */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
          <Input
            id="budget-start-date"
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
            id="budget-end-date"
            name="endDate"
            label="End Date"
            type="date"
            value={formData.endDate}
            onChange={handleChange}
            icon={Calendar}
            error={fieldErrors.endDate}
            disabled={isSubmitting}
            required
          />
        </div>

        {/* Family Budget Visibility Toggle */}
        <label
          htmlFor="budget-shared-toggle"
          className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors cursor-pointer select-none ${
            formData.shared
              ? 'border-[#D8B58A]/70 bg-[var(--et-sage-soft)]'
              : 'border-[var(--et-border)] bg-[var(--et-subtle)] hover:border-[var(--et-sage)]/45'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                formData.shared
                  ? 'bg-[#4A1021] text-[#D8B58A]'
                  : 'bg-[var(--et-surface)] text-[var(--et-muted)] border border-[var(--et-border)]'
              }`}
            >
              {formData.shared ? (
                <Users className="h-3.5 w-3.5" />
              ) : (
                <Lock className="h-3.5 w-3.5" />
              )}
            </span>
            <p className="text-xs text-[var(--et-muted)] leading-snug">
              <strong className="text-[var(--et-text)]">Share budget visibility with family</strong>{' '}
              — {formData.shared ? 'visible to active family workspace members.' : 'unchecked budgets remain private.'}
            </p>
          </div>

          <div className="relative inline-flex items-center shrink-0">
            <input
              id="budget-shared-toggle"
              type="checkbox"
              name="shared"
              checked={formData.shared}
              onChange={handleChange}
              disabled={isSubmitting}
              className="sr-only peer"
            />
            <span
              aria-hidden="true"
              className={`h-5.5 w-10 rounded-full transition-colors duration-200 flex items-center px-0.5 ${
                formData.shared
                  ? 'bg-[#4A1021] border border-[#D8B58A]'
                  : 'bg-[var(--et-surface)] border border-[var(--et-border-strong)]'
              }`}
            >
              <span
                className={`h-4 w-4 rounded-full transition-transform duration-200 ${
                  formData.shared
                    ? 'translate-x-4.5 bg-[#D8B58A]'
                    : 'translate-x-0 bg-[var(--et-muted)]'
                }`}
              />
            </span>
          </div>
        </label>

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
            idleLabel={isEditing ? 'Save Budget' : 'Create Budget'}
            loadingLabel={isEditing ? 'Saving...' : 'Creating...'}
          />
        </div>
      </form>
    </ComposerModal>
  )
}
