function PageHeader({ section, title, description, actions }) {
  return (
    <header className="flex flex-col gap-3 border-b border-border-subtle pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 space-y-1">
        {section && (
          <p className="text-[12px] font-medium tracking-wide text-ink-muted uppercase">
            {section}
          </p>
        )}
        <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-[22px]">
          {title}
        </h1>
        {description && (
          <p className="max-w-2xl text-[14px] leading-relaxed text-ink-secondary">
            {description}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      )}
    </header>
  )
}

export default PageHeader
