import { FileText } from 'lucide-react'
import PageContainer from '../../components/PageContainer.jsx'
import PlaceholderCard from '../../components/PlaceholderCard.jsx'

function AllNotesPage() {
  return (
    <PageContainer
      section="Knowledge Vault"
      title="All Notes"
      description="Browse and organise your personal technical notes and references."
    >
      <PlaceholderCard
        icon={FileText}
        title="Notes library"
        message="Your searchable collection of development and learning notes will appear here."
      />
    </PageContainer>
  )
}

export default AllNotesPage
