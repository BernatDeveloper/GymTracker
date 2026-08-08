import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'

/** La sesión de entreno sin `endTime`, si la hay. Solo puede haber una a la vez. */
export function useActiveSession() {
  return useLiveQuery(async () => {
    const all = await db.sessions.toArray()
    return all.find((session) => session.endTime === undefined)
  }, [])
}
