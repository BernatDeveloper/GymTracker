import { useState } from 'react'
import { useExercises } from '../hooks/useExercises'
import { MUSCLE_GROUP_LABELS, MUSCLE_GROUPS } from '../lib/exerciseLabels'
import { FilterChip } from './FilterChip'
import { Sheet } from './Sheet'
import type { Exercise, MuscleGroup } from '../types/exercise'

interface ExercisePickerSheetProps {
  open: boolean
  onClose: () => void
  onSelect: (exercise: Exercise) => void
}

export function ExercisePickerSheet({ open, onClose, onSelect }: ExercisePickerSheetProps) {
  const [search, setSearch] = useState('')
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup | 'todos'>('todos')
  const exercises = useExercises({ search, muscleGroup })

  return (
    <Sheet open={open} onClose={onClose} title="Añadir ejercicio">
      <div className="flex flex-col gap-3">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          type="search"
          placeholder="Buscar ejercicio…"
          aria-label="Buscar ejercicio"
          className="rounded-xl border border-border bg-canvas px-3 py-2.5 text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-accent"
        />

        <div
          role="tablist"
          aria-label="Filtrar por grupo muscular"
          className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1"
        >
          <FilterChip active={muscleGroup === 'todos'} onClick={() => setMuscleGroup('todos')}>
            Todos
          </FilterChip>
          {MUSCLE_GROUPS.map((group) => (
            <FilterChip
              key={group.value}
              active={muscleGroup === group.value}
              onClick={() => setMuscleGroup(group.value)}
            >
              {group.label}
            </FilterChip>
          ))}
        </div>

        <ul className="flex max-h-[45vh] flex-col gap-2 overflow-y-auto">
          {exercises?.length === 0 && (
            <p className="py-8 text-center text-sm text-ink-muted">Sin resultados.</p>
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
    </Sheet>
  )
}
