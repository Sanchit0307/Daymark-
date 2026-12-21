export const LEARNING_HUB_STORAGE_KEY = 'daymark:learning-hub'
export const LEARNING_HUB_STORAGE_VERSION = 1

export const LEARNING_STATUSES = [
  { value: 'not-started', label: 'Not Started' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
]

export const VALID_LEARNING_STATUSES = new Set(
  LEARNING_STATUSES.map((status) => status.value),
)

export const LEARNING_STATUS_MAP = Object.fromEntries(
  LEARNING_STATUSES.map((status) => [status.value, status]),
)
