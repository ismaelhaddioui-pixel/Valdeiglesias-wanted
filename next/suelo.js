// Altura real del suelo dibujado (calzada, acera, plaza), no la del terreno: el juego apoya a la gente en el terreno, que está
// entre 5 y 35 cm por debajo, y se les hundían los pies. Se saca de los propios triángulos de las calles, una vez.
const C = 4;
export function creaSuelo(mallas, hgt, cx, cz, radio = 950, lejos = null) {
  const celdas = new Map(), P = []; let n = 0;
  for (const m of mallas) {
    const G = m?.geometry; if (!G?.attributes.position.array || (G.index && !G.index.array)) continue; // en el móvil el juego suelta los datos al subirlos a la gráfica
    const p = G.attributes.position.array, ix = G.index?.array, N = (ix ? ix.length : p.length / 3);
    for (let i = 0; i < N; i += 3) {
      const a = (ix ? ix[i] : i) * 3, b = (ix ? ix[i + 1] : i + 1) * 3, c = (ix ? ix[i + 2] : i + 2) * 3, ax = p[a], az = p[a + 2]; if (Math.abs(ax - cx) > radio || Math.abs(az - cz) > radio) continue;
      const bx = p[b], bz = p[b + 2], dx = p[c], dz = p[c + 2], det = (bz - dz) * (ax - dx) + (dx - bx) * (az - dz); if (Math.abs(det) < 1e-4) continue;
      const k = P.length; P.push(ax, p[a + 1], az, bx, p[b + 1], bz, dx, p[c + 1], dz, 1 / det); n++;
      for (let u = Math.floor(Math.min(ax, bx, dx) / C); u <= Math.max(ax, bx, dx) / C; u++) for (let v = Math.floor(Math.min(az, bz, dz) / C); v <= Math.max(az, bz, dz) / C; v++) { const q = (u + 4000) * 8000 + v + 4000; let L = celdas.get(q); if (!L) celdas.set(q, L = []); L.push(k); }
    }
  }
  const T = new Float32Array(P);
  /** Cuánto sube el firme sobre el terreno en ese punto (0 si es campo). */
  const firme = (x, z) => {
    if (lejos && (Math.abs(x - cx) > radio || Math.abs(z - cz) > radio)) return lejos(x, z);
    const L = celdas.get((Math.floor(x / C) + 4000) * 8000 + Math.floor(z / C) + 4000), h = hgt(x, z); let y = 0; if (!L) return 0;
    for (const k of L) { const dx = x - T[k + 6], dz = z - T[k + 8], i = T[k + 9], a = ((T[k + 5] - T[k + 8]) * dx + (T[k + 6] - T[k + 3]) * dz) * i, b = ((T[k + 8] - T[k + 2]) * dx + (T[k] - T[k + 6]) * dz) * i, c = 1 - a - b; if (a < -.001 || b < -.001 || c < -.001) continue; const q = a * T[k + 1] + b * T[k + 4] + c * T[k + 7] - h; if (q > y && q < 1.2) y = q; }
    return y;
  };
  firme.triangulos = n; return firme;
}

/** Se llama en cada fotograma antes de pintar: hay que leer las calles antes de que se suban a la gráfica. */
export function preparaSuelo(g) {
  const enCalle = (x, z) => (g.roadHitEx(x, z, 0) ? .305 : g.roadHitEx(x, z, 1.5) ? .225 : 0), L = g.scene.userData.suelo; if (g.firme || !L || !g.POI?.castillo) return; const P = g.POI, f = creaSuelo(L, g.hgt, (P.castillo.x + P.iglesia.x) / 2, (P.castillo.z + P.iglesia.z) / 2, 950, g.COM ? enCalle : null);
  g.firme = f.triangulos ? f : enCalle; g.firme.triangulos = f.triangulos;
}
