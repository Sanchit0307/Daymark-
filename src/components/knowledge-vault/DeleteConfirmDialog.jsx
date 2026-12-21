import VaultDialog from './VaultDialog.jsx'

function DeleteConfirmDialog({ entry, onCancel, onConfirm }) {
  if (!entry) return null

  return (
    <VaultDialog
      isOpen={Boolean(entry)}
      onClose={onCancel}
      title="Delete entry"
      maxWidthClass="max-w-md"
      footer={
        <>
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer rounded-lg border border-border bg-surface px-3.5 py-1.5 text-[13px] font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(entry)}
            className="cursor-pointer rounded-lg bg-red-600 px-3.5 py-1.5 text-[13px] font-medium text-white transition-colors hover:bg-red-700"
          >
            Delete
          </button>
        </>
      }
    >
      <p className="text-[14px] leading-relaxed text-ink-secondary">
        Are you sure you want to delete{' '}
        <span className="font-semibold text-ink">&ldquo;{entry.title}&rdquo;</span>?
        This action cannot be undone.
      </p>
    </VaultDialog>
  )
}

export default DeleteConfirmDialog
