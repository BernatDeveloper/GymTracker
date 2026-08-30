import type { ReactNode } from 'react'
import { Drawer } from 'vaul'
import { IconClose } from './icons'

interface SheetProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  /**
   * Fase 36: por defecto el panel se ajusta al contenido (hasta el máximo de `85svh`). Los
   * paneles con buscador necesitan lo contrario — altura FIJA, no encogida al contenido — para
   * no desaparecer tras el teclado cuando el filtro no devuelve resultados. Con esto activado,
   * el contenido deja de hacer scroll aquí (lo hace el propio hijo, p. ej. su lista de
   * resultados) para que solo esa lista se desplace y el resto (buscador, filtro…) quede fijo.
   */
  fixedHeight?: boolean
}

/**
 * Panel modal que sube desde abajo, pensado para formularios rápidos con una mano.
 *
 * Fase 23: usa `vaul` en vez de gestionar el arrastre a mano con `touchstart/move/end`. Ese
 * enfoque manual fallaba de forma distinta según la plataforma (el arrastre no cerraba en
 * Android; la X y "Aceptar" no cerraban en iOS Safari). `vaul` usa Pointer Events y Radix
 * Dialog por debajo, así que X, arrastre, tocar fuera y Escape quedan cubiertos de forma
 * consistente en ambas plataformas por la librería en vez de reimplementarse aquí.
 *
 * Fase 35.1: `repositionInputs` (activado por defecto en vaul) escucha el `resize` del
 * `visualViewport` y le pone una altura en línea al panel para que quepa por encima del
 * teclado — es justo el "se comprime" que no queremos; lo apagamos para que el teclado se
 * superponga sin tocar la altura del panel. `max-h-[85svh]` (en vez de `vh`, que en algunos
 * navegadores sigue el viewport dinámico) fija la altura máxima al viewport PEQUEÑO/estable,
 * así no se recalcula cuando aparece el teclado. El campo enfocado sigue visible porque el
 * contenido interior ya hace scroll propio (`overflow-y-auto` más abajo) — el navegador lo
 * lleva a la vista dentro de ese scroll, sin necesidad de encoger el panel entero.
 */
export function Sheet({ open, onClose, title, children, fixedHeight = false }: SheetProps) {
  return (
    <Drawer.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
      repositionInputs={false}
    >
      <Drawer.Portal>
        {/* z-[60]: por encima del aviso de actualización/offline de UpdatePrompt (z-50, montado
            después del router en App.tsx), para que una hoja abierta nunca quede bloqueada por él. */}
        <Drawer.Overlay className="fixed inset-0 z-[60] bg-black/50" />
        <Drawer.Content
          aria-describedby={undefined}
          className={`fixed inset-x-0 bottom-0 z-[60] mx-auto flex w-full max-w-md flex-col rounded-t-3xl border-t border-border bg-surface shadow-2xl outline-none ${fixedHeight ? 'h-[85svh]' : 'max-h-[85svh]'}`}
        >
          <div className="shrink-0 pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] pt-3">
            <Drawer.Handle className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-border" />
            <div className="flex items-start justify-between gap-3 pb-4">
              <Drawer.Title className="font-display text-2xl">{title}</Drawer.Title>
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
          <div
            className={`min-h-0 flex-1 pb-[max(1.25rem,env(safe-area-inset-bottom))] pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] ${fixedHeight ? 'flex flex-col overflow-hidden' : 'overflow-y-auto'}`}
          >
            {children}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}
