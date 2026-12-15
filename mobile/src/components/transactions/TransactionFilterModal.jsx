import { Calendar, Check, RotateCcw, SlidersHorizontal, X } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  SORT_OPTIONS,
  getDaysAgoIsoDate,
  getMonthStartIsoDate,
  getTodayIsoDate,
} from '../../constants/transactions'
import { useTheme } from '../../context/ThemeContext'
import { BRAND_COLORS } from '../../theme/tokens'
import { formatDisplayDate } from '../../utils/format'
import { PrimaryButton } from '../ThemedPrimitives'
import CalendarDatePickerModal from './CalendarDatePickerModal'

export default function TransactionFilterModal({
  visible,
  mode, // 'EXPENSE' | 'INCOME'
  filters,
  onApply,
  onReset,
  onClose,
}) {
  const { colors, isDark } = useTheme()
  const [draft, setDraft] = useState(filters)
  const [pickerTarget, setPickerTarget] = useState(null) // 'startDate' | 'endDate' | null
  const [rangeError, setRangeError] = useState('')

  useEffect(() => {
    if (visible) {
      setDraft(filters)
      setRangeError('')
    }
  }, [visible, filters])

  const categories = mode === 'EXPENSE' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES

  const applyPreset = (presetKey) => {
    const today = getTodayIsoDate()
    setRangeError('')
    if (presetKey === 'ALL') {
      setDraft((prev) => ({ ...prev, startDate: '', endDate: '' }))
    } else if (presetKey === 'THIS_MONTH') {
      setDraft((prev) => ({
        ...prev,
        startDate: getMonthStartIsoDate(),
        endDate: today,
      }))
    } else if (presetKey === 'LAST_7') {
      setDraft((prev) => ({
        ...prev,
        startDate: getDaysAgoIsoDate(6),
        endDate: today,
      }))
    } else if (presetKey === 'LAST_30') {
      setDraft((prev) => ({
        ...prev,
        startDate: getDaysAgoIsoDate(29),
        endDate: today,
      }))
    }
  }

  const handleConfirm = () => {
    if (draft.startDate && draft.endDate && draft.startDate > draft.endDate) {
      setRangeError('Start date cannot be after end date.')
      return
    }
    onApply(draft)
    onClose()
  }

  const handleResetAll = () => {
    onReset()
    onClose()
  }

  const selectedChipBg = isDark ? BRAND_COLORS.champagne : BRAND_COLORS.burgundy
  const selectedChipText = isDark ? BRAND_COLORS.deepWine : BRAND_COLORS.warmIvory

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <SafeAreaView
          edges={['bottom']}
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong,
            },
          ]}
        >
          <View style={[styles.header, { borderColor: colors.border }]}>
            <View style={styles.headerTitleRow}>
              <View style={[styles.iconBadge, { backgroundColor: colors.accentSoft }]}>
                <SlidersHorizontal size={17} color={colors.accent} />
              </View>
              <View>
                <Text style={[styles.title, { color: colors.text }]}>
                  Filter &amp; Sort {mode === 'EXPENSE' ? 'Expenses' : 'Income'}
                </Text>
                <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                  Refine records by date, category{mode === 'EXPENSE' ? ', payment' : ''} &amp; order
                </Text>
              </View>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close filter modal"
            >
              <X size={21} color={colors.textMuted} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.scrollBody}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Sort Section */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Sort Order</Text>
              <View style={styles.chipGrid}>
                {SORT_OPTIONS.map((opt) => {
                  const selected = draft.sortKey === opt.key
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => setDraft((prev) => ({ ...prev, sortKey: opt.key }))}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: selected ? selectedChipBg : colors.surfaceSubtle,
                          borderColor: selected ? selectedChipBg : colors.border,
                        },
                      ]}
                    >
                      {selected ? (
                        <Check size={14} color={selectedChipText} strokeWidth={2.5} />
                      ) : null}
                      <Text
                        style={[
                          styles.chipText,
                          { color: selected ? selectedChipText : colors.text },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  )
                })}
              </View>
            </View>

            {/* Date Range Section */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Date Range</Text>
              <View style={styles.chipRow}>
                {[
                  { key: 'ALL', label: 'All Time' },
                  { key: 'THIS_MONTH', label: 'This Month' },
                  { key: 'LAST_7', label: 'Last 7 Days' },
                  { key: 'LAST_30', label: 'Last 30 Days' },
                ].map((preset) => (
                  <Pressable
                    key={preset.key}
                    onPress={() => applyPreset(preset.key)}
                    style={[
                      styles.presetChip,
                      {
                        backgroundColor: colors.surfaceSubtle,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.presetText, { color: colors.accent }]}>
                      {preset.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View style={styles.datePairRow}>
                <Pressable
                  onPress={() => setPickerTarget('startDate')}
                  style={[
                    styles.dateBox,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: draft.startDate ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Calendar size={16} color={colors.accent} />
                  <View style={styles.dateBoxText}>
                    <Text style={[styles.dateLabel, { color: colors.textMuted }]}>From</Text>
                    <Text style={[styles.dateValue, { color: colors.text }]}>
                      {draft.startDate ? formatDisplayDate(draft.startDate) : 'Any start'}
                    </Text>
                  </View>
                </Pressable>

                <Pressable
                  onPress={() => setPickerTarget('endDate')}
                  style={[
                    styles.dateBox,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: draft.endDate ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Calendar size={16} color={colors.accent} />
                  <View style={styles.dateBoxText}>
                    <Text style={[styles.dateLabel, { color: colors.textMuted }]}>To</Text>
                    <Text style={[styles.dateValue, { color: colors.text }]}>
                      {draft.endDate ? formatDisplayDate(draft.endDate) : 'Any end'}
                    </Text>
                  </View>
                </Pressable>
              </View>
              {rangeError ? (
                <Text style={[styles.errorText, { color: colors.error }]}>{rangeError}</Text>
              ) : null}
            </View>

            {/* Category Section */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Category</Text>
              <View style={styles.chipGrid}>
                {['', ...categories].map((cat) => {
                  const selected = draft.category === cat
                  return (
                    <Pressable
                      key={cat || 'ALL_CAT'}
                      onPress={() => setDraft((prev) => ({ ...prev, category: cat }))}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: selected ? selectedChipBg : colors.surfaceSubtle,
                          borderColor: selected ? selectedChipBg : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          { color: selected ? selectedChipText : colors.text },
                        ]}
                      >
                        {cat || 'All Categories'}
                      </Text>
                    </Pressable>
                  )
                })}
              </View>
            </View>

            {/* Payment Method Section (Expenses only) */}
            {mode === 'EXPENSE' ? (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Payment Method
                </Text>
                <View style={styles.chipGrid}>
                  {['', ...PAYMENT_METHODS].map((method) => {
                    const selected = draft.paymentMethod === method
                    return (
                      <Pressable
                        key={method || 'ALL_PAY'}
                        onPress={() =>
                          setDraft((prev) => ({ ...prev, paymentMethod: method }))
                        }
                        style={[
                          styles.chip,
                          {
                            backgroundColor: selected
                              ? selectedChipBg
                              : colors.surfaceSubtle,
                            borderColor: selected ? selectedChipBg : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            { color: selected ? selectedChipText : colors.text },
                          ]}
                        >
                          {method || 'All Methods'}
                        </Text>
                      </Pressable>
                    )
                  })}
                </View>
              </View>
            ) : null}
          </ScrollView>

          <View style={[styles.footer, { borderColor: colors.border }]}>
            <PrimaryButton
              title="Reset"
              variant="outline"
              icon={RotateCcw}
              onPress={handleResetAll}
              style={styles.resetBtn}
            />
            <PrimaryButton
              title="Apply Filters"
              variant="champagne"
              onPress={handleConfirm}
              style={styles.applyBtn}
            />
          </View>
        </SafeAreaView>
      </View>

      <CalendarDatePickerModal
        visible={Boolean(pickerTarget)}
        title={pickerTarget === 'startDate' ? 'Select Start Date' : 'Select End Date'}
        value={pickerTarget ? draft[pickerTarget] : ''}
        allowClear
        minDate={pickerTarget === 'endDate' ? draft.startDate : ''}
        maxDate={pickerTarget === 'startDate' ? draft.endDate : ''}
        onSelect={(iso) => {
          setRangeError('')
          setDraft((prev) => ({ ...prev, [pickerTarget]: iso }))
        }}
        onClose={() => setPickerTarget(null)}
      />
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 3, 7, 0.72)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '88%',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flex: 1,
    paddingRight: 8,
  },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 16.5,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 1,
  },
  scrollBody: {
    maxHeight: 460,
  },
  scrollContent: {
    padding: 18,
    gap: 18,
  },
  section: {
    gap: 9,
  },
  sectionTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  presetChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  presetText: {
    fontSize: 12,
    fontWeight: '600',
  },
  datePairRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dateBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  dateBoxText: {
    flex: 1,
  },
  dateLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  dateValue: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 1,
  },
  errorText: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  resetBtn: {
    flex: 1,
  },
  applyBtn: {
    flex: 1.6,
  },
})
