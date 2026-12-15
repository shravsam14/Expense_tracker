import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { resolveBackendAssetUrl } from '../config/env'
import { registerUnauthorizedHandler, setMemoryToken } from '../services/api'
import { fetchCurrentUser, loginUser, registerUser } from '../services/authService'
import { fetchProfile, fetchSettings } from '../services/settingsService'
import { clearStoredToken, getStoredToken, setStoredToken } from '../services/tokenStorage'
import { useTheme } from './ThemeContext'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const { setThemeMode } = useTheme()
  const [token, setToken] = useState(null)
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [settings, setSettings] = useState(null)
  const [currency, setCurrency] = useState('INR')
  const [isInitializing, setIsInitializing] = useState(true)
  const [sessionNotice, setSessionNotice] = useState('')

  const clearSessionState = useCallback(async (notice = '') => {
    setMemoryToken(null)
    await clearStoredToken()
    setToken(null)
    setUser(null)
    setProfile(null)
    setSettings(null)
    setCurrency('INR')
    if (notice) {
      setSessionNotice(notice)
    }
  }, [])

  useEffect(() => {
    return registerUnauthorizedHandler((notice) => {
      clearSessionState(notice || 'Your session expired. Please sign in again.')
    })
  }, [clearSessionState])

  const syncAccountMetadata = useCallback(async () => {
    try {
      const [profileRes, settingsRes] = await Promise.all([
        fetchProfile().catch(() => null),
        fetchSettings().catch(() => null),
      ])
      if (profileRes) {
        setProfile(profileRes)
        setUser((prev) =>
          prev
            ? {
                ...prev,
                fullName: profileRes.fullName || prev.fullName,
                email: profileRes.email || prev.email,
              }
            : prev,
        )
      }
      if (settingsRes) {
        setSettings(settingsRes)
        if (settingsRes.preferredTheme === 'light' || settingsRes.preferredTheme === 'dark') {
          setThemeMode(settingsRes.preferredTheme)
        }
        if (settingsRes.preferredCurrency) {
          setCurrency(settingsRes.preferredCurrency)
        }
      }
    } catch {
      // Non-fatal metadata sync fallback
    }
  }, [setThemeMode])

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const storedToken = await getStoredToken()
        if (!storedToken) {
          return
        }
        setMemoryToken(storedToken)
        const me = await fetchCurrentUser()
        if (!active) return
        setToken(storedToken)
        setUser(me)
        await syncAccountMetadata()
      } catch {
        if (!active) return
        setMemoryToken(null)
        await clearStoredToken()
        setToken(null)
        setUser(null)
      } finally {
        if (active) setIsInitializing(false)
      }
    })()

    return () => {
      active = false
    }
  }, [syncAccountMetadata])

  const completeAuthSession = useCallback(
    async (authResponse) => {
      const nextToken = authResponse?.token
      if (!nextToken) {
        throw new Error('Authentication server did not return a token.')
      }
      setSessionNotice('')
      setMemoryToken(nextToken)
      await setStoredToken(nextToken)
      setToken(nextToken)
      setUser(authResponse.user)
      await syncAccountMetadata()
      return authResponse
    },
    [syncAccountMetadata],
  )

  const login = useCallback(
    async (credentials) => {
      const authResponse = await loginUser(credentials)
      return completeAuthSession(authResponse)
    },
    [completeAuthSession],
  )

  const register = useCallback(
    async (payload) => {
      const authResponse = await registerUser(payload)
      return completeAuthSession(authResponse)
    },
    [completeAuthSession],
  )

  const logout = useCallback(async () => {
    await clearSessionState('')
  }, [clearSessionState])

  const refreshProfile = useCallback(async () => {
    const profileRes = await fetchProfile()
    setProfile(profileRes)
    setUser((prev) =>
      prev
        ? {
            ...prev,
            fullName: profileRes.fullName || prev.fullName,
          }
        : prev,
    )
    return profileRes
  }, [])

  const updateCachedSettings = useCallback(
    (nextSettings) => {
      setSettings(nextSettings)
      if (nextSettings?.preferredTheme === 'light' || nextSettings?.preferredTheme === 'dark') {
        setThemeMode(nextSettings.preferredTheme)
      }
      if (nextSettings?.preferredCurrency) {
        setCurrency(nextSettings.preferredCurrency)
      }
    },
    [setThemeMode],
  )

  const avatarSource = useMemo(() => {
    if (!profile?.profilePhotoUrl || !token) return null
    const fullUrl = resolveBackendAssetUrl(profile.profilePhotoUrl)
    if (!fullUrl) return null
    return {
      uri: fullUrl,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  }, [profile?.profilePhotoUrl, token])

  const value = useMemo(
    () => ({
      token,
      user,
      profile,
      settings,
      currency,
      avatarSource,
      isAuthenticated: Boolean(token && user),
      isInitializing,
      sessionNotice,
      clearSessionNotice: () => setSessionNotice(''),
      login,
      register,
      logout,
      refreshProfile,
      updateCachedSettings,
    }),
    [
      token,
      user,
      profile,
      settings,
      currency,
      avatarSource,
      isInitializing,
      sessionNotice,
      login,
      register,
      logout,
      refreshProfile,
      updateCachedSettings,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}
