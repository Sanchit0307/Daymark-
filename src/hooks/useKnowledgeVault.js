import { useCallback, useEffect, useState } from 'react'
import { STORAGE_KEY } from '../data/knowledgeVaultConstants.js'
import {
  createVaultEntry,
  deleteVaultEntry,
  readVaultEntries,
  updateVaultEntry,
} from '../lib/knowledgeVaultStorage.js'

export function useKnowledgeVault() {
  const [vaultState, setVaultState] = useState(() => readVaultEntries())
  const [storageError, setStorageError] = useState(null)

  useEffect(() => {
    function handleStorageSync(event) {
      if (event.key === STORAGE_KEY || event.key === null) {
        setVaultState(readVaultEntries())
      }
    }

    window.addEventListener('storage', handleStorageSync)
    return () => window.removeEventListener('storage', handleStorageSync)
  }, [])

  const createEntry = useCallback(
    (draft) => {
      const result = createVaultEntry(vaultState.entries, draft)
      if (result.error) {
        setStorageError(result.error)
        return { ok: false, entry: null, error: result.error }
      }

      setStorageError(null)
      setVaultState({ entries: result.entries, status: 'ok', notice: null })
      return { ok: true, entry: result.entry, error: null }
    },
    [vaultState.entries],
  )

  const updateEntry = useCallback(
    (id, draft) => {
      const result = updateVaultEntry(vaultState.entries, id, draft)
      if (result.error) {
        setStorageError(result.error)
        return { ok: false, entry: null, error: result.error }
      }

      setStorageError(null)
      setVaultState({ entries: result.entries, status: 'ok', notice: null })
      return { ok: true, entry: result.entry, error: null }
    },
    [vaultState.entries],
  )

  const deleteEntry = useCallback(
    (id) => {
      const result = deleteVaultEntry(vaultState.entries, id)
      if (result.error) {
        setStorageError(result.error)
        return { ok: false, deleted: false, error: result.error }
      }

      setStorageError(null)
      setVaultState({ entries: result.entries, status: 'ok', notice: null })
      return { ok: true, deleted: true, error: null }
    },
    [vaultState.entries],
  )

  const dismissNotice = useCallback(() => {
    setStorageError(null)
    setVaultState((prev) => ({ ...prev, notice: null }))
  }, [])

  return {
    entries: vaultState.entries,
    storageNotice: storageError ?? vaultState.notice,
    createEntry,
    updateEntry,
    deleteEntry,
    dismissNotice,
  }
}
