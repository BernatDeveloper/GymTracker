import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useSessions } from '../hooks/useSessions'
import { formatDate, formatDurationMinutes } from '../lib/format'
import { sessionVolume, sessionDurationMinutes } from '../lib/workoutStats'
import { FilterChip } from '../components/FilterChip'
import { staggerContainer, staggerItem } from '../lib/motion'

const ALL_ROUTINES = 'todas'

/** Casi siempre `routineId`; solo cae al nombre en sesiones sin rutina asociada (caso residual del tipo). */
function routineKey(session: { routineId?: string; routineName: string }): string {
  return session.routineId ?? session.routineName
}

export function History() {
  const sessions = useSessions()
  const [routineFilter, setRoutineFilter] = useState<string>(ALL_ROUTINES)
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  const routineOptions = useMemo(() => {
    const byId = new Map<string, string>()
    for (const session of sessions ?? []) {
      const key = routineKey(session)
      if (!byId.has(key)) byId.set(key, session.routineName)
    }
    return [...byId.entries()]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, 'es'))
  }, [sessions])

  const filteredSessions = useMemo(() => {
    if (!sessions) return sessions
    // Los `<input type="date">` dan "YYYY-MM-DD" en hora local; se ancla al inicio/fin del día
    // para que el rango incluya la fecha "Hasta" completa, no solo su medianoche.
    const fromMs = fromDate ? new Date(`${fromDate}T00:00:00`).getTime() : null
    const toMs = toDate ? new Date(`${toDate}T23:59:59.999`).getTime() : null
    return sessions.filter((session) => {
      if (routineFilter !== ALL_ROUTINES && routineKey(session) !== routineFilter) return false
      if (fromMs !== null && session.date < fromMs) return false
      if (toMs !== null && session.date > toMs) return false
      return true
    })
  }, [sessions, routineFilter, fromDate, toDate])

  const hasDateFilter = fromDate !== '' || toDate !== ''

  return (
    <div className="flex flex-col gap-4 py-6">
      <p className="font-display text-3xl">Historial</p>

      {sessions && sessions.length > 0 && (
        <div className="flex flex-col gap-3">
          {routineOptions.length > 1 && (
            <div
              role="tablist"
              aria-label="Filtrar por rutina"
              className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1"
            >
              <FilterChip active={routineFilter === ALL_ROUTINES} onClick={() => setRoutineFilter(ALL_ROUTINES)}>
                Todas
              </FilterChip>
              {routineOptions.map((routine) => (
                <FilterChip
                  key={routine.id}
                  active={routineFilter === routine.id}
                  onClick={() => setRoutineFilter(routine.id)}
                >
                  {routine.name}
                </FilterChip>
              ))}
            </div>
          )}

          {/* Fase 20.1: `flex-wrap` + `min-w` (en vez de forzar los dos campos + "Limpiar" en
              una sola fila) para que nunca desborden ni queden apretados en móviles estrechos;
              si no caben los dos campos de fecha, el segundo pasa a su propia línea. */}
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-end gap-2">
              <label className="flex min-w-36 flex-1 flex-col gap-1">
                <span className="text-xs text-ink-muted">Desde</span>
                <input
                  type="date"
                  value={fromDate}
                  max={toDate || undefined}
                  onChange={(event) => setFromDate(event.target.value)}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-accent"
                />
              </label>
              <label className="flex min-w-36 flex-1 flex-col gap-1">
                <span className="text-xs text-ink-muted">Hasta</span>
                <input
                  type="date"
                  value={toDate}
                  min={fromDate || undefined}
                  onChange={(event) => setToDate(event.target.value)}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-accent"
                />
              </label>
            </div>
            {hasDateFilter && (
              <button
                type="button"
                onClick={() => {
                  setFromDate('')
                  setToDate('')
                }}
                className="self-start text-sm text-ink-muted underline decoration-dotted underline-offset-4 hover:text-ink"
              >
                Limpiar filtro de fechas
              </button>
            )}
          </div>
        </div>
      )}

      {sessions?.length === 0 && (
        <p className="py-16 text-center text-sm text-ink-muted">
          Todavía no has completado ningún entreno. Empieza uno desde Rutinas.
        </p>
      )}

      {sessions && sessions.length > 0 && filteredSessions?.length === 0 && (
        <p className="py-16 text-center text-sm text-ink-muted">Ningún entreno coincide con el filtro.</p>
      )}

      <motion.ul
        key={routineFilter + fromDate + toDate}
        variants={staggerContainer}
        initial="hidden"
        animate="show"
        className="flex flex-col gap-3"
      >
        {filteredSessions?.map((session) => {
          const minutes = sessionDurationMinutes(session)
          return (
            <motion.li key={session.id} variants={staggerItem}>
              <Link
                to={`/historial/${session.id}`}
                className="block rounded-2xl border border-border bg-surface p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-2xl">{session.routineName}</p>
                  <p className="shrink-0 text-sm text-ink-muted">{formatDate(session.date)}</p>
                </div>
                <div className="mt-1 flex gap-4 text-sm text-ink-muted">
                  {minutes != null && <span>{formatDurationMinutes(minutes)}</span>}
                  <span>{sessionVolume(session).toLocaleString('es-ES')} kg de volumen</span>
                </div>
              </Link>
            </motion.li>
          )
        })}
      </motion.ul>
    </div>
  )
}
