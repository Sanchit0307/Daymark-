import {
  STORAGE_KEY as VAULT_KEY,
  STORAGE_VERSION as VAULT_VERSION,
  VALID_CODE_LANGUAGES,
  VALID_ENTRY_TYPES,
  VALID_RESOURCE_TYPES,
} from '../data/knowledgeVaultConstants.js'
import {
  LEARNING_HUB_STORAGE_KEY,
  LEARNING_HUB_STORAGE_VERSION,
  VALID_LEARNING_STATUSES,
} from '../data/learningHubConstants.js'
import {
  PROJECTS_STORAGE_KEY,
  PROJECTS_STORAGE_VERSION,
  VALID_PROJECT_STATUSES,
} from '../data/projectsConstants.js'
import {
  APP_NAME,
  APP_VERSION,
  BACKUP_FORMAT,
  BACKUP_VERSION,
  PREFERENCES_STORAGE_KEY,
  PREFERENCES_STORAGE_VERSION,
  VALID_THEME_VALUES,
} from '../data/settingsConstants.js'
import { readVaultEntries } from './knowledgeVaultStorage.js'
import { isValidHttpUrl } from './knowledgeVaultUtils.js'
import { readLearningHubData } from './learningHubStorage.js'
import { isValidTargetDate } from './learningHubUtils.js'
import { readPreferences } from './preferencesStorage.js'
import { readProjectsData } from './projectsStorage.js'
import { getDefaultStorage, isValidIsoTimestamp } from './storage.js'

export const DAYMARK_STORAGE_KEYS = [
  VAULT_KEY,
  LEARNING_HUB_STORAGE_KEY,
  PROJECTS_STORAGE_KEY,
  PREFERENCES_STORAGE_KEY,
]

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function isStringArray(value) {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

export function buildBackupPayload(storage = getDefaultStorage()) {
  const vault = readVaultEntries(storage)
  const hub = readLearningHubData(storage)
  const projects = readProjectsData(storage)
  const prefs = readPreferences(storage)

  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    app: {
      name: APP_NAME,
      version: APP_VERSION,
    },
    data: {
      knowledgeVault: {
        version: VAULT_VERSION,
        entries: vault.entries,
      },
      learningHub: {
        version: LEARNING_HUB_STORAGE_VERSION,
        learningPaths: hub.learningPaths,
        topics: hub.topics,
      },
      projects: {
        version: PROJECTS_STORAGE_VERSION,
        projects: projects.projects,
      },
      preferences: {
        version: PREFERENCES_STORAGE_VERSION,
        preferences: prefs.preferences,
      },
    },
  }
}

export function getBackupFilename(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `daymark-backup-${year}-${month}-${day}.json`
}

