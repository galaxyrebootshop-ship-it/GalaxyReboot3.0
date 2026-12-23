const TECH_CACHE = 'gr-tech-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(TECH_CACHE)
      .then((cache) => cache.addAll(['./', './index.html', './manifest.json', '../styles.css?v=31', '../media-uploader.js']))
      .catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== TECH_CACHE).map((k) => caches.delete(k)))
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
    payload = { title: 'Galaxy Reboot Technician Alert', body: event.data ? event.data.text() : 'New job update.' };
  }
  event.waitUntil(
    self.registration.showNotification(payload.title || 'Galaxy Reboot Job Alert', {
      body: payload.body || 'Open Technician Studio to view job details.',
      icon: '../assets/icon-192.png',
      badge: '../assets/favicon.png',
      tag: payload.tag || 'gr-tech-alert',
      renotify: true,
      requireInteraction: true,
      vibrate: [180, 70, 180],
      data: { url: payload.url || './' }
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = new URL(event.notification?.data?.url || './', self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.startsWith(`${self.location.origin}/technician`) && 'focus' in client) {
          client.navigate(targetUrl).catch(() => {});
          return client.focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
      return undefined;
    })
  );
});
