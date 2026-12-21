import { Archive } from 'lucide-react'
import PageContainer from '../../components/PageContainer.jsx'
import PlaceholderCard from '../../components/PlaceholderCard.jsx'

function ArchivedProjectsPage() {
  return (
    <PageContainer
      section="Projects"
      title="Archived Projects"
      description="Reference completed, paused, or retired projects and their takeaways."
    >
      <PlaceholderCard
        icon={Archive}
        title="Project archive"
        message="Past projects and retrospective notes will remain easy to browse here without cluttering active work."
      />
    </PageContainer>
  )
}

export default ArchivedProjectsPage
