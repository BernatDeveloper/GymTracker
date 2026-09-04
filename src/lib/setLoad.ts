/**
 * Forma mínima que necesita `effectiveLoad`: la cumplen tanto `SetLog` como `SideLog` (Fase
 * 38.2) — un solo lado de una serie unilateral se calcula exactamente igual que una serie
 * normal, solo que con sus propios `weight`/`bodyWeightUsed`/`extraLoad`.
 */
interface Loadable {
  weight?: number
  bodyWeightUsed?: number
  extraLoad?: number
}

/**
 * Carga real de una serie (o de un lado de una serie unilateral, Fase 38.2). Para ejercicios de
 * peso corporal es `bodyWeightUsed + extraLoad` (el peso corporal guardado en el momento de la
 * serie, no el actual, para que el histórico no cambie si el peso corporal se actualiza
 * después); para el resto es directamente `weight`. Único punto de lectura de "cuánto se
 * levantó" para que volumen, PRs y visualizaciones no tengan que saber de peso corporal por
 * separado.
 */
export function effectiveLoad(set: Loadable): number | undefined {
  if (set.bodyWeightUsed != null) return set.bodyWeightUsed + (set.extraLoad ?? 0)
  return set.weight
}
