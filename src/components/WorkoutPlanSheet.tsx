import { useMemo, useState, type ReactNode } from 'react'
import { Reorder, useDragControls } from 'framer-motion'
import { useActiveWorkout } from '../hooks/useActiveWorkout'
import { useExercises } from '../hooks/useExercises'
import { useConfirm } from '../hooks/useConfirm'
import { Sheet } from './Sheet'
import { ExercisePickerSheet } from './ExercisePickerSheet'
import { IconChevronDown, IconChevronUp, IconGripVertical } from './icons'
import type { Exercise } from '../types/exercise'
import type { SessionExercise } from '../types/session'

interface WorkoutPlanSheetProps {
  open: boolean
  onClose: () => void
}

type Status = 'skipped' | 'current' | 'done' | 'pending'

function statusOf(entry: SessionExercise, currentOrder: number | undefined): Status {
  if (entry.skipped) return 'skipped'
  if (entry.targetSets !== undefined && entry.sets.length >= entry.targetSets) return 'done'
  if (entry.sets.length > 0 || entry.order === currentOrder) return 'current'
  return 'pending'
}

const STATUS_LABELS: Record<Status, string> = {
  skipped: 'Omitido',
  current: 'En curso',
  done: 'Hecho',
  pending: 'Pendiente',
}

/**
 * Primer índice del tramo final de ejercicios PENDIENTES (Fase 21.1): solo eso se puede
 * reordenar (con botones o arrastre), y en la práctica siempre es un tramo contiguo al final —
 * todo lo de antes ya está hecho, en curso u omitido. Si por lo que sea no lo fuera, esto se
 * limita a no ofrecer arrastre para el pendiente suelto de en medio (los botones subir/bajar
 * igualmente lo cubren).
 */
function trailingPendingStart(exercises: SessionExercise[], currentOrder: number | undefined): number {
  let start = exercises.length
  for (let i = exercises.length - 1; i >= 0; i--) {
    if (statusOf(exercises[i], currentOrder) !== 'pending') break
    start = i
  }
  return start
}

