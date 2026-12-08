// Book Repeat service worker: makes the app installable and keeps pages usable offline.
// API calls (search, AI) are never cached here: prices must always come fresh from the provider.
const VERSION = 'v1'
const PAGES = `pages-${VERSION}`
const ASSETS = `assets-${VERSION}`
const PRECACHE = ['/', '/meine-reise', '/offline.html', '/icons/icon-192.png']

self.addEventListener('install', event => {
  event.waitUntil(caches.open(PAGES).then(cache => cache.addAll(PRECACHE)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key !== PAGES && key !== ASSETS).map(key => caches.delete(key))))
    .then(() => self.clients.claim()))
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return

  // Pages: network first, so content is current; cached copy or the offline page without a connection.
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(response => {
      if (response.ok) { const copy = response.clone(); caches.open(PAGES).then(cache => cache.put(url.pathname, copy)) }
      return response
    }).catch(async () => (await caches.match(url.pathname, { cacheName: PAGES })) || (await caches.match('/offline.html', { cacheName: PAGES })) || Response.error()))
    return
  }

  // Build assets are content-hashed and never change: cache first.
  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/') || url.pathname.startsWith('/visuals/')) {
    event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
      if (response.ok) { const copy = response.clone(); caches.open(ASSETS).then(cache => cache.put(request, copy)) }
      return response
    })))
  }
})
