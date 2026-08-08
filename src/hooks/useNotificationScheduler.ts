import { useEffect, useRef } from 'react'
import { useSettings } from './useSettings'
import { useSessions } from './useSessions'
import { checkScheduledNotifications } from '../lib/notifications'

const CHECK_INTERVAL_MS = 5 * 60 * 1000

/**
 * Comprueba periódicamente (y al volver a primer plano) si toca avisar de un recordatorio de
 * entreno o de una racha en riesgo (Fase 13.2/13.3, MEJORAS.md). Vive en la raíz de la app.
 */
export function useNotificationScheduler() {
  const settings = useSettings()
  const sessions = useSessions()

  // `settings` es un objeto nuevo en cada render (useSettings() lo reconstruye siempre) y
  // `sessions` cambia de referencia con cada entreno: si entraran en las deps del efecto, el
  // intervalo se reiniciaría constantemente. En su lugar, el efecto se monta una sola vez y lee
  // siempre el valor más reciente a través de esta ref.
  const latest = useRef({ settings, sessions })
  latest.current = { settings, sessions }

  useEffect(() => {
    function check() {
      checkScheduledNotifications(latest.current.settings, latest.current.sessions ?? [])
    }
    check()
    const interval = setInterval(check, CHECK_INTERVAL_MS)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
}
