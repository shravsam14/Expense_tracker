import { ArrowRight, Check, Lock, Mail, PiggyBank, Target, Wallet } from 'lucide-react-native'
import { useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import BrandLogo from '../../components/BrandLogo'
import {
  AlertMessage,
  GoldDivider,
  InputField,
  IvoryCard,
  PrimaryButton,
  ScreenContainer,
  ThemeTogglePill,
} from '../../components/ThemedPrimitives'
import { validateApiConfiguration } from '../../config/env'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { extractApiError } from '../../services/api'
import { BRAND_COLORS } from '../../theme/tokens'

export default function LoginScreen({ navigation }) {
  const { login, sessionNotice, clearSessionNotice } = useAuth()
  const { isDark } = useTheme()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(true)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const envStatus = validateApiConfiguration()

  const validate = () => {
    const next = {}
    const trimmedEmail = email.trim()
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      next.email = 'Enter a valid email address.'
    }
    if (!password) {
      next.password = 'Enter your password.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleLogin = async () => {
    if (submitting) return
    clearSessionNotice()
    setFormError('')
    if (!validate()) return

    setSubmitting(true)
    try {
      await login({
        email: email.trim(),
        password,
        rememberMe,
      })
    } catch (err) {
      const parsed = extractApiError(err, 'Invalid email or password.')
      if (Object.keys(parsed.validationErrors).length > 0) {
        setErrors(parsed.validationErrors)
      }
      setFormError(parsed.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ScreenContainer>
      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Top Brand Navigation */}
          <View style={styles.topRow}>
            <View style={styles.brandCluster}>
              <BrandLogo
                size={30}
                color={isDark ? BRAND_COLORS.parchment : BRAND_COLORS.burgundy}
              />
              <View>
                <Text
                  style={[
                    styles.brandName,
                    { color: isDark ? BRAND_COLORS.warmIvory : BRAND_COLORS.darkText },
                  ]}
                >
                  ExpenseTracker
                </Text>
                <Text
                  style={[
                    styles.brandTag,
                    { color: isDark ? BRAND_COLORS.champagne : BRAND_COLORS.mutedRose },
                  ]}
                >
                  Plan · Track · Grow
                </Text>
              </View>
            </View>
            <ThemeTogglePill />
          </View>

          {/* Hero Section */}
          <View style={styles.heroBlock}>
            <Text
              style={[
                styles.heroTitle,
                { color: isDark ? BRAND_COLORS.warmIvory : BRAND_COLORS.darkText },
              ]}
            >
              Take Control of{'\n'}Your{' '}
              <Text
                style={[
                  styles.heroAccent,
                  { color: isDark ? BRAND_COLORS.champagne : BRAND_COLORS.burgundy },
                ]}
              >
                Finances
              </Text>
            </Text>
            <Text
              style={[
                styles.heroSubtitle,
                { color: isDark ? BRAND_COLORS.secondaryMuted : '#6D4C52' },
              ]}
            >
              Track expenses, plan your goals, and build a brighter financial future.
            </Text>

            <View style={styles.highlightsRow}>
              {[
                { icon: Wallet, label: 'Track Expenses' },
                { icon: Target, label: 'Achieve Goals' },
                { icon: PiggyBank, label: 'Grow Smarter' },
              ].map((item) => {
                const Icon = item.icon
                return (
                  <View
                    key={item.label}
                    style={[
                      styles.highlightChip,
                      {
                        borderColor: isDark
                          ? 'rgba(216, 181, 138, 0.32)'
                          : 'rgba(113, 48, 68, 0.25)',
                        backgroundColor: isDark
                          ? 'rgba(38, 7, 16, 0.45)'
                          : 'rgba(255, 250, 245, 0.72)',
                      },
                    ]}
                  >
                    <Icon
                      size={13}
                      color={isDark ? BRAND_COLORS.champagne : BRAND_COLORS.burgundy}
                    />
                    <Text
                      style={[
                        styles.highlightLabel,
                        { color: isDark ? BRAND_COLORS.parchment : BRAND_COLORS.darkText },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </View>
                )
              })}
            </View>
          </View>

          {/* Warm Parchment Login Card */}
          <IvoryCard style={styles.formCard}>
            <View style={styles.cardEmblem}>
              <BrandLogo size={34} color={BRAND_COLORS.burgundy} />
            </View>
            <Text style={styles.cardHeading}>Welcome Back!</Text>
            <Text style={styles.cardSubheading}>
              Sign in to continue your financial journey
            </Text>

            {!envStatus.ok && (
              <View style={styles.alertSpacer}>
                <AlertMessage type="warning" message={envStatus.reason} />
              </View>
            )}
            {Boolean(sessionNotice) && (
              <View style={styles.alertSpacer}>
                <AlertMessage type="warning" message={sessionNotice} />
              </View>
            )}
            {Boolean(formError) && (
              <View style={styles.alertSpacer}>
                <AlertMessage type="error" message={formError} />
              </View>
            )}

            <View style={styles.fieldsStack}>
              <InputField
                label="Email Address"
                value={email}
                onChangeText={(val) => {
                  setEmail(val)
                  if (errors.email) setErrors((p) => ({ ...p, email: '' }))
                  if (formError) setFormError('')
                }}
                placeholder="you@example.com"
                icon={Mail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                tone="ivory"
                error={errors.email}
                editable={!submitting}
                returnKeyType="next"
              />

              <InputField
                label="Password"
                value={password}
                onChangeText={(val) => {
                  setPassword(val)
                  if (errors.password) setErrors((p) => ({ ...p, password: '' }))
                  if (formError) setFormError('')
                }}
                placeholder="Enter your password"
                icon={Lock}
                secureTextEntry
                autoCapitalize="none"
                autoComplete="password"
                tone="ivory"
                error={errors.password}
                editable={!submitting}
                returnKeyType="done"
                onSubmitEditing={handleLogin}
              />

              <Pressable
                onPress={() => setRememberMe((prev) => !prev)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: rememberMe }}
                style={styles.rememberRow}
              >
                <View
                  style={[
                    styles.checkbox,
                    rememberMe && styles.checkboxChecked,
                  ]}
                >
                  {rememberMe && <Check size={12} color={BRAND_COLORS.warmIvory} strokeWidth={3} />}
                </View>
                <Text style={styles.rememberLabel}>Remember me for 7 days</Text>
              </Pressable>

              <PrimaryButton
                title="Sign In"
                icon={ArrowRight}
                variant="burgundy"
                loading={submitting}
                onPress={handleLogin}
                style={styles.submitBtn}
              />
            </View>

            <GoldDivider style={styles.cardDivider} />

            <View style={styles.switchRow}>
              <Text style={styles.switchMuted}>Don&apos;t have an account? </Text>
              <Pressable
                onPress={() => navigation.navigate('Register')}
                hitSlop={8}
                accessibilityRole="link"
              >
                <Text style={styles.switchLink}>Create an account</Text>
              </Pressable>
            </View>
          </IvoryCard>

          <Text
            style={[
              styles.footerNote,
              { color: isDark ? BRAND_COLORS.secondaryMuted : '#6D4C52' },
            ]}
          >
            Better Decisions. A Wealthier You.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  )
}

const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
    justifyContent: 'space-between',
    gap: 18,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  brandCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandName: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  brandTag: {
    fontSize: 10.5,
    fontWeight: '600',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  heroBlock: {
    gap: 8,
  },
  heroTitle: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  heroAccent: {
    fontStyle: 'italic',
  },
  heroSubtitle: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  highlightsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  highlightChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  highlightLabel: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  formCard: {
    gap: 4,
  },
  cardEmblem: {
    alignSelf: 'center',
    marginBottom: 4,
  },
  cardHeading: {
    fontSize: 22,
    fontWeight: '700',
    color: BRAND_COLORS.darkText,
    textAlign: 'center',
  },
  cardSubheading: {
    fontSize: 13,
    color: '#6E4D52',
    textAlign: 'center',
    marginBottom: 10,
  },
  alertSpacer: {
    marginBottom: 10,
  },
  fieldsStack: {
    gap: 12,
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  checkbox: {
    width: 19,
    height: 19,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: BRAND_COLORS.burgundy,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFDF9',
  },
  checkboxChecked: {
    backgroundColor: BRAND_COLORS.burgundy,
  },
  rememberLabel: {
    fontSize: 13,
    color: BRAND_COLORS.darkText,
    fontWeight: '500',
  },
  submitBtn: {
    marginTop: 4,
  },
  cardDivider: {
    marginVertical: 14,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  switchMuted: {
    fontSize: 13,
    color: '#6E4D52',
  },
  switchLink: {
    fontSize: 13,
    fontWeight: '700',
    color: BRAND_COLORS.burgundy,
  },
  footerNote: {
    textAlign: 'center',
    fontSize: 12,
    fontStyle: 'italic',
  },
})
