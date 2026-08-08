import { useEffect } from 'react'
import { useBlocker } from 'react-router-dom'

const WORKOUT_PATH = '/entreno'
const CONFIRM_MESSAGE = 'Tienes un entreno en curso, ¿seguro que quieres salir?'

/**
 * Evita salir sin querer a mitad de entreno: confirma antes de navegar fuera de /entreno
 * (React Router) y antes de cerrar/recargar la pestaña (`beforeunload`). El guardado
 * incremental ya persiste cada serie, así que esto no protege datos — protege el contexto
 * de no perder el hilo del entreno por un toque accidental.
 */
export function useWorkoutExitGuard(hasActiveSession: boolean) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      hasActiveSession &&
      currentLocation.pathname === WORKOUT_PATH &&
      nextLocation.pathname !== WORKOUT_PATH,
  )

  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (window.confirm(CONFIRM_MESSAGE)) {
      blocker.proceed()
    } else {
      blocker.reset()
    }
  }, [blocker])

  useEffect(() => {
    if (!hasActiveSession) return
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [hasActiveSession])
}
