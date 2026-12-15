import {
  ArrowDown,
  ArrowUp,
  Calendar,
  FileText,
  Search,
  User,
  Users,
  Wallet,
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
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  getCurrencySymbol,
  getTodayIsoDate,
} from '../../constants/transactions'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { extractApiError } from '../../services/api'
import {
  createExpense,
  fetchFamilyMemberNames,
  updateExpense,
} from '../../services/transactionsService'
import { BRAND_COLORS } from '../../theme/tokens'
import { formatDisplayDate } from '../../utils/format'
import { AlertMessage, GoldDivider, PrimaryButton } from '../ThemedPrimitives'
import CalendarDatePickerModal from './CalendarDatePickerModal'
import { getExpenseCategoryIcon, getPaymentMethodIcon } from './transactionIcons'

function sanitizeAmountText(raw) {
  const cleaned = String(raw || '').replace(/[^0-9.]/g, '')
  const parts = cleaned.split('.')
  if (parts.length <= 1) return cleaned
  return `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`
}

export default function ExpenseFormModal({
  visible,
  initialExpense = null,
  onSuccess,
  onClose,
}) {
  const { currency } = useAuth()
  const { colors, isDark } = useTheme()
  const isEditing = Boolean(initialExpense?.id)
  const currencySymbol = getCurrencySymbol(currency)

  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('Food')
  const [categoryQuery, setCategoryQuery] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('UPI')
  const [transactionDate, setTransactionDate] = useState(getTodayIsoDate())
  const [description, setDescription] = useState('')
  const [personName, setPersonName] = useState('')
  const [shared, setShared] = useState(false)

  const [familyInfo, setFamilyInfo] = useState({ hasFamily: false, names: [] })
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  useEffect(() => {
    if (!visible) return
    if (initialExpense) {
      setAmount(
        initialExpense.amount !== undefined && initialExpense.amount !== null
          ? String(initialExpense.amount)
          : '',
      )
      setCategory(initialExpense.category || 'Food')
      setPaymentMethod(initialExpense.paymentMethod || 'UPI')
      setTransactionDate(
        initialExpense.transactionDate
          ? String(initialExpense.transactionDate).slice(0, 10)
          : getTodayIsoDate(),
      )
      setDescription(initialExpense.description || '')
      setPersonName(initialExpense.personName || '')
      setShared(Boolean(initialExpense.shared))
    } else {
      setAmount('')
      setCategory('Food')
      setPaymentMethod('UPI')
      setTransactionDate(getTodayIsoDate())
      setDescription('')
      setPersonName('')
      setShared(false)
    }
    setCategoryQuery('')
    setErrorMsg('')
    setFieldErrors({})
    setSubmitting(false)

    let active = true
    fetchFamilyMemberNames().then((res) => {
      if (active) setFamilyInfo(res)
    })
    return () => {
      active = false
    }
  }, [visible, initialExpense])

  const filteredCategories = useMemo(() => {
    const q = categoryQuery.trim().toLowerCase()
    if (!q) return EXPENSE_CATEGORIES
    return EXPENSE_CATEGORIES.filter((item) => item.toLowerCase().includes(q))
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
      nextErrors.category = 'Select an expense category.'
    }
    if (!paymentMethod) {
      nextErrors.paymentMethod = 'Select a payment method.'
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(transactionDate)) {
      nextErrors.transactionDate = 'Select a valid transaction date.'
    }
    const trimmedDesc = description.trim()
    if (!trimmedDesc) {
      nextErrors.description = 'Description is required.'
    } else if (trimmedDesc.length > 255) {
      nextErrors.description = 'Description must not exceed 255 characters.'
    }
    if (personName.trim().length > 100) {
      nextErrors.personName = 'Person / merchant name must not exceed 100 characters.'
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
      transactionDate,
      paymentMethod,
      personName: personName.trim() || null,
      shared,
    }

    setSubmitting(true)
    try {
      const saved = isEditing
        ? await updateExpense(initialExpense.id, payload)
        : await createExpense(payload)
      onSuccess?.(saved, isEditing ? 'updated' : 'created')
      onClose()
    } catch (err) {
      const parsed = extractApiError(
        err,
        isEditing ? 'Unable to update expense.' : 'Unable to save expense.',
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
              <View style={[styles.headerBadge, { backgroundColor: colors.accentSoft }]}>
                <Wallet size={19} color={colors.accent} />
              </View>
              <View>
                <Text style={[styles.headerTitle, { color: colors.text }]}>
                  {isEditing ? 'Edit Expense' : 'Record Expense'}
                </Text>
                <Text style={[styles.headerSub, { color: colors.textMuted }]}>
                  {isEditing
                    ? 'Update transaction details & sync balance'
                    : 'Amount-first entry synced directly with MySQL'}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close expense form"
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

            {/* Amount Composer */}
            <View
              style={[
                styles.amountCard,
                {
                  backgroundColor: isDark ? BRAND_COLORS.darkPlum : BRAND_COLORS.warmIvory,
                  borderColor: fieldErrors.amount ? colors.error : colors.borderStrong,
                },
              ]}
            >
              <Text style={[styles.fieldEyebrow, { color: colors.accent }]}>
                Expense Amount *
              </Text>
              <View style={styles.amountInputRow}>
                <Text style={[styles.currencySymbol, { color: colors.accent }]}>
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

            {/* Category Picker (All 11 categories + search) */}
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
                  placeholder="Filter categories..."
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
                  const Icon = getExpenseCategoryIcon(cat)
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
                        numberOfLines={1}
                      >
                        {cat}
                      </Text>
                    </Pressable>
                  )
                })}
                {filteredCategories.length === 0 ? (
                  <Text style={[styles.noMatchText, { color: colors.textMuted }]}>
                    No matching expense category.
                  </Text>
                ) : null}
              </View>
              {fieldErrors.category ? (
                <Text style={[styles.fieldError, { color: colors.error }]}>
                  {fieldErrors.category}
                </Text>
              ) : null}
            </View>

            {/* Date Picker */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Transaction Date *</Text>
              <Pressable
                onPress={() => setCalendarOpen(true)}
                style={[
                  styles.inputShell,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: fieldErrors.transactionDate
                      ? colors.error
                      : colors.border,
                  },
                ]}
              >
                <Calendar size={17} color={colors.accent} />
                <Text style={[styles.dateText, { color: colors.text }]}>
                  {formatDisplayDate(transactionDate)} ({transactionDate})
                </Text>
              </Pressable>
              {fieldErrors.transactionDate ? (
                <Text style={[styles.fieldError, { color: colors.error }]}>
                  {fieldErrors.transactionDate}
                </Text>
              ) : null}
            </View>

            {/* Payment Methods */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Payment Method *</Text>
              <View style={styles.chipWrap}>
                {PAYMENT_METHODS.map((method) => {
                  const Icon = getPaymentMethodIcon(method)
                  const selected = paymentMethod === method
                  return (
                    <Pressable
                      key={method}
                      onPress={() => setPaymentMethod(method)}
                      style={[
                        styles.methodChip,
                        {
                          backgroundColor: selected
                            ? activeChipBg
                            : colors.surfaceSubtle,
                          borderColor: selected ? activeChipBg : colors.border,
                        },
                      ]}
                    >
                      <Icon
                        size={14}
                        color={selected ? activeChipText : colors.accent}
                      />
                      <Text
                        style={[
                          styles.methodText,
                          { color: selected ? activeChipText : colors.text },
                        ]}
                      >
                        {method}
                      </Text>
                    </Pressable>
                  )
                })}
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
                  placeholder="e.g., Grocery run, Dinner with family, Metro pass"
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

            {/* Person / Family Member / Merchant */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.text }]}>
                Person / Family Member / Merchant{' '}
                <Text style={{ color: colors.textMuted, fontWeight: '400' }}>
                  (Optional)
                </Text>
              </Text>
              <View
                style={[
                  styles.inputShell,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: fieldErrors.personName ? colors.error : colors.border,
                  },
                ]}
              >
                <User size={17} color={colors.accent} />
                <TextInput
                  value={personName}
                  onChangeText={(txt) => {
                    setPersonName(txt)
                    if (fieldErrors.personName) {
                      setFieldErrors((prev) => ({ ...prev, personName: '' }))
                    }
                  }}
                  placeholder="e.g., Zomato, Mom, Self"
                  placeholderTextColor={colors.textMuted}
                  maxLength={100}
                  style={[styles.textInput, { color: colors.text }]}
                />
              </View>

              {familyInfo.names.length > 0 ? (
                <View style={styles.memberSuggestWrap}>
                  {familyInfo.names.map((memberName) => {
                    const active = personName.trim() === memberName
                    return (
                      <Pressable
                        key={memberName}
                        onPress={() =>
                          setPersonName((prev) =>
                            prev.trim() === memberName ? '' : memberName,
                          )
                        }
                        style={[
                          styles.memberChip,
                          {
                            backgroundColor: active
                              ? colors.accentSoft
                              : colors.surfaceSubtle,
                            borderColor: active ? colors.accent : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.memberChipText,
                            { color: active ? colors.accent : colors.textMuted },
                          ]}
                        >
                          {memberName}
                        </Text>
                      </Pressable>
                    )
                  })}
                </View>
              ) : null}
            </View>

            {/* Family Sharing Toggle */}
            <View
              style={[
                styles.shareCard,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: shared ? colors.accent : colors.border,
                },
              ]}
            >
              <View style={styles.shareLeft}>
                <View style={[styles.shareIcon, { backgroundColor: colors.accentSoft }]}>
                  <Users size={17} color={colors.accent} />
                </View>
                <View style={styles.shareTextCol}>
                  <Text style={[styles.shareTitle, { color: colors.text }]}>
                    Share with Family
                  </Text>
                  <Text style={[styles.shareDesc, { color: colors.textMuted }]}>
                    {shared
                      ? 'Visible to your family workspace members.'
                      : 'Private expense — visible only to your account.'}
                  </Text>
                </View>
              </View>
              <Switch
                value={shared}
                onValueChange={setShared}
                trackColor={{
                  false: colors.border,
                  true: isDark ? BRAND_COLORS.champagne : BRAND_COLORS.burgundy,
                }}
                thumbColor={BRAND_COLORS.warmIvory}
              />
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
              title={isEditing ? 'Save Changes' : 'Add Expense'}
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
        title="Expense Date"
        value={transactionDate}
        onSelect={(iso) => {
          setTransactionDate(iso)
          if (fieldErrors.transactionDate) {
            setFieldErrors((prev) => ({ ...prev, transactionDate: '' }))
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
    maxHeight: '92%',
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
    maxHeight: 540,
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
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  methodChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  methodText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  memberSuggestWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  memberChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  memberChipText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  shareCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderWidth: 1,
    borderRadius: 15,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  shareLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  shareIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareTextCol: {
    flex: 1,
  },
  shareTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  shareDesc: {
    fontSize: 11.5,
    marginTop: 1,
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
