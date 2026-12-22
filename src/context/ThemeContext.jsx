import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  DEFAULT_PREFERENCES,
  PREFERENCES_STORAGE_KEY,
  VALID_THEME_VALUES,
} from '../data/settingsConstants.js'
import {
  applyResolvedTheme,
  getSystemPrefersDark,
  readPreferences,
  resolveTheme,
  writePreferences,
} from '../lib/preferencesStorage.js'
import { ThemeContext } from './themeContextValue.js'

export function ThemeProvider({ children }) {
  const [themePreference, setThemePreferenceState] = useState(
    () => readPreferences().preferences.theme,
  )
  const [systemPrefersDark, setSystemPrefersDark] = useState(() =>
    getSystemPrefersDark(),
  )
  const [preferenceError, setPreferenceError] = useState(null)

  const resolvedTheme = resolveTheme(themePreference, systemPrefersDark)

  useEffect(() => {
    applyResolvedTheme(resolvedTheme)
  }, [resolvedTheme])

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return undefined
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    function handleMediaChange(event) {
      setSystemPrefersDark(event.matches)
    }

    mediaQuery.addEventListener('change', handleMediaChange)
    return () => mediaQuery.removeEventListener('change', handleMediaChange)
  }, [])

  useEffect(() => {
    function handleStorageSync(event) {
      if (event.key === PREFERENCES_STORAGE_KEY || event.key === null) {
        setThemePreferenceState(readPreferences().preferences.theme)
      }
    }

    window.addEventListener('storage', handleStorageSync)
    return () => window.removeEventListener('storage', handleStorageSync)
  }, [])

  const setThemePreference = useCallback((nextTheme) => {
    if (!VALID_THEME_VALUES.has(nextTheme)) return { ok: false, error: 'Invalid theme option.' }

    const result = writePreferences({ theme: nextTheme })
    if (!result.ok) {
      setPreferenceError(result.error)
      return result
    }

    setPreferenceError(null)
    setThemePreferenceState(nextTheme)
    return { ok: true, error: null }
  }, [])

  const reloadPreferences = useCallback(() => {
    setPreferenceError(null)
    setThemePreferenceState(readPreferences().preferences.theme)
  }, [])

  const resetTheme = useCallback(() => {
    setPreferenceError(null)
    setThemePreferenceState(DEFAULT_PREFERENCES.theme)
  }, [])

  const value = useMemo(
    () => ({
      themePreference,
      resolvedTheme,
      preferenceError,
      setThemePreference,
      reloadPreferences,
      resetTheme,
    }),
    [
      themePreference,
      resolvedTheme,
      preferenceError,
      setThemePreference,
      reloadPreferences,
      resetTheme,
    ],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
