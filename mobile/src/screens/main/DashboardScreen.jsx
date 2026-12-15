import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  PiggyBank,
  RefreshCw,
  Settings,
  Wallet,
} from 'lucide-react-native'
import { useCallback, useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import {
  AlertMessage,
  AvatarBadge,
  BurgundyCard,
  IvoryCard,
  PrimaryButton,
  ScreenContainer,
  SurfaceCard,
  ThemeTogglePill,
} from '../../components/ThemedPrimitives'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { extractApiError } from '../../services/api'
import { subscribeLedgerUpdated } from '../../services/ledgerEvents'
import {
  fetchDashboardOverview,
  fetchRecentTransactions,
  fetchSavingsProgress,
  fetchUpcomingPayments,
} from '../../services/dashboardService'
import { BRAND_COLORS } from '../../theme/tokens'
import { formatCurrency, formatDisplayDate, getTimeGreeting } from '../../utils/format'

export default function DashboardScreen({ navigation }) {
  const { user, profile, currency, avatarSource } = useAuth()
  const { colors, isDark } = useTheme()

  const [overview, setOverview] = useState(null)
  const [recent, setRecent] = useState([])
  const [upcoming, setUpcoming] = useState([])
  const [savings, setSavings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true)
    } else {
      setLoading(true)
    }
    setError('')
    try {
      const [ovRes, recRes, upRes, savRes] = await Promise.all([
        fetchDashboardOverview(),
        fetchRecentTransactions(),
        fetchUpcomingPayments(),
        fetchSavingsProgress(),
      ])
      setOverview(ovRes)
      setRecent(Array.isArray(recRes) ? recRes : [])
      setUpcoming(Array.isArray(upRes) ? upRes : [])
      setSavings(savRes)
    } catch (err) {
      setError(extractApiError(err, 'Unable to load dashboard overview.').message)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadDashboard(false)
  }, [loadDashboard])

  useEffect(() => {
    return subscribeLedgerUpdated(() => {
      loadDashboard(true)
    })
  }, [loadDashboard])

  const firstName =
    profile?.displayName?.trim() ||
    user?.fullName?.trim()?.split(/\s+/)[0] ||
    'Member'

  const summaryCards = [
    {
      key: 'available',
      label: 'Money Available',
      value: formatCurrency(overview?.calculatedBalance ?? 0, currency),
      caption: 'Calculated net balance',
      icon: Wallet,
      iconBg: '#4A1021',
      iconColor: BRAND_COLORS.champagne,
    },
    {
      key: 'spent',
      label: 'Money Spent',
      value: formatCurrency(overview?.currentMonthExpenses ?? 0, currency),
      caption: 'This month expenses',
      icon: ArrowUpRight,
      iconBg: 'rgba(166, 41, 65, 0.14)',
      iconColor: BRAND_COLORS.danger,
    },
    {
      key: 'received',
      label: 'Money Received',
      value: formatCurrency(overview?.currentMonthIncome ?? 0, currency),
      caption: 'This month income',
      icon: ArrowDownLeft,
      iconBg: 'rgba(47, 122, 82, 0.16)',
      iconColor: BRAND_COLORS.success,
    },
    {
      key: 'saved',
      label: 'Money Saved',
      value: formatCurrency(overview?.totalActiveSavings ?? 0, currency),
      caption: `${overview?.activeSavingsGoalsCount ?? 0} active goal(s)`,
      icon: PiggyBank,
      iconBg: 'rgba(185, 151, 104, 0.2)',
      iconColor: BRAND_COLORS.burgundy,
    },
  ]

  const primaryGoal = savings?.items?.[0] || null
  const primaryGoalPct = primaryGoal
    ? Math.min(100, Number(primaryGoal.progressPercentage || 0))
    : 0

  return (
    <ScreenContainer>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadDashboard(true)}
            tintColor={colors.accent}
            colors={[BRAND_COLORS.burgundy]}
          />
        }
      >
        {/* Top Greeting & Profile Shortcut */}
        <View style={styles.headerRow}>
          <View style={styles.greetingTextWrap}>
            <Text style={[styles.greetingTitle, { color: colors.text }]}>
              {getTimeGreeting()}, {firstName}
            </Text>
            <Text style={[styles.greetingSub, { color: colors.textMuted }]}>
              Live picture of your finances
            </Text>
          </View>

          <View style={styles.headerActions}>
            <ThemeTogglePill />
            <Pressable
              onPress={() => navigation.navigate('Profile')}
              accessibilityRole="button"
              accessibilityLabel="Open profile"
            >
              <AvatarBadge
                source={avatarSource}
                fullName={user?.fullName}
                email={user?.email}
                size={40}
              />
            </Pressable>
          </View>
        </View>

        {loading && !overview ? (
          <SurfaceCard style={styles.loadingCard}>
            <ActivityIndicator size="large" color={colors.accent} />
            <Text style={[styles.loadingLabel, { color: colors.textMuted }]}>
              Loading your live MySQL financial overview...
            </Text>
          </SurfaceCard>
        ) : error && !overview ? (
          <SurfaceCard style={styles.errorCard}>
            <AlertMessage type="error" message={error} />
            <PrimaryButton
              title="Retry Connection"
              icon={RefreshCw}
              onPress={() => loadDashboard(false)}
            />
          </SurfaceCard>
        ) : (
          <>
            {Boolean(error) && <AlertMessage type="error" message={error} />}

            {/* 2x2 Summary Cards */}
            <View style={styles.summaryGrid}>
              {summaryCards.map((card) => {
                const Icon = card.icon
                return (
                  <IvoryCard key={card.key} style={styles.summaryCard}>
                    <View style={styles.summaryHeader}>
                      <View
                        style={[
                          styles.summaryIconBox,
                          { backgroundColor: card.iconBg },
                        ]}
                      >
                        <Icon size={17} color={card.iconColor} strokeWidth={2.1} />
                      </View>
                      <Text style={styles.summaryLabel} numberOfLines={1}>
                        {card.label}
                      </Text>
                    </View>
                    <Text style={styles.summaryAmount} numberOfLines={1} adjustsFontSizeToFit>
                      {card.value}
                    </Text>
                    <Text style={styles.summaryCaption} numberOfLines={1}>
                      {card.caption}
                    </Text>
                  </IvoryCard>
                )
              })}
            </View>

            {/* Quick Navigation Banner */}
            <BurgundyCard style={styles.bannerCard}>
              <View style={styles.bannerRow}>
                <View style={styles.bannerTextCol}>
                  <Text style={styles.bannerEyebrow}>Workspace Ready</Text>
                  <Text style={styles.bannerHeading}>Plan Better. Live Brighter.</Text>
                  <Text style={styles.bannerBody}>
                    Manage your profile photo, currency ({currency}), theme, and password security anytime.
                  </Text>
                </View>
                <Pressable
                  onPress={() =>
                    navigation.getParent()?.navigate('ProfileAndSettings') ||
                    navigation.navigate('Profile')
                  }
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.bannerActionBtn,
                    { opacity: pressed ? 0.85 : 1 },
                  ]}
                >
                  <Settings size={15} color={BRAND_COLORS.deepWine} />
                  <Text style={styles.bannerActionText}>Settings</Text>
                </Pressable>
              </View>
            </BurgundyCard>

            {/* Savings Goal Snapshot */}
            <SurfaceCard style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleRow}>
                  <PiggyBank size={18} color={colors.accent} />
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    Savings Snapshot
                  </Text>
                </View>
                <Text style={[styles.sectionMeta, { color: colors.textMuted }]}>
                  {savings?.activeCount ?? 0} Active
                </Text>
              </View>

              {!primaryGoal ? (
                <Text style={[styles.emptyCopy, { color: colors.textMuted }]}>
                  No savings goals recorded yet. Savings goals created in ExpenseTracker appear here automatically.
                </Text>
              ) : (
                <View style={styles.goalSnapshot}>
                  <View style={styles.goalTopRow}>
                    <Text style={[styles.goalName, { color: colors.text }]} numberOfLines={1}>
                      {primaryGoal.goalName}
                    </Text>
                    <Text style={[styles.goalPct, { color: colors.accent }]}>
                      {primaryGoalPct.toFixed(0)}%
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.progressTrack,
                      {
                        backgroundColor: isDark
                          ? 'rgba(248, 235, 221, 0.14)'
                          : 'rgba(74, 16, 33, 0.12)',
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${primaryGoalPct}%`,
                          backgroundColor: colors.accent,
                        },
                      ]}
                    />
                  </View>
                  <View style={styles.goalBottomRow}>
                    <Text style={[styles.goalAmounts, { color: colors.textMuted }]}>
                      Saved {formatCurrency(primaryGoal.currentAmount, currency)} of{' '}
                      {formatCurrency(primaryGoal.targetAmount, currency)}
                    </Text>
                    <Text style={[styles.goalAmounts, { color: colors.textMuted }]}>
                      Target {formatDisplayDate(primaryGoal.targetDate)}
                    </Text>
                  </View>
                </View>
              )}
            </SurfaceCard>

            {/* Upcoming Reminders Snapshot */}
            <SurfaceCard style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleRow}>
                  <CalendarClock size={18} color={colors.accent} />
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    Upcoming Reminders
                  </Text>
                </View>
                <Pressable
                  onPress={() => navigation.navigate('Planner')}
                  style={styles.linkAction}
                  hitSlop={8}
                >
                  <Text style={[styles.linkLabel, { color: colors.accent }]}>Planner</Text>
                  <ArrowRight size={14} color={colors.accent} />
                </Pressable>
              </View>

              {upcoming.length === 0 ? (
                <Text style={[styles.emptyCopy, { color: colors.textMuted }]}>
                  No upcoming EMIs or scheduled bills due in the next window.
                </Text>
              ) : (
                <View style={styles.listStack}>
                  {upcoming.slice(0, 3).map((item) => (
                    <View
                      key={`${item.sourceType}-${item.id}`}
                      style={[styles.listRow, { borderColor: colors.border }]}
                    >
                      <View style={styles.listRowLeft}>
                        <Text style={[styles.rowTitle, { color: colors.text }]} numberOfLines={1}>
                          {item.title}
                        </Text>
                        <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                          {item.category} · Due {formatDisplayDate(item.dueDate)}
                        </Text>
                      </View>
                      <Text style={[styles.rowAmount, { color: colors.accent }]}>
                        {formatCurrency(item.amount, currency)}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </SurfaceCard>

            {/* Recent Transactions Preview */}
            <SurfaceCard style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Recent Transactions
                </Text>
                <Pressable
                  onPress={() => navigation.navigate('Transactions')}
                  style={styles.linkAction}
                  hitSlop={8}
                >
                  <Text style={[styles.linkLabel, { color: colors.accent }]}>View All</Text>
                  <ArrowRight size={14} color={colors.accent} />
                </Pressable>
              </View>

              {recent.length === 0 ? (
                <Text style={[styles.emptyCopy, { color: colors.textMuted }]}>
                  No expenses or income transactions recorded yet.
                </Text>
              ) : (
                <View style={styles.listStack}>
                  {recent.slice(0, 4).map((tx) => {
                    const isExpense = tx.type === 'EXPENSE'
                    return (
                      <View
                        key={`${tx.type}-${tx.id}`}
                        style={[styles.listRow, { borderColor: colors.border }]}
                      >
                        <View style={styles.listRowLeft}>
                          <Text style={[styles.rowTitle, { color: colors.text }]} numberOfLines={1}>
                            {tx.title || tx.category}
                          </Text>
                          <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                            {tx.category} · {formatDisplayDate(tx.date)}
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.rowAmount,
                            { color: isExpense ? colors.error : colors.success },
                          ]}
                        >
                          {isExpense ? '-' : '+'}
                          {formatCurrency(tx.amount, currency)}
                        </Text>
                      </View>
                    )
                  })}
                </View>
              )}
            </SurfaceCard>
          </>
        )}
      </ScrollView>
    </ScreenContainer>
  )
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 28,
    gap: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  greetingTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  greetingTitle: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  greetingSub: {
    fontSize: 13,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  loadingCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 42,
    gap: 12,
  },
  loadingLabel: {
    fontSize: 13.5,
  },
  errorCard: {
    gap: 14,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  summaryCard: {
    width: '48.5%',
    padding: 14,
    borderRadius: 18,
    gap: 8,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  summaryIconBox: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryLabel: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#5C3A3F',
  },
  summaryAmount: {
    fontSize: 20,
    fontWeight: '800',
    color: BRAND_COLORS.darkText,
  },
  summaryCaption: {
    fontSize: 11.5,
    color: '#6E4D52',
  },
  bannerCard: {
    padding: 18,
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  bannerTextCol: {
    flex: 1,
    gap: 4,
  },
  bannerEyebrow: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: BRAND_COLORS.champagne,
  },
  bannerHeading: {
    fontSize: 18,
    fontWeight: '700',
    fontStyle: 'italic',
    color: BRAND_COLORS.warmIvory,
  },
  bannerBody: {
    fontSize: 12,
    lineHeight: 17,
    color: BRAND_COLORS.secondaryMuted,
  },
  bannerActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: BRAND_COLORS.champagne,
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  bannerActionText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: BRAND_COLORS.deepWine,
  },
  sectionCard: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  sectionMeta: {
    fontSize: 12,
    fontWeight: '600',
  },
  linkAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  linkLabel: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  emptyCopy: {
    fontSize: 13,
    lineHeight: 19,
  },
  goalSnapshot: {
    gap: 8,
  },
  goalTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  goalName: {
    fontSize: 14.5,
    fontWeight: '700',
    flex: 1,
  },
  goalPct: {
    fontSize: 13,
    fontWeight: '800',
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  goalBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  goalAmounts: {
    fontSize: 12,
  },
  listStack: {
    gap: 10,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  listRowLeft: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  rowSub: {
    fontSize: 12,
  },
  rowAmount: {
    fontSize: 14,
    fontWeight: '700',
  },
})
