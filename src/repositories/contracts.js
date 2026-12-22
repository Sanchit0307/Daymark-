/**
 * Repository contracts for Daymark's persistence layer.
 *
 * All repository operations are asynchronous (Promise-based) and scoped
 * through a WorkspaceContext so future remote adapters (such as Supabase +
 * PostgreSQL with Row Level Security) can replace the localStorage adapter
 * without modifying React components or module hooks.
 */

/**
 * @typedef {Object} WorkspaceContext
 * @property {string} workspaceId - Logical workspace identifier ('local' for single-user localStorage mode).
 */

/**
 * @typedef {Object} KnowledgeVaultListResult
 * @property {boolean} ok
 * @property {Array<Object>} entries
 * @property {string} status
 * @property {string | null} notice
 * @property {string | null} error
 */

/**
 * @typedef {Object} KnowledgeVaultMutationResult
 * @property {boolean} ok
 * @property {Array<Object>} entries
 * @property {Object | null} [entry]
 * @property {boolean} [deleted]
 * @property {string | null} error
 */

/**
 * @typedef {Object} KnowledgeVaultRepository
 * @property {() => Promise<KnowledgeVaultListResult>} listEntries
 * @property {(draft: Object) => Promise<KnowledgeVaultMutationResult>} createEntry
 * @property {(id: string, draft: Object) => Promise<KnowledgeVaultMutationResult>} updateEntry
 * @property {(id: string) => Promise<KnowledgeVaultMutationResult>} deleteEntry
 * @property {(onChange: () => void) => () => void} subscribe
 */

/**
 * @typedef {Object} LearningHubListResult
 * @property {boolean} ok
 * @property {Array<Object>} learningPaths
 * @property {Array<Object>} topics
 * @property {string} status
 * @property {string | null} notice
 * @property {string | null} error
 */

/**
 * @typedef {Object} LearningHubMutationResult
 * @property {boolean} ok
 * @property {Array<Object>} learningPaths
 * @property {Array<Object>} topics
 * @property {Object | null} [learningPath]
 * @property {Object | null} [topic]
 * @property {boolean} [moved]
 * @property {boolean} [deleted]
 * @property {string | null} error
 */

/**
 * @typedef {Object} LearningHubRepository
 * @property {() => Promise<LearningHubListResult>} listData
 * @property {(draft: Object) => Promise<LearningHubMutationResult>} createLearningPath
 * @property {(id: string, draft: Object) => Promise<LearningHubMutationResult>} updateLearningPath
 * @property {(id: string) => Promise<LearningHubMutationResult>} deleteLearningPath
 * @property {(learningPathId: string, draft: Object) => Promise<LearningHubMutationResult>} createTopic
 * @property {(topicId: string, draft: Object) => Promise<LearningHubMutationResult>} updateTopic
 * @property {(topicId: string, status: string) => Promise<LearningHubMutationResult>} updateTopicStatus
 * @property {(topicId: string, direction: 'up' | 'down') => Promise<LearningHubMutationResult>} reorderTopic
 * @property {(topicId: string) => Promise<LearningHubMutationResult>} deleteTopic
 * @property {(onChange: () => void) => () => void} subscribe
 */

/**
 * @typedef {Object} ProjectsListResult
 * @property {boolean} ok
 * @property {Array<Object>} projects
 * @property {string} status
 * @property {string | null} notice
 * @property {string | null} error
 */

/**
 * @typedef {Object} ProjectsMutationResult
 * @property {boolean} ok
 * @property {Array<Object>} projects
 * @property {Object | null} [project]
 * @property {boolean} [deleted]
 * @property {string | null} error
 */

/**
 * @typedef {Object} ProjectsRepository
 * @property {() => Promise<ProjectsListResult>} listProjects
 * @property {(draft: Object) => Promise<ProjectsMutationResult>} createProject
 * @property {(id: string, draft: Object) => Promise<ProjectsMutationResult>} updateProject
 * @property {(id: string, status: string) => Promise<ProjectsMutationResult>} updateProjectStatus
 * @property {(id: string) => Promise<ProjectsMutationResult>} deleteProject
 * @property {(projectId: string, title: string) => Promise<ProjectsMutationResult>} addObjective
 * @property {(projectId: string, objectiveId: string, updates: Object) => Promise<ProjectsMutationResult>} updateObjective
 * @property {(projectId: string, objectiveId: string) => Promise<ProjectsMutationResult>} deleteObjective
 * @property {(projectId: string, noteIds: Array<string>) => Promise<ProjectsMutationResult>} setNoteLinks
 * @property {(projectId: string, noteId: string) => Promise<ProjectsMutationResult>} unlinkNote
 * @property {(projectId: string, learningPathIds: Array<string>) => Promise<ProjectsMutationResult>} setLearningPathLinks
 * @property {(projectId: string, learningPathId: string) => Promise<ProjectsMutationResult>} unlinkLearningPath
 * @property {(projectId: string, documentation: string) => Promise<ProjectsMutationResult>} updateDocumentation
 * @property {(onChange: () => void) => () => void} subscribe
 */

/**
 * @typedef {Object} DaymarkRepositories
 * @property {WorkspaceContext} workspace
 * @property {KnowledgeVaultRepository} knowledgeVault
 * @property {LearningHubRepository} learningHub
 * @property {ProjectsRepository} projects
 */

export const DEFAULT_WORKSPACE_CONTEXT = Object.freeze({
  workspaceId: 'local',
})
