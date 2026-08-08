import type { WorkoutSession } from '../types/session'

export interface ProgressionSuggestion {
  suggestedWeight: number
  incrementKg: number
}

const DEFAULT_STREAK_NEEDED = 2

/**
 * Regla de progresión (Fase 11, MEJORAS.md): mira las últimas `streakNeeded` sesiones
 * terminadas que tocaron este ejercicio (no hace falta que sean consecutivas en el
 * calendario, solo las últimas veces que se hizo). Si en TODAS ellas se completaron todas
 * las series al objetivo de reps (o por encima) con el MISMO peso, sugiere subir
 * `incrementKg`. Nunca cambia nada por sí sola — solo propone.
 */
export function suggestProgression(
  sessions: WorkoutSession[],
  exerciseId: string,
  targetReps: number,
  incrementKg: number,
  streakNeeded: number = DEFAULT_STREAK_NEEDED,
): ProgressionSuggestion | null {
  const touches = sessions
    .filter((session) => session.endTime !== undefined)
    .sort((a, b) => b.date - a.date)
    .map((session) => {
      const sessionExercise = session.exercises.find((e) => e.exerciseId === exerciseId)
      const sets = sessionExercise?.sets.filter((s) => s.completed && !s.warmup) ?? []
      return sets.length > 0 ? sets : null
    })
    .filter((sets): sets is NonNullable<typeof sets> => sets !== null)
    .slice(0, streakNeeded)

  if (touches.length < streakNeeded) return null

  const weight = touches[0][0]?.weight
  if (weight == null) return null

  const streakHoldsAtSameWeight = touches.every(
    (sets) => sets[0]?.weight === weight && sets.every((s) => (s.reps ?? 0) >= targetReps),
  )
  if (!streakHoldsAtSameWeight) return null

  return { suggestedWeight: weight + incrementKg, incrementKg }
}
