export function formatDate(timestamp: number): string {
  return new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }).format(timestamp)
}

export function formatDateShort(timestamp: number): string {
  return new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' }).format(timestamp)
}

export function formatDurationMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`
}

/** Bytes legibles ("120 MB", "3.4 GB"), para el uso/cuota de `navigator.storage.estimate()`. */
export function formatBytes(bytes: number | undefined): string {
  if (bytes === undefined) return '—'
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let value = bytes / 1024
  let unitIndex = 0
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024
    unitIndex++
  }
  return `${value.toFixed(1)} ${units[unitIndex]}`
}

/** "Hoy", "hace N días" o "Nunca", para mostrar cuándo fue la última copia de seguridad. */
export function formatRelativeDays(timestamp: number | undefined, now: number = Date.now()): string {
  if (timestamp === undefined) return 'Nunca'
  const days = Math.floor((now - timestamp) / (24 * 60 * 60 * 1000))
  if (days <= 0) return 'Hoy'
  if (days === 1) return 'Ayer'
  return `Hace ${days} días`
}
