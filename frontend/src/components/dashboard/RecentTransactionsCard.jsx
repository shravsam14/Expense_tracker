import { ArrowDownLeft, ArrowRight, ArrowUpRight, CreditCard, History, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  EXPENSE_CATEGORY_ICONS,
  INCOME_CATEGORY_ICONS,
  formatCurrency,
  formatDisplayDate,
} from '../../utils/ledger'

export default function RecentTransactionsCard({ recent = [], onAddExpense }) {
  const rows = recent.slice(0, 6)

  return (
    <section
      aria-label="Recent transactions"
      className="et-ivory-card rounded-2xl p-5 sm:px-6 sm:py-5"
    >
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <History className="h-4.5 w-4.5 text-[#4A1021]" />
          <h2 className="font-display text-base sm:text-lg font-semibold text-[#32151B]">
            Recent Transactions
          </h2>
        </div>

        <Link
          to="/expenses"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#4A1021] hover:underline"
        >
          <span>View All</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-dashed border-[#D6BA9F] bg-[#FAF1E8]/60 px-4 py-4">
          <div>
            <p className="text-sm font-semibold text-[#32151B]">No transactions recorded yet</p>
            <p className="text-xs text-[#6E4D52]">
              Your latest recorded expenses and income entries will appear here automatically.
            </p>
          </div>
          {onAddExpense && (
            <button
              type="button"
              onClick={onAddExpense}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#4A1021] px-4 py-2 text-xs font-semibold text-[#F8EBDD] hover:bg-[#310812] transition-colors shrink-0 self-start sm:self-auto cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add First Expense</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {rows.map((tx) => {
            const isIncome = tx.type === 'INCOME'
            const CategoryIcon = isIncome
              ? INCOME_CATEGORY_ICONS[tx.category] || ArrowDownLeft
              : EXPENSE_CATEGORY_ICONS[tx.category] || ArrowUpRight

            return (
              <div
                key={`${tx.type}-${tx.id}`}
                className="grid grid-cols-1 md:grid-cols-12 items-center gap-2.5 md:gap-3 rounded-xl border border-[#E5CEBB] bg-[#FAF1E8]/85 px-4 py-2.5"
              >
                {/* Description + Icon */}
                <div className="md:col-span-4 flex items-center gap-3 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EED9C5] text-[#4A1021]">
                    <CategoryIcon className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-semibold text-[#32151B] truncate">
                    {tx.title}
                  </span>
                </div>

                {/* Category */}
                <div className="md:col-span-2 flex items-center">
                  <span className="inline-flex rounded-full bg-[#F3DDE1] px-2.5 py-0.5 text-[11px] font-semibold text-[#6E162B]">
                    {tx.category}
                  </span>
                </div>

                {/* Date */}
                <div className="md:col-span-2 text-xs text-[#6E4D52]">
                  {formatDisplayDate(tx.date)}
                </div>

                {/* Payment Method / Source */}
                <div className="md:col-span-2 flex items-center gap-1.5 text-xs text-[#5D3C41] truncate">
                  <CreditCard className="h-3.5 w-3.5 shrink-0 text-[#8B6A6E]" />
                  <span className="truncate">{tx.paymentMethodOrSource || '—'}</span>
                </div>

                {/* Amount & Type */}
                <div className="md:col-span-2 flex items-center justify-between md:justify-end gap-2.5">
                  <span
                    className={`text-sm font-bold tabular-nums ${
                      isIncome ? 'text-[#2F7A52]' : 'text-[#A62941]'
                    }`}
                  >
                    {isIncome ? '+' : '-'} {formatCurrency(tx.amount)}
                  </span>

                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      isIncome
                        ? 'bg-[#D7EAD9] text-[#2F7A52]'
                        : 'bg-[#F5D6DB] text-[#9E243C]'
                    }`}
                  >
                    {isIncome ? 'Income' : 'Expense'}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
