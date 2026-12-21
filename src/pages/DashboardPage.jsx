import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import PageContainer from '../components/PageContainer.jsx'
import StorageNoticeBanner from '../components/knowledge-vault/StorageNoticeBanner.jsx'
import StatCard from '../components/dashboard/StatCard.jsx'
import ContinueLearningSection from '../components/dashboard/ContinueLearningSection.jsx'
import ActiveProjectsSection from '../components/dashboard/ActiveProjectsSection.jsx'
import RecentNotesSection from '../components/dashboard/RecentNotesSection.jsx'
import QuickActionsSection from '../components/dashboard/QuickActionsSection.jsx'
import { useKnowledgeVault } from '../hooks/useKnowledgeVault.js'
import { useLearningHub } from '../hooks/useLearningHub.js'
import { useProjects } from '../hooks/useProjects.js'
import {
  DASHBOARD_QUICK_ACTIONS,
  getDashboardSummary,
} from '../lib/dashboardUtils.js'
import { formatFullDate, getTimeGreeting } from '../lib/date.js'

function DashboardPage() {
  const {
    entries,
    storageNotice: vaultNotice,
    dismissNotice: dismissVaultNotice,
  } = useKnowledgeVault()
  const {
    learningPaths,
    storageNotice: learningNotice,
    dismissNotice: dismissLearningNotice,
  } = useLearningHub()
  const {
    projects,
    storageNotice: projectsNotice,
    dismissNotice: dismissProjectsNotice,
  } = useProjects()

  const summary = useMemo(
    () => getDashboardSummary({ entries, learningPaths, projects }),
    [entries, learningPaths, projects],
  )

  const now = new Date()
  const greeting = getTimeGreeting(now)
  const currentDate = formatFullDate(now)

  const notices = [
    { id: 'vault', message: vaultNotice, onDismiss: dismissVaultNotice },
    { id: 'learning', message: learningNotice, onDismiss: dismissLearningNotice },
    { id: 'projects', message: projectsNotice, onDismiss: dismissProjectsNotice },
  ].filter((item) => item.message)

  return (
    <PageContainer
      section={currentDate}
      title={greeting}
      description="Here is a snapshot of your notes, learning paths, and active projects."
      actions={
        <Link
          to="/knowledge-vault/notes"
          state={{ openCreate: true }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-[13.5px] font-medium text-white transition-colors hover:bg-primary-hover"
        >
          <Plus size={16} strokeWidth={2} aria-hidden="true" />
          Create Note
        </Link>
      }
    >
      <div className="space-y-8">
        {notices.map((notice) => (
          <StorageNoticeBanner
            key={notice.id}
            message={notice.message}
            onDismiss={notice.onDismiss}
          />
        ))}

        {/* Overview Statistics */}
        <section aria-labelledby="overview-stats-heading" className="space-y-3">
          <h2
            id="overview-stats-heading"
            className="text-[12px] font-medium tracking-wide text-ink-muted uppercase"
          >
            Workspace Overview
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {summary.stats.map((stat) => (
              <StatCard key={stat.id} stat={stat} />
            ))}
          </div>
        </section>

        {/* Continue Learning */}
        <ContinueLearningSection
          paths={summary.featuredLearningPaths}
          totalActiveCount={summary.totalActiveLearningPaths}
        />

        {/* Active Projects & Recent Notes */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start">
          <ActiveProjectsSection
            projects={summary.featuredProjects}
            totalActiveCount={summary.totalActiveProjects}
          />
          <RecentNotesSection notes={summary.recentNotes} />
        </div>

        {/* Quick Actions */}
        <QuickActionsSection actions={DASHBOARD_QUICK_ACTIONS} />
      </div>
    </PageContainer>
  )
}

export default DashboardPage
