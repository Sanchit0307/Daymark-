import {
  STORAGE_KEY,
  STORAGE_VERSION,
  VALID_CODE_LANGUAGES,
  VALID_ENTRY_TYPES,
  VALID_RESOURCE_TYPES,
} from '../data/knowledgeVaultConstants.js'
import {
  getDefaultStorage,
  isValidIsoTimestamp,
  readVersionedEnvelope,
  writeVersionedEnvelope,
} from './storage.js'
import {
  buildEntryPayload,
  isValidHttpUrl,
  normaliseRelatedTopics,
  normaliseTags,
} from './knowledgeVaultUtils.js'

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
  const { status, envelope, notice } = readVersionedEnvelope(
    STORAGE_KEY,
    STORAGE_VERSION,
    'Knowledge Vault data',
    storage,
  )

  if (status !== 'ok') {
    return { entries: [], status, notice }
  }

  if (!Array.isArray(envelope.entries)) {
    return {
      entries: [],
      status: 'corrupted',
      notice:
        'Stored Knowledge Vault data has an unexpected format. Showing an empty vault until new entries are saved.',
    }
  }

  const entries = []
  let droppedCount = 0

  for (const item of envelope.entries) {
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
  return writeVersionedEnvelope(
    STORAGE_KEY,
    {
      version: STORAGE_VERSION,
      entries,
    },
    storage,
  )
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
