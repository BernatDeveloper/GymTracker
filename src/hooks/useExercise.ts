import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'

export function useExercise(id: string | undefined) {
  return useLiveQuery(() => (id ? db.exercises.get(id) : undefined), [id])
}
