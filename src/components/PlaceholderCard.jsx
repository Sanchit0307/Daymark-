function PlaceholderCard({ icon: Icon, title, message }) {
  return (
    <section className="rounded-xl border border-border bg-surface px-6 py-10">
      <div className="flex max-w-md flex-col items-start gap-3">
        {Icon && (
          <div
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-canvas text-primary"
            aria-hidden="true"
          >
            <Icon size={18} strokeWidth={1.75} />
          </div>
        )}

        <div className="space-y-1">
          <h2 className="text-[15px] font-medium text-ink">{title}</h2>
          <p className="text-[13.5px] leading-relaxed text-ink-secondary">
            {message}
          </p>
        </div>

        <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-0.5 text-[12px] font-medium text-accent">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
          Scaffold ready
        </span>
      </div>
    </section>
  )
}

export default PlaceholderCard
