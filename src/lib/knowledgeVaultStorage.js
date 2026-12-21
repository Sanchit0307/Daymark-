import {
  STORAGE_KEY,
  STORAGE_VERSION,
  VALID_CODE_LANGUAGES,
  VALID_ENTRY_TYPES,
  VALID_RESOURCE_TYPES,
} from '../data/knowledgeVaultConstants.js'
import {
  buildEntryPayload,
  isValidHttpUrl,
  normaliseRelatedTopics,
  normaliseTags,
} from './knowledgeVaultUtils.js'

function getDefaultStorage() {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function isValidIsoTimestamp(value) {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value))
}

function sanitiseStoredEntry(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  if (typeof raw.id !== 'string' || !raw.id.trim()) return null
  if (typeof raw.title !== 'string' || !raw.title.trim()) return null
  if (!VALID_ENTRY_TYPES.has(raw.type)) return null

  const fallbackTime = new Date().toISOString()
  const createdAt = isValidIsoTimestamp(raw.createdAt)
    ? raw.createdAt
    : fallbackTime
  const updatedAt = isValidIsoTimestamp(raw.updatedAt)
    ? raw.updatedAt
    : createdAt

  const base = {
    id: raw.id.trim(),
    title: raw.title.trim(),
    type: raw.type,
    content: typeof raw.content === 'string' ? raw.content : '',
    tags: normaliseTags(raw.tags),
    createdAt,
    updatedAt,
  }

  if (raw.type === 'concept') {
    const relatedTopics = normaliseRelatedTopics(raw.relatedTopics)
    return relatedTopics.length > 0 ? { ...base, relatedTopics } : base
  }

  if (raw.type === 'resource') {
    if (!isValidHttpUrl(raw.url)) return null
    return {
      ...base,
      url: raw.url.trim(),
      resourceType: VALID_RESOURCE_TYPES.has(raw.resourceType)
        ? raw.resourceType
        : 'other',
    }
  }

  if (raw.type === 'snippet') {
    if (typeof raw.code !== 'string') return null
    return {
      ...base,
      language: VALID_CODE_LANGUAGES.has(raw.language) ? raw.language : 'other',
      code: raw.code,
    }
  }

  return base
}

/**
 * Reads and validates persisted Knowledge Vault entries from localStorage.
 * Safely handles empty storage, invalid JSON, version mismatches, and malformed items.
 */
export function readVaultEntries(storage = getDefaultStorage()) {
  if (!storage) {
    return { entries: [], status: 'unavailable', notice: null }
  }

  let rawText
  try {
    rawText = storage.getItem(STORAGE_KEY)
  } catch {
    return {
      entries: [],
      status: 'error',
      notice: 'Local storage is unavailable. Changes cannot be persisted.',
    }
  }

  if (!rawText) {
    return { entries: [], status: 'empty', notice: null }
  }

  let parsed
  try {
    parsed = JSON.parse(rawText)
  } catch {
    return {
      entries: [],
      status: 'corrupted',
      notice:
        'Stored Knowledge Vault data could not be read. Showing an empty vault until new entries are saved.',
    }
  }

  if (
    !parsed ||
    typeof parsed !== 'object' ||
    Array.isArray(parsed) ||
    !Array.isArray(parsed.entries)
  ) {
    return {
      entries: [],
      status: 'corrupted',
      notice:
        'Stored Knowledge Vault data has an unexpected format. Showing an empty vault until new entries are saved.',
    }
  }

  if (parsed.version !== STORAGE_VERSION) {
    return {
      entries: [],
      status: 'unsupported-version',
      notice:
        'Stored Knowledge Vault data uses an unsupported schema version. Existing raw data has not been overwritten.',
    }
  }

  const entries = []
  let droppedCount = 0

  for (const item of parsed.entries) {
    const clean = sanitiseStoredEntry(item)
    if (clean) {
      entries.push(clean)
    } else {
      droppedCount += 1
    }
  }

  return {
    entries,
    status: droppedCount > 0 ? 'partial' : 'ok',
    notice:
      droppedCount > 0
        ? `Skipped ${droppedCount} malformed stored ${droppedCount === 1 ? 'entry' : 'entries'}.`
        : null,
  }
}

export function writeVaultEntries(entries, storage = getDefaultStorage()) {
  if (!storage) {
    return {
      ok: false,
      error: 'Local storage is unavailable in this environment.',
    }
  }

  try {
    const payload = {
      version: STORAGE_VERSION,
      entries,
    }
    storage.setItem(STORAGE_KEY, JSON.stringify(payload))
    return { ok: true, error: null }
  } catch {
    return {
      ok: false,
      error:
        'Could not save changes to local storage. Storage may be full or disabled.',
    }
  }
}

export function createVaultEntry(
  entries,
  draft,
  storage = getDefaultStorage(),
) {
  const newEntry = buildEntryPayload(draft)
  const nextEntries = [newEntry, ...entries]
  const result = writeVaultEntries(nextEntries, storage)

  return {
    entries: result.ok ? nextEntries : entries,
    entry: result.ok ? newEntry : null,
    error: result.error,
  }
}

export function updateVaultEntry(
  entries,
  id,
  draft,
  storage = getDefaultStorage(),
) {
  const existing = entries.find((item) => item.id === id)
  if (!existing) {
    return {
      entries,
      entry: null,
      error: 'The entry you tried to update could not be found.',
    }
  }

  const updatedEntry = buildEntryPayload(draft, existing)
  const nextEntries = entries.map((item) =>
    item.id === id ? updatedEntry : item,
  )
  const result = writeVaultEntries(nextEntries, storage)

  return {
    entries: result.ok ? nextEntries : entries,
    entry: result.ok ? updatedEntry : null,
    error: result.error,
  }
}

export function deleteVaultEntry(entries, id, storage = getDefaultStorage()) {
  const exists = entries.some((item) => item.id === id)
  if (!exists) {
    return {
      entries,
      deleted: false,
      error: 'The entry you tried to delete could not be found.',
    }
  }

  const nextEntries = entries.filter((item) => item.id !== id)
  const result = writeVaultEntries(nextEntries, storage)

  return {
    entries: result.ok ? nextEntries : entries,
    deleted: result.ok,
    error: result.error,
  }
}
