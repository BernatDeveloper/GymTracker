import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useRecords } from '../hooks/useRecords'
import { useExercises } from '../hooks/useExercises'
import { useConfirm } from '../hooks/useConfirm'
import { deleteRecord } from '../db/db'
import { formatDate } from '../lib/format'
import { staggerContainer, staggerItem, listItemExit } from '../lib/motion'
import { IconTrash, IconTrophy } from '../components/icons'
import { FilterChip } from '../components/FilterChip'
import type { Exercise } from '../types/exercise'
import type { PersonalRecord } from '../types/record'

type SortMode = 'recent' | 'name'
const ALL_EXERCISES = 'todos'

export function Records() {
  const records = useRecords()
  const allExercises = useExercises({ includeArchived: true })
  const exercisesById = useMemo(
    () => new Map((allExercises ?? []).map((exercise) => [exercise.id, exercise])),
    [allExercises],
  )
  const [sortMode, setSortMode] = useState<SortMode>('recent')
  const [exerciseFilter, setExerciseFilter] = useState<string>(ALL_EXERCISES)
  const confirm = useConfirm()

  async function handleDelete(exercise: Exercise) {
    const confirmed = await confirm({
      title: 'Eliminar récord',
      message:
        `Se recalculará la marca de "${exercise.name}" a partir de tu historial de entrenos: si sigue habiendo ` +
        'series que la respalden, volverá a aparecer con el mismo valor; si no, desaparecerá.',
      confirmText: 'Eliminar',
    })
    if (confirmed) await deleteRecord(exercise.id)
  }

  const allRows = useMemo(() => {
    const withExercise = (records ?? [])
      .map((record) => ({ record, exercise: exercisesById.get(record.exerciseId) }))
      .filter((row): row is { record: PersonalRecord; exercise: Exercise } => row.exercise != null)
    return withExercise.sort((a, b) => a.exercise.name.localeCompare(b.exercise.name, 'es'))
  }, [records, exercisesById])

  const rows = useMemo(() => {
    const filtered =
      exerciseFilter === ALL_EXERCISES ? allRows : allRows.filter((row) => row.exercise.id === exerciseFilter)

    return [...filtered].sort((a, b) =>
      sortMode === 'recent'
        ? b.record.achievedAt - a.record.achievedAt
        : a.exercise.name.localeCompare(b.exercise.name, 'es'),
    )
  }, [allRows, exerciseFilter, sortMode])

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

      {allRows.length > 1 && (
        <div role="tablist" aria-label="Filtrar por ejercicio" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
          <FilterChip active={exerciseFilter === ALL_EXERCISES} onClick={() => setExerciseFilter(ALL_EXERCISES)}>
            Todos
          </FilterChip>
          {allRows.map(({ exercise }) => (
            <FilterChip
              key={exercise.id}
              active={exerciseFilter === exercise.id}
              onClick={() => setExerciseFilter(exercise.id)}
            >
              {exercise.name}
            </FilterChip>
          ))}
        </div>
      )}

      {allRows.length === 0 && (
        <p className="py-16 text-center text-sm text-ink-muted">
          Todavía no tienes récords. Completa un entreno para empezar a registrarlos.
        </p>
      )}

      {allRows.length > 0 && rows.length === 0 && (
        <p className="py-16 text-center text-sm text-ink-muted">Sin récords para este ejercicio.</p>
      )}

      <motion.ul variants={staggerContainer} initial="hidden" animate="show" className="flex flex-col gap-3">
        <AnimatePresence mode="popLayout">
          {rows.map(({ record, exercise }) => (
            <motion.li
              key={record.exerciseId}
              layout
              variants={staggerItem}
              exit={listItemExit}
              className="rounded-2xl border border-border bg-surface p-4"
            >
            <Link to={`/ejercicios/${exercise.id}`} className="flex items-start gap-3">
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

            <div className="mt-3 flex justify-end border-t border-border pt-3">
              <button
                type="button"
                onClick={() => handleDelete(exercise)}
                className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
              >
                <IconTrash className="size-4" />
                Eliminar
              </button>
            </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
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
