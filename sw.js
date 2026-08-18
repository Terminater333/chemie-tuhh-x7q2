/* Service Worker - automatisch erzeugt von build/build-data.js */
const VERSION = '801178a548eb';
const CACHE = 'chemie-lernapp-' + VERSION;
const PRECACHE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/app.css",
  "./data/katalog.js",
  "./data/statisch.js",
  "./js/util.js",
  "./js/state.js",
  "./js/srs.js",
  "./js/ui.js",
  "./js/frage.js",
  "./js/sitzung.js",
  "./js/views.js",
  "./js/app.js",
  "./icon-192.png",
  "./icon-512.png",
  "./bilder/ilias-229692.png",
  "./bilder/ilias-229693.png",
  "./bilder/ilias-229694.png",
  "./bilder/ilias-229695.png",
  "./bilder/ilias-229696.png",
  "./bilder/ilias-229697.png",
  "./bilder/ilias-229698.png",
  "./bilder/ilias-229699.png",
  "./bilder/ilias-229700.png",
  "./bilder/ilias-229708.png",
  "./bilder/ilias-229709.png",
  "./bilder/ilias-236016.png",
  "./bilder/ilias-236024.png",
  "./bilder/ilias-236045.png",
  "./bilder/ilias-236046.png",
  "./bilder/ilias-236048.png",
  "./bilder/ilias-236072.png",
  "./bilder/ilias-236074.png",
  "./bilder/ilias-236080.png",
  "./bilder/ilias-236082.png",
  "./bilder/ilias-236086.png",
  "./bilder/ilias-236087.png",
  "./bilder/ilias-236103.png",
  "./bilder/ilias-236108.png"
];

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
