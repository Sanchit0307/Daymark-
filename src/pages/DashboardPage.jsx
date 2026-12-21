import { LayoutDashboard } from 'lucide-react'
import PageContainer from '../components/PageContainer.jsx'
import PlaceholderCard from '../components/PlaceholderCard.jsx'

function DashboardPage() {
  return (
    <PageContainer
      title="Dashboard"
      description="Your central overview for daily focus, active learning, and ongoing projects."
    >
      <PlaceholderCard
        icon={LayoutDashboard}
        title="Workspace overview"
        message="This area is reserved for your personal summary, recent notes, active topics, and project highlights."
      />
    </PageContainer>
  )
}

export default DashboardPage
