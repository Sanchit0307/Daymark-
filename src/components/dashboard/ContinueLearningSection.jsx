import { Link } from 'react-router-dom'
import SectionHeader from './SectionHeader.jsx'

function ContinueLearningSection({ paths }) {
  return (
    <section aria-labelledby="continue-learning-heading" className="space-y-3.5">
      <SectionHeader
        id="continue-learning-heading"
        title="Continue Learning"
        meta={`${paths.length} active`}
        linkTo="/learning-hub/paths"
        linkLabel="View all"
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {paths.map((path) => {
          const progress = Math.round(
            (path.completedTopics / path.totalTopics) * 100,
          )

          return (
            <Link
              key={path.id}
              to={path.href}
              className="group flex flex-col justify-between rounded-xl border border-border bg-surface p-5 transition-colors hover:border-primary/30"
            >
              <div className="space-y-1.5">
                <h3 className="text-[14.5px] font-semibold tracking-tight text-ink group-hover:text-primary">
                  {path.name}
                </h3>
                <p className="text-[13px] leading-relaxed text-ink-secondary">
                  {path.description}
                </p>
              </div>

              <div className="mt-5 space-y-2">
                <div className="flex items-center justify-between text-[12.5px]">
                  <span className="text-ink-muted">
                    {path.completedTopics} of {path.totalTopics} topics
                  </span>
                  <span className="font-medium text-accent tabular-nums">
                    {progress}%
                  </span>
                </div>

                <div
                  className="h-1.5 w-full overflow-hidden rounded-full bg-border-subtle"
                  role="progressbar"
                  aria-valuenow={progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${path.name} progress`}
                >
                  <div
                    className="h-full rounded-full bg-accent transition-[width] duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

export default ContinueLearningSection
