import { useState } from 'react'
import { Check, Copy, ExternalLink, Pencil, Trash2 } from 'lucide-react'
import VaultDialog from './VaultDialog.jsx'
import EntryTypeBadge from './EntryTypeBadge.jsx'
import {
  CODE_LANGUAGE_MAP,
  RESOURCE_TYPE_MAP,
} from '../../data/knowledgeVaultConstants.js'
import { formatDateTime } from '../../lib/date.js'

function EntryDetailDialog({ entry, onClose, onEdit, onDelete }) {
  const [copied, setCopied] = useState(false)

  if (!entry) return null

  const resourceLabel =
    entry.type === 'resource'
      ? RESOURCE_TYPE_MAP[entry.resourceType]?.label ?? 'Other'
      : null
  const languageLabel =
    entry.type === 'snippet'
      ? CODE_LANGUAGE_MAP[entry.language]?.label ?? entry.language
      : null

  async function handleCopyCode() {
    if (!entry.code) return
    try {
      await navigator.clipboard.writeText(entry.code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  return (
    <VaultDialog
      isOpen={Boolean(entry)}
      onClose={onClose}
      title={entry.title}
      maxWidthClass="max-w-2xl"
      footer={
        <>
          <button
            type="button"
            onClick={() => onDelete(entry)}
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
            onClick={() => onEdit(entry)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-[13px] font-medium text-white transition-colors hover:bg-primary-hover"
          >
            <Pencil size={14} strokeWidth={1.75} aria-hidden="true" />
            Edit
          </button>
        </>
      }
    >
      <div className="space-y-5">
        {/* Metadata badges */}
        <div className="flex flex-wrap items-center gap-2">
          <EntryTypeBadge type={entry.type} />
          {resourceLabel && (
            <span className="rounded-md border border-border-subtle bg-canvas px-2 py-0.5 text-[11.5px] font-medium text-ink-secondary">
              {resourceLabel}
            </span>
          )}
          {languageLabel && (
            <span className="rounded-md border border-border-subtle bg-canvas px-2 py-0.5 font-mono text-[11.5px] font-medium text-ink-secondary">
              {languageLabel}
            </span>
          )}
        </div>

        {/* Resource URL */}
        {entry.type === 'resource' && entry.url && (
          <div className="rounded-lg border border-border-subtle bg-canvas px-3.5 py-2.5">
            <p className="text-[11.5px] font-medium tracking-wide text-ink-muted uppercase">
              Resource URL
            </p>
            <a
              href={entry.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex max-w-full items-center gap-1.5 text-[13.5px] font-medium text-primary hover:underline"
            >
              <span className="break-all">{entry.url}</span>
              <ExternalLink size={14} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
            </a>
          </div>
        )}

        {/* Description / Note Content */}
        {entry.content && (
          <div className="space-y-1.5">
            <h3 className="text-[12px] font-medium tracking-wide text-ink-muted uppercase">
              {entry.type === 'resource' || entry.type === 'snippet'
                ? 'Description'
                : 'Content'}
            </h3>
            <p className="text-[14px] leading-relaxed whitespace-pre-wrap text-ink">
              {entry.content}
            </p>
          </div>
        )}

        {/* Snippet Code Block */}
        {entry.type === 'snippet' && entry.code && (
          <div className="overflow-hidden rounded-lg border border-border bg-canvas">
            <div className="flex items-center justify-between border-b border-border-subtle bg-sidebar px-3.5 py-2">
              <span className="font-mono text-[12px] font-medium text-ink-secondary">
                {languageLabel}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1 text-[12px] font-medium text-ink-secondary transition-colors hover:text-ink"
              >
                {copied ? (
                  <>
                    <Check size={13} strokeWidth={2} className="text-accent" aria-hidden="true" />
                    <span className="text-accent">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy size={13} strokeWidth={1.75} aria-hidden="true" />
                    Copy code
                  </>
                )}
              </button>
            </div>
            <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed text-ink">
              <code>{entry.code}</code>
            </pre>
          </div>
        )}

        {/* Concept Related Topics */}
        {entry.type === 'concept' &&
          Array.isArray(entry.relatedTopics) &&
          entry.relatedTopics.length > 0 && (
            <div className="space-y-1.5">
              <h3 className="text-[12px] font-medium tracking-wide text-ink-muted uppercase">
                Related Topics
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {entry.relatedTopics.map((topic) => (
                  <span
                    key={topic}
                    className="rounded-md border border-border-subtle bg-canvas px-2.5 py-1 text-[12.5px] font-medium text-ink-secondary"
                  >
                    {topic}
                  </span>
                ))}
              </div>
            </div>
          )}

        {/* Tags */}
        {entry.tags.length > 0 && (
          <div className="space-y-1.5">
            <h3 className="text-[12px] font-medium tracking-wide text-ink-muted uppercase">
              Tags
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {entry.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[12px] font-medium text-primary"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Timestamps */}
        <dl className="grid grid-cols-1 gap-3 border-t border-border-subtle pt-4 text-[12.5px] sm:grid-cols-2">
          <div>
            <dt className="text-ink-muted">Created</dt>
            <dd className="mt-0.5 font-medium text-ink-secondary">
              <time dateTime={entry.createdAt}>
                {formatDateTime(entry.createdAt)}
              </time>
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">Last updated</dt>
            <dd className="mt-0.5 font-medium text-ink-secondary">
              <time dateTime={entry.updatedAt}>
                {formatDateTime(entry.updatedAt)}
              </time>
            </dd>
          </div>
        </dl>
      </div>
    </VaultDialog>
  )
}

export default EntryDetailDialog
