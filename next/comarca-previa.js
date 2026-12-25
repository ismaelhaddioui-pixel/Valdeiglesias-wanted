// Va antes que game.js: pide la comarca a escala real (relieve, carreteras, casas, monte) mientras el juego baja el pueblo.
// Si algo falla, el juego sigue con su mapa de siempre.
(function () {
  if (/[?&]comarca=0/.test(location.search)) return;
  const des = (q) => { const p = q.slice(); for (let i = 2; i < p.length; i++) p[i] += p[i - 2]; return p; };
  const baja = async (u, que) => { for (let i = 0; ; i++) try { const r = await fetch(u, i ? { cache: 'reload' } : undefined); if (!r.ok) throw new Error(r.status); return await r[que](); } catch (e) { if (i > 1) throw e; await new Promise((s) => setTimeout(s, 800 * (i + 1))); } };
  window.__comarca = Promise.all([baja('next/comarca/datos.json', 'json'), baja('next/comarca/alturas.bin', 'arrayBuffer')]).then(([d, b]) => {
    const n = d.elev.nx * d.elev.nz, h = Float32Array.from(new Int16Array(b, 0, n), (v) => v / 10), copa = new Uint8Array(b, n * 2); if (copa.length !== n) throw new Error('relieve incompleto');
    return { ...d, copa, elev: { ...d.elev, h, base: 0 }, calles: d.calles.map(([t, n, p]) => [t, n, des(p).map((v) => v / 10)]), pistas: d.pistas.map(([t, n, p]) => [t, n, des(p)]), lago: des(d.lago), picadas: des(d.picadas) };
  }).catch((e) => { console.warn('Next: sin la comarca, se queda el mapa corto:', e.message); return null; });
})();
