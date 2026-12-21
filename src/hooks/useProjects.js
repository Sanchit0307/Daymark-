import { useCallback, useEffect, useState } from 'react'
import { PROJECTS_STORAGE_KEY } from '../data/projectsConstants.js'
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
} from '../lib/projectsStorage.js'

export function useProjects() {
  const [projectsState, setProjectsState] = useState(() => readProjectsData())
  const [storageError, setStorageError] = useState(null)

  useEffect(() => {
    function handleStorageSync(event) {
      if (event.key === PROJECTS_STORAGE_KEY || event.key === null) {
        setProjectsState(readProjectsData())
      }
    }

    window.addEventListener('storage', handleStorageSync)
    return () => window.removeEventListener('storage', handleStorageSync)
  }, [])

  const applyResult = useCallback((result) => {
    if (result.error) {
      setStorageError(result.error)
      return false
    }

    setStorageError(null)
    setProjectsState({
      projects: result.projects,
      status: 'ok',
      notice: null,
    })
    return true
  }, [])

  const createProject = useCallback(
    (draft) => {
      const result = createProjectRecord(projectsState.projects, draft)
      const ok = applyResult(result)
      return { ok, project: result.project, error: result.error }
    },
    [projectsState.projects, applyResult],
  )

  const updateProject = useCallback(
    (id, draft) => {
      const result = updateProjectRecord(projectsState.projects, id, draft)
      const ok = applyResult(result)
      return { ok, project: result.project, error: result.error }
    },
    [projectsState.projects, applyResult],
  )

  const changeProjectStatus = useCallback(
    (id, status) => {
      const result = updateProjectStatusRecord(
        projectsState.projects,
        id,
        status,
      )
      const ok = applyResult(result)
      return { ok, project: result.project, error: result.error }
    },
    [projectsState.projects, applyResult],
  )

  const deleteProject = useCallback(
    (id) => {
      const result = deleteProjectRecord(projectsState.projects, id)
      const ok = applyResult(result)
      return { ok, deleted: result.deleted, error: result.error }
    },
    [projectsState.projects, applyResult],
  )

  const addObjective = useCallback(
    (projectId, title) => {
      const result = addProjectObjectiveRecord(
        projectsState.projects,
        projectId,
        title,
      )
      const ok = applyResult(result)
      return { ok, project: result.project, error: result.error }
    },
    [projectsState.projects, applyResult],
  )

  const updateObjective = useCallback(
    (projectId, objectiveId, updates) => {
      const result = updateProjectObjectiveRecord(
        projectsState.projects,
        projectId,
        objectiveId,
        updates,
      )
      const ok = applyResult(result)
      return { ok, project: result.project, error: result.error }
    },
    [projectsState.projects, applyResult],
  )

  const deleteObjective = useCallback(
    (projectId, objectiveId) => {
      const result = deleteProjectObjectiveRecord(
        projectsState.projects,
        projectId,
        objectiveId,
      )
      const ok = applyResult(result)
      return { ok, project: result.project, error: result.error }
    },
    [projectsState.projects, applyResult],
  )

  const setNoteLinks = useCallback(
    (projectId, noteIds) => {
      const result = setProjectNoteLinksRecord(
        projectsState.projects,
        projectId,
        noteIds,
      )
      const ok = applyResult(result)
      return { ok, project: result.project, error: result.error }
    },
    [projectsState.projects, applyResult],
  )

  const unlinkNote = useCallback(
    (projectId, noteId) => {
      const result = unlinkProjectNoteRecord(
        projectsState.projects,
        projectId,
        noteId,
      )
      const ok = applyResult(result)
      return { ok, project: result.project, error: result.error }
    },
    [projectsState.projects, applyResult],
  )

  const setLearningPathLinks = useCallback(
    (projectId, learningPathIds) => {
      const result = setProjectLearningPathLinksRecord(
        projectsState.projects,
        projectId,
        learningPathIds,
      )
      const ok = applyResult(result)
      return { ok, project: result.project, error: result.error }
    },
    [projectsState.projects, applyResult],
  )

  const unlinkLearningPath = useCallback(
    (projectId, learningPathId) => {
      const result = unlinkProjectLearningPathRecord(
        projectsState.projects,
        projectId,
        learningPathId,
      )
      const ok = applyResult(result)
      return { ok, project: result.project, error: result.error }
    },
    [projectsState.projects, applyResult],
  )

  const updateDocumentation = useCallback(
    (projectId, documentation) => {
      const result = updateProjectDocumentationRecord(
        projectsState.projects,
        projectId,
        documentation,
      )
      const ok = applyResult(result)
      return { ok, project: result.project, error: result.error }
    },
    [projectsState.projects, applyResult],
  )

  const dismissNotice = useCallback(() => {
    setStorageError(null)
    setProjectsState((prev) => ({ ...prev, notice: null }))
  }, [])

  return {
    projects: projectsState.projects,
    storageNotice: storageError ?? projectsState.notice,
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
