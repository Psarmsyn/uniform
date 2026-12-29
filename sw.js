// SOMW Uniform service worker: offline app shell + Sunday reminders.
const V = 'somw-v10';
const CORE = [
  './', 'index.html', 'assets/app.css', 'assets/app.js', 'assets/data.js',
  'assets/img/cover.webp', 'assets/icon-192.png', 'assets/badge-96.png', 'manifest.webmanifest'
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(V);
    await c.addAll(CORE);
    // thumbnails for every Sunday, so the roster works offline
    try {
      const src = await (await fetch('assets/data.js')).text();
      const data = JSON.parse(src.slice(src.indexOf('=') + 1).trim().replace(/;\s*$/, ''));
      const thumbs = [...new Set(data.map(d => `assets/img/${d.img}-s.webp`))];
      await c.addAll(thumbs);
    } catch (err) { /* thumbnails are a bonus */ }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.pathname.startsWith('/api/')) return;            // never cache the reminder API
  const isAsset = url.pathname.includes('/assets/img/') || url.hostname.includes('fonts.g');
  if (isAsset) {                                           // cache first: images and fonts
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(V).then(c => c.put(req, copy)); }
      return res;
    })));
    return;
  }
  e.respondWith(fetch(req).then(res => {                   // network first: the app itself
    if (res.ok && url.origin === location.origin) { const copy = res.clone(); caches.open(V).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('index.html'))));
});

// ---------- reminders ----------
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'SOMW Uniform', {
    body: d.body || 'Check this Sunday’s uniform.',
    icon: 'assets/icon-192.png',
    badge: 'assets/badge-96.png',
    tag: d.tag || 'somw',
    renotify: true,
    data: { url: d.url || '/' }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const target = new URL((e.notification.data && e.notification.data.url) || '/', self.location.origin).href;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) {
      if (new URL(w.url).origin === self.location.origin) {
        await w.focus();
        try { await w.navigate(target); } catch { /* older browsers */ }
        return;
      }
    }
    await self.clients.openWindow(target);
  })());
});
