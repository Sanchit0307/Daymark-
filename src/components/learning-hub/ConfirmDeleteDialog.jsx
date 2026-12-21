import VaultDialog from '../knowledge-vault/VaultDialog.jsx'

function ConfirmDeleteDialog({
  isOpen,
  title = 'Delete item',
  itemName,
  description,
  onCancel,
  onConfirm,
}) {
  if (!isOpen) return null

  return (
    <VaultDialog
      isOpen={isOpen}
      onClose={onCancel}
      title={title}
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
            onClick={onConfirm}
            className="cursor-pointer rounded-lg bg-red-600 px-3.5 py-1.5 text-[13px] font-medium text-white transition-colors hover:bg-red-700"
          >
            Delete
          </button>
        </>
      }
    >
      <div className="space-y-2 text-[14px] leading-relaxed text-ink-secondary">
        <p>
          Are you sure you want to delete{' '}
          <span className="font-semibold text-ink">&ldquo;{itemName}&rdquo;</span>?
        </p>
        {description && <p className="text-[13px] text-ink-muted">{description}</p>}
      </div>
    </VaultDialog>
  )
}

export default ConfirmDeleteDialog
