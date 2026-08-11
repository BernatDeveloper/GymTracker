export type Theme = 'light' | 'dark' | 'system'
export type WeightUnit = 'kg' | 'lb'

export interface Settings {
  theme: Theme
  weightUnit: WeightUnit
  /**
   * Asistencia inteligente (MEJORAS.md Fase 11), todo opcional/desactivable y con valores por
   * defecto en `DEFAULT_SETTINGS` (db.ts): quien ya tuviera ajustes guardados antes de esta
   * fase simplemente no tiene estos campos en disco, y `useSettings()` los rellena al leer.
   */
  warmupEnabled?: boolean
  /** Número de series de aproximación antes de las series efectivas (1-5). */
  warmupSets?: number
  progressionEnabled?: boolean
  /** Incremento de peso (kg) que se sugiere al detectar una racha de series completadas. */
  progressionIncrementKg?: number
  /** Objetivo semanal de entrenos (Fase 12.2, MEJORAS.md), para la racha y el widget de la Home. */
  weeklyGoal?: number
  /**
   * Notificaciones (Fase 13, MEJORAS.md). El permiso del navegador vive fuera de `Settings`
   * (en `Notification.permission`); estos campos solo controlan qué avisos quiere el usuario
   * cuando ese permiso ya está concedido.
   */
  notifyRestEnd?: boolean
  reminderEnabled?: boolean
  /** Días del recordatorio de entreno: 0 = domingo … 6 = sábado, como `Date.getDay()`. */
  reminderDays?: number[]
  /** Hora del recordatorio, formato "HH:MM" en 24h, hora local. */
  reminderTime?: string
  streakNudgeEnabled?: boolean
  /**
   * Persistencia y backup (Fase 14, PERSISTENCIA.md). `lastBackupAt` queda sin definir hasta la
   * primera exportación ("nunca se ha hecho copia"); `backupReminderDays` es el umbral (en días
   * sin copia) a partir del cual se muestra el aviso discreto.
   */
  lastBackupAt?: number
  backupReminderDays?: number
  /**
   * Cuenta atrás de preparación antes del cronómetro de un ejercicio por tiempo (Fase 22,
   * MEJORAS-3.md), en segundos. 0 = desactivada (arranca directo al pulsar "Empezar"). Máximo 10.
   */
  timePrepCountdownSeconds?: number
}
