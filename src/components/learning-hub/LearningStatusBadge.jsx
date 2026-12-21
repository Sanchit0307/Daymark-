import { CheckCircle2, Circle, Clock } from 'lucide-react'
import { LEARNING_STATUS_MAP } from '../../data/learningHubConstants.js'

const STATUS_STYLES = {
  'not-started': {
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
}

function LearningStatusBadge({ status }) {
  const meta = LEARNING_STATUS_MAP[status] ?? LEARNING_STATUS_MAP['not-started']
  const style = STATUS_STYLES[status] ?? STATUS_STYLES['not-started']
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

export default LearningStatusBadge
