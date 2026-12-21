import {
  PROJECTS_STORAGE_KEY,
  PROJECTS_STORAGE_VERSION,
  VALID_PROJECT_STATUSES,
} from '../data/projectsConstants.js'
import { isValidTargetDate } from './learningHubUtils.js'
import {
  normaliseIdList,
  normaliseObjectives,
  normaliseTechnologies,
} from './projectsUtils.js'
import {
  generateUniqueId,
  getDefaultStorage,
  isValidIsoTimestamp,
  readVersionedEnvelope,
  writeVersionedEnvelope,
} from './storage.js'

function sanitiseStoredProject(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  if (typeof raw.id !== 'string' || !raw.id.trim()) return null
  if (typeof raw.name !== 'string' || !raw.name.trim()) return null

  const fallbackTime = new Date().toISOString()
  const createdAt = isValidIsoTimestamp(raw.createdAt)
    ? raw.createdAt
    : fallbackTime
  const updatedAt = isValidIsoTimestamp(raw.updatedAt)
    ? raw.updatedAt
    : createdAt
  const startDate =
    typeof raw.startDate === 'string' && isValidTargetDate(raw.startDate)
      ? raw.startDate.trim()
      : ''
  const targetDate =
    typeof raw.targetDate === 'string' && isValidTargetDate(raw.targetDate)
      ? raw.targetDate.trim()
      : ''

  return {
    id: raw.id.trim(),
    name: raw.name.trim(),
    description: typeof raw.description === 'string' ? raw.description : '',
    status: VALID_PROJECT_STATUSES.has(raw.status) ? raw.status : 'planning',
    technologies: normaliseTechnologies(raw.technologies),
    objectives: normaliseObjectives(raw.objectives),
    relatedNoteIds: normaliseIdList(raw.relatedNoteIds),
    relatedLearningPathIds: normaliseIdList(raw.relatedLearningPathIds),
    documentation:
      typeof raw.documentation === 'string' ? raw.documentation : '',
    startDate,
    targetDate,
    createdAt,
    updatedAt,
  }
}

/**
 * Reads and validates persisted Projects from localStorage without mutating
 * corrupted or unsupported-version raw data.
 */
export function readProjectsData(storage = getDefaultStorage()) {
  const { status, envelope, notice } = readVersionedEnvelope(
    PROJECTS_STORAGE_KEY,
    PROJECTS_STORAGE_VERSION,
    'Projects data',
    storage,
  )

  if (status !== 'ok') {
    return { projects: [], status, notice }
  }

  if (!Array.isArray(envelope.projects)) {
    return {
      projects: [],
      status: 'corrupted',
      notice:
        'Stored Projects data has an unexpected format. Showing an empty list until new projects are saved.',
    }
  }

  const projects = []
  let droppedCount = 0

  for (const item of envelope.projects) {
    const clean = sanitiseStoredProject(item)
    if (clean) {
      projects.push(clean)
    } else {
      droppedCount += 1
    }
  }

  return {
    projects,
    status: droppedCount > 0 ? 'partial' : 'ok',
    notice:
      droppedCount > 0
        ? `Skipped ${droppedCount} malformed stored ${droppedCount === 1 ? 'project' : 'projects'}.`
        : null,
  }
}

export function writeProjectsData(projects, storage = getDefaultStorage()) {
  return writeVersionedEnvelope(
    PROJECTS_STORAGE_KEY,
    {
      version: PROJECTS_STORAGE_VERSION,
      projects,
    },
    storage,
  )
}

function mutateProject(projects, projectId, updater, storage) {
  const existing = projects.find((item) => item.id === projectId)
  if (!existing) {
    return {
      projects,
      project: null,
      error: 'The project could not be found.',
    }
  }

  const updatedProject = updater(existing, new Date().toISOString())
  const nextProjects = projects.map((item) =>
    item.id === projectId ? updatedProject : item,
  )
  const result = writeProjectsData(nextProjects, storage)

  return {
    projects: result.ok ? nextProjects : projects,
    project: result.ok ? updatedProject : null,
    error: result.error,
  }
}

export function createProjectRecord(
  projects,
  draft,
  storage = getDefaultStorage(),
) {
  const now = new Date().toISOString()
  const newProject = {
    id: generateUniqueId('prj'),
    name: draft.name.trim(),
    description: (draft.description ?? '').trim(),
    status: VALID_PROJECT_STATUSES.has(draft.status)
      ? draft.status
      : 'planning',
    technologies: normaliseTechnologies(draft.technologies),
    objectives: [],
    relatedNoteIds: [],
    relatedLearningPathIds: [],
    documentation:
      typeof draft.documentation === 'string' ? draft.documentation : '',
    startDate: (draft.startDate ?? '').trim(),
    targetDate: (draft.targetDate ?? '').trim(),
    createdAt: now,
    updatedAt: now,
  }

  const nextProjects = [newProject, ...projects]
  const result = writeProjectsData(nextProjects, storage)

  return {
    projects: result.ok ? nextProjects : projects,
    project: result.ok ? newProject : null,
    error: result.error,
  }
}

