import {
  ACTIVE_PROJECT_STATUSES,
  VALID_PROJECT_STATUSES,
} from '../data/projectsConstants.js'
import { isValidTargetDate } from './learningHubUtils.js'
import { generateUniqueId } from './storage.js'

export function normaliseTechnologies(input) {
  const rawItems = Array.isArray(input)
    ? input
    : typeof input === 'string'
      ? input.split(',')
      : []

  const seen = new Set()
  const result = []

  for (const item of rawItems) {
    if (typeof item !== 'string') continue
    const cleaned = item.trim()
    const key = cleaned.toLowerCase()
    if (!cleaned || seen.has(key)) continue
    seen.add(key)
    result.push(cleaned)
  }

  return result
}

export function normaliseIdList(input) {
  if (!Array.isArray(input)) return []

  const seen = new Set()
  const result = []
  for (const item of input) {
    if (typeof item !== 'string') continue
    const cleaned = item.trim()
    if (!cleaned || seen.has(cleaned)) continue
    seen.add(cleaned)
    result.push(cleaned)
  }
  return result
}

export function normaliseObjectives(input) {
  if (!Array.isArray(input)) return []

  const seen = new Set()
  const result = []
  for (const item of input) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue
    const title = typeof item.title === 'string' ? item.title.trim() : ''
    if (!title) continue

    const id =
      typeof item.id === 'string' && item.id.trim()
        ? item.id.trim()
        : generateUniqueId('obj')
    if (seen.has(id)) continue
    seen.add(id)

    result.push({
      id,
      title,
      completed: Boolean(item.completed),
    })
  }
  return result
}

export function calculateObjectiveProgress(objectives) {
  const list = Array.isArray(objectives) ? objectives : []
  const total = list.length
  const completed = list.filter((item) => item.completed).length
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100)

  return {
    total,
    completed,
    percentage,
  }
}

export function collectAvailableTechnologies(projects) {
  const techMap = new Map()
  for (const project of projects) {
    for (const tech of project.technologies ?? []) {
      const key = tech.toLowerCase()
      if (!techMap.has(key)) {
        techMap.set(key, tech)
      }
    }
  }
  return Array.from(techMap.values()).sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: 'base' }),
  )
}

export function countProjectsByStatus(projects) {
  const counts = {
    all: projects.length,
    planning: 0,
    'in-progress': 0,
    completed: 0,
    archived: 0,
  }

  for (const project of projects) {
    if (project.status in counts) {
      counts[project.status] += 1
    }
  }
  return counts
}

export function filterProjects(
  projects,
  { scope = 'all', search = '', status = 'all', technology = 'all' } = {},
) {
  const query = search.trim().toLowerCase()
  const selectedTech =
    technology && technology !== 'all' ? technology.toLowerCase() : null

  return projects
    .filter((project) => {
      if (scope === 'active' && !ACTIVE_PROJECT_STATUSES.has(project.status)) {
        return false
      }

      if (scope === 'archived' && project.status !== 'archived') {
        return false
      }

      if (status && status !== 'all' && project.status !== status) {
        return false
      }

      if (selectedTech) {
        const hasTech = (project.technologies ?? []).some(
          (tech) => tech.toLowerCase() === selectedTech,
        )
        if (!hasTech) return false
      }

      if (query) {
        const haystack = [
          project.name,
          project.description,
          ...(project.technologies ?? []),
        ]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(query)) return false
      }

      return true
    })
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
}

export function validateProjectDraft(draft) {
  const errors = {}
  const name = typeof draft?.name === 'string' ? draft.name.trim() : ''
  const startDate =
    typeof draft?.startDate === 'string' ? draft.startDate.trim() : ''
  const targetDate =
    typeof draft?.targetDate === 'string' ? draft.targetDate.trim() : ''

  if (!name) {
    errors.name = 'Project name is required.'
  } else if (name.length > 120) {
    errors.name = 'Project name must be 120 characters or fewer.'
  }

  if (draft?.status && !VALID_PROJECT_STATUSES.has(draft.status)) {
    errors.status = 'Select a valid project status.'
  }

  if (startDate && !isValidTargetDate(startDate)) {
    errors.startDate = 'Enter a valid start date.'
  }

  if (targetDate && !isValidTargetDate(targetDate)) {
    errors.targetDate = 'Enter a valid target date.'
  }

  if (
    startDate &&
    targetDate &&
    !errors.startDate &&
    !errors.targetDate &&
    targetDate < startDate
  ) {
    errors.targetDate = 'Target date cannot be earlier than start date.'
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  }
}

export function validateObjectiveTitle(title) {
  const cleaned = typeof title === 'string' ? title.trim() : ''
  if (!cleaned) {
    return { valid: false, error: 'Objective title is required.' }
  }
  if (cleaned.length > 200) {
    return {
      valid: false,
      error: 'Objective title must be 200 characters or fewer.',
    }
  }
  return { valid: true, error: null }
}
