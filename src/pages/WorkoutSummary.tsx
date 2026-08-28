import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useSession } from '../hooks/useSession'
import { useSessions } from '../hooks/useSessions'
import { useRecords } from '../hooks/useRecords'
import { useExercises } from '../hooks/useExercises'
import { useSettings } from '../hooks/useSettings'
import { formatDate, formatDurationMinutes } from '../lib/format'
import {
  averageRestSeconds,
  compareToPreviousSession,
  sessionDurationMinutes,
  sessionVolume,
  volumeByMuscleGroup,
} from '../lib/workoutStats'
import { computeAchievements } from '../lib/achievements'
import { shareOrDownloadWorkoutPdf } from '../lib/pdf/shareWorkoutPdf'
import { MUSCLE_GROUP_LABELS } from '../lib/exerciseLabels'
import { IconCheck, IconShare, IconTrophy } from '../components/icons'

export function WorkoutSummary() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const session = useSession(id)
  const allSessions = useSessions()
  const records = useRecords()
  const allExercises = useExercises({ includeArchived: true })
  const settings = useSettings()
  const exercisesById = useMemo(
    () => new Map((allExercises ?? []).map((exercise) => [exercise.id, exercise])),
    [allExercises],
  )
  const [shareStatus, setShareStatus] = useState<'idle' | 'busy' | 'shared' | 'downloaded' | 'error'>('idle')

  // Fase 28.2: logros desbloqueados justo al terminar ESTE entreno (guardados en la propia
  // sesión al finalizar, igual que `prExerciseIds`), para celebrarlos aquí como el "PRs de hoy".
  const unlockedAchievements = useMemo(() => {
    const ids = session?.unlockedAchievementIds
    if (!ids || ids.length === 0 || !allSessions || !records) return []
    const all = computeAchievements(allSessions, records, settings.weeklyGoal ?? 3)
    return all.filter((a) => ids.includes(a.id))
  }, [session, allSessions, records, settings.weeklyGoal])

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

  const volume = sessionVolume(session)
  const minutes = sessionDurationMinutes(session)
  const avgRest = averageRestSeconds(session)
  const muscleBreakdown = volumeByMuscleGroup(session, exercisesById)
  const maxMuscleVolume = muscleBreakdown[0]?.volume ?? 0
  const comparison = allSessions ? compareToPreviousSession(session, allSessions) : null
  const prExerciseIds = session.prExerciseIds ?? []
  const prRecords = records?.filter((record) => prExerciseIds.includes(record.exerciseId)) ?? []

  async function handleShare() {
    if (!session || !allExercises) return
    setShareStatus('busy')
    const result = await shareOrDownloadWorkoutPdf({
      session,
      exercisesById,
      volume,
      minutes,
      avgRest,
      muscleBreakdown,
      prRecords,
      comparison,
    })
    if (result === 'cancelled') {
      setShareStatus('idle')
      return
    }
    setShareStatus(result === 'shared' || result === 'downloaded' ? result : 'error')
    setTimeout(() => setShareStatus('idle'), 2500)
  }

  return (
    <div className="flex flex-col gap-5 py-6">
      <div className="flex flex-col items-center gap-1 text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-accent">¡Entreno completado!</p>
        <p className="font-display text-4xl">{session.routineName}</p>
        <p className="text-sm text-ink-muted">{formatDate(session.date)}</p>
      </div>

      <div className="rounded-3xl border border-accent bg-surface p-6 text-center">
        <p className="text-sm text-ink-muted">Volumen total</p>
        <p className="font-display text-6xl tabular-nums text-accent">{volume.toLocaleString('es-ES')}</p>
        <p className="text-sm text-ink-muted">kg levantados</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-border bg-surface-2 p-4 text-center">
          <p className="font-display text-3xl tabular-nums">{minutes != null ? formatDurationMinutes(minutes) : '—'}</p>
          <p className="text-xs text-ink-muted">Duración</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface-2 p-4 text-center">
          <p className="font-display text-3xl tabular-nums">{avgRest != null ? `${avgRest}s` : '—'}</p>
          <p className="text-xs text-ink-muted">Descanso medio</p>
        </div>
      </div>

      {muscleBreakdown.length > 0 && (
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-sm font-medium text-ink-muted">Volumen por grupo muscular</p>
          <ul className="mt-3 flex flex-col gap-2.5">
            {muscleBreakdown.map(({ muscleGroup, volume: groupVolume }) => (
              <li key={muscleGroup}>
                <div className="flex items-center justify-between text-sm">
                  <span>{MUSCLE_GROUP_LABELS[muscleGroup]}</span>
                  <span className="tabular-nums text-ink-muted">{groupVolume.toLocaleString('es-ES')} kg</span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-surface-2">
                  <div
                    className="h-1.5 rounded-full bg-accent"
                    style={{ width: `${(groupVolume / maxMuscleVolume) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {prRecords.length > 0 && (
        <div className="rounded-2xl border border-accent bg-accent/10 p-4">
          <div className="flex items-center gap-2">
            <IconTrophy className="size-5 text-accent" />
            <p className="font-display text-xl text-accent">PRs de hoy</p>
          </div>
          <ul className="mt-2 flex flex-col gap-1.5">
            {prRecords.map((record) => (
              <li key={record.exerciseId} className="flex items-center justify-between text-sm">
                <span>{exercisesById.get(record.exerciseId)?.name ?? 'Ejercicio'}</span>
                <span className="font-medium tabular-nums">
                  {record.bestWeight != null
                    ? `${record.bestWeight} kg`
                    : record.bestDurationSeconds != null
                      ? `${record.bestDurationSeconds} s`
                      : ''}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {unlockedAchievements.length > 0 && (
        <div className="rounded-2xl border border-accent bg-accent/10 p-4">
          <div className="flex items-center gap-2">
            <IconCheck className="size-5 text-accent" />
            <p className="font-display text-xl text-accent">Logros desbloqueados</p>
          </div>
          <ul className="mt-2 flex flex-col gap-2">
            {unlockedAchievements.map((achievement) => (
              <li key={achievement.id}>
                <p className="text-sm font-medium">{achievement.title}</p>
                <p className="text-xs text-ink-muted">{achievement.description}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {comparison && (
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-sm font-medium text-ink-muted">Comparado con la vez anterior</p>
          <div className="mt-2 flex flex-col gap-1.5 text-sm">
            <p className="tabular-nums">
              Volumen: {comparison.volumeDelta >= 0 ? '+' : ''}
              {comparison.volumeDelta.toLocaleString('es-ES')} kg
            </p>
            {comparison.durationDeltaMinutes != null && (
              <p className="tabular-nums">
                Duración: {comparison.durationDeltaMinutes >= 0 ? '+' : ''}
                {comparison.durationDeltaMinutes} min
              </p>
            )}
            {comparison.weightIncreases.length > 0 && (
              <div className="mt-1">
                <p className="text-ink-muted">Has subido peso en:</p>
                <ul className="mt-1 flex flex-col gap-0.5">
                  {comparison.weightIncreases.map((increase) => (
                    <li key={increase.exerciseId} className="tabular-nums">
                      {exercisesById.get(increase.exerciseId)?.name ?? 'Ejercicio'}: {increase.from} kg →{' '}
                      {increase.to} kg
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={handleShare}
          disabled={shareStatus === 'busy'}
          className="flex items-center justify-center gap-2 rounded-2xl border border-border py-3 text-sm font-semibold text-ink transition-colors hover:bg-surface-2 disabled:opacity-50"
        >
          <IconShare className="size-4" />
          {shareStatus === 'busy'
            ? 'Generando PDF…'
            : shareStatus === 'shared'
              ? 'Compartido'
              : shareStatus === 'downloaded'
                ? 'Descargado'
                : shareStatus === 'error'
                  ? 'No se pudo generar el PDF'
                  : 'Compartir PDF'}
        </button>
        <Link
          to={`/historial/${session.id}`}
          className="rounded-2xl border border-border py-3 text-center text-sm font-semibold text-ink-muted transition-colors hover:text-ink"
        >
          Ver detalle completo
        </Link>
        <Link
          to="/"
          className="rounded-2xl bg-accent py-3 text-center text-base font-semibold text-accent-ink transition-transform active:scale-[0.98]"
        >
          Volver al inicio
        </Link>
      </div>
    </div>
  )
}
