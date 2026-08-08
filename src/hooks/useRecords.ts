import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'

export function useRecords() {
  return useLiveQuery(() => db.records.toArray(), [])
}
