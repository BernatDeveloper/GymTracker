import { exportBackup, markBackupCompleted } from '../db/db'
import { saveJsonFile } from './fileExport'

export function backupFilename() {
  return `gymtracker-backup-${new Date().toISOString().slice(0, 10)}.json`
}

/**
 * Exporta el backup completo y lo descarga como JSON (Fase 14.2), marcando la copia como hecha
 * para que el recordatorio deje de avisar (Fase 14.5). Compartido por Ajustes y por el propio
 * aviso de la Home (Fase 24.1): antes el botón "Exportar" del aviso solo enlazaba a Ajustes en
 * vez de disparar la exportación ahí mismo.
 */
export async function exportBackupNow(): Promise<boolean> {
  const backup = await exportBackup()
  const json = JSON.stringify(backup, null, 2)
  const saved = await saveJsonFile(json, backupFilename())
  if (!saved) return false // el usuario canceló el diálogo de guardado
  await markBackupCompleted()
  return true
}
