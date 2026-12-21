import { useState } from 'react'
import { Plus, X } from 'lucide-react'

function TagInput({
  id,
  label,
  values,
  onChange,
  placeholder = 'Type a tag and press Enter',
  helperText,
  lowercase = true,
}) {
  const [inputValue, setInputValue] = useState('')

  function commitValue(raw) {
    const parts = raw
      .split(',')
      .map((part) => (lowercase ? part.trim().toLowerCase() : part.trim()))
      .filter(Boolean)

    if (parts.length === 0) return

    const existingKeys = new Set(values.map((item) => item.toLowerCase()))
    const additions = []

    for (const part of parts) {
      const key = part.toLowerCase()
      if (!existingKeys.has(key)) {
        existingKeys.add(key)
        additions.push(part)
      }
    }

    if (additions.length > 0) {
      onChange([...values, ...additions])
    }
    setInputValue('')
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      commitValue(inputValue)
    } else if (
      event.key === 'Backspace' &&
      !inputValue &&
      values.length > 0
    ) {
      onChange(values.slice(0, -1))
    }
  }

  function handleRemove(target) {
    onChange(values.filter((item) => item !== target))
  }

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-[13px] font-medium text-ink"
      >
        {label}
      </label>

      <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-2 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/20">
        {values.map((item) => (
          <span
            key={item}
            className="inline-flex items-center gap-1 rounded-md bg-primary-soft px-2 py-0.5 text-[12px] font-medium text-primary"
          >
            <span>{item}</span>
            <button
              type="button"
              onClick={() => handleRemove(item)}
              className="cursor-pointer rounded-sm text-primary/70 hover:text-primary"
              aria-label={`Remove ${item}`}
            >
              <X size={12} strokeWidth={2.25} />
            </button>
          </span>
        ))}

        <div className="flex min-w-[160px] flex-1 items-center gap-1.5">
          <input
            id={id}
            type="text"
            value={inputValue}
            onChange={(event) => setInputValue(event.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={() => {
              if (inputValue.trim()) commitValue(inputValue)
            }}
            placeholder={values.length === 0 ? placeholder : 'Add another...'}
            className="w-full min-w-0 bg-transparent text-[13.5px] text-ink placeholder:text-ink-muted focus:outline-none"
          />
          {inputValue.trim() && (
            <button
              type="button"
              onClick={() => commitValue(inputValue)}
              className="inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded-md border border-border bg-canvas px-1.5 py-0.5 text-[11.5px] font-medium text-ink-secondary hover:text-ink"
            >
              <Plus size={11} strokeWidth={2.25} aria-hidden="true" />
              Add
            </button>
          )}
        </div>
      </div>

      {helperText && (
        <p className="text-[12px] text-ink-muted">{helperText}</p>
      )}
    </div>
  )
}

export default TagInput
