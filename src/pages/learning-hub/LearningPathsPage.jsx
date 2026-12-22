import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Plus, Route } from 'lucide-react'
import PageContainer from '../../components/PageContainer.jsx'
import StorageNoticeBanner from '../../components/knowledge-vault/StorageNoticeBanner.jsx'
import VaultFilterBar from '../../components/knowledge-vault/VaultFilterBar.jsx'
import VaultEmptyState from '../../components/knowledge-vault/VaultEmptyState.jsx'
import LearningPathCard from '../../components/learning-hub/LearningPathCard.jsx'
import LearningPathFormDialog from '../../components/learning-hub/LearningPathFormDialog.jsx'
import ConfirmDeleteDialog from '../../components/learning-hub/ConfirmDeleteDialog.jsx'
import { useLearningHub } from '../../hooks/useLearningHub.js'
import { LEARNING_STATUSES } from '../../data/learningHubConstants.js'
import {
  countPathsByStatus,
  filterLearningPaths,
} from '../../lib/learningHubUtils.js'

function LearningPathsPage() {
  const {
    learningPaths,
    storageNotice,
    createLearningPath,
    updateLearningPath,
    deleteLearningPath,
    dismissNotice,
  } = useLearningHub()

  const location = useLocation()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [isFormOpen, setIsFormOpen] = useState(() =>
    Boolean(location.state?.openCreate),
  )
  const [editingPath, setEditingPath] = useState(null)
  const [deletingPath, setDeletingPath] = useState(null)

  useEffect(() => {
    if (location.state?.openCreate) {
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.pathname, location.state, navigate])

  const counts = useMemo(
    () => countPathsByStatus(learningPaths),
    [learningPaths],
  )

  const statusOptions = useMemo(
    () => [
      { value: 'all', label: 'All', count: counts.all },
      ...LEARNING_STATUSES.map((status) => ({
        value: status.value,
        label: status.label,
        count: counts[status.value] ?? 0,
      })),
    ],
    [counts],
  )

  const filteredPaths = useMemo(
    () =>
      filterLearningPaths(learningPaths, {
        search,
        status: selectedStatus,
      }),
    [learningPaths, search, selectedStatus],
  )

  const hasActiveFilters = Boolean(search.trim() || selectedStatus !== 'all')

  function handleClearFilters() {
    setSearch('')
    setSelectedStatus('all')
  }

  function handleOpenCreate() {
    setEditingPath(null)
    setIsFormOpen(true)
  }

  function handleOpenEdit(path) {
    setEditingPath(path)
    setIsFormOpen(true)
  }

  function handleSubmitForm(draft) {
    if (editingPath) {
      return updateLearningPath(editingPath.id, draft)
    }
    return createLearningPath(draft)
  }

  async function handleConfirmDelete() {
    if (!deletingPath) return
    const result = await deleteLearningPath(deletingPath.id)
    if (!result || result.ok) {
      setDeletingPath(null)
    }
  }

  return (
    <PageContainer
      section="Learning Hub"
      title="Learning Paths"
      description="Structure long-term study roadmaps across skills and technologies. Progress calculates automatically from completed topics."
      actions={
        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-[13.5px] font-medium text-white transition-colors hover:bg-primary-hover"
        >
          <Plus size={16} strokeWidth={2} aria-hidden="true" />
          Create Learning Path
        </button>
      }
    >
      <div className="space-y-6">
        <StorageNoticeBanner
          message={storageNotice}
          onDismiss={dismissNotice}
        />

        {(learningPaths.length > 0 || hasActiveFilters) && (
          <VaultFilterBar
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search learning paths by title, description, or goal..."
            categoryOptions={statusOptions}
            selectedCategory={selectedStatus}
            onCategoryChange={setSelectedStatus}
            resultCount={filteredPaths.length}
            hasActiveFilters={hasActiveFilters}
            onClearFilters={handleClearFilters}
          />
        )}

        {filteredPaths.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredPaths.map((path) => (
              <LearningPathCard
                key={path.id}
                learningPath={path}
                onEdit={handleOpenEdit}
                onDelete={setDeletingPath}
              />
            ))}
          </div>
        ) : learningPaths.length === 0 ? (
          <VaultEmptyState
            icon={Route}
            title="No learning paths yet"
            message="Create your first learning path to organise topics, track completion, and link related Knowledge Vault notes."
            actionLabel="Create Learning Path"
            onAction={handleOpenCreate}
          />
        ) : (
          <VaultEmptyState
            icon={Route}
            title="No matching learning paths"
            message="Try adjusting your search query or clearing the status filter."
            actionLabel="Clear filters"
            onAction={handleClearFilters}
          />
        )}
      </div>

      {isFormOpen && (
        <LearningPathFormDialog
          key={editingPath ? `edit-${editingPath.id}` : 'new-path'}
          isOpen={isFormOpen}
          onClose={() => {
            setIsFormOpen(false)
            setEditingPath(null)
          }}
          onSubmit={handleSubmitForm}
          initialPath={editingPath}
        />
      )}

      <ConfirmDeleteDialog
        isOpen={Boolean(deletingPath)}
        title="Delete learning path"
        itemName={deletingPath?.title}
        description={
          deletingPath && deletingPath.progress.total > 0
            ? `This will also remove its ${deletingPath.progress.total} associated ${deletingPath.progress.total === 1 ? 'topic' : 'topics'}. Your Knowledge Vault entries will not be affected.`
            : 'This action cannot be undone.'
        }
        onCancel={() => setDeletingPath(null)}
        onConfirm={handleConfirmDelete}
      />
    </PageContainer>
  )
}

export default LearningPathsPage
