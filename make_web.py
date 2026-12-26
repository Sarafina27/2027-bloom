# Builds docs/: the installable phone version (served by GitHub Pages or any static host). Run after `npm run build`.
import hashlib, json, math, os
from PIL import Image, ImageDraw
os.makedirs('docs', exist_ok=True)
html = open('dist/index.html').read()
head = '''<meta name="theme-color" content="#5E1428">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Bloom">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="icon" href="icon-192.png">
'''
# The first </head> in the file is the real one only if it precedes the inlined script, so anchor on the title.
html = html.replace('<title>2027 Bloom</title>', '<title>2027 Bloom</title>\n' + head, 1)
open('docs/index.html', 'w').write(html)

def icon(size, name):
    n = 1024
    im = Image.new('RGB', (n, n), '#5E1428'); d = ImageDraw.Draw(im)
    c = n / 2
    for i, col in enumerate(['#F0D0D6', '#C6A66B'] * 4):
        d.pieslice([c-330, c-330, c+330, c+330], i*45-90+2, i*45-45-2, fill=col)
    d.ellipse([c-150, c-150, c+150, c+150], fill='#5E1428')
    d.ellipse([c-105, c-105, c+105, c+105], fill='#FFFCF7')
    im.resize((size, size), Image.LANCZOS).save('docs/' + name)
icon(192, 'icon-192.png'); icon(512, 'icon-512.png'); icon(180, 'apple-touch-icon.png')
json.dump({'name': '2027 Bloom', 'short_name': 'Bloom', 'start_url': './', 'scope': './', 'display': 'standalone',
  'background_color': '#5E1428', 'theme_color': '#5E1428',
  'icons': [{'src': f'icon-{s}.png', 'sizes': f'{s}x{s}', 'type': 'image/png', 'purpose': p} for s in (192, 512) for p in ('any', 'maskable')]},
  open('docs/manifest.webmanifest', 'w'), indent=1)
version = hashlib.sha1(html.encode()).hexdigest()[:10]
open('docs/sw.js', 'w').write('''const CACHE = 'bloom-%s';
const CORE = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('bloom-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
// Network first so updates arrive; the saved copy is used when offline.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !(url.origin === location.origin || url.host.startsWith('fonts.'))) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('./'))));
});
''' % version)
open('docs/.nojekyll', 'w').close()
