/**
 * Guarda un JSON en disco (Fase 14.2, PERSISTENCIA.md): usa la File System Access API donde
 * exista, para poder elegir dónde guardarlo, y cae a la descarga clásica (Blob + enlace) si no.
 * Devuelve `false` solo si el usuario canceló el diálogo de guardado explícitamente.
 */
export async function saveJsonFile(json: string, filename: string): Promise<boolean> {
  if (window.showSaveFilePicker) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: filename,
        types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }],
      })
      const writable = await handle.createWritable()
      await writable.write(json)
      await writable.close()
      return true
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return false
      // Cualquier otro fallo (p. ej. permiso denegado a mitad) cae a la descarga clásica de abajo.
    }
  }

  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
  return true
}

function toJsonFile(json: string, filename: string): File {
  return new File([json], filename, { type: 'application/json' })
}

/** Si el navegador puede compartir el backup como archivo (hoja de compartir del móvil). */
export function canShareJsonFile(json: string, filename: string): boolean {
  return typeof navigator.canShare === 'function' && navigator.canShare({ files: [toJsonFile(json, filename)] })
}

export async function shareJsonFile(json: string, filename: string): Promise<void> {
  await navigator.share({ files: [toJsonFile(json, filename)], title: 'Copia de seguridad de GymTracker' })
}
