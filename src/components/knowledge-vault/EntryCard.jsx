import { ExternalLink, Pencil, Trash2 } from 'lucide-react'
import EntryTypeBadge from './EntryTypeBadge.jsx'
import {
  CODE_LANGUAGE_MAP,
  RESOURCE_TYPE_MAP,
} from '../../data/knowledgeVaultConstants.js'
import { formatShortDate } from '../../lib/date.js'
import { getUrlHostname } from '../../lib/knowledgeVaultUtils.js'

function EntryCard({ entry, onView, onEdit, onDelete, showTypeBadge = true }) {
  const visibleTags = entry.tags.slice(0, 4)
  const hiddenTagCount = entry.tags.length - visibleTags.length
  const resourceLabel =
    entry.type === 'resource'
      ? RESOURCE_TYPE_MAP[entry.resourceType]?.label ?? 'Resource'
      : null
  const languageLabel =
    entry.type === 'snippet'
      ? CODE_LANGUAGE_MAP[entry.language]?.label ?? entry.language
      : null

  return (
    <article className="group flex h-full flex-col justify-between rounded-xl border border-border bg-surface p-5 transition-colors hover:border-primary/30">
      <div className="space-y-3">
        {/* Badges row */}
        <div className="flex flex-wrap items-center gap-1.5">
          {showTypeBadge && <EntryTypeBadge type={entry.type} />}

          {resourceLabel && (
            <span className="rounded-md border border-border-subtle bg-canvas px-2 py-0.5 text-[11.5px] font-medium text-ink-secondary">
              {resourceLabel}
            </span>
          )}

          {languageLabel && (
            <span className="rounded-md border border-border-subtle bg-canvas px-2 py-0.5 font-mono text-[11px] font-medium text-ink-secondary">
              {languageLabel}
            </span>
          )}
        </div>

        {/* Title (opens detail view) */}
        <h3 className="text-[15px] font-semibold tracking-tight text-ink">
          <button
            type="button"
            onClick={() => onView(entry)}
            className="cursor-pointer text-left transition-colors hover:text-primary focus-visible:outline-primary"
          >
            {entry.title}
          </button>
        </h3>

        {/* Type-specific body preview */}
        {entry.type === 'resource' && entry.url && (
          <a
            href={entry.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex max-w-full items-center gap-1.5 text-[12.5px] font-medium text-primary hover:underline"
          >
            <ExternalLink size={13} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
            <span className="truncate">{getUrlHostname(entry.url)}</span>
          </a>
        )}

        {entry.content && (
          <p className="line-clamp-3 text-[13.5px] leading-relaxed text-ink-secondary">
            {entry.content}
          </p>
        )}

        {entry.type === 'snippet' && entry.code && (
          <pre className="max-h-28 overflow-hidden rounded-lg border border-border-subtle bg-canvas px-3 py-2.5 font-mono text-[12px] leading-relaxed text-ink">
            <code>{entry.code}</code>
          </pre>
        )}

        {entry.type === 'concept' &&
          Array.isArray(entry.relatedTopics) &&
          entry.relatedTopics.length > 0 && (
            <p className="text-[12px] text-ink-muted">
              <span className="font-medium text-ink-secondary">Related:</span>{' '}
              {entry.relatedTopics.slice(0, 3).join(', ')}
              {entry.relatedTopics.length > 3
                ? ` +${entry.relatedTopics.length - 3}`
                : ''}
            </p>
          )}
      </div>

      {/* Tags & footer */}
      <div className="mt-4 space-y-3">
        {visibleTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {visibleTags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-canvas px-2 py-0.5 text-[11.5px] font-medium text-ink-secondary"
              >
                #{tag}
              </span>
            ))}
            {hiddenTagCount > 0 && (
              <span className="rounded-full bg-canvas px-2 py-0.5 text-[11.5px] font-medium text-ink-muted">
                +{hiddenTagCount}
              </span>
            )}
          </div>
        )}

        <div className="flex items-center justify-between gap-2 border-t border-border-subtle pt-3">
          <time
            dateTime={entry.updatedAt}
            className="text-[12px] text-ink-muted"
          >
            Updated {formatShortDate(entry.updatedAt)}
          </time>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onEdit(entry)}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
              aria-label={`Edit ${entry.title}`}
              title="Edit"
            >
              <Pencil size={14} strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => onDelete(entry)}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
              aria-label={`Delete ${entry.title}`}
              title="Delete"
            >
              <Trash2 size={14} strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}

export default EntryCard
