import { BarChart3, RefreshCw, TrendingDown, TrendingUp } from 'lucide-react-native'
import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import {
  AlertMessage,
  BurgundyCard,
  PrimaryButton,
  ScreenContainer,
  SurfaceCard,
} from '../../components/ThemedPrimitives'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { extractApiError } from '../../services/api'
import { fetchDashboardOverview } from '../../services/dashboardService'
import { BRAND_COLORS } from '../../theme/tokens'
import { formatCurrency } from '../../utils/format'

export default function AnalyticsScreen({ navigation }) {
  const { currency } = useAuth()
  const { colors } = useTheme()
  const [overview, setOverview] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const loadSummary = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError('')
    try {
      const data = await fetchDashboardOverview()
      setOverview(data)
    } catch (err) {
      setError(extractApiError(err, 'Unable to load financial summary.').message)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadSummary(false)
  }, [loadSummary])

  return (
    <ScreenContainer>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadSummary(true)}
            tintColor={colors.accent}
          />
        }
      >
        <View style={styles.header}>
          <Text style={[styles.eyebrow, { color: colors.accent }]}>
            Insights Foundation
          </Text>
          <Text style={[styles.title, { color: colors.text }]}>Analytics</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            Live backend summary metrics from your MySQL account. Full interactive charts arrive in the next stage.
          </Text>
        </View>

        {loading && !overview ? (
          <SurfaceCard style={styles.centerBox}>
            <ActivityIndicator size="large" color={colors.accent} />
          </SurfaceCard>
        ) : error && !overview ? (
          <SurfaceCard style={styles.errorBox}>
            <AlertMessage type="error" message={error} />
            <PrimaryButton
              title="Retry"
              icon={RefreshCw}
              onPress={() => loadSummary(false)}
            />
          </SurfaceCard>
        ) : (
          <>
            <BurgundyCard style={styles.heroCard}>
              <View style={styles.heroTop}>
                <BarChart3 size={22} color={BRAND_COLORS.champagne} />
                <Text style={styles.heroLabel}>Net Cashflow (All Time)</Text>
              </View>
              <Text style={styles.heroAmount}>
                {formatCurrency(overview?.netCashflow ?? 0, currency)}
              </Text>
              <View style={styles.splitRow}>
                <View style={styles.splitItem}>
                  <TrendingUp size={15} color={BRAND_COLORS.successDark} />
                  <Text style={styles.splitLabel}>
                    Income: {formatCurrency(overview?.totalIncome ?? 0, currency)}
                  </Text>
                </View>
                <View style={styles.splitItem}>
                  <TrendingDown size={15} color={BRAND_COLORS.dangerLight} />
                  <Text style={styles.splitLabel}>
                    Expenses: {formatCurrency(overview?.totalExpenses ?? 0, currency)}
                  </Text>
                </View>
              </View>
            </BurgundyCard>

            <SurfaceCard style={styles.infoCard}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                Stage 2 Charts Preview
              </Text>
              <Text style={[styles.cardBody, { color: colors.textMuted }]}>
                Native Gifted Charts (`Spending Trend`, `Category Breakdown`, `6-Month & 12-Month Trends`, and `Savings Growth`) are pre-configured in dependencies and scheduled after Stage 1 sign-off.
              </Text>
              <PrimaryButton
                title="Back to Dashboard"
                variant="outline"
                onPress={() => navigation.navigate('Dashboard')}
              />
            </SurfaceCard>
          </>
        )}
      </ScrollView>
    </ScreenContainer>
  )
}

const styles = StyleSheet.create({
  scrollContent: { padding: 18, gap: 16 },
  header: { gap: 4 },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  title: { fontSize: 26, fontWeight: '700' },
  subtitle: { fontSize: 13.5, lineHeight: 19 },
  centerBox: { paddingVertical: 40, alignItems: 'center' },
  errorBox: { gap: 12 },
  heroCard: { gap: 10 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heroLabel: { fontSize: 13, fontWeight: '600', color: BRAND_COLORS.parchment },
  heroAmount: { fontSize: 28, fontWeight: '800', color: BRAND_COLORS.warmIvory },
  splitRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 4 },
  splitItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  splitLabel: { fontSize: 12.5, color: BRAND_COLORS.secondaryMuted, fontWeight: '600' },
  infoCard: { gap: 12 },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  cardBody: { fontSize: 13.5, lineHeight: 20 },
})
