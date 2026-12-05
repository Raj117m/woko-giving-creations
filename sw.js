// WOKO offline layer: network first (so updates show at once), cache as backup.
const CACHE = 'woko-v3';
const FILES = ['./', './index.html', './about.html', './styles.css', './buttons.css', './app.js', './engine.js', './features.js', './about.js', './icon.svg', './manifest.webmanifest', './assets/fonts/inter-latin.woff2', './assets/fonts/inter-latin-ext.woff2'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const net = await Promise.race([fetch(req, { cache: 'no-cache' }), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 2500))]);
      if (net && net.ok) cache.put(req, net.clone());
      return net;
    } catch {
      return (await cache.match(req, { ignoreSearch: true })) || Response.error();
    }
  })());
});
