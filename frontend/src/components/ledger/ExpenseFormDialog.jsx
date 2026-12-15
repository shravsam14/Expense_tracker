import { motion } from 'framer-motion'
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Check,
  CreditCard,
  FileText,
  Lock,
  Search,
  Sparkles,
  Tag,
  User,
  Users,
  X,
} from 'lucide-react'
import { createElement, useEffect, useMemo, useRef, useState } from 'react'
import { extractApiError } from '../../services/api'
import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_ICONS,
  PAYMENT_METHOD_ICONS,
  PAYMENT_METHODS,
  getCurrencyIcon,
  getTodayIsoDate,
} from '../../utils/ledger'
import { AlertBanner, Button, Dialog, Input } from '../ui'

function buildInitialState(expense) {
  if (expense) {
    return {
      amount: String(expense.amount ?? ''),
      category: expense.category || 'Food',
      description: expense.description || '',
      transactionDate: expense.transactionDate || getTodayIsoDate(),
      paymentMethod: expense.paymentMethod || 'UPI',
      personName: expense.personName || '',
      shared: Boolean(expense.shared),
    }
  }
  return {
    amount: '',
    category: 'Food',
    description: '',
    transactionDate: getTodayIsoDate(),
    paymentMethod: 'UPI',
    personName: '',
    shared: false,
  }
}

