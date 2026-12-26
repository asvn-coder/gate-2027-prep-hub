/* GATE 2027 Prep Hub — Offline-First Service Worker */

const CACHE_NAME = 'gate2027-prep-hub-v3';

const PAPER_CODES = [
  'AE', 'AG', 'AR', 'BM', 'BT', 'CE', 'CH', 'CS', 'CY', 'DA',
  'EC', 'EE', 'ES', 'EY', 'GE', 'GG', 'IN', 'MA', 'ME', 'MN',
  'MT', 'NM', 'PE', 'PH', 'PI', 'RA', 'ST', 'XE', 'XH', 'XL'
];

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
  './css/tokens.css',
  './css/layout.css',
  './css/components.css',
  './js/app.js',
  './js/icons.js',
  './js/utils.js',
  './js/storage.js',
  './js/data-loader.js',
  './js/scheduler.js',
  './js/charts.js',
  './js/modals.js',
  './js/views/dashboard.js',
  './js/views/syllabus.js',
  './js/views/scheduler-view.js',
  './js/views/ga-hub.js',
  './js/views/archive.js',
  './js/views/career.js',
  './js/views/settings.js',
  './data/gate2027_meta.json',
  './data/ga_common.json',
  './data/career_exams.json',
  ...PAPER_CODES.map((c) => `./data/papers/${c}.json`),
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Navigation requests fall back to cached index.html for instant offline routing
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match('./index.html').then((cached) =>
        cached || fetch(req).then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
          return res;
        })
      )
    );
    return;
  }

  // Cache-first with background refresh for same-origin assets & JSON
  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
