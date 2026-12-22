import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Calendar,
  Layers,
  Pencil,
  Plus,
  Target,
  Trash2,
} from 'lucide-react'
import PageContainer from '../../components/PageContainer.jsx'
import StorageNoticeBanner from '../../components/knowledge-vault/StorageNoticeBanner.jsx'
import VaultEmptyState from '../../components/knowledge-vault/VaultEmptyState.jsx'
import LearningStatusBadge from '../../components/learning-hub/LearningStatusBadge.jsx'
import ProgressBar from '../../components/learning-hub/ProgressBar.jsx'
import LearningPathFormDialog from '../../components/learning-hub/LearningPathFormDialog.jsx'
import TopicCard from '../../components/learning-hub/TopicCard.jsx'
import TopicFormDialog from '../../components/learning-hub/TopicFormDialog.jsx'
import TopicDetailDialog from '../../components/learning-hub/TopicDetailDialog.jsx'
import ConfirmDeleteDialog from '../../components/learning-hub/ConfirmDeleteDialog.jsx'
import { useLearningHub } from '../../hooks/useLearningHub.js'
import { useKnowledgeVault } from '../../hooks/useKnowledgeVault.js'
import { formatShortDate } from '../../lib/date.js'

function LearningPathDetailPage() {
  const { pathId } = useParams()
  const navigate = useNavigate()
  const {
    learningPaths,
    topics,
    isLoading,
    storageNotice,
    updateLearningPath,
    deleteLearningPath,
    createTopic,
    updateTopic,
    changeTopicStatus,
    reorderTopic,
    deleteTopic,
    dismissNotice,
  } = useLearningHub()
  const { entries: vaultEntries } = useKnowledgeVault()

  const [isEditPathOpen, setIsEditPathOpen] = useState(false)
  const [isDeletePathOpen, setIsDeletePathOpen] = useState(false)
  const [isTopicFormOpen, setIsTopicFormOpen] = useState(false)
  const [editingTopic, setEditingTopic] = useState(null)
  const [viewingTopicId, setViewingTopicId] = useState(null)
  const [deletingTopic, setDeletingTopic] = useState(null)

  const vaultEntriesMap = useMemo(
    () => new Map(vaultEntries.map((entry) => [entry.id, entry])),
    [vaultEntries],
  )

  const learningPath = useMemo(
    () => learningPaths.find((item) => item.id === pathId) ?? null,
    [learningPaths, pathId],
  )

  const viewingTopic = useMemo(
    () =>
      viewingTopicId
        ? topics.find((topic) => topic.id === viewingTopicId) ?? null
        : null,
    [topics, viewingTopicId],
  )

  if (isLoading) {
    return (
      <PageContainer
        section="Learning Hub"
        title="Loading learning path..."
        description="Fetching your topics and progress."
      >
        <div className="rounded-xl border border-border bg-surface px-6 py-8 text-[14px] text-ink-secondary">
          Loading...
        </div>
      </PageContainer>
    )
  }

  if (!learningPath) {
    return (
      <PageContainer
        section="Learning Hub"
        title="Learning path not found"
        description="This learning path may have been deleted or does not exist."
      >
        <section className="rounded-xl border border-border bg-surface px-6 py-8">
          <p className="text-[14px] text-ink-secondary">
            Return to Learning Paths to view or create a roadmap.
          </p>
          <Link
            to="/learning-hub/paths"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2 text-[13.5px] font-medium text-white transition-colors hover:bg-primary-hover"
          >
            <ArrowLeft size={15} strokeWidth={2} aria-hidden="true" />
            Back to Learning Paths
          </Link>
        </section>
      </PageContainer>
    )
  }

  const { progress, topics: pathTopics } = learningPath

  async function handleConfirmDeletePath() {
    const result = await deleteLearningPath(learningPath.id)
    setIsDeletePathOpen(false)
    if (result && result.ok) {
      navigate('/learning-hub/paths')
    }
  }

  function handleOpenAddTopic() {
    setEditingTopic(null)
    setIsTopicFormOpen(true)
  }

  function handleOpenEditTopic(topic) {
    setViewingTopicId(null)
    setEditingTopic(topic)
    setIsTopicFormOpen(true)
  }

  function handleSubmitTopic(draft) {
    if (editingTopic) {
      return updateTopic(editingTopic.id, draft)
    }
    return createTopic(learningPath.id, draft)
  }

  function handleRequestDeleteTopic(topic) {
    setViewingTopicId(null)
    setDeletingTopic(topic)
  }

  async function handleConfirmDeleteTopic() {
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
      section="Learning Hub · Learning Paths"
      title={learningPath.title}
      description={
        learningPath.description ||
        'Organise topics, track status, and link relevant Knowledge Vault entries.'
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsEditPathOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-[13px] font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink"
          >
            <Pencil size={14} strokeWidth={1.75} aria-hidden="true" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => setIsDeletePathOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-danger-border bg-surface px-3 py-2 text-[13px] font-medium text-danger transition-colors hover:bg-danger-soft"
          >
            <Trash2 size={14} strokeWidth={1.75} aria-hidden="true" />
            Delete
          </button>
          <button
            type="button"
            onClick={handleOpenAddTopic}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-[13px] font-medium text-white transition-colors hover:bg-primary-hover"
          >
            <Plus size={15} strokeWidth={2} aria-hidden="true" />
            Add Topic
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        <Link
          to="/learning-hub/paths"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-secondary transition-colors hover:text-primary"
        >
          <ArrowLeft size={14} strokeWidth={2} aria-hidden="true" />
          All Learning Paths
        </Link>

        <StorageNoticeBanner
          message={storageNotice}
          onDismiss={dismissNotice}
        />

        {/* Path summary & progress card */}
        <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-center">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <LearningStatusBadge status={learningPath.status} />
                {learningPath.targetDate && (
                  <span className="inline-flex items-center gap-1.5 text-[12.5px] text-ink-muted">
                    <Calendar size={13.5} strokeWidth={1.75} aria-hidden="true" />
                    Target {formatShortDate(learningPath.targetDate)}
                  </span>
                )}
              </div>

              {learningPath.goal && (
                <div className="flex items-start gap-2 rounded-lg border border-border-subtle bg-canvas px-3.5 py-2.5">
                  <Target
                    size={15}
                    strokeWidth={1.75}
                    className="mt-0.5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <div className="space-y-0.5">
                    <p className="text-[11.5px] font-medium tracking-wide text-ink-muted uppercase">
                      Learning Goal
                    </p>
                    <p className="text-[13.5px] text-ink">
                      {learningPath.goal}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2.5 rounded-lg border border-border-subtle bg-canvas p-4">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[13px] font-medium text-ink-secondary">
                  Overall Progress
                </span>
                <span
                  className={`text-xl font-semibold tracking-tight tabular-nums ${
                    progress.percentage === 100
                      ? 'text-accent'
                      : 'text-ink'
                  }`}
                >
                  {progress.percentage}%
                </span>
              </div>

              <ProgressBar
                value={progress.percentage}
                label={`${learningPath.title} overall progress`}
                heightClass="h-2"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[12px] text-ink-muted tabular-nums">
                <span>{progress.completed} completed</span>
                <span>{progress.inProgress} in progress</span>
                <span>{progress.notStarted} not started</span>
              </div>
            </div>
          </div>
        </section>

        {/* Topics list */}
        <section aria-labelledby="path-topics-heading" className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="path-topics-heading"
              className="text-[15px] font-semibold tracking-tight text-ink"
            >
              Topics{' '}
              <span className="font-normal text-ink-muted tabular-nums">
                ({pathTopics.length})
              </span>
            </h2>
            {pathTopics.length > 0 && (
              <p className="text-[12.5px] text-ink-muted">
                Use arrows to reorder topics or update status directly.
              </p>
            )}
          </div>

          {pathTopics.length > 0 ? (
            <div className="space-y-3">
              {pathTopics.map((topic, index) => (
                <TopicCard
                  key={topic.id}
                  topic={topic}
                  index={index}
                  totalCount={pathTopics.length}
                  showOrderControls
                  linkedNotesCount={countValidLinkedNotes(topic)}
                  onView={(selected) => setViewingTopicId(selected.id)}
                  onStatusChange={changeTopicStatus}
                  onMove={reorderTopic}
                  onEdit={handleOpenEditTopic}
                  onDelete={handleRequestDeleteTopic}
                />
              ))}
            </div>
          ) : (
            <VaultEmptyState
              icon={Layers}
              title="No topics in this path yet"
              message="Break this learning path into manageable topics to track your progress accurately."
              actionLabel="Add first topic"
              onAction={handleOpenAddTopic}
            />
          )}
        </section>
      </div>

      {isEditPathOpen && (
        <LearningPathFormDialog
          key={`edit-path-${learningPath.id}`}
          isOpen={isEditPathOpen}
          onClose={() => setIsEditPathOpen(false)}
          onSubmit={(draft) => updateLearningPath(learningPath.id, draft)}
          initialPath={learningPath}
        />
      )}

      {isTopicFormOpen && (
        <TopicFormDialog
          key={editingTopic ? `edit-topic-${editingTopic.id}` : 'new-topic'}
          isOpen={isTopicFormOpen}
          onClose={() => {
            setIsTopicFormOpen(false)
            setEditingTopic(null)
          }}
          onSubmit={handleSubmitTopic}
          initialTopic={editingTopic}
          defaultPathId={learningPath.id}
          lockPath
          vaultEntries={vaultEntries}
        />
      )}

      <TopicDetailDialog
        topic={viewingTopic}
        parentPathTitle={learningPath.title}
        vaultEntriesMap={vaultEntriesMap}
        onClose={() => setViewingTopicId(null)}
        onStatusChange={changeTopicStatus}
        onEdit={handleOpenEditTopic}
        onDelete={handleRequestDeleteTopic}
      />

      <ConfirmDeleteDialog
        isOpen={isDeletePathOpen}
        title="Delete learning path"
        itemName={learningPath.title}
        description={
          progress.total > 0
            ? `This will also remove its ${progress.total} associated ${progress.total === 1 ? 'topic' : 'topics'}. Your Knowledge Vault entries will not be affected.`
            : 'This action cannot be undone.'
        }
        onCancel={() => setIsDeletePathOpen(false)}
        onConfirm={handleConfirmDeletePath}
      />

      <ConfirmDeleteDialog
        isOpen={Boolean(deletingTopic)}
        title="Delete topic"
        itemName={deletingTopic?.title}
        description="Your linked Knowledge Vault entries will not be deleted."
        onCancel={() => setDeletingTopic(null)}
        onConfirm={handleConfirmDeleteTopic}
      />
    </PageContainer>
  )
}

export default LearningPathDetailPage
