import type { ExerciseKind } from '../types/exercise'
import type { PersonalRecord, SideRecord } from '../types/record'
import type { SetLog, SideLog, WorkoutSession } from '../types/session'
import { effectiveLoad } from './setLoad'

/** Fórmula de Epley: 1RM = peso × (1 + reps/30). */
export function estimateOneRepMax(weight: number, reps: number): number {
  return weight * (1 + reps / 30)
}

/** Inversa de Epley: peso = 1RM / (1 + reps/30) — cuánto deberías mover para N reps. */
export function estimateWeightForReps(oneRepMax: number, reps: number): number {
  return oneRepMax / (1 + reps / 30)
}

export interface RepMaxEstimate {
  reps: number
  weight: number
}

const REP_MAX_TARGETS = [1, 3, 5, 8, 10]

/**
 * Tabla de RMs estimadas (Fase 40, MEJORAS-12.md) a partir del mejor 1RM ya cacheado: cuánto
 * peso deberías mover para 1/3/5/8/10 reps, según Epley. `undefined` si todavía no hay ningún
 * 1RM del que partir (ejercicio de tiempo, o sin series con peso y reps registradas). El peso se
 * redondea a los 0.5 kg más cercanos — son estimaciones, no hace falta más precisión que la que
 * de verdad se puede cargar en una barra/mancuerna.
 */
export function computeRepMaxTable(oneRepMax: number | undefined): RepMaxEstimate[] | undefined {
  if (oneRepMax == null) return undefined
  return REP_MAX_TARGETS.map((reps) => ({
    reps,
    weight: Math.round(estimateWeightForReps(oneRepMax, reps) * 2) / 2,
  }))
}

export type RecordCandidate = Omit<PersonalRecord, 'exerciseId' | 'achievedAt'>

function maxDefined(a: number | undefined, b: number | undefined): number | undefined {
  if (a == null) return b
  if (b == null) return a
  return Math.max(a, b)
}

/**
 * Combina un valor (peso+reps, o duración) con las mejores marcas ya conocidas — de un
 * ejercicio bilateral o de UN LADO de uno unilateral (Fase 38.3), da igual: es la misma cuenta.
 * `RecordCandidate` y `SideRecord` comparten los nombres de campo a propósito para poder
 * reutilizar esto en los dos casos (ver `mergeSetIntoBest` más abajo).
 */
function mergeValueIntoBest(
  best: SideRecord,
  kind: ExerciseKind,
  weight: number | undefined,
  reps: number | undefined,
  durationSeconds: number | undefined,
): SideRecord {
  if (kind === 'time') {
    return { ...best, bestDurationSeconds: maxDefined(best.bestDurationSeconds, durationSeconds) }
  }
  if (weight == null || reps == null) return best
  const est1RM = estimateOneRepMax(weight, reps)
  const volume = weight * reps
  return {
    bestWeight: maxDefined(best.bestWeight, weight),
    bestReps: maxDefined(best.bestReps, reps),
    bestEst1RM: maxDefined(best.bestEst1RM, est1RM),
    bestVolume: maxDefined(best.bestVolume, volume),
  }
}

/** Mejores marcas de un ejercicio a partir de todas las series completadas en el historial dado. */
export function computeBestForExercise(
  sessions: WorkoutSession[],
  exerciseId: string,
  kind: ExerciseKind,
): RecordCandidate {
  let best: RecordCandidate = {}

  for (const session of sessions) {
    const sessionExercise = session.exercises.find((e) => e.exerciseId === exerciseId)
    if (!sessionExercise) continue
    for (const set of sessionExercise.sets) {
      if (!set.completed) continue
      best = mergeSetIntoBest(best, set, kind)
    }
  }

  return best
}

/**
 * Combina una serie completada con las mejores marcas ya conocidas (se queda con el máximo de
 * cada campo). Ejercicios unilaterales (Fase 38.3): si la serie trae `left`/`right`, cada lado
 * se combina POR SEPARADO contra su propio mejor histórico (`bestLeft`/`bestRight`) — nunca se
 * mezclan entre sí ni con las marcas bilaterales de arriba, para no acabar con un número
 * engañoso que junte dos lados distintos.
 */
export function mergeSetIntoBest(best: RecordCandidate, set: SetLog, kind: ExerciseKind): RecordCandidate {
  // Las series de calentamiento (Fase 11, MEJORAS.md) son deliberadamente más ligeras: nunca cuentan como récord.
  if (set.warmup) return best
  if (set.left || set.right) {
    const mergeSide = (existingSide: SideRecord | undefined, side: SideLog | undefined) =>
      side ? mergeValueIntoBest(existingSide ?? {}, kind, effectiveLoad(side), side.reps, side.durationSeconds) : existingSide
    return {
      ...best,
      bestLeft: mergeSide(best.bestLeft, set.left),
      bestRight: mergeSide(best.bestRight, set.right),
    }
  }
  return { ...best, ...mergeValueIntoBest(best, kind, effectiveLoad(set), set.reps, set.durationSeconds) }
}

/** ¿Alguno de los campos de `side` mejora los de `existingSide`? */
function sideImproved(existingSide: SideRecord | undefined, side: SideRecord | undefined): boolean {
  const fields: (keyof SideRecord)[] = ['bestWeight', 'bestReps', 'bestEst1RM', 'bestDurationSeconds', 'bestVolume']
  return fields.some((field) => {
    const value = side?.[field]
    if (value == null) return false
    const previous = existingSide?.[field]
    return previous == null || value > previous
  })
}

/** ¿Alguno de los campos de `candidate` (bilaterales o por lado) mejora el récord ya guardado? */
export function recordImproved(existing: PersonalRecord | undefined, candidate: RecordCandidate): boolean {
  return (
    sideImproved(existing, candidate) ||
    sideImproved(existing?.bestLeft, candidate.bestLeft) ||
    sideImproved(existing?.bestRight, candidate.bestRight)
  )
}

function formatSideValue(best: SideRecord | undefined): string | null {
  if (best?.bestWeight != null) return `${best.bestWeight} kg`
  if (best?.bestDurationSeconds != null) return `${best.bestDurationSeconds} s`
  return null
}

/**
 * Texto corto del récord para el resumen del entreno y el PDF (Fase 38.3): un ejercicio
 * unilateral se resume como los dos lados por separado, nunca como un único número que mezcle
 * ambos.
 */
export function formatRecordValue(record: PersonalRecord): string {
  if (record.bestLeft || record.bestRight) {
    const left = formatSideValue(record.bestLeft)
    const right = formatSideValue(record.bestRight)
    return [left && `I: ${left}`, right && `D: ${right}`].filter(Boolean).join(' · ')
  }
  return formatSideValue(record) ?? ''
}

