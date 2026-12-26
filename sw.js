const PREFIX = 'kewanganku-'; // the three apps share one origin, so only ever touch our own caches
const CACHE = `${PREFIX}v2.27.0`;
const SHELL = ['./', 'index.html', 'styles.css', 'importer.js', 'app.js', 'manifest.webmanifest', 'corak.svg', 'icons/baki-v2-192.png', 'icons/baki-v2-512.png', 'icons/baki-v2-touch-180.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// Keep good responses only; an error page must not replace the working copy. Cross-origin images come back opaque.
function keep(req, res) {
  if (!res.ok && res.type !== 'opaque') return;
  const copy = res.clone();
  caches.open(CACHE).then((c) => c.put(req, copy));
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('script.google.com') || url.hostname.endsWith('googleusercontent.com')) return;

  // Fonts: cache first.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      keep(req, res);
      return res;
    })));
    return;
  }

  // Bank logos (site icons): cache first, they rarely change.
  if (url.origin !== location.origin && req.destination === 'image') {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      keep(req, res);
      return res;
    })));
    return;
  }

  // App shell: network first so updates arrive, cache when offline.
  if (url.origin === location.origin) {
    // cache: 'no-cache' revalidates with the server, so a new version shows up on the next open
    // instead of after GitHub Pages' 10-minute browser cache runs out.
    // A navigation Request cannot be re-fetched with a RequestInit (Chrome throws), so fetch those by URL.
    const fresh = req.mode === 'navigate' ? fetch(url.href, { cache: 'no-cache' }) : fetch(req, { cache: 'no-cache' });
    e.respondWith(fresh.then((res) => {
      keep(req, res);
      return res;
    }).catch(() => caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true })).then((hit) => hit || caches.open(CACHE).then((c) => c.match('index.html')))));
  }
});
