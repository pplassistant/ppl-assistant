
const CACHE_NAME = 'ppl-assistant-v2-6';
const BASE_URL = self.registration.scope;

const CORE_FILES = [
  BASE_URL,
  BASE_URL + 'index.html',
  BASE_URL + 'manifest.webmanifest',
  BASE_URL + 'icon-192.png',
  BASE_URL + 'icon-512.png'
];

// INSTALL
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);

    for (const file of CORE_FILES) {
      try {
        const response = await fetch(file, {
          cache: 'reload'
        });

        if (response.ok) {
          await cache.put(file, response);
        }
      } catch (error) {
        // Continue installation
      }
    }

    await self.skipWaiting();
  })());
});

// ACTIVATE
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();

    await Promise.all(
      keys
        .filter(key =>
          key.startsWith('ppl-assistant-') &&
          key !== CACHE_NAME
        )
        .map(key => caches.delete(key))
    );

    await self.clients.claim();
  })());
});

// FETCH
self.addEventListener('fetch', event => {
  const request = event.request;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  // WEBSITE PAGE
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);

        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);

          await cache.put(
            BASE_URL + 'index.html',
            response.clone()
          );
        }

        return response;

      } catch (error) {
        return (
          await caches.match(BASE_URL + 'index.html')
        ) || (
          await caches.match(BASE_URL)
        ) || Response.error();
      }
    })());

    return;
  }

  // OTHER FILES
  event.respondWith((async () => {
    const cached = await caches.match(request);

    if (cached) return cached;

    try {
      const response = await fetch(request);

      if (response && response.ok) {
        const cache = await caches.open(CACHE_NAME);

        await cache.put(
          request,
          response.clone()
        );
      }

      return response;

    } catch (error) {
      return Response.error();
    }
  })());
});
