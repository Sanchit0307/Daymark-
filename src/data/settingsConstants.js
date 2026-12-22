export const PREFERENCES_STORAGE_KEY = 'daymark:preferences'
export const PREFERENCES_STORAGE_VERSION = 1

export const BACKUP_FORMAT = 'daymark-backup'
export const BACKUP_VERSION = 1
export const APP_NAME = 'Daymark'
export const APP_VERSION = '1.0.0'

export const THEME_OPTIONS = [
  {
    value: 'light',
    label: 'Light',
    description: 'Soft off-white workspace with deep indigo accents.',
  },
  {
    value: 'dark',
    label: 'Dark',
    description: 'Low-glare charcoal surfaces tuned for dark environments.',
  },
  {
    value: 'system',
    label: 'System',
    description: 'Automatically matches your operating system preference.',
  },
]

export const VALID_THEME_VALUES = new Set(
  THEME_OPTIONS.map((option) => option.value),
)

export const DEFAULT_PREFERENCES = {
  theme: 'system',
}
