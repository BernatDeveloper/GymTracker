import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useExercise } from '../hooks/useExercise'
import { useSessions } from '../hooks/useSessions'
import { useRecord } from '../hooks/useRecord'
import { computeExerciseHistory } from '../lib/workoutStats'
import { computeRepMaxTable } from '../lib/personalRecords'
import { formatDate } from '../lib/format'
import { MUSCLE_GROUP_LABELS } from '../lib/exerciseLabels'
import { ProgressChart } from '../components/ProgressChart'
import { RecordStatsGrid, SideRecordStats } from '../components/RecordStats'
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
          onClick={() => navigate(-1)}
          className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-ink"
        >
          Volver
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
          onClick={() => navigate(-1)}
          aria-label="Volver"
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
            {/* Fase 38.3: un ejercicio unilateral nunca mezcla los dos lados en un mismo número. */}
            {exercise.isUnilateral ? (
              <div className="mt-1 flex flex-col gap-2">
                <SideRecordStats sideLabel="Izquierda" best={record.bestLeft} kind={exercise.kind} />
                <SideRecordStats sideLabel="Derecha" best={record.bestRight} kind={exercise.kind} />
              </div>
            ) : (
              <div className="mt-1">
                <RecordStatsGrid best={record} kind={exercise.kind} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Fase 40: tabla de RMs estimadas — solo tiene sentido con peso y reps, no para tiempo.
          Se oculta del todo si no hay ningún 1RM del que partir (sin series con peso todavía). */}
      {exercise.kind === 'reps' &&
        (record?.bestEst1RM != null || record?.bestLeft?.bestEst1RM != null || record?.bestRight?.bestEst1RM != null) && (
          <div className="rounded-2xl border border-border bg-surface p-4">
            <p className="font-medium">Repeticiones máximas estimadas</p>
            <p className="text-xs text-ink-muted">
              Estimación (fórmula de Epley) a partir de tu mejor serie — orientativa, no un dato medido.
            </p>
            {exercise.isUnilateral ? (
              <div className="mt-3 flex flex-col gap-2">
                <RepMaxTable sideLabel="Izquierda" oneRepMax={record?.bestLeft?.bestEst1RM} />
                <RepMaxTable sideLabel="Derecha" oneRepMax={record?.bestRight?.bestEst1RM} />
              </div>
            ) : (
              <div className="mt-3">
                <RepMaxTable oneRepMax={record?.bestEst1RM} />
              </div>
            )}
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

/** Tabla 1/3/5/8/10RM estimada a partir de un 1RM (Fase 40); "sin datos" si ese lado no tiene ninguno. */
function RepMaxTable({ sideLabel, oneRepMax }: { sideLabel?: string; oneRepMax: number | undefined }) {
  const table = computeRepMaxTable(oneRepMax)

  return (
    <div className="rounded-xl bg-surface-2 p-3">
      {sideLabel && <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">{sideLabel}</p>}
      {table ? (
        <div className="grid grid-cols-5 gap-1 text-center">
          {table.map(({ reps, weight }) => (
            <div key={reps}>
              <p className="text-xs text-ink-muted">{reps}RM</p>
              <p className="font-display text-lg tabular-nums">{weight}</p>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-ink-muted">Sin datos suficientes todavía.</p>
      )}
    </div>
  )
}
