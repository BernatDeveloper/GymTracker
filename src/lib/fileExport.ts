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

/**
 * Chromium solo deja compartir ficheros cuya extensión/MIME estén en su lista de tipos
 * "seguros" (imágenes, audio, vídeo, pdf y unos pocos `text/*` — `.txt`/`text/plain` sí están,
 * `.json`/`application/json` NO). Si se comparte con `application/json`, `canShare` devuelve
 * `false` en Chrome/Android (o el selector del sistema no ofrece Drive/Gmail/WhatsApp): de ahí
 * el bug de la Fase 24.2. El contenido sigue siendo el JSON del backup tal cual; solo cambia la
 * extensión/tipo del fichero que se comparte, no el que se descarga con `saveJsonFile`.
 */
function toShareableTextFile(json: string, filename: string): File {
  const shareableFilename = filename.replace(/\.json$/, '.txt')
  return new File([json], shareableFilename, { type: 'text/plain' })
}

/** Si el navegador puede compartir el backup como archivo (hoja de compartir del móvil). */
export function canShareJsonFile(json: string, filename: string): boolean {
  return (
    typeof navigator.canShare === 'function' && navigator.canShare({ files: [toShareableTextFile(json, filename)] })
  )
}

export async function shareJsonFile(
  json: string,
  filename: string,
  title: string = 'Copia de seguridad de GymTracker',
): Promise<void> {
  await navigator.share({ files: [toShareableTextFile(json, filename)], title })
}

export type ShareOrDownloadResult = 'shared' | 'downloaded' | 'cancelled' | 'error'

/**
 * Comparte el JSON o, si no se puede, lo descarga — nunca las dos cosas (Fase 31.5: en
 * escritorio el archivo se descargaba dos veces). `canShareJsonFile` se comprueba una sola vez y
 * decide una única vía; si compartir falla por algo que no sea el usuario cerrando la hoja, NO
 * se encadena una descarga de repuesto — más vale un aviso de error claro que arriesgarse a una
 * segunda acción de guardado por el mismo clic.
 */
export async function shareOrDownloadJsonFile(
  json: string,
  filename: string,
  title: string,
): Promise<ShareOrDownloadResult> {
  if (canShareJsonFile(json, filename)) {
    try {
      await shareJsonFile(json, filename, title)
      return 'shared'
    } catch (error) {
      return error instanceof DOMException && error.name === 'AbortError' ? 'cancelled' : 'error'
    }
  }

  try {
    const saved = await saveJsonFile(json, filename)
    return saved ? 'downloaded' : 'cancelled'
  } catch {
    return 'error'
  }
}
