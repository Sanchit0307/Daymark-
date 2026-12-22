import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Plus } from 'lucide-react'
import PageContainer from '../PageContainer.jsx'
import StorageNoticeBanner from '../knowledge-vault/StorageNoticeBanner.jsx'
import VaultFilterBar from '../knowledge-vault/VaultFilterBar.jsx'
import VaultEmptyState from '../knowledge-vault/VaultEmptyState.jsx'
import ConfirmDeleteDialog from '../learning-hub/ConfirmDeleteDialog.jsx'
import ProjectCard from './ProjectCard.jsx'
import ProjectFormDialog from './ProjectFormDialog.jsx'
import { useProjects } from '../../hooks/useProjects.js'
import {
  ACTIVE_PROJECT_STATUSES,
  PROJECT_STATUSES,
} from '../../data/projectsConstants.js'
import {
  collectAvailableTechnologies,
  countProjectsByStatus,
  filterProjects,
} from '../../lib/projectsUtils.js'

function ProjectListWorkspace({
  scope = 'all',
  title,
  description,
  emptyIcon,
  emptyTitle,
  emptyMessage,
  allowCreate = true,
  defaultStatus = 'planning',
}) {
  const {
    projects,
    storageNotice,
    createProject,
    updateProject,
    changeProjectStatus,
    deleteProject,
    dismissNotice,
  } = useProjects()

  const location = useLocation()
  const navigate = useNavigate()
  const isArchiveView = scope === 'archived'
  const [search, setSearch] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [selectedTech, setSelectedTech] = useState('all')
  const [isFormOpen, setIsFormOpen] = useState(() =>
    Boolean(allowCreate && location.state?.openCreate),
  )
  const [editingProject, setEditingProject] = useState(null)
  const [deletingProject, setDeletingProject] = useState(null)

  useEffect(() => {
    if (allowCreate && location.state?.openCreate) {
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [allowCreate, location.pathname, location.state, navigate])

  const scopedProjects = useMemo(() => {
    if (scope === 'active') {
      return projects.filter((p) => ACTIVE_PROJECT_STATUSES.has(p.status))
    }
    if (scope === 'archived') {
      return projects.filter((p) => p.status === 'archived')
    }
    return projects
  }, [projects, scope])

  const counts = useMemo(
    () => countProjectsByStatus(scopedProjects),
    [scopedProjects],
  )

  const statusOptions = useMemo(() => {
    if (isArchiveView) return null

    const visibleStatuses =
      scope === 'active'
        ? PROJECT_STATUSES.filter((s) => ACTIVE_PROJECT_STATUSES.has(s.value))
        : PROJECT_STATUSES

    return [
      { value: 'all', label: 'All', count: counts.all },
      ...visibleStatuses.map((status) => ({
        value: status.value,
        label: status.label,
        count: counts[status.value] ?? 0,
      })),
    ]
  }, [isArchiveView, scope, counts])

  const techFilterOptions = useMemo(() => {
    const techs = collectAvailableTechnologies(scopedProjects)
    if (techs.length === 0) return null
    return [
      { value: 'all', label: 'All technologies' },
      ...techs.map((tech) => ({ value: tech, label: tech })),
    ]
  }, [scopedProjects])

  const effectiveTech =
    selectedTech !== 'all' &&
    techFilterOptions?.some((opt) => opt.value === selectedTech)
      ? selectedTech
      : 'all'

  const filteredProjects = useMemo(
    () =>
      filterProjects(projects, {
        scope,
        search,
        status: isArchiveView ? 'all' : selectedStatus,
        technology: effectiveTech,
      }),
    [projects, scope, search, isArchiveView, selectedStatus, effectiveTech],
  )

  const hasActiveFilters = Boolean(
    search.trim() ||
      (!isArchiveView && selectedStatus !== 'all') ||
      effectiveTech !== 'all',
  )

  function handleClearFilters() {
    setSearch('')
    setSelectedStatus('all')
    setSelectedTech('all')
  }

  function handleOpenCreate() {
    setEditingProject(null)
    setIsFormOpen(true)
  }

  function handleOpenEdit(project) {
    setEditingProject(project)
    setIsFormOpen(true)
  }

  function handleSubmitForm(draft) {
    if (editingProject) {
      return updateProject(editingProject.id, draft)
    }
    return createProject(draft)
  }

  async function handleRestoreProject(project) {
    await changeProjectStatus(project.id, 'in-progress')
  }

  async function handleConfirmDelete() {
    if (!deletingProject) return
    const result = await deleteProject(deletingProject.id)
    if (!result || result.ok) {
      setDeletingProject(null)
    }
  }

  return (
    <PageContainer
      section="Projects"
      title={title}
      description={description}
      actions={
        allowCreate ? (
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-[13.5px] font-medium text-white transition-colors hover:bg-primary-hover"
          >
            <Plus size={16} strokeWidth={2} aria-hidden="true" />
            Create Project
          </button>
        ) : undefined
      }
    >
      <div className="space-y-6">
        <StorageNoticeBanner
          message={storageNotice}
          onDismiss={dismissNotice}
        />

        {(scopedProjects.length > 0 || hasActiveFilters) && (
          <VaultFilterBar
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search projects by name, description, or technology..."
            categoryOptions={statusOptions}
            selectedCategory={selectedStatus}
            onCategoryChange={setSelectedStatus}
            secondaryFilterLabel="Filter by technology"
            secondaryFilterOptions={techFilterOptions}
            selectedSecondaryFilter={effectiveTech}
            onSecondaryFilterChange={setSelectedTech}
            resultCount={filteredProjects.length}
            hasActiveFilters={hasActiveFilters}
            onClearFilters={handleClearFilters}
          />
        )}

        {filteredProjects.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredProjects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                isArchiveView={isArchiveView}
                onEdit={handleOpenEdit}
                onRestore={handleRestoreProject}
                onDelete={setDeletingProject}
              />
            ))}
          </div>
        ) : scopedProjects.length === 0 ? (
          <VaultEmptyState
            icon={emptyIcon}
            title={emptyTitle}
            message={emptyMessage}
            actionLabel={allowCreate ? 'Create Project' : undefined}
            onAction={allowCreate ? handleOpenCreate : undefined}
          />
        ) : (
          <VaultEmptyState
            icon={emptyIcon}
            title="No matching projects"
            message="Try adjusting your search query or clearing active filters."
            actionLabel="Clear filters"
            onAction={handleClearFilters}
          />
        )}
      </div>

      {isFormOpen && (
        <ProjectFormDialog
          key={editingProject ? `edit-${editingProject.id}` : 'new-project'}
          isOpen={isFormOpen}
          onClose={() => {
            setIsFormOpen(false)
            setEditingProject(null)
          }}
          onSubmit={handleSubmitForm}
          initialProject={editingProject}
          defaultStatus={defaultStatus}
        />
      )}

      <ConfirmDeleteDialog
        isOpen={Boolean(deletingProject)}
        title={
          isArchiveView ? 'Delete project permanently' : 'Delete project'
        }
        itemName={deletingProject?.name}
        description="This action cannot be undone. Linked Knowledge Vault entries and Learning Hub paths will not be deleted."
        onCancel={() => setDeletingProject(null)}
        onConfirm={handleConfirmDelete}
      />
    </PageContainer>
  )
}

export default ProjectListWorkspace
