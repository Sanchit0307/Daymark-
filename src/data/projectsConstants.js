export const PROJECTS_STORAGE_KEY = 'daymark:projects'
export const PROJECTS_STORAGE_VERSION = 1

export const PROJECT_STATUSES = [
  { value: 'planning', label: 'Planning' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'archived', label: 'Archived' },
]

export const VALID_PROJECT_STATUSES = new Set(
  PROJECT_STATUSES.map((status) => status.value),
)

export const PROJECT_STATUS_MAP = Object.fromEntries(
  PROJECT_STATUSES.map((status) => [status.value, status]),
)

export const ACTIVE_PROJECT_STATUSES = new Set(['planning', 'in-progress'])
