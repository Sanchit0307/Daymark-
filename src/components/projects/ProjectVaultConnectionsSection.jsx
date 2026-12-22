import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink, Link2, Search, Unlink } from 'lucide-react'
import VaultDialog from '../knowledge-vault/VaultDialog.jsx'
import EntryTypeBadge from '../knowledge-vault/EntryTypeBadge.jsx'

const ENTRY_TYPE_ROUTE = {
  note: '/knowledge-vault/notes',
  concept: '/knowledge-vault/concepts',
  resource: '/knowledge-vault/resources',
  snippet: '/knowledge-vault/snippets',
}

function ProjectVaultConnectionsSection({
  relatedNoteIds,
  vaultEntries,
  onSaveLinks,
  onUnlink,
}) {
  const [isPickerOpen, setIsPickerOpen] = useState(false)
  const [selectedIds, setSelectedIds] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedEntryId, setExpandedEntryId] = useState(null)
  const [isSavingLinks, setIsSavingLinks] = useState(false)

  const vaultMap = useMemo(
    () => new Map(vaultEntries.map((entry) => [entry.id, entry])),
    [vaultEntries],
  )

  const resolvedLinks = useMemo(
    () =>
      relatedNoteIds.map((id) => ({
        id,
        entry: vaultMap.get(id) ?? null,
      })),
    [relatedNoteIds, vaultMap],
  )

  const validLinks = resolvedLinks.filter((item) => item.entry)
  const missingLinks = resolvedLinks.filter((item) => !item.entry)

  const filteredVaultEntries = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return vaultEntries
    return vaultEntries.filter((entry) =>
      [entry.title, entry.content, ...(entry.tags ?? [])]
        .join(' ')
        .toLowerCase()
        .includes(query),
    )
  }, [vaultEntries, searchQuery])

  function handleOpenPicker() {
    setSelectedIds(relatedNoteIds)
    setSearchQuery('')
    setIsPickerOpen(true)
  }

  function handleToggleSelection(entryId) {
    setSelectedIds((prev) =>
      prev.includes(entryId)
        ? prev.filter((id) => id !== entryId)
        : [...prev, entryId],
    )
  }

  async function handleSavePicker() {
    if (isSavingLinks) return
    setIsSavingLinks(true)
    try {
      const result = await onSaveLinks(selectedIds)
      if (!result || result.ok) {
        setIsPickerOpen(false)
      }
    } finally {
      setIsSavingLinks(false)
    }
  }

  return (
    <section
      aria-labelledby="project-vault-heading"
      className="rounded-xl border border-border bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-0.5">
          <h2
            id="project-vault-heading"
            className="text-[15px] font-semibold tracking-tight text-ink"
          >
            Knowledge Vault Connections
          </h2>
          <p className="text-[13px] text-ink-secondary">
            Link notes, concepts, resources, or snippets without duplicating them.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenPicker}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-canvas px-3 py-1.5 text-[12.5px] font-medium text-ink transition-colors hover:border-primary/30 hover:text-primary"
        >
          <Link2 size={14} strokeWidth={1.75} aria-hidden="true" />
          Connect Entries
        </button>
      </div>

      {validLinks.length === 0 && missingLinks.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-border bg-canvas px-4 py-6 text-center">
          <p className="text-[13px] text-ink-secondary">
            {vaultEntries.length === 0
              ? 'Your Knowledge Vault has no entries yet.'
              : 'No Knowledge Vault entries connected yet.'}
          </p>
          {vaultEntries.length === 0 && (
            <Link
              to="/knowledge-vault/notes"
              className="mt-1.5 inline-block text-[12.5px] font-medium text-primary hover:underline"
            >
              Open Knowledge Vault
            </Link>
          )}
        </div>
      ) : (
        <div className="mt-4 space-y-2.5">
          {validLinks.length > 0 && (
            <ul className="space-y-2">
              {validLinks.map(({ id, entry }) => {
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

                      <div className="flex shrink-0 items-center gap-2">
                        <Link
                          to={sectionRoute}
                          className="text-[12px] font-medium text-primary hover:underline"
                        >
                          Open
                        </Link>
                        <button
                          type="button"
                          onClick={() => onUnlink(id)}
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
                          aria-label={`Unlink ${entry.title}`}
                          title="Unlink"
                        >
                          <Unlink size={13.5} strokeWidth={1.75} />
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="space-y-2 border-t border-border-subtle bg-surface px-3.5 py-3 text-[13px]">
                        {entry.type === 'resource' && entry.url && (
                          <a
                            href={entry.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-medium break-all text-primary hover:underline"
                          >
                            {entry.url}
                            <ExternalLink size={13} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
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
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}

          {missingLinks.length > 0 && (
            <div className="space-y-1.5 rounded-lg border border-warning-border bg-warning-soft px-3.5 py-2.5 text-[12.5px] text-warning">
              <p className="font-medium">
                {missingLinks.length} linked Knowledge Vault{' '}
                {missingLinks.length === 1 ? 'entry is' : 'entries are'} missing
                (it may have been deleted).
              </p>
              <div className="flex flex-wrap gap-2">
                {missingLinks.map(({ id }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onUnlink(id)}
                    className="cursor-pointer font-medium text-warning underline underline-offset-2 hover:opacity-80"
                  >
                    Remove missing link
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Connect Vault entries dialog */}
      <VaultDialog
        isOpen={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        title="Connect Knowledge Vault Entries"
        subtitle="Select existing notes, concepts, resources, or code snippets to link to this project."
        maxWidthClass="max-w-xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsPickerOpen(false)}
              className="cursor-pointer rounded-lg border border-border bg-surface px-3.5 py-1.5 text-[13px] font-medium text-ink-secondary hover:bg-surface-hover hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSavePicker}
              disabled={isSavingLinks}
              className="cursor-pointer rounded-lg bg-primary px-4 py-1.5 text-[13px] font-medium text-white hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSavingLinks ? 'Saving...' : 'Save Connections'}
            </button>
          </>
        }
      >
        {vaultEntries.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-canvas px-4 py-8 text-center">
            <p className="text-[13.5px] text-ink-secondary">
              No entries exist in your Knowledge Vault yet.
            </p>
            <Link
              to="/knowledge-vault/notes"
              onClick={() => setIsPickerOpen(false)}
              className="mt-2 inline-block text-[13px] font-medium text-primary hover:underline"
            >
              Go to Knowledge Vault
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="relative">
              <Search
                size={14}
                strokeWidth={1.75}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search Knowledge Vault entries..."
                aria-label="Search Knowledge Vault entries"
                className="w-full rounded-lg border border-border bg-surface py-2 pr-3 pl-8 text-[13px] text-ink placeholder:text-ink-muted focus:border-primary focus:ring-1 focus:ring-primary/20 focus:outline-none"
              />
            </div>

            <div className="max-h-64 overflow-y-auto rounded-lg border border-border">
              {filteredVaultEntries.length === 0 ? (
                <p className="px-4 py-6 text-center text-[13px] text-ink-muted">
                  No matching Knowledge Vault entries.
                </p>
              ) : (
                <ul className="divide-y divide-border-subtle">
                  {filteredVaultEntries.map((entry) => {
                    const isChecked = selectedIds.includes(entry.id)
                    return (
                      <li key={entry.id}>
                        <label className="flex cursor-pointer items-center gap-3 px-3.5 py-2.5 transition-colors hover:bg-canvas">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleToggleSelection(entry.id)}
                            className="h-4 w-4 shrink-0 rounded border-border accent-primary"
                          />
                          <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">
                            {entry.title}
                          </span>
                          <EntryTypeBadge type={entry.type} />
                        </label>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </div>
        )}
      </VaultDialog>
    </section>
  )
}

export default ProjectVaultConnectionsSection
