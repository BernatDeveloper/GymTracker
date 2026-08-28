import type { Routine } from './routine'
import type { Exercise } from './exercise'

/**
 * Formato de compartir rutinas (Fase 30.1): solo rutinas + los ejercicios que usan, nunca
 * historial/PRs/ajustes/peso corporal. `type` lo distingue del backup completo (Fase 14, que no
 * lleva este campo), así que un archivo del tipo equivocado se detecta antes de tocar nada.
 */
export const ROUTINE_SHARE_TYPE = 'gymtracker-routines'
export const ROUTINE_SHARE_VERSION = 1

export interface RoutineShare {
  type: typeof ROUTINE_SHARE_TYPE
  version: typeof ROUTINE_SHARE_VERSION
  exportedAt: number
  appVersion?: string
  routines: Routine[]
  exercises: Exercise[]
}
