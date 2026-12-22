import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  enrichLearningPaths,
  getOverallProgressStats,
} from '../lib/learningHubUtils.js'
import { useRepositories } from './useRepositories.js'

export function useLearningHub() {
  const { learningHub } = useRepositories()
  const [hubState, setHubState] = useState({
    learningPaths: [],
    topics: [],
    status: 'loading',
    notice: null,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const isMountedRef = useRef(true)
  const requestVersionRef = useRef(0)

  const loadData = useCallback(async () => {
    const requestId = ++requestVersionRef.current
    setIsLoading(true)

    try {
      const result = await learningHub.listData()
      if (!isMountedRef.current || requestId !== requestVersionRef.current) {
        return
      }

      setHubState({
        learningPaths: result.learningPaths,
        topics: result.topics,
        status: result.status,
        notice: result.notice,
      })
      setError(result.error ?? null)
    } catch {
      if (!isMountedRef.current || requestId !== requestVersionRef.current) {
        return
      }
      setError('Failed to load Learning Hub data.')
    } finally {
      if (isMountedRef.current && requestId === requestVersionRef.current) {
        setIsLoading(false)
      }
    }
  }, [learningHub])

  useEffect(() => {
    isMountedRef.current = true
    const requestId = ++requestVersionRef.current

    learningHub
      .listData()
      .then((result) => {
        if (!isMountedRef.current || requestId !== requestVersionRef.current) {
          return
        }
        setHubState({
          learningPaths: result.learningPaths,
          topics: result.topics,
          status: result.status,
          notice: result.notice,
        })
        setError(result.error ?? null)
        setIsLoading(false)
      })
      .catch(() => {
        if (!isMountedRef.current || requestId !== requestVersionRef.current) {
          return
        }
        setError('Failed to load Learning Hub data.')
        setIsLoading(false)
      })

    const unsubscribe = learningHub.subscribe(() => {
      loadData()
    })

    return () => {
      isMountedRef.current = false
      unsubscribe()
    }
  }, [learningHub, loadData])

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

  const runMutation = useCallback(async (operation, fallbackMessage) => {
    const requestId = ++requestVersionRef.current

    try {
      const result = await operation()
      if (!result.ok) {
        if (isMountedRef.current && requestId === requestVersionRef.current) {
          setError(result.error ?? fallbackMessage)
        }
        return {
          ok: false,
          learningPath: null,
          topic: null,
          moved: false,
          deleted: false,
          error: result.error ?? fallbackMessage,
        }
      }

      if (isMountedRef.current && requestId === requestVersionRef.current) {
        setError(null)
        setHubState({
          learningPaths: result.learningPaths,
          topics: result.topics,
          status: 'ok',
          notice: null,
        })
        setIsLoading(false)
      }
      return result
    } catch {
      if (isMountedRef.current && requestId === requestVersionRef.current) {
        setError(fallbackMessage)
      }
      return {
        ok: false,
        learningPath: null,
        topic: null,
        moved: false,
        deleted: false,
        error: fallbackMessage,
      }
    }
  }, [])

  const createLearningPath = useCallback(
    (draft) =>
      runMutation(
        () => learningHub.createLearningPath(draft),
        'Failed to create learning path.',
      ),
    [learningHub, runMutation],
  )

  const updateLearningPath = useCallback(
    (id, draft) =>
      runMutation(
        () => learningHub.updateLearningPath(id, draft),
        'Failed to update learning path.',
      ),
    [learningHub, runMutation],
  )

  const deleteLearningPath = useCallback(
    (id) =>
      runMutation(
        () => learningHub.deleteLearningPath(id),
        'Failed to delete learning path.',
      ),
    [learningHub, runMutation],
  )

  const createTopic = useCallback(
    (learningPathId, draft) =>
      runMutation(
        () => learningHub.createTopic(learningPathId, draft),
        'Failed to create topic.',
      ),
    [learningHub, runMutation],
  )

  const updateTopic = useCallback(
    (topicId, draft) =>
      runMutation(
        () => learningHub.updateTopic(topicId, draft),
        'Failed to update topic.',
      ),
    [learningHub, runMutation],
  )

  const changeTopicStatus = useCallback(
    (topicId, status) =>
      runMutation(
        () => learningHub.updateTopicStatus(topicId, status),
        'Failed to update topic status.',
      ),
    [learningHub, runMutation],
  )

  const reorderTopic = useCallback(
    (topicId, direction) =>
      runMutation(
        () => learningHub.reorderTopic(topicId, direction),
        'Failed to reorder topic.',
      ),
    [learningHub, runMutation],
  )

  const deleteTopic = useCallback(
    (topicId) =>
      runMutation(
        () => learningHub.deleteTopic(topicId),
        'Failed to delete topic.',
      ),
    [learningHub, runMutation],
  )

  const dismissNotice = useCallback(() => {
    setError(null)
    setHubState((prev) => ({ ...prev, notice: null }))
  }, [])

  return {
    learningPaths: enrichedPaths,
    topics: hubState.topics,
    pathTitleMap,
    overallStats,
    isLoading,
    error,
    storageNotice: error ?? hubState.notice,
    reload: loadData,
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
