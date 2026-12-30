// Cache-first, so the app works offline. Bump VERSION whenever any listed file changes.
const VERSION = 'ors-or-not-v3-shop6';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'manifest.json', 'index.js', 'check.js', 'parse.js', 'layout.js', 'numbers.js', 'text.js', 'body.js', 'icon.svg',
  'fonts/anek-latin.woff2', 'fonts/anek-devanagari.woff2',
  'vendor/tesseract.min.js', 'vendor/worker.min.js', 'vendor/tesseract-core-simd-lstm.wasm.js', 'vendor/eng.traineddata.gz'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION)
  .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
  .then(() => self.skipWaiting())));

self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((keys) => Promise.all(keys.filter((k) => (k.startsWith('ors-watch-') || k.startsWith('ors-or-not-')) && k !== VERSION).map((k) => caches.delete(k))))
  .then(() => self.clients.claim())));

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(VERSION).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit || fetch(e.request)));
});
