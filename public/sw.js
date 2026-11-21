// LeadGen AI Service Worker for Push & Lead Alerts
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// 1. Handle incoming Web Push notifications from server
self.addEventListener('push', (event) => {
  let payload = {
    title: 'New Lead Captured! 🎯',
    body: 'A customer just submitted their contact details.',
    icon: '/app-icon.png',
    data: { url: '/dashboard' },
  };

  try {
    if (event.data) {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    }
  } catch {
    if (event.data) {
      payload.body = event.data.text();
    }
  }

  const options = {
    body: payload.body,
    icon: payload.icon || '/app-icon.png',
    badge: '/favicon-32x32.png',
    vibrate: [200, 100, 200],
    data: payload.data || { url: '/dashboard' },
    tag: 'new-lead-alert',
    renotify: true,
  };

  event.waitUntil(self.registration.showNotification(payload.title, options));
});

// 2. Open / focus Dashboard when notification is tapped
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/dashboard';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes('/dashboard') && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
