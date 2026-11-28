// Service worker di Palestra: tiene in cache l'app così si apre anche senza rete.
const CACHE = 'palestra-__VERSIONE__';
const FILE = __FILE__;

self.addEventListener('install', (e) => {
  // cache: 'reload' scavalca la cache HTTP del browser: senza, una versione nuova potrebbe salvare la pagina vecchia.
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(FILE.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((chiavi) => Promise.all(chiavi.filter((k) => k.startsWith('palestra-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const trovato = (await cache.match(req, { ignoreSearch: true, ignoreVary: true })) || (req.mode === 'navigate' ? await cache.match('./', { ignoreVary: true }) : undefined);
    return trovato || fetch(req);
  })());
});
