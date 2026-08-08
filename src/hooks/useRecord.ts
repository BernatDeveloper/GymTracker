import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'

export function useRecord(exerciseId: string | undefined) {
  return useLiveQuery(() => (exerciseId ? db.records.get(exerciseId) : undefined), [exerciseId])
}
