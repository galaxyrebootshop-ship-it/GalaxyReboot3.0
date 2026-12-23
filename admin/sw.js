const ADMIN_CACHE = 'gr-owner-v2';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(ADMIN_CACHE).then((cache) => cache.addAll(['./', './index.html', './manifest.json', '../styles.css', '../media-uploader.js']))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== ADMIN_CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { title: 'New Galaxy Reboot Alert', body: event.data ? event.data.text() : 'Open Owner Studio to view.' };
  }

  const title = payload.title || 'Galaxy Reboot Owner Alert';
  const options = {
    body: payload.body || 'New activity in Owner Studio.',
    icon: '../assets/icon-192.png',
    badge: '../assets/favicon.png',
    tag: payload.tag || 'gr-owner-alert',
    renotify: true,
    requireInteraction: true,
    vibrate: [200, 80, 200],
    data: {
      url: payload.url || './?pane=orders'
    }
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = new URL(event.notification?.data?.url || './?pane=orders', self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.startsWith(`${self.location.origin}/admin`) && 'focus' in client) {
          client.navigate(targetUrl).catch(() => {});
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
