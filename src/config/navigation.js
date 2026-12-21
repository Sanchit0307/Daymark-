import {
  LayoutDashboard,
  BookOpen,
  FileText,
  Lightbulb,
  Bookmark,
  Code2,
  GraduationCap,
  Route,
  Layers,
  TrendingUp,
  FolderKanban,
  Folder,
  FolderDot,
  Archive,
  Settings,
} from 'lucide-react'

export const PRIMARY_NAV_ITEMS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    path: '/',
    icon: LayoutDashboard,
    end: true,
  },
]

export const NAV_GROUPS = [
  {
    id: 'knowledge-vault',
    label: 'Knowledge Vault',
    basePath: '/knowledge-vault',
    icon: BookOpen,
    defaultOpen: true,
    items: [
      {
        id: 'all-notes',
        label: 'All Notes',
        path: '/knowledge-vault/notes',
        icon: FileText,
      },
      {
        id: 'concepts',
        label: 'Concepts',
        path: '/knowledge-vault/concepts',
        icon: Lightbulb,
      },
      {
        id: 'resources',
        label: 'Resources',
        path: '/knowledge-vault/resources',
        icon: Bookmark,
      },
      {
        id: 'code-snippets',
        label: 'Code Snippets',
        path: '/knowledge-vault/snippets',
        icon: Code2,
      },
    ],
  },
  {
    id: 'learning-hub',
    label: 'Learning Hub',
    basePath: '/learning-hub',
    icon: GraduationCap,
    defaultOpen: true,
    items: [
      {
        id: 'learning-paths',
        label: 'Learning Paths',
        path: '/learning-hub/paths',
        icon: Route,
      },
      {
        id: 'topics',
        label: 'Topics',
        path: '/learning-hub/topics',
        icon: Layers,
      },
      {
        id: 'progress',
        label: 'Progress',
        path: '/learning-hub/progress',
        icon: TrendingUp,
      },
    ],
  },
  {
    id: 'projects',
    label: 'Projects',
    basePath: '/projects',
    icon: FolderKanban,
    defaultOpen: true,
    items: [
      {
        id: 'all-projects',
        label: 'All Projects',
        path: '/projects',
        icon: Folder,
        end: true,
      },
      {
        id: 'active-projects',
        label: 'Active',
        path: '/projects/active',
        icon: FolderDot,
      },
      {
        id: 'archived-projects',
        label: 'Archived',
        path: '/projects/archived',
        icon: Archive,
      },
    ],
  },
]

export const FOOTER_NAV_ITEMS = [
  {
    id: 'settings',
    label: 'Settings',
    path: '/settings',
    icon: Settings,
    end: true,
  },
]

export function getRouteMeta(pathname) {
  for (const item of [...PRIMARY_NAV_ITEMS, ...FOOTER_NAV_ITEMS]) {
    if (pathname === item.path) {
      return { section: null, title: item.label }
    }
  }

  for (const group of NAV_GROUPS) {
    for (const item of group.items) {
      if (pathname === item.path) {
        return { section: group.label, title: item.label }
      }
    }
  }

  return { section: null, title: 'Daymark' }
}
