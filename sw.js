const CACHE_NAME = 'wrongfoot-v7';
const FILES = [
  './',
  './index.html',
  './site.webmanifest',
  './icon.svg',
  './src/base.css',
  './src/stage.css',
  './src/end.css',
  './fonts/bagel-fat-one.woff2',
  './fonts/lexend.woff2',
  './src/prior.js',
  './src/guard.js',
  './src/game.js',
  './src/habit.js',
  './src/board.js',
  './src/stage.js',
  './src/sound.js',
  './src/endscreen.js',
  './src/input.js',
  './src/ui.js'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(FILES)));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith('wrongfoot-') && key !== CACHE_NAME)
      .map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  const refresh = caches.open(CACHE_NAME).then(async cache => {
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  }).catch(() => null);
  event.waitUntil(refresh.then(() => {}));
  event.respondWith(caches.open(CACHE_NAME).then(async cache => {
    const cached = await cache.match(request);
    if (cached) {
      return cached;
    }
    return await refresh || new Response('Offline', { status: 503, statusText: 'Offline' });
  }));
});