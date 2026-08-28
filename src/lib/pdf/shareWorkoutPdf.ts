import { canSharePdf, downloadPdfBlob, sharePdfBlob } from './sharePdf'
import type { WorkoutPdfData } from '../../components/pdf/WorkoutPdfLayout'

export type SharePdfResult = 'shared' | 'downloaded' | 'cancelled' | 'error'

/**
 * Genera el PDF del entreno y lo comparte (hoja de compartir del móvil) o, si el navegador no
 * puede compartir archivos, lo descarga (Fase 29). Punto de entrada único usado tanto al
 * terminar un entreno (resumen) como desde un entreno pasado (historial).
 *
 * `jspdf`/`html2canvas` (y el layout que capturan) se cargan aquí con `import()` dinámico, no
 * de forma estática: son ~600 kB que la inmensa mayoría de visitas nunca necesita, y esta es una
 * PWA mobile-first — no tiene sentido que ese peso vaya en el bundle principal.
 */
export async function shareOrDownloadWorkoutPdf(data: WorkoutPdfData): Promise<SharePdfResult> {
  let blob: Blob
  let filename: string
  try {
    const { generateWorkoutPdf, workoutPdfFilename } = await import('./generateWorkoutPdf')
    filename = workoutPdfFilename(data.session.routineName, data.session.date)
    blob = await generateWorkoutPdf(data)
  } catch {
    return 'error'
  }

  if (canSharePdf(filename)) {
    try {
      await sharePdfBlob(blob, filename, `Entreno GymTracker — ${data.session.routineName}`)
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled' // hoja de compartir cerrada sin elegir
      return 'error'
    }
  }

  try {
    const saved = await downloadPdfBlob(blob, filename)
    return saved ? 'downloaded' : 'cancelled'
  } catch {
    return 'error'
  }
}
