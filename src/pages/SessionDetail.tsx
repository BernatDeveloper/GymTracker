import { useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useSession } from '../hooks/useSession'
import { useExercises } from '../hooks/useExercises'
import { useConfirm } from '../hooks/useConfirm'
import { deleteSession } from '../db/db'
import { formatDate, formatDurationMinutes } from '../lib/format'
import { describeSet, sessionDurationMinutes, sessionVolume } from '../lib/workoutStats'
import { IconArrowLeft, IconTrash } from '../components/icons'

export function SessionDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const session = useSession(id)
  const confirm = useConfirm()
  const allExercises = useExercises({ includeArchived: true })
  const exercisesById = useMemo(
    () => new Map((allExercises ?? []).map((exercise) => [exercise.id, exercise])),
    [allExercises],
  )

  async function handleDelete() {
    if (!session) return
    const confirmed = await confirm({
      title: 'Borrar entreno',
      message: `¿Borrar "${session.routineName}" del ${formatDate(session.date)}? Esta acción no se puede deshacer. Si contenía algún récord, se recalculará a partir del resto de tu historial.`,
      confirmText: 'Borrar',
      tone: 'destructive',
    })
    if (!confirmed) return
    await deleteSession(session.id)
    navigate('/historial')
  }

  if (!session) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <p className="font-display text-2xl">Entreno no encontrado</p>
        <button
          type="button"
          onClick={() => navigate('/historial')}
          className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-ink"
        >
          Volver al historial
        </button>
      </div>
    )
  }

  const minutes = sessionDurationMinutes(session)
  const volume = sessionVolume(session)

  return (
    <div className="flex flex-col gap-5 py-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/historial')}
          aria-label="Volver al historial"
          className="rounded-full p-2 text-ink-muted transition-colors hover:text-ink"
        >
          <IconArrowLeft className="size-5" />
        </button>
        <div className="flex-1">
          <p className="font-display text-2xl">{session.routineName}</p>
          <p className="text-sm text-ink-muted">{formatDate(session.date)}</p>
        </div>
        <button
          type="button"
          onClick={handleDelete}
          aria-label="Borrar entreno"
          className="rounded-full p-2 text-ink-muted transition-colors hover:text-ink"
        >
          <IconTrash className="size-5" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-border bg-surface-2 p-4 text-center">
          <p className="font-display text-3xl tabular-nums">{minutes != null ? formatDurationMinutes(minutes) : '—'}</p>
          <p className="text-xs text-ink-muted">Duración</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface-2 p-4 text-center">
          <p className="font-display text-3xl tabular-nums">{volume.toLocaleString('es-ES')}</p>
          <p className="text-xs text-ink-muted">kg de volumen</p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {session.exercises.map((sessionExercise) => {
          const exercise = exercisesById.get(sessionExercise.exerciseId)
          if (sessionExercise.sets.length === 0) return null
          return (
            <div key={sessionExercise.order} className="rounded-2xl border border-border bg-surface p-4">
              <p className="font-medium">{exercise?.name ?? 'Ejercicio'}</p>
              <ul className="mt-2 flex flex-col gap-1">
                {sessionExercise.sets.map((set, index) => (
                  <li key={index} className="flex items-center justify-between text-sm">
                    <span className="text-ink-muted">
                      {set.warmup ? 'Calentamiento' : `Serie ${set.setNumber}`}
                    </span>
                    <span className="flex items-center gap-2 tabular-nums">
                      <span>{describeSet(set, exercise?.kind ?? 'reps')}</span>
                      {set.restSeconds != null && (
                        <span className="text-xs text-ink-muted">· {set.restSeconds}s descanso</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>

      {session.notes && (
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-sm font-medium text-ink-muted">Notas</p>
          <p className="mt-1 text-sm">{session.notes}</p>
        </div>
      )}
    </div>
  )
}
