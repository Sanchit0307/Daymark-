import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Plus } from 'lucide-react'
import PageContainer from '../PageContainer.jsx'
import StorageNoticeBanner from './StorageNoticeBanner.jsx'
import VaultFilterBar from './VaultFilterBar.jsx'
import EntryCard from './EntryCard.jsx'
import EntryDetailDialog from './EntryDetailDialog.jsx'
import EntryFormDialog from './EntryFormDialog.jsx'
import DeleteConfirmDialog from './DeleteConfirmDialog.jsx'
import VaultEmptyState from './VaultEmptyState.jsx'
import { useKnowledgeVault } from '../../hooks/useKnowledgeVault.js'
import {
  CODE_LANGUAGES,
  ENTRY_TYPES,
  RESOURCE_TYPES,
} from '../../data/knowledgeVaultConstants.js'
import {
  collectAvailableTags,
  countEntriesByType,
  filterVaultEntries,
} from '../../lib/knowledgeVaultUtils.js'

const RESOURCE_FILTER_OPTIONS = [
  { value: 'all', label: 'All resource types' },
  ...RESOURCE_TYPES,
]

const LANGUAGE_FILTER_OPTIONS = [
  { value: 'all', label: 'All languages' },
  ...CODE_LANGUAGES,
]

function KnowledgeVaultWorkspace({
  title,
  description,
  createButtonLabel,
  mode = 'all',
  emptyIcon,
  emptyTitle,
  emptyMessage,
  searchPlaceholder,
}) {
  const {
    entries,
    storageNotice,
    createEntry,
    updateEntry,
    deleteEntry,
    dismissNotice,
  } = useKnowledgeVault()

  const location = useLocation()
  const navigate = useNavigate()
  const isAllMode = mode === 'all'
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [selectedTag, setSelectedTag] = useState('all')
  const [selectedResourceType, setSelectedResourceType] = useState('all')
  const [selectedLanguage, setSelectedLanguage] = useState('all')

  const [isFormOpen, setIsFormOpen] = useState(() =>
    Boolean(location.state?.openCreate),
  )
  const [editingEntry, setEditingEntry] = useState(null)
  const [viewingEntryId, setViewingEntryId] = useState(
    () => location.state?.viewEntryId ?? null,
  )
  const [deletingEntry, setDeletingEntry] = useState(null)

  useEffect(() => {
    if (location.state?.openCreate || location.state?.viewEntryId) {
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.pathname, location.state, navigate])

  const viewingEntry = useMemo(
    () =>
      viewingEntryId
        ? entries.find((item) => item.id === viewingEntryId) ?? null
        : null,
    [entries, viewingEntryId],
  )

  const counts = useMemo(() => countEntriesByType(entries), [entries])

  const sectionEntries = useMemo(
    () => (isAllMode ? entries : entries.filter((item) => item.type === mode)),
    [entries, isAllMode, mode],
  )

  const activeTypeFilter = isAllMode ? selectedCategory : mode

  const categoryScopedEntries = useMemo(
    () =>
      isAllMode && selectedCategory !== 'all'
        ? entries.filter((item) => item.type === selectedCategory)
        : sectionEntries,
    [entries, isAllMode, sectionEntries, selectedCategory],
  )

  const availableTags = useMemo(
    () => collectAvailableTags(categoryScopedEntries),
    [categoryScopedEntries],
  )

  const effectiveTag =
    selectedTag !== 'all' && !availableTags.includes(selectedTag)
      ? 'all'
      : selectedTag

  const filteredEntries = useMemo(
    () =>
      filterVaultEntries(entries, {
        type: activeTypeFilter,
        search,
        tag: effectiveTag,
        resourceType: mode === 'resource' ? selectedResourceType : 'all',
        language: mode === 'snippet' ? selectedLanguage : 'all',
      }),
    [
      entries,
      activeTypeFilter,
      search,
      effectiveTag,
      mode,
      selectedResourceType,
      selectedLanguage,
    ],
  )

  const categoryOptions = useMemo(() => {
    if (!isAllMode) return null
    return [
      { value: 'all', label: 'All', count: counts.all },
      ...ENTRY_TYPES.map((item) => ({
        value: item.value,
        label: item.pluralLabel,
        count: counts[item.value] ?? 0,
      })),
    ]
  }, [isAllMode, counts])

  const hasActiveFilters = Boolean(
    search.trim() ||
      effectiveTag !== 'all' ||
      (isAllMode && selectedCategory !== 'all') ||
      (mode === 'resource' && selectedResourceType !== 'all') ||
      (mode === 'snippet' && selectedLanguage !== 'all'),
  )

  function handleClearFilters() {
    setSearch('')
    setSelectedCategory('all')
    setSelectedTag('all')
    setSelectedResourceType('all')
    setSelectedLanguage('all')
  }

  function handleOpenCreate() {
    setEditingEntry(null)
    setIsFormOpen(true)
  }

  function handleOpenEdit(entry) {
    setViewingEntryId(null)
    setEditingEntry(entry)
    setIsFormOpen(true)
  }

  function handleCloseForm() {
    setIsFormOpen(false)
    setEditingEntry(null)
  }

  function handleSubmitForm(draft) {
    if (editingEntry) {
      return updateEntry(editingEntry.id, draft)
    }
    return createEntry(draft)
  }

  function handleRequestDelete(entry) {
    setViewingEntryId(null)
    setDeletingEntry(entry)
  }

  async function handleConfirmDelete(entry) {
    const result = await deleteEntry(entry.id)
    if (!result || result.ok) {
      setDeletingEntry(null)
    }
  }

  const defaultFormType = isAllMode ? 'note' : mode

  return (
    <PageContainer
      section="Knowledge Vault"
      title={title}
      description={description}
      actions={
        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-[13.5px] font-medium text-white transition-colors hover:bg-primary-hover"
        >
          <Plus size={16} strokeWidth={2} aria-hidden="true" />
          {createButtonLabel}
        </button>
      }
    >
      <div className="space-y-6">
        <StorageNoticeBanner
          message={storageNotice}
          onDismiss={dismissNotice}
        />

        {(sectionEntries.length > 0 || hasActiveFilters) && (
          <VaultFilterBar
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder={searchPlaceholder}
            categoryOptions={categoryOptions}
            selectedCategory={selectedCategory}
            onCategoryChange={(next) => {
              setSelectedCategory(next)
              setSelectedTag('all')
            }}
            secondaryFilterLabel={
              mode === 'resource'
                ? 'Filter by resource type'
                : mode === 'snippet'
                  ? 'Filter by language'
                  : undefined
            }
            secondaryFilterOptions={
              mode === 'resource'
                ? RESOURCE_FILTER_OPTIONS
                : mode === 'snippet'
                  ? LANGUAGE_FILTER_OPTIONS
                  : undefined
            }
            selectedSecondaryFilter={
              mode === 'resource'
                ? selectedResourceType
                : mode === 'snippet'
                  ? selectedLanguage
                  : undefined
            }
            onSecondaryFilterChange={
              mode === 'resource'
                ? setSelectedResourceType
                : mode === 'snippet'
                  ? setSelectedLanguage
                  : undefined
            }
            availableTags={availableTags}
            selectedTag={effectiveTag}
            onTagChange={setSelectedTag}
            resultCount={filteredEntries.length}
            hasActiveFilters={hasActiveFilters}
            onClearFilters={handleClearFilters}
          />
        )}

        {filteredEntries.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredEntries.map((entry) => (
              <EntryCard
                key={entry.id}
                entry={entry}
                showTypeBadge={isAllMode}
                onView={(selected) => setViewingEntryId(selected.id)}
                onEdit={handleOpenEdit}
                onDelete={handleRequestDelete}
              />
            ))}
          </div>
        ) : sectionEntries.length === 0 ? (
          <VaultEmptyState
            icon={emptyIcon}
            title={emptyTitle}
            message={emptyMessage}
            actionLabel={createButtonLabel}
            onAction={handleOpenCreate}
          />
        ) : (
          <VaultEmptyState
            icon={emptyIcon}
            title="No matching entries"
            message="Try adjusting your search query or clearing active filters."
            actionLabel="Clear filters"
            onAction={handleClearFilters}
          />
        )}
      </div>

      {/* Create / Edit Modal */}
      {isFormOpen && (
        <EntryFormDialog
          key={editingEntry ? `edit-${editingEntry.id}` : `new-${defaultFormType}`}
          isOpen={isFormOpen}
          onClose={handleCloseForm}
          onSubmit={handleSubmitForm}
          initialEntry={editingEntry}
          defaultType={defaultFormType}
          lockType={!isAllMode}
        />
      )}

      {/* Detail Modal */}
      <EntryDetailDialog
        entry={viewingEntry}
        onClose={() => setViewingEntryId(null)}
        onEdit={handleOpenEdit}
        onDelete={handleRequestDelete}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmDialog
        entry={deletingEntry}
        onCancel={() => setDeletingEntry(null)}
        onConfirm={handleConfirmDelete}
      />
    </PageContainer>
  )
}

export default KnowledgeVaultWorkspace
