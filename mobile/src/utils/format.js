const CURRENCY_LOCALE_MAP = {
  INR: 'en-IN',
  USD: 'en-US',
  EUR: 'de-DE',
  GBP: 'en-GB',
}

export function formatCurrency(value, currencyCode = 'INR') {
  const code = CURRENCY_LOCALE_MAP[currencyCode] ? currencyCode : 'INR'
  const locale = CURRENCY_LOCALE_MAP[code]
  const numeric = Number(value ?? 0)
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number.isFinite(numeric) ? numeric : 0)
  } catch {
    return `${code} ${(Number.isFinite(numeric) ? numeric : 0).toFixed(2)}`
  }
}

export function formatDisplayDate(isoDate) {
  if (!isoDate) return ''
  try {
    const clean = String(isoDate).slice(0, 10)
    const [year, month, day] = clean.split('-').map(Number)
    if (!year || !month || !day) return String(isoDate)
    const date = new Date(year, month - 1, day)
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date)
  } catch {
    return String(isoDate)
  }
}

export function getInitials(fullName, email) {
  const source = (fullName || email || 'ET').trim()
  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('')
}

export function getTimeGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}
