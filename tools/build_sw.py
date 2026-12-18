#!/usr/bin/env python3
"""Schreibt sw.js mit aktueller Dateiliste und Cache-Version (Hash über alle Dateien)."""
import hashlib, json, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
files = ['index.html', 'styles.css', 'catalog.json', 'app.webmanifest']
files += sorted(str(p.relative_to(ROOT)) for p in (ROOT / 'src').glob('*.js'))
files += sorted(str(p.relative_to(ROOT)) for p in (ROOT / 'assets').rglob('*') if p.is_file() and p.suffix in {'.webp', '.png', '.svg', '.woff'})
h = hashlib.sha256()
for f in files: h.update(f.encode()); h.update((ROOT / f).read_bytes())
version = h.hexdigest()[:12]
assets = ['./'] + ['./' + f for f in files]
sw = f"""// Automatisch erzeugt von tools/build_sw.py – nicht von Hand bearbeiten.
const CACHE = 'tischzeit-{version}';
const ASSETS = {json.dumps(assets)};
const STATIC = /\\.(webp|png|svg|woff)$/;
// no-cache: beim Server nachfragen, sonst landen geänderte Bilder mit gleichem Namen veraltet im neuen Cache
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, {{ cache: 'no-cache' }})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('tischzeit-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {{
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (STATIC.test(url.pathname)) {{
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
    return;
  }}
  // Code & Rezepte: erst Netz (damit Updates sofort ankommen), offline aus dem Cache
  e.respondWith(fetch(e.request, {{ cache: 'no-cache' }}).then(r => {{
    if (r.ok) {{ const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }}
    return r;
  }}).catch(() => caches.match(e.request, {{ ignoreSearch: true }}).then(r => r || caches.match('./index.html'))));
}});
"""
(ROOT / 'sw.js').write_text(sw)
print('sw.js', version, len(assets), 'Dateien')
