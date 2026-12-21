import { NavLink } from 'react-router-dom'

function SidebarNavItem({ item, nested = false, onNavigate }) {
  const Icon = item.icon

  return (
    <NavLink
      to={item.path}
      end={item.end}
      onClick={onNavigate}
      className={({ isActive }) =>
        [
          'group relative flex items-center gap-2.5 rounded-md text-[13.5px] transition-colors duration-100',
          nested ? 'py-1.5 pr-2.5 pl-3' : 'px-2.5 py-2 font-medium',
          isActive
            ? 'bg-primary-soft font-medium text-primary'
            : 'text-ink-secondary hover:bg-surface-hover hover:text-ink',
        ].join(' ')
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span
              className="absolute top-1.5 bottom-1.5 left-0 w-0.5 rounded-full bg-primary"
              aria-hidden="true"
            />
          )}
          <Icon
            size={nested ? 15 : 16}
            strokeWidth={isActive ? 2 : 1.75}
            className={
              isActive
                ? 'shrink-0 text-primary'
                : 'shrink-0 text-ink-muted group-hover:text-ink-secondary'
            }
            aria-hidden="true"
          />
          <span className="truncate">{item.label}</span>
        </>
      )}
    </NavLink>
  )
}

export default SidebarNavItem
