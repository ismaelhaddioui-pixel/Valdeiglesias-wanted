// Comprueba de una vez que siguen vivas todas las versiones: navegador, ordenador, móvil, iPhone y Android.
//   npm run comprobar              todo (unos minutos)
//   npm run comprobar -- --rapido  sin abrir el juego: sintaxis, estilo, tipos, pruebas y carpeta web
// Lo que no se puede probar aquí sale como «NO PROBADO», nunca como bueno. Termina con error si algo falla.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

const raiz = resolve(import.meta.dirname, '..'), web = resolve(raiz, 'web-next'), rapido = process.argv.includes('--rapido'), L = [];
const apunta = (que, r, nota = '') => { L.push([que, r, nota]); console.log(`${r.padEnd(10)} ${que}${nota ? ' · ' + nota : ''}`); };
const corre = (que, orden, args) => { const r = spawnSync(orden, args, { cwd: raiz, encoding: 'utf8', maxBuffer: 1 << 28, shell: orden === 'npm' && process.platform === 'win32' }); if (r.status) console.log(`${r.stdout ?? ''}${r.stderr ?? ''}${r.error ?? ''}`.slice(-3000)); apunta(que, r.status === 0 ? 'BIEN' : 'FALLA'); return r.status === 0; };
const pesa = (d) => readdirSync(d).reduce((a, f) => { const r = join(d, f), s = statSync(r), b = s.isDirectory() ? pesa(r) : [1, s.size]; return [a[0] + b[0], a[1] + b[1]]; }, [0, 0]);

corre('Sintaxis de game.js', process.execPath, ['--check', 'game.js']);
corre('Estilo (lint)', 'npm', ['run', '-s', 'lint']);
corre('Tipos', 'npm', ['run', '-s', 'typecheck']);
corre('Pruebas', 'npm', ['test', '--silent']);
if (!rapido) {
  corre('Humo · juego normal en ordenador', process.execPath, ['scripts/humo.mjs']);
  corre('Humo · juego normal en móvil', process.execPath, ['scripts/humo.mjs', '--movil']);
  corre('Humo · Next', process.execPath, ['scripts/humo.mjs', '--next']);
}
// La app de Android vuelve a montar web-next/, así que va antes que la carpeta web.
if (!rapido) { if (process.env.ANDROID_HOME) corre('Android · crear el APK', process.execPath, ['scripts/app-android.mjs']); else apunta('Android · crear el APK', 'NO PROBADO', 'falta ANDROID_HOME (ver android/README.md)'); }
if (corre('Carpeta web (navegador e iPhone)', process.execPath, ['scripts/next-navegador.mjs', '--paquete'])) {
  const [n, b] = pesa(web), m = JSON.parse(readFileSync(join(web, 'manifest.webmanifest'), 'utf8')), mal = [];
  for (const f of ['index.html', 'sw.js', 'game.js', 'next/main.js']) if (!existsSync(join(web, f))) mal.push('falta ' + f);
  if (readFileSync(join(web, 'sw.js'), 'utf8').includes('__VERSION__')) mal.push('sw.js sin versión');
  if (/^(\/|https?:)/.test(m.start_url ?? '/')) mal.push('start_url tiene que ser relativo');
  for (const i of m.icons ?? []) if (!existsSync(join(web, i.src))) mal.push('falta el icono ' + i.src);
  apunta('Instalable: manifiesto, iconos y service worker', mal.length ? 'FALLA' : 'BIEN', mal.join('; ') || `${n} archivos, ${(b / 1e6).toFixed(0)} MB`);
  if (!rapido) await abre();
}
apunta('iPhone, Honor y Pixel de verdad', 'NO PROBADO', 'hay que jugarlo en el teléfono');
const fallos = L.filter((l) => l[1] === 'FALLA').length;
console.log(fallos ? `\n${fallos} cosas fallan: no se entrega.` : '\nNada falla. Lo que pone NO PROBADO se dice tal cual al entregar.');
process.exit(fallos ? 1 : 0);

/** Abre la carpeta web en ordenador y en móvil, mira que Next siga encendido y la vuelve a abrir sin red. */
async function abre() {
  const { chromium } = await import('@playwright/test'), TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
  let caida = false; const s = createServer(async (q, r) => { if (caida) return q.socket.destroy(); try { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = resolve(web, '.' + p); if (!f.startsWith(web)) throw new Error('fuera'); const b = await readFile(f); r.setHeader('content-type', TIPO[extname(f)] ?? 'application/octet-stream'); r.end(b); } catch { r.statusCode = 404; r.end(); } });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok)); const url = `http://127.0.0.1:${s.address().port}/`;
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [que, o, red] of [['ordenador 1280×720', { viewport: { width: 1280, height: 720 } }], ['móvil tumbado 844×390, y otra vez sin red', { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }, true], ['móvil de pie 390×844', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
    const c = await nav.newContext(o), p = await c.newPage(), err = []; p.setDefaultTimeout(90000); p.on('pageerror', (e) => err.push(e.message));
    // nada de tocar la base de datos de los jugadores desde una prueba
    await c.route(/googleapis\.com|firebasedatabase\.app/, (q) => q.abort());
    const entra = async () => { await p.waitForFunction(() => window.__next && !document.getElementById('go').disabled); await p.click('#go'); await p.waitForTimeout(6000); return p.evaluate(() => window.__next.roto); };
    try { await p.goto(url + '?calidad=bajo'); let roto = await entra(); if (red) { await p.evaluate(() => navigator.serviceWorker.ready.then(() => 1)); await p.reload(); roto ||= await entra(); caida = true; await p.reload(); roto ||= await entra(); } apunta('Se juega · ' + que, roto || err.length ? 'FALLA' : 'BIEN', [roto && 'Next se ha apagado', ...err].filter(Boolean).slice(0, 3).join('; ')); } catch (e) { apunta('Se juega · ' + que, 'FALLA', e.message.split('\n')[0]); }
    caida = false; await c.close();
  }
  await nav.close(); s.close();
}
