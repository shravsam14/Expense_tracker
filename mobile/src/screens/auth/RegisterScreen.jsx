import { ArrowRight, Lock, Mail, User } from 'lucide-react-native'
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
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { extractApiError } from '../../services/api'
import { BRAND_COLORS } from '../../theme/tokens'

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth()
  const { isDark } = useTheme()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const validate = () => {
    const next = {}
    const trimmedName = fullName.trim()
    const trimmedEmail = email.trim()
    if (!trimmedName || trimmedName.length < 2) {
      next.fullName = 'Full name must be at least 2 characters.'
    } else if (trimmedName.length > 100) {
      next.fullName = 'Full name must not exceed 100 characters.'
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      next.email = 'Enter a valid email address.'
    }
    if (!password || password.length < 8 || password.length > 72) {
      next.password = 'Password must be between 8 and 72 characters.'
    }
    if (password !== confirmPassword) {
      next.confirmPassword = 'Passwords do not match.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleRegister = async () => {
    if (submitting) return
    setFormError('')
    if (!validate()) return

    setSubmitting(true)
    try {
      await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
      })
    } catch (err) {
      const parsed = extractApiError(err, 'Unable to create your account.')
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

          <View style={styles.heroBlock}>
            <Text
              style={[
                styles.heroTitle,
                { color: isDark ? BRAND_COLORS.warmIvory : BRAND_COLORS.darkText },
              ]}
            >
              Start Building{'\n'}Your{' '}
              <Text
                style={[
                  styles.heroAccent,
                  { color: isDark ? BRAND_COLORS.champagne : BRAND_COLORS.burgundy },
                ]}
              >
                Wealth
              </Text>
            </Text>
            <Text
              style={[
                styles.heroSubtitle,
                { color: isDark ? BRAND_COLORS.secondaryMuted : '#6D4C52' },
              ]}
            >
              One secure workspace for expenses, savings goals, budgets, and family sharing.
            </Text>
          </View>

          <IvoryCard style={styles.formCard}>
            <View style={styles.cardEmblem}>
              <BrandLogo size={32} color={BRAND_COLORS.burgundy} />
            </View>
            <Text style={styles.cardHeading}>Create Account</Text>
            <Text style={styles.cardSubheading}>
              Secured with JWT authentication and BCrypt hashing
            </Text>

            {Boolean(formError) && (
              <View style={styles.alertSpacer}>
                <AlertMessage type="error" message={formError} />
              </View>
            )}

            <View style={styles.fieldsStack}>
              <InputField
                label="Full Name"
                value={fullName}
                onChangeText={(val) => {
                  setFullName(val)
                  if (errors.fullName) setErrors((p) => ({ ...p, fullName: '' }))
                  if (formError) setFormError('')
                }}
                placeholder="Alex Morgan"
                icon={User}
                autoComplete="name"
                tone="ivory"
                error={errors.fullName}
                editable={!submitting}
              />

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
              />

              <InputField
                label="Password"
                value={password}
                onChangeText={(val) => {
                  setPassword(val)
                  if (errors.password) setErrors((p) => ({ ...p, password: '' }))
                  if (formError) setFormError('')
                }}
                placeholder="Minimum 8 characters"
                icon={Lock}
                secureTextEntry
                autoCapitalize="none"
                autoComplete="new-password"
                tone="ivory"
                error={errors.password}
                editable={!submitting}
              />

              <InputField
                label="Confirm Password"
                value={confirmPassword}
                onChangeText={(val) => {
                  setConfirmPassword(val)
                  if (errors.confirmPassword) {
                    setErrors((p) => ({ ...p, confirmPassword: '' }))
                  }
                }}
                placeholder="Re-enter your password"
                icon={Lock}
                secureTextEntry
                autoCapitalize="none"
                autoComplete="new-password"
                tone="ivory"
                error={errors.confirmPassword}
                editable={!submitting}
                onSubmitEditing={handleRegister}
              />

              <PrimaryButton
                title="Create Account"
                icon={ArrowRight}
                variant="burgundy"
                loading={submitting}
                onPress={handleRegister}
                style={styles.submitBtn}
              />
            </View>

            <GoldDivider style={styles.cardDivider} />

            <View style={styles.switchRow}>
              <Text style={styles.switchMuted}>Already have an account? </Text>
              <Pressable
                onPress={() => navigation.goBack()}
                hitSlop={8}
                accessibilityRole="link"
              >
                <Text style={styles.switchLink}>Sign in</Text>
              </Pressable>
            </View>
          </IvoryCard>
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
    gap: 16,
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
  },
  brandTag: {
    fontSize: 10.5,
    fontWeight: '600',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  heroBlock: {
    gap: 6,
  },
  heroTitle: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700',
  },
  heroAccent: {
    fontStyle: 'italic',
  },
  heroSubtitle: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  formCard: {
    gap: 4,
  },
  cardEmblem: {
    alignSelf: 'center',
    marginBottom: 4,
  },
  cardHeading: {
    fontSize: 21,
    fontWeight: '700',
    color: BRAND_COLORS.darkText,
    textAlign: 'center',
  },
  cardSubheading: {
    fontSize: 12.5,
    color: '#6E4D52',
    textAlign: 'center',
    marginBottom: 10,
  },
  alertSpacer: {
    marginBottom: 10,
  },
  fieldsStack: {
    gap: 11,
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
})
