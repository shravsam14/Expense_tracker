import { AnimatePresence, motion } from 'framer-motion'
import { ArrowDown, ArrowUp, Check, ChevronDown, Search, X } from 'lucide-react'
import { createElement, useEffect, useMemo, useRef, useState } from 'react'

/**
 * Shared modal shell with Burgundy / Champagne header divider matching ExpenseTracker identity.
 */
export function ComposerModal({
  isOpen,
  onClose,
  title,
  subtitle,
  iconNode,
  maxWidth = 'max-w-lg',
  children,
}) {
  useEffect(() => {
    if (!isOpen) return undefined
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4 py-4 sm:py-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="composer-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 backdrop-blur-xs"
            style={{ backgroundColor: 'var(--et-backdrop)' }}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className={`relative z-10 w-full ${maxWidth} max-h-[calc(100vh-2rem)] overflow-y-auto sm:overflow-visible rounded-2xl border border-[var(--et-border-strong)]/70 bg-[var(--et-surface)] p-5 sm:p-6 shadow-[var(--et-shadow-float)]`}
          >
            {/* Header with Highlighted Icon Badge + Champagne Divider */}
            <div className="flex items-start justify-between gap-3.5">
              <div className="flex items-start gap-3 min-w-0">
                {iconNode && (
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D8B58A]/40 bg-gradient-to-br from-[#4A1021] to-[#260710] text-[#D8B58A] shadow-xs"
                  >
                    {iconNode}
                  </span>
                )}
                <div className="min-w-0">
                  <h3
                    id="composer-modal-title"
                    className="font-display text-xl font-medium tracking-tight text-[var(--et-text)]"
                  >
                    {title}
                  </h3>
                  {subtitle && (
                    <p className="mt-0.5 text-xs sm:text-[13px] text-[var(--et-muted)]">
                      {subtitle}
                    </p>
                  )}
                </div>
              </div>

              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close dialog"
                  className="rounded-xl p-1.5 text-[var(--et-muted)] hover:bg-[var(--et-elevated)] hover:text-[var(--et-text)] transition-colors cursor-pointer shrink-0"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div
              aria-hidden="true"
              className="mt-3.5 mb-4 h-px w-full bg-gradient-to-r from-[#D8B58A]/55 via-[#B99768]/30 to-transparent"
            />

            <div>{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

/**
 * Numeric currency input with native browser spinners hidden and custom +₹500 / -₹100 arrows.
 */
export function AmountStepperInput({
  id,
  name,
  label,
  value,
  onChange,
  onStep,
  currencyIcon,
  error,
  disabled = false,
  required = false,
  autoFocus = false,
  placeholder = '0.00',
}) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-[var(--et-text)]">
          {label}
          {required && <span className="ml-0.5 text-[var(--et-sage)]">*</span>}
        </label>
      )}
      <div
        className={`flex items-center rounded-xl border bg-[var(--et-subtle)] transition-colors duration-150 focus-within:ring-2 ${
          error
            ? 'border-[var(--et-error)] focus-within:border-[var(--et-error)] focus-within:ring-[var(--et-error)]/25'
            : 'border-[var(--et-border)] focus-within:border-[var(--et-sage)] focus-within:ring-[var(--et-sage)]/25'
        } ${disabled ? 'opacity-60' : ''}`}
      >
        <span
          aria-hidden="true"
          className="pl-3.5 pr-2 flex items-center text-[var(--et-sage)] shrink-0"
        >
          {currencyIcon}
        </span>

        <input
          id={id}
          name={name}
          type="number"
          step="0.01"
          min="0.01"
          inputMode="decimal"
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          autoFocus={autoFocus}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className="no-number-spinner w-full min-w-0 bg-transparent py-2.5 pr-2 text-sm font-semibold tabular-nums text-[var(--et-text)] placeholder:text-[var(--et-muted)]/65 focus:outline-none disabled:cursor-not-allowed"
        />

        <div
          role="group"
          aria-label={`Adjust ${label || 'amount'}`}
          className="flex items-center gap-0.5 border-l border-[var(--et-border)] px-1.5 py-1 shrink-0"
        >
          <button
            type="button"
            disabled={disabled}
            onClick={() => onStep(500)}
            aria-label={`Increase ${label || 'amount'} by 500`}
            title="Increase by ₹500"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--et-sage)] hover:bg-[#4A1021] hover:text-[#F8EBDD] active:scale-95 transition-all cursor-pointer disabled:opacity-50"
          >
            <ArrowUp className="h-3.5 w-3.5" strokeWidth={2.2} />
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onStep(-100)}
            aria-label={`Decrease ${label || 'amount'} by 100`}
            title="Decrease by ₹100"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--et-muted)] hover:bg-[#4A1021] hover:text-[#F8EBDD] active:scale-95 transition-all cursor-pointer disabled:opacity-50"
          >
            <ArrowDown className="h-3.5 w-3.5" strokeWidth={2.2} />
          </button>
        </div>
      </div>

      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-[var(--et-error)]">
          {error}
        </p>
      )}
    </div>
  )
}

/**
 * Clean dropdown control supporting leading option icons, search filtering, and smooth animations.
 */
