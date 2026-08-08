import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { createRoutine, updateRoutine } from '../db/db'
import { useRoutine } from '../hooks/useRoutine'
import { useExercises } from '../hooks/useExercises'
import { computeBlocks, isLinkedToNext, sanitizeSupersets, toggleLinkWithNext } from '../lib/supersets'
import { ExercisePickerSheet } from '../components/ExercisePickerSheet'
import { RoutineExerciseRow } from '../components/RoutineExerciseRow'
import { IconArrowLeft } from '../components/icons'
import type { Exercise } from '../types/exercise'
import type { RoutineExercise } from '../types/routine'

function reindex(list: RoutineExercise[]): RoutineExercise[] {
  return list.map((exercise, order) => ({ ...exercise, order }))
}

export function RoutineEditor() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const isEditing = Boolean(id)
  const routine = useRoutine(id)
  const allExercises = useExercises({ includeArchived: true })
  const exercisesById = useMemo(
    () => new Map((allExercises ?? []).map((exercise) => [exercise.id, exercise])),
    [allExercises],
  )

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [exercises, setExercises] = useState<RoutineExercise[]>([])
  const [pickerOpen, setPickerOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const initialized = useRef(false)

  useEffect(() => {
    if (isEditing && routine && !initialized.current) {
      setName(routine.name)
      setDescription(routine.description ?? '')
      setExercises(routine.exercises)
      initialized.current = true
    }
  }, [isEditing, routine])

  const blocks = useMemo(() => computeBlocks(exercises), [exercises])
  const blockLastIndexByIndex = useMemo(() => {
    const map = new Map<number, number>()
    for (const block of blocks) {
      if (block.type === 'single') {
        map.set(block.item.index, block.item.index)
      } else {
        const lastIndex = block.items[block.items.length - 1].index
        for (const item of block.items) map.set(item.index, lastIndex)
      }
    }
    return map
  }, [blocks])

  function addExercise(exercise: Exercise) {
    setExercises((prev) => [
      ...prev,
      {
        exerciseId: exercise.id,
        order: prev.length,
        targetSets: 3,
        targetReps: exercise.kind === 'reps' ? 10 : undefined,
        targetDurationSeconds: exercise.kind === 'time' ? 30 : undefined,
        targetWeight: undefined,
        restSeconds: 90,
      },
    ])
    setPickerOpen(false)
  }

  function updateExercise(index: number, patch: Partial<RoutineExercise>) {
    setExercises((prev) => prev.map((exercise, i) => (i === index ? { ...exercise, ...patch } : exercise)))
  }

  function updateGroupRest(blockLastIndex: number, restSeconds: number) {
    setExercises((prev) =>
      prev.map((exercise, i) =>
        blockLastIndexByIndex.get(i) === blockLastIndex ? { ...exercise, restSeconds } : exercise,
      ),
    )
  }

  function removeExercise(index: number) {
    setExercises((prev) => sanitizeSupersets(reindex(prev.filter((_, i) => i !== index))))
  }

  function moveExercise(index: number, direction: -1 | 1) {
    setExercises((prev) => {
      const target = index + direction
      if (target < 0 || target >= prev.length) return prev
      const next = [...prev]
      ;[next[index], next[target]] = [next[target], next[index]]
      return sanitizeSupersets(reindex(next))
    })
  }

  function toggleLink(index: number) {
    setExercises((prev) => toggleLinkWithNext(prev, index))
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) return

    setSaving(true)
    const input = { name: trimmedName, description: description.trim() || undefined, exercises }
    if (isEditing && id) {
      await updateRoutine(id, input)
    } else {
      await createRoutine(input)
    }
    setSaving(false)
    navigate('/rutinas')
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-5 py-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/rutinas')}
          aria-label="Volver a rutinas"
          className="rounded-full p-2 text-ink-muted transition-colors hover:text-ink"
        >
          <IconArrowLeft className="size-5" />
        </button>
        <p className="font-display text-2xl">{isEditing ? 'Editar rutina' : 'Nueva rutina'}</p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="routine-name" className="text-sm font-medium text-ink-muted">
          Nombre
        </label>
        <input
          id="routine-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          placeholder="p. ej. Día Push"
          className="rounded-xl border border-border bg-surface px-3 py-2.5 text-ink focus-visible:outline-2 focus-visible:outline-accent"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="routine-description" className="text-sm font-medium text-ink-muted">
          Descripción <span className="font-normal">(opcional)</span>
        </label>
        <textarea
          id="routine-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={2}
          className="resize-none rounded-xl border border-border bg-surface px-3 py-2.5 text-ink focus-visible:outline-2 focus-visible:outline-accent"
        />
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <p className="font-display text-xl">Ejercicios</p>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-ink transition-transform active:scale-95"
          >
            + Añadir
          </button>
        </div>

        {exercises.length === 0 && (
          <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-ink-muted">
            Añade ejercicios del catálogo para construir tu rutina.
          </p>
        )}

        <div className="flex flex-col gap-3">
          {blocks.map((block) =>
            block.type === 'single' ? (
              <div key={`single-${block.item.index}`} className="rounded-2xl border border-border bg-surface">
                <RoutineExerciseRow
                  routineExercise={block.item.exercise}
                  exercise={exercisesById.get(block.item.exercise.exerciseId)}
                  position={block.item.index + 1}
                  isFirst={block.item.index === 0}
                  isLast={block.item.index === exercises.length - 1}
                  onChange={(patch) => updateExercise(block.item.index, patch)}
                  onRemove={() => removeExercise(block.item.index)}
                  onMoveUp={() => moveExercise(block.item.index, -1)}
                  onMoveDown={() => moveExercise(block.item.index, 1)}
                  showLinkToggle={block.item.index < exercises.length - 1}
                  linked={isLinkedToNext(exercises, block.item.index)}
                  onToggleLink={() => toggleLink(block.item.index)}
                  showRestField
                  restValue={block.item.exercise.restSeconds}
                  onRestChange={(seconds) => updateExercise(block.item.index, { restSeconds: seconds })}
                />
              </div>
            ) : (
              <div
                key={`superset-${block.items[0].index}`}
                className="overflow-hidden rounded-2xl border-2 border-accent/50 bg-surface"
              >
                <p className="bg-accent/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-accent">
                  Superserie · {block.items.length} ejercicios
                </p>
                <div className="divide-y divide-border">
                  {block.items.map(({ exercise: re, index }) => (
                    <RoutineExerciseRow
                      key={index}
                      routineExercise={re}
                      exercise={exercisesById.get(re.exerciseId)}
                      position={index + 1}
                      isFirst={index === 0}
                      isLast={index === exercises.length - 1}
                      onChange={(patch) => updateExercise(index, patch)}
                      onRemove={() => removeExercise(index)}
                      onMoveUp={() => moveExercise(index, -1)}
                      onMoveDown={() => moveExercise(index, 1)}
                      showLinkToggle={index < exercises.length - 1}
                      linked={isLinkedToNext(exercises, index)}
                      onToggleLink={() => toggleLink(index)}
                      showRestField={blockLastIndexByIndex.get(index) === index}
                      restValue={exercises[blockLastIndexByIndex.get(index) ?? index].restSeconds}
                      onRestChange={(seconds) => updateGroupRest(blockLastIndexByIndex.get(index) ?? index, seconds)}
                    />
                  ))}
                </div>
              </div>
            ),
          )}
        </div>
      </div>

      <button
        type="submit"
        disabled={saving || !name.trim()}
        className="w-full rounded-2xl bg-accent py-3 text-base font-semibold text-accent-ink transition-transform active:scale-[0.98] disabled:opacity-50"
      >
        {isEditing ? 'Guardar cambios' : 'Crear rutina'}
      </button>

      <ExercisePickerSheet open={pickerOpen} onClose={() => setPickerOpen(false)} onSelect={addExercise} />
    </form>
  )
}
