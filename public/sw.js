/* Lutin service worker : l'appli entière est mise en cache pour fonctionner hors ligne. */
const CACHE = 'lutin-v4.0.1';
const SHELL = ['/', '/index.html', '/styles.css', '/chacun.css', '/scene.js', ...[0, 1, 2, 3, 4, 5].flatMap(m => ['idee', 'achete', 'emballe', 'offert'].map(e => `/img/b${m}-${e}.webp`)), '/guide.js', '/guide.css', '/app.js', '/i18n.js', '/catalog.js', '/card.js', '/manifest.webmanifest',
  '/icons.js', '/motion.js', '/fx-kit.js', '/fonts/caprasimo.woff2', '/fonts/figtree.woff2', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png', '/icons/favicon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put('/index.html', c)); return r; }).catch(() => caches.match('/index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(cs => cs.length ? cs[0].focus() : self.clients.openWindow('/')));
});
