import { Bookmark, Code2, FileText, Lightbulb } from 'lucide-react'
import { ENTRY_TYPE_MAP } from '../../data/knowledgeVaultConstants.js'

const TYPE_STYLES = {
  note: {
    icon: FileText,
    className: 'bg-primary-soft text-primary',
  },
  concept: {
    icon: Lightbulb,
    className: 'bg-accent-soft text-accent',
  },
  resource: {
    icon: Bookmark,
    className: 'bg-canvas text-ink-secondary border border-border',
  },
  snippet: {
    icon: Code2,
    className: 'bg-primary-soft/75 text-primary',
  },
}

function EntryTypeBadge({ type }) {
  const meta = ENTRY_TYPE_MAP[type] ?? ENTRY_TYPE_MAP.note
  const style = TYPE_STYLES[type] ?? TYPE_STYLES.note
  const Icon = style.icon

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[11.5px] font-medium ${style.className}`}
    >
      <Icon size={12} strokeWidth={2} aria-hidden="true" />
      {meta.label}
    </span>
  )
}

export default EntryTypeBadge
