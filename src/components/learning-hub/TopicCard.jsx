import { Link } from 'react-router-dom'
import { ArrowDown, ArrowUp, FileText, Pencil, Trash2 } from 'lucide-react'
import { LEARNING_STATUSES } from '../../data/learningHubConstants.js'
import LearningStatusBadge from './LearningStatusBadge.jsx'

function TopicCard({
  topic,
  index,
  totalCount,
  parentPathTitle,
  showOrderControls = false,
  linkedNotesCount = 0,
  onView,
  onStatusChange,
  onMove,
  onEdit,
  onDelete,
}) {
  return (
    <article className="group flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 transition-colors hover:border-primary/30 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        {showOrderControls && (
          <div className="flex shrink-0 flex-col items-center gap-0.5 pt-0.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-md border border-border-subtle bg-canvas text-[11.5px] font-semibold text-ink-secondary tabular-nums">
              {index + 1}
            </span>
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => onMove(topic.id, 'up')}
                disabled={index === 0}
                className="flex h-5 w-5 cursor-pointer items-center justify-center rounded text-ink-muted hover:bg-surface-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
                aria-label={`Move ${topic.title} up`}
                title="Move up"
              >
                <ArrowUp size={12} strokeWidth={2} />
              </button>
              <button
                type="button"
                onClick={() => onMove(topic.id, 'down')}
                disabled={index === totalCount - 1}
                className="flex h-5 w-5 cursor-pointer items-center justify-center rounded text-ink-muted hover:bg-surface-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
                aria-label={`Move ${topic.title} down`}
                title="Move down"
              >
                <ArrowDown size={12} strokeWidth={2} />
              </button>
            </div>
          </div>
        )}

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[14.5px] font-semibold tracking-tight text-ink">
              <button
                type="button"
                onClick={() => onView(topic)}
                className="cursor-pointer text-left transition-colors hover:text-primary focus-visible:outline-primary"
              >
                {topic.title}
              </button>
            </h3>
            <LearningStatusBadge status={topic.status} />
          </div>

          {topic.description && (
            <p className="line-clamp-2 text-[13px] leading-relaxed text-ink-secondary">
              {topic.description}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[12px] text-ink-muted">
            {parentPathTitle && (
              <Link
                to={`/learning-hub/paths/${topic.learningPathId}`}
                className="font-medium text-primary hover:underline"
              >
                {parentPathTitle}
              </Link>
            )}

            <span className="inline-flex items-center gap-1">
              <FileText size={12.5} strokeWidth={1.75} aria-hidden="true" />
              {linkedNotesCount}{' '}
              {linkedNotesCount === 1 ? 'linked note' : 'linked notes'}
            </span>
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="flex shrink-0 items-center justify-end gap-2 sm:pt-0.5">
        <label htmlFor={`topic-status-${topic.id}`} className="sr-only">
          Status for {topic.title}
        </label>
        <select
          id={`topic-status-${topic.id}`}
          value={topic.status}
          onChange={(event) => onStatusChange(topic.id, event.target.value)}
          className="cursor-pointer rounded-lg border border-border bg-canvas px-2.5 py-1 text-[12.5px] font-medium text-ink focus:border-primary focus:ring-1 focus:ring-primary/20 focus:outline-none"
        >
          {LEARNING_STATUSES.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => onEdit(topic)}
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
          aria-label={`Edit ${topic.title}`}
          title="Edit"
        >
          <Pencil size={14} strokeWidth={1.75} />
        </button>

        <button
          type="button"
          onClick={() => onDelete(topic)}
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
          aria-label={`Delete ${topic.title}`}
          title="Delete"
        >
          <Trash2 size={14} strokeWidth={1.75} />
        </button>
      </div>
    </article>
  )
}

export default TopicCard
