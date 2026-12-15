import { Calendar, Sparkles } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import PlanningSnapshotsRow from '../components/dashboard/PlanningSnapshotsRow'
import QuickActionsCard from '../components/dashboard/QuickActionsCard'
import RecentTransactionsCard from '../components/dashboard/RecentTransactionsCard'
import SummaryCardsRow from '../components/dashboard/SummaryCardsRow'
import ExpenseFormDialog from '../components/ledger/ExpenseFormDialog'
import IncomeFormDialog from '../components/ledger/IncomeFormDialog'
import BudgetFormDialog from '../components/planning/BudgetFormDialog'
import SavingsGoalFormDialog from '../components/planning/SavingsGoalFormDialog'
import { ContributeSavingsDialog } from '../components/planning/SavingsTransactionDialogs'
import { ErrorState, SkeletonBlock } from '../components/ui'
import { useAuth } from '../hooks/useAuth'
import { extractApiError } from '../services/api'
import { createBudget, fetchBudgets } from '../services/budgetService'
import {
  fetchDashboardOverview,
  fetchRecentTransactions,
  fetchSavingsProgress,
  fetchUpcomingPayments,
} from '../services/dashboardService'
import { createExpense } from '../services/expenseService'
import { createIncome } from '../services/incomeService'
import { createSavingsGoal, recordSavingsTransaction } from '../services/savingsService'

function getTimeGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function getCurrentMonthLabel() {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
  }).format(new Date())
}

