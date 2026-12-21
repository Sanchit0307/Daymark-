import { Code2 } from 'lucide-react'
import PageContainer from '../../components/PageContainer.jsx'
import PlaceholderCard from '../../components/PlaceholderCard.jsx'

function CodeSnippetsPage() {
  return (
    <PageContainer
      section="Knowledge Vault"
      title="Code Snippets"
      description="Keep reusable patterns, commands, and small code solutions close at hand."
    >
      <PlaceholderCard
        icon={Code2}
        title="Snippet collection"
        message="Reusable code examples, shell commands, and implementation patterns will be stored here."
      />
    </PageContainer>
  )
}

export default CodeSnippetsPage
