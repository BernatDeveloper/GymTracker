import { useId, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useRecords } from '../hooks/useRecords'
import { useExercises } from '../hooks/useExercises'
import { useConfirm } from '../hooks/useConfirm'
import { deleteRecord } from '../db/db'
import { formatDate } from '../lib/format'
import { MUSCLE_GROUP_FILTER_OPTIONS } from '../lib/exerciseLabels'
import { staggerContainer, staggerItem, listItemExit } from '../lib/motion'
import { FilterSelect } from './FilterSelect'
import { IconTrash, IconTrophy } from './icons'
import type { Exercise, MuscleGroup } from '../types/exercise'
import type { PersonalRecord } from '../types/record'

/** Sección "PRs" de la pestaña Logros (Fase 28.1: antes era la página entera de `/prs`). */
export function RecordsSection() {
  const records = useRecords()
  const allExercises = useExercises({ includeArchived: true })
  const exercisesById = useMemo(
    () => new Map((allExercises ?? []).map((exercise) => [exercise.id, exercise])),
    [allExercises],
  )
  const [search, setSearch] = useState('')
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup | 'todos'>('todos')
  const confirm = useConfirm()
  const searchId = useId()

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
    const query = search.trim().toLowerCase()
    return allRows
      .filter((row) => query === '' || row.exercise.name.toLowerCase().includes(query))
      .filter((row) => muscleGroup === 'todos' || row.exercise.muscleGroup === muscleGroup)
    // Ya vienen ordenados por nombre desde `allRows`; sin filtro de orden (Fase 31.3), el buscador
    // de la Fase 26.1 y el filtro de categoría (Fase 37.1) cubren de sobra encontrar uno concreto.
  }, [allRows, search, muscleGroup])

  return (
    <div className="flex flex-col gap-4">
      {/* Fase 35.2: label visible ("Buscar ejercicio"), mismo estilo que el resto de buscadores
          de la app — antes solo llevaba `aria-label`. Fase 37.1: filtro de categoría junto al
          buscador, mismo patrón (ancho fijo + `text-sm` para igualar alturas) que en Ejercicios
          (Fase 33.3/37.5). */}
      {allRows.length > 1 && (
        <div className="flex flex-wrap gap-2">
          <FilterSelect
            label="Grupo muscular"
            value={muscleGroup}
            options={MUSCLE_GROUP_FILTER_OPTIONS}
            onChange={setMuscleGroup}
            className="w-[140px] shrink-0"
          />
          <div className="flex min-w-40 flex-1 flex-col gap-1">
            <label htmlFor={searchId} className="text-xs font-medium text-ink-muted">
              Buscar ejercicio
            </label>
            <input
              id={searchId}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              type="search"
              placeholder="Buscar ejercicio…"
              className="rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-accent"
            />
          </div>
        </div>
      )}

      {allRows.length === 0 && (
        <p className="py-16 text-center text-sm text-ink-muted">
          Todavía no tienes récords. Completa un entreno para empezar a registrarlos.
        </p>
      )}

      {allRows.length > 0 && rows.length === 0 && (
        <p className="py-16 text-center text-sm text-ink-muted">Sin récords que coincidan con tu búsqueda.</p>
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
