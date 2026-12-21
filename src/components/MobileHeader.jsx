import { Link, useLocation } from 'react-router-dom'
import { Menu } from 'lucide-react'
import BrandMark from './BrandMark.jsx'
import { getRouteMeta } from '../config/navigation.js'

function MobileHeader({ onOpenMenu }) {
  const { pathname } = useLocation()
  const { title } = getRouteMeta(pathname)

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-border bg-surface px-4 lg:hidden">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink-secondary hover:bg-surface-hover hover:text-ink"
          aria-label="Open navigation menu"
        >
          <Menu size={19} strokeWidth={1.75} />
        </button>
        <Link
          to="/"
          className="shrink-0 rounded-md focus-visible:outline-primary"
          aria-label="Daymark Dashboard"
        >
          <BrandMark compact />
        </Link>
      </div>

      {title !== 'Daymark' && title !== 'Dashboard' && (
        <span className="truncate pl-3 text-[13px] font-medium text-ink-secondary">
          {title}
        </span>
      )}
    </header>
  )
}

export default MobileHeader
