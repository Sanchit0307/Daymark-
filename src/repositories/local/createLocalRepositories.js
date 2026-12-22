import { STORAGE_KEY as VAULT_STORAGE_KEY } from '../../data/knowledgeVaultConstants.js'
import { LEARNING_HUB_STORAGE_KEY } from '../../data/learningHubConstants.js'
import { PROJECTS_STORAGE_KEY } from '../../data/projectsConstants.js'
import {
  createVaultEntry,
  deleteVaultEntry,
  readVaultEntries,
  updateVaultEntry,
} from '../../lib/knowledgeVaultStorage.js'
import {
  createLearningPathRecord,
  createTopicRecord,
  deleteLearningPathRecord,
  deleteTopicRecord,
  readLearningHubData,
  reorderTopicRecord,
  updateLearningPathRecord,
  updateTopicRecord,
  updateTopicStatusRecord,
} from '../../lib/learningHubStorage.js'
import {
  addProjectObjectiveRecord,
  createProjectRecord,
  deleteProjectObjectiveRecord,
  deleteProjectRecord,
  readProjectsData,
  setProjectLearningPathLinksRecord,
  setProjectNoteLinksRecord,
  unlinkProjectLearningPathRecord,
  unlinkProjectNoteRecord,
  updateProjectDocumentationRecord,
  updateProjectObjectiveRecord,
  updateProjectRecord,
  updateProjectStatusRecord,
} from '../../lib/projectsStorage.js'
import { getDefaultStorage } from '../../lib/storage.js'
import { DEFAULT_WORKSPACE_CONTEXT } from '../contracts.js'

function createStorageSubscription(storageKey, onChange) {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
    return () => {}
  }

  function handleStorageSync(event) {
    if (event.key === storageKey || event.key === null) {
      onChange()
    }
  }

  window.addEventListener('storage', handleStorageSync)
  return () => window.removeEventListener('storage', handleStorageSync)
}

function normaliseWorkspaceContext(workspace) {
  const workspaceId =
    typeof workspace?.workspaceId === 'string' && workspace.workspaceId.trim()
      ? workspace.workspaceId.trim()
      : DEFAULT_WORKSPACE_CONTEXT.workspaceId

  return Object.freeze({ workspaceId })
}

/**
 * Creates the localStorage-backed Daymark repositories wrapping existing
 * versioned storage modules without altering keys, envelopes, or domain rules.
 *
 * @param {Object} [options]
 * @param {import('../contracts.js').WorkspaceContext} [options.workspace]
 * @param {Storage | null} [options.storage]
 * @returns {import('../contracts.js').DaymarkRepositories}
 */
