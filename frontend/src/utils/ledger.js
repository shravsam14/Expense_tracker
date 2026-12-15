import {
  Award,
  Banknote,
  Briefcase,
  Building2,
  Car,
  CreditCard,
  DollarSign,
  Euro,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  IndianRupee,
  Laptop,
  MoreHorizontal,
  Plane,
  PoundSterling,
  Receipt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Store,
  Utensils,
  Wallet,
} from 'lucide-react'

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
  { value: 'date:desc', label: 'Newest first' },
  { value: 'date:asc', label: 'Oldest first' },
  { value: 'amount:desc', label: 'Highest amount' },
  { value: 'amount:asc', label: 'Lowest amount' },
]

export const EXPENSE_CATEGORY_ICONS = {
  Food: Utensils,
  Transport: Car,
  Shopping: ShoppingBag,
  Education: GraduationCap,
  Healthcare: HeartPulse,
  Entertainment: Award,
  Bills: Receipt,
  Groceries: ShoppingCart,
  Rent: Home,
  Travel: Plane,
  Others: MoreHorizontal,
}

export const PAYMENT_METHOD_ICONS = {
  Cash: Banknote,
  UPI: Smartphone,
  'Debit Card': CreditCard,
  'Credit Card': CreditCard,
  'Bank Transfer': Building2,
}

export const INCOME_CATEGORY_ICONS = {
  Salary: Briefcase,
  'Pocket Money': Wallet,
  Freelancing: Laptop,
  Business: Store,
  'Part-time Job': Briefcase,
  Gifts: Gift,
  Others: MoreHorizontal,
}

const CURRENCY_LOCALE_MAP = {
  INR: 'en-IN',
  USD: 'en-US',
  EUR: 'de-DE',
  GBP: 'en-GB',
}

const CURRENCY_ICON_MAP = {
  INR: IndianRupee,
  USD: DollarSign,
  EUR: Euro,
  GBP: PoundSterling,
}

let activeCurrencyCode = 'INR'

export function setDefaultCurrency(code) {
  if (code && CURRENCY_LOCALE_MAP[code]) {
    activeCurrencyCode = code
  }
}

export function getCurrencyIcon(currencyCode = activeCurrencyCode) {
  return CURRENCY_ICON_MAP[currencyCode] || IndianRupee
}

export function formatCurrency(value, currencyCode = activeCurrencyCode) {
  const code = CURRENCY_LOCALE_MAP[currencyCode] ? currencyCode : 'INR'
  const locale = CURRENCY_LOCALE_MAP[code]
  const numeric = Number(value ?? 0)
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: code,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(numeric) ? numeric : 0)
}

export function getTodayIsoDate() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseLocalDate(isoDate) {
  if (!isoDate) return null
  const [year, month, day] = isoDate.split('-').map(Number)
  if (!year || !month || !day) return null
  return new Date(year, month - 1, day)
}

export function formatDisplayDate(isoDate) {
  const date = parseLocalDate(isoDate)
  if (!date) return isoDate || ''
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function formatDateGroupHeader(isoDate) {
  const date = parseLocalDate(isoDate)
  if (!date) return isoDate || 'Unknown Date'

  const todayStr = getTodayIsoDate()
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`

  if (isoDate === todayStr) return 'Today'
  if (isoDate === yesterdayStr) return 'Yesterday'

  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}
