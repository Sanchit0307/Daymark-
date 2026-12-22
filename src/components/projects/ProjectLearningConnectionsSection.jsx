import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Link2, Search, Unlink } from 'lucide-react'
import VaultDialog from '../knowledge-vault/VaultDialog.jsx'
import LearningStatusBadge from '../learning-hub/LearningStatusBadge.jsx'
import ProgressBar from '../learning-hub/ProgressBar.jsx'

function ProjectLearningConnectionsSection({
  relatedLearningPathIds,
  learningPaths,
  onSaveLinks,
  onUnlink,
}) {
  const [isPickerOpen, setIsPickerOpen] = useState(false)
  const [selectedIds, setSelectedIds] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [isSavingLinks, setIsSavingLinks] = useState(false)

  const pathsMap = useMemo(
    () => new Map(learningPaths.map((path) => [path.id, path])),
    [learningPaths],
  )

  const resolvedLinks = useMemo(
    () =>
      relatedLearningPathIds.map((id) => ({
        id,
        learningPath: pathsMap.get(id) ?? null,
      })),
    [relatedLearningPathIds, pathsMap],
  )

  const validLinks = resolvedLinks.filter((item) => item.learningPath)
  const missingLinks = resolvedLinks.filter((item) => !item.learningPath)

  const filteredPaths = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return learningPaths
    return learningPaths.filter((path) =>
      [path.title, path.description, path.goal]
        .join(' ')
        .toLowerCase()
        .includes(query),
    )
  }, [learningPaths, searchQuery])

  function handleOpenPicker() {
    setSelectedIds(relatedLearningPathIds)
    setSearchQuery('')
    setIsPickerOpen(true)
  }

  function handleToggleSelection(pathId) {
    setSelectedIds((prev) =>
      prev.includes(pathId)
        ? prev.filter((id) => id !== pathId)
        : [...prev, pathId],
    )
  }

  async function handleSavePicker() {
    if (isSavingLinks) return
    setIsSavingLinks(true)
    try {
      const result = await onSaveLinks(selectedIds)
      if (!result || result.ok) {
        setIsPickerOpen(false)
      }
    } finally {
      setIsSavingLinks(false)
    }
  }

  return (
    <section
      aria-labelledby="project-learning-heading"
      className="rounded-xl border border-border bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-0.5">
          <h2
            id="project-learning-heading"
            className="text-[15px] font-semibold tracking-tight text-ink"
          >
            Learning Hub Connections
          </h2>
          <p className="text-[13px] text-ink-secondary">
            Associate relevant learning paths with this project.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenPicker}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-canvas px-3 py-1.5 text-[12.5px] font-medium text-ink transition-colors hover:border-primary/30 hover:text-primary"
        >
          <Link2 size={14} strokeWidth={1.75} aria-hidden="true" />
          Connect Paths
        </button>
      </div>

      {validLinks.length === 0 && missingLinks.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-border bg-canvas px-4 py-6 text-center">
          <p className="text-[13px] text-ink-secondary">
            {learningPaths.length === 0
              ? 'No learning paths exist in Learning Hub yet.'
              : 'No learning paths connected yet.'}
          </p>
          {learningPaths.length === 0 && (
            <Link
              to="/learning-hub/paths"
              className="mt-1.5 inline-block text-[12.5px] font-medium text-primary hover:underline"
            >
              Open Learning Hub
            </Link>
          )}
        </div>
      ) : (
        <div className="mt-4 space-y-2.5">
          {validLinks.length > 0 && (
            <ul className="space-y-2">
              {validLinks.map(({ id, learningPath }) => (
                <li
                  key={id}
                  className="space-y-2.5 rounded-lg border border-border bg-canvas px-3.5 py-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                      <Link
                        to={`/learning-hub/paths/${learningPath.id}`}
                        className="truncate text-[13.5px] font-semibold text-ink hover:text-primary"
                      >
                        {learningPath.title}
                      </Link>
                      <LearningStatusBadge status={learningPath.status} />
                    </div>

                    <button
                      type="button"
                      onClick={() => onUnlink(id)}
                      className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
                      aria-label={`Unlink ${learningPath.title}`}
                      title="Unlink"
                    >
                      <Unlink size={13.5} strokeWidth={1.75} />
                    </button>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[12px] text-ink-muted">
                      <span>
                        {learningPath.progress.total === 0
                          ? 'No topics yet'
                          : `${learningPath.progress.completed} of ${learningPath.progress.total} topics completed`}
                      </span>
                      <span className="font-medium text-ink-secondary tabular-nums">
                        {learningPath.progress.percentage}%
                      </span>
                    </div>
                    <ProgressBar
                      value={learningPath.progress.percentage}
                      label={`${learningPath.title} progress`}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}

          {missingLinks.length > 0 && (
            <div className="space-y-1.5 rounded-lg border border-warning-border bg-warning-soft px-3.5 py-2.5 text-[12.5px] text-warning">
              <p className="font-medium">
                {missingLinks.length} linked learning{' '}
                {missingLinks.length === 1 ? 'path is' : 'paths are'} missing
                (it may have been deleted).
              </p>
              <div className="flex flex-wrap gap-2">
                {missingLinks.map(({ id }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onUnlink(id)}
                    className="cursor-pointer font-medium text-warning underline underline-offset-2 hover:opacity-80"
                  >
                    Remove missing link
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Connect Learning Paths dialog */}
      <VaultDialog
        isOpen={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        title="Connect Learning Paths"
        subtitle="Select existing Learning Hub paths to associate with this project."
        maxWidthClass="max-w-xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsPickerOpen(false)}
              className="cursor-pointer rounded-lg border border-border bg-surface px-3.5 py-1.5 text-[13px] font-medium text-ink-secondary hover:bg-surface-hover hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSavePicker}
              disabled={isSavingLinks}
              className="cursor-pointer rounded-lg bg-primary px-4 py-1.5 text-[13px] font-medium text-white hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSavingLinks ? 'Saving...' : 'Save Connections'}
            </button>
          </>
        }
      >
        {learningPaths.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-canvas px-4 py-8 text-center">
            <p className="text-[13.5px] text-ink-secondary">
              No learning paths exist yet.
            </p>
            <Link
              to="/learning-hub/paths"
              onClick={() => setIsPickerOpen(false)}
              className="mt-2 inline-block text-[13px] font-medium text-primary hover:underline"
            >
              Go to Learning Hub
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="relative">
              <Search
                size={14}
                strokeWidth={1.75}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search learning paths..."
                aria-label="Search learning paths"
                className="w-full rounded-lg border border-border bg-surface py-2 pr-3 pl-8 text-[13px] text-ink placeholder:text-ink-muted focus:border-primary focus:ring-1 focus:ring-primary/20 focus:outline-none"
              />
            </div>

            <div className="max-h-64 overflow-y-auto rounded-lg border border-border">
              {filteredPaths.length === 0 ? (
                <p className="px-4 py-6 text-center text-[13px] text-ink-muted">
                  No matching learning paths.
                </p>
              ) : (
                <ul className="divide-y divide-border-subtle">
                  {filteredPaths.map((path) => {
                    const isChecked = selectedIds.includes(path.id)
                    return (
                      <li key={path.id}>
                        <label className="flex cursor-pointer items-center gap-3 px-3.5 py-2.5 transition-colors hover:bg-canvas">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleToggleSelection(path.id)}
                            className="h-4 w-4 shrink-0 rounded border-border accent-primary"
                          />
                          <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">
                            {path.title}
                          </span>
                          <LearningStatusBadge status={path.status} />
                        </label>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </div>
        )}
      </VaultDialog>
    </section>
  )
}

export default ProjectLearningConnectionsSection
