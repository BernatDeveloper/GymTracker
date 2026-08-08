import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'

/** Rutina reactiva por id; `undefined` mientras carga o si no existe. */
export function useRoutine(id: string | undefined) {
  return useLiveQuery(() => (id ? db.routines.get(id) : undefined), [id])
}
