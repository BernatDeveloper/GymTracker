import { useLiveQuery } from 'dexie-react-hooks'
import { db, DEFAULT_SETTINGS, SETTINGS_ID } from '../db/db'

/** Preferencias con valores por defecto ya aplicados (nunca `undefined`, aunque falten en disco). */
export function useSettings() {
  const row = useLiveQuery(() => db.settings.get(SETTINGS_ID), [])
  return { ...DEFAULT_SETTINGS, ...row }
}
