import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'

/** Lista reactiva de rutinas, más recientemente editadas primero. */
export function useRoutines() {
  return useLiveQuery(() => db.routines.orderBy('updatedAt').reverse().toArray(), [])
}
