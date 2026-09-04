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
  /**
   * Ejercicio unilateral, por lados (Fase 38.1, MEJORAS-12.md, p. ej. remo a una mano o zancadas):
   * la serie registra izquierda y derecha por separado (`SetLog.left`/`right`) en vez de un único
   * valor. Aplica tanto a `kind === 'reps'` como a `kind === 'time'`, y es compatible con
   * `isBodyweight` (cada lado lleva su propio lastre/asistencia sobre el mismo peso corporal).
   */
  isUnilateral: boolean
}
