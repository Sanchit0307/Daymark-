import { useMemo, useRef, useState } from 'react'
import {
  Download,
  Trash2,
  Upload,
} from 'lucide-react'
import SettingsSectionCard from './SettingsSectionCard.jsx'
import VaultDialog from '../knowledge-vault/VaultDialog.jsx'
import { useKnowledgeVault } from '../../hooks/useKnowledgeVault.js'
import { useLearningHub } from '../../hooks/useLearningHub.js'
import { useProjects } from '../../hooks/useProjects.js'
import { useTheme } from '../../hooks/useTheme.js'
import {
  buildBackupPayload,
  clearAllDaymarkData,
  formatBytes,
  measureDaymarkStorageBytes,
  restoreBackupAtomically,
  triggerBackupDownload,
  validateBackupJson,
} from '../../lib/backupUtils.js'
import { formatDateTime } from '../../lib/date.js'
import { ACTIVE_PROJECT_STATUSES } from '../../data/projectsConstants.js'

function StorageMetric({ label, value, detail }) {
  return (
    <div className="rounded-lg border border-border-subtle bg-canvas p-3.5">
      <p className="text-[12px] font-medium text-ink-muted">{label}</p>
      <p className="mt-1 text-xl font-semibold tracking-tight text-ink tabular-nums">
        {value}
      </p>
      {detail && <p className="mt-0.5 text-[12px] text-ink-secondary">{detail}</p>}
    </div>
  )
}

