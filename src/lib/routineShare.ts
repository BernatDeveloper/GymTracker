import { ROUTINE_SHARE_TYPE, ROUTINE_SHARE_VERSION, type RoutineShare } from '../types/routineShare'
import type { Exercise } from '../types/exercise'

/** Comprobación superficial: ¿tiene la forma de un archivo de rutinas compartidas que sepamos leer? */
export function isValidRoutineShare(data: unknown): data is RoutineShare {
  if (typeof data !== 'object' || data === null) return false
  const candidate = data as Record<string, unknown>
  return (
    candidate.type === ROUTINE_SHARE_TYPE &&
    candidate.version === ROUTINE_SHARE_VERSION &&
    Array.isArray(candidate.routines) &&
    Array.isArray(candidate.exercises)
  )
}

/**
 * Igual que `isValidRoutineShare`, pero lanza con un mensaje claro en vez de devolver `false`
 * (Fase 30.3): la pantalla de importar necesita validar el archivo justo al elegirlo, antes de
 * construir la vista previa, no solo al confirmar — así se avisa con claridad en vez de dejar
 * elegir un archivo que luego no se puede importar.
 */
export function parseRoutineShare(data: unknown): RoutineShare {
  if (!isValidRoutineShare(data)) {
    throw new Error('El archivo no tiene el formato de unas rutinas compartidas de GymTracker.')
  }
  return data
}

const normalizeName = (name: string) => name.trim().toLowerCase()

/** Cómo resolver un ejercicio importado que coincide por nombre con uno que ya existe. */
export type ExerciseImportResolution = 'reuse' | 'copy'

export interface ExerciseImportPlanItem {
  /** El ejercicio tal cual viene en el archivo (id original del emisor). */
  imported: Exercise
  /** Ejercicio del receptor con el mismo nombre, si lo hay — determina si hace falta elegir. */
  existingMatch: Exercise | undefined
}

/**
 * Compara los ejercicios del archivo contra el catálogo actual del receptor por nombre (Fase
 * 30.2): cada uno que coincida necesita que el usuario decida "reutilizar" o "copiar" antes de
 * importar; el resto se crea sin más. Si el receptor tiene más de un ejercicio con ese nombre,
 * se enlaza contra el primero (determinista, no hace falta elegir cuál de los duplicados).
 */
export function planExerciseImports(importedExercises: Exercise[], existingExercises: Exercise[]): ExerciseImportPlanItem[] {
  const existingByName = new Map<string, Exercise>()
  for (const exercise of existingExercises) {
    const key = normalizeName(exercise.name)
    if (!existingByName.has(key)) existingByName.set(key, exercise)
  }

  return importedExercises.map((imported) => ({
    imported,
    existingMatch: existingByName.get(normalizeName(imported.name)),
  }))
}
