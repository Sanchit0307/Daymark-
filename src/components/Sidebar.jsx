import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { X } from 'lucide-react'
import BrandMark from './BrandMark.jsx'
import SidebarNavItem from './SidebarNavItem.jsx'
import SidebarNavGroup from './SidebarNavGroup.jsx'
import {
  PRIMARY_NAV_ITEMS,
  NAV_GROUPS,
  FOOTER_NAV_ITEMS,
} from '../config/navigation.js'

function getInitialExpandedState() {
  return Object.fromEntries(
    NAV_GROUPS.map((group) => [group.id, Boolean(group.defaultOpen)]),
  )
}

function isGroupActive(group, pathname) {
  return group.items.some((item) => pathname === item.path)
}

function SidebarContent({ onNavigate, onClose, showCloseButton = false }) {
  const { pathname } = useLocation()
  const [prevPathname, setPrevPathname] = useState(pathname)
  const [expandedGroups, setExpandedGroups] = useState(getInitialExpandedState)

  if (pathname !== prevPathname) {
    setPrevPathname(pathname)
    const activeGroup = NAV_GROUPS.find((group) =>
      isGroupActive(group, pathname),
    )
    if (activeGroup && !expandedGroups[activeGroup.id]) {
      setExpandedGroups((prev) => ({ ...prev, [activeGroup.id]: true }))
    }
  }

  function handleToggleGroup(groupId) {
    setExpandedGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }))
  }

  return (
    <div className="flex h-full flex-col bg-sidebar">
      {/* Brand header */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-border-subtle px-4">
        <Link
          to="/"
          onClick={onNavigate}
          className="rounded-md focus-visible:outline-primary"
          aria-label="Daymark Dashboard"
        >
          <BrandMark />
        </Link>

        {showCloseButton && (
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-md text-ink-secondary hover:bg-surface-hover hover:text-ink"
            aria-label="Close navigation menu"
          >
            <X size={18} strokeWidth={1.75} />
          </button>
        )}
      </div>

      {/* Primary & grouped navigation */}
      <nav
        aria-label="Primary navigation"
        className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
      >
        <div className="space-y-0.5">
          {PRIMARY_NAV_ITEMS.map((item) => (
            <SidebarNavItem
              key={item.id}
              item={item}
              onNavigate={onNavigate}
            />
          ))}
        </div>

        <div className="space-y-2">
          {NAV_GROUPS.map((group) => (
            <SidebarNavGroup
              key={group.id}
              group={group}
              isExpanded={Boolean(expandedGroups[group.id])}
              hasActiveChild={isGroupActive(group, pathname)}
              onToggle={handleToggleGroup}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      </nav>

      {/* Pinned footer navigation */}
      <div className="shrink-0 border-t border-border-subtle px-3 py-3">
        {FOOTER_NAV_ITEMS.map((item) => (
          <SidebarNavItem
            key={item.id}
            item={item}
            onNavigate={onNavigate}
          />
        ))}
      </div>
    </div>
  )
}

function Sidebar({ isMobileOpen, onCloseMobile }) {
  useEffect(() => {
    if (!isMobileOpen) return

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onCloseMobile()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isMobileOpen, onCloseMobile])

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-border">
        <SidebarContent />
      </aside>

      {/* Mobile slide-over drawer */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Workspace navigation"
        >
          <div
            className="fixed inset-0 bg-backdrop transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-border bg-sidebar shadow-lg">
            <SidebarContent
              showCloseButton
              onClose={onCloseMobile}
              onNavigate={onCloseMobile}
            />
          </aside>
        </div>
      )}
    </>
  )
}

export default Sidebar
