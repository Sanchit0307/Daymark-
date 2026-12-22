import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Calendar,
  Pencil,
  Trash2,
} from 'lucide-react'
import PageContainer from '../../components/PageContainer.jsx'
import StorageNoticeBanner from '../../components/knowledge-vault/StorageNoticeBanner.jsx'
import ConfirmDeleteDialog from '../../components/learning-hub/ConfirmDeleteDialog.jsx'
import ProjectStatusBadge from '../../components/projects/ProjectStatusBadge.jsx'
import ProjectFormDialog from '../../components/projects/ProjectFormDialog.jsx'
import ProjectObjectivesSection from '../../components/projects/ProjectObjectivesSection.jsx'
import ProjectVaultConnectionsSection from '../../components/projects/ProjectVaultConnectionsSection.jsx'
import ProjectLearningConnectionsSection from '../../components/projects/ProjectLearningConnectionsSection.jsx'
import ProjectDocumentationSection from '../../components/projects/ProjectDocumentationSection.jsx'
import { useProjects } from '../../hooks/useProjects.js'
import { useKnowledgeVault } from '../../hooks/useKnowledgeVault.js'
import { useLearningHub } from '../../hooks/useLearningHub.js'
import { PROJECT_STATUSES } from '../../data/projectsConstants.js'
import { formatDateTime, formatShortDate } from '../../lib/date.js'

