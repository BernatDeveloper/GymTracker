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
  /**
   * Ejercicios de peso corporal (Fase 25.2): peso corporal usado en el momento de esta serie y
   * lastre (+) o asistencia (−) sumados a él. Se guardan aquí, no se derivan del peso corporal
   * "actual", para que el histórico (volumen, PRs) no cambie si el peso corporal se actualiza
   * después. Cuando están presentes, la carga real de la serie es `bodyWeightUsed + extraLoad`,
   * no `weight` (ver `lib/setLoad.ts`).
   */
  bodyWeightUsed?: number
  extraLoad?: number
}

export interface SessionExercise {
  exerciseId: string
  order: number
  /**
   * Identidad estable para el panel del entreno en curso (Fase 21.1): `order` se reasigna según
   * la posición en el array en cada reordenamiento, así que no sirve como identidad de arrastre
   * de Framer Motion (con `order` como `key`, el elemento se remonta en vez de animarse).
   * Opcional por compatibilidad con sesiones ya en curso creadas antes de esta fase.
   */
  localId?: string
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
  /** Logros recién desbloqueados al finalizar esta sesión (Fase 28.2), para poder celebrarlos en el resumen. */
  unlockedAchievementIds?: string[]
}
