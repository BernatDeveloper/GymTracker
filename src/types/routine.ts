/** Un ejercicio dentro de una rutina, con sus objetivos. */
export interface RoutineExercise {
  exerciseId: string
  order: number
  targetSets: number
  targetReps?: number /** solo si el ejercicio es kind === 'reps' */
  targetDurationSeconds?: number /** solo si el ejercicio es kind === 'time' */
  targetWeight?: number
  restSeconds: number
  /** Ejercicios con el mismo valor forman una superserie (encadenados, sin descanso entre ellos). */
  supersetGroup?: string
}

export interface Routine {
  id: string
  name: string
  description?: string
  exercises: RoutineExercise[]
  createdAt: number
  updatedAt: number
}
