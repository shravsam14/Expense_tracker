import * as ImagePicker from 'expo-image-picker'
import {
  Bell,
  Camera,
  Check,
  KeyRound,
  LogOut,
  Mail,
  Moon,
  Sun,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react-native'
import { useEffect, useState } from 'react'
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native'
import {
  AlertMessage,
  AvatarBadge,
  GoldDivider,
  InputField,
  PrimaryButton,
  ScreenContainer,
  SurfaceCard,
} from '../../components/ThemedPrimitives'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { extractApiError } from '../../services/api'
import {
  deleteProfilePhoto,
  fetchProfile,
  fetchSettings,
  updateProfile,
  updateSettings,
  uploadProfilePhoto,
} from '../../services/settingsService'
import { BRAND_COLORS } from '../../theme/tokens'

const MAX_PHOTO_BYTES = 2 * 1024 * 1024
const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP']

export default function ProfileAndSettingsScreen({ navigation }) {
  const {
    user,
    avatarSource,
    logout,
    refreshProfile,
    updateCachedSettings,
  } = useAuth()
  const { colors, setThemeMode } = useTheme()

  const [fullName, setFullName] = useState(user?.fullName || '')
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState(user?.email || '')
  const [hasServerPhoto, setHasServerPhoto] = useState(false)

  const [pendingPhoto, setPendingPhoto] = useState(null)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [photoError, setPhotoError] = useState('')

  const [profileErrors, setProfileErrors] = useState({})
  const [profileBanner, setProfileBanner] = useState({ type: '', message: '' })
  const [savingProfile, setSavingProfile] = useState(false)

  const [prefs, setPrefs] = useState({
    preferredTheme: 'dark',
    preferredCurrency: 'INR',
    notificationPreferences: {
      budgetAlerts: true,
      emiReminders: true,
      billReminders: true,
      savingsMilestones: true,
    },
  })
  const [savingPrefs, setSavingPrefs] = useState(false)
  const [prefsBanner, setPrefsBanner] = useState({ type: '', message: '' })

  useEffect(() => {
    let active = true
    Promise.all([fetchProfile(), fetchSettings()])
      .then(([profileRes, settingsRes]) => {
        if (!active) return
        setFullName(profileRes.fullName || '')
        setDisplayName(profileRes.displayName || '')
        setEmail(profileRes.email || '')
        setHasServerPhoto(Boolean(profileRes.profilePhotoUrl))
        setPrefs({
          preferredTheme: settingsRes.preferredTheme || 'dark',
          preferredCurrency: settingsRes.preferredCurrency || 'INR',
          notificationPreferences: settingsRes.notificationPreferences || {
            budgetAlerts: true,
            emiReminders: true,
            billReminders: true,
            savingsMilestones: true,
          },
        })
      })
      .catch(() => {
        // Retain current AuthContext state gracefully
      })
    return () => {
      active = false
    }
  }, [])

  const handlePickPhoto = async () => {
    setPhotoError('')
    setProfileBanner({ type: '', message: '' })
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (!perm.granted) {
        setPhotoError('Media library permission is required to select a profile photo.')
        return
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      })

      if (result.canceled || !result.assets?.[0]) {
        return
      }

      const asset = result.assets[0]
      const fileName = (asset.fileName || asset.uri || '').toLowerCase()
      const mime = (asset.mimeType || '').toLowerCase()
      const validType =
        ['image/jpeg', 'image/jpg', 'image/png'].includes(mime) ||
        /\.(jpg|jpeg|png)$/i.test(fileName)

      if (!validType) {
        setPhotoError('Only JPG, JPEG, or PNG images are supported.')
        return
      }
      if (asset.fileSize && asset.fileSize > MAX_PHOTO_BYTES) {
        setPhotoError('Profile photo must be 2 MB or smaller.')
        return
      }
      setPendingPhoto(asset)
    } catch {
      setPhotoError('Unable to open device photo picker.')
    }
  }

  const handleSavePhoto = async () => {
    if (!pendingPhoto || photoBusy) return
    setPhotoBusy(true)
    setPhotoError('')
    setProfileBanner({ type: '', message: '' })
    try {
      const updated = await uploadProfilePhoto(pendingPhoto)
      setHasServerPhoto(Boolean(updated.profilePhotoUrl))
      setPendingPhoto(null)
      await refreshProfile()
      setProfileBanner({ type: 'success', message: 'Profile photo saved.' })
    } catch (err) {
      setPhotoError(extractApiError(err, 'Unable to upload profile photo.').message)
    } finally {
      setPhotoBusy(false)
    }
  }

  const handleRemovePhoto = async () => {
    if (photoBusy) return
    setPhotoBusy(true)
    setPhotoError('')
    setProfileBanner({ type: '', message: '' })
    try {
      await deleteProfilePhoto()
      setHasServerPhoto(false)
      setPendingPhoto(null)
      await refreshProfile()
      setProfileBanner({ type: 'success', message: 'Profile photo removed.' })
    } catch (err) {
      setPhotoError(extractApiError(err, 'Unable to remove profile photo.').message)
    } finally {
      setPhotoBusy(false)
    }
  }

  const handleSaveProfile = async () => {
    if (savingProfile) return
    setProfileBanner({ type: '', message: '' })
    setProfileErrors({})

    const trimmedName = fullName.trim()
    if (!trimmedName || trimmedName.length < 2) {
      setProfileErrors({ fullName: 'Full name must be at least 2 characters.' })
      return
    }

    setSavingProfile(true)
    try {
      await updateProfile({
        fullName: trimmedName,
        displayName: displayName.trim() || null,
      })
      await refreshProfile()
      setProfileBanner({ type: 'success', message: 'Profile information saved.' })
    } catch (err) {
      const parsed = extractApiError(err, 'Unable to save profile details.')
      if (Object.keys(parsed.validationErrors).length > 0) {
        setProfileErrors(parsed.validationErrors)
      }
      setProfileBanner({ type: 'error', message: parsed.message })
    } finally {
      setSavingProfile(false)
    }
  }

  const persistPreferences = async (nextPrefs) => {
    setPrefs(nextPrefs)
    setThemeMode(nextPrefs.preferredTheme)
    setSavingPrefs(true)
    setPrefsBanner({ type: '', message: '' })
    try {
      const saved = await updateSettings(nextPrefs)
      updateCachedSettings(saved)
      setPrefsBanner({ type: 'success', message: 'Preferences updated in MySQL.' })
    } catch (err) {
      setPrefsBanner({
        type: 'error',
        message: extractApiError(err, 'Unable to update preferences.').message,
      })
    } finally {
      setSavingPrefs(false)
    }
  }

  const confirmLogout = () => {
    Alert.alert(
      'Sign out of ExpenseTracker?',
      'Your saved JWT token will be cleared from SecureStore.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: () => logout() },
      ],
    )
  }

  const previewSource = pendingPhoto?.uri ? { uri: pendingPhoto.uri } : avatarSource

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
          {/* Section A: Profile Information */}
          <SurfaceCard style={styles.sectionCard}>
            <Text style={[styles.sectionHeading, { color: colors.text }]}>
              A. Profile Information
            </Text>
            <GoldDivider />

            <AlertMessage
              type={profileBanner.type || 'success'}
              message={profileBanner.message}
            />

            <View style={[styles.photoRow, { borderColor: colors.border }]}>
              <AvatarBadge
                source={previewSource}
                fullName={fullName}
                email={email}
                size={68}
              />
              <View style={styles.photoControls}>
                <Text style={[styles.photoTitle, { color: colors.text }]}>
                  Profile Picture
                </Text>
                <Text style={[styles.photoHint, { color: colors.textMuted }]}>
                  JPG or PNG (max 2 MB) from your device
                </Text>
                <AlertMessage type="error" message={photoError} />

                <View style={styles.photoBtnRow}>
                  {pendingPhoto ? (
                    <>
                      <PrimaryButton
                        title="Save Photo"
                        icon={Check}
                        loading={photoBusy}
                        onPress={handleSavePhoto}
                        style={styles.compactBtn}
                      />
                      <PrimaryButton
                        title="Cancel"
                        variant="outline"
                        icon={X}
                        disabled={photoBusy}
                        onPress={() => setPendingPhoto(null)}
                        style={styles.compactBtn}
                      />
                    </>
                  ) : (
                    <>
                      <PrimaryButton
                        title={hasServerPhoto ? 'Change Photo' : 'Upload Photo'}
                        icon={hasServerPhoto ? Camera : Upload}
                        variant="burgundy"
                        disabled={photoBusy}
                        onPress={handlePickPhoto}
                        style={styles.compactBtn}
                      />
                      {hasServerPhoto && (
                        <PrimaryButton
                          title="Remove"
                          icon={Trash2}
                          variant="danger"
                          loading={photoBusy}
                          onPress={handleRemovePhoto}
                          style={styles.compactBtn}
                        />
                      )}
                    </>
                  )}
                </View>
              </View>
            </View>

            <InputField
              label="Full Name"
              value={fullName}
              onChangeText={(val) => {
                setFullName(val)
                if (profileErrors.fullName) setProfileErrors((p) => ({ ...p, fullName: '' }))
              }}
              placeholder="Your full name"
              icon={User}
              error={profileErrors.fullName}
              editable={!savingProfile}
            />

            <InputField
              label="Display Name (optional)"
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Preferred short name"
              icon={User}
              editable={!savingProfile}
            />

            <InputField
              label="Email Address"
              value={email}
              icon={Mail}
              editable={false}
              hint="Account email is verified by authentication and read-only."
            />

            <PrimaryButton
              title="Save Profile Changes"
              loading={savingProfile}
              onPress={handleSaveProfile}
            />
          </SurfaceCard>

          {/* Section B: Preferences */}
          <SurfaceCard style={styles.sectionCard}>
            <Text style={[styles.sectionHeading, { color: colors.text }]}>
              B. Preferences
            </Text>
            <GoldDivider />

            <AlertMessage
              type={prefsBanner.type || 'success'}
              message={prefsBanner.message}
            />

            <Text style={[styles.subLabel, { color: colors.text }]}>Theme</Text>
            <View style={styles.themeGrid}>
              {[
                { key: 'dark', label: 'Burgundy Wine', sub: 'Dark mode', icon: Moon },
                { key: 'light', label: 'Warm Ivory', sub: 'Light mode', icon: Sun },
              ].map((opt) => {
                const active = prefs.preferredTheme === opt.key
                const Icon = opt.icon
                return (
                  <Pressable
                    key={opt.key}
                    disabled={savingPrefs}
                    onPress={() => persistPreferences({ ...prefs, preferredTheme: opt.key })}
                    style={[
                      styles.themeOption,
                      {
                        borderColor: active ? colors.accent : colors.border,
                        backgroundColor: active ? colors.accentSoft : colors.surfaceSubtle,
                      },
                    ]}
                  >
                    <Icon size={18} color={colors.accent} />
                    <Text style={[styles.themeOptTitle, { color: colors.text }]}>
                      {opt.label}
                    </Text>
                    <Text style={[styles.themeOptSub, { color: colors.textMuted }]}>
                      {opt.sub}
                    </Text>
                  </Pressable>
                )
              })}
            </View>

            <Text style={[styles.subLabel, { color: colors.text }]}>Currency</Text>
            <View style={styles.currencyRow}>
              {CURRENCIES.map((code) => {
                const active = prefs.preferredCurrency === code
                return (
                  <Pressable
                    key={code}
                    disabled={savingPrefs}
                    onPress={() => persistPreferences({ ...prefs, preferredCurrency: code })}
                    style={[
                      styles.currencyChip,
                      {
                        borderColor: active ? colors.accent : colors.border,
                        backgroundColor: active ? colors.primaryButtonBg : colors.surfaceSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.currencyLabel,
                        { color: active ? colors.primaryButtonText : colors.text },
                      ]}
                    >
                      {code}
                    </Text>
                  </Pressable>
                )
              })}
            </View>

            <View style={styles.notifHeader}>
              <Bell size={16} color={colors.accent} />
              <Text style={[styles.subLabel, { color: colors.text }]}>
                Notification Preferences
              </Text>
            </View>
            {[
              { key: 'budgetAlerts', label: 'Budget threshold alerts' },
              { key: 'emiReminders', label: 'Upcoming EMI due reminders' },
              { key: 'billReminders', label: 'Planned bill reminders' },
              { key: 'savingsMilestones', label: 'Savings milestone alerts' },
            ].map((item) => (
              <View
                key={item.key}
                style={[styles.switchRow, { borderColor: colors.border }]}
              >
                <Text style={[styles.switchLabel, { color: colors.text }]}>
                  {item.label}
                </Text>
                <Switch
                  value={Boolean(prefs.notificationPreferences?.[item.key])}
                  disabled={savingPrefs}
                  trackColor={{
                    false: colors.border,
                    true: BRAND_COLORS.mutedRose,
                  }}
                  thumbColor={
                    prefs.notificationPreferences?.[item.key]
                      ? BRAND_COLORS.champagne
                      : '#EAE2DC'
                  }
                  onValueChange={(nextVal) =>
                    persistPreferences({
                      ...prefs,
                      notificationPreferences: {
                        ...prefs.notificationPreferences,
                        [item.key]: nextVal,
                      },
                    })
                  }
                />
              </View>
            ))}
          </SurfaceCard>

          {/* Section C: Security & Session */}
          <SurfaceCard style={styles.sectionCard}>
            <Text style={[styles.sectionHeading, { color: colors.text }]}>
              C. Security &amp; Session
            </Text>
            <GoldDivider />
            <PrimaryButton
              title="Change Password"
              icon={KeyRound}
              variant="outline"
              onPress={() => navigation.navigate('ChangePassword')}
            />
            <PrimaryButton
              title="Sign Out"
              icon={LogOut}
              variant="danger"
              onPress={confirmLogout}
            />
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
    gap: 16,
    paddingBottom: 32,
  },
  sectionCard: {
    gap: 12,
  },
  sectionHeading: {
    fontSize: 17,
    fontWeight: '700',
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  photoControls: {
    flex: 1,
    gap: 6,
  },
  photoTitle: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  photoHint: {
    fontSize: 12,
  },
  photoBtnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  compactBtn: {
    minHeight: 40,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  subLabel: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  themeGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  themeOption: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 4,
  },
  themeOptTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    marginTop: 2,
  },
  themeOptSub: {
    fontSize: 11.5,
  },
  currencyRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  currencyChip: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  currencyLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  notifHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  switchLabel: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '500',
  },
})
