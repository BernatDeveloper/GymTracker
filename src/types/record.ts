/** Mismas marcas que `PersonalRecord`, para un solo lado de un ejercicio unilateral (Fase 38.3). */
export interface SideRecord {
  bestWeight?: number
  bestReps?: number
  bestEst1RM?: number
  bestDurationSeconds?: number
  bestVolume?: number
}

/** Récord personal por ejercicio (se calcula desde las sesiones y se cachea). */
export interface PersonalRecord {
  exerciseId: string
  bestWeight?: number /** mayor peso levantado */
  bestReps?: number /** más reps en una serie */
  bestEst1RM?: number /** 1RM estimada (fórmula de Epley), solo kind 'reps' */
  bestDurationSeconds?: number /** mayor tiempo, solo kind 'time' */
  bestVolume?: number /** mayor volumen (peso × reps) en una serie */
  achievedAt: number
  /**
   * Ejercicios unilaterales (Fase 38.3): las marcas de arriba se quedan sin usar (nunca se
   * mezclan los dos lados en un mismo número) y se rellenan estas en su lugar, una por lado.
   */
  bestLeft?: SideRecord
  bestRight?: SideRecord
}
