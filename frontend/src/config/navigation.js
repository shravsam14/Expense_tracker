import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  CalendarDays,
  Compass,
  Landmark,
  LineChart,
  PiggyBank,
  Scale,
  Settings,
  Users,
} from 'lucide-react'

export const NAV_GROUPS = [
  {
    id: 'overview',
    label: 'Overview',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        path: '/',
        icon: Compass,
        description: 'Holistic cashflow overview and financial balance.',
        stageNote: 'Stage E',
      },
      {
        id: 'analytics',
        label: 'Analytics',
        path: '/analytics',
        icon: LineChart,
        description: 'Interactive trends, category drift, and savings velocity.',
        stageNote: 'Stage E',
      },
      {
        id: 'planner',
        label: 'Planner',
        path: '/planner',
        icon: CalendarDays,
        description: 'Calendar-based financial planning and scheduled cashflow.',
        stageNote: 'Stage D',
      },
    ],
  },
  {
    id: 'cash-goals',
    label: 'Cash & Goals',
    items: [
      {
        id: 'expenses',
        label: 'Expenses',
        path: '/expenses',
        icon: ArrowUpRight,
        description: 'Transaction ledger, category filters, and spend tracking.',
        stageNote: 'Stage B',
      },
      {
        id: 'income',
        label: 'Income',
        path: '/income',
        icon: ArrowDownLeft,
        description: 'Inflow history, income sources, and monthly summaries.',
        stageNote: 'Stage B',
      },
      {
        id: 'budgets',
        label: 'Budgets',
        path: '/budgets',
        icon: Scale,
        description: 'Category spending limits, utilization, and threshold alerts.',
        stageNote: 'Stage C',
      },
      {
        id: 'savings',
        label: 'Savings',
        path: '/savings',
        icon: PiggyBank,
        description: 'Goal-oriented savings targets and contribution history.',
        stageNote: 'Stage C',
      },
      {
        id: 'loans',
        label: 'Loans/EMI',
        path: '/loans',
        icon: Landmark,
        description: 'Repayment overview, upcoming EMIs, and payment logs.',
        stageNote: 'Stage C',
      },
    ],
  },
  {
    id: 'workspace',
    label: 'Workspace',
    items: [
      {
        id: 'family',
        label: 'Family',
        path: '/family',
        icon: Users,
        description: 'Shared household and individual financial views.',
        stageNote: 'Stage D',
      },
      {
        id: 'notifications',
        label: 'Notifications',
        path: '/notifications',
        icon: Bell,
        description: 'Organized financial alerts, reminders, and milestones.',
        stageNote: 'Stage D',
      },
      {
        id: 'settings',
        label: 'Profile & Settings',
        path: '/settings',
        icon: Settings,
        description: 'Manage your profile, preferences, password security, and account settings.',
        stageNote: 'Stage A / D',
      },
    ],
  },
]

export const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((group) =>
  group.items.map((item) => ({ ...item, groupLabel: group.label })),
)

export const SIDEBAR_NAV_ITEMS = ALL_NAV_ITEMS.filter(
  (item) => item.id !== 'settings' && item.id !== 'notifications',
)

export const SIDEBAR_NAV_GROUPS = NAV_GROUPS.map((group) => ({
  ...group,
  items: group.items.filter(
    (item) => item.id !== 'settings' && item.id !== 'notifications',
  ),
})).filter((group) => group.items.length > 0)

export const MOBILE_PRIMARY_PATHS = ['/', '/expenses', '/income', '/analytics']
