import { Layers } from 'lucide-react'
import PageContainer from '../../components/PageContainer.jsx'
import PlaceholderCard from '../../components/PlaceholderCard.jsx'

function TopicsPage() {
  return (
    <PageContainer
      section="Learning Hub"
      title="Topics"
      description="Track individual subjects you are studying, reviewing, or exploring next."
    >
      <PlaceholderCard
        icon={Layers}
        title="Study topics"
        message="Focused subject areas, review queues, and connected notes will live in this view."
      />
    </PageContainer>
  )
}

export default TopicsPage
