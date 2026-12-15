import {
  ArrowDown,
  ArrowDownLeft,
  ArrowUp,
  Building,
  Calendar,
  FileText,
  Search,
  X,
} from 'lucide-react-native'
import { useEffect, useMemo, useState } from 'react'
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import {
  INCOME_CATEGORIES,
  getCurrencySymbol,
  getTodayIsoDate,
} from '../../constants/transactions'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { extractApiError } from '../../services/api'
import { createIncome, updateIncome } from '../../services/transactionsService'
import { BRAND_COLORS } from '../../theme/tokens'
import { formatDisplayDate } from '../../utils/format'
import { AlertMessage, GoldDivider, PrimaryButton } from '../ThemedPrimitives'
import CalendarDatePickerModal from './CalendarDatePickerModal'
import { getIncomeCategoryIcon } from './transactionIcons'

function sanitizeAmountText(raw) {
  const cleaned = String(raw || '').replace(/[^0-9.]/g, '')
  const parts = cleaned.split('.')
  if (parts.length <= 1) return cleaned
  return `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`
}

export default function IncomeFormModal({
  visible,
  initialIncome = null,
  onSuccess,
  onClose,
}) {
  const { currency } = useAuth()
  const { colors, isDark } = useTheme()
  const isEditing = Boolean(initialIncome?.id)
  const currencySymbol = getCurrencySymbol(currency)

  const [amount, setAmount] = useState('')
  const [incomeDate, setIncomeDate] = useState(getTodayIsoDate())
  const [category, setCategory] = useState('Salary')
  const [categoryQuery, setCategoryQuery] = useState('')
  const [description, setDescription] = useState('')
  const [sourceName, setSourceName] = useState('')

  const [calendarOpen, setCalendarOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  useEffect(() => {
    if (!visible) return
    if (initialIncome) {
      setAmount(
        initialIncome.amount !== undefined && initialIncome.amount !== null
          ? String(initialIncome.amount)
          : '',
      )
      setIncomeDate(
        initialIncome.incomeDate
          ? String(initialIncome.incomeDate).slice(0, 10)
          : getTodayIsoDate(),
      )
      setCategory(initialIncome.category || 'Salary')
      setDescription(initialIncome.description || '')
      setSourceName(initialIncome.sourceName || '')
    } else {
      setAmount('')
      setIncomeDate(getTodayIsoDate())
      setCategory('Salary')
      setDescription('')
      setSourceName('')
    }
    setCategoryQuery('')
    setErrorMsg('')
    setFieldErrors({})
    setSubmitting(false)
  }, [visible, initialIncome])

  const filteredCategories = useMemo(() => {
    const q = categoryQuery.trim().toLowerCase()
    if (!q) return INCOME_CATEGORIES
    return INCOME_CATEGORIES.filter((item) => item.toLowerCase().includes(q))
  }, [categoryQuery])

  const stepAmount = (delta) => {
    const current = parseFloat(amount)
    const base = Number.isFinite(current) && current >= 0 ? current : 0
    const next = Math.max(0, Math.round((base + delta) * 100) / 100)
    setAmount(next === 0 ? '' : String(next))
    if (fieldErrors.amount) {
      setFieldErrors((prev) => ({ ...prev, amount: '' }))
    }
  }

  const validate = () => {
    const nextErrors = {}
    const numericAmount = Number(amount)
    if (!amount.trim() || !Number.isFinite(numericAmount) || numericAmount < 0.01) {
      nextErrors.amount = 'Enter a valid amount greater than 0.'
    } else if (!/^\d{1,10}(\.\d{1,2})?$/.test(amount.trim())) {
      nextErrors.amount = 'Use up to 10 digits and 2 decimal places.'
    }

    if (!category) {
      nextErrors.category = 'Select an income category.'
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(incomeDate)) {
      nextErrors.incomeDate = 'Select a valid income date.'
    }
    const trimmedDesc = description.trim()
    if (!trimmedDesc) {
      nextErrors.description = 'Description is required.'
    } else if (trimmedDesc.length > 255) {
      nextErrors.description = 'Description must not exceed 255 characters.'
    }
    if (sourceName.trim().length > 100) {
      nextErrors.sourceName = 'Source name must not exceed 100 characters.'
    }

    setFieldErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async () => {
    if (submitting) return
    setErrorMsg('')
    if (!validate()) return

    const payload = {
      amount: Number(Number(amount).toFixed(2)),
      category,
      description: description.trim(),
      incomeDate,
      sourceName: sourceName.trim() || null,
    }

    setSubmitting(true)
    try {
      const saved = isEditing
        ? await updateIncome(initialIncome.id, payload)
        : await createIncome(payload)
      onSuccess?.(saved, isEditing ? 'updated' : 'created')
      onClose()
    } catch (err) {
      const parsed = extractApiError(
        err,
        isEditing ? 'Unable to update income.' : 'Unable to save income.',
      )
      setErrorMsg(parsed.message)
      if (parsed.validationErrors && Object.keys(parsed.validationErrors).length > 0) {
        setFieldErrors((prev) => ({ ...prev, ...parsed.validationErrors }))
      }
    } finally {
      setSubmitting(false)
    }
  }

  const activeChipBg = isDark ? BRAND_COLORS.champagne : BRAND_COLORS.burgundy
  const activeChipText = isDark ? BRAND_COLORS.deepWine : BRAND_COLORS.warmIvory

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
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
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={[styles.headerBadge, { backgroundColor: colors.successBg }]}>
                <ArrowDownLeft size={20} color={colors.success} />
              </View>
              <View>
                <Text style={[styles.headerTitle, { color: colors.text }]}>
                  {isEditing ? 'Edit Income' : 'Record Income'}
                </Text>
                <Text style={[styles.headerSub, { color: colors.textMuted }]}>
                  {isEditing
                    ? 'Update earnings record & recalculate totals'
                    : 'Track salary, freelance payouts, or inflows'}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close income form"
            >
              <X size={21} color={colors.textMuted} />
            </Pressable>
          </View>
          <GoldDivider style={styles.headerDivider} />

          <ScrollView
            style={styles.scrollBody}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {errorMsg ? <AlertMessage type="error" message={errorMsg} /> : null}

            {/* Amount Input */}
            <View
              style={[
                styles.amountCard,
                {
                  backgroundColor: isDark ? BRAND_COLORS.darkPlum : BRAND_COLORS.warmIvory,
                  borderColor: fieldErrors.amount ? colors.error : colors.borderStrong,
                },
              ]}
            >
              <Text style={[styles.fieldEyebrow, { color: colors.success }]}>
                Income Amount *
              </Text>
              <View style={styles.amountInputRow}>
                <Text style={[styles.currencySymbol, { color: colors.success }]}>
                  {currencySymbol}
                </Text>
                <TextInput
                  value={amount}
                  onChangeText={(txt) => {
                    setAmount(sanitizeAmountText(txt))
                    if (fieldErrors.amount) {
                      setFieldErrors((prev) => ({ ...prev, amount: '' }))
                    }
                  }}
                  placeholder="0.00"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="decimal-pad"
                  returnKeyType="done"
                  style={[styles.amountInput, { color: colors.text }]}
                />
                <View style={styles.stepperCol}>
                  <Pressable
                    onPress={() => stepAmount(500)}
                    accessibilityRole="button"
                    accessibilityLabel="Increase amount by 500"
                    style={({ pressed }) => [
                      styles.stepperBtn,
                      {
                        backgroundColor: colors.accentSoft,
                        borderColor: colors.borderStrong,
                        opacity: pressed ? 0.75 : 1,
                      },
                    ]}
                  >
                    <ArrowUp size={15} color={colors.accent} strokeWidth={2.4} />
                  </Pressable>
                  <Pressable
                    onPress={() => stepAmount(-100)}
                    accessibilityRole="button"
                    accessibilityLabel="Decrease amount by 100"
                    style={({ pressed }) => [
                      styles.stepperBtn,
                      {
                        backgroundColor: colors.surfaceSubtle,
                        borderColor: colors.border,
                        opacity: pressed ? 0.75 : 1,
                      },
                    ]}
                  >
                    <ArrowDown size={15} color={colors.textMuted} strokeWidth={2.4} />
                  </Pressable>
                </View>
              </View>
              {fieldErrors.amount ? (
                <Text style={[styles.fieldError, { color: colors.error }]}>
                  {fieldErrors.amount}
                </Text>
              ) : null}
            </View>

            {/* Income Date */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Income Date *</Text>
              <Pressable
                onPress={() => setCalendarOpen(true)}
                style={[
                  styles.inputShell,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: fieldErrors.incomeDate ? colors.error : colors.border,
                  },
                ]}
              >
                <Calendar size={17} color={colors.accent} />
                <Text style={[styles.dateText, { color: colors.text }]}>
                  {formatDisplayDate(incomeDate)} ({incomeDate})
                </Text>
              </Pressable>
              {fieldErrors.incomeDate ? (
                <Text style={[styles.fieldError, { color: colors.error }]}>
                  {fieldErrors.incomeDate}
                </Text>
              ) : null}
            </View>

            {/* Category Picker (All 7 income categories + search) */}
            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Text style={[styles.label, { color: colors.text }]}>Category *</Text>
                <Text style={[styles.labelHint, { color: colors.accent }]}>{category}</Text>
              </View>
              <View
                style={[
                  styles.searchWrap,
                  { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                ]}
              >
                <Search size={15} color={colors.textMuted} />
                <TextInput
                  value={categoryQuery}
                  onChangeText={setCategoryQuery}
                  placeholder="Search income categories..."
                  placeholderTextColor={colors.textMuted}
                  style={[styles.searchInput, { color: colors.text }]}
                />
                {categoryQuery ? (
                  <Pressable onPress={() => setCategoryQuery('')} hitSlop={8}>
                    <X size={15} color={colors.textMuted} />
                  </Pressable>
                ) : null}
              </View>
              <View style={styles.categoryGrid}>
                {filteredCategories.map((cat) => {
                  const Icon = getIncomeCategoryIcon(cat)
                  const selected = category === cat
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => {
                        setCategory(cat)
                        if (fieldErrors.category) {
                          setFieldErrors((prev) => ({ ...prev, category: '' }))
                        }
                      }}
                      style={[
                        styles.catChip,
                        {
                          backgroundColor: selected
                            ? activeChipBg
                            : colors.surfaceSubtle,
                          borderColor: selected ? activeChipBg : colors.border,
                        },
                      ]}
                    >
                      <Icon
                        size={15}
                        color={selected ? activeChipText : colors.accent}
                        strokeWidth={2.1}
                      />
                      <Text
                        style={[
                          styles.catChipText,
                          { color: selected ? activeChipText : colors.text },
                        ]}
                      >
                        {cat}
                      </Text>
                    </Pressable>
                  )
                })}
                {filteredCategories.length === 0 ? (
                  <Text style={[styles.noMatchText, { color: colors.textMuted }]}>
                    No matching income category.
                  </Text>
                ) : null}
              </View>
            </View>

            {/* Description */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Description *</Text>
              <View
                style={[
                  styles.inputShell,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: fieldErrors.description ? colors.error : colors.border,
                  },
                ]}
              >
                <FileText size={17} color={colors.accent} />
                <TextInput
                  value={description}
                  onChangeText={(txt) => {
                    setDescription(txt)
                    if (fieldErrors.description) {
                      setFieldErrors((prev) => ({ ...prev, description: '' }))
                    }
                  }}
                  placeholder="e.g., Monthly salary, UI consulting payout"
                  placeholderTextColor={colors.textMuted}
                  maxLength={255}
                  style={[styles.textInput, { color: colors.text }]}
                />
              </View>
              {fieldErrors.description ? (
                <Text style={[styles.fieldError, { color: colors.error }]}>
                  {fieldErrors.description}
                </Text>
              ) : null}
            </View>

            {/* Source Name */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.text }]}>
                Source Name{' '}
                <Text style={{ color: colors.textMuted, fontWeight: '400' }}>
                  (Optional)
                </Text>
              </Text>
              <View
                style={[
                  styles.inputShell,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: fieldErrors.sourceName ? colors.error : colors.border,
                  },
                ]}
              >
                <Building size={17} color={colors.accent} />
                <TextInput
                  value={sourceName}
                  onChangeText={(txt) => {
                    setSourceName(txt)
                    if (fieldErrors.sourceName) {
                      setFieldErrors((prev) => ({ ...prev, sourceName: '' }))
                    }
                  }}
                  placeholder="e.g., Acme Corp, Client, Parents"
                  placeholderTextColor={colors.textMuted}
                  maxLength={100}
                  style={[styles.textInput, { color: colors.text }]}
                />
              </View>
              {fieldErrors.sourceName ? (
                <Text style={[styles.fieldError, { color: colors.error }]}>
                  {fieldErrors.sourceName}
                </Text>
              ) : null}
            </View>
          </ScrollView>

          {/* Footer */}
          <View style={[styles.footer, { borderColor: colors.border }]}>
            <PrimaryButton
              title="Cancel"
              variant="outline"
              onPress={onClose}
              disabled={submitting}
              style={styles.cancelBtn}
            />
            <PrimaryButton
              title={isEditing ? 'Save Changes' : 'Add Income'}
              variant="champagne"
              loading={submitting}
              onPress={handleSubmit}
              style={styles.submitBtn}
            />
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>

      <CalendarDatePickerModal
        visible={calendarOpen}
        title="Income Date"
        value={incomeDate}
        onSelect={(iso) => {
          setIncomeDate(iso)
          if (fieldErrors.incomeDate) {
            setFieldErrors((prev) => ({ ...prev, incomeDate: '' }))
          }
        }}
        onClose={() => setCalendarOpen(false)}
      />
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 3, 7, 0.75)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '90%',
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
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flex: 1,
    paddingRight: 8,
  },
  headerBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  headerSub: {
    fontSize: 12,
    marginTop: 1,
  },
  headerDivider: {
    marginHorizontal: 18,
  },
  scrollBody: {
    maxHeight: 510,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 18,
    gap: 14,
  },
  amountCard: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 6,
  },
  fieldEyebrow: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  amountInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  currencySymbol: {
    fontSize: 28,
    fontWeight: '700',
  },
  amountInput: {
    flex: 1,
    fontSize: 30,
    fontWeight: '800',
    paddingVertical: 2,
  },
  stepperCol: {
    gap: 6,
  },
  stepperBtn: {
    width: 34,
    height: 28,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldGroup: {
    gap: 7,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  labelHint: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 40,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    paddingVertical: 0,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 11,
    borderWidth: 1,
  },
  catChipText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  noMatchText: {
    fontSize: 12.5,
    paddingVertical: 4,
  },
  inputShell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 13,
    minHeight: 48,
  },
  dateText: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  textInput: {
    flex: 1,
    fontSize: 14.5,
    paddingVertical: 10,
  },
  fieldError: {
    fontSize: 12,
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
  cancelBtn: {
    flex: 1,
  },
  submitBtn: {
    flex: 1.6,
  },
})
