/* Stellwerk: macht das Spiel offline spielbar. Bei jeder neuen Fassung der index.html die Nummer erhöhen. */
const CACHE = 'stellwerk-v1';
const DATEIEN = ['./', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(DATEIEN)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;   // Rangliste und alles Fremde nie anfassen
  if (e.request.mode === 'navigate') {                                       // Seite: erst Netz, ohne Netz aus dem Speicher
    e.respondWith(fetch(e.request)
      .then(r => { const k = r.clone(); caches.open(CACHE).then(c => c.put('./', k)); return r; })
      .catch(() => caches.match('./')));
    return;
  }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
