const CACHE_NAME = 'dkb-guard-portal-v2';

// Files required for the portal to load without an internet connection
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './logo.png',
  './logo-180.png',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
  'https://actions.google.com/sounds/v1/alarms/alarm_clock.ogg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting()) // Forces the waiting service worker to become the active one
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name)) // Clears out old versions when you update the portal
      );
    })
  );
  self.clients.claim(); // Takes immediate control of all open portal tabs
});

self.addEventListener('fetch', (event) => {
  // Ignore non-GET requests (like form submissions)
  if (event.request.method !== 'GET') return;

  // Bypass the service worker for Firebase APIs. 
  // Your HTML already uses `persistentLocalCache` to handle Firestore offline data naturally.
  if (
    event.request.url.includes('firestore.googleapis.com') ||
    event.request.url.includes('identitytoolkit.googleapis.com') ||
    event.request.url.includes('fcmregistrations.googleapis.com')
  ) {
    return;
  }

  // Network-First Strategy: Try to get the latest version from the web.
  // If the guard is offline in a dead zone, fall back to the cached version.
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        return caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, networkResponse.clone());
          return networkResponse;
        });
      })
      .catch(() => {
        return caches.match(event.request);
      })
  );
});
