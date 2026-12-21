import { Route } from 'lucide-react'
import PageContainer from '../../components/PageContainer.jsx'
import PlaceholderCard from '../../components/PlaceholderCard.jsx'

function LearningPathsPage() {
  return (
    <PageContainer
      section="Learning Hub"
      title="Learning Paths"
      description="Structure long-term study roadmaps across skills and technologies."
    >
      <PlaceholderCard
        icon={Route}
        title="Structured roadmaps"
        message="Guided multi-step learning sequences and milestone breakdowns will be organised here."
      />
    </PageContainer>
  )
}

export default LearningPathsPage
