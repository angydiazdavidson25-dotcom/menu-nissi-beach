// Guarda la app en el celular para que abra sin internet.
// Abre al instante con lo guardado y, si hay señal, se actualiza por detrás.
const CACHE = 'cnb-v1';
const BASE = ['./', 'index.html', 'config.js', 'manifest.webmanifest', 'icon.svg'];
const FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
const LIBS = ['firebase-app.js', 'firebase-auth.js', 'firebase-firestore.js'].map(f => FB + f);
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all([...BASE, ...LIBS].map(u => c.add(u).catch(() => {})))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  const propio = u.origin === location.origin;
  const libs = u.href.startsWith(FB) || u.host === 'fonts.googleapis.com' || u.host === 'fonts.gstatic.com';
  if (!propio && !libs) return; // Firestore y Auth van directo, con su propia caché
  e.respondWith(caches.open(CACHE).then(async c => {
    const guardado = await c.match(e.request, { ignoreSearch: true });
    const red = fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; }).catch(() => null);
    if (guardado) { e.waitUntil(red); return guardado; }
    return (await red) || (await c.match('index.html')) || Response.error();
  }));
});
