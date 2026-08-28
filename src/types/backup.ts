import type { Exercise } from './exercise'
import type { Routine } from './routine'
import type { WorkoutSession } from './session'
import type { PersonalRecord } from './record'
import type { BodyWeightEntry } from './bodyWeight'
import type { AchievementUnlock } from './achievementUnlock'
import type { SettingsRow } from '../db/db'

export const BACKUP_VERSION = 1

export interface Backup {
  version: typeof BACKUP_VERSION
  /**
   * Versión de esquema de Dexie (`db.verno`) con la que se generó el backup (Fase 14,
   * PERSISTENCIA.md): permite saber al importar si los datos necesitan alguna transformación.
   * Los backups de antes de esta fase no lo tienen; se tratan como `0` (ver `lib/backup.ts`).
   */
  schemaVersion?: number
  /** Versión de la app (`package.json`) en el momento de exportar; solo informativo. */
  appVersion?: string
  exportedAt: number
  exercises: Exercise[]
  routines: Routine[]
  sessions: WorkoutSession[]
  records: PersonalRecord[]
  settings: SettingsRow[]
  /** Opcional: los backups de antes de la Fase 25.1 no tienen historial de peso corporal. */
  bodyWeights?: BodyWeightEntry[]
  /** Opcional: los backups de antes de la Fase 28.2 no tienen logros desbloqueados guardados. */
  achievementUnlocks?: AchievementUnlock[]
}
