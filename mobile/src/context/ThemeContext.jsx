import AsyncStorage from '@react-native-async-storage/async-storage'
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { getThemeTokens } from '../theme/tokens'

const THEME_STORAGE_KEY = 'expensetracker_mobile_theme'

const ThemeContext = createContext(null)

export function ThemeProvider({ children }) {
  const [themeMode, setThemeModeState] = useState('dark')
  const [themeReady, setThemeReady] = useState(false)

  useEffect(() => {
    let active = true
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((stored) => {
        if (!active) return
        if (stored === 'light' || stored === 'dark') {
          setThemeModeState(stored)
        }
      })
      .catch(() => {
        // Fallback to dark theme
      })
      .finally(() => {
        if (active) setThemeReady(true)
      })
    return () => {
      active = false
    }
  }, [])

  const setThemeMode = useCallback((nextMode) => {
    const resolved = nextMode === 'light' ? 'light' : 'dark'
    setThemeModeState(resolved)
    AsyncStorage.setItem(THEME_STORAGE_KEY, resolved).catch(() => {
      // Non-fatal persistence failure
    })
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeMode(themeMode === 'dark' ? 'light' : 'dark')
  }, [setThemeMode, themeMode])

  const value = useMemo(
    () => ({
      themeMode,
      isDark: themeMode === 'dark',
      colors: getThemeTokens(themeMode),
      themeReady,
      setThemeMode,
      toggleTheme,
    }),
    [themeMode, themeReady, setThemeMode, toggleTheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider')
  }
  return ctx
}
