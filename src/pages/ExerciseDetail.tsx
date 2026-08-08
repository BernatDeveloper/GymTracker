import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useExercise } from '../hooks/useExercise'
import { useSessions } from '../hooks/useSessions'
import { useRecord } from '../hooks/useRecord'
import { computeExerciseHistory } from '../lib/workoutStats'
import { formatDate } from '../lib/format'
import { MUSCLE_GROUP_LABELS } from '../lib/exerciseLabels'
import { ProgressChart } from '../components/ProgressChart'
import { IconArrowLeft, IconTrophy } from '../components/icons'

type RepsMetric = 'weight' | 'volume'

export function ExerciseDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const exercise = useExercise(id)
  const sessions = useSessions()
  const record = useRecord(id)
  const [metric, setMetric] = useState<RepsMetric>('weight')

  const history = useMemo(
    () => (id && sessions ? computeExerciseHistory(sessions, id) : []),
    [sessions, id],
  )

  if (!exercise) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <p className="font-display text-2xl">Ejercicio no encontrado</p>
        <button
          type="button"
          onClick={() => navigate('/ejercicios')}
          className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-ink"
        >
          Volver a Ejercicios
        </button>
      </div>
    )
  }

  const weightPoints = history
    .filter((p) => p.maxWeight != null)
    .map((p) => ({ date: p.date, value: p.maxWeight! }))
  const volumePoints = history
    .filter((p) => p.volume != null)
    .map((p) => ({ date: p.date, value: p.volume! }))
  const durationPoints = history
    .filter((p) => p.bestDurationSeconds != null)
    .map((p) => ({ date: p.date, value: p.bestDurationSeconds! }))

  return (
    <div className="flex flex-col gap-5 py-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/ejercicios')}
          aria-label="Volver a Ejercicios"
          className="rounded-full p-2 text-ink-muted transition-colors hover:text-ink"
        >
          <IconArrowLeft className="size-5" />
        </button>
        <div>
          <p className="font-display text-2xl">{exercise.name}</p>
          <p className="text-sm text-ink-muted">
            {MUSCLE_GROUP_LABELS[exercise.muscleGroup]}
            {exercise.isArchived && ' · Archivado'}
          </p>
        </div>
      </div>

      {record && (
        <div className="flex items-start gap-3 rounded-2xl border border-accent bg-accent/10 p-4">
          <IconTrophy className="mt-0.5 size-6 shrink-0 text-accent" />
          <div className="flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-accent">Récord actual</p>
              <p className="text-xs text-ink-muted">{formatDate(record.achievedAt)}</p>
            </div>
            <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
              {exercise.kind === 'reps' ? (
                <>
                  {record.bestWeight != null && <RecordStat label="Peso máx." value={`${record.bestWeight} kg`} />}
                  {record.bestReps != null && <RecordStat label="Más reps" value={`${record.bestReps}`} />}
                  {record.bestEst1RM != null && (
                    <RecordStat label="1RM est." value={`${Math.round(record.bestEst1RM)} kg`} />
                  )}
                  {record.bestVolume != null && (
                    <RecordStat label="Volumen máx." value={`${record.bestVolume} kg`} />
                  )}
                </>
              ) : (
                record.bestDurationSeconds != null && (
                  <RecordStat label="Mejor tiempo" value={`${record.bestDurationSeconds} s`} />
                )
              )}
            </div>
          </div>
        </div>
      )}

      {exercise.kind === 'reps' ? (
        <>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setMetric('weight')}
              className={`flex-1 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${
                metric === 'weight' ? 'border-accent bg-accent text-accent-ink' : 'border-border text-ink-muted'
              }`}
            >
              Peso máximo
            </button>
            <button
              type="button"
              onClick={() => setMetric('volume')}
              className={`flex-1 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${
                metric === 'volume' ? 'border-accent bg-accent text-accent-ink' : 'border-border text-ink-muted'
              }`}
            >
              Volumen
            </button>
          </div>

          {metric === 'weight' ? (
            <ProgressChart title="Peso máximo por sesión" unit="kg" points={weightPoints} />
          ) : (
            <ProgressChart title="Volumen por sesión" unit="kg" points={volumePoints} />
          )}
        </>
      ) : (
        <ProgressChart title="Mejor tiempo por sesión" unit="s" points={durationPoints} />
      )}
    </div>
  )
}

function RecordStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-ink-muted">{label}</p>
      <p className="font-display text-lg tabular-nums">{value}</p>
    </div>
  )
}
