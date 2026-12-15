export const EXPENSE_CATEGORIES = [
  'Food',
  'Transport',
  'Shopping',
  'Education',
  'Healthcare',
  'Entertainment',
  'Bills',
  'Groceries',
  'Rent',
  'Travel',
  'Others',
]

export const PAYMENT_METHODS = [
  'Cash',
  'UPI',
  'Debit Card',
  'Credit Card',
  'Bank Transfer',
]

export const INCOME_CATEGORIES = [
  'Salary',
  'Pocket Money',
  'Freelancing',
  'Business',
  'Part-time Job',
  'Gifts',
  'Others',
]

export const SORT_OPTIONS = [
  { key: 'date_desc', label: 'Newest First', sortBy: 'date', sortDir: 'desc' },
  { key: 'date_asc', label: 'Oldest First', sortBy: 'date', sortDir: 'asc' },
  { key: 'amount_desc', label: 'Amount: High to Low', sortBy: 'amount', sortDir: 'desc' },
  { key: 'amount_asc', label: 'Amount: Low to High', sortBy: 'amount', sortDir: 'asc' },
]

export const CURRENCY_SYMBOL_MAP = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
}

export function getCurrencySymbol(code = 'INR') {
  return CURRENCY_SYMBOL_MAP[code] || '₹'
}

export function getTodayIsoDate() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function getYesterdayIsoDate() {
  const now = new Date()
  now.setDate(now.getDate() - 1)
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function getMonthStartIsoDate() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}-01`
}

export function getDaysAgoIsoDate(days) {
  const now = new Date()
  now.setDate(now.getDate() - days)
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}
