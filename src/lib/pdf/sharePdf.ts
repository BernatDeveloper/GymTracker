/**
 * `.pdf`/`application/pdf` SÍ está en la lista de tipos "seguros" que Chromium deja compartir
 * como archivo (a diferencia de `application/json`, ver Fase 24.2): no hace falta ningún
 * apaño de extensión/MIME aquí, solo comprobar soporte antes de intentarlo.
 */
export function canSharePdf(filename: string): boolean {
  const probe = new File([], filename, { type: 'application/pdf' })
  return typeof navigator.canShare === 'function' && navigator.canShare({ files: [probe] })
}

export async function sharePdfBlob(blob: Blob, filename: string, title: string): Promise<void> {
  const file = new File([blob], filename, { type: 'application/pdf' })
  await navigator.share({ files: [file], title })
}

/**
 * Guarda el PDF en disco: usa la File System Access API donde exista, para poder elegir dónde
 * guardarlo, y cae a la descarga clásica (Blob + enlace) si no. Devuelve `false` solo si el
 * usuario canceló el diálogo de guardado explícitamente (mismo contrato que `saveJsonFile`).
 */
export async function downloadPdfBlob(blob: Blob, filename: string): Promise<boolean> {
  if (window.showSaveFilePicker) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: filename,
        types: [{ description: 'PDF', accept: { 'application/pdf': ['.pdf'] } }],
      })
      const writable = await handle.createWritable()
      await writable.write(blob)
      await writable.close()
      return true
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return false
      // Cualquier otro fallo cae a la descarga clásica de abajo.
    }
  }

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
  return true
}
