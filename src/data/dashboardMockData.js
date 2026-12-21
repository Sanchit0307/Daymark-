/**
 * Placeholder sample data for the Dashboard UI preview.
 * These values are mock examples only and do not represent real user records.
 */

export const SAMPLE_LEARNING_PATHS = [
  {
    id: 'react-patterns',
    name: 'React Architecture Patterns',
    description:
      'State colocation, composition, custom hooks, and performance trade-offs for maintainable apps.',
    completedTopics: 7,
    totalTopics: 10,
    href: '/learning-hub/paths',
  },
  {
    id: 'web-accessibility',
    name: 'Practical Web Accessibility',
    description:
      'Semantic markup, keyboard navigation, focus management, and accessible UI states.',
    completedTopics: 4,
    totalTopics: 8,
    href: '/learning-hub/paths',
  },
  {
    id: 'sql-fundamentals',
    name: 'SQL & Relational Modelling',
    description:
      'Schema normalisation, indexing strategies, joins, and query readability basics.',
    completedTopics: 6,
    totalTopics: 12,
    href: '/learning-hub/paths',
  },
]

export const SAMPLE_ACTIVE_PROJECTS = [
  {
    id: 'daymark',
    name: 'Daymark Workspace',
    description:
      'Personal developer workspace uniting technical notes, learning paths, and project tracking.',
    tags: ['React', 'Vite', 'Tailwind CSS'],
    status: 'In Progress',
    href: '/projects/active',
  },
  {
    id: 'cli-bookmarks',
    name: 'SnipShelf CLI',
    description:
      'Lightweight command-line tool for indexing and searching local code snippets offline.',
    tags: ['JavaScript', 'Node.js'],
    status: 'Planning',
    href: '/projects/active',
  },
  {
    id: 'css-grid-lab',
    name: 'Layout Grid Lab',
    description:
      'Interactive sandbox of responsive CSS Grid and Flexbox patterns for everyday UI work.',
    tags: ['HTML', 'CSS', 'Vite'],
    status: 'Active',
    href: '/projects/active',
  },
]

export const SAMPLE_RECENT_NOTES = [
  {
    id: 'note-composition',
    title: 'Component Composition vs. Prop Drilling',
    category: 'Concepts',
    updatedAt: '2026-12-20',
    href: '/knowledge-vault/concepts',
  },
  {
    id: 'note-tailwind-theme',
    title: 'Defining Design Tokens with Tailwind v4 @theme',
    category: 'Notes',
    updatedAt: '2026-12-19',
    href: '/knowledge-vault/notes',
  },
  {
    id: 'note-abort-controller',
    title: 'Cancelling Fetch Requests with AbortController',
    category: 'Code Snippets',
    updatedAt: '2026-12-17',
    href: '/knowledge-vault/snippets',
  },
  {
    id: 'note-aria-patterns',
    title: 'Keyboard Navigation Checklist for Drawers',
    category: 'Resources',
    updatedAt: '2026-12-15',
    href: '/knowledge-vault/resources',
  },
]

export const SAMPLE_OVERVIEW_STATS = [
  {
    id: 'total-notes',
    label: 'Total Notes',
    value: 24,
    description: 'Notes, concepts, and snippets (sample)',
    iconKey: 'notes',
    href: '/knowledge-vault/notes',
  },
  {
    id: 'active-learning-paths',
    label: 'Active Learning Paths',
    value: SAMPLE_LEARNING_PATHS.length,
    description: 'Roadmaps currently in progress',
    iconKey: 'learning',
    href: '/learning-hub/paths',
  },
  {
    id: 'active-projects',
    label: 'Active Projects',
    value: SAMPLE_ACTIVE_PROJECTS.length,
    description: 'Builds tracked this cycle',
    iconKey: 'projects',
    href: '/projects/active',
  },
]

export const DASHBOARD_QUICK_ACTIONS = [
  {
    id: 'create-note',
    label: 'Create Note',
    description: 'Capture a technical note or idea in Knowledge Vault.',
    iconKey: 'note',
    targetPath: '/knowledge-vault/notes',
    targetLabel: 'Open Knowledge Vault',
  },
  {
    id: 'create-learning-path',
    label: 'Create Learning Path',
    description: 'Outline topics and milestones in Learning Hub.',
    iconKey: 'learning',
    targetPath: '/learning-hub/paths',
    targetLabel: 'Open Learning Hub',
  },
  {
    id: 'create-project',
    label: 'Create Project',
    description: 'Track a new build or experiment under Projects.',
    iconKey: 'project',
    targetPath: '/projects/active',
    targetLabel: 'Open Projects',
  },
]
