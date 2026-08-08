import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useSettings } from '../hooks/useSettings'
import { useSessions } from '../hooks/useSessions'
import { useRoutines } from '../hooks/useRoutines'
import { shouldRemindBackup } from '../lib/backup'
import { IconDownload } from './icons'

/**
 * Aviso discreto y descartable de "hace tiempo que no haces copia" (Fase 14.5,
 * PERSISTENCIA.md). Se descarta en memoria (como el aviso de actualización del SW): no insiste
 * dentro de la misma visita, pero vuelve a evaluarse la próxima vez que se abra la app.
 */
export function BackupReminder() {
  const settings = useSettings()
  const sessions = useSessions()
  const routines = useRoutines()
  const [dismissed, setDismissed] = useState(false)

  if (dismissed || sessions === undefined || routines === undefined) return null
  const hasData = sessions.length > 0 || routines.length > 0
  if (!shouldRemindBackup(settings, hasData)) return null

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4">
      <IconDownload className="size-5 shrink-0 text-ink-muted" />
      <div className="flex-1">
        <p className="text-sm font-medium">Hace tiempo que no haces copia</p>
        <p className="text-xs text-ink-muted">Exporta tus datos para no perderlos si cambias de móvil.</p>
      </div>
      <Link to="/ajustes" className="shrink-0 text-sm font-semibold text-accent">
        Exportar
      </Link>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="shrink-0 text-sm text-ink-muted"
      >
        Ahora no
      </button>
    </div>
  )
}
