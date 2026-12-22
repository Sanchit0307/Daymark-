import { useState } from 'react'
import VaultDialog from './VaultDialog.jsx'
import TagInput from './TagInput.jsx'
import {
  CODE_LANGUAGES,
  ENTRY_TYPES,
  ENTRY_TYPE_MAP,
  RESOURCE_TYPES,
} from '../../data/knowledgeVaultConstants.js'
import { validateEntryDraft } from '../../lib/knowledgeVaultUtils.js'

function createInitialDraft(initialEntry, defaultType) {
  if (initialEntry) {
    return {
      title: initialEntry.title ?? '',
      type: initialEntry.type ?? defaultType,
      content: initialEntry.content ?? '',
      tags: Array.isArray(initialEntry.tags) ? [...initialEntry.tags] : [],
      url: initialEntry.url ?? '',
      resourceType: initialEntry.resourceType ?? 'documentation',
      language: initialEntry.language ?? 'javascript',
      code: initialEntry.code ?? '',
      relatedTopics: Array.isArray(initialEntry.relatedTopics)
        ? [...initialEntry.relatedTopics]
        : [],
    }
  }

  return {
    title: '',
    type: defaultType,
    content: '',
    tags: [],
    url: '',
    resourceType: 'documentation',
    language: 'javascript',
    code: '',
    relatedTopics: [],
  }
}

