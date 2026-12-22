import { useState } from 'react'
import { AlertTriangle, CheckCircle2, X } from 'lucide-react'
import PageContainer from '../components/PageContainer.jsx'
import GeneralSettingsSection from '../components/settings/GeneralSettingsSection.jsx'
import AppearanceSettingsSection from '../components/settings/AppearanceSettingsSection.jsx'
import DataStorageSettingsSection from '../components/settings/DataStorageSettingsSection.jsx'
import AboutSettingsSection from '../components/settings/AboutSettingsSection.jsx'

const SETTINGS_NAV = [
  { id: 'general', label: 'General' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'data-storage', label: 'Data & Storage' },
  { id: 'about', label: 'About' },
]

function SettingsPage() {
  const [dataRevision, setDataRevision] = useState(0)
  const [feedback, setFeedback] = useState(null)

  function handleDataChanged(nextFeedback) {
    setFeedback(nextFeedback ?? null)
    setDataRevision((prev) => prev + 1)
  }

  return (
    <PageContainer
      title="Settings"
      description="Manage appearance, local storage overview, backups, and workspace reset options."
    >
      <div className="space-y-6">
        {/* Clean section jump nav */}
        <nav
          aria-label="Settings sections"
          className="flex flex-wrap gap-1.5"
        >
          {SETTINGS_NAV.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="rounded-lg border border-border bg-surface px-3 py-1.5 text-[13px] font-medium text-ink-secondary transition-colors hover:border-primary/30 hover:text-primary"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {feedback && (
          <div
            role="status"
            aria-live="polite"
            className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-[13px] ${
              feedback.tone === 'success'
                ? 'border-accent/30 bg-accent-soft text-accent'
                : 'border-danger-border bg-danger-soft text-danger'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {feedback.tone === 'success' ? (
                <CheckCircle2
                  size={16}
                  strokeWidth={2}
                  className="mt-0.5 shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <AlertTriangle
                  size={16}
                  strokeWidth={2}
                  className="mt-0.5 shrink-0"
                  aria-hidden="true"
                />
              )}
              <p>{feedback.message}</p>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md hover:bg-surface/60"
              aria-label="Dismiss notification"
            >
              <X size={15} strokeWidth={2} />
            </button>
          </div>
        )}

        <div className="space-y-6">
          <GeneralSettingsSection />
          <AppearanceSettingsSection />
          <DataStorageSettingsSection
            key={dataRevision}
            onFeedback={setFeedback}
            onDataChanged={handleDataChanged}
          />
          <AboutSettingsSection />
        </div>
      </div>
    </PageContainer>
  )
}

export default SettingsPage
