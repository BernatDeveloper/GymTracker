import { useContext } from 'react'
import { ConfirmContext } from '../context/confirm-context'

/** `const ok = await confirm({ title, message, confirmText, tone })`, ver `ConfirmProvider`. */
export function useConfirm() {
  const ctx = useContext(ConfirmContext)
  if (!ctx) throw new Error('useConfirm debe usarse dentro de <ConfirmProvider>')
  return ctx
}
