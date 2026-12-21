import { Settings } from 'lucide-react'
import PageContainer from '../components/PageContainer.jsx'
import PlaceholderCard from '../components/PlaceholderCard.jsx'

function SettingsPage() {
  return (
    <PageContainer
      title="Settings"
      description="Manage workspace preferences, appearance, and local configuration."
    >
      <PlaceholderCard
        icon={Settings}
        title="Workspace preferences"
        message="Configuration options for display preferences, editor defaults, and data management will live here."
      />
    </PageContainer>
  )
}

export default SettingsPage
