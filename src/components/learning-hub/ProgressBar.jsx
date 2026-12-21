function ProgressBar({ value, label, heightClass = 'h-1.5' }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)))

  return (
    <div
      className={`${heightClass} w-full overflow-hidden rounded-full bg-border-subtle`}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-300 ${
          clamped === 100 ? 'bg-accent' : clamped > 0 ? 'bg-primary' : 'bg-border'
        }`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  )
}

export default ProgressBar
