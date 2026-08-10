import { useEffect, useId, useRef, useState, type ReactNode, type TouchEvent } from 'react'
import { IconClose } from './icons'

interface SheetProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}

/** Distancia (px) que hay que arrastrar hacia abajo para que el gesto cierre la hoja. */
const SWIPE_CLOSE_THRESHOLD = 80

/**
 * Panel modal que sube desde abajo, pensado para formularios rápidos con una mano.
 * Altura máxima con scroll interno y cabecera fija con botón de cerrar (Fase 16.2): con
 * listas largas (p. ej. muchos ejercicios) la hoja nunca debe crecer fuera de la pantalla.
 */
export function Sheet({ open, onClose, title, children }: SheetProps) {
  const headingId = useId()
  const [dragY, setDragY] = useState(0)
  const dragStartY = useRef<number | null>(null)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  useEffect(() => {
    if (!open) {
      dragStartY.current = null
      setDragY(0)
    }
  }, [open])

  if (!open) return null

  function onTouchStart(event: TouchEvent) {
    dragStartY.current = event.touches[0].clientY
  }

  function onTouchMove(event: TouchEvent) {
    if (dragStartY.current === null) return
    setDragY(Math.max(0, event.touches[0].clientY - dragStartY.current))
  }

  function onTouchEnd() {
    if (dragY > SWIPE_CLOSE_THRESHOLD) onClose()
    dragStartY.current = null
    setDragY(0)
  }

  return (
    // z-[60]: por encima del aviso de actualización/offline de UpdatePrompt (z-50, montado
    // después del router en App.tsx), para que una hoja abierta nunca quede bloqueada por él.
    <div className="fixed inset-0 z-[60] flex items-end justify-center">
      <button
        type="button"
        aria-label="Cerrar"
        onClick={onClose}
        className="absolute inset-0 bg-black/50"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        style={dragY ? { transform: `translateY(${dragY}px)`, transition: 'none' } : undefined}
        className="animate-sheet-in relative z-10 flex max-h-[85vh] w-full max-w-md flex-col rounded-t-3xl border-t border-border bg-surface shadow-2xl"
      >
        <div
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
          className="shrink-0 pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] pt-3"
        >
          <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-border" />
          <div className="flex items-start justify-between gap-3 pb-4">
            <h2 id={headingId} className="font-display text-2xl">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="shrink-0 rounded-full p-1.5 text-ink-muted transition-colors hover:text-ink"
            >
              <IconClose className="size-5" />
            </button>
          </div>
        </div>
        <div className="overflow-y-auto pb-[max(1.25rem,env(safe-area-inset-bottom))] pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))]">
          {children}
        </div>
      </div>
    </div>
  )
}
