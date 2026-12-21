import { Bookmark } from 'lucide-react'
import KnowledgeVaultWorkspace from '../../components/knowledge-vault/KnowledgeVaultWorkspace.jsx'

function ResourcesPage() {
  return (
    <KnowledgeVaultWorkspace
      title="Resources"
      description="Collect articles, documentation links, tutorials, talks, and reference material."
      createButtonLabel="Add Resource"
      mode="resource"
      emptyIcon={Bookmark}
      emptyTitle="No resources saved yet"
      emptyMessage="Save validated documentation links, articles, tutorials, and videos for quick reference."
      searchPlaceholder="Search resource titles, URLs, descriptions, or tags..."
    />
  )
}

export default ResourcesPage
