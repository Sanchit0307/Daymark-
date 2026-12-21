import { Folder } from 'lucide-react'
import ProjectListWorkspace from '../../components/projects/ProjectListWorkspace.jsx'

function AllProjectsPage() {
  return (
    <ProjectListWorkspace
      scope="all"
      title="All Projects"
      description="View and manage every personal project across planning, active builds, completed work, and archives."
      emptyIcon={Folder}
      emptyTitle="No projects yet"
      emptyMessage="Create your first personal development project to track objectives, documentation, and linked notes or learning paths."
      allowCreate
      defaultStatus="planning"
    />
  )
}

export default AllProjectsPage
