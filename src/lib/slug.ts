// Rango Unicode de las marcas diacríticas combinadas (U+0300–U+036F) que `normalize('NFD')`
// separa de la letra base — construido por código de carácter para no depender de escribir un
// escape \u literal en el fuente.
const COMBINING_DIACRITICS = new RegExp(
  String.fromCharCode(0x5b, 0x5c, 0x75, 0x30, 0x33, 0x30, 0x30, 0x2d, 0x5c, 0x75, 0x30, 0x33, 0x36, 0x66, 0x5d),
  'g',
)

/** "Día Push — Pierna/Glúteo" -> "dia-push-pierna-gluteo", para nombres de archivo. */
export function slugify(text: string, fallback: string = 'gymtracker'): string {
  return (
    text
      .toLowerCase()
      .normalize('NFD')
      .replace(COMBINING_DIACRITICS, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || fallback
  )
}
