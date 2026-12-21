import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  Clock,
  Layers,
  Route,
  TrendingUp,
} from 'lucide-react'
import PageContainer from '../../components/PageContainer.jsx'
import StorageNoticeBanner from '../../components/knowledge-vault/StorageNoticeBanner.jsx'
import VaultEmptyState from '../../components/knowledge-vault/VaultEmptyState.jsx'
import LearningStatusBadge from '../../components/learning-hub/LearningStatusBadge.jsx'
import ProgressBar from '../../components/learning-hub/ProgressBar.jsx'
import { useLearningHub } from '../../hooks/useLearningHub.js'
import { formatShortDate } from '../../lib/date.js'

function ProgressStatCard({ label, value, icon: Icon, tone = 'primary' }) {
  const iconToneClass =
    tone === 'accent' ? 'text-accent bg-accent-soft/70' : 'text-primary bg-canvas'

  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-border bg-surface p-5">
      <div className="space-y-1">
        <p className="text-[13px] font-medium text-ink-secondary">{label}</p>
        <p className="text-2xl font-semibold tracking-tight text-ink tabular-nums">
          {value}
        </p>
      </div>
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle ${iconToneClass}`}
        aria-hidden="true"
      >
        <Icon size={18} strokeWidth={1.75} />
      </div>
    </div>
  )
}

function ProgressPage() {
  const { learningPaths, overallStats, storageNotice, dismissNotice } =
    useLearningHub()

  const hasPaths = overallStats.totalPaths > 0

  return (
    <PageContainer
      section="Learning Hub"
      title="Progress"
      description="Live completion metrics calculated directly from your stored learning paths and topics."
      actions={
        <Link
          to="/learning-hub/paths"
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-[13px] font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink"
        >
          Manage Learning Paths
        </Link>
      }
    >
      <div className="space-y-6">
        <StorageNoticeBanner
          message={storageNotice}
          onDismiss={dismissNotice}
        />

        {!hasPaths ? (
          <VaultEmptyState
            icon={TrendingUp}
            title="No learning progress yet"
            message="Create a learning path and add topics to see real completion percentages and activity summaries here."
          />
        ) : (
          <>
            {/* Summary stat cards */}
            <section
              aria-labelledby="progress-overview-heading"
              className="space-y-3"
            >
              <h2
                id="progress-overview-heading"
                className="text-[12px] font-medium tracking-wide text-ink-muted uppercase"
              >
                Summary
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <ProgressStatCard
                  label="Learning Paths"
                  value={overallStats.totalPaths}
                  icon={Route}
                />
                <ProgressStatCard
                  label="Total Topics"
                  value={overallStats.totalTopics}
                  icon={Layers}
                />
                <ProgressStatCard
                  label="Completed Topics"
                  value={overallStats.completedTopics}
                  icon={CheckCircle2}
                  tone="accent"
                />
                <ProgressStatCard
                  label="In Progress"
                  value={overallStats.inProgressTopics}
                  icon={Clock}
                />
              </div>
            </section>

            {/* Overall completion card */}
            <section
              aria-labelledby="overall-completion-heading"
              className="rounded-xl border border-border bg-surface p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="space-y-0.5">
                  <h2
                    id="overall-completion-heading"
                    className="text-[15px] font-semibold tracking-tight text-ink"
                  >
                    Overall Completion
                  </h2>
                  <p className="text-[13px] text-ink-secondary">
                    {overallStats.totalTopics === 0
                      ? 'Add topics to your learning paths to begin tracking completion.'
                      : `${overallStats.completedTopics} of ${overallStats.totalTopics} topics completed across ${overallStats.totalPaths} ${overallStats.totalPaths === 1 ? 'path' : 'paths'}.`}
                  </p>
                </div>

                <span
                  className={`text-2xl font-semibold tracking-tight tabular-nums ${
                    overallStats.overallPercentage === 100
                      ? 'text-accent'
                      : 'text-ink'
                  }`}
                >
                  {overallStats.overallPercentage}%
                </span>
              </div>

              <div className="mt-4">
                <ProgressBar
                  value={overallStats.overallPercentage}
                  label="Overall Learning Hub completion"
                  heightClass="h-2.5"
                />
              </div>
            </section>

            {/* Individual path breakdown & recently completed */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-start">
              {/* Individual learning path progress */}
              <section
                aria-labelledby="path-progress-heading"
                className="space-y-3"
              >
                <h2
                  id="path-progress-heading"
                  className="text-[15px] font-semibold tracking-tight text-ink"
                >
                  Learning Path Breakdown
                </h2>

                <div className="divide-y divide-border-subtle overflow-hidden rounded-xl border border-border bg-surface">
                  {learningPaths.map((path) => (
                    <Link
                      key={path.id}
                      to={`/learning-hub/paths/${path.id}`}
                      className="block space-y-2.5 p-4 transition-colors hover:bg-canvas"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[14px] font-semibold text-ink">
                          {path.title}
                        </span>
                        <LearningStatusBadge status={path.status} />
                      </div>

                      <div className="flex items-center justify-between text-[12.5px] text-ink-muted">
                        <span>
                          {path.progress.total === 0
                            ? 'No topics added yet'
                            : `${path.progress.completed} of ${path.progress.total} completed`}
                        </span>
                        <span className="font-medium text-ink-secondary tabular-nums">
                          {path.progress.percentage}%
                        </span>
                      </div>

                      <ProgressBar
                        value={path.progress.percentage}
                        label={`${path.title} progress`}
                      />
                    </Link>
                  ))}
                </div>
              </section>

              {/* Recently completed topics */}
              <section
                aria-labelledby="recently-completed-heading"
                className="space-y-3"
              >
                <h2
                  id="recently-completed-heading"
                  className="text-[15px] font-semibold tracking-tight text-ink"
                >
                  Recently Completed
                </h2>

                {overallStats.recentlyCompleted.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border bg-surface px-5 py-8 text-center">
                    <p className="text-[13.5px] font-medium text-ink">
                      No completed topics yet
                    </p>
                    <p className="mt-1 text-[13px] text-ink-muted">
                      Mark topics as completed to track your progress milestones
                      here.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-border-subtle overflow-hidden rounded-xl border border-border bg-surface">
                    {overallStats.recentlyCompleted.map((topic) => (
                      <Link
                        key={topic.id}
                        to={`/learning-hub/paths/${topic.learningPathId}`}
                        className="flex items-start gap-3 p-4 transition-colors hover:bg-canvas"
                      >
                        <CheckCircle2
                          size={16}
                          strokeWidth={2}
                          className="mt-0.5 shrink-0 text-accent"
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13.5px] font-medium text-ink">
                            {topic.title}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-ink-muted">
                            <span className="truncate text-primary">
                              {topic.learningPathTitle}
                            </span>
                            <span aria-hidden="true">&middot;</span>
                            <time dateTime={topic.updatedAt}>
                              {formatShortDate(topic.updatedAt)}
                            </time>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </div>
    </PageContainer>
  )
}

export default ProgressPage
