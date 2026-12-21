import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Info, Plus, X } from 'lucide-react'
import PageContainer from '../components/PageContainer.jsx'
import StatCard from '../components/dashboard/StatCard.jsx'
import ContinueLearningSection from '../components/dashboard/ContinueLearningSection.jsx'
import ActiveProjectsSection from '../components/dashboard/ActiveProjectsSection.jsx'
import RecentNotesSection from '../components/dashboard/RecentNotesSection.jsx'
import QuickActionsSection from '../components/dashboard/QuickActionsSection.jsx'
import {
  DASHBOARD_QUICK_ACTIONS,
  SAMPLE_ACTIVE_PROJECTS,
  SAMPLE_LEARNING_PATHS,
  SAMPLE_OVERVIEW_STATS,
  SAMPLE_RECENT_NOTES,
} from '../data/dashboardMockData.js'
import { formatFullDate, getTimeGreeting } from '../lib/date.js'

function DashboardPage() {
  const [notice, setNotice] = useState(null)
  const now = new Date()
  const greeting = getTimeGreeting(now)
  const currentDate = formatFullDate(now)
  const createNoteAction = DASHBOARD_QUICK_ACTIONS[0]

  function handleComingSoonAction(action) {
    setNotice({
      title: `${action.label} — coming soon`,
      message:
        'Creation workflows are not implemented yet. You can explore the existing section while this feature is in progress.',
      targetPath: action.targetPath,
      targetLabel: action.targetLabel,
    })
  }

  return (
    <PageContainer
      section={currentDate}
      title={greeting}
      description="Here is a snapshot of your notes, learning paths, and active projects."
      actions={
        <button
          type="button"
          onClick={() => handleComingSoonAction(createNoteAction)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-[13.5px] font-medium text-white transition-colors hover:bg-primary-hover"
        >
          <Plus size={16} strokeWidth={2} aria-hidden="true" />
          Create Note
        </button>
      }
    >
      <div className="space-y-8">
        {notice && (
          <div
            role="status"
            aria-live="polite"
            className="flex flex-col gap-3 rounded-xl border border-primary/20 bg-primary-soft px-4 py-3 text-[13px] text-ink sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5">
              <Info
                size={16}
                strokeWidth={1.75}
                className="mt-0.5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <p className="leading-relaxed">
                <span className="font-semibold text-primary">
                  {notice.title}.
                </span>{' '}
                <span className="text-ink-secondary">{notice.message}</span>
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-3 pl-6 sm:pl-0">
              <Link
                to={notice.targetPath}
                className="font-medium whitespace-nowrap text-primary underline underline-offset-2 hover:text-primary-hover"
              >
                {notice.targetLabel}
              </Link>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="flex h-7 w-7 items-center justify-center rounded-md text-ink-secondary hover:bg-surface/70 hover:text-ink"
                aria-label="Dismiss notification"
              >
                <X size={15} strokeWidth={2} />
              </button>
            </div>
          </div>
        )}

        {/* Overview Statistics */}
        <section aria-labelledby="overview-stats-heading" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="overview-stats-heading"
              className="text-[12px] font-medium tracking-wide text-ink-muted uppercase"
            >
              Workspace Overview
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11.5px] font-medium text-ink-muted">
              <span
                className="h-1.5 w-1.5 rounded-full bg-accent"
                aria-hidden="true"
              />
              Sample data preview
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {SAMPLE_OVERVIEW_STATS.map((stat) => (
              <StatCard key={stat.id} stat={stat} />
            ))}
          </div>
        </section>

        {/* Continue Learning */}
        <ContinueLearningSection paths={SAMPLE_LEARNING_PATHS} />

        {/* Active Projects & Recent Notes */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start">
          <ActiveProjectsSection projects={SAMPLE_ACTIVE_PROJECTS} />
          <RecentNotesSection notes={SAMPLE_RECENT_NOTES} />
        </div>

        {/* Quick Actions */}
        <QuickActionsSection
          actions={DASHBOARD_QUICK_ACTIONS}
          onAction={handleComingSoonAction}
        />
      </div>
    </PageContainer>
  )
}

export default DashboardPage
