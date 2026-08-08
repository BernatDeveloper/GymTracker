import { useRegisterSW } from 'virtual:pwa-register/react'
import { IconDownload } from './icons'

/** Aviso discreto cuando hay una versión nueva del service worker, o cuando ya está lista offline. */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisterError(error) {
      console.error('Fallo al registrar el service worker', error)
    },
  })

  if (!needRefresh && !offlineReady) return null

  function dismiss() {
    setNeedRefresh(false)
    setOfflineReady(false)
  }

  return (
    <div
      role="status"
      className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))] right-[max(1rem,env(safe-area-inset-right))] z-50 flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 shadow-2xl"
    >
      {needRefresh ? (
        <>
          <IconDownload className="size-6 shrink-0 text-accent" />
          <div className="flex-1">
            <p className="text-sm font-medium">Hay una versión nueva</p>
            <p className="text-xs text-ink-muted">Actualiza para tener los últimos cambios.</p>
          </div>
          <button
            type="button"
            onClick={() => updateServiceWorker(true)}
            className="shrink-0 rounded-full bg-accent px-3 py-1.5 text-sm font-semibold text-accent-ink"
          >
            Actualizar
          </button>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Ahora no"
            className="shrink-0 text-sm text-ink-muted"
          >
            Ahora no
          </button>
        </>
      ) : (
        <>
          <div className="flex-1">
            <p className="text-sm font-medium">Lista para funcionar sin conexión</p>
          </div>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Cerrar aviso"
            className="shrink-0 rounded-full border border-border px-3 py-1.5 text-sm font-medium text-ink-muted"
          >
            Vale
          </button>
        </>
      )}
    </div>
  )
}
