import { Calendar, CheckCircle2, FileText, PauseCircle, PiggyBank, PlayCircle, Target } from 'lucide-react'
import { createElement, useEffect, useRef, useState } from 'react'
import { extractApiError } from '../../services/api'
import { getCurrencyIcon, getTodayIsoDate } from '../../utils/ledger'
import {
  AmountStepperInput,
  ChampagneSubmitButton,
  ComposerModal,
  SearchableDropdown,
} from '../common/ComposerModal'
import { AlertBanner, Button, Input } from '../ui'

function buildInitialState(goal) {
  if (goal) {
    return {
      goalName: goal.goalName || '',
      targetAmount: String(goal.targetAmount ?? ''),
      targetDate: goal.targetDate || getTodayIsoDate(),
      description: goal.description || '',
      status: goal.status || 'ACTIVE',
    }
  }
  return {
    goalName: '',
    targetAmount: '',
    targetDate: getTodayIsoDate(),
    description: '',
    status: 'ACTIVE',
  }
}

const STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'Active', icon: PlayCircle },
  { value: 'PAUSED', label: 'Paused', icon: PauseCircle },
  { value: 'COMPLETED', label: 'Completed (when target reached)', icon: CheckCircle2 },
]

export default function SavingsGoalFormDialog({ isOpen, onClose, goal = null, onSubmit }) {
  const [formData, setFormData] = useState(() => buildInitialState(goal))
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saveSuccess, setSaveSuccess] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const closeTimerRef = useRef(null)
  const isEditing = Boolean(goal?.id)

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current)
      }
    }
  }, [])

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

  const handleAdjustTarget = (delta) => {
    if (isSubmitting) return
    const parsed = Number(formData.targetAmount || 0)
    const base = Number.isNaN(parsed) || parsed < 0 ? 0 : parsed
    const next = Math.max(0, Number((base + delta).toFixed(2)))
    setFormData((prev) => ({ ...prev, targetAmount: String(next) }))
    clearFieldError('targetAmount')
  }

  const validate = () => {
    const errors = {}
    if (!formData.goalName.trim()) {
      errors.goalName = 'Goal name is required.'
    } else if (formData.goalName.trim().length > 120) {
      errors.goalName = 'Goal name must not exceed 120 characters.'
    }
    const parsedTarget = Number(formData.targetAmount)
    if (!formData.targetAmount || Number.isNaN(parsedTarget) || parsedTarget <= 0) {
      errors.targetAmount = 'Enter a target amount greater than zero.'
    }
    if (!formData.targetDate || Number.isNaN(Date.parse(formData.targetDate))) {
      errors.targetDate = 'Enter a valid target date.'
    }
    if (formData.description && formData.description.trim().length > 255) {
      errors.description = 'Description must not exceed 255 characters.'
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
        goalName: formData.goalName.trim(),
        targetAmount: Number(Number(formData.targetAmount).toFixed(2)),
        targetDate: formData.targetDate,
        description: formData.description.trim() || null,
        status: isEditing ? formData.status : 'ACTIVE',
      })
      setSaveSuccess(isEditing ? 'Savings goal updated.' : 'Savings goal created.')
      closeTimerRef.current = window.setTimeout(() => {
        onClose()
      }, 260)
    } catch (error) {
      const parsed = extractApiError(error, 'Unable to save savings goal.')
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
      title={isEditing ? 'Edit Savings Goal' : 'Create Savings Goal'}
      subtitle="Define a target reserve and track contributions over time."
      iconNode={<PiggyBank className="h-5 w-5" strokeWidth={2} />}
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
        {(formError || saveSuccess) && (
          <div>
            <AlertBanner type="error" message={formError} />
            <AlertBanner type="success" message={saveSuccess} />
          </div>
        )}

        {/* Full-Width Goal Name */}
        <Input
          id="goal-name"
          name="goalName"
          label="Goal Name"
          type="text"
          value={formData.goalName}
          onChange={handleChange}
          placeholder="e.g., Emergency Fund or Laptop Upgrade"
          icon={Target}
          error={fieldErrors.goalName}
          disabled={isSubmitting}
          required
          autoFocus
        />

        {/* Target Amount & Target Date Side-by-Side */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
          <AmountStepperInput
            id="goal-target-amount"
            name="targetAmount"
            label="Target Amount"
            value={formData.targetAmount}
            onChange={handleChange}
            onStep={handleAdjustTarget}
            currencyIcon={currencyIconNode}
            error={fieldErrors.targetAmount}
            disabled={isSubmitting}
            required
          />

          <Input
            id="goal-target-date"
            name="targetDate"
            label="Target Date"
            type="date"
            value={formData.targetDate}
            onChange={handleChange}
            icon={Calendar}
            error={fieldErrors.targetDate}
            disabled={isSubmitting}
            required
          />
        </div>

        {/* Full-Width Optional Description */}
        <Input
          id="goal-description"
          name="description"
          label="Description (optional)"
          type="text"
          value={formData.description}
          onChange={handleChange}
          placeholder="Why this goal matters..."
          icon={FileText}
          error={fieldErrors.description}
          disabled={isSubmitting}
        />

        {isEditing && (
          <SearchableDropdown
            id="goal-status"
            label="Goal Status"
            value={formData.status}
            onSelect={(val) => {
              setFormData((prev) => ({ ...prev, status: val }))
              clearFieldError('status')
            }}
            options={STATUS_OPTIONS}
            fallbackIcon={PlayCircle}
            searchable={false}
            error={fieldErrors.status}
            disabled={isSubmitting}
          />
        )}

        {/* Footer Buttons */}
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
            idleLabel={isEditing ? 'Save Changes' : 'Create Goal'}
            loadingLabel={isEditing ? 'Saving...' : 'Creating...'}
          />
        </div>
      </form>
    </ComposerModal>
  )
}
