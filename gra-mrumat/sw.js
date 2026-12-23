// Gra działa też bez internetu, gdy stoi na własnym serwerze (np. GitHub Pages).
const C = 'mrumat-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== C).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(C).then(async (c) => { const hit = await c.match(e.request), net = fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }); if (hit) { net.catch(() => {}); return hit; } return net; }));
});
