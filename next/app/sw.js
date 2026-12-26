// Service worker de Valdeiglesias Next instalado como app: abre sin conexión y no vuelve a bajar lo que no ha cambiado.
// Código y datos: primero la red y, si tarda o no hay, la copia. Texturas, modelos y sonidos: primero la copia.
// La música va por trozos (Range) y no pasa por aquí. __VERSION__ lo pone scripts/next-navegador.mjs con la huella de los archivos.
const CACHE = 'vnext-__VERSION__', CORE = ['./', 'game.js', 'errores.js', 'data.json', 'tema.css', 'next/interfaz.css', 'next/main.js', 'next/comarca-previa.js', 'manifest.webmanifest'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => Promise.all(CORE.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => { })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('vnext-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
const guarda = (q, r) => { if (r.status === 200 && r.type === 'basic') { const c = r.clone(); caches.open(CACHE).then((k) => k.put(q, c)).catch(() => { }); } return r; }, copia = (q) => caches.match(q, { ignoreSearch: true });
async function red(q) { const c = copia(q), r = fetch(q.url, { cache: 'no-cache', credentials: 'same-origin' }).then((x) => guarda(q, x)); r.catch(() => { }); const espera = new Promise((ok) => setTimeout(ok, 5000)); try { const p = await Promise.race([r, espera.then(() => c)]); return p || await r; } catch { return await c || Response.error(); } }
self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || q.headers.has('range') || u.origin !== location.origin || u.pathname.includes('/music/')) return;
  if (q.mode === 'navigate' || /\.(js|css|json|yaml|html|webmanifest)$/.test(u.pathname) && !u.pathname.includes('/lib/')) return void e.respondWith(red(q));
  e.respondWith(copia(q).then((r) => r || fetch(q).then((x) => guarda(q, x))));
});
