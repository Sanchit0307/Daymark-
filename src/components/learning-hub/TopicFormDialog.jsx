import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search } from 'lucide-react'
import VaultDialog from '../knowledge-vault/VaultDialog.jsx'
import EntryTypeBadge from '../knowledge-vault/EntryTypeBadge.jsx'
import { LEARNING_STATUSES } from '../../data/learningHubConstants.js'
import { validateTopicDraft } from '../../lib/learningHubUtils.js'

function createInitialDraft(initialTopic, defaultPathId) {
  return {
    learningPathId: initialTopic?.learningPathId ?? defaultPathId ?? '',
    title: initialTopic?.title ?? '',
    description: initialTopic?.description ?? '',
    status: initialTopic?.status ?? 'not-started',
    relatedNoteIds: Array.isArray(initialTopic?.relatedNoteIds)
      ? [...initialTopic.relatedNoteIds]
      : [],
  }
}

function TopicFormDialog({
  isOpen,
  onClose,
  onSubmit,
  initialTopic = null,
  learningPaths = [],
  defaultPathId = '',
  lockPath = false,
  vaultEntries = [],
}) {
  const isEditing = Boolean(initialTopic)
  const [draft, setDraft] = useState(() =>
    createInitialDraft(initialTopic, defaultPathId),
  )
  const [noteQuery, setNoteQuery] = useState('')
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const formId = 'learning-topic-form'

  const filteredVaultEntries = useMemo(() => {
    const query = noteQuery.trim().toLowerCase()
    if (!query) return vaultEntries
    return vaultEntries.filter((entry) =>
      [entry.title, entry.content, ...(entry.tags ?? [])]
        .join(' ')
        .toLowerCase()
        .includes(query),
    )
  }, [vaultEntries, noteQuery])

  function updateField(field, value) {
    setDraft((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  function handleToggleVaultEntry(entryId) {
    setDraft((prev) => {
      const exists = prev.relatedNoteIds.includes(entryId)
      const nextIds = exists
        ? prev.relatedNoteIds.filter((id) => id !== entryId)
        : [...prev.relatedNoteIds, entryId]
      return { ...prev, relatedNoteIds: nextIds }
    })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSubmitting) return
    setSubmitError(null)

    const validation = validateTopicDraft(draft, {
      requireLearningPath: !lockPath && !isEditing,
    })
    if (!validation.valid) {
      setErrors(validation.errors)
      return
    }

    setIsSubmitting(true)
    try {
      const result = await onSubmit(draft)
      if (result && !result.ok) {
        setSubmitError(result.error ?? 'Failed to save topic.')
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
      title={isEditing ? 'Edit Topic' : 'Add Topic'}
      subtitle={
        isEditing
          ? 'Update topic details, status, or linked Knowledge Vault entries.'
          : 'Add a focused study topic and optionally link Knowledge Vault entries.'
      }
      maxWidthClass="max-w-2xl"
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
                : 'Add Topic'}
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

        {/* Parent learning path selector (when unlocked) */}
        {!lockPath && !isEditing && (
          <div className="space-y-1.5">
            <label
              htmlFor="topic-path"
              className="block text-[13px] font-medium text-ink"
            >
              Learning Path <span className="text-danger">*</span>
            </label>
            <select
              id="topic-path"
              value={draft.learningPathId}
              onChange={(event) =>
                updateField('learningPathId', event.target.value)
              }
              aria-invalid={Boolean(errors.learningPathId)}
              className={`${inputBaseClass} cursor-pointer ${errors.learningPathId ? 'border-danger focus:border-danger' : ''}`}
            >
              <option value="">Select a learning path...</option>
              {learningPaths.map((path) => (
                <option key={path.id} value={path.id}>
                  {path.title}
                </option>
              ))}
            </select>
            {errors.learningPathId && (
              <p className="text-[12px] text-danger">
                {errors.learningPathId}
              </p>
            )}
          </div>
        )}

        {/* Title */}
        <div className="space-y-1.5">
          <label
            htmlFor="topic-title"
            className="block text-[13px] font-medium text-ink"
          >
            Topic title <span className="text-danger">*</span>
          </label>
          <input
            id="topic-title"
            type="text"
            value={draft.title}
            onChange={(event) => updateField('title', event.target.value)}
            placeholder="e.g. Custom hooks & dependency arrays"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? 'topic-title-error' : undefined}
            className={`${inputBaseClass} ${errors.title ? 'border-danger focus:border-danger' : ''}`}
          />
          {errors.title && (
            <p id="topic-title-error" className="text-[12px] text-danger">
              {errors.title}
            </p>
          )}
        </div>

        {/* Status */}
        <div className="space-y-1.5 sm:max-w-xs">
          <label
            htmlFor="topic-status"
            className="block text-[13px] font-medium text-ink"
          >
            Status
          </label>
          <select
            id="topic-status"
            value={draft.status}
            onChange={(event) => updateField('status', event.target.value)}
            className={`${inputBaseClass} cursor-pointer`}
          >
            {LEARNING_STATUSES.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <label
            htmlFor="topic-description"
            className="block text-[13px] font-medium text-ink"
          >
            Description
          </label>
          <textarea
            id="topic-description"
            rows={3}
            value={draft.description}
            onChange={(event) => updateField('description', event.target.value)}
            placeholder="Key questions, scope, or study notes for this topic..."
            className={`${inputBaseClass} leading-relaxed`}
          />
        </div>

        {/* Knowledge Vault linker */}
        <div className="space-y-2 border-t border-border-subtle pt-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-ink">
              Linked Knowledge Vault entries
            </span>
            <span className="text-[12px] text-ink-muted tabular-nums">
              {draft.relatedNoteIds.length} selected
            </span>
          </div>

          {vaultEntries.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-canvas px-4 py-5 text-center">
              <p className="text-[13px] text-ink-secondary">
                No entries in your Knowledge Vault yet.
              </p>
              <Link
                to="/knowledge-vault/notes"
                onClick={onClose}
                className="mt-1.5 inline-block text-[12.5px] font-medium text-primary hover:underline"
              >
                Create entries in Knowledge Vault
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="relative">
                <Search
                  size={14}
                  strokeWidth={1.75}
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={noteQuery}
                  onChange={(event) => setNoteQuery(event.target.value)}
                  placeholder="Filter Knowledge Vault entries..."
                  aria-label="Filter Knowledge Vault entries"
                  className="w-full rounded-lg border border-border bg-surface py-1.5 pr-3 pl-8 text-[13px] text-ink placeholder:text-ink-muted focus:border-primary focus:ring-1 focus:ring-primary/20 focus:outline-none"
                />
              </div>

              <div className="max-h-48 overflow-y-auto rounded-lg border border-border bg-surface">
                {filteredVaultEntries.length === 0 ? (
                  <p className="px-3.5 py-4 text-center text-[13px] text-ink-muted">
                    No matching Knowledge Vault entries.
                  </p>
                ) : (
                  <ul className="divide-y divide-border-subtle">
                    {filteredVaultEntries.map((entry) => {
                      const isChecked = draft.relatedNoteIds.includes(entry.id)
                      return (
                        <li key={entry.id}>
                          <label className="flex cursor-pointer items-center gap-3 px-3.5 py-2.5 transition-colors hover:bg-canvas">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => handleToggleVaultEntry(entry.id)}
                              className="h-4 w-4 shrink-0 rounded border-border accent-primary"
                            />
                            <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">
                              {entry.title}
                            </span>
                            <EntryTypeBadge type={entry.type} />
                          </label>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </form>
    </VaultDialog>
  )
}

export default TopicFormDialog
