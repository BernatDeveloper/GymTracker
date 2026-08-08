import type { Settings } from '../types/settings'
import type { WorkoutSession } from '../types/session'
import { isStreakAtRisk } from './streaks'

export type NotificationPermissionState = 'unsupported' | NotificationPermission

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window
}

export function getNotificationPermission(): NotificationPermissionState {
  return isNotificationSupported() ? Notification.permission : 'unsupported'
}

/** Debe llamarse dentro de un gesto del usuario (clic), nunca al cargar la app. */
export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (!isNotificationSupported()) return 'unsupported'
  return Notification.requestPermission()
}

/**
 * Muestra una notificación local. Prioriza el service worker (`notificationclick` la puede
 * enfocar de vuelta a la app, y es lo único que funciona de forma fiable en Android con la
 * pantalla apagada) y cae a la API `Notification` directa si no hay ninguno registrado.
 */
async function showLocalNotification(title: string, options: NotificationOptions = {}) {
  if (!isNotificationSupported() || Notification.permission !== 'granted') return
  const opts: NotificationOptions = { icon: '/icons/pwa-192.png', badge: '/icons/pwa-192.png', ...options }
  if ('serviceWorker' in navigator) {
    const registration = await navigator.serviceWorker.ready.catch(() => null)
    if (registration) {
      await registration.showNotification(title, opts)
      return
    }
  }
  new Notification(title, opts)
}

export async function showTestNotification() {
  await showLocalNotification('Notificación de prueba', {
    body: 'Si ves esto, las notificaciones funcionan en este dispositivo.',
    tag: 'gymtracker-test',
  })
}

/**
 * Aviso de fin de descanso (Fase 13, MEJORAS.md): complementa el crono en pantalla (calculado
 * por timestamps), no lo sustituye. Si la app está visible, el sonido y la vibración ya avisan;
 * la notificación es para cuando la pantalla está apagada o el usuario ha cambiado de app.
 */
export function notifyRestEnd(settings: Settings) {
  if (!settings.notifyRestEnd) return
  if (document.visibilityState === 'visible') return
  void showLocalNotification('Descanso terminado', {
    body: 'Toca para volver al entreno.',
    tag: 'gymtracker-rest-end',
  })
}

function dedupeKey(kind: string, now: number): string {
  return `gymtracker:notified:${kind}:${new Date(now).toISOString().slice(0, 10)}`
}

function alreadyNotifiedToday(kind: string, now: number): boolean {
  try {
    return localStorage.getItem(dedupeKey(kind, now)) === '1'
  } catch {
    return false
  }
}

function markNotifiedToday(kind: string, now: number) {
  try {
    localStorage.setItem(dedupeKey(kind, now), '1')
  } catch {
    // almacenamiento no disponible (privado/incógnito): en el peor caso, el aviso se repite
  }
}

/**
 * Recordatorio de entreno y aviso de racha en riesgo (Fase 13.2/13.3, MEJORAS.md): se comprueban
 * "al vuelo" mientras la app está abierta. Sin backend no hay forma fiable de despertar la app
 * para avisar si el usuario lleva tiempo sin abrirla — es la limitación honesta que se explica
 * en Ajustes, no un descuido de la implementación.
 */
export function checkScheduledNotifications(settings: Settings, sessions: WorkoutSession[], now: number = Date.now()) {
  if (getNotificationPermission() !== 'granted') return

  if (settings.reminderEnabled && settings.reminderTime && !alreadyNotifiedToday('reminder', now)) {
    const isReminderDay = (settings.reminderDays ?? []).includes(new Date(now).getDay())
    if (isReminderDay) {
      const [hours, minutes] = settings.reminderTime.split(':').map(Number)
      const reminderAt = new Date(now).setHours(hours, minutes, 0, 0)
      const withinWindow = now >= reminderAt && now - reminderAt < 30 * 60 * 1000
      if (withinWindow) {
        markNotifiedToday('reminder', now)
        void showLocalNotification('Hora de entrenar', {
          body: 'Tienes un entreno programado hoy.',
          tag: 'gymtracker-reminder',
        })
      }
    }
  }

  if (
    settings.streakNudgeEnabled &&
    !alreadyNotifiedToday('streak', now) &&
    isStreakAtRisk(sessions, settings.weeklyGoal ?? 3, now)
  ) {
    markNotifiedToday('streak', now)
    void showLocalNotification('Tu racha está en juego', {
      body: 'Todavía puedes entrenar hoy para no perderla.',
      tag: 'gymtracker-streak',
    })
  }
}
