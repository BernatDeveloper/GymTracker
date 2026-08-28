/**
 * Registro de que un logro (`Achievement.id`) ya se detectó conseguido, y cuándo (Fase 28.2).
 * Es lo único que se cachea del sistema de logros: la lista en sí se deriva al vuelo cada vez
 * (`computeAchievements`); esto solo sirve para no volver a avisar de un logro ya visto y para
 * fechar el desbloqueo de forma estable.
 */
export interface AchievementUnlock {
  id: string
  achievedAt: number
}
