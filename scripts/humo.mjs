// Prueba de humo del juego (index.html + game.js): arranca, entra en todos los interiores,
// empieza todas las misiones y cambia el tiempo y la hora. Falla si hay cualquier error de JavaScript
// o si falta algún archivo (404).
// Uso: node scripts/humo.mjs   (sirve el repo en un puerto libre; no hace falta compilar nada)
// También falla si historia/*.yaml tiene algo mal (personaje o sitio que no existe, falta un dato...).
// Con --lista escribe historia/LISTA.md (ids de personajes y sitios para quien escribe la historia).
// Con --movil se prueba como en un teléfono (pantalla táctil): el pueblo se guarda de otra forma en la memoria.
// Con --next se prueba next.html (el mismo juego con la capa de next/ encima).
// Opcional: CHROMIUM=/ruta/al/chromium para usar otro navegador.
import { chromium } from '@playwright/test';
import { join } from 'node:path';
import { writeFile } from 'node:fs/promises';
import { REPO, servir } from './servidor.mjs';

const { server, base } = await servir();

const problemas = [];
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage(process.argv.includes('--movil') ? { viewport: { width: 640, height: 320 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } });
// en GitHub el navegador va sin tarjeta gráfica y muy lento: esperas largas
page.setDefaultTimeout(180_000);
page.on('pageerror', (e) => problemas.push(`Error de JavaScript: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') problemas.push(`Consola: ${m.text().slice(0, 300)} ${m.location().url ?? ''}`); });
page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(base)) problemas.push(`Falta un archivo (${r.status()}): ${r.url().slice(base.length)}`); });

const paso = (t) => console.log(`· ${t}`);
const next = process.argv.includes('--next');
await page.goto(base + (next ? 'next.html?calidad=bajo' : 'index.html'));
await page.waitForFunction(() => window.__game && document.querySelector('#go'), null, { timeout: 120_000 });
paso('el juego carga');
await page.waitForFunction(() => !document.getElementById('go').disabled, null, { timeout: 180_000 });
const hist = await page.evaluate(() => ({ errores: window.__game.historia?.errores ?? ['el bloque 28 (historia) no ha arrancado'], misiones: window.__game.historia?.misiones.length ?? 0, personajes: Object.keys(window.__game.historia?.personajes ?? {}).length }));
for (const e of hist.errores) problemas.push(`Historia: ${e}`);
paso(`historia: ${hist.personajes} personajes con frases y ${hist.misiones} misiones nuevas`);
if (process.argv.includes('--lista')) {
  const L = await page.evaluate(() => {
    const g = window.__game, fila = (a, b) => `| \`${a}\` | ${String(b ?? '').replace(/\|/g, '/')} |`;
    const chars = [...new Map(g.CHARS.filter((c) => c.id && c.name).map((c) => [c.id, c])).values()].sort((a, b) => a.id.localeCompare(b.id));
    const poi = Object.values(g.POI).filter((p) => p && p.id && p.name && !p.id.startsWith('q_')).sort((a, b) => a.id.localeCompare(b.id));
    return ['# Personajes y sitios', '', 'Lista sacada del juego con `npm run test:humo -- --lista`. Úsala para escribir `historia/*.yaml`.', '',
      '## Personajes', '', 'En `quien:` va el id. Para ir a donde está un personaje, el sitio es `q_` + su id (por ejemplo `q_lola`).', '', '| id | nombre |', '| --- | --- |', ...chars.map((c) => fila(c.id, c.name)), '',
      '## Sitios', '', 'Para `ir:` y `banda:`. Los que empiezan por `d_` son puertas de locales.', '', '| id | nombre |', '| --- | --- |', ...poi.map((p) => fila(p.id, p.name)), ''].join('\n');
  });
  await writeFile(join(REPO, 'historia', 'LISTA.md'), L);
  paso('escrita historia/LISTA.md');
}
await page.evaluate(() => document.getElementById('go').click()); // sin esperar a «navegaciones»: tras pulsar, el juego ocupa el navegador un buen rato
await page.waitForTimeout(3000);
await page.evaluate(() => document.getElementById('cineSkip')?.click());
await page.waitForTimeout(1500);
paso('partida empezada');

const res = await page.evaluate(async () => {
  const g = window.__game, fallos = [], espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const prueba = async (n, f) => { try { await f(); } catch (e) { fallos.push(`${n}: ${e.message}`); } };
  // game.js solo recoloca lo que ha cambiado: aquí se comprueba que todo lo visible (y hacia donde apunta el sol) está en su sitio
  const colocados = (donde) => {
    const M = new THREE.Matrix4(), mal = new Set();
    g.scene.updateMatrixWorld();
    const mira = (o, padre) => {
      const real = padre.clone().multiply(o.matrixAutoUpdate ? M.compose(o.position, o.quaternion, o.scale) : o.matrix);
      if (real.elements.some((v, i) => Math.abs(v - o.matrixWorld.elements[i]) > 0.01)) mal.add(o.name || o.type);
      for (const h of o.children) if (h.visible) mira(h, real);
    };
    for (const o of g.scene.children) if (o.visible || o === g.sun.target) mira(o, g.scene.matrixWorld);
    if (mal.size) fallos.push(`${donde}: objetos mal colocados (${[...mal].slice(0, 5).join(', ')})`);
  };
  colocados('calle');
  const salas = Object.keys(g.ROOMS);
  for (const id of salas) await prueba(`interior ${id}`, async () => { g.enterRoom(id); await espera(120); colocados(`interior ${id}`); g.exitRoom(); await espera(60); });
  for (const m of g.MISSIONS) await prueba(`misión ${m.id}`, async () => { (m.side ? g.startSide : g.startMission)(m.id); await espera(200); colocados(`misión ${m.id}`); });
  for (const h of [0, 0.25, 0.5, 0.75]) await prueba(`hora ${h}`, async () => { g.setClock(h); await espera(150); });
  await prueba('mapa', async () => { g.toggleMap(); await espera(300); g.toggleMap(); });
  await prueba('móvil', async () => { g.openPhone(); await espera(300); });
  return { fallos, salas: salas.length, misiones: g.MISSIONS.length, info: g.info() };
});
problemas.push(...res.fallos);
await page.waitForTimeout(2000);
if (next && await page.evaluate(() => !window.__next || window.__next.roto || !window.__next.luces.busca())) problemas.push('Next no está activo al acabar la prueba');
paso(`${res.salas} interiores y ${res.misiones} misiones probados`);
paso(`coste del fotograma: ${res.info.calls} llamadas de dibujo, ${(res.info.tris / 1e6).toFixed(2)} millones de triángulos`);

await browser.close();
server.close();
const unicos = [...new Set(problemas)];
if (unicos.length) {
  console.error(`\n${unicos.length} problema(s):\n` + unicos.map((p) => `  - ${p}`).join('\n'));
  process.exit(1);
}
console.log('\nTodo bien: sin errores.');
