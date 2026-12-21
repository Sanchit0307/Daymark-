import { Lightbulb } from 'lucide-react'
import PageContainer from '../../components/PageContainer.jsx'
import PlaceholderCard from '../../components/PlaceholderCard.jsx'

function ConceptsPage() {
  return (
    <PageContainer
      section="Knowledge Vault"
      title="Concepts"
      description="Distil core ideas, architecture patterns, and foundational theory."
    >
      <PlaceholderCard
        icon={Lightbulb}
        title="Concept notes"
        message="Evergreen explanations of programming principles and technical mental models will be managed here."
      />
    </PageContainer>
  )
}

export default ConceptsPage
