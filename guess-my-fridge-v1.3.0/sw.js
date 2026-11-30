// Guess My Fridge — cache hors ligne de l'app (les données restent dans IndexedDB)
const CACHE = 'gmf-v1.3.0';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'jsqr.js', 'barcode-detector.js', 'zxing_reader.wasm',
  'firebase-config.js', 'gmf-cloud.js', 'qrcode.js', 'fonts/bricolage-grotesque.woff2',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;   // Open Food Facts, Firebase : toujours en direct
  // La configuration Firebase peut être modifiée sans changer de version : réseau d'abord (3 s max), cache ensuite
  if (url.pathname.endsWith('/firebase-config.js')) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const r = await Promise.race([fetch(e.request, { cache: 'no-store' }), new Promise((_, rej) => setTimeout(rej, 3000))]);
        if (r.ok) { cache.put('firebase-config.js', r.clone()); return r; }
      } catch {}
      return (await cache.match('firebase-config.js')) || fetch(e.request);
    })());
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
