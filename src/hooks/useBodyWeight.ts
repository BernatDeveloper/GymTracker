import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'

/**
 * Última medición de peso corporal registrada (Fase 25.1). `undefined` mientras carga o si
 * todavía no se ha registrado ninguna.
 */
export function useLatestBodyWeight() {
  return useLiveQuery(() => db.bodyWeights.orderBy('date').last(), [])
}
