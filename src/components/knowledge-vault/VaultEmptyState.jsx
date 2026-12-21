function VaultEmptyState({
  icon: Icon,
  title,
  message,
  actionLabel,
  onAction,
}) {
  return (
    <section className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface px-6 py-12 text-center">
      {Icon && (
        <div
          className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-border-subtle bg-canvas text-primary"
          aria-hidden="true"
        >
          <Icon size={20} strokeWidth={1.75} />
        </div>
      )}

      <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-[13.5px] leading-relaxed text-ink-secondary">
        {message}
      </p>

      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-[13.5px] font-medium text-white transition-colors hover:bg-primary-hover"
        >
          {actionLabel}
        </button>
      )}
    </section>
  )
}

export default VaultEmptyState
