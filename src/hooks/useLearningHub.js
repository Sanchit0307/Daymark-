import { useCallback, useEffect, useMemo, useState } from 'react'
import { LEARNING_HUB_STORAGE_KEY } from '../data/learningHubConstants.js'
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
} from '../lib/learningHubStorage.js'
import {
  enrichLearningPaths,
  getOverallProgressStats,
} from '../lib/learningHubUtils.js'

export function useLearningHub() {
  const [hubState, setHubState] = useState(() => readLearningHubData())
  const [storageError, setStorageError] = useState(null)

  useEffect(() => {
    function handleStorageSync(event) {
      if (event.key === LEARNING_HUB_STORAGE_KEY || event.key === null) {
        setHubState(readLearningHubData())
      }
    }

    window.addEventListener('storage', handleStorageSync)
    return () => window.removeEventListener('storage', handleStorageSync)
  }, [])

  const rawData = useMemo(
    () => ({
      learningPaths: hubState.learningPaths,
      topics: hubState.topics,
    }),
    [hubState.learningPaths, hubState.topics],
  )

  const enrichedPaths = useMemo(
    () => enrichLearningPaths(hubState.learningPaths, hubState.topics),
    [hubState.learningPaths, hubState.topics],
  )

  const pathTitleMap = useMemo(
    () => new Map(enrichedPaths.map((path) => [path.id, path.title])),
    [enrichedPaths],
  )

  const overallStats = useMemo(
    () => getOverallProgressStats(enrichedPaths, hubState.topics),
    [enrichedPaths, hubState.topics],
  )

  const applyResult = useCallback((result) => {
    if (result.error) {
      setStorageError(result.error)
      return false
    }
    setStorageError(null)
    setHubState({
      learningPaths: result.data.learningPaths,
      topics: result.data.topics,
      status: 'ok',
      notice: null,
    })
    return true
  }, [])

  const createLearningPath = useCallback(
    (draft) => {
      const result = createLearningPathRecord(rawData, draft)
      const ok = applyResult(result)
      return { ok, learningPath: result.learningPath, error: result.error }
    },
    [rawData, applyResult],
  )

  const updateLearningPath = useCallback(
    (id, draft) => {
      const result = updateLearningPathRecord(rawData, id, draft)
      const ok = applyResult(result)
      return { ok, learningPath: result.learningPath, error: result.error }
    },
    [rawData, applyResult],
  )

  const deleteLearningPath = useCallback(
    (id) => {
      const result = deleteLearningPathRecord(rawData, id)
      const ok = applyResult(result)
      return { ok, deleted: result.deleted, error: result.error }
    },
    [rawData, applyResult],
  )

  const createTopic = useCallback(
    (learningPathId, draft) => {
      const result = createTopicRecord(rawData, learningPathId, draft)
      const ok = applyResult(result)
      return { ok, topic: result.topic, error: result.error }
    },
    [rawData, applyResult],
  )

  const updateTopic = useCallback(
    (topicId, draft) => {
      const result = updateTopicRecord(rawData, topicId, draft)
      const ok = applyResult(result)
      return { ok, topic: result.topic, error: result.error }
    },
    [rawData, applyResult],
  )

  const changeTopicStatus = useCallback(
    (topicId, status) => {
      const result = updateTopicStatusRecord(rawData, topicId, status)
      const ok = applyResult(result)
      return { ok, topic: result.topic, error: result.error }
    },
    [rawData, applyResult],
  )

  const reorderTopic = useCallback(
    (topicId, direction) => {
      const result = reorderTopicRecord(rawData, topicId, direction)
      const ok = applyResult(result)
      return { ok, moved: result.moved, error: result.error }
    },
    [rawData, applyResult],
  )

  const deleteTopic = useCallback(
    (topicId) => {
      const result = deleteTopicRecord(rawData, topicId)
      const ok = applyResult(result)
      return { ok, deleted: result.deleted, error: result.error }
    },
    [rawData, applyResult],
  )

  const dismissNotice = useCallback(() => {
    setStorageError(null)
    setHubState((prev) => ({ ...prev, notice: null }))
  }, [])

  return {
    learningPaths: enrichedPaths,
    topics: hubState.topics,
    pathTitleMap,
    overallStats,
    storageNotice: storageError ?? hubState.notice,
    createLearningPath,
    updateLearningPath,
    deleteLearningPath,
    createTopic,
    updateTopic,
    changeTopicStatus,
    reorderTopic,
    deleteTopic,
    dismissNotice,
  }
}
