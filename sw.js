// Macht das Spiel offline spielbar: Alle Dateien liegen nach dem ersten Besuch im Cache.
// scripts/build_site.py ersetzt VERSION bei jeder Veröffentlichung, dadurch lädt der Browser alles neu.
const VERSION = 'dev';
const CACHE_PREFIX = 'mensch-aergere-dich-nicht-';
const CACHE = CACHE_PREFIX + VERSION;

const FILES = [
    './',
    'manifest.webmanifest',
    'assets/apple-touch-icon.png',
    'assets/icon-192.png',
    'assets/icon-512.png',
    'assets/icon-maskable.png',
    'assets/icon.svg',
    'css/accordions.css',
    'css/board.css',
    'css/dialogs.css',
    'css/dice.css',
    'css/icons.css',
    'css/main.css',
    'css/responsive.css',
    'js/board.js',
    'js/bot.js',
    'js/dice.js',
    'js/game.js',
    'js/history.js',
    'js/info-dialog.js',
    'js/main.js',
    'js/players.js',
    'js/rules.js',
    'js/save-load.js',
    'js/settings.js',
    'js/sound.js',
    'js/stats.js',
    'js/ui.js',
    'js/utils.js',
    'js/win-dialog.js'
];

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
