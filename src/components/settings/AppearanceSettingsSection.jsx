import { Check, Monitor, Moon, Sun } from 'lucide-react'
import SettingsSectionCard from './SettingsSectionCard.jsx'
import StorageNoticeBanner from '../knowledge-vault/StorageNoticeBanner.jsx'
import { useTheme } from '../../hooks/useTheme.js'
import { THEME_OPTIONS } from '../../data/settingsConstants.js'

const THEME_ICONS = {
  light: Sun,
  dark: Moon,
  system: Monitor,
}

function AppearanceSettingsSection() {
  const {
    themePreference,
    resolvedTheme,
    preferenceError,
    setThemePreference,
  } = useTheme()

  return (
    <SettingsSectionCard
      id="appearance"
      title="Appearance"
      description="Choose how Daymark looks. Your preference is saved locally and applied immediately."
    >
      <div className="space-y-4">
        <StorageNoticeBanner message={preferenceError} />

        <div
          role="radiogroup"
          aria-label="Theme preference"
          className="grid grid-cols-1 gap-3 sm:grid-cols-3"
        >
          {THEME_OPTIONS.map((option) => {
            const Icon = THEME_ICONS[option.value] ?? Monitor
            const isSelected = themePreference === option.value

            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setThemePreference(option.value)}
                className={[
                  'flex cursor-pointer flex-col items-start gap-2.5 rounded-xl border p-4 text-left transition-colors',
                  isSelected
                    ? 'border-primary bg-primary-soft'
                    : 'border-border bg-canvas hover:border-primary/40 hover:bg-surface-hover',
                ].join(' ')}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <div
                    className={[
                      'flex h-8 w-8 items-center justify-center rounded-lg border',
                      isSelected
                        ? 'border-primary/25 bg-surface text-primary'
                        : 'border-border-subtle bg-surface text-ink-secondary',
                    ].join(' ')}
                    aria-hidden="true"
                  >
                    <Icon size={16} strokeWidth={1.75} />
                  </div>

                  {isSelected && (
                    <span
                      className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-white"
                      aria-hidden="true"
                    >
                      <Check size={12} strokeWidth={2.5} />
                    </span>
                  )}
                </div>

                <div className="space-y-0.5">
                  <p
                    className={`text-[13.5px] font-semibold ${
                      isSelected ? 'text-primary' : 'text-ink'
                    }`}
                  >
                    {option.label}
                  </p>
                  <p className="text-[12.5px] leading-snug text-ink-secondary">
                    {option.description}
                  </p>
                </div>
              </button>
            )
          })}
        </div>

        <p className="text-[12.5px] text-ink-muted">
          Active appearance:{' '}
          <span className="font-medium capitalize text-ink-secondary">
            {resolvedTheme}
          </span>
          {themePreference === 'system' && ' (following your system setting)'}.
        </p>
      </div>
    </SettingsSectionCard>
  )
}

export default AppearanceSettingsSection
