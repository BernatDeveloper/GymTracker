import type { WorkoutSession } from '../types/session'
import type { PersonalRecord } from '../types/record'
import { sessionVolume } from './workoutStats'
import { computeMaxWeeklyStreakEver } from './streaks'

export interface Achievement {
  id: string
  title: string
  description: string
  achieved: boolean
  /** Cuándo se consiguió, si se puede fechar (no todos los logros lo permiten). */
  achievedAt?: number
}

const WORKOUT_COUNT_MILESTONES = [1, 10, 25, 50, 100]
const VOLUME_MILESTONES_KG = [10_000, 50_000, 100_000]
const STREAK_MILESTONES_WEEKS = [2, 4, 8]

/**
 * Catálogo de logros (Fase 12.2, MEJORAS.md), derivado al vuelo de las sesiones y récords ya
 * guardados — sale barato de calcular a la escala de datos de una sola persona, así que no
 * hace falta cachearlo en una tabla propia.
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
      title: count === 1 ? 'Primer entreno' : `${count} entrenos`,
      description: count === 1 ? 'Completaste tu primer entreno.' : `Completaste ${count} entrenos en total.`,
      achieved,
      achievedAt: achieved ? finished[count - 1]?.endTime : undefined,
    })
  }

  const sortedRecords = [...records].sort((a, b) => a.achievedAt - b.achievedAt)
  achievements.push({
    id: 'first-pr',
    title: 'Primer récord',
    description: 'Conseguiste tu primer récord personal.',
    achieved: sortedRecords.length > 0,
    achievedAt: sortedRecords[0]?.achievedAt,
  })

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
      title: `${(milestone / 1000).toLocaleString('es-ES')} t movidas`,
      description: `Volumen acumulado de ${milestone.toLocaleString('es-ES')} kg.`,
      achieved: volumeMilestoneDates.has(milestone),
      achievedAt: volumeMilestoneDates.get(milestone),
    })
  }

  const maxStreak = computeMaxWeeklyStreakEver(sessions, weeklyGoal)
  for (const weeks of STREAK_MILESTONES_WEEKS) {
    achievements.push({
      id: `streak-${weeks}`,
      title: `Racha de ${weeks} semanas`,
      description: `Cumpliste tu objetivo semanal ${weeks} semanas seguidas.`,
      achieved: maxStreak >= weeks,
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
