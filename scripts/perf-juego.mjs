// Mide cuánto trabaja el procesador en cada fotograma del juego (index.html + game.js) andando y conduciendo.
// Uso: node scripts/perf-juego.mjs [--movil] [--perfil] [--raiz=/otra/copia/del/repo]
//   --perfil  dice qué funciones gastan más y cuáles crean más basura en memoria
//   --raiz    mide otra copia del repo, para comparar antes y después
// Opcional: CHROMIUM=/ruta/al/chromium para usar otro navegador.
import { chromium } from '@playwright/test';
import { resolve } from 'node:path';
import { servir, REPO } from './servidor.mjs';

const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const movil = process.argv.includes('--movil'), perfil = process.argv.includes('--perfil');
const { base, server } = await servir(resolve(arg('raiz') ?? REPO));
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
});
// ventana pequeña: aquí no hay tarjeta gráfica y lo que se mide es el procesador
const page = await browser.newPage(movil ? { viewport: { width: 480, height: 240 }, isMobile: true, hasTouch: true } : { viewport: { width: 480, height: 270 } });
page.setDefaultTimeout(180_000);
page.on('pageerror', (e) => console.error('Error de JavaScript:', e.message));
// siempre los mismos números al azar, para que dos medidas se parezcan
await page.addInitScript(() => {
  let s = 12345; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // sin tarjeta gráfica pintar tarda medio segundo: se preparan todas las órdenes de dibujo, pero no se pintan
  for (const f of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) WebGL2RenderingContext.prototype[f] = () => { };
});
const t0 = Date.now();
await page.goto(base + 'index.html');
await page.waitForFunction(() => window.__game && document.getElementById('go') && !document.getElementById('go').disabled);
const carga = Date.now() - t0;
await page.evaluate(() => document.getElementById('go').click());
await page.waitForTimeout(3000);
await page.evaluate(() => document.getElementById('cineSkip')?.click());
await page.waitForTimeout(4000);

const cdp = await page.context().newCDPSession(page);
const key = (code, down) => page.evaluate(([c, d]) => window.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c, bubbles: true })), [code, down]);
const nombre = (cf) => `${cf.functionName || '(anónima)'} ${cf.url.split('/').pop()}:${cf.lineNumber + 1}`;
async function medir(etiqueta, segundos) {
  if (perfil) {
    await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); await cdp.send('Profiler.start');
    await cdp.send('HeapProfiler.startSampling', { samplingInterval: 8192, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  }
  const m = await page.evaluate(async (s) => {
    const P = window.__game.PERF, a = { ...P };
    await new Promise((r) => setTimeout(r, s * 1000));
    const n = P.n - a.n; return { n, u: (P.u - a.u) / n, r: (P.r - a.r) / n, x: (P.x - a.x) / n, info: window.__game.info(), coche: !!window.__game.player.car };
  }, segundos);
  console.log(`${etiqueta.padEnd(12)} ${String(m.n).padStart(4)} fotogramas | juego ${m.u.toFixed(2)} ms | dibujo ${m.r.toFixed(2)} ms | radar ${m.x.toFixed(2)} ms | ${m.info.calls} llamadas, ${(m.info.tris / 1e6).toFixed(2)} M triángulos${m.coche ? ' (en coche)' : ''}`);
  if (!perfil) return;
  const { profile } = await cdp.send('Profiler.stop'), byId = new Map(profile.nodes.map((n) => [n.id, n])), self = new Map();
  for (const id of profile.samples) { const k = nombre(byId.get(id).callFrame); self.set(k, (self.get(k) ?? 0) + 1); }
  console.log('  Tiempo propio:');
  for (const [k, c] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 30)) console.log(`  ${(100 * c / profile.samples.length).toFixed(1).padStart(5)} %  ${k}`);
  const { profile: heap } = await cdp.send('HeapProfiler.stopSampling'), mem = new Map(); let total = 0;
  (function suma(n) { const k = nombre(n.callFrame); mem.set(k, (mem.get(k) ?? 0) + n.selfSize); total += n.selfSize; n.children.forEach(suma); })(heap.head);
  console.log(`  Memoria creada: ${(total / m.n / 1024).toFixed(0)} KB por fotograma`);
  for (const [k, c] of [...mem].sort((a, b) => b[1] - a[1]).slice(0, 20)) console.log(`  ${(c / m.n / 1024).toFixed(1).padStart(7)} KB  ${k}`);
}
console.log(`carga ${(carga / 1000).toFixed(1)} s`);
await medir('quieto', 8);
await key('KeyW', true); await medir('andando', 8); await key('KeyW', false);
await page.evaluate(() => { const g = window.__game, c = g.cars.find((v) => !v.police && !v.isTruck); g.player.x = c.x + Math.cos(c.yaw) * 2; g.player.z = c.z - Math.sin(c.yaw) * 2; g.player.y = g.hgt(g.player.x, g.player.z); });
await key('KeyE', true); await key('KeyE', false); await page.waitForTimeout(800);
await key('KeyW', true); await medir('conduciendo', 10); await key('KeyW', false);
await browser.close(); server.close();
