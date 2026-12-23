const CACHE_NAME = 'galaxy-reboot-v31';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './product.html',
  './login.html',
  './styles.css?v=31',
  './app.js?v=31',
  './product-page.js?v=30',
  './media-uploader.js',
  './auth.js',
  './manifest.json',
  './assets/logo.png',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/favicon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Network-first for fresh updates, never intercepting /api/ or studio portal routes
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  const lowerPath = url.pathname.toLowerCase();
  if (
    lowerPath.startsWith('/api/') ||
    lowerPath.startsWith('/admin') ||
    lowerPath.startsWith('/seller') ||
    lowerPath.startsWith('/technician') ||
    lowerPath.startsWith('/creator') ||
    lowerPath.startsWith('/marketing')
  ) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((res) => res || caches.match('./index.html')))
  );
});

// Web Push Notifications (Order Updates + Punch-Line Offers)
self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { title: 'Galaxy Reboot', body: event.data ? event.data.text() : 'New update from Galaxy Reboot!' };
  }

  const title = payload.title || 'Galaxy Reboot';
  const options = {
    body: payload.body || 'Tap to check your update.',
    icon: './assets/icon-192.png',
    badge: './assets/favicon.png',
    tag: payload.tag || 'galaxy-reboot-alert',
    renotify: true,
    vibrate: [120, 60, 120],
    data: {
      url: payload.url || './'
    }
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = new URL(event.notification?.data?.url || './', self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.startsWith(self.location.origin) && 'focus' in client) {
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
