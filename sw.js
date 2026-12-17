/* Medida — Service Worker.
   Estrategia: caché versionada con todo el "shell" de la app (cache-first dentro de UNA versión → nunca se mezclan archivos de versiones distintas).
   Actualización controlada: el SW nuevo se instala en segundo plano y queda "en espera"; la app avisa y el usuario lo activa.
   Cada vez que se abre la app (y al volver a primer plano) se pregunta al servidor si hay un sw.js nuevo.
   Las cachés de versiones antiguas se borran al activar. Los datos del usuario (localStorage / IndexedDB) NO están en estas cachés y no se tocan.
   Todas las rutas son relativas: funciona bajo https://usuario.github.io/repositorio/ y bajo la raíz de un dominio.
   IMPORTANTE: VERSION debe coincidir con APP_VERSION de app.js y cambiar en cada publicación. */
const VERSION = '12.2.2';
const CACHE = 'medida-' + VERSION;
const SHELL = ['./', 'index.html', 'style.css', 'app.js', 'data.js', 'activities.js', 'foods_extra.js', 'online.js', 'insights.js', 'habits.js', 'help.js', 'coach.js', 'food_add.js', 'store.js', 'icons.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'fonts/manrope-latin-wght-normal.woff2', 'fonts/playfair-display-latin-wght-normal.woff2', 'fonts/playfair-display-latin-wght-italic.woff2'];

self.addEventListener('install', e => {
  /* cache:'reload' salta la caché HTTP del navegador/GitHub Pages (max-age) para no guardar archivos viejos */
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => fetch(new Request(u, {cache: 'reload'})).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return c.put(u, r); })))));
});
self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); if (e.data === 'VERSION' && e.source) e.source.postMessage({version: VERSION}); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.indexOf('medida-') === 0 && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;      /* APIs externas (Open Food Facts, USDA): no se interceptan */
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req, {ignoreSearch: true}) || (req.mode === 'navigate' ? await c.match('index.html') : null);
    if (hit) return hit;
    try {
      const r = await fetch(req);
      if (r.ok) c.put(req, r.clone());
      return r;
    } catch (err) {
      if (req.mode === 'navigate') { const i = await c.match('index.html'); if (i) return i; }
      return new Response('Sin conexión', {status: 503, statusText: 'Offline'});
    }
  })());
});
