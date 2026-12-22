import { useState } from 'react'
import VaultDialog from '../knowledge-vault/VaultDialog.jsx'
import TagInput from '../knowledge-vault/TagInput.jsx'
import { PROJECT_STATUSES } from '../../data/projectsConstants.js'
import { validateProjectDraft } from '../../lib/projectsUtils.js'

function createInitialDraft(initialProject, defaultStatus) {
  return {
    name: initialProject?.name ?? '',
    description: initialProject?.description ?? '',
    status: initialProject?.status ?? defaultStatus,
    technologies: Array.isArray(initialProject?.technologies)
      ? [...initialProject.technologies]
      : [],
    startDate: initialProject?.startDate ?? '',
    targetDate: initialProject?.targetDate ?? '',
  }
}

function ProjectFormDialog({
  isOpen,
  onClose,
  onSubmit,
  initialProject = null,
  defaultStatus = 'planning',
}) {
  const isEditing = Boolean(initialProject)
  const [draft, setDraft] = useState(() =>
    createInitialDraft(initialProject, defaultStatus),
  )
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const formId = 'project-form'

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

    const validation = validateProjectDraft(draft)
    if (!validation.valid) {
      setErrors(validation.errors)
      return
    }

    setIsSubmitting(true)
    try {
      const result = await onSubmit(draft)
      if (result && !result.ok) {
        setSubmitError(result.error ?? 'Failed to save project.')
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
      title={isEditing ? 'Edit Project' : 'Create Project'}
      subtitle={
        isEditing
          ? 'Update project details, status, technologies, or timeline.'
          : 'Add a personal development project to track objectives, linked notes, and documentation.'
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
                : 'Create Project'}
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
            htmlFor="project-name"
            className="block text-[13px] font-medium text-ink"
          >
            Project name <span className="text-danger">*</span>
          </label>
          <input
            id="project-name"
            type="text"
            value={draft.name}
            onChange={(event) => updateField('name', event.target.value)}
            placeholder="e.g. Daymark Workspace"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'project-name-error' : undefined}
            className={`${inputBaseClass} ${errors.name ? 'border-danger focus:border-danger' : ''}`}
          />
          {errors.name && (
            <p id="project-name-error" className="text-[12px] text-danger">
              {errors.name}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="project-description"
            className="block text-[13px] font-medium text-ink"
          >
            Description
          </label>
          <textarea
            id="project-description"
            rows={3}
            value={draft.description}
            onChange={(event) => updateField('description', event.target.value)}
            placeholder="What are you building and what problem does it solve?"
            className={`${inputBaseClass} leading-relaxed`}
          />
        </div>

        <div className="space-y-1.5 sm:max-w-xs">
          <label
            htmlFor="project-status"
            className="block text-[13px] font-medium text-ink"
          >
            Status
          </label>
          <select
            id="project-status"
            value={draft.status}
            onChange={(event) => updateField('status', event.target.value)}
            className={`${inputBaseClass} cursor-pointer`}
          >
            {PROJECT_STATUSES.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
          {errors.status && (
            <p className="text-[12px] text-danger">{errors.status}</p>
          )}
        </div>

        <TagInput
          id="project-technologies"
          label="Technologies"
          values={draft.technologies}
          onChange={(next) => updateField('technologies', next)}
          placeholder="e.g. React, Vite, Tailwind CSS"
          helperText="Press Enter or comma to add technologies."
          lowercase={false}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="project-start-date"
              className="block text-[13px] font-medium text-ink"
            >
              Start date
            </label>
            <input
              id="project-start-date"
              type="date"
              value={draft.startDate}
              onChange={(event) => updateField('startDate', event.target.value)}
              aria-invalid={Boolean(errors.startDate)}
              className={`${inputBaseClass} ${errors.startDate ? 'border-danger focus:border-danger' : ''}`}
            />
            {errors.startDate && (
              <p className="text-[12px] text-danger">{errors.startDate}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="project-target-date"
              className="block text-[13px] font-medium text-ink"
            >
              Target date
            </label>
            <input
              id="project-target-date"
              type="date"
              value={draft.targetDate}
              onChange={(event) =>
                updateField('targetDate', event.target.value)
              }
              aria-invalid={Boolean(errors.targetDate)}
              className={`${inputBaseClass} ${errors.targetDate ? 'border-danger focus:border-danger' : ''}`}
            />
            {errors.targetDate && (
              <p className="text-[12px] text-danger">{errors.targetDate}</p>
            )}
          </div>
        </div>
      </form>
    </VaultDialog>
  )
}

export default ProjectFormDialog
