import { Link } from 'react-router-dom'
import { FileText } from 'lucide-react'
import SectionHeader from './SectionHeader.jsx'
import EntryTypeBadge from '../knowledge-vault/EntryTypeBadge.jsx'
import { formatShortDate } from '../../lib/date.js'
import { getKnowledgeVaultEntryRoute } from '../../lib/dashboardUtils.js'

function RecentNotesSection({ notes }) {
  return (
    <section aria-labelledby="recent-notes-heading" className="space-y-3.5">
      <SectionHeader
        id="recent-notes-heading"
        title="Recent Notes"
        linkTo="/knowledge-vault/notes"
        linkLabel="Knowledge Vault"
      />

      {notes.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface px-6 py-9 text-center">
          <div
            className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-canvas text-primary"
            aria-hidden="true"
          >
            <FileText size={18} strokeWidth={1.75} />
          </div>
          <p className="text-[14px] font-medium text-ink">
            No Knowledge Vault entries yet
          </p>
          <p className="mt-1 max-w-sm text-[13px] text-ink-muted">
            Capture notes, concepts, resources, or code snippets to see your
            latest updates here.
          </p>
          <Link
            to="/knowledge-vault/notes"
            state={{ openCreate: true }}
            className="mt-3.5 inline-flex items-center rounded-lg border border-border bg-canvas px-3 py-1.5 text-[12.5px] font-medium text-ink transition-colors hover:border-primary/30 hover:text-primary"
          >
            Create Note
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface">
          <ul className="divide-y divide-border-subtle">
            {notes.map((note) => {
              const visibleTags = (note.tags ?? []).slice(0, 2)

              return (
                <li key={note.id}>
                  <Link
                    to={getKnowledgeVaultEntryRoute(note.type)}
                    state={{ viewEntryId: note.id }}
                    className="group block px-4 py-3.5 transition-colors hover:bg-canvas"
                  >
                    <p className="truncate text-[13.5px] font-medium text-ink group-hover:text-primary">
                      {note.title}
                    </p>

                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-ink-muted">
                      <EntryTypeBadge type={note.type} />
                      {visibleTags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-canvas px-2 py-0.5 text-[11px] font-medium text-ink-secondary"
                        >
                          #{tag}
                        </span>
                      ))}
                      <time dateTime={note.updatedAt} className="ml-auto">
                        {formatShortDate(note.updatedAt)}
                      </time>
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </section>
  )
}

export default RecentNotesSection
