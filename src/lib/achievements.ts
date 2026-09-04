import type { WorkoutSession } from '../types/session'
import type { PersonalRecord } from '../types/record'
import { sessionVolume } from './workoutStats'
import { computeMaxWeeklyStreakEver, countWeeksMeetingGoal, dateOfNthGoalMet } from './streaks'

export type AchievementFamily = 'entrenos' | 'constancia' | 'volumen' | 'records' | 'peso-corporal' | 'variedad'

export interface Achievement {
  id: string
  family: AchievementFamily
  title: string
  description: string
  achieved: boolean
  /** Cuándo se consiguió, si se puede fechar (no todos los logros lo permiten). */
  achievedAt?: number
  /** Progreso hacia el logro, cuando tiene sentido mostrarlo (p. ej. "7/10 entrenos"). */
  progress?: { current: number; target: number }
}

const WORKOUT_COUNT_MILESTONES = [1, 10, 25, 50, 100, 250]
const VOLUME_MILESTONES_KG = [10_000, 50_000, 100_000, 250_000]
const STREAK_MILESTONES_WEEKS = [2, 4, 8, 12]
const PR_COUNT_MILESTONES = [5, 10, 25, 50]
const GOAL_MET_MILESTONES = [5, 10, 25]
/** Fase 37.2: variedad de ejercicios distintos entrenados (al menos una serie completada). */
const DISTINCT_EXERCISE_MILESTONES = [5, 15, 30]

/**
 * Catálogo de logros (Fase 12.2, MEJORAS.md; ampliado en la Fase 28.2), derivado al vuelo de
 * las sesiones, récords y ajustes ya guardados — sale barato de calcular a la escala de datos de
 * una sola persona, así que no hace falta cachearlo en una tabla propia. Lo que sí se cachea
 * (`db.achievementUnlocks`, Fase 28.2) es SOLO la fecha del primer momento en que cada uno se
 * detectó conseguido, para poder avisar de los recién desbloqueados sin repetir el aviso cada
 * vez que se recalcula esta lista.
 */
