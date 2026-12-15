import { LinearGradient } from 'expo-linear-gradient'
import { Eye, EyeOff, Moon, Sun } from 'lucide-react-native'
import { useState } from 'react'
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTheme } from '../context/ThemeContext'
import { BRAND_COLORS } from '../theme/tokens'
import { getInitials } from '../utils/format'

export function ScreenContainer({
  children,
  edges = ['top', 'left', 'right'],
  style,
}) {
  const { colors } = useTheme()
  return (
    <LinearGradient
      colors={colors.gradientCanvas}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.flexOne}
    >
      <SafeAreaView edges={edges} style={[styles.flexOne, style]}>
        {children}
      </SafeAreaView>
    </LinearGradient>
  )
}

export function IvoryCard({ children, style }) {
  return (
    <LinearGradient
      colors={['#FBF3EA', '#F3DFCC']}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={[styles.ivoryCard, style]}
    >
      {children}
    </LinearGradient>
  )
}

export function BurgundyCard({ children, style }) {
  return (
    <LinearGradient
      colors={['#4A1021', '#310812', '#260710']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.burgundyCard, style]}
    >
      {children}
    </LinearGradient>
  )
}

export function SurfaceCard({ children, style }) {
  const { colors } = useTheme()
  return (
    <View
      style={[
        styles.surfaceCard,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        style,
      ]}
    >
      {children}
    </View>
  )
}

export function GoldDivider({ style }) {
  return (
    <LinearGradient
      colors={['rgba(216,181,138,0.55)', 'rgba(185,151,104,0.22)', 'transparent']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={[styles.divider, style]}
    />
  )
}

export function PrimaryButton({
  title,
  onPress,
  loading = false,
  disabled = false,
  variant = 'champagne', // 'champagne' | 'burgundy' | 'outline' | 'danger'
  icon: Icon,
  style,
}) {
  const { colors } = useTheme()
  const isDisabled = disabled || loading

  const palette = {
    champagne: {
      bg: BRAND_COLORS.champagne,
      border: BRAND_COLORS.mutedGold,
      text: BRAND_COLORS.deepWine,
    },
    burgundy: {
      bg: BRAND_COLORS.burgundy,
      border: BRAND_COLORS.mutedRose,
      text: BRAND_COLORS.warmIvory,
    },
    outline: {
      bg: 'transparent',
      border: colors.borderStrong,
      text: colors.text,
    },
    danger: {
      bg: colors.errorBg,
      border: colors.error,
      text: colors.error,
    },
  }[variant]

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        styles.buttonBase,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
          opacity: isDisabled ? 0.58 : pressed ? 0.88 : 1,
          transform: [{ scale: pressed && !isDisabled ? 0.985 : 1 }],
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={palette.text} />
      ) : (
        <>
          {Icon && <Icon size={18} color={palette.text} strokeWidth={2.1} />}
          <Text style={[styles.buttonText, { color: palette.text }]}>{title}</Text>
        </>
      )}
    </Pressable>
  )
}

export function InputField({
  label,
  value,
  onChangeText,
  placeholder,
  icon: Icon,
  secureTextEntry = false,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  autoComplete,
  error,
  hint,
  editable = true,
  tone = 'theme', // 'theme' | 'ivory'
  returnKeyType = 'done',
  onSubmitEditing,
}) {
  const { colors } = useTheme()
  const [hidden, setHidden] = useState(Boolean(secureTextEntry))

  const isIvory = tone === 'ivory'
  const labelColor = isIvory ? BRAND_COLORS.darkText : colors.text
  const bgColor = isIvory ? 'rgba(255, 252, 248, 0.9)' : colors.surfaceSubtle
  const textColor = isIvory ? BRAND_COLORS.darkText : colors.text
  const placeholderColor = isIvory ? '#8A696E' : colors.textMuted
  const iconColor = isIvory ? BRAND_COLORS.burgundy : colors.accent
  const borderColor = error
    ? isIvory
      ? BRAND_COLORS.danger
      : colors.error
    : isIvory
      ? 'rgba(185, 151, 104, 0.55)'
      : colors.border

  return (
    <View style={styles.inputGroup}>
      {label ? (
        <Text style={[styles.inputLabel, { color: labelColor }]}>{label}</Text>
      ) : null}
      <View
        style={[
          styles.inputWrapper,
          {
            backgroundColor: bgColor,
            borderColor,
            opacity: editable ? 1 : 0.65,
          },
        ]}
      >
        {Icon && (
          <View style={styles.inputIconLeft}>
            <Icon size={18} color={iconColor} strokeWidth={1.9} />
          </View>
        )}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={placeholderColor}
          secureTextEntry={secureTextEntry ? hidden : false}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          editable={editable}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          style={[styles.textInput, { color: textColor }]}
        />
        {secureTextEntry && (
          <Pressable
            onPress={() => setHidden((prev) => !prev)}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            hitSlop={10}
            style={styles.eyeButton}
          >
            {hidden ? (
              <Eye size={18} color={placeholderColor} />
            ) : (
              <EyeOff size={18} color={iconColor} />
            )}
          </Pressable>
        )}
      </View>
      {error ? (
        <Text
          style={[
            styles.errorText,
            { color: isIvory ? BRAND_COLORS.danger : colors.error },
          ]}
        >
          {error}
        </Text>
      ) : hint ? (
        <Text style={[styles.hintText, { color: placeholderColor }]}>{hint}</Text>
      ) : null}
    </View>
  )
}

