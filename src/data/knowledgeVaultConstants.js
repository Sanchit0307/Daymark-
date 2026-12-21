export const STORAGE_KEY = 'daymark:knowledge-vault'
export const STORAGE_VERSION = 1

export const ENTRY_TYPES = [
  { value: 'note', label: 'Note', pluralLabel: 'Notes' },
  { value: 'concept', label: 'Concept', pluralLabel: 'Concepts' },
  { value: 'resource', label: 'Resource', pluralLabel: 'Resources' },
  { value: 'snippet', label: 'Code Snippet', pluralLabel: 'Code Snippets' },
]

export const VALID_ENTRY_TYPES = new Set(ENTRY_TYPES.map((t) => t.value))

export const ENTRY_TYPE_MAP = Object.fromEntries(
  ENTRY_TYPES.map((item) => [item.value, item]),
)

export const RESOURCE_TYPES = [
  { value: 'documentation', label: 'Documentation' },
  { value: 'article', label: 'Article' },
  { value: 'tutorial', label: 'Tutorial' },
  { value: 'video', label: 'Video' },
  { value: 'other', label: 'Other' },
]

export const VALID_RESOURCE_TYPES = new Set(RESOURCE_TYPES.map((t) => t.value))

export const RESOURCE_TYPE_MAP = Object.fromEntries(
  RESOURCE_TYPES.map((item) => [item.value, item]),
)

export const CODE_LANGUAGES = [
  { value: 'javascript', label: 'JavaScript' },
  { value: 'jsx', label: 'JSX' },
  { value: 'python', label: 'Python' },
  { value: 'html', label: 'HTML' },
  { value: 'css', label: 'CSS' },
  { value: 'sql', label: 'SQL' },
  { value: 'bash', label: 'Bash / Shell' },
  { value: 'json', label: 'JSON' },
  { value: 'markdown', label: 'Markdown' },
  { value: 'go', label: 'Go' },
  { value: 'rust', label: 'Rust' },
  { value: 'other', label: 'Other' },
]

export const VALID_CODE_LANGUAGES = new Set(CODE_LANGUAGES.map((l) => l.value))

export const CODE_LANGUAGE_MAP = Object.fromEntries(
  CODE_LANGUAGES.map((item) => [item.value, item]),
)
