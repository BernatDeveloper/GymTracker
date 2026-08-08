import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'

export function useSession(id: string | undefined) {
  return useLiveQuery(() => (id ? db.sessions.get(id) : undefined), [id])
}
