import { useEffect, useState } from 'react'

/**
 * Cuenta atrás calculada a partir de un timestamp de fin (`Date.now()`), no acumulando
 * `setInterval`: sigue siendo correcta aunque se bloquee la pantalla o se cambie de app.
 */
export function useRestTimer(endsAt: number | null) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (endsAt === null) return
    setNow(Date.now())
    const interval = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(interval)
  }, [endsAt])

  const isResting = endsAt !== null && endsAt > now
  const remainingSeconds = isResting ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : 0

  return { isResting, remainingSeconds }
}
