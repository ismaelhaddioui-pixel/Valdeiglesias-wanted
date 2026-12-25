// Va antes que game.js: pide la comarca a escala real (relieve, carreteras, casas, monte) mientras el juego baja el pueblo.
// Si algo falla, el juego sigue con su mapa de siempre.
(function () {
  if (/[?&]comarca=0/.test(location.search)) return;
  // Obra inventada del juego sobre el mapa real: explanadas [x, z, medio ancho, medio fondo, altura, talud] y accesos nuevos
  const EXPL = { central: [3340, 300, 235, 150, -71, 70], pista: [2900, -1270, 460, 42, 4, 80], base: [2900, -1165, 200, 66, 4, 70], finca: [-1400, 165, 165, 105, 13, 45], romeria: [1072, -4372, 34, 16, -28.4, 16], mansion: [490, 1690, 62, 52, 131, 40], monasterio: [6502, -396, 45, 36, -118, 18] };
  const VIAS = [['service', 'Acceso a la central', [3320, 598, 3322, 540, 3330, 452]], ['service', 'Camino de la base aérea', [3108, 300, 3040, 262, 2900, 180, 2740, 80, 2590, -20, 2440, -110, 2330, -220, 2270, -340, 2260, -460, 2300, -590, 2390, -720, 2500, -850, 2590, -970, 2660, -1060, 2690, -1102]],
    ['service', 'Camino de la finca', [-1383, -129.8, -1392, -90, -1400, 58]], ['service', 'Subida a la mansión', [-216.8, 1370.1, -150, 1420, -60, 1475, 40, 1535, 140, 1590, 240, 1632, 340, 1662, 428, 1682]]];
  const suave = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  /** Allana una cuadrícula de relieve bajo las explanadas y los accesos. */
  function allana(E) {
    const { x0, z0, dx, nx, nz, h, base = 0 } = E, H = (x, z) => { const fx = (x - x0) / dx, fz = (z - z0) / dx, i = Math.max(0, Math.min(nx - 2, fx | 0)), j = Math.max(0, Math.min(nz - 2, fz | 0)), u = fx - i, v = fz - j; return (h[j * nx + i] * (1 - u) + h[j * nx + i + 1] * u) * (1 - v) + (h[(j + 1) * nx + i] * (1 - u) + h[(j + 1) * nx + i + 1] * u) * v; };
    const zona = (a, b, c, d, f) => { for (let j = Math.max(0, Math.floor((b - z0) / dx)); j <= Math.min(nz - 1, Math.ceil((d - z0) / dx)); j++) for (let i = Math.max(0, Math.floor((a - x0) / dx)); i <= Math.min(nx - 1, Math.ceil((c - x0) / dx)); i++) f(j * nx + i, x0 + i * dx, z0 + j * dx); };
    for (const [x, z, w, d, y, m] of Object.values(EXPL)) zona(x - w - m, z - d - m, x + w + m, z + d + m, (k, a, b) => { const q = Math.hypot(Math.max(0, Math.abs(a - x) - w), Math.max(0, Math.abs(b - z) - d)); h[k] += (y + base - h[k]) * (1 - suave(14, m, q)); });
    for (const [, , p] of VIAS) { const P = []; for (let i = 0; i + 3 < p.length; i += 2) { const L = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]), n = Math.max(1, Math.round(L / 12)); for (let k = 0; k < n; k++) P.push([p[i] + (p[i + 2] - p[i]) * k / n, p[i + 1] + (p[i + 3] - p[i + 1]) * k / n]); } P.push(p.slice(-2)); let Y = P.map((q) => H(...q)); for (let r = 0; r < 60; r++) Y = Y.map((v, i) => i && i < Y.length - 1 ? (Y[i - 1] + v * 2 + Y[i + 1]) / 4 : v);
      const S = new Map(); P.forEach(([x, z], i) => zona(x - 46, z - 46, x + 46, z + 46, (k, a, b) => { const q = Math.hypot(a - x, b - z), v = S.get(k); if (q < 46 && (!v || q < v[0])) S.set(k, [q, Y[i]]); })); for (const [k, [q, y]] of S) h[k] += (y - h[k]) * (1 - suave(20, 46, q)); }
  }
  const des = (q) => { const p = q.slice(); for (let i = 2; i < p.length; i++) p[i] += p[i - 2]; return p; };
  const baja = async (u, que) => { for (let i = 0; ; i++) try { const r = await fetch(u, i ? { cache: 'reload' } : undefined); if (!r.ok) throw new Error(r.status); return await r[que](); } catch (e) { if (i > 1) throw e; await new Promise((s) => setTimeout(s, 800 * (i + 1))); } };
  window.__esperaCom = new Promise((r) => { window.__comLista = r; }); // Next arranca cuando el juego ya tiene la comarca, llegue antes o después
  window.__comarca = Promise.all([baja('next/comarca/datos.json', 'json'), baja('next/comarca/alturas.bin', 'arrayBuffer'), import('./via.js')]).then(([d, b, M]) => {
    const n = d.elev.nx * d.elev.nz, h = Float32Array.from(new Int16Array(b, 0, n), (v) => v / 10), copa = new Uint8Array(b, n * 2); if (copa.length !== n) throw new Error('relieve incompleto');
    const E = { ...d.elev, h, base: 0 }; allana(E); for (const [x, z, w, e] of Object.values(EXPL)) for (let j = Math.ceil((z - e - 12 - E.z0) / 25); j <= (z + e + 12 - E.z0) / 25; j++) for (let i = Math.ceil((x - w - 12 - E.x0) / 25); i <= (x + w + 12 - E.x0) / 25; i++) copa[j * E.nx + i] = 0;
    const alt = (x, z) => { const fx = (x - E.x0) / 25, fz = (z - E.z0) / 25, i = Math.max(0, Math.min(E.nx - 2, fx | 0)), j = Math.max(0, Math.min(E.nz - 2, fz | 0)), u = Math.max(0, Math.min(1, fx - i)), v = Math.max(0, Math.min(1, fz - j)), k = j * E.nx + i; return (h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + E.nx] * (1 - u) + h[k + E.nx + 1] * u) * v; };
    const via = M.creaVia(alt), S = new Map(); for (let q = 0; q < via.n; q += 2) if (via.x[q] > 965 && !via.tunel[q]) for (let j = Math.floor((via.z[q] - 60 - E.z0) / 25); j <= (via.z[q] + 60 - E.z0) / 25; j++) for (let i = Math.floor((via.x[q] - 60 - E.x0) / 25); i <= (via.x[q] + 60 - E.x0) / 25; i++) { if (i < 0 || j < 0 || i >= E.nx || j >= E.nz) continue; const k = j * E.nx + i, r = Math.hypot(E.x0 + i * 25 - via.x[q], E.z0 + j * 25 - via.z[q]), y = via.y[q] - .55; if (r < 20) copa[k] = 0; const tope = y + Math.max(0, r - 17) * .95; if (tope < (S.get(k) ?? 1e9)) S.set(k, tope); if (r < 19 && h[k] < y && y - h[k] < 2.2 && y > d.agua + 1) S.set(k, y + 1e4); }
    for (const [k, y] of S) h[k] = y > 5000 ? y - 1e4 : Math.min(h[k], y); // trinchera y terraplén
    return { ...d, copa, via, allana, expl: EXPL, elev: E, calles: [...d.calles.map(([t, n, p]) => [t, n, des(p).map((v) => v / 10)]), ...VIAS], pistas: d.pistas.map(([t, n, p]) => [t, n, des(p)]), lago: des(d.lago), picadas: des(d.picadas) };
  }).catch((e) => { console.warn('Next: sin la comarca, se queda el mapa corto:', e.message); return null; });
})();
