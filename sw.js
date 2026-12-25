// Keeps the last good copy of the game for when there is no network. The network always comes first, so a new version is never held back.
const BOX = 'moonlit-ruins';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => { const L = e.data && e.data.keep; if (!Array.isArray(L)) return; e.waitUntil(caches.open(BOX).then(async c => { for (const u of L) if (!await c.match(u)) await c.add(u).catch(() => 0); for (const k of await c.keys()) if (!L.includes(k.url)) await c.delete(k); })); });
self.addEventListener('fetch', e => { const r = e.request; if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return; e.respondWith(fetch(r).then(a => { if (a.ok && r.mode === 'navigate') { const b = a.clone(); caches.open(BOX).then(c => c.put(self.registration.scope, b)); } return a; }).catch(() => caches.open(BOX).then(c => r.mode === 'navigate' ? c.match(self.registration.scope) : c.match(r)).then(a => a || Response.error()))); });
