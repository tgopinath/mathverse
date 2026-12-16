/* MathVerse service worker: precaches the whole app on install so every world works offline. */
const VERSION = '__VERSION__';
const CACHE = 'mathverse-' + VERSION;
const PRECACHE = '__PRECACHE__';

self.addEventListener('install', (e) => {
  const files = Array.isArray(PRECACHE) ? PRECACHE : ['./', './index.html'];
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', ...files])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('mathverse-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // Videos stream with range requests; leave them to the network (the native apps bundle them).
  if (/\/videos\/[^/]+\.mp4$/.test(new URL(req.url).pathname)) return;
  if (req.mode === 'navigate') {
    // Network first so updates arrive, cached shell when offline.
    e.respondWith(fetch(req).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
    }
    return res;
  })));
});
