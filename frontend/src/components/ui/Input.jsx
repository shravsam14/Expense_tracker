import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'

export default function Input({
  id,
  name,
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  autoComplete,
  error,
  hint,
  icon: Icon,
  required = false,
  disabled = false,
  className = '',
  ...props
}) {
  const [showPassword, setShowPassword] = useState(false)
  const isPassword = type === 'password'
  const resolvedType = isPassword && showPassword ? 'text' : type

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
        <input
          id={id}
          name={name}
          type={resolvedType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? `${id}-error` : hint ? `${id}-hint` : undefined
          }
          className={`w-full rounded-xl border bg-[var(--et-subtle)] py-2.5 text-sm text-[var(--et-text)] placeholder:text-[var(--et-muted)]/65 transition-colors duration-150 focus:outline-none focus:ring-2 disabled:opacity-60 disabled:cursor-not-allowed ${
            Icon ? 'pl-10' : 'pl-3.5'
          } ${isPassword ? 'pr-10' : 'pr-3.5'} ${
            error
              ? 'border-[var(--et-error)] focus:border-[var(--et-error)] focus:ring-[var(--et-error)]/25'
              : 'border-[var(--et-border)] focus:border-[var(--et-sage)] focus:ring-[var(--et-sage)]/25'
          }`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={
              showPassword
                ? `Hide ${(label || 'password').toLowerCase()}`
                : `Show ${(label || 'password').toLowerCase()}`
            }
            className="absolute inset-y-0 right-3 flex items-center text-[var(--et-muted)] hover:text-[var(--et-text)] transition-colors cursor-pointer"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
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