function DataStorageSettingsSection({ onDataChanged, onFeedback }) {
  const { entries } = useKnowledgeVault()
  const { learningPaths, topics } = useLearningHub()
  const { projects } = useProjects()
  const { reloadPreferences, resetTheme } = useTheme()

  const fileInputRef = useRef(null)
  const [importError, setImportError] = useState(null)
  const [pendingImport, setPendingImport] = useState(null)

  const [resetStep, setResetStep] = useState(0) // 0 = closed, 1 = review, 2 = type DELETE
  const [confirmText, setConfirmText] = useState('')

  const storageSummary = useMemo(() => {
    const activePaths = learningPaths.filter((p) => p.status !== 'completed').length
    const completedPaths = learningPaths.filter((p) => p.status === 'completed').length
    const completedTopics = topics.filter((t) => t.status === 'completed').length
    const activeProjects = projects.filter((p) => ACTIVE_PROJECT_STATUSES.has(p.status)).length
    const completedProjects = projects.filter((p) => p.status === 'completed').length
    const archivedProjects = projects.filter((p) => p.status === 'archived').length

    return {
      vaultCount: entries.length,
      pathsCount: learningPaths.length,
      pathsDetail:
        learningPaths.length === 0
          ? 'None created'
          : `${activePaths} active · ${completedPaths} completed`,
      topicsCount: topics.length,
      topicsDetail:
        topics.length === 0 ? 'None created' : `${completedTopics} completed`,
      projectsCount: projects.length,
      projectsDetail:
        projects.length === 0
          ? 'None created'
          : `${activeProjects} active · ${completedProjects} completed${archivedProjects > 0 ? ` · ${archivedProjects} archived` : ''}`,
    }
  }, [entries, learningPaths, topics, projects])

  const byteUsage = useMemo(() => measureDaymarkStorageBytes(), [])

  function handleExport() {
    try {
      const payload = buildBackupPayload()
      triggerBackupDownload(payload)
      setImportError(null)
      onFeedback({
        tone: 'success',
        message: 'Backup exported successfully. Store the JSON file somewhere safe.',
      })
    } catch {
      onFeedback({
        tone: 'danger',
        message: 'Could not generate backup export. Please try again.',
      })
    }
  }

  function handlePickFile() {
    setImportError(null)
    onFeedback(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
      fileInputRef.current.click()
    }
  }

  async function handleFileSelected(event) {
    const file = event.target.files?.[0]
    if (!file) return

    setImportError(null)
    onFeedback(null)

    try {
      const text = await file.text()
      const validation = validateBackupJson(text)

      if (!validation.valid) {
        setImportError({
          error: validation.error,
          details: validation.details,
        })
        return
      }

      setPendingImport({
        fileName: file.name,
        backup: validation.backup,
        summary: validation.summary,
        warnings: validation.warnings,
      })
    } catch {
      setImportError({
        error: 'Could not read the selected file.',
        details: [],
      })
    }
  }

  function handleConfirmImport() {
    if (!pendingImport) return

    const result = restoreBackupAtomically(pendingImport.backup)
    setPendingImport(null)

    if (!result.ok) {
      setImportError({
        error: result.error,
        details: [],
      })
      return
    }

    reloadPreferences()
    onDataChanged({
      tone: 'success',
      message: 'Backup restored successfully across all modules.',
    })
  }

  function handleCloseReset() {
    setResetStep(0)
    setConfirmText('')
  }

  function handleConfirmReset() {
    const result = clearAllDaymarkData()
    handleCloseReset()

    if (!result.ok) {
      onFeedback({
        tone: 'danger',
        message: result.error ?? 'Could not clear Daymark data.',
      })
      return
    }

    resetTheme()
    onDataChanged({
      tone: 'success',
      message:
        'All Daymark data has been cleared. Unrelated browser storage entries were left untouched.',
    })
  }

  return (
    <div className="space-y-6">
      {/* Storage Overview */}
      <SettingsSectionCard
        id="data-storage"
        title="Data & Storage"
        description="Review stored records, export full backups, restore previous backups, or reset your workspace."
      >
        <div className="space-y-6">
          {importError && (
            <div
              role="alert"
              className="space-y-1.5 rounded-lg border border-danger-border bg-danger-soft px-4 py-3 text-[13px] text-danger"
            >
              <p className="font-semibold">{importError.error}</p>
              {importError.details.length > 0 && (
                <ul className="list-disc space-y-0.5 pl-5 text-[12.5px]">
                  {importError.details.map((detail) => (
                    <li key={detail}>{detail}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Live storage counts */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-[13px] font-semibold text-ink">
                Storage Overview
              </h3>
              <span className="text-[12px] text-ink-muted">
                {byteUsage.available
                  ? `Approx. ${formatBytes(byteUsage.totalBytes)} used by Daymark keys`
                  : 'Storage size unavailable'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StorageMetric
                label="Knowledge Vault"
                value={storageSummary.vaultCount}
                detail={
                  storageSummary.vaultCount === 1
                    ? '1 stored entry'
                    : `${storageSummary.vaultCount} stored entries`
                }
              />
              <StorageMetric
                label="Learning Paths"
                value={storageSummary.pathsCount}
                detail={storageSummary.pathsDetail}
              />
              <StorageMetric
                label="Topics"
                value={storageSummary.topicsCount}
                detail={storageSummary.topicsDetail}
              />
              <StorageMetric
                label="Projects"
                value={storageSummary.projectsCount}
                detail={storageSummary.projectsDetail}
              />
            </div>

            <p className="text-[12px] text-ink-muted">
              Measured from UTF-8 byte size of Daymark&apos;s localStorage keys only;
              browser quota limits vary and are not reported as a percentage.
            </p>
          </div>

          {/* Export / Import */}
          <div className="grid grid-cols-1 gap-4 border-t border-border-subtle pt-5 sm:grid-cols-2">
            <div className="flex flex-col justify-between gap-4 rounded-lg border border-border-subtle bg-canvas p-4">
              <div className="space-y-1">
                <h3 className="text-[13.5px] font-semibold text-ink">
                  Export Backup
                </h3>
                <p className="text-[12.5px] leading-relaxed text-ink-secondary">
                  Download all Knowledge Vault entries, Learning Hub paths and
                  topics, Projects, and preferences as a restorable JSON file.
                </p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={handleExport}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-[13px] font-medium text-white transition-colors hover:bg-primary-hover"
                >
                  <Download size={15} strokeWidth={1.75} aria-hidden="true" />
                  Export JSON Backup
                </button>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-lg border border-border-subtle bg-canvas p-4">
              <div className="space-y-1">
                <h3 className="text-[13.5px] font-semibold text-ink">
                  Import &amp; Restore
                </h3>
                <p className="text-[12.5px] leading-relaxed text-ink-secondary">
                  Validate and preview a previously exported Daymark JSON backup
                  before atomically replacing current data.
                </p>
              </div>
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileSelected}
                  className="sr-only"
                  aria-label="Choose Daymark backup JSON file"
                />
                <button
                  type="button"
                  onClick={handlePickFile}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-[13px] font-medium text-ink transition-colors hover:border-primary/40 hover:text-primary"
                >
                  <Upload size={15} strokeWidth={1.75} aria-hidden="true" />
                  Choose Backup File
                </button>
              </div>
            </div>
          </div>
        </div>
      </SettingsSectionCard>

      {/* Danger Zone: Clear All Data */}
      <SettingsSectionCard
        id="danger-zone"
        title="Reset Workspace"
        description="Permanently remove all Daymark data stored in this browser. Unrelated site storage is never touched."
        tone="danger"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <p className="text-[13.5px] font-semibold text-ink">
              Clear All Daymark Data
            </p>
            <p className="text-[12.5px] text-ink-secondary">
              Deletes notes, concepts, resources, snippets, learning paths,
              topics, projects, and saved preferences.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setResetStep(1)}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-danger-border bg-danger-soft px-3.5 py-2 text-[13px] font-medium text-danger transition-colors hover:opacity-90"
          >
            <Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />
            Clear All Data
          </button>
        </div>
      </SettingsSectionCard>

      {/* Import Preview & Confirmation Dialog */}
      <VaultDialog
        isOpen={Boolean(pendingImport)}
        onClose={() => setPendingImport(null)}
        title="Preview Backup Restore"
        subtitle={pendingImport?.fileName}
        maxWidthClass="max-w-lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setPendingImport(null)}
              className="cursor-pointer rounded-lg border border-border bg-surface px-3.5 py-1.5 text-[13px] font-medium text-ink-secondary hover:bg-surface-hover hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmImport}
              className="cursor-pointer rounded-lg bg-primary px-4 py-1.5 text-[13px] font-medium text-white hover:bg-primary-hover"
            >
              Replace &amp; Restore
            </button>
          </>
        }
      >
        {pendingImport && (
          <div className="space-y-4">
            <div className="rounded-lg border border-warning-border bg-warning-soft px-3.5 py-2.5 text-[13px] text-warning">
              <strong>Warning:</strong> Restoring this backup replaces all
              current Daymark data across Knowledge Vault, Learning Hub,
              Projects, and Preferences. Export a backup first if you want to
              keep your current records.
            </div>

            <dl className="grid grid-cols-2 gap-3 text-[13px]">
              <div className="rounded-lg border border-border-subtle bg-canvas p-3">
                <dt className="text-ink-muted">Knowledge Vault</dt>
                <dd className="mt-0.5 text-[16px] font-semibold text-ink tabular-nums">
                  {pendingImport.summary.knowledgeVaultEntries}
                </dd>
              </div>
              <div className="rounded-lg border border-border-subtle bg-canvas p-3">
                <dt className="text-ink-muted">Learning Paths</dt>
                <dd className="mt-0.5 text-[16px] font-semibold text-ink tabular-nums">
                  {pendingImport.summary.learningPaths}
                </dd>
              </div>
              <div className="rounded-lg border border-border-subtle bg-canvas p-3">
                <dt className="text-ink-muted">Topics</dt>
                <dd className="mt-0.5 text-[16px] font-semibold text-ink tabular-nums">
                  {pendingImport.summary.topics}
                </dd>
              </div>
              <div className="rounded-lg border border-border-subtle bg-canvas p-3">
                <dt className="text-ink-muted">Projects</dt>
                <dd className="mt-0.5 text-[16px] font-semibold text-ink tabular-nums">
                  {pendingImport.summary.projects}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-ink-muted">
              <span>
                Theme:{' '}
                <strong className="capitalize text-ink-secondary">
                  {pendingImport.summary.theme}
                </strong>
              </span>
              {pendingImport.summary.exportedAt && (
                <span>
                  Exported {formatDateTime(pendingImport.summary.exportedAt)}
                </span>
              )}
            </div>

            {pendingImport.warnings.length > 0 && (
              <div className="space-y-1 rounded-lg border border-warning-border bg-warning-soft px-3.5 py-2.5 text-[12.5px] text-warning">
                <p className="font-medium">Notes about this backup:</p>
                <ul className="list-disc space-y-0.5 pl-4">
                  {pendingImport.warnings.map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </VaultDialog>

      {/* Two-step Clear All Data Dialog */}
      <VaultDialog
        isOpen={resetStep > 0}
        onClose={handleCloseReset}
        title={
          resetStep === 1
            ? 'Clear all Daymark data?'
            : 'Confirm permanent deletion'
        }
        maxWidthClass="max-w-md"
        footer={
          resetStep === 1 ? (
            <>
              <button
                type="button"
                onClick={handleCloseReset}
                className="cursor-pointer rounded-lg border border-border bg-surface px-3.5 py-1.5 text-[13px] font-medium text-ink-secondary hover:bg-surface-hover hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setResetStep(2)}
                className="cursor-pointer rounded-lg bg-red-600 px-3.5 py-1.5 text-[13px] font-medium text-white hover:bg-red-700"
              >
                Continue
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setResetStep(1)
                  setConfirmText('')
                }}
                className="cursor-pointer rounded-lg border border-border bg-surface px-3.5 py-1.5 text-[13px] font-medium text-ink-secondary hover:bg-surface-hover hover:text-ink"
              >
                Back
              </button>
              <button
                type="button"
                disabled={confirmText.trim() !== 'DELETE'}
                onClick={handleConfirmReset}
                className="cursor-pointer rounded-lg bg-red-600 px-3.5 py-1.5 text-[13px] font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-45"
              >
                Clear All Data
              </button>
            </>
          )
        }
      >
        {resetStep === 1 ? (
          <div className="space-y-3 text-[13.5px] leading-relaxed text-ink-secondary">
            <p>
              This will permanently remove all Daymark data stored in this
              browser:
            </p>
            <ul className="list-disc space-y-1 pl-5 text-ink">
              <li>{storageSummary.vaultCount} Knowledge Vault entries</li>
              <li>{storageSummary.pathsCount} Learning Paths and {storageSummary.topicsCount} Topics</li>
              <li>{storageSummary.projectsCount} Projects (including objectives &amp; docs)</li>
              <li>Saved appearance preferences</li>
            </ul>
            <p className="text-[12.5px] text-ink-muted">
              Unrelated localStorage entries from other apps will remain
              untouched.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-[13.5px] leading-relaxed text-ink-secondary">
              This action cannot be undone. Type{' '}
              <code className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[12.5px] font-semibold text-ink">
                DELETE
              </code>{' '}
              below to confirm clearing all Daymark data.
            </p>
            <input
              type="text"
              value={confirmText}
              onChange={(event) => setConfirmText(event.target.value)}
              placeholder="Type DELETE to confirm"
              aria-label="Type DELETE to confirm"
              autoFocus
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-[13.5px] text-ink placeholder:text-ink-muted focus:border-danger focus:outline-none"
            />
          </div>
        )}
      </VaultDialog>
    </div>
  )
}

export default DataStorageSettingsSection