export function createLocalRepositories({
  workspace = DEFAULT_WORKSPACE_CONTEXT,
  storage = getDefaultStorage(),
} = {}) {
  const resolvedWorkspace = normaliseWorkspaceContext(workspace)

  /** @type {import('../contracts.js').KnowledgeVaultRepository} */
  const knowledgeVault = {
    async listEntries() {
      const result = readVaultEntries(storage)
      return {
        ok: result.status !== 'error',
        entries: result.entries,
        status: result.status,
        notice: result.notice,
        error: result.status === 'error' ? result.notice : null,
      }
    },

    async createEntry(draft) {
      const current = readVaultEntries(storage)
      const result = createVaultEntry(current.entries, draft, storage)
      return {
        ok: !result.error,
        entries: result.entries,
        entry: result.entry,
        error: result.error,
      }
    },

    async updateEntry(id, draft) {
      const current = readVaultEntries(storage)
      const result = updateVaultEntry(current.entries, id, draft, storage)
      return {
        ok: !result.error,
        entries: result.entries,
        entry: result.entry,
        error: result.error,
      }
    },

    async deleteEntry(id) {
      const current = readVaultEntries(storage)
      const result = deleteVaultEntry(current.entries, id, storage)
      return {
        ok: !result.error,
        entries: result.entries,
        deleted: result.deleted,
        error: result.error,
      }
    },

    subscribe(onChange) {
      return createStorageSubscription(VAULT_STORAGE_KEY, onChange)
    },
  }

  /** @type {import('../contracts.js').LearningHubRepository} */
  const learningHub = {
    async listData() {
      const result = readLearningHubData(storage)
      return {
        ok: result.status !== 'error',
        learningPaths: result.learningPaths,
        topics: result.topics,
        status: result.status,
        notice: result.notice,
        error: result.status === 'error' ? result.notice : null,
      }
    },

    async createLearningPath(draft) {
      const current = readLearningHubData(storage)
      const result = createLearningPathRecord(current, draft, storage)
      return {
        ok: !result.error,
        learningPaths: result.data.learningPaths,
        topics: result.data.topics,
        learningPath: result.learningPath,
        error: result.error,
      }
    },

    async updateLearningPath(id, draft) {
      const current = readLearningHubData(storage)
      const result = updateLearningPathRecord(current, id, draft, storage)
      return {
        ok: !result.error,
        learningPaths: result.data.learningPaths,
        topics: result.data.topics,
        learningPath: result.learningPath,
        error: result.error,
      }
    },

    async deleteLearningPath(id) {
      const current = readLearningHubData(storage)
      const result = deleteLearningPathRecord(current, id, storage)
      return {
        ok: !result.error,
        learningPaths: result.data.learningPaths,
        topics: result.data.topics,
        deleted: result.deleted,
        error: result.error,
      }
    },

    async createTopic(learningPathId, draft) {
      const current = readLearningHubData(storage)
      const result = createTopicRecord(current, learningPathId, draft, storage)
      return {
        ok: !result.error,
        learningPaths: result.data.learningPaths,
        topics: result.data.topics,
        topic: result.topic,
        error: result.error,
      }
    },

    async updateTopic(topicId, draft) {
      const current = readLearningHubData(storage)
      const result = updateTopicRecord(current, topicId, draft, storage)
      return {
        ok: !result.error,
        learningPaths: result.data.learningPaths,
        topics: result.data.topics,
        topic: result.topic,
        error: result.error,
      }
    },

    async updateTopicStatus(topicId, status) {
      const current = readLearningHubData(storage)
      const result = updateTopicStatusRecord(current, topicId, status, storage)
      return {
        ok: !result.error,
        learningPaths: result.data.learningPaths,
        topics: result.data.topics,
        topic: result.topic,
        error: result.error,
      }
    },

    async reorderTopic(topicId, direction) {
      const current = readLearningHubData(storage)
      const result = reorderTopicRecord(current, topicId, direction, storage)
      return {
        ok: !result.error,
        learningPaths: result.data.learningPaths,
        topics: result.data.topics,
        moved: result.moved,
        error: result.error,
      }
    },

    async deleteTopic(topicId) {
      const current = readLearningHubData(storage)
      const result = deleteTopicRecord(current, topicId, storage)
      return {
        ok: !result.error,
        learningPaths: result.data.learningPaths,
        topics: result.data.topics,
        deleted: result.deleted,
        error: result.error,
      }
    },

    subscribe(onChange) {
      return createStorageSubscription(LEARNING_HUB_STORAGE_KEY, onChange)
    },
  }

  /** @type {import('../contracts.js').ProjectsRepository} */
  const projects = {
    async listProjects() {
      const result = readProjectsData(storage)
      return {
        ok: result.status !== 'error',
        projects: result.projects,
        status: result.status,
        notice: result.notice,
        error: result.status === 'error' ? result.notice : null,
      }
    },

    async createProject(draft) {
      const current = readProjectsData(storage)
      const result = createProjectRecord(current.projects, draft, storage)
      return {
        ok: !result.error,
        projects: result.projects,
        project: result.project,
        error: result.error,
      }
    },

    async updateProject(id, draft) {
      const current = readProjectsData(storage)
      const result = updateProjectRecord(current.projects, id, draft, storage)
      return {
        ok: !result.error,
        projects: result.projects,
        project: result.project,
        error: result.error,
      }
    },

    async updateProjectStatus(id, status) {
      const current = readProjectsData(storage)
      const result = updateProjectStatusRecord(
        current.projects,
        id,
        status,
        storage,
      )
      return {
        ok: !result.error,
        projects: result.projects,
        project: result.project,
        error: result.error,
      }
    },

    async deleteProject(id) {
      const current = readProjectsData(storage)
      const result = deleteProjectRecord(current.projects, id, storage)
      return {
        ok: !result.error,
        projects: result.projects,
        deleted: result.deleted,
        error: result.error,
      }
    },

    async addObjective(projectId, title) {
      const current = readProjectsData(storage)
      const result = addProjectObjectiveRecord(
        current.projects,
        projectId,
        title,
        storage,
      )
      return {
        ok: !result.error,
        projects: result.projects,
        project: result.project,
        error: result.error,
      }
    },

    async updateObjective(projectId, objectiveId, updates) {
      const current = readProjectsData(storage)
      const result = updateProjectObjectiveRecord(
        current.projects,
        projectId,
        objectiveId,
        updates,
        storage,
      )
      return {
        ok: !result.error,
        projects: result.projects,
        project: result.project,
        error: result.error,
      }
    },

    async deleteObjective(projectId, objectiveId) {
      const current = readProjectsData(storage)
      const result = deleteProjectObjectiveRecord(
        current.projects,
        projectId,
        objectiveId,
        storage,
      )
      return {
        ok: !result.error,
        projects: result.projects,
        project: result.project,
        error: result.error,
      }
    },

    async setNoteLinks(projectId, noteIds) {
      const current = readProjectsData(storage)
      const result = setProjectNoteLinksRecord(
        current.projects,
        projectId,
        noteIds,
        storage,
      )
      return {
        ok: !result.error,
        projects: result.projects,
        project: result.project,
        error: result.error,
      }
    },

    async unlinkNote(projectId, noteId) {
      const current = readProjectsData(storage)
      const result = unlinkProjectNoteRecord(
        current.projects,
        projectId,
        noteId,
        storage,
      )
      return {
        ok: !result.error,
        projects: result.projects,
        project: result.project,
        error: result.error,
      }
    },

    async setLearningPathLinks(projectId, learningPathIds) {
      const current = readProjectsData(storage)
      const result = setProjectLearningPathLinksRecord(
        current.projects,
        projectId,
        learningPathIds,
        storage,
      )
      return {
        ok: !result.error,
        projects: result.projects,
        project: result.project,
        error: result.error,
      }
    },

    async unlinkLearningPath(projectId, learningPathId) {
      const current = readProjectsData(storage)
      const result = unlinkProjectLearningPathRecord(
        current.projects,
        projectId,
        learningPathId,
        storage,
      )
      return {
        ok: !result.error,
        projects: result.projects,
        project: result.project,
        error: result.error,
      }
    },

    async updateDocumentation(projectId, documentation) {
      const current = readProjectsData(storage)
      const result = updateProjectDocumentationRecord(
        current.projects,
        projectId,
        documentation,
        storage,
      )
      return {
        ok: !result.error,
        projects: result.projects,
        project: result.project,
        error: result.error,
      }
    },

    subscribe(onChange) {
      return createStorageSubscription(PROJECTS_STORAGE_KEY, onChange)
    },
  }

  return {
    workspace: resolvedWorkspace,
    knowledgeVault,
    learningHub,
    projects,
  }
}
