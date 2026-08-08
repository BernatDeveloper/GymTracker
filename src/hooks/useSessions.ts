import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'

/** Entrenos terminados, más reciente primero. */
export function useSessions() {
  return useLiveQuery(async () => {
    const finished = await db.sessions.filter((session) => session.endTime !== undefined).sortBy('date')
    return finished.reverse()
  }, [])
}