/** Panel del plan completo de la sesión: reordenar, omitir, sustituir y añadir sin salir del entreno. */
export function WorkoutPlanSheet({ open, onClose }: WorkoutPlanSheetProps) {
  const { session, currentStep, moveExercise, reorderExercises, setExerciseSkipped, substituteExercise, addExercise } =
    useActiveWorkout()
  const confirm = useConfirm()
  const allExercises = useExercises({ includeArchived: true })
  const exercisesById = useMemo(
    () => new Map((allExercises ?? []).map((exercise) => [exercise.id, exercise])),
    [allExercises],
  )

  const [pickerPurpose, setPickerPurpose] = useState<'add' | { substituteOrder: number } | null>(null)

  if (!session) return null

  const supportsLiveControl = session.exercises.every((e) => e.targetSets !== undefined)
  const tailStart = supportsLiveControl
    ? trailingPendingStart(session.exercises, currentStep?.order)
    : session.exercises.length
  const headEntries = session.exercises.slice(0, tailStart)
  const tailEntries = session.exercises.slice(tailStart)

  async function handlePickerSelect(exercise: Exercise) {
    if (pickerPurpose === 'add') {
      await addExercise(exercise)
    } else if (pickerPurpose && 'substituteOrder' in pickerPurpose) {
      const order = pickerPurpose.substituteOrder
      const entry = session!.exercises.find((e) => e.order === order)
      const oldExercise = entry ? exercisesById.get(entry.exerciseId) : undefined
      const sameKind = oldExercise?.kind === exercise.kind
      const hasLoggedSets = (entry?.sets.length ?? 0) > 0

      let mode: 'auto' | 'carry' | 'fresh' = 'auto'
      if (hasLoggedSets && sameKind) {
        const carry = await confirm({
          title: 'Sustituir ejercicio',
          message: `Ya has registrado ${entry!.sets.length} serie(s) de "${oldExercise?.name}".`,
          confirmText: `Contar como "${exercise.name}"`,
          cancelText: `Empezar "${exercise.name}" desde cero`,
        })
        mode = carry ? 'carry' : 'fresh'
      }
      await substituteExercise(order, exercise.id, mode)
    }
    setPickerPurpose(null)
  }

  function renderEntryBody(entry: SessionExercise, index: number, dragHandle?: ReactNode) {
    const exercise = exercisesById.get(entry.exerciseId)
    const status = statusOf(entry, currentStep?.order)
    const canManage = supportsLiveControl && (status === 'pending' || status === 'current')
    const canReorder = supportsLiveControl && status === 'pending'
    const isFirst = index === 0
    const isLast = index === session!.exercises.length - 1

    return (
      <>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {dragHandle}
            <div>
              <p className="font-medium">{exercise?.name ?? 'Ejercicio'}</p>
              <p className="text-xs text-ink-muted">
                {STATUS_LABELS[status]}
                {entry.targetSets !== undefined && ` · ${entry.sets.length}/${entry.targetSets} series`}
              </p>
            </div>
          </div>
          {canReorder && (
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => moveExercise(entry.order, -1)}
                disabled={isFirst}
                aria-label="Subir"
                className="rounded-lg p-1.5 text-ink-muted transition-colors hover:text-ink disabled:opacity-30"
              >
                <IconChevronUp className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => moveExercise(entry.order, 1)}
                disabled={isLast}
                aria-label="Bajar"
                className="rounded-lg p-1.5 text-ink-muted transition-colors hover:text-ink disabled:opacity-30"
              >
                <IconChevronDown className="size-4" />
              </button>
            </div>
          )}
        </div>

        {canManage && (
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => setPickerPurpose({ substituteOrder: entry.order })}
              className="rounded-full border border-border px-3 py-1 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
            >
              Sustituir
            </button>
            <button
              type="button"
              onClick={() => setExerciseSkipped(entry.order, true)}
              className="rounded-full border border-border px-3 py-1 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
            >
              Omitir
            </button>
          </div>
        )}

        {supportsLiveControl && status === 'skipped' && (
          <button
            type="button"
            onClick={() => setExerciseSkipped(entry.order, false)}
            className="mt-2 rounded-full border border-border px-3 py-1 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
          >
            Deshacer omitir
          </button>
        )}
      </>
    )
  }

  return (
    <>
      <Sheet open={open} onClose={onClose} title="Plan del entreno">
        <div className="flex flex-col gap-4">
          {!supportsLiveControl && (
            <p className="rounded-xl bg-surface-2 px-3 py-2 text-xs text-ink-muted">
              Este entreno se empezó antes de esta función: termínalo con normalidad, no se puede
              reordenar ni sustituir.
            </p>
          )}

          <ul className="flex flex-col gap-2">
            {headEntries.map((entry, index) => (
              <li key={entry.localId ?? entry.order} className="rounded-2xl border border-border bg-surface p-3">
                {renderEntryBody(entry, index)}
              </li>
            ))}
          </ul>

          {/* Fase 21.1: solo el tramo pendiente final se puede arrastrar (mismo hueco que ya
              cubrían los botones subir/bajar, que siguen ahí); el resto de la lista, arriba, no
              es parte de este `Reorder.Group`. */}
          {tailEntries.length > 0 && (
            <Reorder.Group
              as="ul"
              axis="y"
              values={tailEntries}
              onReorder={(newTail) => void reorderExercises(newTail.map((e) => e.order))}
              className="flex flex-col gap-2"
            >
              {tailEntries.map((entry, tailIndex) => (
                <DraggablePlanEntry key={entry.localId ?? entry.order} entry={entry}>
                  {(dragHandle) => renderEntryBody(entry, tailStart + tailIndex, dragHandle)}
                </DraggablePlanEntry>
              ))}
            </Reorder.Group>
          )}

          {supportsLiveControl && (
            <button
              type="button"
              onClick={() => setPickerPurpose('add')}
              className="rounded-2xl border border-dashed border-border py-3 text-sm font-semibold text-ink-muted transition-colors hover:text-ink"
            >
              + Añadir ejercicio a la sesión
            </button>
          )}
        </div>
      </Sheet>

      <ExercisePickerSheet
        open={pickerPurpose !== null}
        onClose={() => setPickerPurpose(null)}
        onSelect={handlePickerSelect}
      />
    </>
  )
}

/** Fila arrastrable del tramo pendiente: `useDragControls` por-item, activado solo desde el asa. */
function DraggablePlanEntry({
  entry,
  children,
}: {
  entry: SessionExercise
  children: (dragHandle: ReactNode) => ReactNode
}) {
  const dragControls = useDragControls()
  const dragHandle = (
    <button
      type="button"
      aria-label="Arrastrar para reordenar"
      onPointerDown={(event) => dragControls.start(event)}
      className="shrink-0 cursor-grab touch-none rounded-lg p-1 text-ink-muted active:cursor-grabbing"
    >
      <IconGripVertical className="size-4" />
    </button>
  )

  return (
    <Reorder.Item
      value={entry}
      dragListener={false}
      dragControls={dragControls}
      layout
      whileDrag={{ scale: 1.02, boxShadow: '0 12px 28px -8px rgb(0 0 0 / 0.35)' }}
      className="rounded-2xl border border-border bg-surface p-3"
    >
      {children(dragHandle)}
    </Reorder.Item>
  )
}
