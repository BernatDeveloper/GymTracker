import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useActiveWorkout } from '../hooks/useActiveWorkout'
import { useSessions } from '../hooks/useSessions'
import { useRecords } from '../hooks/useRecords'
import { useRoutines } from '../hooks/useRoutines'
import { useSettings } from '../hooks/useSettings'
import { computeWeeklyStreak, countSessionsThisWeek } from '../lib/streaks'
import { computeAchievements, findLatestAchievement } from '../lib/achievements'
import { formatDate } from '../lib/format'
import { staggerContainer, staggerItem } from '../lib/motion'
import { IconTrophy } from '../components/icons'
import { BackupReminder } from '../components/BackupReminder'

export function Home() {
  const { session } = useActiveWorkout()
  const sessions = useSessions()
  const records = useRecords()
  const routines = useRoutines()
  const settings = useSettings()
  const weeklyGoal = settings.weeklyGoal ?? 3

  // Fase 28.1: los PRs se consultan en la pestaña Logros; aquí se resume el progreso de logros
  // en su lugar, para que la fila de estadísticas no se quede coja.
  const achievements = sessions && records ? computeAchievements(sessions, records, weeklyGoal) : []
  const stats = [
    { label: 'Entrenos', value: sessions?.length ?? 0 },
    { label: 'Racha', value: sessions ? computeWeeklyStreak(sessions, weeklyGoal) : 0 },
    { label: 'Logros', value: achievements.filter((a) => a.achieved).length },
  ]

  const thisWeekCount = sessions ? countSessionsThisWeek(sessions) : 0
  const weeklyProgress = Math.min(1, weeklyGoal > 0 ? thisWeekCount / weeklyGoal : 0)

  const latestAchievement = findLatestAchievement(achievements)

  return (
    // Aparición escalonada de cards al entrar en Home (Fase 21.3): breve, una vez al montar.
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="flex flex-col gap-6 py-6">
      {session ? (
        <motion.section variants={staggerItem} className="rounded-3xl border border-accent bg-surface p-6">
          <p className="text-sm font-medium text-accent">Entreno en curso</p>
          <p className="mt-1 font-display text-5xl tracking-wide">{session.routineName}</p>
          <Link
            to="/entreno"
            className="mt-4 block w-full rounded-2xl bg-accent py-3 text-center text-base font-semibold text-accent-ink transition-transform active:scale-[0.98]"
          >
            Continuar entreno
          </Link>
        </motion.section>
      ) : routines && routines.length > 0 ? (
        <motion.section variants={staggerItem} className="rounded-3xl border border-border bg-surface p-6">
          <p className="text-sm font-medium text-ink-muted">Próximo entreno</p>
          <p className="mt-1 font-display text-5xl tracking-wide">Elige una rutina</p>
          <Link
            to="/rutinas"
            className="mt-4 block w-full rounded-2xl bg-accent py-3 text-center text-base font-semibold text-accent-ink transition-transform active:scale-[0.98]"
          >
            Ver rutinas
          </Link>
        </motion.section>
      ) : (
        <motion.section variants={staggerItem} className="rounded-3xl border border-border bg-surface p-6">
          <p className="text-sm font-medium text-ink-muted">Próximo entreno</p>
          <p className="mt-1 font-display text-5xl tracking-wide">Sin rutinas todavía</p>
          <Link
            to="/rutinas/nueva"
            className="mt-4 block w-full rounded-2xl bg-accent py-3 text-center text-base font-semibold text-accent-ink transition-transform active:scale-[0.98]"
          >
            Crear una rutina
          </Link>
        </motion.section>
      )}

      <motion.section variants={staggerItem} className="grid grid-cols-3 gap-3">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-border bg-surface-2 p-4 text-center">
            <p className="font-display text-4xl tabular-nums">{stat.value}</p>
            <p className="text-xs text-ink-muted">{stat.label}</p>
          </div>
        ))}
      </motion.section>

      <motion.section variants={staggerItem} className="rounded-2xl border border-border bg-surface p-4">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-ink-muted">Objetivo semanal</p>
          <p className="text-sm font-medium tabular-nums">
            {thisWeekCount}/{weeklyGoal} entrenos
          </p>
        </div>
        <div className="mt-2 h-2 rounded-full bg-surface-2">
          <div
            className="h-2 rounded-full bg-accent transition-[width]"
            style={{ width: `${weeklyProgress * 100}%` }}
          />
        </div>
      </motion.section>

      {latestAchievement && (
        <motion.div variants={staggerItem}>
          <Link
            to="/logros"
            className="flex items-center gap-3 rounded-2xl border border-accent bg-accent/10 p-4"
          >
            <IconTrophy className="size-6 shrink-0 text-accent" />
            <div>
              <p className="text-xs font-medium text-accent">Último logro</p>
              <p className="font-medium">{latestAchievement.title}</p>
              {latestAchievement.achievedAt != null && (
                <p className="text-xs text-ink-muted">{formatDate(latestAchievement.achievedAt)}</p>
              )}
            </div>
          </Link>
        </motion.div>
      )}

      <BackupReminder />

      <motion.div variants={staggerItem}>
        <Link
          to="/ejercicios"
          className="flex items-center justify-between rounded-2xl border border-border bg-surface p-4"
        >
          <div>
            <p className="font-medium">Librería de ejercicios</p>
            <p className="text-sm text-ink-muted">Consulta el catálogo o crea uno personalizado</p>
          </div>
          <span aria-hidden="true" className="text-accent">
            →
          </span>
        </Link>
      </motion.div>
    </motion.div>
  )
}
