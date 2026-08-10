import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Reorder, useDragControls } from 'framer-motion'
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

/** Rellena `localId` en ejercicios cargados de una rutina guardada antes de la Fase 21.1. */
function withLocalIds(list: RoutineExercise[]): RoutineExercise[] {
  return list.map((exercise) => (exercise.localId ? exercise : { ...exercise, localId: crypto.randomUUID() }))
}

/**
 * Una fila arrastrable (Fase 21.1): `useDragControls` vive aquí, por-item, para poder activar el
 * arrastre solo desde el asa de `RoutineExerciseRow` (`dragListener={false}`) y no desde
 * cualquier toque en la fila, que rompería los botones y campos de dentro.
 */
function ReorderableExercise({
  routineExercise,
  wrapperClassName,
  supersetLabel,
  ...rowProps
}: {
  routineExercise: RoutineExercise
  wrapperClassName: string
  supersetLabel?: string
} & Omit<Parameters<typeof RoutineExerciseRow>[0], 'routineExercise' | 'dragControls'>) {
  const dragControls = useDragControls()
  return (
    <Reorder.Item
      as="div"
      value={routineExercise}
      dragListener={false}
      dragControls={dragControls}
      layout
      whileDrag={{ scale: 1.02, boxShadow: '0 12px 28px -8px rgb(0 0 0 / 0.35)' }}
      className={wrapperClassName}
    >
      {supersetLabel && (
        <p className="bg-accent/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-accent">
          {supersetLabel}
        </p>
      )}
      <RoutineExerciseRow routineExercise={routineExercise} dragControls={dragControls} {...rowProps} />
    </Reorder.Item>
  )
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
      setExercises(withLocalIds(routine.exercises))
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
  const groupSizeByFirstIndex = useMemo(() => {
    const map = new Map<number, number>()
    for (const block of blocks) {
      if (block.type === 'superset') map.set(block.items[0].index, block.items.length)
    }
    return map
  }, [blocks])

  function addExercise(exercise: Exercise) {
    setExercises((prev) => [
      ...prev,
      {
        exerciseId: exercise.id,
        order: prev.length,
        localId: crypto.randomUUID(),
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

  /** Arrastre libre (Fase 21.1): la superserie se recalcula sola desde la adyacencia resultante,
   * igual que ya hacían `moveExercise`/`removeExercise` — un grupo cuyos miembros dejan de ser
   * contiguos al soltar se disuelve, sin lógica nueva que mantener en paralelo. */
  function handleReorder(newOrder: RoutineExercise[]) {
    setExercises(sanitizeSupersets(reindex(newOrder)))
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

        {/* Fase 21.1: lista plana arrastrable (Reorder.Group). Las superseries ya no son un
            `<div>` que envuelve varias filas — cada ejercicio es su propio `Reorder.Item`
            arrastrable por separado, y el "cuadro" de superserie es solo un borde/redondeo que
            depende de la posición del ejercicio dentro de su grupo (primero/medio/último), para
            que el grupo se pueda recomponer libremente arrastrando. */}
        <Reorder.Group
          as="div"
          axis="y"
          values={exercises}
          onReorder={handleReorder}
          className="flex flex-col gap-3"
        >
          {exercises.map((re, index) => {
            const isSuperset = Boolean(re.supersetGroup)
            const isFirstOfGroup = isSuperset && exercises[index - 1]?.supersetGroup !== re.supersetGroup
            const isLastOfGroup = isSuperset && exercises[index + 1]?.supersetGroup !== re.supersetGroup
            const blockLast = blockLastIndexByIndex.get(index) ?? index

            let wrapperClassName = 'overflow-hidden bg-surface '
            if (!isSuperset) {
              wrapperClassName += 'rounded-2xl border border-border'
            } else if (isFirstOfGroup && isLastOfGroup) {
              wrapperClassName += 'rounded-2xl border-2 border-accent/50'
            } else if (isFirstOfGroup) {
              wrapperClassName += 'rounded-t-2xl border-2 border-accent/50 border-b-0'
            } else if (isLastOfGroup) {
              wrapperClassName += 'rounded-b-2xl border-x-2 border-b-2 border-x-accent/50 border-b-accent/50 border-t border-t-border'
            } else {
              wrapperClassName += 'border-x-2 border-x-accent/50 border-t border-t-border'
            }

            return (
              <ReorderableExercise
                key={re.localId}
                routineExercise={re}
                wrapperClassName={wrapperClassName}
                supersetLabel={isFirstOfGroup ? `Superserie · ${groupSizeByFirstIndex.get(index) ?? 0} ejercicios` : undefined}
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
                showRestField={blockLast === index}
                restValue={exercises[blockLast].restSeconds}
                onRestChange={(seconds) => updateGroupRest(blockLast, seconds)}
              />
            )
          })}
        </Reorder.Group>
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