export function triggerBackupDownload(payload) {
  const json = JSON.stringify(payload, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = getBackupFilename()
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

/**
 * Strictly validates a Daymark backup JSON string before any storage writes occur.
 * Rejects malformed records instead of silently discarding them.
 */
export function validateBackupJson(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return {
      valid: false,
      error: 'The selected file is empty.',
      details: [],
    }
  }

  let parsed
  try {
    parsed = JSON.parse(rawText)
  } catch {
    return {
      valid: false,
      error: 'Invalid JSON syntax. Please choose a valid Daymark backup file.',
      details: [],
    }
  }

  if (!isPlainObject(parsed)) {
    return {
      valid: false,
      error: 'Backup file must contain a JSON object.',
      details: [],
    }
  }

  if (parsed.format !== BACKUP_FORMAT) {
    return {
      valid: false,
      error:
        'Unrecognised backup format. Expected a Daymark backup file ("daymark-backup").',
      details: [],
    }
  }

  if (parsed.version !== BACKUP_VERSION) {
    return {
      valid: false,
      error: `Unsupported backup version (${String(parsed.version)}). This version of Daymark supports backup version ${BACKUP_VERSION}.`,
      details: [],
    }
  }

  if (!isPlainObject(parsed.data)) {
    return {
      valid: false,
      error: 'Backup file is missing its "data" section.',
      details: [],
    }
  }

  const errors = []
  const warnings = []
  const { knowledgeVault, learningHub, projects, preferences } = parsed.data

  // 1. Knowledge Vault validation
  const vaultIds = new Set()
  if (!isPlainObject(knowledgeVault)) {
    errors.push('Missing or invalid Knowledge Vault section.')
  } else if (knowledgeVault.version !== VAULT_VERSION) {
    errors.push(
      `Unsupported Knowledge Vault schema version (${String(knowledgeVault.version)}).`,
    )
  } else if (!Array.isArray(knowledgeVault.entries)) {
    errors.push('Knowledge Vault "entries" must be an array.')
  } else {
    knowledgeVault.entries.forEach((entry, index) => {
      const label = `Knowledge Vault entry #${index + 1}`
      if (!isPlainObject(entry)) {
        errors.push(`${label} must be an object.`)
        return
      }
      if (typeof entry.id !== 'string' || !entry.id.trim()) {
        errors.push(`${label} is missing a valid id.`)
      } else if (vaultIds.has(entry.id)) {
        errors.push(`${label} has a duplicate id (${entry.id}).`)
      } else {
        vaultIds.add(entry.id)
      }
      if (typeof entry.title !== 'string' || !entry.title.trim()) {
        errors.push(`${label} is missing a valid title.`)
      }
      if (!VALID_ENTRY_TYPES.has(entry.type)) {
        errors.push(`${label} has an invalid type (${String(entry.type)}).`)
      }
      if (typeof entry.content !== 'string') {
        errors.push(`${label} has invalid content (expected text).`)
      }
      if (!isStringArray(entry.tags)) {
        errors.push(`${label} has invalid tags (expected array of strings).`)
      }
      if (!isValidIsoTimestamp(entry.createdAt)) {
        errors.push(`${label} has an invalid createdAt timestamp.`)
      }
      if (!isValidIsoTimestamp(entry.updatedAt)) {
        errors.push(`${label} has an invalid updatedAt timestamp.`)
      }
      if (entry.type === 'resource') {
        if (!isValidHttpUrl(entry.url)) {
          errors.push(`${label} has an invalid resource URL.`)
        }
        if (!VALID_RESOURCE_TYPES.has(entry.resourceType)) {
          errors.push(`${label} has an invalid resourceType.`)
        }
      }
      if (entry.type === 'snippet') {
        if (typeof entry.code !== 'string') {
          errors.push(`${label} has invalid snippet code.`)
        }
        if (!VALID_CODE_LANGUAGES.has(entry.language)) {
          errors.push(`${label} has an invalid snippet language.`)
        }
      }
      if (
        entry.type === 'concept' &&
        entry.relatedTopics !== undefined &&
        !isStringArray(entry.relatedTopics)
      ) {
        errors.push(`${label} has invalid relatedTopics.`)
      }
    })
  }

  // 2. Learning Hub validation
  const pathIds = new Set()
  const topicIds = new Set()
  if (!isPlainObject(learningHub)) {
    errors.push('Missing or invalid Learning Hub section.')
  } else if (learningHub.version !== LEARNING_HUB_STORAGE_VERSION) {
    errors.push(
      `Unsupported Learning Hub schema version (${String(learningHub.version)}).`,
    )
  } else {
    if (!Array.isArray(learningHub.learningPaths)) {
      errors.push('Learning Hub "learningPaths" must be an array.')
    } else {
      learningHub.learningPaths.forEach((path, index) => {
        const label = `Learning Path #${index + 1}`
        if (!isPlainObject(path)) {
          errors.push(`${label} must be an object.`)
          return
        }
        if (typeof path.id !== 'string' || !path.id.trim()) {
          errors.push(`${label} is missing a valid id.`)
        } else if (pathIds.has(path.id)) {
          errors.push(`${label} has a duplicate id (${path.id}).`)
        } else {
          pathIds.add(path.id)
        }
        if (typeof path.title !== 'string' || !path.title.trim()) {
          errors.push(`${label} is missing a valid title.`)
        }
        if (typeof path.description !== 'string') {
          errors.push(`${label} has an invalid description.`)
        }
        if (typeof path.goal !== 'string') {
          errors.push(`${label} has an invalid goal.`)
        }
        if (!VALID_LEARNING_STATUSES.has(path.status)) {
          errors.push(`${label} has an invalid status.`)
        }
        if (
          typeof path.targetDate !== 'string' ||
          (path.targetDate && !isValidTargetDate(path.targetDate))
        ) {
          errors.push(`${label} has an invalid targetDate.`)
        }
        if (!isValidIsoTimestamp(path.createdAt)) {
          errors.push(`${label} has an invalid createdAt timestamp.`)
        }
        if (!isValidIsoTimestamp(path.updatedAt)) {
          errors.push(`${label} has an invalid updatedAt timestamp.`)
        }
      })
    }

    if (!Array.isArray(learningHub.topics)) {
      errors.push('Learning Hub "topics" must be an array.')
    } else {
      learningHub.topics.forEach((topic, index) => {
        const label = `Topic #${index + 1}`
        if (!isPlainObject(topic)) {
          errors.push(`${label} must be an object.`)
          return
        }
        if (typeof topic.id !== 'string' || !topic.id.trim()) {
          errors.push(`${label} is missing a valid id.`)
        } else if (topicIds.has(topic.id)) {
          errors.push(`${label} has a duplicate id (${topic.id}).`)
        } else {
          topicIds.add(topic.id)
        }
        if (
          typeof topic.learningPathId !== 'string' ||
          !pathIds.has(topic.learningPathId)
        ) {
          errors.push(
            `${label} references a missing learningPathId (${String(topic.learningPathId)}).`,
          )
        }
        if (typeof topic.title !== 'string' || !topic.title.trim()) {
          errors.push(`${label} is missing a valid title.`)
        }
        if (typeof topic.description !== 'string') {
          errors.push(`${label} has an invalid description.`)
        }
        if (!VALID_LEARNING_STATUSES.has(topic.status)) {
          errors.push(`${label} has an invalid status.`)
        }
        if (typeof topic.order !== 'number' || !Number.isFinite(topic.order)) {
          errors.push(`${label} has an invalid order value.`)
        }
        if (!isStringArray(topic.relatedNoteIds)) {
          errors.push(`${label} has invalid relatedNoteIds.`)
        }
        if (!isValidIsoTimestamp(topic.createdAt)) {
          errors.push(`${label} has an invalid createdAt timestamp.`)
        }
        if (!isValidIsoTimestamp(topic.updatedAt)) {
          errors.push(`${label} has an invalid updatedAt timestamp.`)
        }
      })
    }
  }

  // 3. Projects validation
  const projectIds = new Set()
  if (!isPlainObject(projects)) {
    errors.push('Missing or invalid Projects section.')
  } else if (projects.version !== PROJECTS_STORAGE_VERSION) {
    errors.push(
      `Unsupported Projects schema version (${String(projects.version)}).`,
    )
  } else if (!Array.isArray(projects.projects)) {
    errors.push('Projects "projects" must be an array.')
  } else {
    projects.projects.forEach((project, index) => {
      const label = `Project #${index + 1}`
      if (!isPlainObject(project)) {
        errors.push(`${label} must be an object.`)
        return
      }
      if (typeof project.id !== 'string' || !project.id.trim()) {
        errors.push(`${label} is missing a valid id.`)
      } else if (projectIds.has(project.id)) {
        errors.push(`${label} has a duplicate id (${project.id}).`)
      } else {
        projectIds.add(project.id)
      }
      if (typeof project.name !== 'string' || !project.name.trim()) {
        errors.push(`${label} is missing a valid name.`)
      }
      if (typeof project.description !== 'string') {
        errors.push(`${label} has an invalid description.`)
      }
      if (!VALID_PROJECT_STATUSES.has(project.status)) {
        errors.push(`${label} has an invalid status.`)
      }
      if (!isStringArray(project.technologies)) {
        errors.push(`${label} has invalid technologies.`)
      }
      if (!Array.isArray(project.objectives)) {
        errors.push(`${label} has invalid objectives.`)
      } else {
        project.objectives.forEach((obj, objIndex) => {
          if (
            !isPlainObject(obj) ||
            typeof obj.id !== 'string' ||
            !obj.id.trim() ||
            typeof obj.title !== 'string' ||
            !obj.title.trim() ||
            typeof obj.completed !== 'boolean'
          ) {
            errors.push(`${label} objective #${objIndex + 1} is invalid.`)
          }
        })
      }
      if (!isStringArray(project.relatedNoteIds)) {
        errors.push(`${label} has invalid relatedNoteIds.`)
      }
      if (!isStringArray(project.relatedLearningPathIds)) {
        errors.push(`${label} has invalid relatedLearningPathIds.`)
      }
      if (typeof project.documentation !== 'string') {
        errors.push(`${label} has invalid documentation.`)
      }
      if (
        typeof project.startDate !== 'string' ||
        (project.startDate && !isValidTargetDate(project.startDate))
      ) {
        errors.push(`${label} has an invalid startDate.`)
      }
      if (
        typeof project.targetDate !== 'string' ||
        (project.targetDate && !isValidTargetDate(project.targetDate))
      ) {
        errors.push(`${label} has an invalid targetDate.`)
      }
      if (!isValidIsoTimestamp(project.createdAt)) {
        errors.push(`${label} has an invalid createdAt timestamp.`)
      }
      if (!isValidIsoTimestamp(project.updatedAt)) {
        errors.push(`${label} has an invalid updatedAt timestamp.`)
      }
    })
  }

  // 4. Preferences validation
  if (!isPlainObject(preferences)) {
    errors.push('Missing or invalid preferences section.')
  } else if (preferences.version !== PREFERENCES_STORAGE_VERSION) {
    errors.push(
      `Unsupported preferences schema version (${String(preferences.version)}).`,
    )
  } else if (
    !isPlainObject(preferences.preferences) ||
    !VALID_THEME_VALUES.has(preferences.preferences.theme)
  ) {
    errors.push('Preferences contain an invalid theme value.')
  }

  if (errors.length > 0) {
    return {
      valid: false,
      error:
        'Backup validation failed. No existing data was changed.',
      details: errors.slice(0, 12),
    }
  }

  // Check for non-fatal dangling cross-module links
  let missingNoteRefs = 0
  let missingPathRefs = 0

  for (const topic of learningHub.topics) {
    for (const id of topic.relatedNoteIds) {
      if (!vaultIds.has(id)) missingNoteRefs += 1
    }
  }
  for (const project of projects.projects) {
    for (const id of project.relatedNoteIds) {
      if (!vaultIds.has(id)) missingNoteRefs += 1
    }
    for (const id of project.relatedLearningPathIds) {
      if (!pathIds.has(id)) missingPathRefs += 1
    }
  }
  if (missingNoteRefs > 0) {
    warnings.push(
      `${missingNoteRefs} link${missingNoteRefs === 1 ? '' : 's'} reference Knowledge Vault entries not present in this backup.`,
    )
  }
  if (missingPathRefs > 0) {
    warnings.push(
      `${missingPathRefs} project link${missingPathRefs === 1 ? '' : 's'} reference learning paths not present in this backup.`,
    )
  }

  return {
    valid: true,
    backup: parsed,
    warnings,
    summary: {
      exportedAt: isValidIsoTimestamp(parsed.exportedAt)
        ? parsed.exportedAt
        : null,
      knowledgeVaultEntries: knowledgeVault.entries.length,
      learningPaths: learningHub.learningPaths.length,
      topics: learningHub.topics.length,
      projects: projects.projects.length,
      theme: preferences.preferences.theme,
    },
  }
}

/**
 * Atomically writes all Daymark module envelopes to localStorage.
 * Snapshots prior values and rolls back if any write throws.
 */
export function restoreBackupAtomically(
  backup,
  storage = getDefaultStorage(),
) {
  if (!storage) {
    return {
      ok: false,
      error: 'Local storage is unavailable in this environment.',
      rolledBack: false,
    }
  }

  const writes = [
    [VAULT_KEY, JSON.stringify(backup.data.knowledgeVault)],
    [LEARNING_HUB_STORAGE_KEY, JSON.stringify(backup.data.learningHub)],
    [PROJECTS_STORAGE_KEY, JSON.stringify(backup.data.projects)],
    [PREFERENCES_STORAGE_KEY, JSON.stringify(backup.data.preferences)],
  ]

  const snapshots = new Map()
  try {
    for (const [key] of writes) {
      snapshots.set(key, storage.getItem(key))
    }
  } catch {
    return {
      ok: false,
      error: 'Could not read current storage state before restoring.',
      rolledBack: false,
    }
  }

  try {
    for (const [key, value] of writes) {
      storage.setItem(key, value)
    }
    return { ok: true, error: null, rolledBack: false }
  } catch {
    let rolledBack = true
    for (const [key, previousValue] of snapshots.entries()) {
      try {
        if (previousValue === null) {
          storage.removeItem(key)
        } else {
          storage.setItem(key, previousValue)
        }
      } catch {
        rolledBack = false
      }
    }

    return {
      ok: false,
      error: rolledBack
        ? 'Storage write failed. Previous Daymark data was restored.'
        : 'Storage write failed and rollback could not restore every key.',
      rolledBack,
    }
  }
}

/**
 * Deletes only Daymark-owned localStorage keys without touching unrelated site data.
 */
export function clearAllDaymarkData(storage = getDefaultStorage()) {
  if (!storage) {
    return {
      ok: false,
      removedKeys: [],
      error: 'Local storage is unavailable in this environment.',
    }
  }

  const removedKeys = []
  try {
    for (const key of DAYMARK_STORAGE_KEYS) {
      if (storage.getItem(key) !== null) {
        storage.removeItem(key)
        removedKeys.push(key)
      }
    }
    return { ok: true, removedKeys, error: null }
  } catch {
    return {
      ok: false,
      removedKeys,
      error: 'Could not clear Daymark local storage data.',
    }
  }
}

export function measureDaymarkStorageBytes(storage = getDefaultStorage()) {
  if (!storage) {
    return { available: false, totalBytes: 0, byKey: [] }
  }

  const encoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null
  const byKey = []
  let totalBytes = 0

  try {
    for (const key of DAYMARK_STORAGE_KEYS) {
      const value = storage.getItem(key)
      if (value === null) {
        byKey.push({ key, bytes: 0, present: false })
        continue
      }
      const bytes = encoder ? encoder.encode(value).length : value.length * 2
      totalBytes += bytes
      byKey.push({ key, bytes, present: true })
    }
    return { available: true, totalBytes, byKey }
  } catch {
    return { available: false, totalBytes: 0, byKey: [] }
  }
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}
