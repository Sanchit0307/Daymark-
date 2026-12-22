import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink, Pencil, Trash2 } from 'lucide-react'
import VaultDialog from '../knowledge-vault/VaultDialog.jsx'
import EntryTypeBadge from '../knowledge-vault/EntryTypeBadge.jsx'
import LearningStatusBadge from './LearningStatusBadge.jsx'
import { LEARNING_STATUSES } from '../../data/learningHubConstants.js'
import { formatDateTime } from '../../lib/date.js'

const ENTRY_TYPE_ROUTE = {
  note: '/knowledge-vault/notes',
  concept: '/knowledge-vault/concepts',
  resource: '/knowledge-vault/resources',
  snippet: '/knowledge-vault/snippets',
}

function TopicDetailDialog({
  topic,
  parentPathTitle,
  vaultEntriesMap,
  onClose,
  onStatusChange,
  onEdit,
  onDelete,
}) {
  const [expandedEntryId, setExpandedEntryId] = useState(null)

  if (!topic) return null

  const linkedItems = (topic.relatedNoteIds ?? []).map((id) => ({
    id,
    entry: vaultEntriesMap.get(id) ?? null,
  }))
  const missingCount = linkedItems.filter((item) => !item.entry).length
  const validLinked = linkedItems.filter((item) => item.entry)

  return (
    <VaultDialog
      isOpen={Boolean(topic)}
      onClose={onClose}
      title={topic.title}
      maxWidthClass="max-w-2xl"
      footer={
        <>
          <button
            type="button"
            onClick={() => onDelete(topic)}
            className="mr-auto inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-danger-border bg-surface px-3 py-1.5 text-[13px] font-medium text-danger transition-colors hover:bg-danger-soft"
          >
            <Trash2 size={14} strokeWidth={1.75} aria-hidden="true" />
            Delete
          </button>

          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-border bg-surface px-3.5 py-1.5 text-[13px] font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => onEdit(topic)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-[13px] font-medium text-white transition-colors hover:bg-primary-hover"
          >
            <Pencil size={14} strokeWidth={1.75} aria-hidden="true" />
            Edit
          </button>
        </>
      }
    >
      <div className="space-y-5">
        {/* Status & parent path */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <LearningStatusBadge status={topic.status} />
            {parentPathTitle && (
              <Link
                to={`/learning-hub/paths/${topic.learningPathId}`}
                onClick={onClose}
                className="text-[13px] font-medium text-primary hover:underline"
              >
                {parentPathTitle}
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="detail-topic-status"
              className="text-[12px] font-medium text-ink-muted"
            >
              Status
            </label>
            <select
              id="detail-topic-status"
              value={topic.status}
              onChange={(event) =>
                onStatusChange(topic.id, event.target.value)
              }
              className="cursor-pointer rounded-lg border border-border bg-canvas px-2.5 py-1 text-[12.5px] font-medium text-ink focus:border-primary focus:ring-1 focus:ring-primary/20 focus:outline-none"
            >
              {LEARNING_STATUSES.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Description */}
        {topic.description ? (
          <div className="space-y-1.5">
            <h3 className="text-[12px] font-medium tracking-wide text-ink-muted uppercase">
              Description
            </h3>
            <p className="text-[14px] leading-relaxed whitespace-pre-wrap text-ink">
              {topic.description}
            </p>
          </div>
        ) : (
          <p className="text-[13.5px] text-ink-muted">
            No description added for this topic yet.
          </p>
        )}

        {/* Linked Knowledge Vault entries */}
        <div className="space-y-2.5 border-t border-border-subtle pt-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[12px] font-medium tracking-wide text-ink-muted uppercase">
              Linked Knowledge Vault Entries
            </h3>
            <button
              type="button"
              onClick={() => onEdit(topic)}
              className="cursor-pointer text-[12.5px] font-medium text-primary hover:underline"
            >
              Manage links
            </button>
          </div>

          {validLinked.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-canvas px-4 py-5 text-center">
              <p className="text-[13px] text-ink-secondary">
                {vaultEntriesMap.size === 0
                  ? 'Your Knowledge Vault has no entries yet.'
                  : 'No Knowledge Vault entries are linked to this topic yet.'}
              </p>
              {vaultEntriesMap.size === 0 && (
                <Link
                  to="/knowledge-vault/notes"
                  onClick={onClose}
                  className="mt-1.5 inline-block text-[12.5px] font-medium text-primary hover:underline"
                >
                  Open Knowledge Vault
                </Link>
              )}
            </div>
          ) : (
            <ul className="space-y-2">
              {validLinked.map(({ id, entry }) => {
                const isExpanded = expandedEntryId === id
                const sectionRoute =
                  ENTRY_TYPE_ROUTE[entry.type] ?? '/knowledge-vault/notes'

                return (
                  <li
                    key={id}
                    className="overflow-hidden rounded-lg border border-border bg-canvas"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedEntryId(isExpanded ? null : id)
                        }
                        className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                      >
                        <EntryTypeBadge type={entry.type} />
                        <span className="truncate text-[13.5px] font-medium text-ink hover:text-primary">
                          {entry.title}
                        </span>
                      </button>

                      <Link
                        to={sectionRoute}
                        onClick={onClose}
                        className="shrink-0 text-[12px] font-medium text-primary hover:underline"
                      >
                        Open section
                      </Link>
                    </div>

                    {isExpanded && (
                      <div className="space-y-2.5 border-t border-border-subtle bg-surface px-3.5 py-3 text-[13px]">
                        {entry.type === 'resource' && entry.url && (
                          <a
                            href={entry.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-medium break-all text-primary hover:underline"
                          >
                            {entry.url}
                            <ExternalLink
                              size={13}
                              strokeWidth={1.75}
                              className="shrink-0"
                              aria-hidden="true"
                            />
                          </a>
                        )}
                        {entry.content && (
                          <p className="leading-relaxed whitespace-pre-wrap text-ink-secondary">
                            {entry.content}
                          </p>
                        )}
                        {entry.type === 'snippet' && entry.code && (
                          <pre className="overflow-x-auto rounded-md border border-border-subtle bg-canvas p-3 font-mono text-[12px] leading-relaxed text-ink">
                            <code>{entry.code}</code>
                          </pre>
                        )}
                        {entry.tags?.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {entry.tags.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full bg-canvas px-2 py-0.5 text-[11.5px] font-medium text-ink-secondary"
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}

          {missingCount > 0 && (
            <p className="text-[12px] text-ink-muted">
              {missingCount} previously linked{' '}
              {missingCount === 1 ? 'entry is' : 'entries are'} no longer in
              the Knowledge Vault.
            </p>
          )}
        </div>

        {/* Timestamps */}
        <dl className="grid grid-cols-1 gap-3 border-t border-border-subtle pt-4 text-[12.5px] sm:grid-cols-2">
          <div>
            <dt className="text-ink-muted">Created</dt>
            <dd className="mt-0.5 font-medium text-ink-secondary">
              <time dateTime={topic.createdAt}>
                {formatDateTime(topic.createdAt)}
              </time>
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">Last updated</dt>
            <dd className="mt-0.5 font-medium text-ink-secondary">
              <time dateTime={topic.updatedAt}>
                {formatDateTime(topic.updatedAt)}
              </time>
            </dd>
          </div>
        </dl>
      </div>
    </VaultDialog>
  )
}

export default TopicDetailDialog
