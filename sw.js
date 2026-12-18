const scope = self.registration.scope;
const prefix = 'footfit:' + scope + ':';
const cacheName = prefix + '3';
const files = [
  './', './index.html', './nutrition.html', './style.css', './training-data.js',
  './media.js','./planning.js','./kitchen.js','./exercises.js', './fitness.js', './nutrition.js', './pwa.js', './fitness.webmanifest',
  './nutrition.webmanifest', './fitness-192.png', './fitness-512.png',
  './nutrition-192.png', './nutrition-512.png'
];
const assets = new Set(files.map(file => new URL(file, scope).href));
const pages = new Set(files.slice(0, 3).map(file => new URL(file, scope).href));

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(cacheName)
      .then(cache => cache.addAll(files.map(file => new Request(new URL(file, scope), {cache: 'reload'}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  url.hash = '';
  if (request.mode === 'navigate'){
    url.search = '';
    if (!pages.has(url.href)) return;
  } else if (!assets.has(url.href)) return;

  event.respondWith((async () => {
    let response;
    try {
      response = await fetch(request, {cache: 'no-cache'});
    } catch {
      const cached = await caches.match(url.href, {cacheName}).catch(() => undefined);
      return cached || Response.error();
    }

    // Cache only the canonical URL so a query cannot replace its offline copy.
    if (response.ok && request.url === url.href){
      try {
        const cache = await caches.open(cacheName);
        await cache.put(url.href, response.clone());
      } catch { /* A cache write failure should not prevent an online response. */ }
    }
    return response;
  })());
});
