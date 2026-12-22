import { useState } from 'react'
import VaultDialog from '../knowledge-vault/VaultDialog.jsx'
import { validateLearningPathDraft } from '../../lib/learningHubUtils.js'

function createInitialDraft(initialPath) {
  return {
    title: initialPath?.title ?? '',
    description: initialPath?.description ?? '',
    goal: initialPath?.goal ?? '',
    targetDate: initialPath?.targetDate ?? '',
  }
}

function LearningPathFormDialog({
  isOpen,
  onClose,
  onSubmit,
  initialPath = null,
}) {
  const isEditing = Boolean(initialPath)
  const [draft, setDraft] = useState(() => createInitialDraft(initialPath))
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const formId = 'learning-path-form'

  function updateField(field, value) {
    setDraft((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSubmitting) return
    setSubmitError(null)

    const validation = validateLearningPathDraft(draft)
    if (!validation.valid) {
      setErrors(validation.errors)
      return
    }

    setIsSubmitting(true)
    try {
      const result = await onSubmit(draft)
      if (result && !result.ok) {
        setSubmitError(result.error ?? 'Failed to save learning path.')
        return
      }
      onClose()
    } finally {
      setIsSubmitting(false)
    }
  }

  const inputBaseClass =
    'w-full rounded-lg border border-border bg-surface px-3 py-2 text-[13.5px] text-ink placeholder:text-ink-muted focus:border-primary focus:ring-1 focus:ring-primary/20 focus:outline-none'

  return (
    <VaultDialog
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Learning Path' : 'Create Learning Path'}
      subtitle={
        isEditing
          ? 'Update your learning roadmap details.'
          : 'Define a structured roadmap. Progress and status update automatically from its topics.'
      }
      maxWidthClass="max-w-xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-border bg-surface px-3.5 py-2 text-[13px] font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="submit"
            form={formId}
            disabled={isSubmitting}
            className="cursor-pointer rounded-lg bg-primary px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting
              ? 'Saving...'
              : isEditing
                ? 'Save Changes'
                : 'Create Path'}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4" noValidate>
        {submitError && (
          <div
            role="alert"
            className="rounded-lg border border-danger-border bg-danger-soft px-3.5 py-2.5 text-[13px] text-danger"
          >
            {submitError}
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="lp-title"
            className="block text-[13px] font-medium text-ink"
          >
            Title <span className="text-danger">*</span>
          </label>
          <input
            id="lp-title"
            type="text"
            value={draft.title}
            onChange={(event) => updateField('title', event.target.value)}
            placeholder="e.g. React Architecture & Patterns"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? 'lp-title-error' : undefined}
            className={`${inputBaseClass} ${errors.title ? 'border-danger focus:border-danger' : ''}`}
          />
          {errors.title && (
            <p id="lp-title-error" className="text-[12px] text-danger">
              {errors.title}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="lp-description"
            className="block text-[13px] font-medium text-ink"
          >
            Description
          </label>
          <textarea
            id="lp-description"
            rows={3}
            value={draft.description}
            onChange={(event) => updateField('description', event.target.value)}
            placeholder="What does this learning path cover?"
            className={`${inputBaseClass} leading-relaxed`}
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="lp-goal"
            className="block text-[13px] font-medium text-ink"
          >
            Learning goal
          </label>
          <input
            id="lp-goal"
            type="text"
            value={draft.goal}
            onChange={(event) => updateField('goal', event.target.value)}
            placeholder="e.g. Build maintainable apps with clean state boundaries"
            className={inputBaseClass}
          />
        </div>

        <div className="space-y-1.5 sm:max-w-xs">
          <label
            htmlFor="lp-target-date"
            className="block text-[13px] font-medium text-ink"
          >
            Target completion date
          </label>
          <input
            id="lp-target-date"
            type="date"
            value={draft.targetDate}
            onChange={(event) => updateField('targetDate', event.target.value)}
            aria-invalid={Boolean(errors.targetDate)}
            aria-describedby={
              errors.targetDate ? 'lp-target-date-error' : undefined
            }
            className={`${inputBaseClass} ${errors.targetDate ? 'border-danger focus:border-danger' : ''}`}
          />
          {errors.targetDate && (
            <p id="lp-target-date-error" className="text-[12px] text-danger">
              {errors.targetDate}
            </p>
          )}
        </div>
      </form>
    </VaultDialog>
  )
}

export default LearningPathFormDialog
