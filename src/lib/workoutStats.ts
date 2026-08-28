import type { Exercise, ExerciseKind, MuscleGroup } from '../types/exercise'
import type { SetLog, WorkoutSession } from '../types/session'
import { effectiveLoad } from './setLoad'

/**
 * Volumen total de la sesión: suma de peso × reps de cada serie completada (solo kind reps).
 * Las series de calentamiento (Fase 11, MEJORAS.md) no cuentan. Para ejercicios de peso
 * corporal (Fase 25.2), "peso" es la carga real (`effectiveLoad`: peso corporal + extra).
 */
export function sessionVolume(session: WorkoutSession): number {
  let total = 0
  for (const exercise of session.exercises) {
    for (const set of exercise.sets) {
      const weight = effectiveLoad(set)
      if (set.completed && !set.warmup && weight != null && set.reps != null) {
        total += weight * set.reps
      }
    }
  }
  return total
}

export function sessionDurationMinutes(session: WorkoutSession): number | null {
  if (!session.endTime) return null
  return Math.max(0, Math.round((session.endTime - session.startTime) / 60000))
}

export interface ExerciseSessionPoint {
  sessionId: string
  date: number
  maxWeight?: number
  volume?: number
  bestDurationSeconds?: number
}

/** Evolución de un ejercicio a lo largo de las sesiones pasadas, ordenada cronológicamente. */
export function computeExerciseHistory(sessions: WorkoutSession[], exerciseId: string): ExerciseSessionPoint[] {
  const points: ExerciseSessionPoint[] = []

  for (const session of sessions) {
    const sessionExercise = session.exercises.find((e) => e.exerciseId === exerciseId)
    const completedSets = sessionExercise?.sets.filter((s) => s.completed && !s.warmup) ?? []
    if (completedSets.length === 0) continue

    const weights = completedSets.map((s) => effectiveLoad(s)).filter((w): w is number => w != null)
    const durations = completedSets.map((s) => s.durationSeconds).filter((d): d is number => d != null)
    const volume = completedSets.reduce((sum, s) => sum + (effectiveLoad(s) ?? 0) * (s.reps ?? 0), 0)

    points.push({
      sessionId: session.id,
      date: session.date,
      maxWeight: weights.length ? Math.max(...weights) : undefined,
      volume: volume > 0 ? volume : undefined,
      bestDurationSeconds: durations.length ? Math.max(...durations) : undefined,
    })
  }

  return points.sort((a, b) => a.date - b.date)
}

/** Volumen de la sesión desglosado por grupo muscular, de mayor a menor. */
export function volumeByMuscleGroup(
  session: WorkoutSession,
  exercisesById: Map<string, Exercise>,
): { muscleGroup: MuscleGroup; volume: number }[] {
  const totals = new Map<MuscleGroup, number>()

  for (const exercise of session.exercises) {
    const catalogExercise = exercisesById.get(exercise.exerciseId)
    if (!catalogExercise) continue

    let exerciseVolume = 0
    for (const set of exercise.sets) {
      const weight = effectiveLoad(set)
      if (set.completed && !set.warmup && weight != null && set.reps != null) {
        exerciseVolume += weight * set.reps
      }
    }
    if (exerciseVolume > 0) {
      totals.set(catalogExercise.muscleGroup, (totals.get(catalogExercise.muscleGroup) ?? 0) + exerciseVolume)
    }
  }

  return [...totals.entries()]
    .map(([muscleGroup, volume]) => ({ muscleGroup, volume }))
    .sort((a, b) => b.volume - a.volume)
}

/** Descanso medio (segundos) entre las series de la sesión que registraron descanso real. */
export function averageRestSeconds(session: WorkoutSession): number | null {
  const restValues = session.exercises.flatMap((exercise) =>
    exercise.sets.filter((set) => set.restSeconds != null).map((set) => set.restSeconds as number),
  )
  if (restValues.length === 0) return null
  return Math.round(restValues.reduce((sum, value) => sum + value, 0) / restValues.length)
}

function maxWeightLifted(sets: SetLog[]): number | undefined {
  const weights = sets
    .filter((set) => set.completed && !set.warmup)
    .map((set) => effectiveLoad(set))
    .filter((weight): weight is number => weight != null)
  return weights.length ? Math.max(...weights) : undefined
}

export interface SessionComparison {
  previousSession: WorkoutSession
  volumeDelta: number
  durationDeltaMinutes: number | null
  /** Ejercicios en los que se ha levantado más peso que la vez anterior. */
  weightIncreases: { exerciseId: string; from: number; to: number }[]
}

/**
 * Compara esta sesión con la anterior terminada de la MISMA rutina (Fase 12.1, MEJORAS.md).
 * `null` si es la primera vez que se hace esta rutina (o no viene de ninguna rutina).
 */
export function compareToPreviousSession(session: WorkoutSession, allSessions: WorkoutSession[]): SessionComparison | null {
  if (!session.routineId) return null

  const previousSession = allSessions
    .filter(
      (candidate) =>
        candidate.id !== session.id &&
        candidate.endTime !== undefined &&
        candidate.routineId === session.routineId &&
        candidate.date < session.date,
    )
    .sort((a, b) => b.date - a.date)[0]
  if (!previousSession) return null

  const currentMinutes = sessionDurationMinutes(session)
  const previousMinutes = sessionDurationMinutes(previousSession)

  const weightIncreases: SessionComparison['weightIncreases'] = []
  for (const exercise of session.exercises) {
    const currentMax = maxWeightLifted(exercise.sets)
    if (currentMax == null) continue
    const previousExercise = previousSession.exercises.find((e) => e.exerciseId === exercise.exerciseId)
    const previousMax = previousExercise ? maxWeightLifted(previousExercise.sets) : undefined
    if (previousMax != null && currentMax > previousMax) {
      weightIncreases.push({ exerciseId: exercise.exerciseId, from: previousMax, to: currentMax })
    }
  }

  return {
    previousSession,
    volumeDelta: sessionVolume(session) - sessionVolume(previousSession),
    durationDeltaMinutes:
      currentMinutes != null && previousMinutes != null ? currentMinutes - previousMinutes : null,
    weightIncreases,
  }
}

export function describeSet(set: SetLog, kind: ExerciseKind): string {
  if (kind === 'time') {
    return set.durationSeconds != null ? `${set.durationSeconds} s` : '—'
  }
  const loadValue = effectiveLoad(set)
  const weight = loadValue != null ? `${loadValue} kg` : null
  const reps = set.reps != null ? `${set.reps} reps` : null
  return [weight, reps].filter(Boolean).join(' × ') || '—'
}
