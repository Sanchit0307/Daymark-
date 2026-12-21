import { Link } from 'react-router-dom'
import { FilePlus2, FolderPlus, Route } from 'lucide-react'
import SectionHeader from './SectionHeader.jsx'

const ACTION_ICONS = {
  note: FilePlus2,
  learning: Route,
  project: FolderPlus,
}

function QuickActionsSection({ actions }) {
  return (
    <section aria-labelledby="quick-actions-heading" className="space-y-3.5">
      <SectionHeader id="quick-actions-heading" title="Quick Actions" />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {actions.map((action) => {
          const Icon = ACTION_ICONS[action.iconKey] ?? FilePlus2

          return (
            <Link
              key={action.id}
              to={action.targetPath}
              state={action.state}
              className="group flex items-start gap-3 rounded-xl border border-border bg-surface p-4 text-left transition-colors hover:border-primary/30 hover:bg-canvas"
            >
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-canvas text-primary transition-colors group-hover:bg-primary-soft"
                aria-hidden="true"
              >
                <Icon size={16} strokeWidth={1.75} />
              </div>

              <div className="min-w-0 space-y-0.5">
                <p className="text-[13.5px] font-medium text-ink group-hover:text-primary">
                  {action.label}
                </p>
                <p className="text-[12.5px] leading-snug text-ink-muted">
                  {action.description}
                </p>
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

export default QuickActionsSection
