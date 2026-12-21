// Service worker de Valdeiglesias Wanted: el juego carga rápido y se abre aunque falle la conexión.
// - Página, game.js y datos: primero la red (así siempre llega la última versión) y, si no hay red, la copia guardada.
// - Three.js, efectos, voces e iconos: primero la copia guardada (no cambian casi nunca).
// - La música de la radio NO pasa por aquí: Safari necesita pedir los MP3 por trozos (Range).
// - lib/ se guarda para siempre: si cambias un archivo de ahí, cámbiale también el nombre (three-r188 → three-r190).
// Si cambias la lista de archivos básicos, sube el número de CACHE para que se renueve.
const CACHE = 'vw-v17';
const CORE = ['./', 'index.html', 'errores.js', 'game.js', 'data.json', 'coches/police.glb', 'voz/map.js', 'lib/three-r188.min.js', 'lib/iconos.js', 'lib/js-yaml.min.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/apple-touch-icon.png', 'tema.css', 'assets/title-san-martin.png', 'fuentes/barlow-500.woff2', 'fuentes/barlow-700.woff2', 'fuentes/barlow-800.woff2', 'fuentes/dmserif-italic.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const put = (req, res) => { if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; };
const fromCache = req => caches.match(req, { ignoreSearch: true });

// red primero, con 5 s de espera como mucho si ya hay copia guardada
function networkFirst(req) {
  return new Promise(resolve => {
    let done = false;
    const finish = r => { if (!done && r) { done = true; resolve(r); } };
    const t = setTimeout(() => fromCache(req).then(finish), 5000);
    // no-cache: pregunta siempre al servidor si hay versión nueva (si no la hay, responde «sin cambios» y no se descarga)
    fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(r => { clearTimeout(t); finish(put(req, r)); })
      .catch(() => { clearTimeout(t); fromCache(req).then(r => finish(r || Response.error())); });
  });
}
function cacheFirst(req) { return fromCache(req).then(r => r || fetch(req).then(res => put(req, res))); }
function staleWhileRevalidate(req) {
  return fromCache(req).then(r => { const net = fetch(req).then(res => put(req, res)).catch(() => r); return r || net; });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    const p = url.pathname;
    if (p.includes('/music/')) return;
    if (req.mode === 'navigate' || /\/(index\.html|errores\.js|game\.js|data\.json|map\.js|manifest\.webmanifest)$/.test(p) || p.endsWith('.yaml') || p.endsWith('/')) { e.respondWith(networkFirst(req)); return; }
    if (/\/(lib|sfx|voz|icons|gente|coches|tex|arboles)\//.test(p)) { e.respondWith(cacheFirst(req)); return; }
    return;
  }
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') e.respondWith(staleWhileRevalidate(req));
});
