import { Lightbulb } from 'lucide-react'
import KnowledgeVaultWorkspace from '../../components/knowledge-vault/KnowledgeVaultWorkspace.jsx'

function ConceptsPage() {
  return (
    <KnowledgeVaultWorkspace
      title="Concepts"
      description="Distil core ideas, architecture patterns, and foundational theory."
      createButtonLabel="Create Concept"
      mode="concept"
      emptyIcon={Lightbulb}
      emptyTitle="No concepts saved yet"
      emptyMessage="Document evergreen mental models, design principles, and technical concepts with optional related topics."
      searchPlaceholder="Search concepts, content, topics, or tags..."
    />
  )
}

export default ConceptsPage
