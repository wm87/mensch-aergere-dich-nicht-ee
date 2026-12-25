// Macht das Spiel offline spielbar: Alle Dateien liegen nach dem ersten Besuch im Cache.
// Beide Zeilen füllt tools/build_site.py bei jeder Veröffentlichung. Beim Entwickeln bleibt die
// Liste leer, dann kommt alles frisch vom Server.
const VERSION = 'dev';
const FILES = [];

const CACHE_PREFIX = 'mensch-aergere-dich-nicht-';
const CACHE = CACHE_PREFIX + VERSION;

self.addEventListener('install', event => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE);
        await cache.addAll(FILES.map(file => new Request(file, { cache: 'reload' })));
        await self.skipWaiting();
    })());
});

self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        const names = await caches.keys();
        await Promise.all(names
            .filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE)
            .map(name => caches.delete(name)));
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', event => {
    const { request } = event;
    if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;

    event.respondWith((async () => {
        const cache = await caches.open(CACHE);
        const cached = await cache.match(request.mode === 'navigate' ? './' : request, { ignoreSearch: true });
        return cached ?? fetch(request);
    })());
});
