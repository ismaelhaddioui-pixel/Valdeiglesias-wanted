// Medición de fluidez: carga, tiempos de fotograma (p50/p95/p99/máx) y tirones al andar y conducir.
// Uso: npm run build && npx vite preview --port 4174 &  luego  node scripts/perf.mjs [ralentizacionCPU] [calidad]
import { chromium } from '@playwright/test';

const slow = Number(process.argv[2] ?? 1), quality = process.argv[3] ?? 'alta', profile = process.argv.includes('--perfil');
const port = process.env.PERF_PORT ?? '4174';
const url = `http://127.0.0.1:${port}/Valdeiglesias-wanted/motor.html${quality === 'baja' ? '?calidad=baja' : ''}`;
const browser = await chromium.launch({ args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const cdp = await page.context().newCDPSession(page);
if (slow > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const t0 = Date.now();
await page.goto(url);
await page.waitForFunction(() => window.__motor?.ready === true, null, { timeout: 240_000 });
const loadMs = Date.now() - t0;
const marks = await page.evaluate(() => performance.getEntriesByType('measure').map((m) => [m.name, Math.round(m.duration)]));

async function sample(label, seconds, setup) {
  await page.evaluate(() => {
    window.__ft = [];
    const gen = (window.__ftGen = (window.__ftGen ?? 0) + 1);
    let last = performance.now();
    const f = (t) => { if (window.__ftGen !== gen) return; window.__ft.push(t - last); last = t; requestAnimationFrame(f); };
    requestAnimationFrame(f);
    // trabajo real de cada fotograma (CPU): del inicio al final del fotograma del motor
    const eng = window.__motor.engine; window.__wk = [];
    if (!window.__wkHook) {
      window.__wkHook = true; let b = 0;
      eng.onBeginFrameObservable.add(() => { b = performance.now(); });
      eng.onEndFrameObservable.add(() => { if (window.__wkOn) window.__wk.push(performance.now() - b); });
    }
    window.__wkOn = true;
  });
  if (setup) await setup();
  await page.waitForTimeout(seconds * 1000);
  const [ft, wk] = await page.evaluate(() => { window.__ftGen++; window.__wkOn = false; return [window.__ft.slice(5), window.__wk.slice(5)]; });
  wk.sort((a, b) => a - b);
  const wq = (p) => wk[Math.min(wk.length - 1, Math.floor(wk.length * p))].toFixed(1);
  ft.sort((a, b) => a - b);
  const q = (p) => ft[Math.min(ft.length - 1, Math.floor(ft.length * p))].toFixed(1);
  return { label, work50: wq(0.5), work95: wq(0.95), workMax: wk.at(-1).toFixed(0), frames: ft.length, fps: Math.round(ft.length / seconds), p50: q(0.5), p95: q(0.95), p99: q(0.99), max: ft.at(-1).toFixed(0), tirones50ms: ft.filter((x) => x > 50).length };
}
const key = (code, down) => page.evaluate(([c, d]) => window.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c })), [code, down]);
const res = [];
res.push(await sample('quieto', 4));
res.push(await sample('andando', 6, async () => { await key('ShiftLeft', true); await key('KeyW', true); }));
await key('KeyW', false); await key('ShiftLeft', false);
// subir al coche más cercano y conducir con curvas
await page.evaluate(() => { const m = window.__motor, c = m.cars[0], f = c.forward, V = c.position.constructor; m.player.ctl.setPosition(c.position.add(new V(f.z * 2.2, 0.8, -f.x * 2.2))); });
await page.waitForTimeout(400); await key('KeyE', true); await key('KeyE', false); await page.waitForTimeout(300);
if (profile) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start'); }
res.push(await sample('conduciendo', 10, async () => {
  await key('KeyW', true);
  (async () => { for (let i = 0; i < 6; i++) { await page.waitForTimeout(700); await key(i % 2 ? 'KeyA' : 'KeyD', true); await page.waitForTimeout(500); await key(i % 2 ? 'KeyA' : 'KeyD', false); } })();
}));
await key('KeyW', false);
if (profile) {
  const { profile: pr } = await cdp.send('Profiler.stop');
  const self = new Map(), total = pr.samples.length, byId = new Map(pr.nodes.map((n) => [n.id, n]));
  const counts = new Map(); for (const id of pr.samples) counts.set(id, (counts.get(id) ?? 0) + 1);
  for (const [id, c] of counts) { const n = byId.get(id), cf = n.callFrame; const k = `${cf.functionName || '(anónima)'} ${cf.url.split('/').pop()}:${cf.lineNumber}`; self.set(k, (self.get(k) ?? 0) + c); }
  const top = [...self].sort((a, b) => b[1] - a[1]).slice(0, 25);
  console.log('Perfil (tiempo propio, conduciendo):');
  for (const [k, c] of top) console.log(`  ${(100 * c / total).toFixed(1).padStart(5)} %  ${k}`);
}
console.log(`CPU x${slow} · calidad ${quality} · carga ${loadMs} ms · errores ${errors.length}`);
console.log('  ' + marks.map(([n, d]) => `${n.replace('carga:', '')} ${d}`).join(' | '));
for (const r of res) console.log(`  ${r.label.padEnd(12)} ${String(r.fps).padStart(3)} fps | trabajo por fotograma p50 ${r.work50}  p95 ${r.work95}  máx ${r.workMax} ms | tirones>50ms: ${r.tirones50ms}`);
await browser.close();
