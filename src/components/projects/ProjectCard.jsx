import { Link } from 'react-router-dom'
import {
  ArchiveRestore,
  Calendar,
  Pencil,
  Trash2,
} from 'lucide-react'
import ProjectStatusBadge from './ProjectStatusBadge.jsx'
import ProgressBar from '../learning-hub/ProgressBar.jsx'
import { calculateObjectiveProgress } from '../../lib/projectsUtils.js'
import { formatShortDate } from '../../lib/date.js'

function ProjectCard({
  project,
  isArchiveView = false,
  onEdit,
  onRestore,
  onDelete,
}) {
  const progress = calculateObjectiveProgress(project.objectives)
  const visibleTech = (project.technologies ?? []).slice(0, 4)
  const hiddenTechCount = (project.technologies ?? []).length - visibleTech.length

  return (
    <article className="group flex h-full flex-col justify-between rounded-xl border border-border bg-surface p-5 transition-colors hover:border-primary/30">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <ProjectStatusBadge status={project.status} />

          <div className="flex items-center gap-1">
            {isArchiveView && onRestore ? (
              <button
                type="button"
                onClick={() => onRestore(project)}
                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-border bg-canvas px-2 text-[11.5px] font-medium text-ink-secondary transition-colors hover:border-primary/30 hover:text-primary"
                aria-label={`Restore ${project.name}`}
              >
                <ArchiveRestore size={13} strokeWidth={1.75} aria-hidden="true" />
                Restore
              </button>
            ) : (
              onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(project)}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
                  aria-label={`Edit ${project.name}`}
                  title="Edit"
                >
                  <Pencil size={14} strokeWidth={1.75} />
                </button>
              )
            )}

            <button
              type="button"
              onClick={() => onDelete(project)}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
              aria-label={`Delete ${project.name}`}
              title={isArchiveView ? 'Delete permanently' : 'Delete'}
            >
              <Trash2 size={14} strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <h3 className="text-[15px] font-semibold tracking-tight text-ink">
            <Link
              to={`/projects/${project.id}`}
              className="transition-colors hover:text-primary focus-visible:outline-primary"
            >
              {project.name}
            </Link>
          </h3>

          {project.description && (
            <p className="line-clamp-2 text-[13.5px] leading-relaxed text-ink-secondary">
              {project.description}
            </p>
          )}
        </div>

        {visibleTech.length > 0 && (
          <ul
            aria-label={`${project.name} technologies`}
            className="flex flex-wrap gap-1.5"
          >
            {visibleTech.map((tech) => (
              <li
                key={tech}
                className="rounded-md border border-border-subtle bg-canvas px-2 py-0.5 text-[11.5px] font-medium text-ink-secondary"
              >
                {tech}
              </li>
            ))}
            {hiddenTechCount > 0 && (
              <li className="rounded-md bg-canvas px-2 py-0.5 text-[11.5px] font-medium text-ink-muted">
                +{hiddenTechCount}
              </li>
            )}
          </ul>
        )}
      </div>

      <div className="mt-5 space-y-3">
        {progress.total > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[12px]">
              <span className="text-ink-muted">
                {progress.completed} of {progress.total} objectives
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
              label={`${project.name} objective completion`}
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3 text-[12px] text-ink-muted">
          {project.targetDate ? (
            <span className="inline-flex items-center gap-1.5">
              <Calendar size={13} strokeWidth={1.75} aria-hidden="true" />
              Target {formatShortDate(project.targetDate)}
            </span>
          ) : project.startDate ? (
            <span className="inline-flex items-center gap-1.5">
              <Calendar size={13} strokeWidth={1.75} aria-hidden="true" />
              Started {formatShortDate(project.startDate)}
            </span>
          ) : (
            <span>No dates set</span>
          )}

          <Link
            to={`/projects/${project.id}`}
            className="font-medium text-primary hover:underline"
          >
            Open project
          </Link>
        </div>
      </div>
    </article>
  )
}

export default ProjectCard
