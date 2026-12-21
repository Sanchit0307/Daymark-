import { ChevronRight } from 'lucide-react'
import SidebarNavItem from './SidebarNavItem.jsx'

function SidebarNavGroup({
  group,
  isExpanded,
  hasActiveChild,
  onToggle,
  onNavigate,
}) {
  const Icon = group.icon
  const panelId = `nav-group-${group.id}`

  return (
    <div className="space-y-0.5">
      <button
        type="button"
        onClick={() => onToggle(group.id)}
        aria-expanded={isExpanded}
        aria-controls={panelId}
        className={[
          'group flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-[13.5px] font-medium transition-colors duration-100',
          hasActiveChild
            ? 'text-ink'
            : 'text-ink-secondary hover:bg-surface-hover hover:text-ink',
        ].join(' ')}
      >
        <Icon
          size={16}
          strokeWidth={1.75}
          className={
            hasActiveChild
              ? 'shrink-0 text-primary'
              : 'shrink-0 text-ink-muted group-hover:text-ink-secondary'
          }
          aria-hidden="true"
        />
        <span className="flex-1 truncate">{group.label}</span>
        {hasActiveChild && !isExpanded && (
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
            aria-hidden="true"
          />
        )}
        <ChevronRight
          size={14}
          strokeWidth={2}
          className={[
            'shrink-0 text-ink-muted transition-transform duration-150',
            isExpanded ? 'rotate-90' : '',
          ].join(' ')}
          aria-hidden="true"
        />
      </button>

      {isExpanded && (
        <div
          id={panelId}
          className="ml-4 space-y-0.5 border-l border-border pl-2"
        >
          {group.items.map((item) => (
            <SidebarNavItem
              key={item.id}
              item={item}
              nested
              onNavigate={onNavigate}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default SidebarNavGroup
