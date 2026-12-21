import {
  LEARNING_HUB_STORAGE_KEY,
  LEARNING_HUB_STORAGE_VERSION,
  VALID_LEARNING_STATUSES,
} from '../data/learningHubConstants.js'
import {
  generateUniqueId,
  getDefaultStorage,
  isValidIsoTimestamp,
  readVersionedEnvelope,
  writeVersionedEnvelope,
} from './storage.js'
import {
  deriveLearningPathStatus,
  isValidTargetDate,
  normaliseRelatedNoteIds,
  sortTopicsByOrder,
} from './learningHubUtils.js'

function sanitiseLearningPath(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  if (typeof raw.id !== 'string' || !raw.id.trim()) return null
  if (typeof raw.title !== 'string' || !raw.title.trim()) return null

  const fallbackTime = new Date().toISOString()
  const createdAt = isValidIsoTimestamp(raw.createdAt)
    ? raw.createdAt
    : fallbackTime
  const updatedAt = isValidIsoTimestamp(raw.updatedAt)
    ? raw.updatedAt
    : createdAt
  const targetDate =
    typeof raw.targetDate === 'string' && isValidTargetDate(raw.targetDate)
      ? raw.targetDate.trim()
      : ''

  return {
    id: raw.id.trim(),
    title: raw.title.trim(),
    description: typeof raw.description === 'string' ? raw.description : '',
    goal: typeof raw.goal === 'string' ? raw.goal : '',
    status: VALID_LEARNING_STATUSES.has(raw.status) ? raw.status : 'not-started',
    targetDate,
    createdAt,
    updatedAt,
  }
}

function sanitiseTopic(raw, validPathIds) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  if (typeof raw.id !== 'string' || !raw.id.trim()) return null
  if (typeof raw.learningPathId !== 'string' || !validPathIds.has(raw.learningPathId)) {
    return null
  }
  if (typeof raw.title !== 'string' || !raw.title.trim()) return null

  const fallbackTime = new Date().toISOString()
  const createdAt = isValidIsoTimestamp(raw.createdAt)
    ? raw.createdAt
    : fallbackTime
  const updatedAt = isValidIsoTimestamp(raw.updatedAt)
    ? raw.updatedAt
    : createdAt

  return {
    id: raw.id.trim(),
    learningPathId: raw.learningPathId.trim(),
    title: raw.title.trim(),
    description: typeof raw.description === 'string' ? raw.description : '',
    status: VALID_LEARNING_STATUSES.has(raw.status) ? raw.status : 'not-started',
    order: Number.isFinite(raw.order) ? raw.order : 0,
    relatedNoteIds: normaliseRelatedNoteIds(raw.relatedNoteIds),
    createdAt,
    updatedAt,
  }
}

function syncDerivedStatuses(learningPaths, topics) {
  return learningPaths.map((path) => {
    const pathTopics = topics.filter((topic) => topic.learningPathId === path.id)
    return {
      ...path,
      status: deriveLearningPathStatus(pathTopics),
    }
  })
}

function reindexPathTopics(topics, learningPathId) {
  const ordered = sortTopicsByOrder(
    topics.filter((topic) => topic.learningPathId === learningPathId),
  )
  const orderMap = new Map(ordered.map((topic, index) => [topic.id, index]))

  return topics.map((topic) =>
    orderMap.has(topic.id) ? { ...topic, order: orderMap.get(topic.id) } : topic,
  )
}

export function readLearningHubData(storage = getDefaultStorage()) {
  const emptyResult = { learningPaths: [], topics: [] }
  const { status, envelope, notice } = readVersionedEnvelope(
    LEARNING_HUB_STORAGE_KEY,
    LEARNING_HUB_STORAGE_VERSION,
    'Learning Hub data',
    storage,
  )

  if (status !== 'ok') {
    return { ...emptyResult, status, notice }
  }

  if (!Array.isArray(envelope.learningPaths) || !Array.isArray(envelope.topics)) {
    return {
      ...emptyResult,
      status: 'corrupted',
      notice:
        'Stored Learning Hub data has an unexpected format. Showing an empty workspace until new items are saved.',
    }
  }

  const learningPaths = []
  let droppedCount = 0

  for (const item of envelope.learningPaths) {
    const clean = sanitiseLearningPath(item)
    if (clean) {
      learningPaths.push(clean)
    } else {
      droppedCount += 1
    }
  }

  const validPathIds = new Set(learningPaths.map((path) => path.id))
  const topics = []

  for (const item of envelope.topics) {
    const clean = sanitiseTopic(item, validPathIds)
    if (clean) {
      topics.push(clean)
    } else {
      droppedCount += 1
    }
  }

  return {
    learningPaths: syncDerivedStatuses(learningPaths, topics),
    topics,
    status: droppedCount > 0 ? 'partial' : 'ok',
    notice:
      droppedCount > 0
        ? `Skipped ${droppedCount} malformed stored Learning Hub ${droppedCount === 1 ? 'record' : 'records'}.`
        : null,
  }
}

