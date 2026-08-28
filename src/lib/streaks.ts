import type { WorkoutSession } from '../types/session'

const MS_PER_WEEK = 7 * 24 * 60 * 60 * 1000

/** Timestamp del lunes (00:00 hora local) de la semana a la que pertenece `date`. */
export function computeWeekStart(date: number): number {
  const d = new Date(date)
  const isoDayIndex = (d.getDay() + 6) % 7 // 0 = lunes … 6 = domingo
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - isoDayIndex)
  return d.getTime()
}

/** Nº de entrenos terminados por semana (clave = inicio de semana). */
function countSessionsByWeek(sessions: WorkoutSession[]): Map<number, number> {
  const counts = new Map<number, number>()
  for (const session of sessions) {
    if (session.endTime === undefined) continue
    const weekStart = computeWeekStart(session.date)
    counts.set(weekStart, (counts.get(weekStart) ?? 0) + 1)
  }
  return counts
}

export function countSessionsThisWeek(sessions: WorkoutSession[], now: number = Date.now()): number {
  const counts = countSessionsByWeek(sessions)
  return counts.get(computeWeekStart(now)) ?? 0
}

/**
 * Nº total de semanas (no necesariamente consecutivas) en las que se cumplió `weeklyGoal`, en
 * todo el historial (Fase 28.2: familia de logros "cumplir el objetivo semanal N veces"). A
 * diferencia de `computeWeeklyStreak`, no se rompe con una semana floja: solo cuenta.
 */
export function countWeeksMeetingGoal(sessions: WorkoutSession[], weeklyGoal: number): number {
  if (weeklyGoal <= 0) return 0
  const counts = countSessionsByWeek(sessions)
  let met = 0
  for (const count of counts.values()) {
    if (count >= weeklyGoal) met++
  }
  return met
}

/**
 * Fecha (fin de la última sesión) de la semana en la que se cumplió el objetivo por N-ésima vez,
 * en orden cronológico — para poder fechar el logro correspondiente (Fase 28.2). `undefined` si
 * no se ha llegado a esa vez todavía.
 */
export function dateOfNthGoalMet(sessions: WorkoutSession[], weeklyGoal: number, n: number): number | undefined {
  if (weeklyGoal <= 0 || n <= 0) return undefined
  const counts = countSessionsByWeek(sessions)
  const qualifyingWeeks = [...counts.entries()]
    .filter(([, count]) => count >= weeklyGoal)
    .map(([weekStart]) => weekStart)
    .sort((a, b) => a - b)
  const nthWeekStart = qualifyingWeeks[n - 1]
  if (nthWeekStart === undefined) return undefined

  const weekEnd = nthWeekStart + MS_PER_WEEK
  const sessionsInWeek = sessions.filter(
    (s) => s.endTime !== undefined && s.date >= nthWeekStart && s.date < weekEnd,
  )
  return sessionsInWeek.length > 0 ? Math.max(...sessionsInWeek.map((s) => s.endTime!)) : undefined
}

/**
 * Racha actual, en semanas consecutivas cumpliendo `weeklyGoal` (Fase 12.2, MEJORAS.md). La
 * semana en curso no rompe la racha solo por no haber llegado aún al objetivo — si ya lo
 * cumple, cuenta; si no, simplemente se ignora y se empieza a contar desde la anterior.
 */
export function computeWeeklyStreak(sessions: WorkoutSession[], weeklyGoal: number, now: number = Date.now()): number {
  if (weeklyGoal <= 0) return 0
  const counts = countSessionsByWeek(sessions)
  if (counts.size === 0) return 0

  let weekStart = computeWeekStart(now)
  if ((counts.get(weekStart) ?? 0) < weeklyGoal) {
    weekStart -= MS_PER_WEEK
  }

  let streak = 0
  while ((counts.get(weekStart) ?? 0) >= weeklyGoal) {
    streak++
    weekStart -= MS_PER_WEEK
  }
  return streak
}

/** Días que quedan (contando hoy) hasta que termine la semana ISO en curso. */
export function daysLeftInWeek(now: number = Date.now()): number {
  const isoDayIndex = (new Date(now).getDay() + 6) % 7 // 0 = lunes … 6 = domingo
  return 7 - isoDayIndex
}

/**
 * Si el usuario está a punto de perder una racha activa (Fase 13.3, MEJORAS.md: "empujón si se
 * rompe una racha"): quedan pocos días de la semana en curso, todavía no ha llegado al objetivo,
 * y venía de al menos una semana cumpliéndolo — si nunca hubo racha, no hay nada que perder.
 */
export function isStreakAtRisk(
  sessions: WorkoutSession[],
  weeklyGoal: number,
  now: number = Date.now(),
  riskWindowDays: number = 2,
): boolean {
  if (weeklyGoal <= 0) return false
  if (countSessionsThisWeek(sessions, now) >= weeklyGoal) return false
  if (daysLeftInWeek(now) > riskWindowDays) return false
  const priorStreak = computeWeeklyStreak(sessions, weeklyGoal, computeWeekStart(now) - 1)
  return priorStreak > 0
}

/** La racha más larga que se ha llegado a tener nunca (para hitos/logros, no cambia con el tiempo). */
export function computeMaxWeeklyStreakEver(sessions: WorkoutSession[], weeklyGoal: number): number {
  if (weeklyGoal <= 0) return 0
  const counts = countSessionsByWeek(sessions)
  const weeks = [...counts.keys()].sort((a, b) => a - b)

  let maxStreak = 0
  let current = 0
  let previousWeek: number | null = null

  for (const week of weeks) {
    const meetsGoal = (counts.get(week) ?? 0) >= weeklyGoal
    if (!meetsGoal) {
      current = 0
      previousWeek = week
      continue
    }
    current = previousWeek != null && week - previousWeek === MS_PER_WEEK ? current + 1 : 1
    maxStreak = Math.max(maxStreak, current)
    previousWeek = week
  }

  return maxStreak
}
