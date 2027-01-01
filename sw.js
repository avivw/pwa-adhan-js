// Diperbarui otomatis oleh scripts/update-cache-name.js (saat git commit)
// Diperbarui otomatis oleh scripts/update-cache-name.js (saat git commit)
const CACHE_NAME = 'jadwal-sholat-adhan-2fdbd4cf';
const ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './js/app.js',
  './manifest.json',
  './icons/icon-192.svg',
  './icons/icon-512.svg',
  './icons/icon-maskable.svg',
  './icons/screenshot.svg'
];

// Install: cache semua aset inti terbaru (bypass HTTP cache browser)
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

// Activate: bersihkan cache lama
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

function canCache(response) {
  return response && response.ok && (response.type === 'basic' || response.type === 'cors');
}

async function putCache(request, response) {
  if (!canCache(response)) return;
  const cache = await caches.open(CACHE_NAME);
  await cache.put(request, response.clone());
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  await putCache(request, response);
  return response;
}

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    await putCache(request, response);
    return response;
  } catch (error) {
    const cached = await caches.match(request);
    if (cached) return cached;
    throw error;
  }
}

function isCodeAsset(url) {
  return /\.(html|css|js|json)$/i.test(url.pathname) || url.pathname.endsWith('/');
}

// Fetch: network-first untuk HTML/CSS/JS/manifest, CDN, dan API; cache-first untuk aset statis lain (mis. ikon)
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  if (url.origin !== self.location.origin || event.request.mode === 'navigate' || isCodeAsset(url)) {
    event.respondWith(
      networkFirst(event.request).catch(async () => {
        if (event.request.mode === 'navigate') {
          const fallback = await caches.match('./index.html');
          if (fallback) return fallback;
        }
        return Response.error();
      })
    );
    return;
  }

  event.respondWith(
    cacheFirst(event.request).catch(() => Response.error())
  );
});

// Sync: sinkronisasi data saat kembali online
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-schedule') {
    event.waitUntil(syncSchedule());
  }
});

async function syncSchedule() {
  console.log('Sync jadwal selesai (adhan-js berjalan lokal)');
}
