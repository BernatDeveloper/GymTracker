import { useCallback, useRef, useState, type ReactNode } from 'react'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { ConfirmContext, type ConfirmOptions } from './confirm-context'

/**
 * Provee `useConfirm()` a toda la app: una promesa que resuelve `true`/`false` según el botón
 * pulsado, respaldada por un único `<ConfirmDialog>` montado aquí. Permite pedir confirmación
 * también desde hooks que no renderizan JSX propio (p. ej. `useWorkoutExitGuard`).
 */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null)
  const resolveRef = useRef<((value: boolean) => void) | null>(null)

  const confirm = useCallback((next: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      resolveRef.current = resolve
      setOptions(next)
    })
  }, [])

  function settle(value: boolean) {
    resolveRef.current?.(value)
    resolveRef.current = null
    setOptions(null)
  }

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <ConfirmDialog
        open={options !== null}
        options={options}
        onConfirm={() => settle(true)}
        onCancel={() => settle(false)}
      />
    </ConfirmContext.Provider>
  )
}
