import { Archive, CheckCircle2, Circle, Clock } from 'lucide-react'
import { PROJECT_STATUS_MAP } from '../../data/projectsConstants.js'

const STATUS_STYLES = {
  planning: {
    icon: Circle,
    className: 'bg-canvas text-ink-secondary border border-border',
  },
  'in-progress': {
    icon: Clock,
    className: 'bg-primary-soft text-primary',
  },
  completed: {
    icon: CheckCircle2,
    className: 'bg-accent-soft text-accent',
  },
  archived: {
    icon: Archive,
    className: 'bg-sidebar text-ink-muted border border-border',
  },
}

function ProjectStatusBadge({ status }) {
  const meta = PROJECT_STATUS_MAP[status] ?? PROJECT_STATUS_MAP.planning
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.planning
  const Icon = style.icon

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-medium ${style.className}`}
    >
      <Icon size={12} strokeWidth={2} aria-hidden="true" />
      {meta.label}
    </span>
  )
}

export default ProjectStatusBadge
