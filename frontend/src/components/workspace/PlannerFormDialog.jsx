import { Calendar, FileText, Layers, Tag } from 'lucide-react'
import { useState } from 'react'
import { extractApiError } from '../../services/api'
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, getCurrencyIcon, getTodayIsoDate } from '../../utils/ledger'
import { AlertBanner, Button, Dialog, Input, Select } from '../ui'

const PLANNED_TYPES = [
  { value: 'EXPENSE', label: 'Planned Expense' },
  { value: 'BILL', label: 'Upcoming Bill' },
  { value: 'EMI', label: 'EMI Due Date' },
  { value: 'INCOME', label: 'Expected Income' },
  { value: 'SAVINGS', label: 'Savings Target' },
]

const PLANNED_STATUSES = [
  { value: 'PLANNED', label: 'Planned' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

function getCategoryOptions(type) {
  if (type === 'INCOME') return INCOME_CATEGORIES
  if (type === 'SAVINGS') return ['Emergency Fund', 'Goal Transfer', 'Investment', 'Others']
  if (type === 'EMI') return ['Loan EMI', 'Education Loan', 'Home Loan', 'Vehicle Loan', 'Others']
  if (type === 'BILL') return ['Bills', 'Rent', 'Utilities', 'Internet', 'Subscription', 'Others']
  return EXPENSE_CATEGORIES
}

function buildInitialState(item, defaultDate) {
  if (item) {
    return {
      title: item.title || '',
      amount: String(item.amount ?? ''),
      transactionType: item.transactionType || 'BILL',
      category: item.category || 'Bills',
      plannedDate: item.plannedDate || defaultDate || getTodayIsoDate(),
      description: item.description || '',
      status: item.status || 'PLANNED',
    }
  }
  return {
    title: '',
    amount: '',
    transactionType: 'BILL',
    category: 'Bills',
    plannedDate: defaultDate || getTodayIsoDate(),
    description: '',
    status: 'PLANNED',
  }
}

export default function PlannerFormDialog({
  isOpen,
  onClose,
  item = null,
  defaultDate = '',
  onSubmit,
}) {
  const [formData, setFormData] = useState(() => buildInitialState(item, defaultDate))
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isEditing = Boolean(item?.id)
  const categoryOptions = getCategoryOptions(formData.transactionType)
  const CurrencyIcon = getCurrencyIcon()

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => {
      const next = { ...prev, [name]: value }
      if (name === 'transactionType') {
        const nextCats = getCategoryOptions(value)
        if (!nextCats.includes(prev.category)) {
          next.category = nextCats[0]
        }
      }
      return next
    })
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }))
    }
    if (formError) setFormError('')
  }

  const validate = () => {
    const errors = {}
    if (!formData.title.trim()) {
      errors.title = 'Title is required.'
    }
    const parsed = Number(formData.amount)
    if (!formData.amount || Number.isNaN(parsed) || parsed <= 0) {
      errors.amount = 'Enter a valid amount greater than zero.'
    }
    if (!formData.plannedDate) {
      errors.plannedDate = 'Planned date is required.'
    }
    if (!formData.category) {
      errors.category = 'Category is required.'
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
      await onSubmit({
        title: formData.title.trim(),
        amount: Number(Number(formData.amount).toFixed(2)),
        transactionType: formData.transactionType,
        category: formData.category,
        plannedDate: formData.plannedDate,
        description: formData.description.trim() || null,
        status: formData.status,
      })
      onClose()
    } catch (error) {
      const parsed = extractApiError(error, 'Unable to save planned item.')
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
      title={isEditing ? 'Edit Planned Item' : 'Add Planned Transaction'}
      description="Schedule upcoming bills, EMIs, purchases, expected income, or savings targets."
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <AlertBanner type="error" message={formError} />

        <Input
          id="planner-title"
          name="title"
          label="Title"
          type="text"
          value={formData.title}
          onChange={handleChange}
          placeholder="e.g., Electricity Bill or Bike EMI"
          icon={FileText}
          error={fieldErrors.title}
          disabled={isSubmitting}
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            id="planner-amount"
            name="amount"
            label="Expected Amount"
            type="number"
            step="0.01"
            min="0.01"
            value={formData.amount}
            onChange={handleChange}
            placeholder="0.00"
            icon={CurrencyIcon}
            error={fieldErrors.amount}
            disabled={isSubmitting}
            required
          />

          <Input
            id="planner-date"
            name="plannedDate"
            label="Planned Date"
            type="date"
            value={formData.plannedDate}
            onChange={handleChange}
            icon={Calendar}
            error={fieldErrors.plannedDate}
            disabled={isSubmitting}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            id="planner-type"
            name="transactionType"
            label="Type"
            value={formData.transactionType}
            onChange={handleChange}
            icon={Layers}
            placeholder=""
            options={PLANNED_TYPES}
            error={fieldErrors.transactionType}
            disabled={isSubmitting}
            required
          />

          <Select
            id="planner-category"
            name="category"
            label="Category"
            value={formData.category}
            onChange={handleChange}
            icon={Tag}
            placeholder=""
            options={categoryOptions}
            error={fieldErrors.category}
            disabled={isSubmitting}
            required
          />
        </div>

        <Input
          id="planner-description"
          name="description"
          label="Notes (optional)"
          type="text"
          value={formData.description}
          onChange={handleChange}
          placeholder="Additional details..."
          disabled={isSubmitting}
        />

        {isEditing && (
          <Select
            id="planner-status"
            name="status"
            label="Status"
            value={formData.status}
            onChange={handleChange}
            placeholder=""
            options={PLANNED_STATUSES}
            disabled={isSubmitting}
          />
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[var(--et-border)]">
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" loading={isSubmitting}>
            {isEditing ? 'Save Changes' : 'Add to Planner'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
