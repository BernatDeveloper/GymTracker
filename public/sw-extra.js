// Añadido al service worker generado por Workbox vía `workbox.importScripts` (vite.config.ts).
// Fase 13, MEJORAS.md: al tocar una notificación local, enfoca la pestaña de la app si ya está
// abierta o abre una nueva en vez de dejar que el sistema simplemente la descarte.
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      const existing = clients.find((client) => 'focus' in client)
      if (existing) return existing.focus()
      return self.clients.openWindow('/')
    }),
  )
})
