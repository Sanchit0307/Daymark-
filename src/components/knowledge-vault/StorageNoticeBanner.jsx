import { AlertTriangle, X } from 'lucide-react'

function StorageNoticeBanner({ message, onDismiss }) {
  if (!message) return null

  return (
    <div
      role="alert"
      className="flex items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-900"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle
          size={16}
          strokeWidth={1.75}
          className="mt-0.5 shrink-0 text-amber-700"
          aria-hidden="true"
        />
        <p className="leading-relaxed">{message}</p>
      </div>

      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-amber-800 hover:bg-amber-100"
          aria-label="Dismiss storage notice"
        >
          <X size={15} strokeWidth={2} />
        </button>
      )}
    </div>
  )
}

export default StorageNoticeBanner
