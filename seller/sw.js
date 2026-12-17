const SELLER_CACHE = 'gr-seller-v2';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SELLER_CACHE)
      .then((cache) => cache.addAll(['./', './index.html', './manifest.json', '../styles.css', '../media-uploader.js']))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== SELLER_CACHE).map((k) => caches.delete(k)))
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