function EntryFormDialog({
  isOpen,
  onClose,
  onSubmit,
  initialEntry = null,
  defaultType = 'note',
  lockType = false,
}) {
  const isEditing = Boolean(initialEntry)
  const [draft, setDraft] = useState(() =>
    createInitialDraft(initialEntry, defaultType),
  )
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const formId = 'knowledge-vault-entry-form'
  const typeLabel = ENTRY_TYPE_MAP[draft.type]?.label ?? 'Entry'
  const dialogTitle = isEditing ? `Edit ${typeLabel}` : `Create ${typeLabel}`
  const dialogSubtitle = isEditing
    ? 'Update the details below and save your changes.'
    : 'Add a new entry to your Knowledge Vault.'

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

    const validation = validateEntryDraft(draft)
    if (!validation.valid) {
      setErrors(validation.errors)
      return
    }

    setIsSubmitting(true)
    try {
      const result = await onSubmit(draft)
      if (result && !result.ok) {
        setSubmitError(result.error ?? 'Failed to save entry.')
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
      title={dialogTitle}
      subtitle={dialogSubtitle}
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
                : `Save ${typeLabel}`}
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

        {/* Type selector (when unlocked) */}
        {!lockType && (
          <div className="space-y-1.5">
            <label
              htmlFor="entry-type"
              className="block text-[13px] font-medium text-ink"
            >
              Category
            </label>
            <select
              id="entry-type"
              value={draft.type}
              onChange={(event) => updateField('type', event.target.value)}
              className={`${inputBaseClass} cursor-pointer`}
            >
              {ENTRY_TYPES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Title */}
        <div className="space-y-1.5">
          <label
            htmlFor="entry-title"
            className="block text-[13px] font-medium text-ink"
          >
            Title <span className="text-danger">*</span>
          </label>
          <input
            id="entry-title"
            type="text"
            value={draft.title}
            onChange={(event) => updateField('title', event.target.value)}
            placeholder={
              draft.type === 'resource'
                ? 'e.g. MDN Fetch API Guide'
                : draft.type === 'snippet'
                  ? 'e.g. Debounce helper function'
                  : draft.type === 'concept'
                    ? 'e.g. Event Loop & Microtasks'
                    : 'e.g. Vite build optimisation notes'
            }
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? 'entry-title-error' : undefined}
            className={`${inputBaseClass} ${errors.title ? 'border-danger focus:border-danger' : ''}`}
          />
          {errors.title && (
            <p id="entry-title-error" className="text-[12px] text-danger">
              {errors.title}
            </p>
          )}
        </div>

        {/* Resource-specific fields */}
        {draft.type === 'resource' && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_12rem]">
            <div className="space-y-1.5">
              <label
                htmlFor="entry-url"
                className="block text-[13px] font-medium text-ink"
              >
                URL <span className="text-danger">*</span>
              </label>
              <input
                id="entry-url"
                type="url"
                value={draft.url}
                onChange={(event) => updateField('url', event.target.value)}
                placeholder="https://developer.mozilla.org/..."
                aria-invalid={Boolean(errors.url)}
                aria-describedby={errors.url ? 'entry-url-error' : undefined}
                className={`${inputBaseClass} ${errors.url ? 'border-danger focus:border-danger' : ''}`}
              />
              {errors.url && (
                <p id="entry-url-error" className="text-[12px] text-danger">
                  {errors.url}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="entry-resource-type"
                className="block text-[13px] font-medium text-ink"
              >
                Resource type <span className="text-danger">*</span>
              </label>
              <select
                id="entry-resource-type"
                value={draft.resourceType}
                onChange={(event) =>
                  updateField('resourceType', event.target.value)
                }
                className={`${inputBaseClass} cursor-pointer`}
              >
                {RESOURCE_TYPES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
              {errors.resourceType && (
                <p className="text-[12px] text-danger">
                  {errors.resourceType}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Snippet-specific fields */}
        {draft.type === 'snippet' && (
          <>
            <div className="space-y-1.5 sm:max-w-xs">
              <label
                htmlFor="entry-language"
                className="block text-[13px] font-medium text-ink"
              >
                Language <span className="text-danger">*</span>
              </label>
              <select
                id="entry-language"
                value={draft.language}
                onChange={(event) => updateField('language', event.target.value)}
                className={`${inputBaseClass} cursor-pointer`}
              >
                {CODE_LANGUAGES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
              {errors.language && (
                <p className="text-[12px] text-danger">{errors.language}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="entry-code"
                className="block text-[13px] font-medium text-ink"
              >
                Code <span className="text-danger">*</span>
              </label>
              <textarea
                id="entry-code"
                rows={7}
                value={draft.code}
                onChange={(event) => updateField('code', event.target.value)}
                placeholder="Paste or write your code snippet here..."
                spellCheck={false}
                aria-invalid={Boolean(errors.code)}
                aria-describedby={errors.code ? 'entry-code-error' : undefined}
                className={`${inputBaseClass} bg-canvas font-mono text-[13px] leading-relaxed ${errors.code ? 'border-danger focus:border-danger' : ''}`}
              />
              {errors.code && (
                <p id="entry-code-error" className="text-[12px] text-danger">
                  {errors.code}
                </p>
              )}
            </div>
          </>
        )}

        {/* Common content / description */}
        <div className="space-y-1.5">
          <label
            htmlFor="entry-content"
            className="block text-[13px] font-medium text-ink"
          >
            {draft.type === 'resource' || draft.type === 'snippet'
              ? 'Description'
              : 'Content'}
            {(draft.type === 'note' || draft.type === 'concept') && (
              <>
                {' '}
                <span className="text-danger">*</span>
              </>
            )}
          </label>
          <textarea
            id="entry-content"
            rows={draft.type === 'snippet' ? 3 : 5}
            value={draft.content}
            onChange={(event) => updateField('content', event.target.value)}
            placeholder={
              draft.type === 'resource'
                ? 'Why is this resource useful or what key points does it cover?'
                : draft.type === 'snippet'
                  ? 'Brief note explaining when or how to use this snippet.'
                  : 'Write your notes, key takeaways, or explanation...'
            }
            aria-invalid={Boolean(errors.content)}
            aria-describedby={
              errors.content ? 'entry-content-error' : undefined
            }
            className={`${inputBaseClass} leading-relaxed ${errors.content ? 'border-danger focus:border-danger' : ''}`}
          />
          {errors.content && (
            <p id="entry-content-error" className="text-[12px] text-danger">
              {errors.content}
            </p>
          )}
        </div>

        {/* Concept-specific relatedTopics */}
        {draft.type === 'concept' && (
          <TagInput
            id="entry-related-topics"
            label="Related topics (optional)"
            values={draft.relatedTopics}
            onChange={(next) => updateField('relatedTopics', next)}
            placeholder="e.g. Async JS, Promises"
            helperText="Press Enter or comma to add related topics."
            lowercase={false}
          />
        )}

        {/* Tags */}
        <TagInput
          id="entry-tags"
          label="Tags"
          values={draft.tags}
          onChange={(next) => updateField('tags', next)}
          placeholder="e.g. react, hooks, performance"
          helperText="Press Enter or comma to add tags for faster filtering."
        />
      </form>
    </VaultDialog>
  )
}

export default EntryFormDialog