export function AlertMessage({ type = 'error', message }) {
  const { colors } = useTheme()
  if (!message) return null

  const palette = {
    error: { bg: colors.errorBg, border: colors.error, text: colors.error },
    success: { bg: colors.successBg, border: colors.success, text: colors.success },
    warning: { bg: colors.warningBg, border: colors.warning, text: colors.warning },
    info: { bg: colors.accentSoft, border: colors.accent, text: colors.text },
  }[type]

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.alertBox,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
        },
      ]}
    >
      <Text style={[styles.alertText, { color: palette.text }]}>{message}</Text>
    </View>
  )
}

export function AvatarBadge({ source, fullName, email, size = 56 }) {
  const [imageError, setImageError] = useState(false)
  const initials = getInitials(fullName, email)

  if (source?.uri && !imageError) {
    return (
      <Image
        source={source}
        onError={() => setImageError(true)}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 2,
          borderColor: BRAND_COLORS.champagne,
        }}
      />
    )
  }

  return (
    <View
      style={[
        styles.avatarFallback,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
        },
      ]}
    >
      <Text
        style={[
          styles.avatarInitials,
          { fontSize: Math.max(14, Math.round(size * 0.34)) },
        ]}
      >
        {initials}
      </Text>
    </View>
  )
}

export function ThemeTogglePill() {
  const { isDark, toggleTheme } = useTheme()
  return (
    <Pressable
      onPress={toggleTheme}
      accessibilityRole="button"
      accessibilityLabel={`Switch to ${isDark ? 'light' : 'dark'} theme`}
      style={({ pressed }) => [
        styles.themePill,
        {
          backgroundColor: isDark ? 'rgba(38, 7, 16, 0.72)' : 'rgba(74, 16, 33, 0.12)',
          borderColor: isDark ? 'rgba(216, 181, 138, 0.4)' : 'rgba(74, 16, 33, 0.25)',
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      {isDark ? (
        <Sun size={15} color={BRAND_COLORS.champagne} />
      ) : (
        <Moon size={15} color={BRAND_COLORS.burgundy} />
      )}
      <Text
        style={[
          styles.themePillText,
          { color: isDark ? BRAND_COLORS.warmIvory : BRAND_COLORS.burgundy },
        ]}
      >
        {isDark ? 'Light' : 'Dark'}
      </Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  ivoryCard: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(216, 181, 138, 0.6)',
    padding: 20,
    shadowColor: '#0E0205',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
    elevation: 5,
  },
  burgundyCard: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(216, 181, 138, 0.3)',
    padding: 20,
    shadowColor: '#0E0205',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.34,
    shadowRadius: 18,
    elevation: 5,
  },
  surfaceCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
  },
  divider: {
    height: 1,
    width: '100%',
  },
  buttonBase: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  inputWrapper: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  inputIconLeft: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 11,
  },
  eyeButton: {
    paddingLeft: 10,
    paddingVertical: 6,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
  },
  hintText: {
    fontSize: 12,
  },
  alertBox: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  alertText: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  avatarFallback: {
    backgroundColor: BRAND_COLORS.mutedRose,
    borderWidth: 2,
    borderColor: BRAND_COLORS.champagne,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    color: BRAND_COLORS.warmIvory,
    fontWeight: '700',
  },
  themePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  themePillText: {
    fontSize: 12,
    fontWeight: '700',
  },
})
