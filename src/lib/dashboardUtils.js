import { ACTIVE_PROJECT_STATUSES } from '../data/projectsConstants.js'
import { calculateObjectiveProgress } from './projectsUtils.js'

export const ENTRY_TYPE_ROUTES = {
  note: '/knowledge-vault/notes',
  concept: '/knowledge-vault/concepts',
  resource: '/knowledge-vault/resources',
  snippet: '/knowledge-vault/snippets',
}

export const DASHBOARD_QUICK_ACTIONS = [
  {
    id: 'create-note',
    label: 'Create Note',
    description: 'Capture a technical note or idea in Knowledge Vault.',
    iconKey: 'note',
    targetPath: '/knowledge-vault/notes',
    state: { openCreate: true },
  },
  {
    id: 'create-learning-path',
    label: 'Create Learning Path',
    description: 'Outline topics and milestones in Learning Hub.',
    iconKey: 'learning',
    targetPath: '/learning-hub/paths',
    state: { openCreate: true },
  },
  {
    id: 'create-project',
    label: 'Create Project',
    description: 'Track a new build or experiment under Projects.',
    iconKey: 'project',
    targetPath: '/projects/active',
    state: { openCreate: true },
  },
]

export function isActiveLearningPath(learningPath) {
  return Boolean(learningPath) && learningPath.status !== 'completed'
}

export function getKnowledgeVaultEntryRoute(type) {
  return ENTRY_TYPE_ROUTES[type] ?? '/knowledge-vault/notes'
}

export function getDashboardSummary({
  entries = [],
  learningPaths = [],
  projects = [],
  recentNotesLimit = 5,
  activePathsLimit = 3,
  activeProjectsLimit = 3,
} = {}) {
  const validEntries = Array.isArray(entries) ? entries : []
  const validPaths = Array.isArray(learningPaths) ? learningPaths : []
  const validProjects = Array.isArray(projects) ? projects : []

  const activeLearningPaths = [...validPaths]
    .filter(isActiveLearningPath)
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))

  const activeProjects = [...validProjects]
    .filter((project) => ACTIVE_PROJECT_STATUSES.has(project.status))
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .map((project) => ({
      ...project,
      objectiveProgress: calculateObjectiveProgress(project.objectives),
    }))

  const recentNotes = [...validEntries]
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .slice(0, recentNotesLimit)

  const stats = [
    {
      id: 'total-notes',
      label: 'Total Notes',
      value: validEntries.length,
      description:
        validEntries.length === 0
          ? 'No entries saved yet'
          : 'Notes, concepts, resources, and snippets',
      iconKey: 'notes',
      href: '/knowledge-vault/notes',
    },
    {
      id: 'active-learning-paths',
      label: 'Active Learning Paths',
      value: activeLearningPaths.length,
      description:
        activeLearningPaths.length === 0
          ? 'No active roadmaps'
          : 'Not started or in progress',
      iconKey: 'learning',
      href: '/learning-hub/paths',
    },
    {
      id: 'active-projects',
      label: 'Active Projects',
      value: activeProjects.length,
      description:
        activeProjects.length === 0
          ? 'No active builds'
          : 'Planning or in progress',
      iconKey: 'projects',
      href: '/projects/active',
    },
  ]

  return {
    stats,
    totalActiveLearningPaths: activeLearningPaths.length,
    featuredLearningPaths: activeLearningPaths.slice(0, activePathsLimit),
    totalActiveProjects: activeProjects.length,
    featuredProjects: activeProjects.slice(0, activeProjectsLimit),
    recentNotes,
  }
}
