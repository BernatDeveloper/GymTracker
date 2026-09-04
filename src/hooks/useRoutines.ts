import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'

/** Lista reactiva de rutinas, en el orden manual que haya elegido el usuario (Fase 37.3). */
export function useRoutines() {
  return useLiveQuery(() => db.routines.orderBy('order').toArray(), [])
}
