import { Link } from 'react-router-dom'
import SectionHeader from './SectionHeader.jsx'

const STATUS_STYLES = {
  Active: 'bg-accent-soft text-accent',
  'In Progress': 'bg-primary-soft text-primary',
  Planning: 'bg-canvas text-ink-secondary border border-border',
}

function ActiveProjectsSection({ projects }) {
  return (
    <section aria-labelledby="active-projects-heading" className="space-y-3.5">
      <SectionHeader
        id="active-projects-heading"
        title="Active Projects"
        meta={`${projects.length} tracked`}
        linkTo="/projects/active"
        linkLabel="View all"
      />

      <div className="space-y-3">
        {projects.map((project) => {
          const badgeClass =
            STATUS_STYLES[project.status] ??
            'bg-canvas text-ink-secondary border border-border'

          return (
            <Link
              key={project.id}
              to={project.href}
              className="group block rounded-xl border border-border bg-surface p-4.5 transition-colors hover:border-primary/30"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="text-[14.5px] font-semibold tracking-tight text-ink group-hover:text-primary">
                  {project.name}
                </h3>
                <span
                  className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[11.5px] font-medium ${badgeClass}`}
                >
                  {project.status}
                </span>
              </div>

              <p className="mt-1.5 text-[13px] leading-relaxed text-ink-secondary">
                {project.description}
              </p>

              <ul
                aria-label={`${project.name} technologies`}
                className="mt-3.5 flex flex-wrap gap-1.5"
              >
                {project.tags.map((tag) => (
                  <li
                    key={tag}
                    className="rounded-md border border-border-subtle bg-canvas px-2 py-0.5 text-[11.5px] font-medium text-ink-secondary"
                  >
                    {tag}
                  </li>
                ))}
              </ul>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

export default ActiveProjectsSection
