/** Una serie registrada durante un entreno. */
export interface SetLog {
  setNumber: number
  weight?: number
  reps?: number /** solo si el ejercicio es kind === 'reps' */
  durationSeconds?: number /** solo si el ejercicio es kind === 'time' */
  restSeconds?: number /** descanso real que se tomó */
  rpe?: number /** esfuerzo percibido 1-10, opcional */
  completed: boolean
  /** Serie de calentamiento/aproximación (Fase 11, MEJORAS.md): no cuenta para volumen ni PRs. */
  warmup?: boolean
}

export interface SessionExercise {
  exerciseId: string
  order: number
  sets: SetLog[]
  /**
   * Snapshot de los objetivos en el momento de empezar el entreno (Fase 10, MEJORAS.md):
   * el plan en vivo se construye desde aquí, no desde la rutina, para poder reordenar,
   * omitir, sustituir o añadir ejercicios en la sesión sin tocar la plantilla de la rutina.
   * Opcionales por compatibilidad con sesiones creadas antes de la Fase 10 (no se migran:
   * son campos aditivos que no rompen nada si faltan, ver CHANGELOG en db.ts).
   */
  targetSets?: number
  targetReps?: number
  targetDurationSeconds?: number
  targetWeight?: number
  restSeconds?: number
  supersetGroup?: string
  /** Se ha decidido no hacer (el resto de) este ejercicio: no genera más pasos del plan,
   * pero las series que ya se hubieran registrado se quedan en el historial. */
  skipped?: boolean
}

/** Un entreno concreto (una sesión ejecutada a partir de una rutina). */
export interface WorkoutSession {
  id: string
  routineId?: string
  routineName: string
  date: number
  startTime: number
  endTime?: number
  exercises: SessionExercise[]
  notes?: string
  /** exerciseId de los récords batidos al recalcular al finalizar (Fase 12.1, MEJORAS.md). */
  prExerciseIds?: string[]
}
