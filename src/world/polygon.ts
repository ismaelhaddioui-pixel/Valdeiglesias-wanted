export type Pt = [number, number];

export function polyArea(p: Pt[]): number {
  let a = 0;
  for (let i = 0; i < p.length; i++) { const [ax, az] = p[i]!, [bx, bz] = p[(i + 1) % p.length]!; a += ax * bz - bx * az; }
  return a / 2;
}

export function pointInPoly(x: number, z: number, p: Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i]!, [xj, zj] = p[j]!;
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/** Rectángulo orientado: centro (x,z), semiejes (hw,hd) y eje local X = (c,s). */
export interface OBB { x: number; z: number; hw: number; hd: number; c: number; s: number }

/** Rectángulo orientado de área mínima alineado con alguna arista del polígono. */
export function minAreaRect(p: Pt[]): OBB & { area: number } {
  let cx = 0, cz = 0; for (const [x, z] of p) { cx += x; cz += z; } cx /= p.length; cz /= p.length;
  let best: (OBB & { area: number }) | null = null;
  for (let i = 0; i < p.length; i++) {
    const [ax, az] = p[i]!, [bx, bz] = p[(i + 1) % p.length]!, l = Math.hypot(bx - ax, bz - az);
    if (l < 0.3) continue;
    const c = (bx - ax) / l, s = (bz - az) / l;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const [x, z] of p) {
      const lx = (x - cx) * c + (z - cz) * s, lz = -(x - cx) * s + (z - cz) * c;
      x0 = Math.min(x0, lx); x1 = Math.max(x1, lx); z0 = Math.min(z0, lz); z1 = Math.max(z1, lz);
    }
    const area = (x1 - x0) * (z1 - z0);
    if (!best || area < best.area) {
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      best = { x: cx + mx * c - mz * s, z: cz + mx * s + mz * c, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, c, s, area };
    }
  }
  if (!best) throw new Error('Polígono degenerado');
  return best;
}

/** Triangulación por recorte de orejas (polígonos simples, pequeños). Devuelve índices. */
export function triangulate(p: Pt[]): number[] {
  const n = p.length; if (n < 3) return [];
  const ccw = polyArea(p) > 0;
  const idx = Array.from({ length: n }, (_, i) => i), out: number[] = [];
  const cross = (a: Pt, b: Pt, c: Pt): number => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const inTri = (q: Pt, a: Pt, b: Pt, c: Pt): boolean => {
    const d1 = cross(a, b, q), d2 = cross(b, c, q), d3 = cross(c, a, q);
    return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
  };
  let guard = 0;
  while (idx.length > 3 && guard++ < n * n) {
    let cut = false;
    for (let i = 0; i < idx.length; i++) {
      const i0 = idx[(i + idx.length - 1) % idx.length]!, i1 = idx[i]!, i2 = idx[(i + 1) % idx.length]!;
      const a = p[i0]!, b = p[i1]!, c = p[i2]!, cr = cross(a, b, c);
      if (ccw ? cr <= 1e-9 : cr >= -1e-9) continue;
      let ear = true;
      for (const j of idx) if (j !== i0 && j !== i1 && j !== i2 && inTri(p[j]!, a, b, c)) { ear = false; break; }
      if (!ear) continue;
      out.push(i0, i1, i2); idx.splice(i, 1); cut = true; break;
    }
    if (!cut) break; // polígono raro: lo que quede se cierra en abanico
  }
  for (let i = 1; i + 1 < idx.length; i++) out.push(idx[0]!, idx[i]!, idx[i + 1]!);
  return out;
}

/** Parte un polígono en franjas rectangulares (para choques), a lo largo de su eje largo. */
export function stripBoxes(p: Pt[], r: OBB, step = 2.5): OBB[] {
  const alongX = r.hw >= r.hd, L = alongX ? r.hw : r.hd;
  const n = Math.max(1, Math.round((2 * L) / step)), w = (2 * L) / n;
  const ax: Pt = alongX ? [r.c, r.s] : [-r.s, r.c], ay: Pt = alongX ? [-r.s, r.c] : [r.c, r.s];
  const out: OBB[] = [];
  for (let k = 0; k < n; k++) {
    const u = -L + (k + 0.5) * w, xs: number[] = [];
    for (let i = 0; i < p.length; i++) {
      const p0 = p[i]!, p1 = p[(i + 1) % p.length]!;
      const u0 = (p0[0] - r.x) * ax[0] + (p0[1] - r.z) * ax[1], u1 = (p1[0] - r.x) * ax[0] + (p1[1] - r.z) * ax[1];
      if ((u0 <= u) === (u1 <= u)) continue;
      const t = (u - u0) / (u1 - u0);
      const v0 = (p0[0] - r.x) * ay[0] + (p0[1] - r.z) * ay[1], v1 = (p1[0] - r.x) * ay[0] + (p1[1] - r.z) * ay[1];
      xs.push(v0 + (v1 - v0) * t);
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const v = (xs[i]! + xs[i + 1]!) / 2, hv = (xs[i + 1]! - xs[i]!) / 2;
      if (hv < 0.3) continue;
      out.push({ x: r.x + ax[0] * u + ay[0] * v, z: r.z + ax[1] * u + ay[1] * v, hw: w / 2, hd: hv, c: ax[0], s: ax[1] });
    }
  }
  return out;
}

/** Generador pseudoaleatorio con semilla (mulberry32): el pueblo sale igual en cada carga. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
