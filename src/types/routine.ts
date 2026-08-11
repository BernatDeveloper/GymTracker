/** Un ejercicio dentro de una rutina, con sus objetivos. */
export interface RoutineExercise {
  exerciseId: string
  order: number
  /**
   * Identidad estable para el editor (Fase 21.1): `order`/el índice cambian al reordenar, así
   * que no sirven como `key` de React ni como identidad de arrastre de Framer Motion — con
   * ellos como `key`, un reordenamiento remonta el componente en vez de animarlo. Puramente de
   * UI; no lo usa ninguna otra parte de la app (el entreno copia campos concretos, no este).
   */
  localId?: string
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
