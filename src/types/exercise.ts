export type MuscleGroup =
  | 'pecho'
  | 'espalda'
  | 'pierna'
  | 'hombro'
  | 'biceps'
  | 'triceps'
  | 'core'
  | 'gluteo'
  | 'cardio'
  | 'otro'

export type ExerciseKind = 'reps' | 'time'

export interface Exercise {
  id: string
  name: string
  muscleGroup: MuscleGroup
  kind: ExerciseKind
  notes?: string
  isCustom: boolean
  /** Borrado lógico: no aparece al crear rutinas, pero el historial que ya lo usaba se sigue viendo bien. */
  isArchived: boolean
  /**
   * Ejercicio de peso corporal (Fase 25.2, p. ej. dominadas): la carga base es el peso corporal
   * actual, con lastre (+) o asistencia (−) opcionales. Solo aplica a `kind === 'reps'` (el
   * volumen y el 1RM estimado son conceptos de peso × reps, no de tiempo).
   */
  isBodyweight: boolean
}
