importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');

// --- 1. FIREBASE CLOUD MESSAGING (BACKGROUND ALERTS) ---
firebase.initializeApp({
    apiKey: "AIzaSyD7cUX5DXzGhktfRItpdXJ45TrYH9KlVm4",
    authDomain: "dkb-anchor-management-system.firebaseapp.com",
    projectId: "dkb-anchor-management-system",
    storageBucket: "dkb-anchor-management-system.firebasestorage.app",
    messagingSenderId: "424257722432",
    appId: "1:424257722432:web:2f8c1a1cc7a69df4b0a7a5"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
    const title = payload.notification?.title || "DKB Anchor Alert";
    const options = {
        body: payload.notification?.body || "New message received in Guard Portal.",
        icon: "./logo.png",
        badge: "./logo.png",
        vibrate: [1000, 500, 1000, 500, 1000],
        requireInteraction: true,
        data: { url: "./#messages" }
    };

    return self.registration.showNotification(title, options);
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const targetUrl = event.notification.data?.url || './#messages';

    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
            for (const client of windowClients) {
                if (client.url.includes(self.location.origin) && 'focus' in client) {
                    return client.focus();
                }
            }
            if (clients.openWindow) {
                return clients.openWindow(targetUrl);
            }
        })
    );
});

// --- 2. PWA CACHING & AUTO-UPDATE ---
const CACHE_NAME = 'dkb-guard-portal-v2';
const ASSETS = [
    './',
    './index.html',
    './manifest.json',
    './logo.png',
    './logo-180.png'
];

self.addEventListener('install', (event) => {
    self.skipWaiting();
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS).catch(() => {}))
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;
    if (!event.request.url.startsWith(self.location.origin)) return;

    event.respondWith(
        fetch(event.request)
            .then((response) => {
                const clone = response.clone();
                caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
                return response;
            })
            .catch(() => caches.match(event.request))
    );
});
