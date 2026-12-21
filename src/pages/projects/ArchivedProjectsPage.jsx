import { Archive } from 'lucide-react'
import ProjectListWorkspace from '../../components/projects/ProjectListWorkspace.jsx'

function ArchivedProjectsPage() {
  return (
    <ProjectListWorkspace
      scope="archived"
      title="Archived Projects"
      description="Reference retired or paused projects. Restore them to active work or permanently delete them."
      emptyIcon={Archive}
      emptyTitle="No archived projects"
      emptyMessage="Projects you archive will appear here, separate from completed projects."
      allowCreate={false}
    />
  )
}

export default ArchivedProjectsPage
