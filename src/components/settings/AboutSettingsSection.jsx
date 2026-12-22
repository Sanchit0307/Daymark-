import SettingsSectionCard from './SettingsSectionCard.jsx'
import {
  APP_NAME,
  APP_VERSION,
  BACKUP_FORMAT,
  BACKUP_VERSION,
} from '../../data/settingsConstants.js'

function AboutSettingsSection() {
  return (
    <SettingsSectionCard
      id="about"
      title="About"
      description="Application details and backup schema information."
    >
      <dl className="grid grid-cols-1 gap-4 text-[13.5px] sm:grid-cols-2">
        <div>
          <dt className="text-[12px] font-medium text-ink-muted">Application</dt>
          <dd className="mt-0.5 font-semibold text-ink">
            {APP_NAME} — Development &amp; Learning
          </dd>
        </div>

        <div>
          <dt className="text-[12px] font-medium text-ink-muted">Version</dt>
          <dd className="mt-0.5 font-mono text-[13px] font-medium text-ink">
            {APP_VERSION}
          </dd>
        </div>

        <div>
          <dt className="text-[12px] font-medium text-ink-muted">
            Backup Format
          </dt>
          <dd className="mt-0.5 font-mono text-[13px] text-ink-secondary">
            {BACKUP_FORMAT} (v{BACKUP_VERSION})
          </dd>
        </div>

        <div>
          <dt className="text-[12px] font-medium text-ink-muted">
            Technology Stack
          </dt>
          <dd className="mt-0.5 text-ink-secondary">
            React · Vite · Tailwind CSS v4 · React Router
          </dd>
        </div>
      </dl>

      <p className="mt-5 border-t border-border-subtle pt-4 text-[12.5px] leading-relaxed text-ink-muted">
        Daymark stores all workspace data locally inside your browser&apos;s
        localStorage. Regular JSON exports are recommended before clearing
        browser data or switching devices.
      </p>
    </SettingsSectionCard>
  )
}

export default AboutSettingsSection
