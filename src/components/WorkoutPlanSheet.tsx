import { useMemo, useState } from 'react'
import { useActiveWorkout } from '../hooks/useActiveWorkout'
import { useExercises } from '../hooks/useExercises'
import { useConfirm } from '../hooks/useConfirm'
import { Sheet } from './Sheet'
import { ExercisePickerSheet } from './ExercisePickerSheet'
import { IconChevronDown, IconChevronUp } from './icons'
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

/** Panel del plan completo de la sesión: reordenar, omitir, sustituir y añadir sin salir del entreno. */
export function WorkoutPlanSheet({ open, onClose }: WorkoutPlanSheetProps) {
  const { session, currentStep, moveExercise, setExerciseSkipped, substituteExercise, addExercise } =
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
            {session.exercises.map((entry, index) => {
              const exercise = exercisesById.get(entry.exerciseId)
              const status = statusOf(entry, currentStep?.order)
              const canManage = supportsLiveControl && (status === 'pending' || status === 'current')
              const canReorder = supportsLiveControl && status === 'pending'
              const isFirst = index === 0
              const isLast = index === session.exercises.length - 1

              return (
                <li key={entry.order} className="rounded-2xl border border-border bg-surface p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-medium">{exercise?.name ?? 'Ejercicio'}</p>
                      <p className="text-xs text-ink-muted">
                        {STATUS_LABELS[status]}
                        {entry.targetSets !== undefined && ` · ${entry.sets.length}/${entry.targetSets} series`}
                      </p>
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
                </li>
              )
            })}
          </ul>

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
