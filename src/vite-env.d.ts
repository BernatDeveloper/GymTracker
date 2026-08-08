/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/react" />

/** Versión de `package.json`, inyectada en build por `vite.config.ts` (Fase 14, PERSISTENCIA.md). */
declare const __APP_VERSION__: string

/**
 * `showSaveFilePicker` (File System Access API, Fase 14.2, PERSISTENCIA.md) no está en el lib
 * DOM de este TypeScript aunque `FileSystemFileHandle`/`FileSystemWritableFileStream` sí; solo
 * lo necesitamos para guardar el backup, así que se declara el mínimo aquí en vez de tirar de
 * un paquete de tipos completo. Opcional porque Safari/Firefox no lo implementan.
 */
interface SaveFilePickerOptions {
  suggestedName?: string
  types?: { description?: string; accept: Record<string, string[]> }[]
}

interface Window {
  showSaveFilePicker?(options?: SaveFilePickerOptions): Promise<FileSystemFileHandle>
}
