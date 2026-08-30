import { useId, useState } from 'react'
import { useExercises } from '../hooks/useExercises'
import { MUSCLE_GROUP_LABELS, MUSCLE_GROUPS } from '../lib/exerciseLabels'
import { FilterSelect } from './FilterSelect'
import { Sheet } from './Sheet'
import { ExerciseForm } from './ExerciseForm'
import { IconPlus } from './icons'
import type { Exercise, MuscleGroup } from '../types/exercise'

interface ExercisePickerSheetProps {
  open: boolean
  onClose: () => void
  onSelect: (exercise: Exercise) => void
}

const MUSCLE_GROUP_FILTER_OPTIONS: { value: MuscleGroup | 'todos'; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  ...MUSCLE_GROUPS,
]

export function ExercisePickerSheet({ open, onClose, onSelect }: ExercisePickerSheetProps) {
  const [search, setSearch] = useState('')
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup | 'todos'>('todos')
  const [creating, setCreating] = useState(false)
  const exercises = useExercises({ search, muscleGroup })
  const searchId = useId()

  // Fase 26.2: si el ejercicio que buscas no existe, créalo aquí mismo y queda seleccionado al
  // momento, sin salir de "crear rutina" / "añadir ejercicio" y perder lo que llevabas hecho.
  function handleCreated(exercise: Exercise) {
    setCreating(false)
    onSelect(exercise)
  }

  return (
    // Fase 36: altura FIJA (no ajustada al contenido) — con 0 resultados el panel se encogía
    // hasta quedar más bajo que el teclado y se escondía detrás de él. Buscador/filtro/botón
    // quedan fijos arriba (shrink-0 implícito, no están en el área de scroll) y solo la lista de
    // resultados de abajo se desplaza dentro del hueco restante.
    <Sheet open={open} onClose={onClose} title="Añadir ejercicio" fixedHeight>
      <div className="flex h-full min-h-0 flex-col gap-3">
        {/* Fase 35.2: label visible, mismo estilo que el de "Grupo muscular" (FilterSelect) — antes
            solo llevaba `aria-label`, quedaba inconsistente con el filtro de debajo. */}
        <div className="flex flex-col gap-1">
          <label htmlFor={searchId} className="text-xs font-medium text-ink-muted">
            Buscar ejercicio
          </label>
          <input
            id={searchId}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            type="search"
            placeholder="Buscar ejercicio…"
            className="rounded-xl border border-border bg-canvas px-3 py-2.5 text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-accent"
          />
        </div>

        <FilterSelect
          label="Grupo muscular"
          value={muscleGroup}
          options={MUSCLE_GROUP_FILTER_OPTIONS}
          onChange={setMuscleGroup}
        />

        {/* Fase 33.2: borde sólido en el color de acento (no el discontinuo/gris de antes, que
            parecía deshabilitado) para que se lea como un botón activo y pulsable. */}
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="flex shrink-0 items-center justify-center gap-2 rounded-2xl border-2 border-accent py-2.5 text-sm font-semibold text-accent transition-colors active:scale-[0.98] hover:bg-accent/10"
        >
          <IconPlus className="size-4" />
          Crear ejercicio nuevo
        </button>

        <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
          {exercises?.length === 0 && (
            <p className="flex flex-1 items-center justify-center py-8 text-center text-sm text-ink-muted">
              Sin resultados.
            </p>
          )}
          {exercises?.map((exercise) => (
            <li key={exercise.id}>
              <button
                type="button"
                onClick={() => onSelect(exercise)}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-border bg-canvas p-4 text-left transition-colors active:bg-surface-2"
              >
                <div>
                  <p className="font-medium">{exercise.name}</p>
                  <p className="text-sm text-ink-muted">{MUSCLE_GROUP_LABELS[exercise.muscleGroup]}</p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <Sheet open={creating} onClose={() => setCreating(false)} title="Nuevo ejercicio">
        {creating && <ExerciseForm onSaved={handleCreated} />}
      </Sheet>
    </Sheet>
  )
}
