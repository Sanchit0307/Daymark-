import { Bookmark } from 'lucide-react'
import PageContainer from '../../components/PageContainer.jsx'
import PlaceholderCard from '../../components/PlaceholderCard.jsx'

function ResourcesPage() {
  return (
    <PageContainer
      section="Knowledge Vault"
      title="Resources"
      description="Collect articles, documentation links, talks, and reference material."
    >
      <PlaceholderCard
        icon={Bookmark}
        title="Saved resources"
        message="Bookmarked documentation, guides, and external reading material will be curated in this space."
      />
    </PageContainer>
  )
}

export default ResourcesPage
