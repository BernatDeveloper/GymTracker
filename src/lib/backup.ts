import { BACKUP_VERSION, type Backup } from '../types/backup'
import type { Exercise } from '../types/exercise'
import type { Settings } from '../types/settings'

/** Comprobación superficial: ¿tiene la forma de un backup de GymTracker que sepamos leer? */
export function isValidBackup(data: unknown): data is Backup {
  if (typeof data !== 'object' || data === null) return false
  const candidate = data as Record<string, unknown>
  return (
    candidate.version === BACKUP_VERSION &&
    Array.isArray(candidate.exercises) &&
    Array.isArray(candidate.routines) &&
    Array.isArray(candidate.sessions) &&
    Array.isArray(candidate.records) &&
    Array.isArray(candidate.settings)
  )
}

/** Backups de antes de la Fase 14 no tienen `schemaVersion`: se tratan como el más antiguo posible. */
export function getBackupSchemaVersion(backup: Backup): number {
  return backup.schemaVersion ?? 0
}

/** Un backup de un `schemaVersion` posterior al de esta app viene de una versión futura: no se puede importar con garantías. */
export function isBackupSchemaSupported(backup: Backup, currentSchemaVersion: number): boolean {
  return getBackupSchemaVersion(backup) <= currentSchemaVersion
}

/**
 * Aplica a los datos del backup los mismos valores por defecto que rellenarían las migraciones
 * de Dexie (Fase 8.1) si se abriera esa base de datos antigua directamente: un backup de antes
 * de la v6 no tiene `isArchived` en sus ejercicios, y uno de antes de la Fase 25 no tiene
 * `isBodyweight` ni la tabla `bodyWeights`. El resto de campos añadidos desde entonces son
 * opcionales y ya se rellenan solos al leer (`useSettings`, etc.), así que no hace falta
 * tocarlos aquí.
 */
export function normalizeBackupForCurrentSchema(backup: Backup): Backup {
  return {
    ...backup,
    exercises: backup.exercises.map(
      (exercise): Exercise => ({
        ...exercise,
        isArchived: exercise.isArchived ?? false,
        isBodyweight: exercise.isBodyweight ?? false,
        isUnilateral: exercise.isUnilateral ?? false,
      }),
    ),
    // Un backup de antes de la v11 (Fase 37.3) no tiene `order`: se rellena con la posición que
    // ya traía en el archivo, igual que la migración de Dexie usaba el orden implícito de antes.
    routines: backup.routines.map((routine, index) => ({ ...routine, order: routine.order ?? index })),
    bodyWeights: backup.bodyWeights ?? [],
    achievementUnlocks: backup.achievementUnlocks ?? [],
  }
}

const DAY_MS = 24 * 60 * 60 * 1000
export const DEFAULT_BACKUP_REMINDER_DAYS = 14

/**
 * Si toca mostrar el aviso discreto de "hace tiempo que no haces copia" (Fase 14.5,
 * PERSISTENCIA.md): nunca si no hay datos que proteger, siempre si nunca se ha exportado nada
 * (y ya hay datos), o si ha pasado el umbral configurado desde la última copia.
 */
export function shouldRemindBackup(settings: Settings, hasData: boolean, now: number = Date.now()): boolean {
  if (!hasData) return false
  if (settings.lastBackupAt === undefined) return true
  const thresholdDays = settings.backupReminderDays ?? DEFAULT_BACKUP_REMINDER_DAYS
  return now - settings.lastBackupAt > thresholdDays * DAY_MS
}
