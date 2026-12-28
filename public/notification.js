// Loaded by the service worker: tapping a reading reminder opens today's passage.
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL('#/today', self.registration.scope).href
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then(async ([open]) => {
      if (!open) return self.clients.openWindow(url)
      const client = await open.navigate(url)
      return client?.focus()
    }),
  )
})
