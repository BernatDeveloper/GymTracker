import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useRecords } from '../hooks/useRecords'
import { useExercises } from '../hooks/useExercises'
import { formatDate } from '../lib/format'
import { IconTrophy } from '../components/icons'
import type { Exercise } from '../types/exercise'
import type { PersonalRecord } from '../types/record'

type SortMode = 'recent' | 'name'

export function Records() {
  const records = useRecords()
  const allExercises = useExercises({ includeArchived: true })
  const exercisesById = useMemo(
    () => new Map((allExercises ?? []).map((exercise) => [exercise.id, exercise])),
    [allExercises],
  )
  const [sortMode, setSortMode] = useState<SortMode>('recent')

  const rows = useMemo(() => {
    const withExercise = (records ?? [])
      .map((record) => ({ record, exercise: exercisesById.get(record.exerciseId) }))
      .filter((row): row is { record: PersonalRecord; exercise: Exercise } => row.exercise != null)

    return [...withExercise].sort((a, b) =>
      sortMode === 'recent'
        ? b.record.achievedAt - a.record.achievedAt
        : a.exercise.name.localeCompare(b.exercise.name, 'es'),
    )
  }, [records, exercisesById, sortMode])

  return (
    <div className="flex flex-col gap-4 py-6">
      <p className="font-display text-3xl">Récords</p>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setSortMode('recent')}
          className={`flex-1 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${
            sortMode === 'recent' ? 'border-accent bg-accent text-accent-ink' : 'border-border text-ink-muted'
          }`}
        >
          Más recientes
        </button>
        <button
          type="button"
          onClick={() => setSortMode('name')}
          className={`flex-1 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${
            sortMode === 'name' ? 'border-accent bg-accent text-accent-ink' : 'border-border text-ink-muted'
          }`}
        >
          Por nombre
        </button>
      </div>

      {rows.length === 0 && (
        <p className="py-16 text-center text-sm text-ink-muted">
          Todavía no tienes récords. Completa un entreno para empezar a registrarlos.
        </p>
      )}

      <ul className="flex flex-col gap-3">
        {rows.map(({ record, exercise }) => (
          <li key={record.exerciseId}>
            <Link
              to={`/ejercicios/${exercise.id}`}
              className="flex items-start gap-3 rounded-2xl border border-border bg-surface p-4"
            >
              <IconTrophy className="mt-0.5 size-6 shrink-0 text-accent" />
              <div className="flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium">{exercise.name}</p>
                  <p className="shrink-0 text-xs text-ink-muted">{formatDate(record.achievedAt)}</p>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
                  {exercise.kind === 'reps' ? (
                    <>
                      {record.bestWeight != null && <Stat label="Peso máx." value={`${record.bestWeight} kg`} />}
                      {record.bestReps != null && <Stat label="Más reps" value={`${record.bestReps}`} />}
                      {record.bestEst1RM != null && (
                        <Stat label="1RM est." value={`${Math.round(record.bestEst1RM)} kg`} />
                      )}
                      {record.bestVolume != null && (
                        <Stat label="Volumen máx." value={`${record.bestVolume} kg`} />
                      )}
                    </>
                  ) : (
                    record.bestDurationSeconds != null && (
                      <Stat label="Mejor tiempo" value={`${record.bestDurationSeconds} s`} />
                    )
                  )}
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-ink-muted">{label}</p>
      <p className="font-display text-lg tabular-nums">{value}</p>
    </div>
  )
}
