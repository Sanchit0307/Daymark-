import { Link } from 'react-router-dom'
import { Calendar, Layers, Pencil, Trash2 } from 'lucide-react'
import LearningStatusBadge from './LearningStatusBadge.jsx'
import ProgressBar from './ProgressBar.jsx'
import { formatShortDate } from '../../lib/date.js'

function LearningPathCard({ learningPath, onEdit, onDelete }) {
  const { progress } = learningPath

  return (
    <article className="group flex h-full flex-col justify-between rounded-xl border border-border bg-surface p-5 transition-colors hover:border-primary/30">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <LearningStatusBadge status={learningPath.status} />
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onEdit(learningPath)}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
              aria-label={`Edit ${learningPath.title}`}
              title="Edit"
            >
              <Pencil size={14} strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => onDelete(learningPath)}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
              aria-label={`Delete ${learningPath.title}`}
              title="Delete"
            >
              <Trash2 size={14} strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <h3 className="text-[15px] font-semibold tracking-tight text-ink">
            <Link
              to={`/learning-hub/paths/${learningPath.id}`}
              className="transition-colors hover:text-primary focus-visible:outline-primary"
            >
              {learningPath.title}
            </Link>
          </h3>

          {learningPath.description && (
            <p className="line-clamp-2 text-[13.5px] leading-relaxed text-ink-secondary">
              {learningPath.description}
            </p>
          )}
        </div>
      </div>

      <div className="mt-5 space-y-3.5">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[12.5px]">
            <span className="inline-flex items-center gap-1.5 text-ink-muted">
              <Layers size={13} strokeWidth={1.75} aria-hidden="true" />
              {progress.total === 0
                ? 'No topics yet'
                : `${progress.completed} of ${progress.total} completed`}
            </span>
            <span
              className={`font-medium tabular-nums ${
                progress.percentage === 100
                  ? 'text-accent'
                  : 'text-ink-secondary'
              }`}
            >
              {progress.percentage}%
            </span>
          </div>
          <ProgressBar
            value={progress.percentage}
            label={`${learningPath.title} completion progress`}
          />
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border-subtle pt-3 text-[12px] text-ink-muted">
          {learningPath.targetDate ? (
            <span className="inline-flex items-center gap-1.5">
              <Calendar size={13} strokeWidth={1.75} aria-hidden="true" />
              Target {formatShortDate(learningPath.targetDate)}
            </span>
          ) : (
            <span>No target date</span>
          )}

          <Link
            to={`/learning-hub/paths/${learningPath.id}`}
            className="font-medium text-primary hover:underline"
          >
            Open path
          </Link>
        </div>
      </div>
    </article>
  )
}

export default LearningPathCard
