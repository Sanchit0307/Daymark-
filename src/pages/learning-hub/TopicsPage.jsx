import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Layers, Plus, Search, X } from 'lucide-react'
import PageContainer from '../../components/PageContainer.jsx'
import StorageNoticeBanner from '../../components/knowledge-vault/StorageNoticeBanner.jsx'
import VaultEmptyState from '../../components/knowledge-vault/VaultEmptyState.jsx'
import TopicCard from '../../components/learning-hub/TopicCard.jsx'
import TopicFormDialog from '../../components/learning-hub/TopicFormDialog.jsx'
import TopicDetailDialog from '../../components/learning-hub/TopicDetailDialog.jsx'
import ConfirmDeleteDialog from '../../components/learning-hub/ConfirmDeleteDialog.jsx'
import { useLearningHub } from '../../hooks/useLearningHub.js'
import { useKnowledgeVault } from '../../hooks/useKnowledgeVault.js'
import { LEARNING_STATUSES } from '../../data/learningHubConstants.js'
import { filterTopics } from '../../lib/learningHubUtils.js'

function TopicsPage() {
  const {
    learningPaths,
    topics,
    pathTitleMap,
    storageNotice,
    createTopic,
    updateTopic,
    changeTopicStatus,
    deleteTopic,
    dismissNotice,
  } = useLearningHub()
  const { entries: vaultEntries } = useKnowledgeVault()

  const [search, setSearch] = useState('')
  const [selectedPathId, setSelectedPathId] = useState('all')
  const [selectedStatus, setSelectedStatus] = useState('all')

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingTopic, setEditingTopic] = useState(null)
  const [viewingTopicId, setViewingTopicId] = useState(null)
  const [deletingTopic, setDeletingTopic] = useState(null)

  const vaultEntriesMap = useMemo(
    () => new Map(vaultEntries.map((entry) => [entry.id, entry])),
    [vaultEntries],
  )

  const viewingTopic = useMemo(
    () =>
      viewingTopicId
        ? topics.find((topic) => topic.id === viewingTopicId) ?? null
        : null,
    [topics, viewingTopicId],
  )

  const filteredTopics = useMemo(
    () =>
      filterTopics(topics, {
        search,
        learningPathId: selectedPathId,
        status: selectedStatus,
        pathTitleMap,
      }),
    [topics, search, selectedPathId, selectedStatus, pathTitleMap],
  )

  const hasActiveFilters = Boolean(
    search.trim() || selectedPathId !== 'all' || selectedStatus !== 'all',
  )

  function handleClearFilters() {
    setSearch('')
    setSelectedPathId('all')
    setSelectedStatus('all')
  }

  function handleOpenCreate() {
    setEditingTopic(null)
    setIsFormOpen(true)
  }

  function handleOpenEdit(topic) {
    setViewingTopicId(null)
    setEditingTopic(topic)
    setIsFormOpen(true)
  }

  function handleSubmitForm(draft) {
    if (editingTopic) {
      return updateTopic(editingTopic.id, draft)
    }
    return createTopic(draft.learningPathId, draft)
  }

  function handleRequestDelete(topic) {
    setViewingTopicId(null)
    setDeletingTopic(topic)
  }

  async function handleConfirmDelete() {
    if (!deletingTopic) return
    const result = await deleteTopic(deletingTopic.id)
    if (!result || result.ok) {
      setDeletingTopic(null)
    }
  }

  function countValidLinkedNotes(topic) {
    return (topic.relatedNoteIds ?? []).filter((id) => vaultEntriesMap.has(id))
      .length
  }

  return (
    <PageContainer
      section="Learning Hub"
      title="Topics"
      description="Browse and manage individual study topics across all of your learning paths."
      actions={
        learningPaths.length > 0 ? (
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-[13.5px] font-medium text-white transition-colors hover:bg-primary-hover"
          >
            <Plus size={16} strokeWidth={2} aria-hidden="true" />
            Add Topic
          </button>
        ) : (
          <Link
            to="/learning-hub/paths"
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-[13.5px] font-medium text-white transition-colors hover:bg-primary-hover"
          >
            Create Learning Path
          </Link>
        )
      }
    >
      <div className="space-y-6">
        <StorageNoticeBanner
          message={storageNotice}
          onDismiss={dismissNotice}
        />

        {(topics.length > 0 || hasActiveFilters) && (
          <div className="space-y-3">
            <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
              <div className="relative flex-1">
                <Search
                  size={15}
                  strokeWidth={1.75}
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search topics or learning path names..."
                  aria-label="Search topics or learning path names"
                  className="w-full rounded-lg border border-border bg-surface py-2 pr-9 pl-9 text-[13.5px] text-ink placeholder:text-ink-muted focus:border-primary focus:ring-1 focus:ring-primary/20 focus:outline-none"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-ink-muted hover:bg-surface-hover hover:text-ink"
                    aria-label="Clear search"
                  >
                    <X size={14} strokeWidth={2} />
                  </button>
                )}
              </div>

              <label htmlFor="topics-path-filter" className="sr-only">
                Filter by learning path
              </label>
              <select
                id="topics-path-filter"
                value={selectedPathId}
                onChange={(event) => setSelectedPathId(event.target.value)}
                className="cursor-pointer rounded-lg border border-border bg-surface px-3 py-2 text-[13.5px] text-ink focus:border-primary focus:ring-1 focus:ring-primary/20 focus:outline-none"
              >
                <option value="all">All learning paths</option>
                {learningPaths.map((path) => (
                  <option key={path.id} value={path.id}>
                    {path.title}
                  </option>
                ))}
              </select>

              <label htmlFor="topics-status-filter" className="sr-only">
                Filter by status
              </label>
              <select
                id="topics-status-filter"
                value={selectedStatus}
                onChange={(event) => setSelectedStatus(event.target.value)}
                className="cursor-pointer rounded-lg border border-border bg-surface px-3 py-2 text-[13.5px] text-ink focus:border-primary focus:ring-1 focus:ring-primary/20 focus:outline-none"
              >
                <option value="all">All statuses</option>
                {LEARNING_STATUSES.map((status) => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-[13px] font-medium text-ink-secondary hover:bg-surface-hover hover:text-ink"
                >
                  <X size={14} strokeWidth={2} aria-hidden="true" />
                  Clear filters
                </button>
              )}
            </div>

            <p className="text-[12.5px] text-ink-muted">
              Showing{' '}
              <span className="font-medium text-ink-secondary tabular-nums">
                {filteredTopics.length}
              </span>{' '}
              {filteredTopics.length === 1 ? 'topic' : 'topics'}
            </p>
          </div>
        )}

        {filteredTopics.length > 0 ? (
          <div className="space-y-3">
            {filteredTopics.map((topic) => (
              <TopicCard
                key={topic.id}
                topic={topic}
                parentPathTitle={
                  pathTitleMap.get(topic.learningPathId) ?? 'Unknown path'
                }
                linkedNotesCount={countValidLinkedNotes(topic)}
                onView={(selected) => setViewingTopicId(selected.id)}
                onStatusChange={changeTopicStatus}
                onEdit={handleOpenEdit}
                onDelete={handleRequestDelete}
              />
            ))}
          </div>
        ) : learningPaths.length === 0 ? (
          <VaultEmptyState
            icon={Layers}
            title="Create a learning path first"
            message="Topics belong to a learning path. Create a roadmap in Learning Paths to start adding topics."
          />
        ) : topics.length === 0 ? (
          <VaultEmptyState
            icon={Layers}
            title="No topics added yet"
            message="Add study topics to any learning path to track status and link Knowledge Vault notes."
            actionLabel="Add Topic"
            onAction={handleOpenCreate}
          />
        ) : (
          <VaultEmptyState
            icon={Layers}
            title="No matching topics"
            message="Try adjusting your search query or clearing active filters."
            actionLabel="Clear filters"
            onAction={handleClearFilters}
          />
        )}
      </div>

      {isFormOpen && (
        <TopicFormDialog
          key={editingTopic ? `edit-topic-${editingTopic.id}` : 'new-topic'}
          isOpen={isFormOpen}
          onClose={() => {
            setIsFormOpen(false)
            setEditingTopic(null)
          }}
          onSubmit={handleSubmitForm}
          initialTopic={editingTopic}
          learningPaths={learningPaths}
          defaultPathId={
            selectedPathId !== 'all'
              ? selectedPathId
              : learningPaths[0]?.id ?? ''
          }
          vaultEntries={vaultEntries}
        />
      )}

      <TopicDetailDialog
        topic={viewingTopic}
        parentPathTitle={
          viewingTopic
            ? pathTitleMap.get(viewingTopic.learningPathId) ?? 'Unknown path'
            : null
        }
        vaultEntriesMap={vaultEntriesMap}
        onClose={() => setViewingTopicId(null)}
        onStatusChange={changeTopicStatus}
        onEdit={handleOpenEdit}
        onDelete={handleRequestDelete}
      />

      <ConfirmDeleteDialog
        isOpen={Boolean(deletingTopic)}
        title="Delete topic"
        itemName={deletingTopic?.title}
        description="Your linked Knowledge Vault entries will not be deleted."
        onCancel={() => setDeletingTopic(null)}
        onConfirm={handleConfirmDelete}
      />
    </PageContainer>
  )
}

export default TopicsPage