export function updateProjectRecord(
  projects,
  id,
  draft,
  storage = getDefaultStorage(),
) {
  return mutateProject(
    projects,
    id,
    (existing, now) => ({
      ...existing,
      name: draft.name.trim(),
      description: (draft.description ?? '').trim(),
      status: VALID_PROJECT_STATUSES.has(draft.status)
        ? draft.status
        : existing.status,
      technologies: normaliseTechnologies(draft.technologies),
      startDate: (draft.startDate ?? '').trim(),
      targetDate: (draft.targetDate ?? '').trim(),
      updatedAt: now,
    }),
    storage,
  )
}

export function updateProjectStatusRecord(
  projects,
  id,
  nextStatus,
  storage = getDefaultStorage(),
) {
  if (!VALID_PROJECT_STATUSES.has(nextStatus)) {
    return {
      projects,
      project: null,
      error: 'Invalid project status.',
    }
  }

  return mutateProject(
    projects,
    id,
    (existing, now) => ({
      ...existing,
      status: nextStatus,
      updatedAt: now,
    }),
    storage,
  )
}

export function deleteProjectRecord(
  projects,
  id,
  storage = getDefaultStorage(),
) {
  const exists = projects.some((item) => item.id === id)
  if (!exists) {
    return {
      projects,
      deleted: false,
      error: 'The project you tried to delete could not be found.',
    }
  }

  const nextProjects = projects.filter((item) => item.id !== id)
  const result = writeProjectsData(nextProjects, storage)

  return {
    projects: result.ok ? nextProjects : projects,
    deleted: result.ok,
    error: result.error,
  }
}

export function addProjectObjectiveRecord(
  projects,
  projectId,
  title,
  storage = getDefaultStorage(),
) {
  const newObjective = {
    id: generateUniqueId('obj'),
    title: title.trim(),
    completed: false,
  }

  return mutateProject(
    projects,
    projectId,
    (existing, now) => ({
      ...existing,
      objectives: [...existing.objectives, newObjective],
      updatedAt: now,
    }),
    storage,
  )
}

export function updateProjectObjectiveRecord(
  projects,
  projectId,
  objectiveId,
  updates,
  storage = getDefaultStorage(),
) {
  return mutateProject(
    projects,
    projectId,
    (existing, now) => ({
      ...existing,
      objectives: existing.objectives.map((objective) => {
        if (objective.id !== objectiveId) return objective
        return {
          ...objective,
          title:
            typeof updates.title === 'string'
              ? updates.title.trim()
              : objective.title,
          completed:
            typeof updates.completed === 'boolean'
              ? updates.completed
              : objective.completed,
        }
      }),
      updatedAt: now,
    }),
    storage,
  )
}

export function deleteProjectObjectiveRecord(
  projects,
  projectId,
  objectiveId,
  storage = getDefaultStorage(),
) {
  return mutateProject(
    projects,
    projectId,
    (existing, now) => ({
      ...existing,
      objectives: existing.objectives.filter(
        (objective) => objective.id !== objectiveId,
      ),
      updatedAt: now,
    }),
    storage,
  )
}

export function setProjectNoteLinksRecord(
  projects,
  projectId,
  noteIds,
  storage = getDefaultStorage(),
) {
  return mutateProject(
    projects,
    projectId,
    (existing, now) => ({
      ...existing,
      relatedNoteIds: normaliseIdList(noteIds),
      updatedAt: now,
    }),
    storage,
  )
}

export function unlinkProjectNoteRecord(
  projects,
  projectId,
  noteId,
  storage = getDefaultStorage(),
) {
  return mutateProject(
    projects,
    projectId,
    (existing, now) => ({
      ...existing,
      relatedNoteIds: existing.relatedNoteIds.filter((id) => id !== noteId),
      updatedAt: now,
    }),
    storage,
  )
}

export function setProjectLearningPathLinksRecord(
  projects,
  projectId,
  learningPathIds,
  storage = getDefaultStorage(),
) {
  return mutateProject(
    projects,
    projectId,
    (existing, now) => ({
      ...existing,
      relatedLearningPathIds: normaliseIdList(learningPathIds),
      updatedAt: now,
    }),
    storage,
  )
}

export function unlinkProjectLearningPathRecord(
  projects,
  projectId,
  learningPathId,
  storage = getDefaultStorage(),
) {
  return mutateProject(
    projects,
    projectId,
    (existing, now) => ({
      ...existing,
      relatedLearningPathIds: existing.relatedLearningPathIds.filter(
        (id) => id !== learningPathId,
      ),
      updatedAt: now,
    }),
    storage,
  )
}

export function updateProjectDocumentationRecord(
  projects,
  projectId,
  documentation,
  storage = getDefaultStorage(),
) {
  return mutateProject(
    projects,
    projectId,
    (existing, now) => ({
      ...existing,
      documentation: typeof documentation === 'string' ? documentation : '',
      updatedAt: now,
    }),
    storage,
  )
}
