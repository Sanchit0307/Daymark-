import { FolderDot } from 'lucide-react'
import PageContainer from '../../components/PageContainer.jsx'
import PlaceholderCard from '../../components/PlaceholderCard.jsx'

function ActiveProjectsPage() {
  return (
    <PageContainer
      section="Projects"
      title="Active Projects"
      description="Stay focused on projects currently in progress and their next concrete steps."
    >
      <PlaceholderCard
        icon={FolderDot}
        title="In-progress work"
        message="Active builds, current milestones, and linked notes for ongoing projects will be tracked here."
      />
    </PageContainer>
  )
}

export default ActiveProjectsPage
