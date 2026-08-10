import { createContext } from 'react'

export type ConfirmTone = 'normal' | 'destructive'

export interface ConfirmOptions {
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  tone?: ConfirmTone
}

export type ConfirmContextValue = (options: ConfirmOptions) => Promise<boolean>

export const ConfirmContext = createContext<ConfirmContextValue | null>(null)
