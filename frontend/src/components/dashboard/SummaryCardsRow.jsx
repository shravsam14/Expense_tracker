import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  PiggyBank,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatCurrency } from '../../utils/ledger'

function formatDeltaLabel(pct, invertGood = false) {
  const val = Number(pct || 0)
  const isUp = val >= 0
  const isGood = invertGood ? val <= 0 : val >= 0
  return {
    text: `${isUp ? '+' : ''}${val.toFixed(1)}% vs last month`,
    isUp,
    colorClass: isGood ? 'text-[#2F7A52]' : 'text-[#8F283D]',
  }
}

export default function SummaryCardsRow({ overview }) {
  const spentDelta = formatDeltaLabel(overview?.expenseMomChangePercent, true)
  const incomeDelta = formatDeltaLabel(overview?.incomeMomChangePercent, false)
  const activeGoals = Number(overview?.activeSavingsGoalsCount || 0)

  const cards = [
    {
      id: 'available',
      label: 'Money Available',
      amount: formatCurrency(overview?.calculatedBalance),
      to: '/analytics',
      icon: Wallet,
      iconWrap: 'bg-[#EED9C5] text-[#4A1021]',
      helper: 'Calculated app balance',
      helperTitle: overview?.balanceFormula || 'Application-calculated balance (not a live bank balance)',
      helperClass: 'text-[#6E4D52]',
      deltaIcon: null,
    },
    {
      id: 'spent',
      label: 'Money Spent',
      amount: formatCurrency(overview?.currentMonthExpenses),
      to: '/expenses',
      icon: ArrowDown,
      iconWrap: 'bg-[#F5D6DB] text-[#9E243C]',
      helper: spentDelta.text,
      helperClass: spentDelta.colorClass,
      deltaIcon: spentDelta.isUp ? TrendingUp : TrendingDown,
    },
    {
      id: 'received',
      label: 'Money Received',
      amount: formatCurrency(overview?.currentMonthIncome),
      to: '/income',
      icon: ArrowUp,
      iconWrap: 'bg-[#D7EAD9] text-[#2F7A52]',
      helper: incomeDelta.text,
      helperClass: incomeDelta.colorClass,
      deltaIcon: incomeDelta.isUp ? TrendingUp : TrendingDown,
    },
    {
      id: 'saved',
      label: 'Money Saved',
      amount: formatCurrency(overview?.totalActiveSavings),
      to: '/savings',
      icon: PiggyBank,
      iconWrap: 'bg-[#EFE0D2] text-[#4A1021]',
      helper:
        activeGoals === 0
          ? 'Start your first goal'
          : `${activeGoals} active ${activeGoals === 1 ? 'goal' : 'goals'}`,
      helperClass: 'text-[#6E4D52]',
      deltaIcon: null,
    },
  ]

  return (
    <section
      aria-label="Financial summary"
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
    >
      {cards.map((card) => {
        const Icon = card.icon
        const DeltaIcon = card.deltaIcon

        return (
          <Link
            key={card.id}
            to={card.to}
            title={card.helperTitle || `Open ${card.label}`}
            className="et-ivory-card group rounded-2xl px-4 py-4 sm:px-5 sm:py-4.5 flex items-center gap-3.5 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#B99768]"
          >
            <span
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${card.iconWrap}`}
            >
              <Icon className="h-5 w-5" strokeWidth={1.9} />
            </span>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-[#6E4D52] truncate">{card.label}</p>
              <p className="mt-0.5 text-xl sm:text-2xl font-bold tabular-nums tracking-tight text-[#32151B] truncate">
                {card.amount}
              </p>
              <div className="mt-1 flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-medium truncate ${card.helperClass}`}
                >
                  {DeltaIcon && <DeltaIcon className="h-3 w-3 shrink-0" />}
                  <span className="truncate">{card.helper}</span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#6E4D52] transition-transform group-hover:translate-x-0.5 group-hover:text-[#4A1021]" />
              </div>
            </div>
          </Link>
        )
      })}
    </section>
  )
}
