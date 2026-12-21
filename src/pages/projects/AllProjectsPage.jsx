import { Folder } from 'lucide-react'
import PageContainer from '../../components/PageContainer.jsx'
import PlaceholderCard from '../../components/PlaceholderCard.jsx'

function AllProjectsPage() {
  return (
    <PageContainer
      section="Projects"
      title="All Projects"
      description="View every personal project across active work, experiments, and archives."
    >
      <PlaceholderCard
        icon={Folder}
        title="Project directory"
        message="An overview of all personal repositories, builds, and learning projects will appear here."
      />
    </PageContainer>
  )
}

export default AllProjectsPage
