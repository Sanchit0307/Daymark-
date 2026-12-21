function BrandMark({ compact = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary text-white"
        aria-hidden="true"
      >
        <svg
          width="15"
          height="15"
          viewBox="0 0 16 16"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M3.5 2.5H8.5C11.2614 2.5 13.5 4.73858 13.5 7.5V8.5C13.5 11.2614 11.2614 13.5 8.5 13.5H3.5V2.5Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="7.75" cy="8" r="1.5" fill="#7CD4B9" />
        </svg>
      </div>
      <div className="flex min-w-0 flex-col leading-none">
        <span className="truncate text-[14px] font-semibold tracking-tight text-ink">
          Daymark
        </span>
        {!compact && (
          <span className="mt-1 truncate text-[11px] font-medium text-ink-muted">
            Dev &amp; Learning
          </span>
        )}
      </div>
    </div>
  )
}

export default BrandMark
