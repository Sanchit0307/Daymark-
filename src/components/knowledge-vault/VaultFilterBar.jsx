import { Search, X } from 'lucide-react'

function VaultFilterBar({
  search,
  onSearchChange,
  searchPlaceholder = 'Search title, content, or tags...',
  categoryOptions,
  selectedCategory,
  onCategoryChange,
  secondaryFilterLabel,
  secondaryFilterOptions,
  selectedSecondaryFilter,
  onSecondaryFilterChange,
  availableTags = [],
  selectedTag,
  onTagChange,
  resultCount,
  hasActiveFilters,
  onClearFilters,
}) {
  return (
    <div className="space-y-3">
      {/* Category tabs (optional, used on All Notes) */}
      {categoryOptions && (
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="tablist"
          aria-label="Filter by category"
        >
          {categoryOptions.map((option) => {
            const isSelected = selectedCategory === option.value
            return (
              <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onCategoryChange(option.value)}
                className={[
                  'inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[13px] font-medium transition-colors',
                  isSelected
                    ? 'border-primary/25 bg-primary-soft text-primary'
                    : 'border-border bg-surface text-ink-secondary hover:bg-surface-hover hover:text-ink',
                ].join(' ')}
              >
                <span>{option.label}</span>
                {typeof option.count === 'number' && (
                  <span
                    className={[
                      'rounded px-1.5 py-0.2 text-[11.5px] tabular-nums',
                      isSelected
                        ? 'bg-primary/10 text-primary'
                        : 'bg-canvas text-ink-muted',
                    ].join(' ')}
                  >
                    {option.count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}

      {/* Search & secondary dropdown row */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            size={15}
            strokeWidth={1.75}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="w-full rounded-lg border border-border bg-surface py-2 pr-9 pl-9 text-[13.5px] text-ink placeholder:text-ink-muted focus:border-primary focus:ring-1 focus:ring-primary/20 focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-ink-muted hover:bg-surface-hover hover:text-ink"
              aria-label="Clear search"
            >
              <X size={14} strokeWidth={2} />
            </button>
          )}
        </div>

        {secondaryFilterOptions && (
          <div className="shrink-0">
            <label htmlFor="vault-secondary-filter" className="sr-only">
              {secondaryFilterLabel}
            </label>
            <select
              id="vault-secondary-filter"
              value={selectedSecondaryFilter}
              onChange={(event) => onSecondaryFilterChange(event.target.value)}
              className="w-full cursor-pointer rounded-lg border border-border bg-surface px-3 py-2 text-[13.5px] text-ink focus:border-primary focus:ring-1 focus:ring-primary/20 focus:outline-none sm:w-auto"
            >
              {secondaryFilterOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-[13px] font-medium text-ink-secondary hover:bg-surface-hover hover:text-ink"
          >
            <X size={14} strokeWidth={2} aria-hidden="true" />
            Clear filters
          </button>
        )}
      </div>

      {/* Tag filter strip */}
      {availableTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[12px] font-medium text-ink-muted">
            Tags:
          </span>
          <button
            type="button"
            onClick={() => onTagChange('all')}
            className={[
              'cursor-pointer rounded-full px-2.5 py-0.5 text-[12px] font-medium transition-colors',
              selectedTag === 'all'
                ? 'bg-ink text-white'
                : 'border border-border bg-surface text-ink-secondary hover:text-ink',
            ].join(' ')}
          >
            All
          </button>
          {availableTags.map((tag) => {
            const isSelected = selectedTag === tag
            return (
              <button
                key={tag}
                type="button"
                onClick={() => onTagChange(isSelected ? 'all' : tag)}
                className={[
                  'cursor-pointer rounded-full px-2.5 py-0.5 text-[12px] font-medium transition-colors',
                  isSelected
                    ? 'bg-accent text-white'
                    : 'border border-border bg-surface text-ink-secondary hover:border-accent/40 hover:text-ink',
                ].join(' ')}
              >
                #{tag}
              </button>
            )
          })}
        </div>
      )}

      {/* Subtle count indicator */}
      {typeof resultCount === 'number' && (
        <p className="text-[12.5px] text-ink-muted">
          Showing <span className="font-medium text-ink-secondary tabular-nums">{resultCount}</span>{' '}
          {resultCount === 1 ? 'entry' : 'entries'}
        </p>
      )}
    </div>
  )
}

export default VaultFilterBar
