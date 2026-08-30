import { useId, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useExercises } from '../hooks/useExercises'
import { EXERCISE_KIND_LABELS, MUSCLE_GROUPS, MUSCLE_GROUP_LABELS } from '../lib/exerciseLabels'
import { Sheet } from '../components/Sheet'
import { ExerciseForm } from '../components/ExerciseForm'
import { FilterSelect } from '../components/FilterSelect'
import { useConfirm } from '../hooks/useConfirm'
import { archiveExercise, findRoutinesUsingExercise, restoreExercise } from '../db/db'
import { staggerContainer, staggerItem, listItemExit } from '../lib/motion'
import type { Exercise, MuscleGroup } from '../types/exercise'

const MUSCLE_GROUP_FILTER_OPTIONS: { value: MuscleGroup | 'todos'; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  ...MUSCLE_GROUPS,
]

export function Exercises() {
  const [search, setSearch] = useState('')
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup | 'todos'>('todos')
  const [showArchived, setShowArchived] = useState(false)
  const [formTarget, setFormTarget] = useState<'create' | Exercise | null>(null)
  const exercises = useExercises({ search, muscleGroup, includeArchived: true })
  const visible = exercises?.filter((exercise) => exercise.isArchived === showArchived)
  const confirm = useConfirm()
  const searchId = useId()

  async function handleArchive(exercise: Exercise) {
    const routines = await findRoutinesUsingExercise(exercise.id)
    if (routines.length > 0) {
      const names = routines.map((r) => r.name).join(', ')
      const confirmed = await confirm({
        title: 'Archivar ejercicio',
        message:
          `"${exercise.name}" se usa en ${routines.length} rutina${routines.length === 1 ? '' : 's'} (${names}). ` +
          'Si continúas, se archivará y se quitará de esas rutinas. ¿Continuar?',
        confirmText: 'Archivar',
      })
      if (!confirmed) return
      await archiveExercise(exercise.id, true)
    } else {
      const confirmed = await confirm({
        title: 'Archivar ejercicio',
        message: `¿Archivar "${exercise.name}"? Dejará de aparecer al crear rutinas nuevas.`,
        confirmText: 'Archivar',
      })
      if (!confirmed) return
      await archiveExercise(exercise.id, false)
    }
  }

  return (
    <div className="flex flex-col gap-4 py-6">
      <div className="flex items-center justify-between gap-3">
        <p className="font-display text-3xl">Ejercicios</p>
        <button
          type="button"
          onClick={() => setFormTarget('create')}
          className="shrink-0 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-ink transition-transform active:scale-95"
        >
          + Crear
        </button>
      </div>

      {/* Fase 33.3: filtro junto al buscador, con ancho fijo (140px, nunca se estira ni encoge)
          — el buscador ocupa el resto. Al ser el filtro de ancho fijo, `flex-wrap` lo manda a su
          propia línea de forma predecible, siempre en el mismo punto, en cuanto el buscador no
          tiene sitio de sobra (su `min-w-40`) junto a esos 140px fijos.
          Fase 35.2: el buscador lleva ahora su propio label visible ("Buscar ejercicio"), mismo
          estilo que el de "Grupo muscular" — ya no hace falta `items-end` para compensar que uno
          tuviera etiqueta y el otro no, los dos llevan la misma fila de label encima. */}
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
            className="rounded-xl border border-border bg-surface px-3 py-2.5 text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-accent"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={() => setShowArchived((prev) => !prev)}
        className="self-start text-sm font-medium text-ink-muted underline decoration-dotted underline-offset-4 hover:text-ink"
      >
        {showArchived ? '← Ver catálogo activo' : 'Ver archivados'}
      </button>

      <motion.ul variants={staggerContainer} initial="hidden" animate="show" className="flex flex-col gap-2">
        {visible?.length === 0 && (
          <p className="py-10 text-center text-sm text-ink-muted">
            {showArchived ? 'No tienes ejercicios archivados.' : 'No hay ejercicios que coincidan con tu búsqueda.'}
          </p>
        )}
        <AnimatePresence mode="popLayout">
          {visible?.map((exercise) => (
            <motion.li
              key={exercise.id}
              layout
              variants={staggerItem}
              exit={listItemExit}
              className="rounded-2xl border border-border bg-surface p-4"
            >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-medium">{exercise.name}</p>
                <p className="text-sm text-ink-muted">
                  {MUSCLE_GROUP_LABELS[exercise.muscleGroup]}
                  {exercise.isCustom && ' · Personalizado'}
                  {exercise.isArchived && ' · Archivado'}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-surface-2 px-3 py-1 text-xs font-medium text-ink-muted">
                {EXERCISE_KIND_LABELS[exercise.kind]}
              </span>
            </div>

            <div className="mt-3 flex items-center gap-2 border-t border-border pt-3">
              {exercise.isArchived ? (
                <button
                  type="button"
                  onClick={() => restoreExercise(exercise.id)}
                  className="rounded-full border border-border px-3 py-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
                >
                  Restaurar
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setFormTarget(exercise)}
                    className="rounded-full border border-border px-3 py-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleArchive(exercise)}
                    className="ml-auto rounded-full border border-border px-3 py-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
                  >
                    Archivar
                  </button>
                </>
              )}
            </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>

      <Sheet
        open={formTarget !== null}
        onClose={() => setFormTarget(null)}
        title={formTarget === 'create' ? 'Nuevo ejercicio' : 'Editar ejercicio'}
      >
        {formTarget && (
          <ExerciseForm
            exercise={formTarget === 'create' ? undefined : formTarget}
            onSaved={() => setFormTarget(null)}
          />
        )}
      </Sheet>
    </div>
  )
}
