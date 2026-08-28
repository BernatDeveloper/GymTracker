import type { SetLog } from '../types/session'

/**
 * Carga real de una serie (Fase 25.2). Para ejercicios de peso corporal es
 * `bodyWeightUsed + extraLoad` (el peso corporal guardado en el momento de la serie, no el
 * actual, para que el histórico no cambie si el peso corporal se actualiza después); para el
 * resto es directamente `weight`. Único punto de lectura de "cuánto se levantó" para que
 * volumen, PRs y visualizaciones no tengan que saber de peso corporal por separado.
 */
export function effectiveLoad(set: SetLog): number | undefined {
  if (set.bodyWeightUsed != null) return set.bodyWeightUsed + (set.extraLoad ?? 0)
  return set.weight
}
