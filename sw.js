// Battle of Gotthard service worker: makes the game playable offline.
// The build stamps a new version on every deploy, so phones pick up updates the next time they are online.
const VERSION = '__BUILD__';
const CACHE = 'gotthard-' + VERSION;
const SHELL = ['./', 'index.html', 'js/core.js','js/path.js','js/world.js','js/ai.js','js/lands.js','js/tech.js','js/ui.js', 'js/art.js', 'js/audio.js','js/landmusic.js', 'js/config.js','js/names.js','js/net.js', 'js/sprites.js','js/air.js','js/fog.js','js/relic.js','js/help.js','js/saves.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdnjs.cloudflare.com', 'cdn.jsdelivr.net'];
const LIBS = ['https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js', 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL))
    .then(() => caches.open('gotthard-fonts').then(c => Promise.all(LIBS.map(u => c.add(new Request(u, {mode: 'cors'})).catch(() => {})))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('gotthard-') && k !== CACHE && k !== 'gotthard-fonts').map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Fonts and the QR libraries: keep a copy so they work offline.
  if (FONT_HOSTS.includes(url.hostname)) {
    e.respondWith(caches.open('gotthard-fonts').then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  // Game files: network first when online (fresh updates), cached copy when offline.
  e.respondWith(fetch(req).then(r => {
    if (r.ok) caches.open(CACHE).then(c => c.put(req, r.clone()));
    return r;
  }).catch(async () => (await caches.match(req, {ignoreSearch: true})) || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())));
});
