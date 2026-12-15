import { ChevronDown } from 'lucide-react'

export default function Select({
  id,
  name,
  label,
  value,
  onChange,
  options = [],
  placeholder = 'Select an option',
  error,
  hint,
  icon: Icon,
  required = false,
  disabled = false,
  className = '',
  ...props
}) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-medium text-[var(--et-text)]"
        >
          {label}
          {required && <span className="ml-0.5 text-[var(--et-sage)]">*</span>}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[var(--et-muted)]">
            <Icon className="h-4 w-4" />
          </span>
        )}
        <select
          id={id}
          name={name}
          value={value}
          onChange={onChange}
          required={required}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? `${id}-error` : hint ? `${id}-hint` : undefined
          }
          className={`w-full appearance-none rounded-xl border bg-[var(--et-subtle)] py-2.5 pr-10 text-sm text-[var(--et-text)] transition-colors duration-150 focus:outline-none focus:ring-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
            Icon ? 'pl-10' : 'pl-3.5'
          } ${
            error
              ? 'border-[var(--et-error)] focus:border-[var(--et-error)] focus:ring-[var(--et-error)]/25'
              : 'border-[var(--et-border)] focus:border-[var(--et-sage)] focus:ring-[var(--et-sage)]/25'
          }`}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((opt) => {
            const optionValue = typeof opt === 'object' ? opt.value : opt
            const optionLabel = typeof opt === 'object' ? opt.label : opt
            return (
              <option key={optionValue} value={optionValue}>
                {optionLabel}
              </option>
            )
          })}
        </select>
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[var(--et-muted)]">
          <ChevronDown className="h-4 w-4" />
        </span>
      </div>
      {error && (
        <p id={`${id}-error`} className="text-xs font-medium text-[var(--et-error)]">
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={`${id}-hint`} className="text-xs text-[var(--et-muted)]">
          {hint}
        </p>
      )}
    </div>
  )
}
