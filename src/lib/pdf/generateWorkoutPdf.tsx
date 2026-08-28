import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { jsPDF } from 'jspdf'
import html2canvas from 'html2canvas'
import { WorkoutPdfLayout, type WorkoutPdfData } from '../../components/pdf/WorkoutPdfLayout'
import { PDF_COLORS } from './pdfPalette'

const PAGE_HEIGHT_MM = 297
const MARGIN_MM = 15
const CONTENT_WIDTH_MM = 210 - MARGIN_MM * 2
const GAP_MM = 4

/**
 * Renderiza `WorkoutPdfLayout` fuera de pantalla (nunca `display: none`: html2canvas necesita
 * que el nodo esté en el árbol de layout real para poder medirlo y capturarlo) y devuelve sus
 * bloques (`[data-pdf-block]`) ya montados, listos para capturar uno a uno.
 */
async function mountPdfLayout(data: WorkoutPdfData): Promise<{ blocks: HTMLElement[]; cleanup: () => void }> {
  const container = document.createElement('div')
  container.style.position = 'fixed'
  container.style.top = '0'
  container.style.left = '-10000px'
  container.style.zIndex = '-1'
  document.body.appendChild(container)

  const root = createRoot(container)
  flushSync(() => {
    root.render(<WorkoutPdfLayout data={data} generatedAt={Date.now()} />)
  })

  // Si las fuentes @fontsource todavía no habían terminado de cargar, esperarlas aquí: si no,
  // html2canvas capturaría con la fuente de sistema de reserva en vez de Teko/Inter.
  await document.fonts.ready

  const blocks = [...container.querySelectorAll<HTMLElement>('[data-pdf-block]')]
  return {
    blocks,
    cleanup: () => {
      root.unmount()
      container.remove()
    },
  }
}

/**
 * Genera el PDF del resumen de un entreno (Fase 29): cada bloque visual (cabecera, estadísticas,
 * volumen por grupo, PRs, comparativa, un bloque por ejercicio) se captura por separado y se va
 * colocando en el documento, saltando de página cuando el bloque no cabe entero en lo que queda
 * — así nunca se corta contenido a la mitad entre dos páginas.
 */
export async function generateWorkoutPdf(data: WorkoutPdfData): Promise<Blob> {
  const { blocks, cleanup } = await mountPdfLayout(data)

  try {
    const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
    let cursorY = MARGIN_MM
    let isFirstBlockOnPage = true

    for (const block of blocks) {
      const canvas = await html2canvas(block, { scale: 1.5, backgroundColor: PDF_COLORS.canvas })
      const widthMm = CONTENT_WIDTH_MM
      const heightMm = widthMm * (canvas.height / canvas.width)

      if (!isFirstBlockOnPage && cursorY + heightMm > PAGE_HEIGHT_MM - MARGIN_MM) {
        pdf.addPage()
        cursorY = MARGIN_MM
        isFirstBlockOnPage = true
      }

      // JPEG en vez de PNG: es contenido de interfaz (color plano + texto, no fotos), pero un PNG
      // sin pérdida de todo el bloque sale desproporcionadamente pesado para compartir por
      // WhatsApp/correo. A calidad alta el texto se sigue viendo nítido y el archivo pesa una
      // fracción — bastante más "currado para compartir" que un PDF de varios MB.
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', MARGIN_MM, cursorY, widthMm, heightMm)
      cursorY += heightMm + GAP_MM
      isFirstBlockOnPage = false
    }

    return pdf.output('blob')
  } finally {
    cleanup()
  }
}

// Rango Unicode de las marcas diacríticas combinadas (U+0300–U+036F) que `normalize('NFD')`
// separa de la letra base — construido por código de carácter para no depender de escribir un
// escape \u literal en el fuente.
const COMBINING_DIACRITICS = new RegExp(
  String.fromCharCode(0x5b, 0x5c, 0x75, 0x30, 0x33, 0x30, 0x30, 0x2d, 0x5c, 0x75, 0x30, 0x33, 0x36, 0x66, 0x5d),
  'g',
)

export function workoutPdfFilename(routineName: string, date: number): string {
  const slug =
    routineName
      .toLowerCase()
      .normalize('NFD')
      .replace(COMBINING_DIACRITICS, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'entreno'
  const isoDate = new Date(date).toISOString().slice(0, 10)
  return `gymtracker-${slug}-${isoDate}.pdf`
}
