/* PWA Bridge POC only. Caches same-origin static shell/assets; never caches cross-origin/API traffic. */
'use strict';
const CACHE_PREFIX = 'balang-bridge-test-';
const CACHE_NAME = CACHE_PREFIX + 'v1';
const PRECACHE_URLS = [
  './', './index.html', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png',
  './icons/icon-512-maskable.png', './icons/apple-touch-icon.png',
  './assets/logo-doan.png',
  './assets/balang-maintenance.jpg',
  './assets/balang-maintenance-mobile.png',
  './assets/balang-access-denied.jpg',
  './assets/balang-access-denied-mobile.png',
  './assets/balang-login-background.jpg',
  './assets/balang-login-background-mobile.png'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME)
    .then(cache => cache.addAll(PRECACHE_URLS))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // config.js stays network-only so an updated /exec URL is not trapped in a stale cache.
  if (url.pathname.endsWith('/config.js')) {
    event.respondWith(fetch(request, { cache: 'no-store' }));
    return;
  }
  if (request.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/manifest.webmanifest')) {
    event.respondWith(fetch(request).then(response => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }).catch(() => caches.match(request).then(cached => cached || caches.match('./index.html'))));
    return;
  }
  event.respondWith(caches.match(request).then(cached => cached || fetch(request)));
});
