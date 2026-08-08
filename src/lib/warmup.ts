export interface WarmupSuggestion {
  weight: number
  reps: number
}

/** Porcentajes del peso de trabajo para cada número de series de rampa (1 a 5). */
const RAMP_PERCENTAGES: Record<number, number[]> = {
  1: [0.5],
  2: [0.5, 0.75],
  3: [0.4, 0.6, 0.8],
  4: [0.3, 0.5, 0.7, 0.85],
  5: [0.3, 0.45, 0.6, 0.75, 0.85],
}

const MIN_RAMP_SETS = 1
const MAX_RAMP_SETS = 5
const WEIGHT_STEP_KG = 1.25

function roundToStep(value: number, step: number): number {
  return Math.round(value / step) * step
}

/**
 * Series de aproximación sugeridas antes de las series efectivas (Fase 11, MEJORAS.md): un
 * porcentaje creciente del peso de trabajo, con las mismas reps objetivo. Nunca se aplican
 * solas: quien las llama decide si mostrarlas y el usuario decide si las registra.
 */
export function computeWarmupSets(workWeight: number, workReps: number, count: number): WarmupSuggestion[] {
  const clampedCount = Math.min(MAX_RAMP_SETS, Math.max(MIN_RAMP_SETS, Math.round(count)))
  const percentages = RAMP_PERCENTAGES[clampedCount] ?? RAMP_PERCENTAGES[3]
  return percentages.map((pct) => ({
    weight: roundToStep(workWeight * pct, WEIGHT_STEP_KG),
    reps: workReps,
  }))
}