export function writeLearningHubData(
  { learningPaths, topics },
  storage = getDefaultStorage(),
) {
  return writeVersionedEnvelope(
    LEARNING_HUB_STORAGE_KEY,
    {
      version: LEARNING_HUB_STORAGE_VERSION,
      learningPaths,
      topics,
    },
    storage,
  )
}

export function createLearningPathRecord(
  data,
  draft,
  storage = getDefaultStorage(),
) {
  const now = new Date().toISOString()
  const newPath = {
    id: generateUniqueId('lp'),
    title: draft.title.trim(),
    description: (draft.description ?? '').trim(),
    goal: (draft.goal ?? '').trim(),
    status: 'not-started',
    targetDate: (draft.targetDate ?? '').trim(),
    createdAt: now,
    updatedAt: now,
  }

  const nextData = {
    learningPaths: [newPath, ...data.learningPaths],
    topics: data.topics,
  }
  const result = writeLearningHubData(nextData, storage)

  return {
    data: result.ok ? nextData : data,
    learningPath: result.ok ? newPath : null,
    error: result.error,
  }
}

export function updateLearningPathRecord(
  data,
  id,
  draft,
  storage = getDefaultStorage(),
) {
  const existing = data.learningPaths.find((path) => path.id === id)
  if (!existing) {
    return {
      data,
      learningPath: null,
      error: 'The learning path you tried to update could not be found.',
    }
  }

  const pathTopics = data.topics.filter((topic) => topic.learningPathId === id)
  const updatedPath = {
    ...existing,
    title: draft.title.trim(),
    description: (draft.description ?? '').trim(),
    goal: (draft.goal ?? '').trim(),
    targetDate: (draft.targetDate ?? '').trim(),
    status: deriveLearningPathStatus(pathTopics),
    updatedAt: new Date().toISOString(),
  }

  const nextData = {
    learningPaths: data.learningPaths.map((path) =>
      path.id === id ? updatedPath : path,
    ),
    topics: data.topics,
  }
  const result = writeLearningHubData(nextData, storage)

  return {
    data: result.ok ? nextData : data,
    learningPath: result.ok ? updatedPath : null,
    error: result.error,
  }
}

export function deleteLearningPathRecord(
  data,
  id,
  storage = getDefaultStorage(),
) {
  const exists = data.learningPaths.some((path) => path.id === id)
  if (!exists) {
    return {
      data,
      deleted: false,
      error: 'The learning path you tried to delete could not be found.',
    }
  }

  const nextData = {
    learningPaths: data.learningPaths.filter((path) => path.id !== id),
    topics: data.topics.filter((topic) => topic.learningPathId !== id),
  }
  const result = writeLearningHubData(nextData, storage)

  return {
    data: result.ok ? nextData : data,
    deleted: result.ok,
    error: result.error,
  }
}

export function createTopicRecord(
  data,
  learningPathId,
  draft,
  storage = getDefaultStorage(),
) {
  const parentExists = data.learningPaths.some(
    (path) => path.id === learningPathId,
  )
  if (!parentExists) {
    return {
      data,
      topic: null,
      error: 'The selected learning path could not be found.',
    }
  }

  const now = new Date().toISOString()
  const siblingTopics = data.topics.filter(
    (topic) => topic.learningPathId === learningPathId,
  )
  const nextOrder =
    siblingTopics.length === 0
      ? 0
      : Math.max(...siblingTopics.map((topic) => topic.order)) + 1

  const newTopic = {
    id: generateUniqueId('tp'),
    learningPathId,
    title: draft.title.trim(),
    description: (draft.description ?? '').trim(),
    status: VALID_LEARNING_STATUSES.has(draft.status)
      ? draft.status
      : 'not-started',
    order: nextOrder,
    relatedNoteIds: normaliseRelatedNoteIds(draft.relatedNoteIds),
    createdAt: now,
    updatedAt: now,
  }

  const nextTopics = [...data.topics, newTopic]
  const nextPaths = syncDerivedStatuses(
    data.learningPaths.map((path) =>
      path.id === learningPathId ? { ...path, updatedAt: now } : path,
    ),
    nextTopics,
  )
  const nextData = { learningPaths: nextPaths, topics: nextTopics }
  const result = writeLearningHubData(nextData, storage)

  return {
    data: result.ok ? nextData : data,
    topic: result.ok ? newTopic : null,
    error: result.error,
  }
}

