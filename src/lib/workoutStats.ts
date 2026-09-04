import type { Exercise, ExerciseKind, MuscleGroup } from '../types/exercise'
import type { SetLog, SideLog, WorkoutSession } from '../types/session'
import { effectiveLoad } from './setLoad'

/** Peso × reps de un lado, o 0 si le falta alguno de los dos (Fase 38.3). */
function sideVolume(side: SideLog | undefined): number {
  if (!side) return 0
  const weight = effectiveLoad(side)
  return weight != null && side.reps != null ? weight * side.reps : 0
}

/**
 * Volumen de una serie completada (Fase 38.3): izquierda + derecha si es unilateral, o
 * peso × reps normal si no. 0 si no aplica (kind 'time', o falta peso o reps).
 */
function setVolume(set: SetLog): number {
  if (set.left || set.right) return sideVolume(set.left) + sideVolume(set.right)
  const weight = effectiveLoad(set)
  return weight != null && set.reps != null ? weight * set.reps : 0
}

/** Mayor carga levantada en una serie (Fase 38.3: el máximo entre los dos lados si es unilateral). */
function setMaxWeight(set: SetLog): number | undefined {
  if (set.left || set.right) {
    const weights = [set.left, set.right].map((side) => (side ? effectiveLoad(side) : undefined))
    const defined = weights.filter((w): w is number => w != null)
    return defined.length ? Math.max(...defined) : undefined
  }
  return effectiveLoad(set)
}

/**
 * Volumen total de la sesión: suma de peso × reps de cada serie completada (solo kind reps).
 * Las series de calentamiento (Fase 11, MEJORAS.md) no cuentan. Para ejercicios de peso
 * corporal (Fase 25.2), "peso" es la carga real (`effectiveLoad`: peso corporal + extra); para
 * ejercicios unilaterales (Fase 38.3), se suman los dos lados.
 */
export function sessionVolume(session: WorkoutSession): number {
  let total = 0
  for (const exercise of session.exercises) {
    for (const set of exercise.sets) {
      if (set.completed && !set.warmup) total += setVolume(set)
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

    const weights = completedSets.map((s) => setMaxWeight(s)).filter((w): w is number => w != null)
    const durations = completedSets
      .map((s) => (s.left || s.right ? Math.max(s.left?.durationSeconds ?? 0, s.right?.durationSeconds ?? 0) || undefined : s.durationSeconds))
      .filter((d): d is number => d != null)
    const volume = completedSets.reduce((sum, s) => sum + setVolume(s), 0)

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
      if (set.completed && !set.warmup) exerciseVolume += setVolume(set)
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
    .map((set) => setMaxWeight(set))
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

function describeSide(side: SideLog | undefined, kind: ExerciseKind): string {
  if (!side) return '—'
  if (kind === 'time') {
    return side.durationSeconds != null ? `${side.durationSeconds} s` : '—'
  }
  const loadValue = effectiveLoad(side)
  const weight = loadValue != null ? `${loadValue} kg` : null
  const reps = side.reps != null ? `${side.reps} reps` : null
  return [weight, reps].filter(Boolean).join(' × ') || '—'
}

export function describeSet(set: SetLog, kind: ExerciseKind): string {
  // Fase 38.3: los dos lados de un ejercicio unilateral nunca se resumen juntos en un solo
  // número — se listan por separado, aunque uno de los dos falte.
  if (set.left || set.right) {
    return `I: ${describeSide(set.left, kind)} · D: ${describeSide(set.right, kind)}`
  }
  return describeSide(set, kind)
}

/**
 * La serie de referencia de "la vez anterior" para este ejercicio (Fase 39, MEJORAS-12.md):
 * busca hacia atrás en el historial (sesiones terminadas, sin contar la actual) la sesión más
 * reciente que tocara este ejercicio, y dentro de ella la serie con el MISMO número que la que
 * se va a hacer ahora — si esa sesión tuvo menos series, cae a la última que sí registrara. Así
 * "serie 2" se compara con "serie 2" de la vez anterior siempre que se pueda, que es más
 * accionable que un resumen agregado de toda la sesión.
 */
export function findPreviousSet(
  sessions: WorkoutSession[],
  exerciseId: string,
  currentSessionId: string,
  setNumber: number,
): SetLog | undefined {
  const previousSessions = sessions
    .filter((s) => s.id !== currentSessionId && s.endTime !== undefined)
    .sort((a, b) => b.date - a.date)

  for (const session of previousSessions) {
    const sessionExercise = session.exercises.find((e) => e.exerciseId === exerciseId)
    if (!sessionExercise) continue
    const completedSets = sessionExercise.sets.filter((s) => s.completed && !s.warmup)
    if (completedSets.length === 0) continue
    return completedSets.find((s) => s.setNumber === setNumber) ?? completedSets[completedSets.length - 1]
  }
  return undefined
}
