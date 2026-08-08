/** Récord personal por ejercicio (se calcula desde las sesiones y se cachea). */
export interface PersonalRecord {
  exerciseId: string
  bestWeight?: number /** mayor peso levantado */
  bestReps?: number /** más reps en una serie */
  bestEst1RM?: number /** 1RM estimada (fórmula de Epley), solo kind 'reps' */
  bestDurationSeconds?: number /** mayor tiempo, solo kind 'time' */
  bestVolume?: number /** mayor volumen (peso × reps) en una serie */
  achievedAt: number
}
