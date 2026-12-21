import PageHeader from './PageHeader.jsx'

function PageContainer({ section, title, description, actions, aside, children }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-6 sm:px-8 sm:py-8 lg:px-10">
      <PageHeader
        section={section}
        title={title}
        description={description}
        actions={actions}
      />

      {aside ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
          <div className="min-w-0">{children}</div>
          <aside className="min-w-0 rounded-xl border border-border bg-surface p-5">
            {aside}
          </aside>
        </div>
      ) : (
        <div className="mt-6">{children}</div>
      )}
    </div>
  )
}

export default PageContainer
