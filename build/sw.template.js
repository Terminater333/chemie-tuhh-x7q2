/* Service Worker - automatisch erzeugt von build/build-data.js */
const VERSION = '__VERSION__';
const CACHE = 'chemie-lernapp-' + VERSION;
const PRECACHE = __PRECACHE__;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // Einzeln, damit eine fehlende Datei nicht die ganze Installation kippt.
    await Promise.all(PRECACHE.map(u => c.add(u).catch(err => console.warn('SW: nicht gecacht', u, err))));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const namen = await caches.keys();
    await Promise.all(namen.filter(n => n !== CACHE).map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const treffer = await cache.match(req, { ignoreSearch: true });
    if (treffer) {
      // Im Hintergrund auffrischen, aber sofort aus dem Cache antworten.
      fetch(req).then(r => { if (r && r.ok) cache.put(req, r.clone()); }).catch(() => {});
      return treffer;
    }
    try {
      const r = await fetch(req);
      if (r && r.ok) cache.put(req, r.clone());
      return r;
    } catch (err) {
      // Navigation ohne Netz -> App-Huelle liefern
      if (req.mode === 'navigate') {
        const idx = await cache.match('./index.html');
        if (idx) return idx;
      }
      throw err;
    }
  })());
});