export default function ExpenseFormDialog({
  isOpen,
  onClose,
  expense = null,
  onSubmit,
  extraCategories = [],
}) {
  const [formData, setFormData] = useState(() => buildInitialState(expense))
  const [categoryQuery, setCategoryQuery] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saveSuccess, setSaveSuccess] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const closeTimerRef = useRef(null)
  const isEditing = Boolean(expense?.id)
  const initialExpenseCategory = expense?.category

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current)
      }
    }
  }, [])

  const allCategories = useMemo(() => {
    const set = new Set(EXPENSE_CATEGORIES)
    for (const extra of extraCategories || []) {
      if (typeof extra === 'string' && extra.trim()) {
        set.add(extra.trim())
      }
    }
    if (typeof initialExpenseCategory === 'string' && initialExpenseCategory.trim()) {
      set.add(initialExpenseCategory.trim())
    }
    return Array.from(set)
  }, [extraCategories, initialExpenseCategory])

  const filteredCategories = useMemo(() => {
    const q = categoryQuery.trim().toLowerCase()
    if (!q) return allCategories
    return allCategories.filter((cat) => cat.toLowerCase().includes(q))
  }, [allCategories, categoryQuery])

  const clearFieldError = (field) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }))
    }
    if (formError) setFormError('')
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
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

  const handleSelectCategory = (categoryName) => {
    if (isSubmitting) return
    setFormData((prev) => ({ ...prev, category: categoryName }))
    clearFieldError('category')
  }

  const handleSelectPaymentMethod = (methodName) => {
    if (isSubmitting) return
    setFormData((prev) => ({ ...prev, paymentMethod: methodName }))
    clearFieldError('paymentMethod')
  }

  const validate = () => {
    const errors = {}
    const parsedAmount = Number(formData.amount)
    if (!formData.amount || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      errors.amount = 'Enter a valid amount greater than zero.'
    }
    if (!formData.category) {
      errors.category = 'Select an expense category.'
    }
    if (!formData.description.trim()) {
      errors.description = 'Description is required.'
    } else if (formData.description.trim().length > 255) {
      errors.description = 'Description must not exceed 255 characters.'
    }
    if (!formData.transactionDate) {
      errors.transactionDate = 'Transaction date is required.'
    }
    if (!formData.paymentMethod) {
      errors.paymentMethod = 'Select a payment method.'
    }
    if (formData.personName && formData.personName.trim().length > 100) {
      errors.personName = 'Person / merchant name must not exceed 100 characters.'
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
        transactionDate: formData.transactionDate,
        paymentMethod: formData.paymentMethod,
        personName: formData.personName.trim() || null,
        shared: Boolean(formData.shared),
      })
      setSaveSuccess(isEditing ? 'Expense changes saved.' : 'Expense added to ledger.')
      closeTimerRef.current = window.setTimeout(() => {
        onClose()
      }, 280)
    } catch (error) {
      const parsed = extractApiError(error, 'Unable to save expense. Please try again.')
      if (Object.keys(parsed.validationErrors).length > 0) {
        setFieldErrors(parsed.validationErrors)
      }
      setFormError(parsed.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const selectedCategoryBadgeIcon = createElement(
    EXPENSE_CATEGORY_ICONS[formData.category] || Tag,
    { className: 'h-3 w-3' },
  )
  const currencyHeroIcon = createElement(getCurrencyIcon(), {
    className: 'h-4.5 w-4.5',
    strokeWidth: 2.2,
  })

  return (
    <Dialog
      isOpen={isOpen}
      onClose={() => !isSubmitting && onClose()}
      title={isEditing ? 'Edit Expense' : 'Record Expense'}
      description={
        isEditing
          ? 'Update the expense entry in your ledger.'
          : 'Enter amount, choose a category, and save in seconds.'
      }
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-2.5" noValidate>
        {(formError || saveSuccess) && (
          <div>
            <AlertBanner type="error" message={formError} />
            <AlertBanner type="success" message={saveSuccess} />
          </div>
        )}

        {/* 1. Compact Amount-First Hero Composer */}
        <div
          className={`rounded-2xl border px-3.5 py-2 transition-all ${
            fieldErrors.amount
              ? 'border-[var(--et-error)] bg-[var(--et-error-bg)]/40'
              : 'border-[#B99768]/45 bg-gradient-to-r from-[#4A1021]/95 via-[#310812] to-[#260710] shadow-[0_10px_24px_-12px_rgba(38,7,16,0.55)] focus-within:border-[#D8B58A] focus-within:ring-2 focus-within:ring-[#D8B58A]/30'
          }`}
        >
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#D8B58A]/35 bg-[#260710]/75 text-[#D8B58A]"
              >
                {currencyHeroIcon}
              </span>

              <div className="flex-1 min-w-0">
                <label
                  htmlFor="expense-amount"
                  className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-widest text-[#D8B58A]"
                >
                  <Sparkles className="h-2.5 w-2.5" />
                  <span>Amount *</span>
                </label>
                <input
                  id="expense-amount"
                  name="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  inputMode="decimal"
                  value={formData.amount}
                  onChange={handleChange}
                  placeholder="0.00"
                  disabled={isSubmitting}
                  autoFocus
                  aria-invalid={Boolean(fieldErrors.amount)}
                  aria-describedby={fieldErrors.amount ? 'expense-amount-error' : undefined}
                  className="no-number-spinner w-full min-w-0 bg-transparent font-display text-2xl sm:text-3xl leading-none font-semibold tracking-tight tabular-nums text-[#F8EBDD] placeholder:text-[#D4BCB1]/45 focus:outline-none disabled:opacity-60"
                />
              </div>
            </div>

            {/* Amount Stepper Arrows (+₹500 / -₹100) */}
            <div
              role="group"
              aria-label="Adjust amount"
              className="flex items-center gap-1 rounded-xl border border-[#D8B58A]/30 bg-[#260710]/70 p-1 shrink-0"
            >
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleAdjustAmount(500)}
                aria-label="Increase amount by 500"
                title="Increase by ₹500"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-[#D8B58A] hover:border-[#D8B58A]/45 hover:bg-[#4A1021] hover:text-[#F8EBDD] active:scale-95 transition-all cursor-pointer disabled:opacity-50"
              >
                <ArrowUp className="h-4 w-4" strokeWidth={2.2} />
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleAdjustAmount(-100)}
                aria-label="Decrease amount by 100"
                title="Decrease by ₹100"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-[#F3DFCC]/85 hover:border-[#D8B58A]/45 hover:bg-[#4A1021] hover:text-[#F8EBDD] active:scale-95 transition-all cursor-pointer disabled:opacity-50"
              >
                <ArrowDown className="h-4 w-4" strokeWidth={2.2} />
              </button>
            </div>
          </div>

          {fieldErrors.amount && (
            <p id="expense-amount-error" role="alert" className="mt-1.5 text-xs font-medium text-[#FFD3D8]">
              {fieldErrors.amount}
            </p>
          )}
        </div>

        {/* 2. Searchable 4-Column Category Grid (All 11 Categories, No Scrollbar) */}
        <div className="space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--et-text)]">
                Category <span className="text-[var(--et-sage)]">*</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--et-sage)]/45 bg-[var(--et-sage-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--et-sage)]">
                {selectedCategoryBadgeIcon}
                <span>{formData.category}</span>
              </span>
            </div>

            <div className="relative w-full sm:w-52">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--et-muted)]" />
              <input
                id="expense-category-search"
                type="text"
                value={categoryQuery}
                onChange={(e) => setCategoryQuery(e.target.value)}
                placeholder={`Filter ${allCategories.length} categories...`}
                aria-label="Search expense categories"
                disabled={isSubmitting}
                className="w-full rounded-xl border border-[var(--et-border)] bg-[var(--et-subtle)] py-1.5 pl-8 pr-7 text-xs text-[var(--et-text)] placeholder:text-[var(--et-muted)]/70 focus:border-[var(--et-sage)] focus:outline-none focus:ring-2 focus:ring-[var(--et-sage)]/20"
              />
              {categoryQuery && (
                <button
                  type="button"
                  onClick={() => setCategoryQuery('')}
                  aria-label="Clear category search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-[var(--et-muted)] hover:text-[var(--et-text)] cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          <div role="radiogroup" aria-label="Expense category">
            {filteredCategories.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--et-border)] bg-[var(--et-subtle)]/60 px-4 py-3 text-center text-xs text-[var(--et-muted)]">
                No category matches &ldquo;{categoryQuery}&rdquo;.{' '}
                <button
                  type="button"
                  onClick={() => setCategoryQuery('')}
                  className="font-semibold text-[var(--et-sage)] hover:underline cursor-pointer"
                >
                  Show all
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {filteredCategories.map((cat) => {
                  const Icon = EXPENSE_CATEGORY_ICONS[cat] || Tag
                  const selected = formData.category === cat
                  return (
                    <motion.button
                      key={cat}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      whileTap={{ scale: 0.97 }}
                      disabled={isSubmitting}
                      onClick={() => handleSelectCategory(cat)}
                      className={`group flex items-center gap-2 rounded-xl border px-2.5 py-1 text-left transition-all cursor-pointer disabled:opacity-50 ${
                        selected
                          ? 'border-[#D8B58A] bg-[#4A1021] text-[#F8EBDD] shadow-xs ring-1 ring-[#D8B58A]/65'
                          : 'border-[var(--et-border)] bg-[var(--et-subtle)] text-[var(--et-text)] hover:border-[var(--et-sage)]/60 hover:bg-[var(--et-elevated)]'
                      }`}
                    >
                      <span
                        className={`flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-lg transition-colors ${
                          selected
                            ? 'bg-[#D8B58A] text-[#260710]'
                            : 'bg-[var(--et-surface)] text-[var(--et-sage)] group-hover:bg-[var(--et-sage-soft)]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" strokeWidth={1.9} />
                      </span>
                      <span className="truncate text-xs font-semibold flex-1">
                        {cat}
                      </span>
                      {selected && (
                        <Check className="h-3 w-3 shrink-0 text-[#D8B58A]" strokeWidth={2.75} />
                      )}
                    </motion.button>
                  )
                })}
              </div>
            )}
          </div>

          {fieldErrors.category && (
            <p role="alert" className="text-xs font-medium text-[var(--et-error)]">
              {fieldErrors.category}
            </p>
          )}
        </div>

        {/* 3. Date & Payment Method Chips in One Row */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
          <div className="md:col-span-4">
            <Input
              id="expense-date"
              name="transactionDate"
              label="Date"
              type="date"
              value={formData.transactionDate}
              onChange={handleChange}
              icon={Calendar}
              error={fieldErrors.transactionDate}
              disabled={isSubmitting}
              required
            />
          </div>

          <div className="md:col-span-8 space-y-1.5">
            <span className="block text-sm font-medium text-[var(--et-text)]">
              Payment Method <span className="text-[var(--et-sage)]">*</span>
            </span>
            <div
              role="radiogroup"
              aria-label="Payment method"
              className="flex flex-wrap gap-1.5 pt-0.5"
            >
              {PAYMENT_METHODS.map((method) => {
                const MethodIcon = PAYMENT_METHOD_ICONS[method] || CreditCard
                const active = formData.paymentMethod === method
                return (
                  <button
                    key={method}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={isSubmitting}
                    onClick={() => handleSelectPaymentMethod(method)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 ${
                      active
                        ? 'border-[#D8B58A] bg-[#4A1021] text-[#F8EBDD] shadow-xs ring-1 ring-[#D8B58A]/55'
                        : 'border-[var(--et-border)] bg-[var(--et-subtle)] text-[var(--et-muted)] hover:border-[var(--et-sage)]/60 hover:text-[var(--et-text)]'
                    }`}
                  >
                    <MethodIcon
                      className={`h-3.5 w-3.5 ${active ? 'text-[#D8B58A]' : 'text-[var(--et-sage)]'}`}
                    />
                    <span>{method}</span>
                  </button>
                )
              })}
            </div>
            {fieldErrors.paymentMethod && (
              <p role="alert" className="text-xs font-medium text-[var(--et-error)]">
                {fieldErrors.paymentMethod}
              </p>
            )}
          </div>
        </div>

        {/* 4. Description & Person / Merchant in One Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            id="expense-description"
            name="description"
            label="Description"
            type="text"
            value={formData.description}
            onChange={handleChange}
            placeholder="e.g., Dinner or grocery basket"
            icon={FileText}
            error={fieldErrors.description}
            disabled={isSubmitting}
            required
          />

          <Input
            id="expense-person"
            name="personName"
            label="Person / Merchant (optional)"
            type="text"
            value={formData.personName}
            onChange={handleChange}
            placeholder="e.g., FreshMart or Rahul"
            icon={User}
            error={fieldErrors.personName}
            disabled={isSubmitting}
          />
        </div>

        {/* 5. Compact Family Sharing Row */}
        <label
          htmlFor="expense-shared-toggle"
          className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2 transition-colors cursor-pointer select-none ${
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
            <p className="text-xs text-[var(--et-muted)] leading-snug truncate">
              <strong className="text-[var(--et-text)]">Share with Family</strong>{' '}
              — {formData.shared ? 'shared with household workspace' : 'unchecked expenses remain strictly private'}
            </p>
          </div>

          <div className="relative inline-flex items-center shrink-0">
            <input
              id="expense-shared-toggle"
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

        {/* 6. Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[var(--et-border)]">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>

          <button
            type="submit"
            disabled={isSubmitting || Boolean(saveSuccess)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#B99768]/75 bg-[#D8B58A] hover:bg-[#E5C7A0] active:scale-[0.985] px-5 py-2 text-sm font-bold text-[#310812] shadow-[0_8px_20px_-8px_rgba(38,7,16,0.45)] transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#310812] border-t-transparent" />
                <span>{isEditing ? 'Saving...' : 'Adding...'}</span>
              </>
            ) : saveSuccess ? (
              <>
                <Check className="h-4 w-4" />
                <span>Saved</span>
              </>
            ) : (
              <span>{isEditing ? 'Save Expense' : 'Add Expense'}</span>
            )}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