function ProjectDetailPage() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const {
    projects,
    isLoading,
    storageNotice,
    updateProject,
    changeProjectStatus,
    deleteProject,
    addObjective,
    updateObjective,
    deleteObjective,
    setNoteLinks,
    unlinkNote,
    setLearningPathLinks,
    unlinkLearningPath,
    updateDocumentation,
    dismissNotice,
  } = useProjects()
  const { entries: vaultEntries } = useKnowledgeVault()
  const { learningPaths } = useLearningHub()

  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  const project = useMemo(
    () => projects.find((item) => item.id === projectId) ?? null,
    [projects, projectId],
  )

  if (isLoading) {
    return (
      <PageContainer
        section="Projects"
        title="Loading project..."
        description="Fetching project details and connections."
      >
        <div className="rounded-xl border border-border bg-surface px-6 py-8 text-[14px] text-ink-secondary">
          Loading...
        </div>
      </PageContainer>
    )
  }

  if (!project) {
    return (
      <PageContainer
        section="Projects"
        title="Project not found"
        description="This project may have been deleted or does not exist."
      >
        <section className="rounded-xl border border-border bg-surface px-6 py-8">
          <p className="text-[14px] text-ink-secondary">
            Return to All Projects to browse or create a project.
          </p>
          <Link
            to="/projects"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2 text-[13.5px] font-medium text-white transition-colors hover:bg-primary-hover"
          >
            <ArrowLeft size={15} strokeWidth={2} aria-hidden="true" />
            Back to All Projects
          </Link>
        </section>
      </PageContainer>
    )
  }

  const isArchived = project.status === 'archived'

  async function handleConfirmDelete() {
    const result = await deleteProject(project.id)
    setIsDeleteOpen(false)
    if (result && result.ok) {
      navigate(isArchived ? '/projects/archived' : '/projects')
    }
  }

  async function handleArchiveToggle() {
    await changeProjectStatus(
      project.id,
      isArchived ? 'in-progress' : 'archived',
    )
  }

  return (
    <PageContainer
      section="Projects"
      title={project.name}
      description={
        project.description ||
        'Track objectives, connect Knowledge Vault notes and learning paths, and maintain technical documentation.'
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleArchiveToggle}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-[13px] font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink"
          >
            {isArchived ? (
              <>
                <ArchiveRestore size={14} strokeWidth={1.75} aria-hidden="true" />
                Restore
              </>
            ) : (
              <>
                <Archive size={14} strokeWidth={1.75} aria-hidden="true" />
                Archive
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => setIsEditOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-[13px] font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink"
          >
            <Pencil size={14} strokeWidth={1.75} aria-hidden="true" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => setIsDeleteOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-danger-border bg-surface px-3 py-2 text-[13px] font-medium text-danger transition-colors hover:bg-danger-soft"
          >
            <Trash2 size={14} strokeWidth={1.75} aria-hidden="true" />
            Delete
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            to={isArchived ? '/projects/archived' : '/projects'}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-secondary transition-colors hover:text-primary"
          >
            <ArrowLeft size={14} strokeWidth={2} aria-hidden="true" />
            {isArchived ? 'Archived Projects' : 'All Projects'}
          </Link>
        </div>

        <StorageNoticeBanner
          message={storageNotice}
          onDismiss={dismissNotice}
        />

        {/* Overview card */}
        <section
          aria-labelledby="project-overview-heading"
          className="rounded-xl border border-border bg-surface p-5 sm:p-6"
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 flex-1 space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <h2
                  id="project-overview-heading"
                  className="text-[12px] font-medium tracking-wide text-ink-muted uppercase"
                >
                  Overview
                </h2>
                <ProjectStatusBadge status={project.status} />
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-ink-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar size={14} strokeWidth={1.75} className="text-ink-muted" aria-hidden="true" />
                  <span className="text-ink-muted">Start:</span>{' '}
                  {project.startDate
                    ? formatShortDate(project.startDate)
                    : 'Not set'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar size={14} strokeWidth={1.75} className="text-ink-muted" aria-hidden="true" />
                  <span className="text-ink-muted">Target:</span>{' '}
                  {project.targetDate
                    ? formatShortDate(project.targetDate)
                    : 'Not set'}
                </span>
              </div>

              {project.technologies.length > 0 ? (
                <ul
                  aria-label="Project technologies"
                  className="flex flex-wrap gap-1.5"
                >
                  {project.technologies.map((tech) => (
                    <li
                      key={tech}
                      className="rounded-md border border-border-subtle bg-canvas px-2.5 py-1 text-[12px] font-medium text-ink-secondary"
                    >
                      {tech}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[13px] text-ink-muted">
                  No technologies added yet. Use Edit to list your stack.
                </p>
              )}
            </div>

            <div className="flex shrink-0 flex-col gap-3 rounded-lg border border-border-subtle bg-canvas p-4 lg:w-60">
              <div className="space-y-1.5">
                <label
                  htmlFor="detail-project-status"
                  className="block text-[12px] font-medium text-ink-muted"
                >
                  Update status
                </label>
                <select
                  id="detail-project-status"
                  value={project.status}
                  onChange={(event) =>
                    changeProjectStatus(project.id, event.target.value)
                  }
                  className="w-full cursor-pointer rounded-lg border border-border bg-surface px-2.5 py-1.5 text-[13px] font-medium text-ink focus:border-primary focus:ring-1 focus:ring-primary/20 focus:outline-none"
                >
                  {PROJECT_STATUSES.map((status) => (
                    <option key={status.value} value={status.value}>
                      {status.label}
                    </option>
                  ))}
                </select>
              </div>

              <dl className="space-y-1 border-t border-border-subtle pt-3 text-[12px] text-ink-muted">
                <div className="flex justify-between gap-2">
                  <dt>Created</dt>
                  <dd className="text-ink-secondary">
                    <time dateTime={project.createdAt}>
                      {formatShortDate(project.createdAt)}
                    </time>
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt>Updated</dt>
                  <dd className="text-ink-secondary">
                    <time dateTime={project.updatedAt}>
                      {formatDateTime(project.updatedAt)}
                    </time>
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        {/* Objectives */}
        <ProjectObjectivesSection
          objectives={project.objectives}
          onAdd={(title) => addObjective(project.id, title)}
          onUpdate={(objectiveId, updates) =>
            updateObjective(project.id, objectiveId, updates)
          }
          onDelete={(objectiveId) => deleteObjective(project.id, objectiveId)}
        />

        {/* Connections grid */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2 xl:items-start">
          <ProjectVaultConnectionsSection
            relatedNoteIds={project.relatedNoteIds}
            vaultEntries={vaultEntries}
            onSaveLinks={(ids) => setNoteLinks(project.id, ids)}
            onUnlink={(noteId) => unlinkNote(project.id, noteId)}
          />

          <ProjectLearningConnectionsSection
            relatedLearningPathIds={project.relatedLearningPathIds}
            learningPaths={learningPaths}
            onSaveLinks={(ids) => setLearningPathLinks(project.id, ids)}
            onUnlink={(pathId) => unlinkLearningPath(project.id, pathId)}
          />
        </div>

        {/* Documentation */}
        <ProjectDocumentationSection
          key={project.id}
          documentation={project.documentation}
          updatedAt={project.updatedAt}
          onSave={(text) => updateDocumentation(project.id, text)}
        />
      </div>

      {isEditOpen && (
        <ProjectFormDialog
          key={`edit-project-${project.id}`}
          isOpen={isEditOpen}
          onClose={() => setIsEditOpen(false)}
          onSubmit={(draft) => updateProject(project.id, draft)}
          initialProject={project}
        />
      )}

      <ConfirmDeleteDialog
        isOpen={isDeleteOpen}
        title={isArchived ? 'Delete project permanently' : 'Delete project'}
        itemName={project.name}
        description="This action cannot be undone. Linked Knowledge Vault entries and Learning Hub paths will not be deleted."
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
      />
    </PageContainer>
  )
}

export default ProjectDetailPage
