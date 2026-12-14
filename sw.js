/* Hors ligne : le site est relu sur le réseau d'abord (toujours à jour), et
   Python, gros mais figé par version, est gardé une fois pour toutes. */
const SITE = 'khode-site-2', PY = 'khode-python-314.0.8-2';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('khode-') && k !== SITE && k !== PY).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET') return;
  if (u.hostname === 'cdn.jsdelivr.net' && u.pathname.startsWith('/pyodide/')) {
    e.respondWith(caches.open(PY).then(async (c) => { const m = await c.match(q.url); if (m) return m; const r = await fetch(q); if (r.ok && r.type !== 'opaque') c.put(q.url, r.clone()); return r; }));
    return;
  }
  if (u.origin !== location.origin || !u.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  e.respondWith(fetch(q).then((r) => { if (r.ok) { const k = r.clone(); caches.open(SITE).then((c) => c.put(u.origin + u.pathname, k)); } return r; }).catch(() => caches.match(u.origin + u.pathname).then((m) => m || Response.error())));
});
