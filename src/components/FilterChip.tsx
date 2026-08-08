import type { ReactNode } from 'react'

interface FilterChipProps {
  active: boolean
  onClick: () => void
  children: ReactNode
}

export function FilterChip({ active, onClick, children }: FilterChipProps) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
        active ? 'border-accent bg-accent text-accent-ink' : 'border-border bg-surface text-ink-muted'
      }`}
    >
      {children}
    </button>
  )
}