export function SearchableDropdown({
  id,
  label,
  value,
  onSelect,
  options = [],
  fallbackIcon,
  searchable = true,
  searchPlaceholder = 'Search options...',
  hint,
  error,
  required = false,
  disabled = false,
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const containerRef = useRef(null)
  const searchInputRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setOpen(false)
      }
    }
    window.addEventListener('mousedown', handleOutside)
    window.addEventListener('keydown', handleEsc)
    return () => {
      window.removeEventListener('mousedown', handleOutside)
      window.removeEventListener('keydown', handleEsc)
    }
  }, [open])

  const selectedOption =
    options.find((o) => o.value === value) || options[0] || { value, label: value }

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!searchable || !q) return options
    return options.filter((opt) => opt.label.toLowerCase().includes(q))
  }, [options, query, searchable])

  const activeIconNode = createElement(selectedOption.icon || fallbackIcon, {
    className: 'h-4 w-4',
  })

  const handleToggle = () => {
    if (disabled) return
    const nextOpen = !open
    setOpen(nextOpen)
    if (nextOpen && searchable) {
      setQuery('')
      window.setTimeout(() => {
        searchInputRef.current?.focus()
      }, 40)
    }
  }

  return (
    <div ref={containerRef} className="space-y-1.5 relative">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-[var(--et-text)]">
          {label}
          {required && <span className="ml-0.5 text-[var(--et-sage)]">*</span>}
        </label>
      )}

      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-invalid={Boolean(error)}
        onClick={handleToggle}
        className={`w-full flex items-center justify-between gap-2.5 rounded-xl border bg-[var(--et-subtle)] px-3.5 py-2.5 text-left text-sm transition-colors duration-150 focus:outline-none focus:ring-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
          error
            ? 'border-[var(--et-error)] focus:border-[var(--et-error)] focus:ring-[var(--et-error)]/25'
            : open
              ? 'border-[var(--et-sage)] ring-2 ring-[var(--et-sage)]/25'
              : 'border-[var(--et-border)] hover:border-[var(--et-sage)]/65 focus:border-[var(--et-sage)] focus:ring-[var(--et-sage)]/25'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <span className="text-[var(--et-sage)] shrink-0">{activeIconNode}</span>
          <span className="truncate font-medium text-[var(--et-text)]">
            {selectedOption.label}
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[var(--et-muted)] transition-transform duration-150 ${
            open ? 'rotate-180 text-[var(--et-sage)]' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 3, scale: 0.985 }}
            transition={{ duration: 0.14 }}
            className="absolute left-0 right-0 z-50 mt-1.5 rounded-xl border border-[var(--et-border-strong)] bg-[var(--et-surface)] shadow-[var(--et-shadow-float)] overflow-hidden"
          >
            {searchable && (
              <div className="p-2 border-b border-[var(--et-border)] bg-[var(--et-subtle)]/75">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--et-muted)]" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={searchPlaceholder}
                    aria-label={searchPlaceholder}
                    className="w-full rounded-lg border border-[var(--et-border)] bg-[var(--et-surface)] py-1.5 pl-8 pr-7 text-xs text-[var(--et-text)] placeholder:text-[var(--et-muted)]/70 focus:border-[var(--et-sage)] focus:outline-none"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--et-muted)] hover:text-[var(--et-text)] cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            )}

            <ul
              role="listbox"
              aria-labelledby={id}
              className="max-h-52 overflow-y-auto p-1.5 space-y-0.5"
            >
              {filteredOptions.length === 0 ? (
                <li className="px-3 py-3 text-center text-xs text-[var(--et-muted)]">
                  No matching options
                </li>
              ) : (
                filteredOptions.map((opt) => {
                  const selected = opt.value === value
                  const OptionIcon = opt.icon || fallbackIcon
                  return (
                    <li key={opt.value} role="option" aria-selected={selected}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelect(opt.value)
                          setOpen(false)
                        }}
                        className={`w-full flex items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-left text-xs sm:text-[13px] transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#4A1021] text-[#F8EBDD] font-semibold'
                            : 'text-[var(--et-text)] hover:bg-[var(--et-elevated)] font-medium'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <OptionIcon
                            className={`h-4 w-4 shrink-0 ${
                              selected ? 'text-[#D8B58A]' : 'text-[var(--et-sage)]'
                            }`}
                          />
                          <span className="truncate">{opt.label}</span>
                        </span>
                        {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#D8B58A]" />}
                      </button>
                    </li>
                  )
                })
              )}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>

      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-[var(--et-error)]">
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

export function ChampagneSubmitButton({
  loading = false,
  saved = false,
  idleLabel,
  loadingLabel,
  savedLabel = 'Saved',
}) {
  return (
    <button
      type="submit"
      disabled={loading || saved}
      className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#B99768]/80 bg-gradient-to-r from-[#E4C59E] via-[#D8B58A] to-[#C8A170] hover:from-[#ECD2B1] hover:to-[#D8B58A] active:scale-[0.985] px-5 py-2 text-sm font-bold text-[#310812] shadow-[0_8px_20px_-8px_rgba(38,7,16,0.48)] transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
    >
      {loading ? (
        <>
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#310812] border-t-transparent" />
          <span>{loadingLabel}</span>
        </>
      ) : saved ? (
        <>
          <Check className="h-4 w-4" />
          <span>{savedLabel}</span>
        </>
      ) : (
        <span>{idleLabel}</span>
      )}
    </button>
  )
}
