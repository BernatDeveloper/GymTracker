import { useEffect, useId, useRef } from 'react'
import type { ConfirmOptions } from '../context/confirm-context'

interface ConfirmDialogProps {
  open: boolean
  options: ConfirmOptions | null
  onConfirm: () => void
  onCancel: () => void
}

/**
 * Diálogo de confirmación propio (Fase 17): sustituye a `window.confirm`/`alert` en toda la
 * app, con la estética de GymTracker y soporte de modo claro/oscuro. El foco inicial va al
 * botón "seguro" (cancelar), no al de confirmar, para que un Enter accidental no dispare la
 * acción — más importante aún en el tono destructivo.
 */
export function ConfirmDialog({ open, options, onConfirm, onCancel }: ConfirmDialogProps) {
  const headingId = useId()
  const messageId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    cancelRef.current?.focus()

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCancel()
        return
      }
      if (event.key !== 'Tab') return

      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>('button')
      if (!focusable || focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onCancel])

  if (!open || !options) return null

  const destructive = options.tone === 'destructive'

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <button type="button" aria-label="Cancelar" onClick={onCancel} className="absolute inset-0 bg-black/50" />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        aria-describedby={messageId}
        className="animate-dialog-in relative z-10 w-full max-w-sm rounded-3xl border border-border bg-surface p-5 shadow-2xl"
      >
        <h2 id={headingId} className="font-display text-2xl">
          {options.title}
        </h2>
        <p id={messageId} className="mt-2 text-sm text-ink-muted">
          {options.message}
        </p>

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-2xl py-3 text-base font-semibold transition-transform active:scale-[0.98] ${
              destructive ? 'bg-danger text-danger-ink' : 'bg-accent text-accent-ink'
            }`}
          >
            {options.confirmText ?? 'Confirmar'}
          </button>
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="rounded-2xl border border-border py-3 text-base font-semibold text-ink transition-colors hover:bg-surface-2"
          >
            {options.cancelText ?? 'Cancelar'}
          </button>
        </div>
      </div>
    </div>
  )
}
