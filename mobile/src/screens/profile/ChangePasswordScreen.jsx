import { Lock, ShieldCheck } from 'lucide-react-native'
import { useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native'
import {
  AlertMessage,
  GoldDivider,
  InputField,
  PrimaryButton,
  ScreenContainer,
  SurfaceCard,
} from '../../components/ThemedPrimitives'
import { useTheme } from '../../context/ThemeContext'
import { extractApiError } from '../../services/api'
import { changePassword } from '../../services/settingsService'

export default function ChangePasswordScreen({ navigation }) {
  const { colors } = useTheme()

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [banner, setBanner] = useState({ type: '', message: '' })
  const [submitting, setSubmitting] = useState(false)

  const validate = () => {
    const next = {}
    if (!currentPassword) {
      next.currentPassword = 'Enter your current password.'
    }
    if (!newPassword || newPassword.length < 8 || newPassword.length > 72) {
      next.newPassword = 'New password must be between 8 and 72 characters.'
    } else if (currentPassword && newPassword === currentPassword) {
      next.newPassword = 'New password must differ from your current password.'
    }
    if (!confirmPassword) {
      next.confirmPassword = 'Confirm your new password.'
    } else if (newPassword !== confirmPassword) {
      next.confirmPassword = 'Passwords do not match.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async () => {
    if (submitting) return
    setBanner({ type: '', message: '' })
    if (!validate()) return

    setSubmitting(true)
    try {
      await changePassword({ currentPassword, newPassword })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setErrors({})
      setBanner({
        type: 'success',
        message: 'Password updated securely with BCrypt.',
      })
    } catch (err) {
      const parsed = extractApiError(err, 'Unable to update password.')
      if (Object.keys(parsed.validationErrors).length > 0) {
        setErrors(parsed.validationErrors)
      }
      setBanner({ type: 'error', message: parsed.message })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ScreenContainer edges={['left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <SurfaceCard style={styles.card}>
            <View style={styles.headerRow}>
              <ShieldCheck size={20} color={colors.accent} />
              <Text style={[styles.heading, { color: colors.text }]}>
                Security Update
              </Text>
            </View>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              Verify your existing password before setting a new BCrypt-protected password.
            </Text>
            <GoldDivider />

            <AlertMessage
              type={banner.type || 'success'}
              message={banner.message}
            />

            <InputField
              label="Current Password"
              value={currentPassword}
              onChangeText={(val) => {
                setCurrentPassword(val)
                if (errors.currentPassword) setErrors((p) => ({ ...p, currentPassword: '' }))
              }}
              placeholder="Enter current password"
              icon={Lock}
              secureTextEntry
              autoCapitalize="none"
              error={errors.currentPassword}
              editable={!submitting}
            />

            <InputField
              label="New Password"
              value={newPassword}
              onChangeText={(val) => {
                setNewPassword(val)
                if (errors.newPassword) setErrors((p) => ({ ...p, newPassword: '' }))
              }}
              placeholder="8–72 characters"
              icon={Lock}
              secureTextEntry
              autoCapitalize="none"
              error={errors.newPassword}
              editable={!submitting}
            />

            <InputField
              label="Confirm New Password"
              value={confirmPassword}
              onChangeText={(val) => {
                setConfirmPassword(val)
                if (errors.confirmPassword) setErrors((p) => ({ ...p, confirmPassword: '' }))
              }}
              placeholder="Re-enter new password"
              icon={Lock}
              secureTextEntry
              autoCapitalize="none"
              error={errors.confirmPassword}
              editable={!submitting}
              onSubmitEditing={handleSubmit}
            />

            <View style={styles.btnStack}>
              <PrimaryButton
                title="Update Password"
                loading={submitting}
                onPress={handleSubmit}
              />
              <PrimaryButton
                title="Back"
                variant="outline"
                disabled={submitting}
                onPress={() => navigation.goBack()}
              />
            </View>
          </SurfaceCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  )
}

const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  scrollContent: {
    padding: 18,
    paddingBottom: 32,
  },
  card: {
    gap: 13,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heading: {
    fontSize: 18,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
  },
  btnStack: {
    gap: 10,
    marginTop: 4,
  },
})
