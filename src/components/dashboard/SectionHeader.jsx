import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

function SectionHeader({ id, title, meta, linkTo, linkLabel }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <div className="flex items-baseline gap-2.5">
        <h2
          id={id}
          className="text-[15px] font-semibold tracking-tight text-ink"
        >
          {title}
        </h2>
        {meta && (
          <span className="text-[12.5px] font-normal text-ink-muted">
            {meta}
          </span>
        )}
      </div>

      {linkTo && linkLabel && (
        <Link
          to={linkTo}
          className="inline-flex items-center gap-1 rounded-sm text-[13px] font-medium text-primary transition-colors hover:text-primary-hover"
        >
          {linkLabel}
          <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
        </Link>
      )}
    </div>
  )
}

export default SectionHeader
