import {
  DEFAULT_PREFERENCES,
  PREFERENCES_STORAGE_KEY,
  PREFERENCES_STORAGE_VERSION,
  VALID_THEME_VALUES,
} from '../data/settingsConstants.js'
import {
  getDefaultStorage,
  readVersionedEnvelope,
  writeVersionedEnvelope,
} from './storage.js'

export function getSystemPrefersDark() {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return false
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

export function resolveTheme(themePreference, prefersDark = getSystemPrefersDark()) {
  if (themePreference === 'dark') return 'dark'
  if (themePreference === 'light') return 'light'
  return prefersDark ? 'dark' : 'light'
}

export function applyResolvedTheme(resolvedTheme) {
  if (typeof document === 'undefined') return
  const next = resolvedTheme === 'dark' ? 'dark' : 'light'
  document.documentElement.dataset.theme = next
  document.documentElement.style.colorScheme = next
}

export function readPreferences(storage = getDefaultStorage()) {
  const { status, envelope, notice } = readVersionedEnvelope(
    PREFERENCES_STORAGE_KEY,
    PREFERENCES_STORAGE_VERSION,
    'application preferences',
    storage,
  )

  if (status !== 'ok') {
    return {
      preferences: { ...DEFAULT_PREFERENCES },
      status,
      notice,
    }
  }

  const rawPrefs = envelope.preferences
  if (!rawPrefs || typeof rawPrefs !== 'object' || Array.isArray(rawPrefs)) {
    return {
      preferences: { ...DEFAULT_PREFERENCES },
      status: 'corrupted',
      notice: 'Stored preferences have an unexpected format. Using defaults.',
    }
  }

  const theme = VALID_THEME_VALUES.has(rawPrefs.theme)
    ? rawPrefs.theme
    : DEFAULT_PREFERENCES.theme

  return {
    preferences: { theme },
    status: 'ok',
    notice: null,
  }
}

export function writePreferences(preferences, storage = getDefaultStorage()) {
  const theme = VALID_THEME_VALUES.has(preferences?.theme)
    ? preferences.theme
    : DEFAULT_PREFERENCES.theme

  return writeVersionedEnvelope(
    PREFERENCES_STORAGE_KEY,
    {
      version: PREFERENCES_STORAGE_VERSION,
      preferences: { theme },
    },
    storage,
  )
}