export function updateTopicRecord(
  data,
  topicId,
  draft,
  storage = getDefaultStorage(),
) {
  const existing = data.topics.find((topic) => topic.id === topicId)
  if (!existing) {
    return {
      data,
      topic: null,
      error: 'The topic you tried to update could not be found.',
    }
  }

  const now = new Date().toISOString()
  const updatedTopic = {
    ...existing,
    title: draft.title.trim(),
    description: (draft.description ?? '').trim(),
    status: VALID_LEARNING_STATUSES.has(draft.status)
      ? draft.status
      : existing.status,
    relatedNoteIds:
      draft.relatedNoteIds !== undefined
        ? normaliseRelatedNoteIds(draft.relatedNoteIds)
        : existing.relatedNoteIds,
    updatedAt: now,
  }

  const nextTopics = data.topics.map((topic) =>
    topic.id === topicId ? updatedTopic : topic,
  )
  const nextPaths = syncDerivedStatuses(
    data.learningPaths.map((path) =>
      path.id === existing.learningPathId ? { ...path, updatedAt: now } : path,
    ),
    nextTopics,
  )
  const nextData = { learningPaths: nextPaths, topics: nextTopics }
  const result = writeLearningHubData(nextData, storage)

  return {
    data: result.ok ? nextData : data,
    topic: result.ok ? updatedTopic : null,
    error: result.error,
  }
}

export function updateTopicStatusRecord(
  data,
  topicId,
  nextStatus,
  storage = getDefaultStorage(),
) {
  const existing = data.topics.find((topic) => topic.id === topicId)
  if (!existing) {
    return {
      data,
      topic: null,
      error: 'The topic you tried to update could not be found.',
    }
  }

  return updateTopicRecord(
    data,
    topicId,
    {
      title: existing.title,
      description: existing.description,
      status: nextStatus,
      relatedNoteIds: existing.relatedNoteIds,
    },
    storage,
  )
}

export function reorderTopicRecord(
  data,
  topicId,
  direction,
  storage = getDefaultStorage(),
) {
  const target = data.topics.find((topic) => topic.id === topicId)
  if (!target) {
    return { data, moved: false, error: 'Topic could not be found.' }
  }

  const ordered = sortTopicsByOrder(
    data.topics.filter(
      (topic) => topic.learningPathId === target.learningPathId,
    ),
  )
  const currentIndex = ordered.findIndex((topic) => topic.id === topicId)
  const swapIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1

  if (swapIndex < 0 || swapIndex >= ordered.length) {
    return { data, moved: false, error: null }
  }

  const reordered = [...ordered]
  const [movedItem] = reordered.splice(currentIndex, 1)
  reordered.splice(swapIndex, 0, movedItem)

  const orderMap = new Map(reordered.map((topic, index) => [topic.id, index]))
  const nextTopics = data.topics.map((topic) =>
    orderMap.has(topic.id) ? { ...topic, order: orderMap.get(topic.id) } : topic,
  )

  const nextData = {
    learningPaths: data.learningPaths,
    topics: nextTopics,
  }
  const result = writeLearningHubData(nextData, storage)

  return {
    data: result.ok ? nextData : data,
    moved: result.ok,
    error: result.error,
  }
}

export function deleteTopicRecord(
  data,
  topicId,
  storage = getDefaultStorage(),
) {
  const target = data.topics.find((topic) => topic.id === topicId)
  if (!target) {
    return {
      data,
      deleted: false,
      error: 'The topic you tried to delete could not be found.',
    }
  }

  const now = new Date().toISOString()
  const remaining = reindexPathTopics(
    data.topics.filter((topic) => topic.id !== topicId),
    target.learningPathId,
  )
  const nextPaths = syncDerivedStatuses(
    data.learningPaths.map((path) =>
      path.id === target.learningPathId ? { ...path, updatedAt: now } : path,
    ),
    remaining,
  )

  const nextData = { learningPaths: nextPaths, topics: remaining }
  const result = writeLearningHubData(nextData, storage)

  return {
    data: result.ok ? nextData : data,
    deleted: result.ok,
    error: result.error,
  }
}
