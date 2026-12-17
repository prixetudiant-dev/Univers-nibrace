// Notifications d'Univers Nibrace (nouveautés, promos, rappels). Aucune mise en cache des pages.
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { message: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.titre || 'Univers Nibrace', {
    body: d.message || '', icon: '/logo.png', lang: 'fr',
    data: { url: typeof d.url === 'string' && d.url.startsWith('https://www.universnibrace.com/') ? d.url : '/' },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.openWindow(e.notification.data.url));
});
