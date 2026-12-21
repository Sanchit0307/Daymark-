import { Link } from 'react-router-dom'
import { Route } from 'lucide-react'
import SectionHeader from './SectionHeader.jsx'
import LearningStatusBadge from '../learning-hub/LearningStatusBadge.jsx'
import ProgressBar from '../learning-hub/ProgressBar.jsx'

function ContinueLearningSection({ paths, totalActiveCount }) {
  return (
    <section aria-labelledby="continue-learning-heading" className="space-y-3.5">
      <SectionHeader
        id="continue-learning-heading"
        title="Continue Learning"
        meta={totalActiveCount > 0 ? `${totalActiveCount} active` : undefined}
        linkTo="/learning-hub/paths"
        linkLabel="View all"
      />

      {paths.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface px-6 py-9 text-center">
          <div
            className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-canvas text-primary"
            aria-hidden="true"
          >
            <Route size={18} strokeWidth={1.75} />
          </div>
          <p className="text-[14px] font-medium text-ink">
            No active learning paths
          </p>
          <p className="mt-1 max-w-sm text-[13px] text-ink-muted">
            Create a learning path to organise topics and track your completion
            progress here.
          </p>
          <Link
            to="/learning-hub/paths"
            state={{ openCreate: true }}
            className="mt-3.5 inline-flex items-center rounded-lg border border-border bg-canvas px-3 py-1.5 text-[12.5px] font-medium text-ink transition-colors hover:border-primary/30 hover:text-primary"
          >
            Create Learning Path
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {paths.map((path) => (
            <Link
              key={path.id}
              to={`/learning-hub/paths/${path.id}`}
              className="group flex flex-col justify-between rounded-xl border border-border bg-surface p-5 transition-colors hover:border-primary/30"
            >
              <div className="space-y-2.5">
                <LearningStatusBadge status={path.status} />
                <div className="space-y-1">
                  <h3 className="text-[14.5px] font-semibold tracking-tight text-ink group-hover:text-primary">
                    {path.title}
                  </h3>
                  {path.description && (
                    <p className="line-clamp-2 text-[13px] leading-relaxed text-ink-secondary">
                      {path.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-5 space-y-2">
                <div className="flex items-center justify-between text-[12.5px]">
                  <span className="text-ink-muted">
                    {path.progress.total === 0
                      ? 'No topics yet'
                      : `${path.progress.completed} of ${path.progress.total} topics`}
                  </span>
                  <span
                    className={`font-medium tabular-nums ${
                      path.progress.percentage === 100
                        ? 'text-accent'
                        : 'text-ink-secondary'
                    }`}
                  >
                    {path.progress.percentage}%
                  </span>
                </div>

                <ProgressBar
                  value={path.progress.percentage}
                  label={`${path.title} progress`}
                />
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  )
}

export default ContinueLearningSection
