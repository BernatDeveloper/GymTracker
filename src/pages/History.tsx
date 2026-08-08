import { Link } from 'react-router-dom'
import { useSessions } from '../hooks/useSessions'
import { formatDate, formatDurationMinutes } from '../lib/format'
import { sessionVolume, sessionDurationMinutes } from '../lib/workoutStats'

export function History() {
  const sessions = useSessions()

  return (
    <div className="flex flex-col gap-4 py-6">
      <p className="font-display text-3xl">Historial</p>

      {sessions?.length === 0 && (
        <p className="py-16 text-center text-sm text-ink-muted">
          Todavía no has completado ningún entreno. Empieza uno desde Rutinas.
        </p>
      )}

      <ul className="flex flex-col gap-3">
        {sessions?.map((session) => {
          const minutes = sessionDurationMinutes(session)
          return (
            <li key={session.id}>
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
            </li>
          )
        })}
      </ul>
    </div>
  )
}
