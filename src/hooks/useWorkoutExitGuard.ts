import { useEffect } from 'react'
import { useBlocker } from 'react-router-dom'
import { useConfirm } from './useConfirm'

const WORKOUT_PATH = '/entreno'

/**
 * Evita salir sin querer a mitad de entreno: confirma antes de navegar fuera de /entreno
 * (React Router) y antes de cerrar/recargar la pestaña (`beforeunload`). El guardado
 * incremental ya persiste cada serie, así que esto no protege datos — protege el contexto
 * de no perder el hilo del entreno por un toque accidental.
 */
export function useWorkoutExitGuard(hasActiveSession: boolean) {
  const confirm = useConfirm()
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      hasActiveSession &&
      currentLocation.pathname === WORKOUT_PATH &&
      nextLocation.pathname !== WORKOUT_PATH,
  )

  useEffect(() => {
    if (blocker.state !== 'blocked') return
    let cancelled = false
    void confirm({
      title: 'Salir del entreno',
      message: 'Tienes un entreno en curso, ¿seguro que quieres salir?',
      confirmText: 'Salir',
      cancelText: 'Seguir entrenando',
    }).then((ok) => {
      if (cancelled) return
      if (ok) blocker.proceed()
      else blocker.reset()
    })
    return () => {
      cancelled = true
    }
  }, [blocker, confirm])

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
