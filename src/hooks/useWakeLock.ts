import { useEffect, useRef } from 'react'

/** Mantiene la pantalla encendida mientras `active` sea true (p. ej. durante el entreno). */
export function useWakeLock(active: boolean) {
  const sentinelRef = useRef<WakeLockSentinel | null>(null)

  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return

    let cancelled = false

    async function requestLock() {
      try {
        const sentinel = await navigator.wakeLock.request('screen')
        if (cancelled) {
          await sentinel.release()
          return
        }
        sentinelRef.current = sentinel
        sentinel.addEventListener('release', () => {
          sentinelRef.current = null
        })
      } catch {
        // El navegador puede denegarlo (pestaña en background, sin soporte, etc.); no es crítico.
      }
    }

    void requestLock()

    // El navegador libera el wake lock al ocultar la pestaña; hay que volver a pedirlo al volver.
    function onVisibilityChange() {
      if (document.visibilityState === 'visible' && sentinelRef.current === null) {
        void requestLock()
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisibilityChange)
      void sentinelRef.current?.release()
      sentinelRef.current = null
    }
  }, [active])
}
