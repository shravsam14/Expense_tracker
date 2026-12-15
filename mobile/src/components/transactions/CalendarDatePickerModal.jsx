import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react-native'
import { useEffect, useMemo, useState } from 'react'
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import { useTheme } from '../../context/ThemeContext'
import { BRAND_COLORS } from '../../theme/tokens'
import { getTodayIsoDate, getYesterdayIsoDate } from '../../constants/transactions'

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

function parseIsoParts(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return null
  return { year: y, month: m - 1, day: d }
}

function toIsoString(year, monthIndex, day) {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export default function CalendarDatePickerModal({
  visible,
  title = 'Select Date',
  value,
  onSelect,
  onClose,
  allowClear = false,
  minDate = '',
  maxDate = '',
}) {
  const { colors, isDark } = useTheme()
  const todayIso = getTodayIsoDate()
  const yesterdayIso = getYesterdayIsoDate()

  const initialDate = useMemo(() => {
    return parseIsoParts(value) || parseIsoParts(todayIso)
  }, [value, todayIso])

  const [viewYear, setViewYear] = useState(initialDate.year)
  const [viewMonth, setViewMonth] = useState(initialDate.month)

  useEffect(() => {
    if (visible) {
      const target = parseIsoParts(value) || parseIsoParts(todayIso)
      setViewYear(target.year)
      setViewMonth(target.month)
    }
  }, [visible, value, todayIso])

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay()
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
    const cells = []

    for (let i = 0; i < firstDayOfWeek; i += 1) {
      cells.push(null)
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const iso = toIsoString(viewYear, viewMonth, d)
      const disabled =
        (Boolean(minDate) && iso < minDate) || (Boolean(maxDate) && iso > maxDate)
      cells.push({ day: d, iso, disabled })
    }
    while (cells.length % 7 !== 0) {
      cells.push(null)
    }
    return cells
  }, [viewYear, viewMonth, minDate, maxDate])

  const stepMonth = (delta) => {
    let nextMonth = viewMonth + delta
    let nextYear = viewYear
    if (nextMonth < 0) {
      nextMonth = 11
      nextYear -= 1
    } else if (nextMonth > 11) {
      nextMonth = 0
      nextYear += 1
    }
    setViewMonth(nextMonth)
    setViewYear(nextYear)
  }

  const pickDate = (iso) => {
    if ((minDate && iso < minDate) || (maxDate && iso > maxDate)) {
      return
    }
    onSelect(iso)
    onClose()
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.dialog,
            {
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong,
            },
          ]}
        >
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              <View style={[styles.iconBox, { backgroundColor: colors.accentSoft }]}>
                <Calendar size={17} color={colors.accent} />
              </View>
              <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close calendar"
              style={styles.closeBtn}
            >
              <X size={20} color={colors.textMuted} />
            </Pressable>
          </View>

          <View style={styles.quickRow}>
            <Pressable
              onPress={() => pickDate(todayIso)}
              disabled={(minDate && todayIso < minDate) || (maxDate && todayIso > maxDate)}
              style={[
                styles.quickChip,
                {
                  backgroundColor:
                    value === todayIso ? colors.accentSoft : colors.surfaceSubtle,
                  borderColor: value === todayIso ? colors.accent : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.quickChipText,
                  { color: value === todayIso ? colors.accent : colors.text },
                ]}
              >
                Today
              </Text>
            </Pressable>

            <Pressable
              onPress={() => pickDate(yesterdayIso)}
              disabled={(minDate && yesterdayIso < minDate) || (maxDate && yesterdayIso > maxDate)}
              style={[
                styles.quickChip,
                {
                  backgroundColor:
                    value === yesterdayIso ? colors.accentSoft : colors.surfaceSubtle,
                  borderColor: value === yesterdayIso ? colors.accent : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.quickChipText,
                  { color: value === yesterdayIso ? colors.accent : colors.text },
                ]}
              >
                Yesterday
              </Text>
            </Pressable>

            {allowClear && Boolean(value) ? (
              <Pressable
                onPress={() => {
                  onSelect('')
                  onClose()
                }}
                style={[
                  styles.quickChip,
                  {
                    backgroundColor: colors.errorBg,
                    borderColor: colors.error,
                  },
                ]}
              >
                <Text style={[styles.quickChipText, { color: colors.error }]}>Clear</Text>
              </Pressable>
            ) : null}
          </View>

          <View style={styles.monthBar}>
            <Pressable
              onPress={() => stepMonth(-1)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Previous month"
              style={[styles.navArrow, { borderColor: colors.border }]}
            >
              <ChevronLeft size={18} color={colors.text} />
            </Pressable>
            <Text style={[styles.monthLabel, { color: colors.text }]}>
              {MONTHS[viewMonth]} {viewYear}
            </Text>
            <Pressable
              onPress={() => stepMonth(1)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Next month"
              style={[styles.navArrow, { borderColor: colors.border }]}
            >
              <ChevronRight size={18} color={colors.text} />
            </Pressable>
          </View>

          <View style={styles.weekHeader}>
            {WEEKDAYS.map((dayName) => (
              <Text key={dayName} style={[styles.weekCell, { color: colors.textMuted }]}>
                {dayName}
              </Text>
            ))}
          </View>

          <View style={styles.daysGrid}>
            {calendarCells.map((cell, index) => {
              if (!cell) {
                return <View key={`empty-${index}`} style={styles.dayCellWrap} />
              }
              const isSelected = cell.iso === value
              const isToday = cell.iso === todayIso
              return (
                <View key={cell.iso} style={styles.dayCellWrap}>
                  <Pressable
                    disabled={cell.disabled}
                    onPress={() => pickDate(cell.iso)}
                    style={[
                      styles.dayCell,
                      isSelected && {
                        backgroundColor: isDark
                          ? BRAND_COLORS.champagne
                          : BRAND_COLORS.burgundy,
                      },
                      !isSelected &&
                        isToday && {
                          borderWidth: 1.5,
                          borderColor: colors.accent,
                        },
                      cell.disabled && { opacity: 0.3 },
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayNum,
                        {
                          color: isSelected
                            ? isDark
                              ? BRAND_COLORS.deepWine
                              : BRAND_COLORS.warmIvory
                            : colors.text,
                          fontWeight: isSelected || isToday ? '700' : '500',
                        },
                      ]}
                    >
                      {cell.day}
                    </Text>
                  </Pressable>
                </View>
              )
            })}
          </View>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 3, 7, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  dialog: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
  },
  closeBtn: {
    padding: 4,
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  quickChipText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  navArrow: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: {
    fontSize: 15.5,
    fontWeight: '700',
  },
  weekHeader: {
    flexDirection: 'row',
    paddingTop: 4,
  },
  weekCell: {
    width: '14.2857%',
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCellWrap: {
    width: '14.2857%',
    alignItems: 'center',
    marginVertical: 2,
  },
  dayCell: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNum: {
    fontSize: 13.5,
  },
})
