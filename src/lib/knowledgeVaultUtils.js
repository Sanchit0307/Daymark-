import {
  VALID_CODE_LANGUAGES,
  VALID_ENTRY_TYPES,
  VALID_RESOURCE_TYPES,
} from '../data/knowledgeVaultConstants.js'

export function generateEntryId() {
  if (
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.randomUUID === 'function'
  ) {
    return globalThis.crypto.randomUUID()
  }

  const timestamp = Date.now().toString(36)
  const random = Math.random().toString(36).slice(2, 10)
  return `kv-${timestamp}-${random}`
}

export function normaliseTags(input) {
  const rawItems = Array.isArray(input)
    ? input
    : typeof input === 'string'
      ? input.split(',')
      : []

  const seen = new Set()
  const result = []

  for (const item of rawItems) {
    if (typeof item !== 'string') continue
    const cleaned = item.trim().toLowerCase()
    if (!cleaned || seen.has(cleaned)) continue
    seen.add(cleaned)
    result.push(cleaned)
  }

  return result
}

export function normaliseRelatedTopics(input) {
  const rawItems = Array.isArray(input)
    ? input
    : typeof input === 'string'
      ? input.split(',')
      : []

  const seen = new Set()
  const result = []

  for (const item of rawItems) {
    if (typeof item !== 'string') continue
    const cleaned = item.trim()
    const key = cleaned.toLowerCase()
    if (!cleaned || seen.has(key)) continue
    seen.add(key)
    result.push(cleaned)
  }

  return result
}

export function isValidHttpUrl(value) {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  if (!trimmed) return false

  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export function getUrlHostname(value) {
  try {
    return new URL(value).hostname.replace(/^www\./, '')
  } catch {
    return value
  }
}

export function validateEntryDraft(draft) {
  const errors = {}
  const title = typeof draft?.title === 'string' ? draft.title.trim() : ''
  const content = typeof draft?.content === 'string' ? draft.content.trim() : ''
  const type = draft?.type

  if (!VALID_ENTRY_TYPES.has(type)) {
    errors.type = 'Select a valid entry type.'
  }

  if (!title) {
    errors.title = 'Title is required.'
  } else if (title.length > 140) {
    errors.title = 'Title must be 140 characters or fewer.'
  }

  if ((type === 'note' || type === 'concept') && !content) {
    errors.content = 'Content is required.'
  }

  if (type === 'resource') {
    const url = typeof draft?.url === 'string' ? draft.url.trim() : ''
    if (!url) {
      errors.url = 'Resource URL is required.'
    } else if (!isValidHttpUrl(url)) {
      errors.url = 'Enter a valid http:// or https:// URL.'
    }

    if (!VALID_RESOURCE_TYPES.has(draft?.resourceType)) {
      errors.resourceType = 'Select a resource type.'
    }
  }

  if (type === 'snippet') {
    const code = typeof draft?.code === 'string' ? draft.code : ''
    if (!code.trim()) {
      errors.code = 'Code content is required.'
    }

    if (!VALID_CODE_LANGUAGES.has(draft?.language)) {
      errors.language = 'Select a programming language.'
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  }
}

export function buildEntryPayload(draft, existingEntry = null) {
  const now = new Date().toISOString()
  const type = draft.type

  const base = {
    id: existingEntry ? existingEntry.id : generateEntryId(),
    title: draft.title.trim(),
    type,
    content: (draft.content ?? '').trim(),
    tags: normaliseTags(draft.tags),
    createdAt: existingEntry ? existingEntry.createdAt : now,
    updatedAt: now,
  }

  if (type === 'concept') {
    const relatedTopics = normaliseRelatedTopics(draft.relatedTopics)
    return relatedTopics.length > 0 ? { ...base, relatedTopics } : base
  }

  if (type === 'resource') {
    return {
      ...base,
      url: draft.url.trim(),
      resourceType: draft.resourceType,
    }
  }

  if (type === 'snippet') {
    return {
      ...base,
      language: draft.language,
      code: draft.code,
    }
  }

  return base
}

export function filterVaultEntries(
  entries,
  {
    type = 'all',
    search = '',
    tag = 'all',
    resourceType = 'all',
    language = 'all',
  } = {},
) {
  const query = search.trim().toLowerCase()
  const selectedTag = tag && tag !== 'all' ? tag.toLowerCase() : null

  return entries
    .filter((entry) => {
      if (type && type !== 'all' && entry.type !== type) {
        return false
      }

      if (
        resourceType &&
        resourceType !== 'all' &&
        entry.type === 'resource' &&
        entry.resourceType !== resourceType
      ) {
        return false
      }

      if (
        language &&
        language !== 'all' &&
        entry.type === 'snippet' &&
        entry.language !== language
      ) {
        return false
      }

      if (selectedTag) {
        const hasTag = entry.tags.some(
          (item) => item.toLowerCase() === selectedTag,
        )
        if (!hasTag) return false
      }

      if (query) {
        const haystackParts = [
          entry.title,
          entry.content,
          ...entry.tags,
          entry.url ?? '',
          entry.code ?? '',
          entry.language ?? '',
          ...(entry.relatedTopics ?? []),
        ]
        const haystack = haystackParts.join(' ').toLowerCase()
        if (!haystack.includes(query)) return false
      }

      return true
    })
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
}

export function collectAvailableTags(entries) {
  const tags = new Set()
  for (const entry of entries) {
    for (const tag of entry.tags) {
      tags.add(tag.toLowerCase())
    }
  }
  return Array.from(tags).sort((a, b) => a.localeCompare(b))
}

export function countEntriesByType(entries) {
  const counts = { all: entries.length, note: 0, concept: 0, resource: 0, snippet: 0 }
  for (const entry of entries) {
    if (entry.type in counts) {
      counts[entry.type] += 1
    }
  }
  return counts
}
