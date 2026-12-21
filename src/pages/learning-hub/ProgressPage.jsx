import { TrendingUp } from 'lucide-react'
import PageContainer from '../../components/PageContainer.jsx'
import PlaceholderCard from '../../components/PlaceholderCard.jsx'

function ProgressPage() {
  return (
    <PageContainer
      section="Learning Hub"
      title="Progress"
      description="Review consistency, completed milestones, and ongoing learning momentum."
    >
      <PlaceholderCard
        icon={TrendingUp}
        title="Learning progress"
        message="Completion logs, review cadence, and steady learning summaries will be displayed here."
      />
    </PageContainer>
  )
}

export default ProgressPage
