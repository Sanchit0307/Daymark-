import { useCallback, useEffect, useRef, useState } from 'react'
import { useRepositories } from './useRepositories.js'

export function useKnowledgeVault() {
  const { knowledgeVault } = useRepositories()
  const [vaultState, setVaultState] = useState({
    entries: [],
    status: 'loading',
    notice: null,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const isMountedRef = useRef(true)
  const requestVersionRef = useRef(0)

  const loadEntries = useCallback(async () => {
    const requestId = ++requestVersionRef.current
    setIsLoading(true)

    try {
      const result = await knowledgeVault.listEntries()
      if (!isMountedRef.current || requestId !== requestVersionRef.current) {
        return
      }

      setVaultState({
        entries: result.entries,
        status: result.status,
        notice: result.notice,
      })
      setError(result.error ?? null)
    } catch {
      if (!isMountedRef.current || requestId !== requestVersionRef.current) {
        return
      }
      setError('Failed to load Knowledge Vault entries.')
    } finally {
      if (isMountedRef.current && requestId === requestVersionRef.current) {
        setIsLoading(false)
      }
    }
  }, [knowledgeVault])

  useEffect(() => {
    isMountedRef.current = true
    const requestId = ++requestVersionRef.current

    knowledgeVault
      .listEntries()
      .then((result) => {
        if (!isMountedRef.current || requestId !== requestVersionRef.current) {
          return
        }
        setVaultState({
          entries: result.entries,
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
        setError('Failed to load Knowledge Vault entries.')
        setIsLoading(false)
      })

    const unsubscribe = knowledgeVault.subscribe(() => {
      loadEntries()
    })

    return () => {
      isMountedRef.current = false
      unsubscribe()
    }
  }, [knowledgeVault, loadEntries])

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
          entry: null,
          deleted: false,
          error: result.error ?? fallbackMessage,
        }
      }

      if (isMountedRef.current && requestId === requestVersionRef.current) {
        setError(null)
        setVaultState({
          entries: result.entries,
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
        entry: null,
        deleted: false,
        error: fallbackMessage,
      }
    }
  }, [])

  const createEntry = useCallback(
    (draft) =>
      runMutation(
        () => knowledgeVault.createEntry(draft),
        'Failed to create entry.',
      ),
    [knowledgeVault, runMutation],
  )

  const updateEntry = useCallback(
    (id, draft) =>
      runMutation(
        () => knowledgeVault.updateEntry(id, draft),
        'Failed to update entry.',
      ),
    [knowledgeVault, runMutation],
  )

  const deleteEntry = useCallback(
    (id) =>
      runMutation(
        () => knowledgeVault.deleteEntry(id),
        'Failed to delete entry.',
      ),
    [knowledgeVault, runMutation],
  )

  const dismissNotice = useCallback(() => {
    setError(null)
    setVaultState((prev) => ({ ...prev, notice: null }))
  }, [])

  return {
    entries: vaultState.entries,
    isLoading,
    error,
    storageNotice: error ?? vaultState.notice,
    reload: loadEntries,
    createEntry,
    updateEntry,
    deleteEntry,
    dismissNotice,
  }
}
