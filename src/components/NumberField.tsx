import { useState } from 'react'
import { Sheet } from './Sheet'
import { NumericKeypad } from './NumericKeypad'

interface NumberFieldProps {
  label: string
  value: number | undefined
  onChange: (value: number | undefined) => void
  /** Incrementos disponibles para los botones ±. El primero es el que se usa por defecto. */
  stepOptions: number[]
  allowDecimal?: boolean
  min?: number
  suffix?: string
}

function round(value: number, decimals: number) {
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}

/**
 * Entrada numérica pensada para el gimnasio: botones grandes, sin teclado nativo. Un tap en el
 * valor abre un teclado propio (NumericKeypad); los botones ± dan un ajuste rápido de un toque.
 */
export function NumberField({ label, value, onChange, stepOptions, allowDecimal = false, min = 0, suffix }: NumberFieldProps) {
  const [activeStep, setActiveStep] = useState(stepOptions[0])
  const [keypadOpen, setKeypadOpen] = useState(false)
  const [draft, setDraft] = useState('')

  function openKeypad() {
    // Siempre arranca en blanco: es el modo "teclear un valor exacto", no una edición del
    // número ya puesto (para eso están los botones ±); precargarlo obligaría a borrar antes.
    setDraft('')
    setKeypadOpen(true)
  }

  function confirmKeypad() {
    // Vacío = no se ha tecleado nada nuevo: se cierra sin tocar el valor que ya hubiera
    // (si no, un "Listo" sin querer con el teclado en blanco borraría el dato).
    if (draft !== '' && draft !== '.') {
      const parsed = Number(draft)
      if (!Number.isNaN(parsed)) onChange(Math.max(min, parsed))
    }
    setKeypadOpen(false)
  }

  function adjust(delta: number) {
    const next = round(Math.max(min, (value ?? 0) + delta), allowDecimal ? 2 : 0)
    onChange(next)
  }

  return (
    // `min-w-0` (aquí y en el botón del valor): este componente vive en una grid de 2 columnas
    // en el entreno (Peso/Reps) y, sin él, el ancho fijo del valor + los botones ± desbordaba la
    // card en móviles estrechos (el − quedaba cortado/solapado). Con `flex-1 min-w-0` el valor
    // se encoge para ceder sitio a los botones ± en vez de forzar overflow.
    <div className="flex min-w-0 flex-col items-center gap-2 rounded-2xl bg-surface-2 p-2.5">
      <span className="text-xs font-medium text-ink-muted">{label}</span>

      <div className="flex w-full items-center gap-1.5">
        <StepButton onClick={() => adjust(-activeStep)} ariaLabel={`Restar ${activeStep}`}>
          −
        </StepButton>
        <button
          type="button"
          onClick={openKeypad}
          aria-label={`Teclear ${label}`}
          className="min-w-0 flex-1 rounded-xl bg-canvas px-1 py-1 text-center font-display text-3xl tabular-nums text-ink"
        >
          {value ?? '–'}
        </button>
        <StepButton onClick={() => adjust(activeStep)} ariaLabel={`Sumar ${activeStep}`}>
          +
        </StepButton>
      </div>

      {suffix && <span className="-mt-1 text-xs text-ink-muted">{suffix}</span>}

      {stepOptions.length > 1 && (
        <div className="flex flex-wrap justify-center gap-1">
          {stepOptions.map((step) => (
            <button
              key={step}
              type="button"
              onClick={() => setActiveStep(step)}
              className={`rounded-full border px-2 py-0.5 text-xs font-medium transition-colors ${
                activeStep === step ? 'border-accent bg-accent text-accent-ink' : 'border-border text-ink-muted'
              }`}
            >
              ±{step}
            </button>
          ))}
        </div>
      )}

      <Sheet open={keypadOpen} onClose={() => setKeypadOpen(false)} title={label}>
        <div className="flex flex-col gap-4">
          <p className="text-center font-display text-6xl tabular-nums">{draft || '0'}</p>
          <NumericKeypad value={draft} onChange={setDraft} allowDecimal={allowDecimal} />
          <button
            type="button"
            onClick={confirmKeypad}
            className="rounded-2xl bg-accent py-3 text-base font-semibold text-accent-ink transition-transform active:scale-[0.98]"
          >
            Listo
          </button>
        </div>
      </Sheet>
    </div>
  )
}

function StepButton({
  children,
  onClick,
  ariaLabel,
}: {
  children: string
  onClick: () => void
  ariaLabel: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border text-lg font-semibold text-ink transition-colors hover:bg-surface active:scale-95"
    >
      {children}
    </button>
  )
}
