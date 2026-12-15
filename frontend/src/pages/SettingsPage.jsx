import {
  ArrowRight,
  Bell,
  Calendar,
  Camera,
  Check,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
  Sliders,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Input,
  Select,
  SkeletonBlock,
} from '../components/ui'
import { useAuth } from '../hooks/useAuth'
import { extractApiError } from '../services/api'
import {
  changePassword,
  deleteProfilePhoto,
  fetchProfile,
  fetchSettings,
  updateProfile,
  updateSettings,
  uploadProfilePhoto,
} from '../services/settingsService'
import { formatDisplayDate } from '../utils/ledger'

const MAX_PHOTO_BYTES = 2 * 1024 * 1024
const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/jpg', 'image/png']

const SECTION_LINKS = [
  { id: 'profile', label: 'Profile Information', icon: User },
  { id: 'preferences', label: 'Preferences', icon: Sliders },
  { id: 'security', label: 'Security', icon: ShieldCheck },
  { id: 'account', label: 'Other Account Settings', icon: LogOut },
]

export default function SettingsPage() {
  const { user, avatarUrl, logout, updateCurrency, updateUserSummary, refreshAvatar } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [isLoading, setIsLoading] = useState(true)

  // Profile form
  const [profile, setProfile] = useState({
    fullName: user?.fullName || '',
    displayName: '',
    profilePhotoUrl: '',
    email: user?.email || '',
    createdAt: '',
  })
  const [profileBanner, setProfileBanner] = useState({ type: '', message: '' })
  const [profileErrors, setProfileErrors] = useState({})
  const [savingProfile, setSavingProfile] = useState(false)

  // Profile Picture Upload State
  const fileInputRef = useRef(null)
  const [pendingPhotoFile, setPendingPhotoFile] = useState(null)
  const [pendingPreviewUrl, setPendingPreviewUrl] = useState('')
  const [photoError, setPhotoError] = useState('')
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [removingPhoto, setRemovingPhoto] = useState(false)

  // Password form
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [passwordBanner, setPasswordBanner] = useState({ type: '', message: '' })
  const [passwordErrors, setPasswordErrors] = useState({})
  const [savingPassword, setSavingPassword] = useState(false)

  // Preferences form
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
  const [prefsBanner, setPrefsBanner] = useState({ type: '', message: '' })
  const [savingPrefs, setSavingPrefs] = useState(false)

  const [confirmLogout, setConfirmLogout] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([fetchProfile(), fetchSettings()])
      .then(([profileRes, settingsRes]) => {
        if (!active) return
        setProfile({
          fullName: profileRes.fullName || '',
          displayName: profileRes.displayName || '',
          profilePhotoUrl: profileRes.profilePhotoUrl || '',
          email: profileRes.email || '',
          createdAt: profileRes.createdAt || '',
        })
        setPrefs({
          preferredTheme: 'dark',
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
        // Fallback silently to existing user state
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (isLoading || !location.hash) return
    const rawId = location.hash.replace('#', '')
    const targetId = rawId === 'password' ? 'security' : rawId
    const section = document.getElementById(targetId)
    if (section) {
      section.scrollIntoView({ behavior: 'smooth', block: 'start' })
      if (targetId === 'profile') {
        document.getElementById('settings-full-name')?.focus({ preventScroll: true })
      } else if (targetId === 'security') {
        document.getElementById('settings-current-password')?.focus({ preventScroll: true })
      }
    }
  }, [isLoading, location.hash])

  const scrollToSection = (sectionId) => {
    const el = document.getElementById(sectionId)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  useEffect(() => {
    return () => {
      if (pendingPreviewUrl) {
        URL.revokeObjectURL(pendingPreviewUrl)
      }
    }
  }, [pendingPreviewUrl])

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setProfileBanner({ type: '', message: '' })
    setProfileErrors({})

    if (!profile.fullName.trim() || profile.fullName.trim().length < 2) {
      setProfileErrors({ fullName: 'Full name must be at least 2 characters.' })
      return
    }

    setSavingProfile(true)
    try {
      const updated = await updateProfile({
        fullName: profile.fullName.trim(),
        displayName: profile.displayName.trim() || null,
      })
      updateUserSummary({ fullName: updated.fullName })
      setProfileBanner({ type: 'success', message: 'Profile details saved.' })
    } catch (err) {
      const parsed = extractApiError(err, 'Unable to update profile.')
      if (Object.keys(parsed.validationErrors).length > 0) {
        setProfileErrors(parsed.validationErrors)
      }
      setProfileBanner({ type: 'error', message: parsed.message })
    } finally {
      setSavingProfile(false)
    }
  }

  const handleSelectPhoto = (event) => {
    setPhotoError('')
    setProfileBanner({ type: '', message: '' })
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    const ext = file.name?.split('.').pop()?.toLowerCase() || ''
    const typeOk = ALLOWED_PHOTO_TYPES.includes(file.type?.toLowerCase()) || ['jpg', 'jpeg', 'png'].includes(ext)
    if (!typeOk) {
      setPhotoError('Please choose a valid JPG, JPEG, or PNG image.')
      return
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoError('Image file size must be 2 MB or smaller.')
      return
    }

    if (pendingPreviewUrl) {
      URL.revokeObjectURL(pendingPreviewUrl)
    }
    setPendingPhotoFile(file)
    setPendingPreviewUrl(URL.createObjectURL(file))
  }

  const handleCancelPendingPhoto = () => {
    if (pendingPreviewUrl) {
      URL.revokeObjectURL(pendingPreviewUrl)
    }
    setPendingPhotoFile(null)
    setPendingPreviewUrl('')
    setPhotoError('')
  }

  const handleUploadPhoto = async () => {
    if (!pendingPhotoFile || uploadingPhoto) return
    setUploadingPhoto(true)
    setPhotoError('')
    setProfileBanner({ type: '', message: '' })
    try {
      const updated = await uploadProfilePhoto(pendingPhotoFile)
      setProfile((prev) => ({
        ...prev,
        profilePhotoUrl: updated.profilePhotoUrl || '',
      }))
      if (pendingPreviewUrl) {
        URL.revokeObjectURL(pendingPreviewUrl)
      }
      setPendingPhotoFile(null)
      setPendingPreviewUrl('')
      await refreshAvatar()
      setProfileBanner({ type: 'success', message: 'Profile picture saved successfully.' })
    } catch (err) {
      setPhotoError(extractApiError(err, 'Unable to upload profile picture.').message)
    } finally {
      setUploadingPhoto(false)
    }
  }

  const handleRemovePhoto = async () => {
    if (removingPhoto) return
    setRemovingPhoto(true)
    setPhotoError('')
    setProfileBanner({ type: '', message: '' })
    try {
      await deleteProfilePhoto()
      setProfile((prev) => ({ ...prev, profilePhotoUrl: '' }))
      handleCancelPendingPhoto()
      await refreshAvatar()
      setProfileBanner({ type: 'success', message: 'Profile picture removed.' })
    } catch (err) {
      setPhotoError(extractApiError(err, 'Unable to remove profile picture.').message)
    } finally {
      setRemovingPhoto(false)
    }
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    setPasswordBanner({ type: '', message: '' })
    const errors = {}
    if (!passwords.currentPassword) {
      errors.currentPassword = 'Enter your current password.'
    }
    if (!passwords.newPassword || passwords.newPassword.length < 8 || passwords.newPassword.length > 72) {
      errors.newPassword = 'New password must be between 8 and 72 characters.'
    } else if (passwords.currentPassword && passwords.newPassword === passwords.currentPassword) {
      errors.newPassword = 'New password must differ from your current password.'
    }
    if (!passwords.confirmPassword) {
      errors.confirmPassword = 'Confirm your new password.'
    } else if (passwords.newPassword !== passwords.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.'
    }
    if (Object.keys(errors).length > 0) {
      setPasswordErrors(errors)
      return
    }

    setSavingPassword(true)
    try {
      await changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      })
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setPasswordErrors({})
      setPasswordBanner({ type: 'success', message: 'Password updated securely with BCrypt.' })
    } catch (err) {
      const parsed = extractApiError(err, 'Unable to change password.')
      if (Object.keys(parsed.validationErrors).length > 0) {
        setPasswordErrors(parsed.validationErrors)
      }
      setPasswordBanner({ type: 'error', message: parsed.message })
    } finally {
      setSavingPassword(false)
    }
  }

  const persistPreferences = async (nextPrefs) => {
    const normalizedPrefs = { ...nextPrefs, preferredTheme: 'dark' }
    setPrefs(normalizedPrefs)
    updateCurrency(normalizedPrefs.preferredCurrency)
    setSavingPrefs(true)
    setPrefsBanner({ type: '', message: '' })
    try {
      await updateSettings(normalizedPrefs)
      setPrefsBanner({ type: 'success', message: 'Preferences persisted to your account.' })
    } catch (err) {
      setPrefsBanner({
        type: 'error',
        message: extractApiError(err, 'Unable to save preferences.').message,
      })
    } finally {
      setSavingPrefs(false)
    }
  }

  const handleLogout = () => {
    setConfirmLogout(false)
    logout()
    navigate('/login', { replace: true })
  }

  if (isLoading) {
    return (
      <div className="space-y-4 max-w-4xl">
        <SkeletonBlock className="h-48 w-full" />
        <SkeletonBlock className="h-48 w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--et-sage)]">
            Account &amp; Workspace Controls
          </p>
          <h1 className="font-display mt-1 text-3xl font-medium tracking-tight text-[var(--et-text)]">
            Profile &amp; Settings
          </h1>
          <p className="mt-1 text-sm text-[var(--et-muted)]">
            Manage your profile photo and identity, currency and alert preferences, password security, and account session in one place.
          </p>
        </div>

        {/* In-Page Section Jump Bar */}
        <nav
          aria-label="Profile and settings sections"
          className="flex flex-wrap gap-2"
        >
          {SECTION_LINKS.map((sec) => {
            const Icon = sec.icon
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => scrollToSection(sec.id)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--et-border)] bg-[var(--et-surface)]/85 px-3.5 py-1.5 text-xs font-semibold text-[var(--et-text)] hover:border-[var(--et-sage)] hover:bg-[var(--et-elevated)] transition-colors cursor-pointer"
              >
                <Icon className="h-3.5 w-3.5 text-[var(--et-sage)]" />
                <span>{sec.label}</span>
              </button>
            )
          })}
        </nav>
      </div>

      {/* A. Profile Information */}
      <Card id="profile" className="scroll-mt-4">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-[var(--et-sage)]" />
              <CardTitle>Profile Information</CardTitle>
            </div>
            <Badge variant="success" dot>Verified Account</Badge>
          </div>
          <CardDescription>
            Manage your profile picture, display name, and sign-in identity.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <AlertBanner type={profileBanner.type || 'error'} message={profileBanner.message} />

          {/* Profile Picture Upload Experience */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 rounded-2xl border border-[var(--et-border)] bg-[var(--et-subtle)] p-4 sm:p-5">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-[var(--et-sage)]/50 bg-[#4A1021] flex items-center justify-center text-xl font-bold text-[#F8EBDD] shadow-md">
              {pendingPreviewUrl || avatarUrl ? (
                <img
                  src={pendingPreviewUrl || avatarUrl}
                  alt={`${profile.fullName || 'User'} profile avatar`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>
                  {(profile.fullName || profile.email || 'ET')
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((part) => part[0]?.toUpperCase() || '')
                    .join('')}
                </span>
              )}
            </div>

            <div className="flex-1 min-w-0 space-y-2.5">
              <div>
                <p className="text-sm font-semibold text-[var(--et-text)]">
                  Profile Picture
                </p>
                <p className="text-xs text-[var(--et-muted)]">
                  Upload a JPG, JPEG, or PNG image (max 2 MB) from your device.
                </p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                onChange={handleSelectPhoto}
                className="hidden"
                aria-label="Choose profile picture file"
              />

              {photoError && (
                <p role="alert" className="text-xs font-medium text-[var(--et-error)]">
                  {photoError}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2">
                {pendingPhotoFile ? (
                  <>
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      loading={uploadingPhoto}
                      onClick={handleUploadPhoto}
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Save Picture</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={uploadingPhoto}
                      onClick={handleCancelPendingPhoto}
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Cancel</span>
                    </Button>
                  </>
                ) : profile.profilePhotoUrl || avatarUrl ? (
                  <>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={removingPhoto}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Camera className="h-3.5 w-3.5" />
                      <span>Change Picture</span>
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      loading={removingPhoto}
                      onClick={handleRemovePhoto}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove Picture</span>
                    </Button>
                  </>
                ) : (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload Profile Picture</span>
                  </Button>
                )}
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                id="settings-full-name"
                name="fullName"
                label="Full Name"
                value={profile.fullName}
                onChange={(e) => setProfile((p) => ({ ...p, fullName: e.target.value }))}
                icon={User}
                error={profileErrors.fullName}
                required
              />
              <Input
                id="settings-display-name"
                name="displayName"
                label="Display Name (optional)"
                value={profile.displayName}
                onChange={(e) => setProfile((p) => ({ ...p, displayName: e.target.value }))}
                placeholder="Preferred short name"
                icon={User}
                error={profileErrors.displayName}
              />
            </div>

            <div className="max-w-md">
              <Input
                id="settings-email"
                name="email"
                label="Email Address"
                value={profile.email}
                icon={Mail}
                hint="Sign-in email is bound to your verified credentials and cannot be changed here."
                disabled
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" variant="primary" size="sm" loading={savingProfile}>
                Save Profile Changes
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* B. Preferences */}
      <Card id="preferences" className="scroll-mt-4">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-[var(--et-sage)]" />
            <CardTitle>Preferences</CardTitle>
          </div>
          <CardDescription>
            Manage your currency display and alert notifications. Saved to MySQL automatically.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <AlertBanner type={prefsBanner.type || 'error'} message={prefsBanner.message} />

          <div className="max-w-xs">
            <Select
              id="settings-currency"
              name="preferredCurrency"
              label="Preferred Currency"
              value={prefs.preferredCurrency}
              onChange={(e) =>
                persistPreferences({ ...prefs, preferredCurrency: e.target.value })
              }
              placeholder=""
              options={[
                { value: 'INR', label: 'INR (₹) — Indian Rupee' },
                { value: 'USD', label: 'USD ($) — US Dollar' },
                { value: 'EUR', label: 'EUR (€) — Euro' },
                { value: 'GBP', label: 'GBP (£) — British Pound' },
              ]}
              disabled={savingPrefs}
            />
          </div>

          <div className="pt-4 border-t border-[var(--et-border)] space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--et-text)]">
              <Bell className="h-4 w-4 text-[var(--et-sage)]" />
              <span>Notification Preferences</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { key: 'budgetAlerts', label: 'Budget threshold & exceeded alerts' },
                { key: 'emiReminders', label: 'Upcoming EMI due reminders' },
                { key: 'billReminders', label: 'Planned bill & schedule reminders' },
                { key: 'savingsMilestones', label: 'Savings goal milestone alerts' },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-center gap-2.5 rounded-xl border border-[var(--et-border)] bg-[var(--et-subtle)] px-3.5 py-2.5 text-xs font-medium text-[var(--et-text)] cursor-pointer select-none"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(prefs.notificationPreferences[item.key])}
                    disabled={savingPrefs}
                    onChange={(e) =>
                      persistPreferences({
                        ...prefs,
                        notificationPreferences: {
                          ...prefs.notificationPreferences,
                          [item.key]: e.target.checked,
                        },
                      })
                    }
                    className="h-4 w-4 rounded accent-[var(--et-sage)] cursor-pointer"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* C. Security (In-Page Change Password) */}
      <Card id="security" className="scroll-mt-4">
        <CardHeader>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[var(--et-sage)]" />
            <CardTitle>Security</CardTitle>
          </div>
          <CardDescription>
            Update your password securely by verifying your current credentials.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <form onSubmit={handleChangePassword} className="space-y-4">
            <AlertBanner type={passwordBanner.type || 'error'} message={passwordBanner.message} />

            <Input
              id="settings-current-password"
              name="currentPassword"
              label="Current Password"
              type="password"
              autoComplete="current-password"
              value={passwords.currentPassword}
              onChange={(e) => {
                setPasswords((p) => ({ ...p, currentPassword: e.target.value }))
                setPasswordErrors((err) => ({ ...err, currentPassword: '' }))
              }}
              icon={Lock}
              error={passwordErrors.currentPassword}
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                id="settings-new-password"
                name="newPassword"
                label="New Password"
                type="password"
                autoComplete="new-password"
                hint="8–72 characters, distinct from current password."
                value={passwords.newPassword}
                onChange={(e) => {
                  setPasswords((p) => ({ ...p, newPassword: e.target.value }))
                  setPasswordErrors((err) => ({ ...err, newPassword: '' }))
                }}
                icon={Lock}
                error={passwordErrors.newPassword}
                required
              />
              <Input
                id="settings-confirm-password"
                name="confirmPassword"
                label="Confirm New Password"
                type="password"
                autoComplete="new-password"
                value={passwords.confirmPassword}
                onChange={(e) => {
                  setPasswords((p) => ({ ...p, confirmPassword: e.target.value }))
                  setPasswordErrors((err) => ({ ...err, confirmPassword: '' }))
                }}
                icon={Lock}
                error={passwordErrors.confirmPassword}
                required
              />
            </div>

            <div className="flex justify-end pt-2 border-t border-[var(--et-border)]">
              <Button type="submit" variant="primary" size="sm" loading={savingPassword}>
                Update Password
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* D. Other Account Settings */}
      <Card id="account" className="scroll-mt-4">
        <CardHeader>
          <CardTitle>Other Account Settings</CardTitle>
          <CardDescription>
            Review account status, view your alert center, or sign out of this browser session.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-[var(--et-border)] bg-[var(--et-subtle)] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--et-muted)]">
                <Calendar className="h-3.5 w-3.5 text-[var(--et-sage)]" />
                <span>Account Activity</span>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-[var(--et-text)]">
                Member since{' '}
                {profile.createdAt
                  ? formatDisplayDate(profile.createdAt.slice(0, 10))
                  : 'Active Account'}
              </p>
              <p className="mt-0.5 text-xs text-[var(--et-muted)]">
                Protected by stateless JWT authentication &amp; BCrypt hashing.
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--et-border)] bg-[var(--et-subtle)] p-4 flex flex-col justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--et-muted)]">
                  Notification Inbox
                </p>
                <p className="mt-1 text-xs text-[var(--et-muted)]">
                  Review budget warnings, EMI due reminders, and savings milestones.
                </p>
              </div>
              <Link
                to="/notifications"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--et-sage)] hover:underline w-fit"
              >
                <span>Open Alerts Center</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--et-border)]">
            <div>
              <p className="text-sm font-semibold text-[var(--et-text)]">Sign out on this device</p>
              <p className="text-xs text-[var(--et-muted)]">
                Clears your local JWT session token and redirects to Sign In.
              </p>
            </div>
            <Button type="button" variant="danger" size="sm" onClick={() => setConfirmLogout(true)}>
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      <ConfirmDialog
        isOpen={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        onConfirm={handleLogout}
        title="Sign out of ExpenseTracker?"
        description="Your JWT session on this device will be cleared."
        confirmLabel="Sign out"
        variant="danger"
      />
    </div>
  )
}
