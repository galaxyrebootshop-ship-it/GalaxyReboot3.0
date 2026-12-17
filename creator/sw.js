const CREATOR_CACHE = 'gr-creator-v3';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CREATOR_CACHE).then((cache) => cache.addAll(['./', './index.html', './manifest.json', '../styles.css']))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CREATOR_CACHE).map((k) => caches.delete(k)))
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
