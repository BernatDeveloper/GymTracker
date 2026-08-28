/**
 * Paleta fija en claro para el PDF del entreno (Fase 29): un PDF se comparte y se ve fuera de la
 * app (WhatsApp, correo, impreso), así que no debe depender del tema del dispositivo que lo
 * genera — siempre el mismo aspecto legible, tal cual el modo claro de `index.css`.
 */
export const PDF_COLORS = {
  canvas: '#f3f1ea',
  surface: '#ffffff',
  surface2: '#ece9e0',
  ink: '#14161b',
  inkMuted: '#5b6472',
  border: '#e2ded2',
  accent: '#ff4b26',
  accentInk: '#14161b',
} as const
