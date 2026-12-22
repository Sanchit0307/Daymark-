import { useState } from 'react'
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react'
import ProgressBar from '../learning-hub/ProgressBar.jsx'
import {
  calculateObjectiveProgress,
  validateObjectiveTitle,
} from '../../lib/projectsUtils.js'

function ProjectObjectivesSection({
  objectives,
  onAdd,
  onUpdate,
  onDelete,
}) {
  const [newTitle, setNewTitle] = useState('')
  const [addError, setAddError] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [editingTitle, setEditingTitle] = useState('')
  const [editError, setEditError] = useState(null)
  const [isAdding, setIsAdding] = useState(false)
  const [isSavingEdit, setIsSavingEdit] = useState(false)

  const progress = calculateObjectiveProgress(objectives)

  async function handleAdd(event) {
    event.preventDefault()
    if (isAdding) return
    const validation = validateObjectiveTitle(newTitle)
    if (!validation.valid) {
      setAddError(validation.error)
      return
    }

    setIsAdding(true)
    try {
      const result = await onAdd(newTitle)
      if (result && !result.ok) {
        setAddError(result.error ?? 'Could not add objective.')
        return
      }
      setNewTitle('')
      setAddError(null)
    } finally {
      setIsAdding(false)
    }
  }

  function startEditing(objective) {
    setEditingId(objective.id)
    setEditingTitle(objective.title)
    setEditError(null)
  }

  function cancelEditing() {
    setEditingId(null)
    setEditingTitle('')
    setEditError(null)
  }

  async function saveEditing(objectiveId) {
    if (isSavingEdit) return
    const validation = validateObjectiveTitle(editingTitle)
    if (!validation.valid) {
      setEditError(validation.error)
      return
    }

    setIsSavingEdit(true)
    try {
      const result = await onUpdate(objectiveId, { title: editingTitle })
      if (result && !result.ok) {
        setEditError(result.error ?? 'Could not update objective.')
        return
      }
      cancelEditing()
    } finally {
      setIsSavingEdit(false)
    }
  }

  return (
    <section
      aria-labelledby="project-objectives-heading"
      className="rounded-xl border border-border bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="space-y-0.5">
          <h2
            id="project-objectives-heading"
            className="text-[15px] font-semibold tracking-tight text-ink"
          >
            Objectives
          </h2>
          <p className="text-[13px] text-ink-secondary">
            {progress.total === 0
              ? 'Define concrete milestones for this project.'
              : `${progress.completed} of ${progress.total} completed`}
          </p>
        </div>

        {progress.total > 0 && (
          <span
            className={`text-[15px] font-semibold tabular-nums ${
              progress.percentage === 100 ? 'text-accent' : 'text-ink'
            }`}
          >
            {progress.percentage}%
          </span>
        )}
      </div>

      {progress.total > 0 && (
        <div className="mt-3">
          <ProgressBar
            value={progress.percentage}
            label="Project objective completion"
            heightClass="h-2"
          />
        </div>
      )}

      {/* Add objective form */}
      <form onSubmit={handleAdd} className="mt-4 space-y-1.5" noValidate>
        <div className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor="new-objective-input" className="sr-only">
            New objective title
          </label>
          <input
            id="new-objective-input"
            type="text"
            value={newTitle}
            onChange={(event) => {
              setNewTitle(event.target.value)
              if (addError) setAddError(null)
            }}
            placeholder="Add a concrete objective..."
            aria-invalid={Boolean(addError)}
            className={`flex-1 rounded-lg border bg-canvas px-3 py-2 text-[13.5px] text-ink placeholder:text-ink-muted focus:border-primary focus:ring-1 focus:ring-primary/20 focus:outline-none ${
              addError ? 'border-danger' : 'border-border'
            }`}
          />
          <button
            type="submit"
            disabled={isAdding}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-[13px] font-medium text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={15} strokeWidth={2} aria-hidden="true" />
            {isAdding ? 'Adding...' : 'Add'}
          </button>
        </div>
        {addError && <p className="text-[12px] text-danger">{addError}</p>}
      </form>

      {/* Objectives list */}
      {objectives.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-border bg-canvas px-4 py-6 text-center text-[13px] text-ink-muted">
          No objectives added yet. Add your first milestone above.
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-border-subtle overflow-hidden rounded-lg border border-border">
          {objectives.map((objective) => {
            const isEditing = editingId === objective.id

            return (
              <li
                key={objective.id}
                className="flex flex-col gap-2 bg-surface px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                {isEditing ? (
                  <div className="flex flex-1 flex-col gap-1.5">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={editingTitle}
                        onChange={(event) => {
                          setEditingTitle(event.target.value)
                          if (editError) setEditError(null)
                        }}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') {
                            event.preventDefault()
                            saveEditing(objective.id)
                          } else if (event.key === 'Escape') {
                            cancelEditing()
                          }
                        }}
                        aria-label="Edit objective title"
                        aria-invalid={Boolean(editError)}
                        className="flex-1 rounded-md border border-primary bg-surface px-2.5 py-1.5 text-[13.5px] text-ink focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => saveEditing(objective.id)}
                        disabled={isSavingEdit}
                        className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md bg-accent text-white hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-50"
                        aria-label="Save objective"
                      >
                        <Check size={14} strokeWidth={2.25} />
                      </button>
                      <button
                        type="button"
                        onClick={cancelEditing}
                        className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border text-ink-secondary hover:bg-surface-hover"
                        aria-label="Cancel editing objective"
                      >
                        <X size={14} strokeWidth={2} />
                      </button>
                    </div>
                    {editError && (
                      <p className="text-[12px] text-danger">{editError}</p>
                    )}
                  </div>
                ) : (
                  <>
                    <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={objective.completed}
                        onChange={() =>
                          onUpdate(objective.id, {
                            completed: !objective.completed,
                          })
                        }
                        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-border accent-accent"
                      />
                      <span
                        className={`text-[13.5px] leading-snug ${
                          objective.completed
                            ? 'text-ink-muted line-through'
                            : 'text-ink'
                        }`}
                      >
                        {objective.title}
                      </span>
                    </label>

                    <div className="flex shrink-0 items-center justify-end gap-1 pl-6 sm:pl-0">
                      <button
                        type="button"
                        onClick={() => startEditing(objective)}
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
                        aria-label={`Edit objective ${objective.title}`}
                        title="Edit"
                      >
                        <Pencil size={13.5} strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(objective.id)}
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
                        aria-label={`Delete objective ${objective.title}`}
                        title="Delete"
                      >
                        <Trash2 size={13.5} strokeWidth={1.75} />
                      </button>
                    </div>
                  </>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export default ProjectObjectivesSection
