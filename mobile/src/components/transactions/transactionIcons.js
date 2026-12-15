import {
  Banknote,
  Briefcase,
  Building2,
  Car,
  Clock,
  Coins,
  CreditCard,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  Laptop,
  Plane,
  Receipt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Tag,
  Utensils,
  Wallet,
} from 'lucide-react-native'

export const EXPENSE_CATEGORY_ICON_MAP = {
  Food: Utensils,
  Transport: Car,
  Shopping: ShoppingBag,
  Education: GraduationCap,
  Healthcare: HeartPulse,
  Entertainment: Film,
  Bills: Receipt,
  Groceries: ShoppingCart,
  Rent: Home,
  Travel: Plane,
  Others: Tag,
}

export const INCOME_CATEGORY_ICON_MAP = {
  Salary: Briefcase,
  'Pocket Money': Wallet,
  Freelancing: Laptop,
  Business: Building2,
  'Part-time Job': Clock,
  Gifts: Gift,
  Others: Coins,
}

export const PAYMENT_METHOD_ICON_MAP = {
  Cash: Banknote,
  UPI: Smartphone,
  'Debit Card': CreditCard,
  'Credit Card': CreditCard,
  'Bank Transfer': Landmark,
}

export function getExpenseCategoryIcon(category) {
  return EXPENSE_CATEGORY_ICON_MAP[category] || Tag
}

export function getIncomeCategoryIcon(category) {
  return INCOME_CATEGORY_ICON_MAP[category] || Coins
}

export function getPaymentMethodIcon(method) {
  return PAYMENT_METHOD_ICON_MAP[method] || CreditCard
}
