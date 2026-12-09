/* RAREVO admin: shows a notification when the server pushes a new order, even if the panel is closed. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { /* plain text push */ }
  e.waitUntil(self.registration.showNotification(d.title || 'New RAREVO order', {
    body: d.body || 'Open the admin panel to see it.',
    tag: d.tag || 'rarevo-order',
    icon: 'image.png', badge: 'image.png',
    requireInteraction: true,
    data: { url: './' }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if ('focus' in c) return c.focus();
    return self.clients.openWindow('./');
  }));
});
