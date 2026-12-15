import {
  ArrowDownLeft,
  ArrowUpDown,
  ArrowUpRight,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react-native'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import ExpenseFormModal from '../../components/transactions/ExpenseFormModal'
import IncomeFormModal from '../../components/transactions/IncomeFormModal'
import TransactionFilterModal from '../../components/transactions/TransactionFilterModal'
import {
  getExpenseCategoryIcon,
  getIncomeCategoryIcon,
  getPaymentMethodIcon,
} from '../../components/transactions/transactionIcons'
import {
  AlertMessage,
  BurgundyCard,
  PrimaryButton,
  ScreenContainer,
  SurfaceCard,
} from '../../components/ThemedPrimitives'
import { SORT_OPTIONS } from '../../constants/transactions'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { extractApiError } from '../../services/api'
import { emitLedgerUpdated } from '../../services/ledgerEvents'
import {
  deleteExpense,
  deleteIncome,
  listExpenses,
  listIncomes,
} from '../../services/transactionsService'
import { BRAND_COLORS } from '../../theme/tokens'
import { formatCurrency, formatDisplayDate } from '../../utils/format'

const DEFAULT_FILTERS = {
  category: '',
  paymentMethod: '',
  startDate: '',
  endDate: '',
  sortKey: 'date_desc',
}

export default function TransactionsScreen() {
  const { currency } = useAuth()
  const { colors, isDark } = useTheme()

  const [mode, setMode] = useState('EXPENSE') // 'EXPENSE' | 'INCOME'
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [filtersByMode, setFiltersByMode] = useState({
    EXPENSE: { ...DEFAULT_FILTERS },
    INCOME: { ...DEFAULT_FILTERS },
  })

  const [expenseData, setExpenseData] = useState({
    items: [],
    totalCount: 0,
    filteredTotal: 0,
    overallTotal: 0,
  })
  const [incomeData, setIncomeData] = useState({
    items: [],
    totalCount: 0,
    filteredTotal: 0,
    overallTotal: 0,
    currentMonthTotal: 0,
  })

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [statusBanner, setStatusBanner] = useState('')

  const [filterModalOpen, setFilterModalOpen] = useState(false)
  const [expenseModalOpen, setExpenseModalOpen] = useState(false)
  const [editingExpense, setEditingExpense] = useState(null)
  const [incomeModalOpen, setIncomeModalOpen] = useState(false)
  const [editingIncome, setEditingIncome] = useState(null)

  const bannerTimerRef = useRef(null)

  const showBanner = useCallback((message) => {
    setStatusBanner(message)
    if (bannerTimerRef.current) {
      clearTimeout(bannerTimerRef.current)
    }
    bannerTimerRef.current = setTimeout(() => {
      setStatusBanner('')
    }, 3500)
  }, [])

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) {
        clearTimeout(bannerTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
    }, 280)
    return () => clearTimeout(timer)
  }, [searchInput])

  const activeFilters = filtersByMode[mode]
  const activeSort = useMemo(
    () => SORT_OPTIONS.find((opt) => opt.key === activeFilters.sortKey) || SORT_OPTIONS[0],
    [activeFilters.sortKey],
  )

  const activeFilterCount = useMemo(() => {
    let count = 0
    if (activeFilters.category) count += 1
    if (mode === 'EXPENSE' && activeFilters.paymentMethod) count += 1
    if (activeFilters.startDate || activeFilters.endDate) count += 1
    if (activeFilters.sortKey !== 'date_desc') count += 1
    return count
  }, [activeFilters, mode])

  const hasAnyCriteria = activeFilterCount > 0 || Boolean(debouncedSearch)

  const loadLedger = useCallback(
    async ({ isRefresh = false, targetMode = mode } = {}) => {
      const f = filtersByMode[targetMode]
      const sortMeta = SORT_OPTIONS.find((opt) => opt.key === f.sortKey) || SORT_OPTIONS[0]

      if (isRefresh) {
        setRefreshing(true)
      } else {
        setLoading(true)
      }
      setErrorMsg('')

      try {
        if (targetMode === 'EXPENSE') {
          const res = await listExpenses({
            category: f.category,
            paymentMethod: f.paymentMethod,
            startDate: f.startDate,
            endDate: f.endDate,
            search: debouncedSearch,
            sortBy: sortMeta.sortBy,
            sortDir: sortMeta.sortDir,
          })
          setExpenseData({
            items: Array.isArray(res?.items) ? res.items : [],
            totalCount: res?.totalCount ?? 0,
            filteredTotal: res?.filteredTotal ?? 0,
            overallTotal: res?.overallTotal ?? 0,
          })
        } else {
          const res = await listIncomes({
            category: f.category,
            startDate: f.startDate,
            endDate: f.endDate,
            search: debouncedSearch,
            sortBy: sortMeta.sortBy,
            sortDir: sortMeta.sortDir,
          })
          setIncomeData({
            items: Array.isArray(res?.items) ? res.items : [],
            totalCount: res?.totalCount ?? 0,
            filteredTotal: res?.filteredTotal ?? 0,
            overallTotal: res?.overallTotal ?? 0,
            currentMonthTotal: res?.currentMonthTotal ?? 0,
          })
        }
      } catch (err) {
        setErrorMsg(
          extractApiError(
            err,
            targetMode === 'EXPENSE'
              ? 'Unable to load expenses.'
              : 'Unable to load income history.',
          ).message,
        )
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [mode, filtersByMode, debouncedSearch],
  )

  useEffect(() => {
    loadLedger({ isRefresh: false, targetMode: mode })
  }, [loadLedger, mode])

  const updateCurrentFilters = (nextValues) => {
    setFiltersByMode((prev) => ({
      ...prev,
      [mode]: { ...prev[mode], ...nextValues },
    }))
  }

  const resetAllFilters = () => {
    setSearchInput('')
    setDebouncedSearch('')
    setFiltersByMode((prev) => ({
      ...prev,
      [mode]: { ...DEFAULT_FILTERS },
    }))
  }

  const cycleSortOrder = () => {
    const idx = SORT_OPTIONS.findIndex((opt) => opt.key === activeFilters.sortKey)
    const next = SORT_OPTIONS[(idx + 1) % SORT_OPTIONS.length]
    updateCurrentFilters({ sortKey: next.key })
  }

  const handleOpenAdd = () => {
    if (mode === 'EXPENSE') {
      setEditingExpense(null)
      setExpenseModalOpen(true)
    } else {
      setEditingIncome(null)
      setIncomeModalOpen(true)
    }
  }

  const handleOpenEdit = (item) => {
    if (mode === 'EXPENSE') {
      setEditingExpense(item)
      setExpenseModalOpen(true)
    } else {
      setEditingIncome(item)
      setIncomeModalOpen(true)
    }
  }

  const handleFormSuccess = (_, actionType) => {
    emitLedgerUpdated(mode === 'EXPENSE' ? 'expense' : 'income')
    loadLedger({ isRefresh: true, targetMode: mode })
    const noun = mode === 'EXPENSE' ? 'Expense' : 'Income'
    showBanner(`${noun} ${actionType === 'updated' ? 'updated' : 'added'} successfully.`)
  }

  const confirmDeleteItem = (item) => {
    const noun = mode === 'EXPENSE' ? 'Expense' : 'Income'
    const amountLabel = formatCurrency(item.amount, currency)
    Alert.alert(
      `Delete ${noun}?`,
      `Remove "${item.description}" (${amountLabel}) permanently? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeletingId(item.id)
            setErrorMsg('')
            try {
              if (mode === 'EXPENSE') {
                await deleteExpense(item.id)
              } else {
                await deleteIncome(item.id)
              }
              emitLedgerUpdated(mode === 'EXPENSE' ? 'expense' : 'income')
              await loadLedger({ isRefresh: true, targetMode: mode })
              showBanner(`${noun} deleted.`)
            } catch (err) {
              setErrorMsg(
                extractApiError(err, `Failed to delete ${noun.toLowerCase()}.`).message,
              )
            } finally {
              setDeletingId(null)
            }
          },
        },
      ],
    )
  }

  const currentItems = mode === 'EXPENSE' ? expenseData.items : incomeData.items

  const renderTransactionCard = ({ item }) => {
    const isExpense = mode === 'EXPENSE'
    const CategoryIcon = isExpense
      ? getExpenseCategoryIcon(item.category)
      : getIncomeCategoryIcon(item.category)
    const PaymentIcon = isExpense ? getPaymentMethodIcon(item.paymentMethod) : null
    const dateValue = isExpense ? item.transactionDate : item.incomeDate
    const isBusy = deletingId === item.id

    return (
      <SurfaceCard style={styles.txCard}>
        <Pressable
          onPress={() => handleOpenEdit(item)}
          style={({ pressed }) => [{ opacity: pressed ? 0.92 : 1 }]}
        >
          <View style={styles.txTopRow}>
            <View
              style={[
                styles.txIconCircle,
                {
                  backgroundColor: isExpense
                    ? colors.errorBg
                    : colors.successBg,
                },
              ]}
            >
              <CategoryIcon
                size={19}
                color={isExpense ? colors.error : colors.success}
                strokeWidth={2.1}
              />
            </View>

            <View style={styles.txMainCol}>
              <View style={styles.txTitleRow}>
                <Text
                  style={[styles.txDescription, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {item.description}
                </Text>
                <Text
                  style={[
                    styles.txAmount,
                    { color: isExpense ? colors.error : colors.success },
                  ]}
                >
                  {isExpense ? '-' : '+'}
                  {formatCurrency(item.amount, currency)}
                </Text>
              </View>

              <View style={styles.txSubRow}>
                <Text style={[styles.txMetaText, { color: colors.textMuted }]}>
                  {item.category} · {formatDisplayDate(dateValue)}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.badgesAndActionsRow}>
            <View style={styles.badgesWrap}>
              {isExpense && item.paymentMethod ? (
                <View
                  style={[
                    styles.metaPill,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  {PaymentIcon ? (
                    <PaymentIcon size={12} color={colors.accent} />
                  ) : null}
                  <Text style={[styles.metaPillText, { color: colors.text }]}>
                    {item.paymentMethod}
                  </Text>
                </View>
              ) : null}

              {isExpense && item.personName ? (
                <View
                  style={[
                    styles.metaPill,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <User size={12} color={colors.accent} />
                  <Text style={[styles.metaPillText, { color: colors.text }]}>
                    {item.personName}
                  </Text>
                </View>
              ) : null}

              {isExpense && item.shared ? (
                <View
                  style={[
                    styles.metaPill,
                    {
                      backgroundColor: colors.accentSoft,
                      borderColor: colors.accent,
                    },
                  ]}
                >
                  <Users size={12} color={colors.accent} />
                  <Text style={[styles.metaPillText, { color: colors.accent }]}>
                    Shared
                  </Text>
                </View>
              ) : null}

              {!isExpense && item.sourceName ? (
                <View
                  style={[
                    styles.metaPill,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.metaPillText, { color: colors.text }]}>
                    Source: {item.sourceName}
                  </Text>
                </View>
              ) : null}
            </View>

            <View style={styles.cardActions}>
              <Pressable
                onPress={() => handleOpenEdit(item)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={`Edit ${item.description}`}
                style={({ pressed }) => [
                  styles.iconActionBtn,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: colors.border,
                    opacity: pressed ? 0.72 : 1,
                  },
                ]}
              >
                <Pencil size={15} color={colors.accent} />
              </Pressable>

              <Pressable
                onPress={() => confirmDeleteItem(item)}
                disabled={isBusy}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={`Delete ${item.description}`}
                style={({ pressed }) => [
                  styles.iconActionBtn,
                  {
                    backgroundColor: colors.errorBg,
                    borderColor: colors.error,
                    opacity: isBusy ? 0.5 : pressed ? 0.72 : 1,
                  },
                ]}
              >
                {isBusy ? (
                  <ActivityIndicator size="small" color={colors.error} />
                ) : (
                  <Trash2 size={15} color={colors.error} />
                )}
              </Pressable>
            </View>
          </View>
        </Pressable>
      </SurfaceCard>
    )
  }

  const listHeader = (
    <View style={styles.listHeaderStack}>
      {/* Page Title & Primary Add CTA */}
      <View style={styles.topHeaderRow}>
        <View style={styles.titleBlock}>
          <Text style={[styles.eyebrow, { color: colors.accent }]}>Ledger</Text>
          <Text style={[styles.pageTitle, { color: colors.text }]}>Transactions</Text>
        </View>
        <Pressable
          onPress={handleOpenAdd}
          accessibilityRole="button"
          accessibilityLabel={mode === 'EXPENSE' ? 'Add Expense' : 'Add Income'}
          style={({ pressed }) => [
            styles.addPillBtn,
            {
              backgroundColor: BRAND_COLORS.champagne,
              borderColor: BRAND_COLORS.mutedGold,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Plus size={17} color={BRAND_COLORS.deepWine} strokeWidth={2.5} />
          <Text style={styles.addPillText}>
            {mode === 'EXPENSE' ? 'Add Expense' : 'Add Income'}
          </Text>
        </Pressable>
      </View>

      {/* Expenses vs Income Segmented Switcher */}
      <View
        style={[
          styles.segmentedWrap,
          {
            backgroundColor: isDark ? BRAND_COLORS.darkPlum : BRAND_COLORS.parchment,
            borderColor: colors.borderStrong,
          },
        ]}
      >
        {[
          { key: 'EXPENSE', label: 'Expenses', Icon: ArrowUpRight },
          { key: 'INCOME', label: 'Income', Icon: ArrowDownLeft },
        ].map((tab) => {
          const active = mode === tab.key
          const Icon = tab.Icon
          return (
            <Pressable
              key={tab.key}
              onPress={() => setMode(tab.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={[
                styles.segmentBtn,
                active && {
                  backgroundColor: isDark
                    ? BRAND_COLORS.burgundy
                    : BRAND_COLORS.burgundy,
                  borderColor: BRAND_COLORS.champagne,
                },
              ]}
            >
              <Icon
                size={16}
                color={
                  active
                    ? BRAND_COLORS.champagne
                    : isDark
                      ? colors.textMuted
                      : BRAND_COLORS.darkText
                }
                strokeWidth={2.2}
              />
              <Text
                style={[
                  styles.segmentLabel,
                  {
                    color: active
                      ? BRAND_COLORS.warmIvory
                      : isDark
                        ? colors.textMuted
                        : BRAND_COLORS.darkText,
                  },
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          )
        })}
      </View>

      {statusBanner ? <AlertMessage type="success" message={statusBanner} /> : null}
      {errorMsg && currentItems.length > 0 ? (
        <AlertMessage type="error" message={errorMsg} />
      ) : null}

      {/* Summary Hero Card */}
      <BurgundyCard style={styles.summaryCard}>
        {mode === 'EXPENSE' ? (
          <>
            <View style={styles.summaryTopRow}>
              <View style={styles.summaryPrimaryCol}>
                <Text style={styles.summaryEyebrow}>
                  {hasAnyCriteria ? 'Filtered Expenses' : 'Total Expenses'}
                </Text>
                <Text style={styles.summaryBigAmount} numberOfLines={1} adjustsFontSizeToFit>
                  {formatCurrency(expenseData.filteredTotal, currency)}
                </Text>
              </View>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>
                  {expenseData.totalCount}{' '}
                  {expenseData.totalCount === 1 ? 'record' : 'records'}
                </Text>
              </View>
            </View>
            <View style={styles.summaryFooterRow}>
              <Text style={styles.summarySecondaryText}>
                Overall lifetime spent:{' '}
                <Text style={styles.summarySecondaryStrong}>
                  {formatCurrency(expenseData.overallTotal, currency)}
                </Text>
              </Text>
            </View>
          </>
        ) : (
          <>
            <View style={styles.summaryTopRow}>
              <View style={styles.summaryPrimaryCol}>
                <Text style={styles.summaryEyebrow}>This Month&apos;s Income</Text>
                <Text style={styles.summaryBigAmount} numberOfLines={1} adjustsFontSizeToFit>
                  {formatCurrency(incomeData.currentMonthTotal, currency)}
                </Text>
              </View>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>
                  {incomeData.totalCount}{' '}
                  {incomeData.totalCount === 1 ? 'entry' : 'entries'}
                </Text>
              </View>
            </View>
            <View style={styles.summaryFooterRow}>
              <Text style={styles.summarySecondaryText}>
                {hasAnyCriteria ? 'Filtered: ' : 'All-time: '}
                <Text style={styles.summarySecondaryStrong}>
                  {formatCurrency(
                    hasAnyCriteria
                      ? incomeData.filteredTotal
                      : incomeData.overallTotal,
                    currency,
                  )}
                </Text>
              </Text>
              {hasAnyCriteria ? (
                <Text style={styles.summarySecondaryText}>
                  Total:{' '}
                  <Text style={styles.summarySecondaryStrong}>
                    {formatCurrency(incomeData.overallTotal, currency)}
                  </Text>
                </Text>
              ) : null}
            </View>
          </>
        )}
      </BurgundyCard>

      {/* Search, Filter & Sort Toolbar */}
      <View style={styles.toolbarRow}>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Search size={17} color={colors.textMuted} />
          <TextInput
            value={searchInput}
            onChangeText={setSearchInput}
            placeholder={
              mode === 'EXPENSE'
                ? 'Search expense description...'
                : 'Search income description...'
            }
            placeholderTextColor={colors.textMuted}
            returnKeyType="search"
            style={[styles.searchInput, { color: colors.text }]}
          />
          {searchInput ? (
            <Pressable
              onPress={() => {
                setSearchInput('')
                setDebouncedSearch('')
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
            >
              <X size={16} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>

        <Pressable
          onPress={() => setFilterModalOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Open filter options"
          style={[
            styles.toolButton,
            {
              backgroundColor:
                activeFilterCount > 0 ? colors.accentSoft : colors.surface,
              borderColor:
                activeFilterCount > 0 ? colors.accent : colors.border,
            },
          ]}
        >
          <SlidersHorizontal
            size={17}
            color={activeFilterCount > 0 ? colors.accent : colors.text}
          />
          {activeFilterCount > 0 ? (
            <View style={styles.filterBadgeDot}>
              <Text style={styles.filterBadgeNum}>{activeFilterCount}</Text>
            </View>
          ) : null}
        </Pressable>

        <Pressable
          onPress={cycleSortOrder}
          accessibilityRole="button"
          accessibilityLabel={`Sort order: ${activeSort.label}`}
          style={[
            styles.sortPill,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <ArrowUpDown size={15} color={colors.accent} />
          <Text style={[styles.sortPillText, { color: colors.text }]} numberOfLines={1}>
            {activeSort.key === 'date_desc'
              ? 'Newest'
              : activeSort.key === 'date_asc'
                ? 'Oldest'
                : activeSort.key === 'amount_desc'
                  ? 'High ₹'
                  : 'Low ₹'}
          </Text>
        </Pressable>
      </View>

      {/* Active Filter Chips */}
      {hasAnyCriteria ? (
        <View style={styles.activeFiltersRow}>
          {activeFilters.category ? (
            <Pressable
              onPress={() => updateCurrentFilters({ category: '' })}
              style={[
                styles.activeChip,
                { backgroundColor: colors.accentSoft, borderColor: colors.accent },
              ]}
            >
              <Text style={[styles.activeChipText, { color: colors.accent }]}>
                {activeFilters.category} ×
              </Text>
            </Pressable>
          ) : null}
          {mode === 'EXPENSE' && activeFilters.paymentMethod ? (
            <Pressable
              onPress={() => updateCurrentFilters({ paymentMethod: '' })}
              style={[
                styles.activeChip,
                { backgroundColor: colors.accentSoft, borderColor: colors.accent },
              ]}
            >
              <Text style={[styles.activeChipText, { color: colors.accent }]}>
                {activeFilters.paymentMethod} ×
              </Text>
            </Pressable>
          ) : null}
          {activeFilters.startDate || activeFilters.endDate ? (
            <Pressable
              onPress={() => updateCurrentFilters({ startDate: '', endDate: '' })}
              style={[
                styles.activeChip,
                { backgroundColor: colors.accentSoft, borderColor: colors.accent },
              ]}
            >
              <Text style={[styles.activeChipText, { color: colors.accent }]}>
                {activeFilters.startDate ? formatDisplayDate(activeFilters.startDate) : 'Any'} →{' '}
                {activeFilters.endDate ? formatDisplayDate(activeFilters.endDate) : 'Any'} ×
              </Text>
            </Pressable>
          ) : null}
          <Pressable onPress={resetAllFilters} hitSlop={6}>
            <Text style={[styles.resetText, { color: colors.accent }]}>Reset all</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  )

  const renderEmptyState = () => {
    if (loading) {
      return (
        <SurfaceCard style={styles.stateBox}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={[styles.stateBody, { color: colors.textMuted }]}>
            Loading your {mode === 'EXPENSE' ? 'expenses' : 'income records'}...
          </Text>
        </SurfaceCard>
      )
    }

    if (errorMsg) {
      return (
        <SurfaceCard style={styles.stateBox}>
          <AlertMessage type="error" message={errorMsg} />
          <PrimaryButton
            title="Retry"
            icon={RefreshCw}
            onPress={() => loadLedger({ isRefresh: false, targetMode: mode })}
            style={styles.stateBtn}
          />
        </SurfaceCard>
      )
    }

    return (
      <SurfaceCard style={styles.stateBox}>
        <View style={[styles.emptyIconCircle, { backgroundColor: colors.accentSoft }]}>
          {mode === 'EXPENSE' ? (
            <ArrowUpRight size={26} color={colors.accent} />
          ) : (
            <ArrowDownLeft size={26} color={colors.accent} />
          )}
        </View>
        <Text style={[styles.stateTitle, { color: colors.text }]}>
          {hasAnyCriteria
            ? `No matching ${mode === 'EXPENSE' ? 'expenses' : 'income entries'}`
            : mode === 'EXPENSE'
              ? 'No expenses recorded yet'
              : 'No income recorded yet'}
        </Text>
        <Text style={[styles.stateBody, { color: colors.textMuted }]}>
          {hasAnyCriteria
            ? 'Try adjusting or clearing your search query and active filters.'
            : mode === 'EXPENSE'
              ? 'Tap Add Expense above to record your first purchase or bill payment.'
              : 'Tap Add Income above to record your salary, freelance earnings, or gifts.'}
        </Text>
        {hasAnyCriteria ? (
          <PrimaryButton
            title="Clear Filters"
            variant="outline"
            onPress={resetAllFilters}
            style={styles.stateBtn}
          />
        ) : (
          <PrimaryButton
            title={mode === 'EXPENSE' ? 'Add First Expense' : 'Add First Income'}
            icon={Plus}
            variant="champagne"
            onPress={handleOpenAdd}
            style={styles.stateBtn}
          />
        )}
      </SurfaceCard>
    )
  }

  return (
    <ScreenContainer>
      <FlatList
        data={loading ? [] : currentItems}
        keyExtractor={(item) => `${mode}-${item.id}`}
        renderItem={renderTransactionCard}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={renderEmptyState}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadLedger({ isRefresh: true, targetMode: mode })}
            tintColor={colors.accent}
            colors={[BRAND_COLORS.burgundy]}
          />
        }
      />

      <TransactionFilterModal
        visible={filterModalOpen}
        mode={mode}
        filters={activeFilters}
        onApply={(nextFilters) => updateCurrentFilters(nextFilters)}
        onReset={resetAllFilters}
        onClose={() => setFilterModalOpen(false)}
      />

      <ExpenseFormModal
        visible={expenseModalOpen}
        initialExpense={editingExpense}
        onSuccess={handleFormSuccess}
        onClose={() => {
          setExpenseModalOpen(false)
          setEditingExpense(null)
        }}
      />

      <IncomeFormModal
        visible={incomeModalOpen}
        initialIncome={editingIncome}
        onSuccess={handleFormSuccess}
        onClose={() => {
          setIncomeModalOpen(false)
          setEditingIncome(null)
        }}
      />
    </ScreenContainer>
  )
}

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 32,
    gap: 10,
  },
  listHeaderStack: {
    gap: 12,
    marginBottom: 4,
  },
  topHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  titleBlock: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  pageTitle: {
    fontSize: 27,
    fontWeight: '700',
    marginTop: 1,
  },
  addPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  addPillText: {
    color: BRAND_COLORS.deepWine,
    fontSize: 13.5,
    fontWeight: '700',
  },
  segmentedWrap: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 16,
    borderWidth: 1,
    gap: 6,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  segmentLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  summaryCard: {
    padding: 16,
    gap: 10,
  },
  summaryTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  summaryPrimaryCol: {
    flex: 1,
    gap: 4,
  },
  summaryEyebrow: {
    color: BRAND_COLORS.champagne,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  summaryBigAmount: {
    color: BRAND_COLORS.warmIvory,
    fontSize: 28,
    fontWeight: '800',
  },
  countBadge: {
    backgroundColor: 'rgba(216, 181, 138, 0.16)',
    borderColor: 'rgba(216, 181, 138, 0.35)',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  countBadgeText: {
    color: BRAND_COLORS.champagne,
    fontSize: 12,
    fontWeight: '700',
  },
  summaryFooterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(216, 181, 138, 0.25)',
    paddingTop: 9,
  },
  summarySecondaryText: {
    color: BRAND_COLORS.secondaryMuted,
    fontSize: 12.5,
  },
  summarySecondaryStrong: {
    color: BRAND_COLORS.warmIvory,
    fontWeight: '700',
  },
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  toolButton: {
    width: 44,
    height: 44,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBadgeDot: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: BRAND_COLORS.champagne,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  filterBadgeNum: {
    color: BRAND_COLORS.deepWine,
    fontSize: 10.5,
    fontWeight: '800',
  },
  sortPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 44,
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: 11,
  },
  sortPillText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  activeFiltersRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 7,
  },
  activeChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  activeChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  resetText: {
    fontSize: 12.5,
    fontWeight: '700',
    paddingHorizontal: 4,
  },
  txCard: {
    padding: 14,
    gap: 10,
  },
  txTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  txIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txMainCol: {
    flex: 1,
    gap: 3,
  },
  txTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  txDescription: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
  },
  txAmount: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  txSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  txMetaText: {
    fontSize: 12.5,
  },
  badgesAndActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 9,
  },
  badgesWrap: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  metaPillText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  iconActionBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateBox: {
    padding: 24,
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
  },
  emptyIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateTitle: {
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  stateBody: {
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
  },
  stateBtn: {
    alignSelf: 'stretch',
    marginTop: 4,
  },
})