export default function DashboardPage() {
  const { user } = useAuth()

  const [dashboard, setDashboard] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const [expenseModalOpen, setExpenseModalOpen] = useState(false)
  const [incomeModalOpen, setIncomeModalOpen] = useState(false)
  const [budgetModalOpen, setBudgetModalOpen] = useState(false)
  const [savingsModalOpen, setSavingsModalOpen] = useState(false)
  const [contributeModalOpen, setContributeModalOpen] = useState(false)

  const loadDashboard = useCallback(async (silent = false) => {
    if (!silent) {
      setIsLoading(true)
      setError('')
    }
    try {
      const [overview, recent, upcoming, savings, budgets] = await Promise.all([
        fetchDashboardOverview(),
        fetchRecentTransactions(),
        fetchUpcomingPayments(),
        fetchSavingsProgress(),
        fetchBudgets(),
      ])
      setDashboard({ overview, recent, upcoming, savings, budgets })
      if (!silent) setError('')
    } catch (err) {
      if (!silent) {
        setError(extractApiError(err, 'Unable to load dashboard data.').message)
      }
    } finally {
      if (!silent) setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([
      fetchDashboardOverview(),
      fetchRecentTransactions(),
      fetchUpcomingPayments(),
      fetchSavingsProgress(),
      fetchBudgets(),
    ])
      .then(([overview, recent, upcoming, savings, budgets]) => {
        if (!active) return
        setDashboard({ overview, recent, upcoming, savings, budgets })
        setError('')
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load dashboard data.').message)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    const refreshSilent = () => {
      if (active && !document.hidden) loadDashboard(true)
    }
    window.addEventListener('et:savings-updated', refreshSilent)
    window.addEventListener('focus', refreshSilent)
    return () => {
      active = false
      window.removeEventListener('et:savings-updated', refreshSilent)
      window.removeEventListener('focus', refreshSilent)
    }
  }, [loadDashboard])

  if (isLoading) {
    return (
      <div className="space-y-5">
        <SkeletonBlock className="h-16 w-72" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-28" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <SkeletonBlock className="lg:col-span-7 h-56" />
          <SkeletonBlock className="lg:col-span-5 h-56" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <SkeletonBlock className="h-48" />
          <SkeletonBlock className="h-48" />
          <SkeletonBlock className="h-48" />
        </div>
      </div>
    )
  }

  if (error || !dashboard) {
    return (
      <ErrorState
        title="Unable to load financial overview"
        message={error || 'Dashboard data could not be loaded.'}
        onRetry={() => loadDashboard()}
      />
    )
  }

  const { overview, recent, upcoming, savings, budgets } = dashboard
  const firstName = user?.fullName?.trim()?.split(/\s+/)[0] || 'Member'

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Welcome & Current Month Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <span
            aria-hidden="true"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#D8B58A]/30 bg-gradient-to-br from-[#713044] to-[#310812] text-[#D8B58A] shadow-md"
          >
            <Sparkles className="h-5 w-5" />
          </span>

          <div>
            <h1 className="font-display text-2xl sm:text-3xl lg:text-[34px] font-medium tracking-tight text-[var(--et-text)] flex items-center gap-2">
              <span>
                {getTimeGreeting()}, {firstName}!
              </span>
              <span aria-hidden="true" className="text-lg text-[#D8B58A]">
                ✦
              </span>
            </h1>
            <p className="mt-0.5 text-sm text-[var(--et-muted)]">
              Here&apos;s a clear picture of your money this month.
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--et-border)] bg-[var(--et-surface)]/80 px-4 py-2 text-xs font-semibold text-[var(--et-text)] self-start sm:self-auto">
          <Calendar className="h-3.5 w-3.5 text-[var(--et-sage)]" />
          <span>{getCurrentMonthLabel()}</span>
        </div>
      </div>

      {/* Row 1: Four Financial Summary Cards */}
      <SummaryCardsRow overview={overview} />

      {/* Row 2: Quick Actions & Decorative Brand Card */}
      <section className="min-w-0">
        <QuickActionsCard
          onAddExpense={() => setExpenseModalOpen(true)}
          onAddIncome={() => setIncomeModalOpen(true)}
          onCreateBudget={() => setBudgetModalOpen(true)}
          onAddSavings={() => setSavingsModalOpen(true)}
          onContributeSavings={() => setContributeModalOpen(true)}
        />
      </section>

      {/* Row 3: Budget Overview, Savings Goal & Upcoming Reminders */}
      <PlanningSnapshotsRow budgets={budgets} savings={savings} upcoming={upcoming} />

      {/* Row 4: Recent Transactions */}
      <RecentTransactionsCard
        recent={recent}
        onAddExpense={() => setExpenseModalOpen(true)}
      />

      {/* Quick Action Modals */}
      <ExpenseFormDialog
        key={expenseModalOpen ? 'dash-exp-open' : 'dash-exp-closed'}
        isOpen={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        onSubmit={async (payload) => {
          await createExpense(payload)
          await loadDashboard()
        }}
      />

      <IncomeFormDialog
        key={incomeModalOpen ? 'dash-inc-open' : 'dash-inc-closed'}
        isOpen={incomeModalOpen}
        onClose={() => setIncomeModalOpen(false)}
        onSubmit={async (payload) => {
          await createIncome(payload)
          await loadDashboard()
        }}
      />

      <BudgetFormDialog
        key={budgetModalOpen ? 'dash-bud-open' : 'dash-bud-closed'}
        isOpen={budgetModalOpen}
        onClose={() => setBudgetModalOpen(false)}
        onSubmit={async (payload) => {
          await createBudget(payload)
          await loadDashboard()
        }}
      />

      <SavingsGoalFormDialog
        key={savingsModalOpen ? 'dash-sav-open' : 'dash-sav-closed'}
        isOpen={savingsModalOpen}
        onClose={() => setSavingsModalOpen(false)}
        onSubmit={async (payload) => {
          await createSavingsGoal(payload)
          window.dispatchEvent(new Event('et:savings-updated'))
          await loadDashboard(true)
        }}
      />

      <ContributeSavingsDialog
        key={contributeModalOpen ? 'dash-contrib-open' : 'dash-contrib-closed'}
        isOpen={contributeModalOpen}
        onClose={() => setContributeModalOpen(false)}
        onCreateGoalInstead={() => {
          setContributeModalOpen(false)
          setSavingsModalOpen(true)
        }}
        onSubmit={async (goalId, payload) => {
          await recordSavingsTransaction(goalId, payload)
          await loadDashboard(true)
        }}
      />
    </div>
  )
}
