export function getDefaultStorage() {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function generateUniqueId(prefix = 'id') {
  if (
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.randomUUID === 'function'
  ) {
    return globalThis.crypto.randomUUID()
  }

  const timestamp = Date.now().toString(36)
  const random = Math.random().toString(36).slice(2, 10)
  return `${prefix}-${timestamp}-${random}`
}

export function isValidIsoTimestamp(value) {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value))
}

/**
 * Reads and validates a versioned JSON envelope from localStorage without
 * mutating or overwriting corrupted or unsupported-version raw data.
 */
export function readVersionedEnvelope(
  storageKey,
  expectedVersion,
  label = 'data',
  storage = getDefaultStorage(),
) {
  if (!storage) {
    return { status: 'unavailable', envelope: null, notice: null }
  }

  let rawText
  try {
    rawText = storage.getItem(storageKey)
  } catch {
    return {
      status: 'error',
      envelope: null,
      notice: 'Local storage is unavailable. Changes cannot be persisted.',
    }
  }

  if (!rawText) {
    return { status: 'empty', envelope: null, notice: null }
  }

  let parsed
  try {
    parsed = JSON.parse(rawText)
  } catch {
    return {
      status: 'corrupted',
      envelope: null,
      notice: `Stored ${label} could not be read. Showing an empty state until new items are saved.`,
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      status: 'corrupted',
      envelope: null,
      notice: `Stored ${label} has an unexpected format. Showing an empty state until new items are saved.`,
    }
  }

  if (parsed.version !== expectedVersion) {
    return {
      status: 'unsupported-version',
      envelope: null,
      notice: `Stored ${label} uses an unsupported schema version. Existing raw data has not been overwritten.`,
    }
  }

  return { status: 'ok', envelope: parsed, notice: null }
}

export function writeVersionedEnvelope(
  storageKey,
  envelope,
  storage = getDefaultStorage(),
) {
  if (!storage) {
    return {
      ok: false,
      error: 'Local storage is unavailable in this environment.',
    }
  }

  try {
    storage.setItem(storageKey, JSON.stringify(envelope))
    return { ok: true, error: null }
  } catch {
    return {
      ok: false,
      error:
        'Could not save changes to local storage. Storage may be full or disabled.',
    }
  }
}
