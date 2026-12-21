import { FileText } from 'lucide-react'
import KnowledgeVaultWorkspace from '../../components/knowledge-vault/KnowledgeVaultWorkspace.jsx'

function AllNotesPage() {
  return (
    <KnowledgeVaultWorkspace
      title="All Notes"
      description="Browse, search, and organise notes, concepts, resources, and code snippets in one place."
      createButtonLabel="Create Note"
      mode="all"
      emptyIcon={FileText}
      emptyTitle="Your Knowledge Vault is empty"
      emptyMessage="Start capturing technical notes, core concepts, useful resources, or reusable code snippets."
      searchPlaceholder="Search title, content, tags, or code..."
    />
  )
}

export default AllNotesPage
