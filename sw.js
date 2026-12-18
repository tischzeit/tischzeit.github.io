// Automatisch erzeugt von tools/build_sw.py – nicht von Hand bearbeiten.
const CACHE = 'tischzeit-1390585c026d';
const ASSETS = ["./", "./index.html", "./styles.css", "./catalog.json", "./app.webmanifest", "./src/app.js", "./src/core.js", "./src/icons.js", "./src/store.js", "./assets/fonts/inter-400.woff", "./assets/fonts/inter-500.woff", "./assets/fonts/inter-600.woff", "./assets/fonts/inter-700.woff", "./assets/fonts/young-serif.woff", "./assets/food-01.webp", "./assets/food-02.webp", "./assets/food-03.webp", "./assets/food-04.webp", "./assets/food-05.webp", "./assets/food-06.webp", "./assets/food-07.webp", "./assets/food-08.webp", "./assets/food-09.webp", "./assets/food-10.webp", "./assets/food-11.webp", "./assets/food-12.webp", "./assets/food-13.webp", "./assets/food-14.webp", "./assets/food-15.webp", "./assets/food-16.webp", "./assets/food-17.webp", "./assets/food-18.webp", "./assets/food-19.webp", "./assets/food-20.webp", "./assets/food-21.webp", "./assets/food-22.webp", "./assets/food-23.webp", "./assets/food-24.webp", "./assets/food-25.webp", "./assets/food-26.webp", "./assets/food-27.webp", "./assets/food-28.webp", "./assets/food-29.webp", "./assets/food-31.webp", "./assets/food-32.webp", "./assets/food-33.webp", "./assets/food-34.webp", "./assets/food-35.webp", "./assets/food-36.webp", "./assets/food-37.webp", "./assets/icon-1024.png", "./assets/icon-144.png", "./assets/icon-192.png", "./assets/icon-256.png", "./assets/icon-384.png", "./assets/icon-48.png", "./assets/icon-512.png", "./assets/icon-72.png", "./assets/icon-96.png", "./assets/mark.svg", "./assets/platzhalter.svg"];
const STATIC = /\.(webp|png|svg|woff)$/;
// no-cache: beim Server nachfragen, sonst landen geänderte Bilder mit gleichem Namen veraltet im neuen Cache
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('tischzeit-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (STATIC.test(url.pathname)) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
    return;
  }
  // Code & Rezepte: erst Netz (damit Updates sofort ankommen), offline aus dem Cache
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
});
