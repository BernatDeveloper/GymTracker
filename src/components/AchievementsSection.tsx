import { useMemo } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useSessions } from '../hooks/useSessions'
import { useRecords } from '../hooks/useRecords'
import { useSettings } from '../hooks/useSettings'
import { computeAchievements, type Achievement, type AchievementFamily } from '../lib/achievements'
import { formatDate } from '../lib/format'
import { staggerContainer, staggerItem } from '../lib/motion'
import { IconCheck, IconLock } from './icons'

const FAMILY_ORDER: AchievementFamily[] = ['entrenos', 'constancia', 'records', 'volumen', 'variedad', 'peso-corporal']
const FAMILY_LABELS: Record<AchievementFamily, string> = {
  entrenos: 'Entrenos',
  constancia: 'Constancia',
  records: 'Récords',
  volumen: 'Volumen',
  variedad: 'Variedad',
  'peso-corporal': 'Peso corporal',
}

/** Sección "Logros" de la pestaña Logros (Fase 28.1/28.2): catálogo completo con estado y progreso. */
export function AchievementsSection() {
  const sessions = useSessions()
  const records = useRecords()
  const settings = useSettings()

  const achievements = useMemo(
    () => (sessions && records ? computeAchievements(sessions, records, settings.weeklyGoal ?? 3) : []),
    [sessions, records, settings.weeklyGoal],
  )

  const achievedCount = achievements.filter((a) => a.achieved).length

  return (
    <div className="flex flex-col gap-5">
      {achievements.length > 0 && (
        <p className="text-sm text-ink-muted">
          {achievedCount} de {achievements.length} logros conseguidos.
        </p>
      )}

      {FAMILY_ORDER.map((family) => {
        const items = achievements.filter((a) => a.family === family)
        if (items.length === 0) return null
        return (
          <div key={family} className="flex flex-col gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{FAMILY_LABELS[family]}</p>
            <motion.ul variants={staggerContainer} initial="hidden" animate="show" className="flex flex-col gap-2">
              <AnimatePresence mode="popLayout">
                {items.map((achievement) => (
                  <motion.li key={achievement.id} layout variants={staggerItem}>
                    <AchievementRow achievement={achievement} />
                  </motion.li>
                ))}
              </AnimatePresence>
            </motion.ul>
          </div>
        )
      })}
    </div>
  )
}

function AchievementRow({ achievement }: { achievement: Achievement }) {
  const { title, description, achieved, achievedAt, progress } = achievement

  return (
    <div className="flex items-start gap-3 rounded-2xl border border-border bg-surface p-4">
      <span
        className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full ${
          achieved ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-ink-muted'
        }`}
      >
        {achieved ? <IconCheck className="size-4" /> : <IconLock className="size-4" />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className={`font-medium ${achieved ? '' : 'text-ink-muted'}`}>{title}</p>
          {achieved && achievedAt != null && (
            <p className="shrink-0 text-xs text-ink-muted">{formatDate(achievedAt)}</p>
          )}
        </div>
        <p className="text-sm text-ink-muted">{description}</p>
        {progress && !achieved && (
          <div className="mt-2">
            <div className="h-1.5 rounded-full bg-surface-2">
              <div
                className="h-1.5 rounded-full bg-accent"
                style={{ width: `${Math.min(100, (progress.current / progress.target) * 100)}%` }}
              />
            </div>
            <p className="mt-1 text-xs tabular-nums text-ink-muted">
              {progress.current}/{progress.target}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
