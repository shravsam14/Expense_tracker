import { ArrowRight, Bell, CalendarClock, Landmark, PiggyBank, Target } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatCurrency, formatDisplayDate } from '../../utils/ledger'

export default function PlanningSnapshotsRow({ budgets, savings, upcoming = [] }) {
  const budgetItems = budgets?.items || []
  const primaryBudgets = budgetItems.slice(0, 2)

  const savingsItems = savings?.items || []
  const activeOrFirstGoals = savingsItems.filter((g) => g.status === 'ACTIVE')
  const primaryGoals = (activeOrFirstGoals.length > 0 ? activeOrFirstGoals : savingsItems).slice(0, 2)

  const upcomingItems = upcoming.slice(0, 3)

  const formatDueBadge = (daysUntilDue) => {
    const days = Number(daysUntilDue)
    if (days < 0) return 'Overdue'
    if (days === 0) return 'Due today'
    if (days === 1) return 'Due tomorrow'
    return `Due in ${days} days`
  }

  return (
    <section
      aria-label="Budgets, savings and upcoming reminders"
      className="grid grid-cols-1 lg:grid-cols-3 gap-5"
    >
      {/* 1. Budget Overview */}
      <div className="et-ivory-card rounded-2xl p-5 flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Target className="h-4.5 w-4.5 text-[#6E162B]" />
            <h2 className="font-display text-base font-semibold text-[#32151B]">
              Budget Overview
            </h2>
          </div>
          <Link
            to="/budgets"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#4A1021] hover:underline"
          >
            <span>View Details</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {primaryBudgets.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D6BA9F] bg-[#FAF1E8]/60 p-4 text-center">
            <p className="text-xs font-medium text-[#32151B]">No budgets created yet</p>
            <p className="mt-1 text-[11px] text-[#6E4D52]">
              Set a weekly or monthly limit to track spending progress here.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {primaryBudgets.map((budget) => {
              const pct = Math.min(100, Number(budget.percentageUsed || 0))
              const exceeded = budget.alertStatus === 'EXCEEDED'
              return (
                <div
                  key={budget.id}
                  className="rounded-xl border border-[#E5CEBB] bg-[#FAF1E8]/80 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#32151B] truncate">
                      {budget.name}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                        exceeded
                          ? 'bg-[#F5D6DB] text-[#8F1D35]'
                          : 'bg-[#EED9C5] text-[#4A1021]'
                      }`}
                    >
                      {exceeded
                        ? `${formatCurrency(budget.overBudgetAmount)} over`
                        : `${formatCurrency(budget.remainingAmount)} left`}
                    </span>
                  </div>

                  <p className="text-xs tabular-nums text-[#6E4D52]">
                    <strong className="text-[#32151B]">{formatCurrency(budget.spentAmount)}</strong>{' '}
                    / {formatCurrency(budget.amountLimit)}
                  </p>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#E6D0BC]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        exceeded ? 'bg-[#A82B44]' : 'bg-[#6E162B]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* 2. Savings Goal */}
      <div className="et-ivory-card rounded-2xl p-5 flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <PiggyBank className="h-4.5 w-4.5 text-[#6E162B]" />
            <h2 className="font-display text-base font-semibold text-[#32151B]">
              Savings Goal
            </h2>
          </div>
          <Link
            to="/savings"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#4A1021] hover:underline"
          >
            <span>View Details</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {primaryGoals.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D6BA9F] bg-[#FAF1E8]/60 p-4 text-center">
            <p className="text-xs font-medium text-[#32151B]">No savings goals yet</p>
            <p className="mt-1 text-[11px] text-[#6E4D52]">
              Create a goal to save toward upcoming milestones.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {primaryGoals.map((goal) => {
              const pct = Math.min(100, Number(goal.progressPercentage || 0))
              return (
                <div
                  key={goal.id}
                  className="rounded-xl border border-[#E5CEBB] bg-[#FAF1E8]/80 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#32151B] truncate">
                      {goal.goalName}
                    </span>
                    <span className="shrink-0 rounded-full bg-[#EED9C5] px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#4A1021]">
                      {formatCurrency(goal.remainingAmount)} left
                    </span>
                  </div>

                  <p className="text-xs tabular-nums text-[#6E4D52]">
                    <strong className="text-[#32151B]">
                      {formatCurrency(goal.currentAmount)}
                    </strong>{' '}
                    / {formatCurrency(goal.targetAmount)} ({pct.toFixed(0)}%)
                  </p>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#E6D0BC]">
                    <div
                      className="h-full rounded-full bg-[#6E162B] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* 3. Upcoming Reminders (EMIs & Planned Bills) */}
      <div className="et-ivory-card rounded-2xl p-5 flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bell className="h-4.5 w-4.5 text-[#6E162B]" />
            <h2 className="font-display text-base font-semibold text-[#32151B]">
              Upcoming Reminders
            </h2>
          </div>
          <Link
            to="/planner"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#4A1021] hover:underline"
          >
            <span>View All</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {upcomingItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D6BA9F] bg-[#FAF1E8]/60 p-4 text-center">
            <p className="text-xs font-medium text-[#32151B]">All caught up</p>
            <p className="mt-1 text-[11px] text-[#6E4D52]">
              No upcoming EMIs or planned bills due in the next 30 days.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {upcomingItems.map((item) => {
              const isEmi = item.sourceType === 'LOAN_EMI'
              const ItemIcon = isEmi ? Landmark : CalendarClock
              const isOverdue = Number(item.daysUntilDue) < 0

              return (
                <div
                  key={`${item.sourceType}-${item.id}`}
                  className="flex items-center justify-between gap-2.5 rounded-xl border border-[#E5CEBB] bg-[#FAF1E8]/80 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EED9C5] text-[#4A1021]">
                      <ItemIcon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-[#32151B] truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-[#6E4D52] truncate">
                        {formatDisplayDate(item.dueDate)} · {formatCurrency(item.amount)}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                      isOverdue
                        ? 'bg-[#F5D6DB] text-[#8F1D35]'
                        : 'bg-[#F3DDE1] text-[#6E162B]'
                    }`}
                  >
                    {formatDueBadge(item.daysUntilDue)}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
