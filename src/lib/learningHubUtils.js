import { VALID_LEARNING_STATUSES } from '../data/learningHubConstants.js'

export function isValidTargetDate(value) {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  if (!trimmed) return true
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false

  const [year, month, day] = trimmed.split('-').map(Number)
  const parsed = new Date(year, month - 1, day)
  return (
    parsed.getFullYear() === year &&
    parsed.getMonth() === month - 1 &&
    parsed.getDate() === day
  )
}

export function normaliseRelatedNoteIds(input) {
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

export function sortTopicsByOrder(topics) {
  return [...topics].sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order
    return Date.parse(a.createdAt) - Date.parse(b.createdAt)
  })
}

export function deriveLearningPathStatus(pathTopics) {
  if (!Array.isArray(pathTopics) || pathTopics.length === 0) {
    return 'not-started'
  }

  const allCompleted = pathTopics.every((topic) => topic.status === 'completed')
  if (allCompleted) return 'completed'

  const hasStarted = pathTopics.some(
    (topic) => topic.status === 'in-progress' || topic.status === 'completed',
  )
  return hasStarted ? 'in-progress' : 'not-started'
}

export function calculateProgress(pathTopics) {
  const list = Array.isArray(pathTopics) ? pathTopics : []
  const total = list.length
  let completed = 0
  let inProgress = 0
  let notStarted = 0

  for (const topic of list) {
    if (topic.status === 'completed') completed += 1
    else if (topic.status === 'in-progress') inProgress += 1
    else notStarted += 1
  }

  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100)

  return {
    total,
    completed,
    inProgress,
    notStarted,
    percentage,
  }
}

export function groupTopicsByPathId(topics) {
  const map = new Map()
  for (const topic of topics) {
    const existing = map.get(topic.learningPathId) ?? []
    existing.push(topic)
    map.set(topic.learningPathId, existing)
  }

  for (const [key, list] of map.entries()) {
    map.set(key, sortTopicsByOrder(list))
  }
  return map
}

export function enrichLearningPaths(learningPaths, topics) {
  const topicsByPathId = groupTopicsByPathId(topics)

  return learningPaths
    .map((path) => {
      const pathTopics = topicsByPathId.get(path.id) ?? []
      const derivedStatus = deriveLearningPathStatus(pathTopics)
      const progress = calculateProgress(pathTopics)

      return {
        ...path,
        status: derivedStatus,
        topics: pathTopics,
        progress,
      }
    })
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
}

export function getOverallProgressStats(enrichedPaths, topics) {
  const overall = calculateProgress(topics)
  const pathTitleMap = new Map(enrichedPaths.map((p) => [p.id, p.title]))

  const recentlyCompleted = topics
    .filter((topic) => topic.status === 'completed')
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .slice(0, 6)
    .map((topic) => ({
      ...topic,
      learningPathTitle: pathTitleMap.get(topic.learningPathId) ?? 'Unknown path',
    }))

  return {
    totalPaths: enrichedPaths.length,
    totalTopics: overall.total,
    completedTopics: overall.completed,
    inProgressTopics: overall.inProgress,
    notStartedTopics: overall.notStarted,
    overallPercentage: overall.percentage,
    completedPaths: enrichedPaths.filter((p) => p.status === 'completed').length,
    recentlyCompleted,
  }
}

export function countPathsByStatus(enrichedPaths) {
  const counts = {
    all: enrichedPaths.length,
    'not-started': 0,
    'in-progress': 0,
    completed: 0,
  }

  for (const path of enrichedPaths) {
    if (path.status in counts) {
      counts[path.status] += 1
    }
  }
  return counts
}

export function filterLearningPaths(
  enrichedPaths,
  { search = '', status = 'all' } = {},
) {
  const query = search.trim().toLowerCase()

  return enrichedPaths.filter((path) => {
    if (status && status !== 'all' && path.status !== status) {
      return false
    }

    if (query) {
      const haystack = [path.title, path.description, path.goal]
        .join(' ')
        .toLowerCase()
      if (!haystack.includes(query)) return false
    }

    return true
  })
}

export function filterTopics(
  topics,
  { search = '', learningPathId = 'all', status = 'all', pathTitleMap = new Map() } = {},
) {
  const query = search.trim().toLowerCase()

  return topics
    .filter((topic) => {
      if (
        learningPathId &&
        learningPathId !== 'all' &&
        topic.learningPathId !== learningPathId
      ) {
        return false
      }

      if (status && status !== 'all' && topic.status !== status) {
        return false
      }

      if (query) {
        const pathTitle = pathTitleMap.get(topic.learningPathId) ?? ''
        const haystack = [topic.title, topic.description, pathTitle]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(query)) return false
      }

      return true
    })
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
}

export function validateLearningPathDraft(draft) {
  const errors = {}
  const title = typeof draft?.title === 'string' ? draft.title.trim() : ''
  const targetDate =
    typeof draft?.targetDate === 'string' ? draft.targetDate.trim() : ''

  if (!title) {
    errors.title = 'Title is required.'
  } else if (title.length > 120) {
    errors.title = 'Title must be 120 characters or fewer.'
  }

  if (targetDate && !isValidTargetDate(targetDate)) {
    errors.targetDate = 'Enter a valid target date.'
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  }
}

export function validateTopicDraft(draft, { requireLearningPath = false } = {}) {
  const errors = {}
  const title = typeof draft?.title === 'string' ? draft.title.trim() : ''

  if (!title) {
    errors.title = 'Topic title is required.'
  } else if (title.length > 140) {
    errors.title = 'Topic title must be 140 characters or fewer.'
  }

  if (draft?.status && !VALID_LEARNING_STATUSES.has(draft.status)) {
    errors.status = 'Select a valid status.'
  }

  if (requireLearningPath && !draft?.learningPathId) {
    errors.learningPathId = 'Select a learning path.'
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  }
}
