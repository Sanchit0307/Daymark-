function SettingsSectionCard({ id, title, description, tone = 'default', children }) {
  const borderClass =
    tone === 'danger' ? 'border-danger-border' : 'border-border'

  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={`scroll-mt-6 rounded-xl border ${borderClass} bg-surface p-5 sm:p-6`}
    >
      <div className="space-y-1 border-b border-border-subtle pb-4">
        <h2
          id={`${id}-heading`}
          className={`text-[15.5px] font-semibold tracking-tight ${
            tone === 'danger' ? 'text-danger' : 'text-ink'
          }`}
        >
          {title}
        </h2>
        {description && (
          <p className="text-[13px] leading-relaxed text-ink-secondary">
            {description}
          </p>
        )}
      </div>

      <div className="mt-5">{children}</div>
    </section>
  )
}

export default SettingsSectionCard
