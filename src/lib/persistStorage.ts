export interface StorageStatus {
  /** Si el navegador expone la Storage API en absoluto. */
  supported: boolean
  persisted: boolean
  usageBytes?: number
  quotaBytes?: number
}

/** Pide almacenamiento persistente para que el navegador no borre los datos bajo presión de espacio. */
export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false
  const alreadyPersisted = await navigator.storage.persisted()
  if (alreadyPersisted) return true
  return navigator.storage.persist()
}

/**
 * Estado actual de la protección y el uso de espacio, para la sección "Seguridad de datos" de
 * Ajustes (Fase 14.1, PERSISTENCIA.md). Solo protege del borrado automático por presión de
 * espacio: no protege de que el usuario limpie los datos del navegador o desinstale la app, por
 * eso el backup (14.2-14.4) sigue siendo necesario y se explica así en la UI.
 */
export async function getStorageStatus(): Promise<StorageStatus> {
  if (!navigator.storage?.persist) return { supported: false, persisted: false }
  const [persisted, estimate] = await Promise.all([
    navigator.storage.persisted(),
    navigator.storage.estimate?.() ?? Promise.resolve(undefined),
  ])
  return { supported: true, persisted, usageBytes: estimate?.usage, quotaBytes: estimate?.quota }
}
