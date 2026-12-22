import { Database, Laptop } from 'lucide-react'
import SettingsSectionCard from './SettingsSectionCard.jsx'
import { DAYMARK_STORAGE_KEYS } from '../../lib/backupUtils.js'
import { formatFullDate } from '../../lib/date.js'

function GeneralSettingsSection() {
  const today = formatFullDate(new Date())

  return (
    <SettingsSectionCard
      id="general"
      title="General"
      description="Overview of your personal workspace configuration and local storage setup."
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-border-subtle bg-canvas p-4">
            <div className="flex items-center gap-2 text-[12px] font-medium tracking-wide text-ink-muted uppercase">
              <Laptop size={14} strokeWidth={1.75} aria-hidden="true" />
              Workspace Mode
            </div>
            <p className="mt-1.5 text-[14px] font-semibold text-ink">
              Personal · Local-first
            </p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-ink-secondary">
              Single-user workspace with no account, cloud sync, or external backend required.
            </p>
          </div>

          <div className="rounded-lg border border-border-subtle bg-canvas p-4">
            <div className="flex items-center gap-2 text-[12px] font-medium tracking-wide text-ink-muted uppercase">
              <Database size={14} strokeWidth={1.75} aria-hidden="true" />
              Local Date &amp; Format
            </div>
            <p className="mt-1.5 text-[14px] font-semibold text-ink">{today}</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-ink-secondary">
              Dates and timestamps use your browser&apos;s local timezone in{' '}
              <code className="rounded bg-surface px-1 py-0.5 font-mono text-[11.5px] text-ink">
                en-GB
              </code>{' '}
              format.
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-[12.5px] font-medium text-ink-secondary">
            Browser storage keys managed by Daymark
          </h3>
          <ul className="flex flex-wrap gap-2">
            {DAYMARK_STORAGE_KEYS.map((key) => (
              <li
                key={key}
                className="rounded-md border border-border-subtle bg-canvas px-2.5 py-1 font-mono text-[12px] text-ink-secondary"
              >
                {key}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </SettingsSectionCard>
  )
}

export default GeneralSettingsSection
