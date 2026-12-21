import { FolderDot } from 'lucide-react'
import ProjectListWorkspace from '../../components/projects/ProjectListWorkspace.jsx'

function ActiveProjectsPage() {
  return (
    <ProjectListWorkspace
      scope="active"
      title="Active Projects"
      description="Stay focused on projects currently in planning or in progress."
      emptyIcon={FolderDot}
      emptyTitle="No active projects"
      emptyMessage="Projects with a planning or in-progress status appear here. Completed projects remain in All Projects."
      allowCreate
      defaultStatus="in-progress"
    />
  )
}

export default ActiveProjectsPage
