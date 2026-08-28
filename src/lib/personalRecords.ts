import type { ExerciseKind } from '../types/exercise'
import type { PersonalRecord } from '../types/record'
import type { SetLog, WorkoutSession } from '../types/session'
import { effectiveLoad } from './setLoad'

/** Fórmula de Epley: 1RM = peso × (1 + reps/30). */
export function estimateOneRepMax(weight: number, reps: number): number {
  return weight * (1 + reps / 30)
}

export type RecordCandidate = Omit<PersonalRecord, 'exerciseId' | 'achievedAt'>

function maxDefined(a: number | undefined, b: number | undefined): number | undefined {
  if (a == null) return b
  if (b == null) return a
  return Math.max(a, b)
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

/** Combina una serie completada con las mejores marcas ya conocidas (se queda con el máximo de cada campo). */
export function mergeSetIntoBest(best: RecordCandidate, set: SetLog, kind: ExerciseKind): RecordCandidate {
  // Las series de calentamiento (Fase 11, MEJORAS.md) son deliberadamente más ligeras: nunca cuentan como récord.
  if (set.warmup) return best
  if (kind === 'time') {
    return { ...best, bestDurationSeconds: maxDefined(best.bestDurationSeconds, set.durationSeconds) }
  }
  const weight = effectiveLoad(set)
  if (weight == null || set.reps == null) return best
  const est1RM = estimateOneRepMax(weight, set.reps)
  const volume = weight * set.reps
  return {
    bestWeight: maxDefined(best.bestWeight, weight),
    bestReps: maxDefined(best.bestReps, set.reps),
    bestEst1RM: maxDefined(best.bestEst1RM, est1RM),
    bestVolume: maxDefined(best.bestVolume, volume),
  }
}

/** ¿Alguno de los campos de `candidate` mejora el récord ya guardado? */
export function recordImproved(existing: PersonalRecord | undefined, candidate: RecordCandidate): boolean {
  const fields: (keyof RecordCandidate)[] = ['bestWeight', 'bestReps', 'bestEst1RM', 'bestDurationSeconds', 'bestVolume']
  return fields.some((field) => {
    const value = candidate[field]
    if (value == null) return false
    const previous = existing?.[field]
    return previous == null || value > previous
  })
}

