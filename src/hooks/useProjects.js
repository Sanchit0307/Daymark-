import { useCallback, useEffect, useRef, useState } from 'react'
import { useRepositories } from './useRepositories.js'

export function useProjects() {
  const { projects: projectsRepo } = useRepositories()
  const [projectsState, setProjectsState] = useState({
    projects: [],
    status: 'loading',
    notice: null,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const isMountedRef = useRef(true)
  const requestVersionRef = useRef(0)

  const loadProjects = useCallback(async () => {
    const requestId = ++requestVersionRef.current
    setIsLoading(true)

    try {
      const result = await projectsRepo.listProjects()
      if (!isMountedRef.current || requestId !== requestVersionRef.current) {
        return
      }

      setProjectsState({
        projects: result.projects,
        status: result.status,
        notice: result.notice,
      })
      setError(result.error ?? null)
    } catch {
      if (!isMountedRef.current || requestId !== requestVersionRef.current) {
        return
      }
      setError('Failed to load projects.')
    } finally {
      if (isMountedRef.current && requestId === requestVersionRef.current) {
        setIsLoading(false)
      }
    }
  }, [projectsRepo])

  useEffect(() => {
    isMountedRef.current = true
    const requestId = ++requestVersionRef.current

    projectsRepo
      .listProjects()
      .then((result) => {
        if (!isMountedRef.current || requestId !== requestVersionRef.current) {
          return
        }
        setProjectsState({
          projects: result.projects,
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
        setError('Failed to load projects.')
        setIsLoading(false)
      })

    const unsubscribe = projectsRepo.subscribe(() => {
      loadProjects()
    })

    return () => {
      isMountedRef.current = false
      unsubscribe()
    }
  }, [projectsRepo, loadProjects])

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
          project: null,
          deleted: false,
          error: result.error ?? fallbackMessage,
        }
      }

      if (isMountedRef.current && requestId === requestVersionRef.current) {
        setError(null)
        setProjectsState({
          projects: result.projects,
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
        project: null,
        deleted: false,
        error: fallbackMessage,
      }
    }
  }, [])

  const createProject = useCallback(
    (draft) =>
      runMutation(
        () => projectsRepo.createProject(draft),
        'Failed to create project.',
      ),
    [projectsRepo, runMutation],
  )

  const updateProject = useCallback(
    (id, draft) =>
      runMutation(
        () => projectsRepo.updateProject(id, draft),
        'Failed to update project.',
      ),
    [projectsRepo, runMutation],
  )

  const changeProjectStatus = useCallback(
    (id, status) =>
      runMutation(
        () => projectsRepo.updateProjectStatus(id, status),
        'Failed to update project status.',
      ),
    [projectsRepo, runMutation],
  )

  const deleteProject = useCallback(
    (id) =>
      runMutation(
        () => projectsRepo.deleteProject(id),
        'Failed to delete project.',
      ),
    [projectsRepo, runMutation],
  )

  const addObjective = useCallback(
    (projectId, title) =>
      runMutation(
        () => projectsRepo.addObjective(projectId, title),
        'Failed to add objective.',
      ),
    [projectsRepo, runMutation],
  )

  const updateObjective = useCallback(
    (projectId, objectiveId, updates) =>
      runMutation(
        () => projectsRepo.updateObjective(projectId, objectiveId, updates),
        'Failed to update objective.',
      ),
    [projectsRepo, runMutation],
  )

  const deleteObjective = useCallback(
    (projectId, objectiveId) =>
      runMutation(
        () => projectsRepo.deleteObjective(projectId, objectiveId),
        'Failed to delete objective.',
      ),
    [projectsRepo, runMutation],
  )

  const setNoteLinks = useCallback(
    (projectId, noteIds) =>
      runMutation(
        () => projectsRepo.setNoteLinks(projectId, noteIds),
        'Failed to update Knowledge Vault connections.',
      ),
    [projectsRepo, runMutation],
  )

  const unlinkNote = useCallback(
    (projectId, noteId) =>
      runMutation(
        () => projectsRepo.unlinkNote(projectId, noteId),
        'Failed to unlink Knowledge Vault entry.',
      ),
    [projectsRepo, runMutation],
  )

  const setLearningPathLinks = useCallback(
    (projectId, learningPathIds) =>
      runMutation(
        () => projectsRepo.setLearningPathLinks(projectId, learningPathIds),
        'Failed to update Learning Hub connections.',
      ),
    [projectsRepo, runMutation],
  )

  const unlinkLearningPath = useCallback(
    (projectId, learningPathId) =>
      runMutation(
        () => projectsRepo.unlinkLearningPath(projectId, learningPathId),
        'Failed to unlink learning path.',
      ),
    [projectsRepo, runMutation],
  )

  const updateDocumentation = useCallback(
    (projectId, documentation) =>
      runMutation(
        () => projectsRepo.updateDocumentation(projectId, documentation),
        'Failed to save documentation.',
      ),
    [projectsRepo, runMutation],
  )

  const dismissNotice = useCallback(() => {
    setError(null)
    setProjectsState((prev) => ({ ...prev, notice: null }))
  }, [])

  return {
    projects: projectsState.projects,
    isLoading,
    error,
    storageNotice: error ?? projectsState.notice,
    reload: loadProjects,
    createProject,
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
  }
}
