import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import type { MuscleGroup } from '../types/exercise'

interface UseExercisesOptions {
  search?: string
  muscleGroup?: MuscleGroup | 'todos'
  /** Ejercicios archivados incluidos en el resultado. Por defecto false: no se ofrecen al
   * construir rutinas. Las pantallas que ya referencian un ejercicio (rutina/sesión/PR
   * existentes) deben pasar `true` para poder resolver uno archivado sin romper la vista. */
  includeArchived?: boolean
}

/** Lista reactiva de ejercicios: se actualiza sola al crear/editar/archivar el catálogo. */
export function useExercises({ search = '', muscleGroup = 'todos', includeArchived = false }: UseExercisesOptions) {
  return useLiveQuery(async () => {
    const all = await db.exercises.orderBy('name').toArray()
    const query = search.trim().toLowerCase()
    return all.filter((exercise) => {
      if (!includeArchived && exercise.isArchived) return false
      const matchesGroup = muscleGroup === 'todos' || exercise.muscleGroup === muscleGroup
      const matchesSearch = query === '' || exercise.name.toLowerCase().includes(query)
      return matchesGroup && matchesSearch
    })
  }, [search, muscleGroup, includeArchived])
}
