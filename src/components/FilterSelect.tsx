import { useState } from 'react'
import { Sheet } from './Sheet'
import { IconCheck, IconChevronDown, IconFilter } from './icons'

interface FilterOption<T extends string> {
  value: T
  label: string
}

interface FilterSelectProps<T extends string> {
  /** Título del modal, la etiqueta visible sobre el botón y la base del `aria-label` (p. ej. "Grupo muscular", "Rutina"). */
  label: string
  value: T
  options: FilterOption<T>[]
  onChange: (value: T) => void
  /** Clases extra para el contenedor (p. ej. ancho máximo cuando va junto a otro control). */
  className?: string
}

/**
 * Filtro de una sola opción como botón + modal de lista vertical (Fase 32), en vez de chips en
 * una fila con scroll horizontal: en móvil obligaba a arrastrar a ciegas para ver las opciones
 * ocultas. Reutiliza el bottom sheet de la Fase 23 (cierre por X, arrastre, tocar fuera) — nada
 * de componente de modal nuevo.
 *
 * Fase 33.1: la etiqueta ("Grupo muscular", "Rutina"...) va siempre visible sobre el botón, para
 * que quede claro qué se está filtrando incluso cuando el valor activo es "Todos"/"Todas".
 */
export function FilterSelect<T extends string>({ label, value, options, onChange, className = '' }: FilterSelectProps<T>) {
  const [open, setOpen] = useState(false)
  const activeOption = options.find((option) => option.value === value)

  function handleSelect(next: T) {
    onChange(next)
    setOpen(false)
  }

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <span className="text-xs font-medium text-ink-muted">{label}</span>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="listbox"
        aria-label={`Filtrar por ${label.toLowerCase()}: ${activeOption?.label ?? label}. Pulsa para cambiar.`}
        className="flex min-w-0 items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-surface-2"
      >
        <IconFilter className="size-4 shrink-0 text-ink-muted" />
        <span className="min-w-0 flex-1 truncate text-left">{activeOption?.label ?? label}</span>
        <IconChevronDown className="size-4 shrink-0 text-ink-muted" />
      </button>

      <Sheet open={open} onClose={() => setOpen(false)} title={label}>
        <ul role="listbox" aria-label={label} className="flex flex-col gap-1">
          {options.map((option) => {
            const selected = option.value === value
            return (
              <li key={option.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => handleSelect(option.value)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-medium transition-colors ${
                    selected ? 'bg-accent/10 text-accent' : 'text-ink hover:bg-surface-2'
                  }`}
                >
                  <span className="truncate">{option.label}</span>
                  {selected && <IconCheck className="size-4 shrink-0" />}
                </button>
              </li>
            )
          })}
        </ul>
      </Sheet>
    </div>
  )
}
