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
}
