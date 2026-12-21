import { Link } from 'react-router-dom'
import { FolderDot } from 'lucide-react'
import SectionHeader from './SectionHeader.jsx'
import ProjectStatusBadge from '../projects/ProjectStatusBadge.jsx'
import ProgressBar from '../learning-hub/ProgressBar.jsx'

function ActiveProjectsSection({ projects, totalActiveCount }) {
  return (
    <section aria-labelledby="active-projects-heading" className="space-y-3.5">
      <SectionHeader
        id="active-projects-heading"
        title="Active Projects"
        meta={totalActiveCount > 0 ? `${totalActiveCount} active` : undefined}
        linkTo="/projects/active"
        linkLabel="View all"
      />

      {projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface px-6 py-9 text-center">
          <div
            className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-canvas text-primary"
            aria-hidden="true"
          >
            <FolderDot size={18} strokeWidth={1.75} />
          </div>
          <p className="text-[14px] font-medium text-ink">
            No active projects
          </p>
          <p className="mt-1 max-w-sm text-[13px] text-ink-muted">
            Projects with a planning or in-progress status will appear here.
          </p>
          <Link
            to="/projects/active"
            state={{ openCreate: true }}
            className="mt-3.5 inline-flex items-center rounded-lg border border-border bg-canvas px-3 py-1.5 text-[12.5px] font-medium text-ink transition-colors hover:border-primary/30 hover:text-primary"
          >
            Create Project
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {projects.map((project) => {
            const visibleTech = (project.technologies ?? []).slice(0, 4)
            const hiddenTechCount =
              (project.technologies ?? []).length - visibleTech.length
            const { objectiveProgress } = project

            return (
              <Link
                key={project.id}
                to={`/projects/${project.id}`}
                className="group block rounded-xl border border-border bg-surface p-4.5 transition-colors hover:border-primary/30"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="text-[14.5px] font-semibold tracking-tight text-ink group-hover:text-primary">
                    {project.name}
                  </h3>
                  <ProjectStatusBadge status={project.status} />
                </div>

                {project.description && (
                  <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-ink-secondary">
                    {project.description}
                  </p>
                )}

                {visibleTech.length > 0 && (
                  <ul
                    aria-label={`${project.name} technologies`}
                    className="mt-3 flex flex-wrap gap-1.5"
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

                {objectiveProgress && objectiveProgress.total > 0 && (
                  <div className="mt-3.5 space-y-1.5 border-t border-border-subtle pt-3">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-ink-muted">
                        {objectiveProgress.completed} of{' '}
                        {objectiveProgress.total} objectives
                      </span>
                      <span
                        className={`font-medium tabular-nums ${
                          objectiveProgress.percentage === 100
                            ? 'text-accent'
                            : 'text-ink-secondary'
                        }`}
                      >
                        {objectiveProgress.percentage}%
                      </span>
                    </div>
                    <ProgressBar
                      value={objectiveProgress.percentage}
                      label={`${project.name} objective progress`}
                    />
                  </div>
                )}
              </Link>
            )
          })}
        </div>
      )}
    </section>
  )
}

export default ActiveProjectsSection
