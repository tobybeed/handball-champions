// Always uses the newest game when there is internet, and the saved copy when there isn't.
const BOX = 'handball-app', FIXED = /^https:\/\/(cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com|fonts\.gstatic\.com)\//;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const q = e.request, mine = q.url.startsWith(self.registration.scope), fixed = FIXED.test(q.url);
  if (q.method !== 'GET' || !(mine || fixed || q.url.startsWith('https://fonts.googleapis.com/'))) return;
  e.respondWith((async () => {
    const box = await caches.open(BOX), had = await box.match(q, { ignoreSearch: mine, ignoreVary: true });
    if (fixed && had && !(q.mode === 'cors' && had.type === 'opaque')) return had; // these never change
    try { const r = await (mine && q.mode !== 'navigate' ? fetch(q, { cache: 'no-cache' }) : fetch(q)); if (r.ok || r.type === 'opaque') e.waitUntil(box.put(q, r.clone())); return r; } catch (err) { if (had) return had; throw err; }
  })());
});
