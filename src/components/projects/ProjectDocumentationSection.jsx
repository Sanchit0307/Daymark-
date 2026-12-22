import { useState } from 'react'
import { Check, Save } from 'lucide-react'
import { formatDateTime } from '../../lib/date.js'

function ProjectDocumentationSection({
  documentation,
  updatedAt,
  onSave,
}) {
  const [draft, setDraft] = useState(documentation ?? '')
  const [savedNotice, setSavedNotice] = useState(false)
  const [saveError, setSaveError] = useState(null)
  const [isSaving, setIsSaving] = useState(false)

  const isDirty = draft !== (documentation ?? '')

  async function handleSave() {
    if (isSaving || !isDirty) return
    setSaveError(null)
    setIsSaving(true)
    try {
      const result = await onSave(draft)
      if (result && !result.ok) {
        setSaveError(result.error ?? 'Could not save documentation.')
        return
      }
      setSavedNotice(true)
      window.setTimeout(() => setSavedNotice(false), 1800)
    } finally {
      setIsSaving(false)
    }
  }

  function handleDiscard() {
    setDraft(documentation ?? '')
    setSaveError(null)
  }

  return (
    <section
      aria-labelledby="project-docs-heading"
      className="rounded-xl border border-border bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-0.5">
          <h2
            id="project-docs-heading"
            className="text-[15px] font-semibold tracking-tight text-ink"
          >
            Project Documentation
          </h2>
          <p className="text-[13px] text-ink-secondary">
            Capture technical decisions, architecture notes, setup steps, or implementation details.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isDirty && (
            <button
              type="button"
              onClick={handleDiscard}
              className="cursor-pointer rounded-lg border border-border bg-surface px-3 py-1.5 text-[12.5px] font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink"
            >
              Discard
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={!isDirty || isSaving}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-[12.5px] font-medium text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving ? (
              'Saving...'
            ) : savedNotice ? (
              <>
                <Check size={14} strokeWidth={2.25} aria-hidden="true" />
                Saved
              </>
            ) : (
              <>
                <Save size={14} strokeWidth={1.75} aria-hidden="true" />
                Save Documentation
              </>
            )}
          </button>
        </div>
      </div>

      {saveError && (
        <div
          role="alert"
          className="mt-3 rounded-lg border border-danger-border bg-danger-soft px-3.5 py-2 text-[13px] text-danger"
        >
          {saveError}
        </div>
      )}

      <div className="mt-4">
        <label htmlFor="project-documentation-textarea" className="sr-only">
          Project documentation
        </label>
        <textarea
          id="project-documentation-textarea"
          rows={10}
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value)
            if (savedNotice) setSavedNotice(false)
          }}
          placeholder={`Write technical notes for this project...\n\nExample sections:\n- Architecture decisions\n- Key constraints & trade-offs\n- Open questions / next steps`}
          className="w-full rounded-lg border border-border bg-canvas px-4 py-3 font-mono text-[13px] leading-relaxed text-ink placeholder:font-sans placeholder:text-ink-muted focus:border-primary focus:ring-1 focus:ring-primary/20 focus:outline-none"
        />
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[12px] text-ink-muted">
        <span>
          {isDirty ? (
            <span className="font-medium text-primary">Unsaved changes</span>
          ) : savedNotice ? (
            <span className="font-medium text-accent">
              Documentation saved
            </span>
          ) : (
            'Plain text editor — stored locally in your browser'
          )}
        </span>
        {updatedAt && (
          <time dateTime={updatedAt}>
            Last updated {formatDateTime(updatedAt)}
          </time>
        )}
      </div>
    </section>
  )
}

export default ProjectDocumentationSection
