import {
  ArrowUpRight,
  Calendar,
  CreditCard,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  User,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import ExpenseFormDialog from '../components/ledger/ExpenseFormDialog'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Input,
  Select,
  SkeletonBlock,
} from '../components/ui'
import { extractApiError } from '../services/api'
import {
  createExpense,
  deleteExpense,
  fetchExpenses,
  updateExpense,
} from '../services/expenseService'
import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_ICONS,
  PAYMENT_METHODS,
  PAYMENT_METHOD_ICONS,
  SORT_OPTIONS,
  formatCurrency,
  formatDateGroupHeader,
  formatDisplayDate,
} from '../utils/ledger'

const INITIAL_FILTERS = {
  search: '',
  category: '',
  paymentMethod: '',
  startDate: '',
  endDate: '',
  sort: 'date:desc',
}

export default function ExpensesPage() {
  const [filters, setFilters] = useState(INITIAL_FILTERS)
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [data, setData] = useState({
    items: [],
    totalCount: 0,
    filteredTotal: 0,
    overallTotal: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editingExpense, setEditingExpense] = useState(null)
  const [deletingExpense, setDeletingExpense] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search)
    }, 250)
    return () => clearTimeout(timer)
  }, [filters.search])

  const loadExpenses = useCallback(async () => {
    setIsLoading(true)
    setError('')
    const [sortBy, sortDir] = filters.sort.split(':')
    try {
      const response = await fetchExpenses({
        category: filters.category,
        paymentMethod: filters.paymentMethod,
        startDate: filters.startDate,
        endDate: filters.endDate,
        search: debouncedSearch,
        sortBy,
        sortDir,
      })
      setData(response)
    } catch (err) {
      setError(extractApiError(err, 'Unable to load expenses.').message)
    } finally {
      setIsLoading(false)
    }
  }, [
    filters.category,
    filters.paymentMethod,
    filters.startDate,
    filters.endDate,
    filters.sort,
    debouncedSearch,
  ])

  useEffect(() => {
    let active = true
    const [sortBy, sortDir] = filters.sort.split(':')
    fetchExpenses({
      category: filters.category,
      paymentMethod: filters.paymentMethod,
      startDate: filters.startDate,
      endDate: filters.endDate,
      search: debouncedSearch,
      sortBy,
      sortDir,
    })
      .then((response) => {
        if (!active) return
        setData(response)
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setError(extractApiError(err, 'Unable to load expenses.').message)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [
    filters.category,
    filters.paymentMethod,
    filters.startDate,
    filters.endDate,
    filters.sort,
    debouncedSearch,
  ])

  const hasActiveFilters = Boolean(
    filters.search.trim() ||
      filters.category ||
      filters.paymentMethod ||
      filters.startDate ||
      filters.endDate ||
      filters.sort !== 'date:desc',
  )

  const topCategories = useMemo(() => {
    const totals = new Map()
    for (const item of data.items) {
      totals.set(item.category, (totals.get(item.category) || 0) + Number(item.amount || 0))
    }
    return Array.from(totals.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
  }, [data.items])

  const groupedByDate = useMemo(() => {
    if (filters.sort.startsWith('amount')) {
      return null
    }
    const groups = new Map()
    for (const item of data.items) {
      const key = item.transactionDate
      if (!groups.has(key)) {
        groups.set(key, { date: key, subtotal: 0, items: [] })
      }
      const group = groups.get(key)
      group.items.push(item)
      group.subtotal += Number(item.amount || 0)
    }
    return Array.from(groups.values())
  }, [data.items, filters.sort])

  const handleFilterChange = (e) => {
    const { name, value } = e.target
    setFilters((prev) => ({ ...prev, [name]: value }))
  }

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS)
    setDebouncedSearch('')
  }

  const handleSaveExpense = async (payload) => {
    setActionError('')
    if (editingExpense) {
      await updateExpense(editingExpense.id, payload)
    } else {
      await createExpense(payload)
    }
    await loadExpenses()
  }

  const handleConfirmDelete = async () => {
    if (!deletingExpense || isDeleting) return
    setIsDeleting(true)
    setActionError('')
    try {
      await deleteExpense(deletingExpense.id)
      setDeletingExpense(null)
      await loadExpenses()
    } catch (err) {
      setActionError(extractApiError(err, 'Unable to delete expense.').message)
      setDeletingExpense(null)
    } finally {
      setIsDeleting(false)
    }
  }

  const openCreateModal = () => {
    setEditingExpense(null)
    setFormOpen(true)
  }

  const openEditModal = (expense) => {
    setEditingExpense(expense)
    setFormOpen(true)
  }

  const renderExpenseRow = (expense) => {
    const CategoryIcon = EXPENSE_CATEGORY_ICONS[expense.category] || ArrowUpRight
    const MethodIcon = PAYMENT_METHOD_ICONS[expense.paymentMethod] || CreditCard

    return (
      <div
        key={expense.id}
        className="group flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[var(--et-border)] bg-[var(--et-surface)] px-4 py-3.5 transition-colors hover:border-[var(--et-sage)]"
      >
        <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--et-border)] bg-[var(--et-elevated)] text-[var(--et-sage)]">
            <CategoryIcon className="h-4 w-4" />
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-[var(--et-text)] break-words">
                {expense.description}
              </p>
              <Badge variant="sage">{expense.category}</Badge>
              {expense.shared && <Badge variant="outline">Shared</Badge>}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--et-muted)]">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {formatDisplayDate(expense.transactionDate)}
              </span>
              <span className="inline-flex items-center gap-1">
                <MethodIcon className="h-3 w-3" />
                {expense.paymentMethod}
              </span>
              {expense.personName && (
                <span className="inline-flex items-center gap-1">
                  <User className="h-3 w-3" />
                  {expense.personName}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-[var(--et-border)]">
          <span className="text-base font-bold tabular-nums text-[var(--et-text)]">
            -{formatCurrency(expense.amount)}
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => openEditModal(expense)}
              aria-label={`Edit ${expense.description}`}
              className="rounded-xl p-2 text-[var(--et-muted)] hover:bg-[var(--et-elevated)] hover:text-[var(--et-text)] transition-colors cursor-pointer"
            >
              <Edit3 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setDeletingExpense(expense)}
              aria-label={`Delete ${expense.description}`}
              className="rounded-xl p-2 text-[var(--et-muted)] hover:bg-[var(--et-error-bg)] hover:text-[var(--et-error)] transition-colors cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header & Action */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--et-sage)]">
            Outgoing Ledger
          </p>
          <h1 className="font-display mt-1 text-3xl font-medium tracking-tight text-[var(--et-text)]">
            Expenses
          </h1>
          <p className="mt-1 text-sm text-[var(--et-muted)]">
            Search, filter, and manage every outgoing transaction in your ledger.
          </p>
        </div>

        <Button variant="primary" size="md" onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          <span>Add Expense</span>
        </Button>
      </div>

      {/* Asymmetric Summary Band */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card variant="forest" className="lg:col-span-7 p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#D4BCB1]">
                {hasActiveFilters ? 'Filtered Expense Total' : 'Total Recorded Expenses'}
              </p>
              <p className="mt-2 text-3xl sm:text-4xl font-bold tabular-nums tracking-tight text-[#F8EBDD]">
                {formatCurrency(data.filteredTotal)}
              </p>
            </div>
            <Badge variant="outline" className="!border-[#713044] !text-[#F3DFCC]">
              {data.totalCount} {data.totalCount === 1 ? 'entry' : 'entries'}
            </Badge>
          </div>

          <div className="mt-6 pt-4 border-t border-[#713044]/60 flex flex-wrap items-center justify-between gap-3 text-xs text-[#D4BCB1]">
            <span>All-time recorded spend</span>
            <span className="font-semibold tabular-nums text-[#F8EBDD]">
              {formatCurrency(data.overallTotal)}
            </span>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Leading Categories (Current View)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {topCategories.length === 0 ? (
              <p className="text-xs text-[var(--et-muted)] py-3">
                Category concentration will appear once expenses are visible in this view.
              </p>
            ) : (
              topCategories.map(([category, amount]) => {
                const total = Number(data.filteredTotal || 0)
                const pct = total > 0 ? Math.round((amount / total) * 100) : 0
                return (
                  <div key={category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[var(--et-text)]">{category}</span>
                      <span className="tabular-nums text-[var(--et-muted)]">
                        {formatCurrency(amount)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--et-elevated)]">
                      <div
                        className="h-full rounded-full bg-[var(--et-sage)] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )
              })
            )}
          </CardContent>
        </Card>
      </section>

      {/* Filter & Search Bar */}
      <Card className="p-4 sm:p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2">
            <Input
              id="expense-search"
              name="search"
              label="Search description"
              type="text"
              value={filters.search}
              onChange={handleFilterChange}
              placeholder="Search by description..."
              icon={Search}
            />
          </div>

          <Select
            id="expense-filter-category"
            name="category"
            label="Category"
            value={filters.category}
            onChange={handleFilterChange}
            placeholder=""
            options={[
              { value: '', label: 'All categories' },
              ...EXPENSE_CATEGORIES.map((c) => ({ value: c, label: c })),
            ]}
          />

          <Select
            id="expense-filter-payment"
            name="paymentMethod"
            label="Payment method"
            value={filters.paymentMethod}
            onChange={handleFilterChange}
            placeholder=""
            options={[
              { value: '', label: 'All methods' },
              ...PAYMENT_METHODS.map((m) => ({ value: m, label: m })),
            ]}
          />

          <Input
            id="expense-filter-start"
            name="startDate"
            label="From date"
            type="date"
            value={filters.startDate}
            onChange={handleFilterChange}
          />

          <Input
            id="expense-filter-end"
            name="endDate"
            label="To date"
            type="date"
            value={filters.endDate}
            onChange={handleFilterChange}
          />
        </div>

        <div className="mt-4 pt-3 border-t border-[var(--et-border)] flex flex-wrap items-center justify-between gap-3">
          <div className="w-full sm:w-52">
            <Select
              id="expense-sort"
              name="sort"
              value={filters.sort}
              onChange={handleFilterChange}
              placeholder=""
              options={SORT_OPTIONS}
            />
          </div>

          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={handleResetFilters}>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset filters</span>
            </Button>
          )}
        </div>
      </Card>

      {actionError && (
        <ErrorState
          title="Action failed"
          message={actionError}
          onRetry={loadExpenses}
        />
      )}

      {/* Transaction Stream */}
      {isLoading ? (
        <div className="space-y-3">
          <SkeletonBlock className="h-18 w-full" />
          <SkeletonBlock className="h-18 w-full" />
          <SkeletonBlock className="h-18 w-full" />
        </div>
      ) : error ? (
        <ErrorState title="Unable to load expenses" message={error} onRetry={loadExpenses} />
      ) : data.items.length === 0 ? (
        <EmptyState
          icon={ArrowUpRight}
          title={hasActiveFilters ? 'No matching expenses found' : 'No expenses recorded yet'}
          description={
            hasActiveFilters
              ? 'Try clearing or widening your search, category, payment method, or date filters.'
              : 'Record your first expense to start tracking where your money goes.'
          }
          actionLabel={hasActiveFilters ? 'Reset filters' : 'Add Expense'}
          onAction={hasActiveFilters ? handleResetFilters : openCreateModal}
        />
      ) : groupedByDate ? (
        <div className="space-y-6">
          {groupedByDate.map((group) => (
            <div key={group.date} className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--et-muted)]">
                  {formatDateGroupHeader(group.date)}
                </h2>
                <span className="text-xs font-semibold tabular-nums text-[var(--et-muted)]">
                  Day total: {formatCurrency(group.subtotal)}
                </span>
              </div>
              <div className="space-y-2.5">{group.items.map(renderExpenseRow)}</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-2.5">{data.items.map(renderExpenseRow)}</div>
      )}

      {/* Add / Edit Dialog */}
      <ExpenseFormDialog
        key={formOpen ? `expense-${editingExpense?.id || 'new'}` : 'closed'}
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false)
          setEditingExpense(null)
        }}
        expense={editingExpense}
        onSubmit={handleSaveExpense}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deletingExpense)}
        onClose={() => !isDeleting && setDeletingExpense(null)}
        onConfirm={handleConfirmDelete}
        title="Delete this expense?"
        description={
          deletingExpense
            ? `Remove "${deletingExpense.description}" (${formatCurrency(deletingExpense.amount)}) permanently?`
            : ''
        }
        confirmLabel="Delete Expense"
        variant="danger"
        loading={isDeleting}
      />
    </div>
  )
}
