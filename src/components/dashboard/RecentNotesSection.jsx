import { Link } from 'react-router-dom'
import { FileText } from 'lucide-react'
import SectionHeader from './SectionHeader.jsx'
import { formatShortDate } from '../../lib/date.js'

function RecentNotesSection({ notes }) {
  return (
    <section aria-labelledby="recent-notes-heading" className="space-y-3.5">
      <SectionHeader
        id="recent-notes-heading"
        title="Recent Notes"
        linkTo="/knowledge-vault/notes"
        linkLabel="Knowledge Vault"
      />

      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <ul className="divide-y divide-border-subtle">
          {notes.map((note) => (
            <li key={note.id}>
              <Link
                to={note.href}
                className="group flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-canvas"
              >
                <div
                  className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border-subtle bg-canvas text-ink-muted group-hover:text-primary"
                  aria-hidden="true"
                >
                  <FileText size={14} strokeWidth={1.75} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-medium text-ink group-hover:text-primary">
                    {note.title}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-ink-muted">
                    <span className="rounded bg-primary-soft/70 px-1.5 py-0.5 text-[11px] font-medium text-primary">
                      {note.category}
                    </span>
                    <span aria-hidden="true">&middot;</span>
                    <time dateTime={note.updatedAt}>
                      Updated {formatShortDate(note.updatedAt)}
                    </time>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export default RecentNotesSection
