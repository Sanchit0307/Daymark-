import { Code2 } from 'lucide-react'
import KnowledgeVaultWorkspace from '../../components/knowledge-vault/KnowledgeVaultWorkspace.jsx'

function CodeSnippetsPage() {
  return (
    <KnowledgeVaultWorkspace
      title="Code Snippets"
      description="Keep reusable patterns, commands, and small code solutions close at hand."
      createButtonLabel="Create Snippet"
      mode="snippet"
      emptyIcon={Code2}
      emptyTitle="No code snippets saved yet"
      emptyMessage="Store frequently used code patterns, utilities, and shell commands in a readable monospace library."
      searchPlaceholder="Search snippet titles, code, descriptions, or tags..."
    />
  )
}

export default CodeSnippetsPage