export function computeAchievements(
  sessions: WorkoutSession[],
  records: PersonalRecord[],
  weeklyGoal: number,
): Achievement[] {
  const finished = sessions.filter((s) => s.endTime !== undefined).sort((a, b) => a.date - b.date)
  const achievements: Achievement[] = []

  for (const count of WORKOUT_COUNT_MILESTONES) {
    const achieved = finished.length >= count
    achievements.push({
      id: `workouts-${count}`,
      family: 'entrenos',
      title: count === 1 ? 'Primer entreno' : `${count} entrenos`,
      description: count === 1 ? 'Completaste tu primer entreno.' : `Completaste ${count} entrenos en total.`,
      achieved,
      achievedAt: achieved ? finished[count - 1]?.endTime : undefined,
      progress: { current: finished.length, target: count },
    })
  }

  const sortedRecords = [...records].sort((a, b) => a.achievedAt - b.achievedAt)
  achievements.push({
    id: 'first-pr',
    family: 'records',
    title: 'Primer récord',
    description: 'Conseguiste tu primer récord personal.',
    achieved: sortedRecords.length > 0,
    achievedAt: sortedRecords[0]?.achievedAt,
  })
  for (const count of PR_COUNT_MILESTONES) {
    const achieved = sortedRecords.length >= count
    achievements.push({
      id: `pr-count-${count}`,
      family: 'records',
      title: `${count} récords`,
      description: `Tienes récord personal en ${count} ejercicios distintos.`,
      achieved,
      achievedAt: achieved ? sortedRecords[count - 1]?.achievedAt : undefined,
      progress: { current: sortedRecords.length, target: count },
    })
  }

  let cumulativeVolume = 0
  const volumeMilestoneDates = new Map<number, number>()
  for (const session of finished) {
    cumulativeVolume += sessionVolume(session)
    for (const milestone of VOLUME_MILESTONES_KG) {
      if (cumulativeVolume >= milestone && !volumeMilestoneDates.has(milestone) && session.endTime) {
        volumeMilestoneDates.set(milestone, session.endTime)
      }
    }
  }
  for (const milestone of VOLUME_MILESTONES_KG) {
    achievements.push({
      id: `volume-${milestone}`,
      family: 'volumen',
      title: `${(milestone / 1000).toLocaleString('es-ES')} t movidas`,
      description: `Volumen acumulado de ${milestone.toLocaleString('es-ES')} kg.`,
      achieved: volumeMilestoneDates.has(milestone),
      achievedAt: volumeMilestoneDates.get(milestone),
      progress: { current: Math.round(cumulativeVolume), target: milestone },
    })
  }

  const maxStreak = computeMaxWeeklyStreakEver(sessions, weeklyGoal)
  for (const weeks of STREAK_MILESTONES_WEEKS) {
    achievements.push({
      id: `streak-${weeks}`,
      family: 'constancia',
      title: `Racha de ${weeks} semanas`,
      description: `Cumpliste tu objetivo semanal ${weeks} semanas seguidas.`,
      achieved: maxStreak >= weeks,
      progress: { current: maxStreak, target: weeks },
    })
  }

  const totalGoalsMet = countWeeksMeetingGoal(sessions, weeklyGoal)
  for (const count of GOAL_MET_MILESTONES) {
    achievements.push({
      id: `goal-met-${count}`,
      family: 'constancia',
      title: `Objetivo cumplido ${count} veces`,
      description: `Cumpliste tu objetivo semanal ${count} semanas en total (no hace falta que sean seguidas).`,
      achieved: totalGoalsMet >= count,
      achievedAt: totalGoalsMet >= count ? dateOfNthGoalMet(sessions, weeklyGoal, count) : undefined,
      progress: { current: totalGoalsMet, target: count },
    })
  }

  const firstBodyweightSet = finished
    .flatMap((session) => session.exercises.flatMap((exercise) => exercise.sets.map((set) => ({ session, set }))))
    .find(({ set }) => set.completed && set.bodyWeightUsed != null)
  achievements.push({
    id: 'first-bodyweight',
    family: 'peso-corporal',
    title: 'Primer ejercicio de peso corporal',
    description: 'Registraste una serie de un ejercicio que usa tu peso corporal como carga.',
    achieved: firstBodyweightSet != null,
    achievedAt: firstBodyweightSet?.session.endTime,
  })

  // Fase 37.2: variedad — cuántos ejercicios DISTINTOS se han llegado a entrenar en total, no
  // cuántas series. Fecha de cada hito = cuándo se entrenó por primera vez ese ejercicio N-ésimo
  // (orden cronológico de "primera vez"), útil para ver si el entreno se está diversificando.
  const firstTrainedAt = new Map<string, number>()
  for (const session of finished) {
    if (!session.endTime) continue
    for (const exercise of session.exercises) {
      if (firstTrainedAt.has(exercise.exerciseId)) continue
      if (exercise.sets.some((set) => set.completed)) {
        firstTrainedAt.set(exercise.exerciseId, session.endTime)
      }
    }
  }
  const distinctExerciseDates = [...firstTrainedAt.values()].sort((a, b) => a - b)
  for (const milestone of DISTINCT_EXERCISE_MILESTONES) {
    const achieved = distinctExerciseDates.length >= milestone
    achievements.push({
      id: `distinct-exercises-${milestone}`,
      family: 'variedad',
      title: `${milestone} ejercicios distintos`,
      description: `Has entrenado ${milestone} ejercicios diferentes al menos una vez.`,
      achieved,
      achievedAt: achieved ? distinctExerciseDates[milestone - 1] : undefined,
      progress: { current: distinctExerciseDates.length, target: milestone },
    })
  }

  return achievements
}

/** El logro conseguido más reciente (con fecha conocida), para el widget de la Home. */
export function findLatestAchievement(achievements: Achievement[]): Achievement | null {
  const dated = achievements.filter((a) => a.achieved && a.achievedAt != null)
  if (dated.length === 0) return null
  return dated.reduce((latest, current) => (current.achievedAt! > latest.achievedAt! ? current : latest))
}
