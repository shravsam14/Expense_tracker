import { CalendarDays, RefreshCw } from 'lucide-react-native'
import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import {
  AlertMessage,
  PrimaryButton,
  ScreenContainer,
  SurfaceCard,
} from '../../components/ThemedPrimitives'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { extractApiError } from '../../services/api'
import { fetchUpcomingPayments } from '../../services/dashboardService'
import { formatCurrency, formatDisplayDate } from '../../utils/format'

export default function PlannerScreen({ navigation }) {
  const { currency } = useAuth()
  const { colors } = useTheme()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const loadUpcoming = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError('')
    try {
      const res = await fetchUpcomingPayments()
      setItems(Array.isArray(res) ? res : [])
    } catch (err) {
      setError(extractApiError(err, 'Unable to load upcoming schedule.').message)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadUpcoming(false)
  }, [loadUpcoming])

  return (
    <ScreenContainer>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadUpcoming(true)}
            tintColor={colors.accent}
          />
        }
      >
        <View style={styles.header}>
          <Text style={[styles.eyebrow, { color: colors.accent }]}>
            Schedule Foundation
          </Text>
          <Text style={[styles.title, { color: colors.text }]}>Planner</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            Upcoming bills and EMIs synced from your backend. Interactive calendar views arrive in the next stage.
          </Text>
        </View>

        {loading ? (
          <SurfaceCard style={styles.centerBox}>
            <ActivityIndicator size="large" color={colors.accent} />
          </SurfaceCard>
        ) : error ? (
          <SurfaceCard style={styles.errorBox}>
            <AlertMessage type="error" message={error} />
            <PrimaryButton title="Retry" icon={RefreshCw} onPress={() => loadUpcoming(false)} />
          </SurfaceCard>
        ) : items.length === 0 ? (
          <SurfaceCard style={styles.emptyCard}>
            <CalendarDays size={28} color={colors.accent} />
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              No upcoming bills or EMIs scheduled
            </Text>
            <Text style={[styles.cardBody, { color: colors.textMuted }]}>
              Scheduled items and loan EMIs due soon will appear here automatically.
            </Text>
            <PrimaryButton
              title="Go to Dashboard"
              variant="outline"
              onPress={() => navigation.navigate('Dashboard')}
            />
          </SurfaceCard>
        ) : (
          <SurfaceCard style={styles.listCard}>
            {items.map((item) => (
              <View
                key={`${item.sourceType}-${item.id}`}
                style={[styles.row, { borderColor: colors.border }]}
              >
                <View style={styles.rowLeft}>
                  <Text style={[styles.rowTitle, { color: colors.text }]}>{item.title}</Text>
                  <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                    {item.category} · Due {formatDisplayDate(item.dueDate)}
                  </Text>
                </View>
                <Text style={[styles.rowAmount, { color: colors.accent }]}>
                  {formatCurrency(item.amount, currency)}
                </Text>
              </View>
            ))}
          </SurfaceCard>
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
  emptyCard: { alignItems: 'center', gap: 10, paddingVertical: 28 },
  cardTitle: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  cardBody: { fontSize: 13, lineHeight: 19, textAlign: 'center' },
  listCard: { gap: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowLeft: { flex: 1, minWidth: 0, gap: 2 },
  rowTitle: { fontSize: 14.5, fontWeight: '600' },
  rowSub: { fontSize: 12 },
  rowAmount: { fontSize: 14.5, fontWeight: '700' },
})
