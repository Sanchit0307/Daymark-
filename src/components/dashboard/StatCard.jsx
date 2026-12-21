import { Link } from 'react-router-dom'
import { FileText, FolderKanban, GraduationCap } from 'lucide-react'

const STAT_ICONS = {
  notes: FileText,
  learning: GraduationCap,
  projects: FolderKanban,
}

function StatCard({ stat }) {
  const Icon = STAT_ICONS[stat.iconKey] ?? FileText

  return (
    <Link
      to={stat.href}
      className="group flex items-start justify-between gap-4 rounded-xl border border-border bg-surface p-5 transition-colors hover:border-primary/30 hover:bg-surface"
    >
      <div className="min-w-0 space-y-1">
        <p className="text-[13px] font-medium text-ink-secondary">
          {stat.label}
        </p>
        <p className="text-2xl font-semibold tracking-tight text-ink tabular-nums">
          {stat.value}
        </p>
        <p className="text-[12.5px] text-ink-muted">{stat.description}</p>
      </div>

      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-canvas text-primary transition-colors group-hover:bg-primary-soft"
        aria-hidden="true"
      >
        <Icon size={18} strokeWidth={1.75} />
      </div>
    </Link>
  )
}

export default StatCard
