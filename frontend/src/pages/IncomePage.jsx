import {
  ArrowDownLeft,
  Building2,
  Calendar,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  TrendingUp,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import IncomeFormDialog from '../components/ledger/IncomeFormDialog'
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
  createIncome,
  deleteIncome,
  fetchIncomes,
  updateIncome,
} from '../services/incomeService'
import {
  INCOME_CATEGORIES,
  INCOME_CATEGORY_ICONS,
  SORT_OPTIONS,
  formatCurrency,
  formatDisplayDate,
} from '../utils/ledger'

const INITIAL_FILTERS = {
  search: '',
  category: '',
  startDate: '',
  endDate: '',
  sort: 'date:desc',
}

export default function IncomePage() {
  const [filters, setFilters] = useState(INITIAL_FILTERS)
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [data, setData] = useState({
    items: [],
    totalCount: 0,
    filteredTotal: 0,
    overallTotal: 0,
    currentMonthTotal: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editingIncome, setEditingIncome] = useState(null)
  const [deletingIncome, setDeletingIncome] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search)
    }, 250)
    return () => clearTimeout(timer)
  }, [filters.search])

  const loadIncomes = useCallback(async () => {
    setIsLoading(true)
    setError('')
    const [sortBy, sortDir] = filters.sort.split(':')
    try {
      const response = await fetchIncomes({
        category: filters.category,
        startDate: filters.startDate,
        endDate: filters.endDate,
        search: debouncedSearch,
        sortBy,
        sortDir,
      })
      setData(response)
    } catch (err) {
      setError(extractApiError(err, 'Unable to load income history.').message)
    } finally {
      setIsLoading(false)
    }
  }, [
    filters.category,
    filters.startDate,
    filters.endDate,
    filters.sort,
    debouncedSearch,
  ])

  useEffect(() => {
    let active = true
    const [sortBy, sortDir] = filters.sort.split(':')
    fetchIncomes({
      category: filters.category,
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
        setError(extractApiError(err, 'Unable to load income history.').message)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [
    filters.category,
    filters.startDate,
    filters.endDate,
    filters.sort,
    debouncedSearch,
  ])

  const hasActiveFilters = Boolean(
    filters.search.trim() ||
      filters.category ||
      filters.startDate ||
      filters.endDate ||
      filters.sort !== 'date:desc',
  )

  const categoryBreakdown = useMemo(() => {
    const map = new Map()
    for (const item of data.items) {
      map.set(item.category, (map.get(item.category) || 0) + Number(item.amount || 0))
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1])
  }, [data.items])

  const handleFilterChange = (e) => {
    const { name, value } = e.target
    setFilters((prev) => ({ ...prev, [name]: value }))
  }

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS)
    setDebouncedSearch('')
  }

  const handleSaveIncome = async (payload) => {
    setActionError('')
    if (editingIncome) {
      await updateIncome(editingIncome.id, payload)
    } else {
      await createIncome(payload)
    }
    await loadIncomes()
  }

  const handleConfirmDelete = async () => {
    if (!deletingIncome || isDeleting) return
    setIsDeleting(true)
    setActionError('')
    try {
      await deleteIncome(deletingIncome.id)
      setDeletingIncome(null)
      await loadIncomes()
    } catch (err) {
      setActionError(extractApiError(err, 'Unable to delete income record.').message)
      setDeletingIncome(null)
    } finally {
      setIsDeleting(false)
    }
  }

  const openCreateModal = () => {
    setEditingIncome(null)
    setFormOpen(true)
  }

  const openEditModal = (income) => {
    setEditingIncome(income)
    setFormOpen(true)
  }

  return (
    <div className="space-y-6">
      {/* Header & Action */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--et-success)]">
            Incoming Cashflow
          </p>
          <h1 className="font-display mt-1 text-3xl font-medium tracking-tight text-[var(--et-text)]">
            Income
          </h1>
          <p className="mt-1 text-sm text-[var(--et-muted)]">
            Track earnings, monthly inflows, and individual income sources.
          </p>
        </div>

        <Button variant="primary" size="md" onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          <span>Add Income</span>
        </Button>
      </div>

      {/* Dual Summary + Source Mix */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card variant="forest" className="lg:col-span-6 p-6 flex flex-col justify-between">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#D4BCB1]">
                {hasActiveFilters ? 'Filtered Income' : 'Total Income'}
              </p>
              <p className="mt-2 text-2xl sm:text-3xl font-bold tabular-nums text-[#F8EBDD]">
                {formatCurrency(data.filteredTotal)}
              </p>
              <p className="mt-1 text-xs text-[#D4BCB1]">
                All-time: {formatCurrency(data.overallTotal)}
              </p>
            </div>

            <div className="sm:border-l sm:border-[#713044]/60 sm:pl-5">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#D8B58A]">
                <TrendingUp className="h-3.5 w-3.5 text-[#75B38E]" />
                This Month
              </div>
              <p className="mt-2 text-2xl sm:text-3xl font-bold tabular-nums text-[#75B38E]">
                {formatCurrency(data.currentMonthTotal)}
              </p>
              <p className="mt-1 text-xs text-[#D4BCB1]">
                Current calendar month inflow
              </p>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[#713044]/60 flex items-center justify-between text-xs text-[#D4BCB1]">
            <span>Displayed records</span>
            <Badge variant="success" dot>
              {data.totalCount} {data.totalCount === 1 ? 'entry' : 'entries'}
            </Badge>
          </div>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Inflow by Category</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {categoryBreakdown.length === 0 ? (
              <p className="text-xs text-[var(--et-muted)] py-3">
                Category distribution will display here as you log income entries.
              </p>
            ) : (
              categoryBreakdown.slice(0, 4).map(([category, amount]) => {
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
                        className="h-full rounded-full bg-[var(--et-success)] transition-all duration-300"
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

      {/* Search & Filter Toolbar */}
      <Card className="p-4 sm:p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2">
            <Input
              id="income-search"
              name="search"
              label="Search description"
              type="text"
              value={filters.search}
              onChange={handleFilterChange}
              placeholder="Search income records..."
              icon={Search}
            />
          </div>

          <Select
            id="income-filter-category"
            name="category"
            label="Category"
            value={filters.category}
            onChange={handleFilterChange}
            placeholder=""
            options={[
              { value: '', label: 'All categories' },
              ...INCOME_CATEGORIES.map((c) => ({ value: c, label: c })),
            ]}
          />

          <Input
            id="income-filter-start"
            name="startDate"
            label="From date"
            type="date"
            value={filters.startDate}
            onChange={handleFilterChange}
          />

          <Input
            id="income-filter-end"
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
              id="income-sort"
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
          onRetry={loadIncomes}
        />
      )}

      {/* Income History Stream */}
      {isLoading ? (
        <div className="space-y-3">
          <SkeletonBlock className="h-18 w-full" />
          <SkeletonBlock className="h-18 w-full" />
          <SkeletonBlock className="h-18 w-full" />
        </div>
      ) : error ? (
        <ErrorState title="Unable to load income history" message={error} onRetry={loadIncomes} />
      ) : data.items.length === 0 ? (
        <EmptyState
          icon={ArrowDownLeft}
          title={hasActiveFilters ? 'No matching income records' : 'No income recorded yet'}
          description={
            hasActiveFilters
              ? 'Adjust your search, category, or date range filters to view records.'
              : 'Log your first salary, freelance payment, or inflow to begin tracking income.'
          }
          actionLabel={hasActiveFilters ? 'Reset filters' : 'Add Income'}
          onAction={hasActiveFilters ? handleResetFilters : openCreateModal}
        />
      ) : (
        <div className="space-y-2.5">
          {data.items.map((income) => {
            const CategoryIcon = INCOME_CATEGORY_ICONS[income.category] || ArrowDownLeft
            return (
              <div
                key={income.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[var(--et-border)] bg-[var(--et-surface)] px-4 py-3.5 transition-colors hover:border-[var(--et-success)]"
              >
                <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--et-success-border)] bg-[var(--et-success-bg)] text-[var(--et-success)]">
                    <CategoryIcon className="h-4 w-4" />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[var(--et-text)] break-words">
                        {income.description}
                      </p>
                      <Badge variant="success">{income.category}</Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--et-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatDisplayDate(income.incomeDate)}
                      </span>
                      {income.sourceName && (
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="h-3 w-3" />
                          {income.sourceName}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-[var(--et-border)]">
                  <span className="text-base font-bold tabular-nums text-[var(--et-success)]">
                    +{formatCurrency(income.amount)}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(income)}
                      aria-label={`Edit ${income.description}`}
                      className="rounded-xl p-2 text-[var(--et-muted)] hover:bg-[var(--et-elevated)] hover:text-[var(--et-text)] transition-colors cursor-pointer"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingIncome(income)}
                      aria-label={`Delete ${income.description}`}
                      className="rounded-xl p-2 text-[var(--et-muted)] hover:bg-[var(--et-error-bg)] hover:text-[var(--et-error)] transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Add / Edit Dialog */}
      <IncomeFormDialog
        key={formOpen ? `income-${editingIncome?.id || 'new'}` : 'closed'}
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false)
          setEditingIncome(null)
        }}
        income={editingIncome}
        onSubmit={handleSaveIncome}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deletingIncome)}
        onClose={() => !isDeleting && setDeletingIncome(null)}
        onConfirm={handleConfirmDelete}
        title="Delete this income entry?"
        description={
          deletingIncome
            ? `Remove "${deletingIncome.description}" (${formatCurrency(deletingIncome.amount)}) permanently?`
            : ''
        }
        confirmLabel="Delete Income"
        variant="danger"
        loading={isDeleting}
      />
    </div>
  )
}
