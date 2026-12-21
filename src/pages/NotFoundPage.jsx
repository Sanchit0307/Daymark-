import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import PageContainer from '../components/PageContainer.jsx'

function NotFoundPage() {
  return (
    <PageContainer
      title="Page not found"
      description="The route you requested does not exist in this workspace."
    >
      <section className="rounded-xl border border-border bg-surface px-6 py-8">
        <p className="text-[14px] text-ink-secondary">
          Return to the dashboard to continue navigating Daymark.
        </p>
        <Link
          to="/"
          className="mt-4 inline-flex items-center gap-2 rounded-md bg-primary px-3.5 py-2 text-[13.5px] font-medium text-white transition-colors hover:bg-primary-hover"
        >
          <ArrowLeft size={15} strokeWidth={2} aria-hidden="true" />
          Back to Dashboard
        </Link>
      </section>
    </PageContainer>
  )
}

export default NotFoundPage
