import { useCallback, useEffect, useRef, useState } from 'react'
import {
  clearStoredToken,
  getStoredToken,
  registerUnauthorizedHandler,
  setStoredToken,
} from '../services/api'
import { fetchCurrentUser, loginUser, registerUser } from '../services/authService'
import {
  fetchProfile,
  fetchProfilePhotoBlobUrl,
  fetchSettings,
} from '../services/settingsService'
import { setDefaultCurrency } from '../utils/ledger'
import { AuthContext } from './authContextInstance'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(() => getStoredToken())
  const [currency, setCurrencyState] = useState('INR')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [isInitializing, setIsInitializing] = useState(() => Boolean(getStoredToken()))

  const avatarUrlRef = useRef('')

  const setManagedAvatarUrl = useCallback((nextUrl) => {
    if (avatarUrlRef.current && avatarUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(avatarUrlRef.current)
    }
    avatarUrlRef.current = nextUrl || ''
    setAvatarUrl(nextUrl || '')
  }, [])

  const refreshAvatar = useCallback(async () => {
    try {
      const profile = await fetchProfile()
      if (profile?.profilePhotoUrl) {
        const blobUrl = await fetchProfilePhotoBlobUrl()
        setManagedAvatarUrl(blobUrl)
        return
      }
      setManagedAvatarUrl('')
    } catch {
      setManagedAvatarUrl('')
    }
  }, [setManagedAvatarUrl])

  const applyBackendPreferences = useCallback(async () => {
    try {
      const [settings, profile] = await Promise.all([
        fetchSettings().catch(() => null),
        fetchProfile().catch(() => null),
      ])
      if (settings?.preferredCurrency) {
        setDefaultCurrency(settings.preferredCurrency)
        setCurrencyState(settings.preferredCurrency)
      }
      if (profile?.profilePhotoUrl) {
        try {
          const blobUrl = await fetchProfilePhotoBlobUrl()
          setManagedAvatarUrl(blobUrl)
        } catch {
          setManagedAvatarUrl('')
        }
      } else {
        setManagedAvatarUrl('')
      }
    } catch {
      // Keep local defaults if backend preference hydration is unavailable
    }
  }, [setManagedAvatarUrl])

  const logout = useCallback(() => {
    clearStoredToken()
    setToken(null)
    setUser(null)
    setDefaultCurrency('INR')
    setCurrencyState('INR')
    setManagedAvatarUrl('')
  }, [setManagedAvatarUrl])

  useEffect(() => {
    registerUnauthorizedHandler(logout)
    return () => registerUnauthorizedHandler(null)
  }, [logout])

  useEffect(() => {
    return () => {
      if (avatarUrlRef.current && avatarUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(avatarUrlRef.current)
      }
    }
  }, [])

  useEffect(() => {
    const stored = getStoredToken()
    if (!stored) {
      return undefined
    }

    let active = true
    fetchCurrentUser()
      .then(async (currentUser) => {
        if (!active) return
        setUser(currentUser)
        setToken(stored)
        await applyBackendPreferences()
      })
      .catch(() => {
        if (!active) return
        clearStoredToken()
        setToken(null)
        setUser(null)
      })
      .finally(() => {
        if (active) {
          setIsInitializing(false)
        }
      })

    return () => {
      active = false
    }
  }, [applyBackendPreferences])

  const login = useCallback(
    async ({ email, password, rememberMe }) => {
      const authData = await loginUser({ email, password, rememberMe })
      setStoredToken(authData.token, rememberMe)
      setToken(authData.token)
      setUser(authData.user)
      await applyBackendPreferences()
      return authData
    },
    [applyBackendPreferences],
  )

  const register = useCallback(
    async ({ fullName, email, password }) => {
      const authData = await registerUser({ fullName, email, password })
      setStoredToken(authData.token, false)
      setToken(authData.token)
      setUser(authData.user)
      await applyBackendPreferences()
      return authData
    },
    [applyBackendPreferences],
  )

  const updateCurrency = useCallback((nextCurrency) => {
    setDefaultCurrency(nextCurrency)
    setCurrencyState(nextCurrency)
  }, [])

  const updateUserSummary = useCallback((partial) => {
    setUser((prev) => (prev ? { ...prev, ...partial } : prev))
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        currency,
        avatarUrl,
        isAuthenticated: Boolean(token && user),
        isInitializing,
        login,
        register,
        logout,
        updateCurrency,
        updateUserSummary,
        refreshAvatar,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
