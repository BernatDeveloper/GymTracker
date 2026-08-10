import type { Variants } from 'framer-motion'

/**
 * Aparición escalonada de cards al entrar en una pantalla (Fase 21.3): breve y sutil a
 * propósito, no un efecto vistoso. `MotionConfig reducedMotion="user"` (en `App.tsx`) ya hace
 * que esto se desactive solo si el usuario tiene activado "reducir movimiento".
 */
export const staggerContainer: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05 } },
}

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.2, ease: 'easeOut' } },
}

/** Salida al eliminar un elemento de una lista (Fase 21.2): fade + slide breve, no de golpe. */
export const listItemExit = {
  opacity: 0,
  x: -24,
  transition: { duration: 0.18, ease: 'easeIn' },
} as const
