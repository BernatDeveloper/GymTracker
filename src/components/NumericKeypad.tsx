interface NumericKeypadProps {
  value: string
  onChange: (value: string) => void
  allowDecimal: boolean
}

const ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
]

const MAX_DIGITS = 5

/** Teclado numérico propio, en pantalla: evita el teclado nativo del móvil. */
export function NumericKeypad({ value, onChange, allowDecimal }: NumericKeypadProps) {
  function press(key: string) {
    if (key === '.') {
      if (!allowDecimal || value.includes('.')) return
      onChange(value === '' ? '0.' : `${value}.`)
      return
    }
    if (value.replace('.', '').length >= MAX_DIGITS) return
    onChange(value === '0' ? key : value + key)
  }

  function backspace() {
    onChange(value.slice(0, -1))
  }

  return (
    <div className="grid grid-cols-3 gap-2">
      {ROWS.flat().map((key) => (
        <KeypadButton key={key} onClick={() => press(key)}>
          {key}
        </KeypadButton>
      ))}
      <KeypadButton onClick={() => press('.')} disabled={!allowDecimal} muted>
        .
      </KeypadButton>
      <KeypadButton onClick={() => press('0')}>0</KeypadButton>
      <KeypadButton onClick={backspace} muted ariaLabel="Borrar">
        ⌫
      </KeypadButton>
    </div>
  )
}

function KeypadButton({
  children,
  onClick,
  disabled,
  muted,
  ariaLabel,
}: {
  children: string
  onClick: () => void
  disabled?: boolean
  muted?: boolean
  ariaLabel?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`rounded-2xl bg-surface-2 py-4 font-display text-3xl tabular-nums transition-colors active:bg-border disabled:opacity-30 ${
        muted ? 'text-ink-muted' : 'text-ink'
      }`}
    >
      {children}
    </button>
  )
}
