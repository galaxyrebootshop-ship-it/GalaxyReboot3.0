const CACHE_NAME = 'galaxy-reboot-v17';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './product.html',
  './login.html',
  './styles.css',
  './app.js',
  './product-page.js',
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
