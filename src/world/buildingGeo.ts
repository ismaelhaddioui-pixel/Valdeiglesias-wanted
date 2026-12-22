import { GeoBuilder, type RGB, type V3 } from '../render/geoBuilder';
import type { BuildingPlan, Facade } from './catastro';
import { polyArea, seeded, triangulate, type Pt } from './polygon';
import type { Height } from './terrain';

export const FLOOR_H = 3.1;
export const CHUNK = 200;

/** Mallas de un trozo de pueblo de CHUNK × CHUNK metros, una por material. */
export interface BuildingChunk {
  key: string; cx: number; cz: number;
  walls: Record<`${Facade}:${'up' | 'gr'}`, GeoBuilder>;
  roof: GeoBuilder;
  /** azoteas, hastiales, pretiles y chimeneas (color liso) */
  plain: GeoBuilder;
}

const hex = (s: string): RGB => [parseInt(s.slice(1, 3), 16) / 255, parseInt(s.slice(3, 5), 16) / 255, parseInt(s.slice(5, 7), 16) / 255];
const WALL_COLOR: Record<Facade, RGB> = { cal: hex('#f3efe6'), ocre: hex('#e2c38e'), granito: hex('#b3ab9d'), ladrillo: hex('#b06244') };
const tint = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];

function newChunk(key: string, cx: number, cz: number): BuildingChunk {
  const walls = {} as BuildingChunk['walls'];
  for (const f of ['cal', 'ocre', 'granito', 'ladrillo'] as Facade[]) { walls[`${f}:up`] = new GeoBuilder(); walls[`${f}:gr`] = new GeoBuilder(); }
  return { key, cx, cz, walls, roof: new GeoBuilder(), plain: new GeoBuilder() };
}

/** Normal de una cara (sistema diestro): (v1 - v0) × (v2 - v0). */
function normalOf(v: V3[]): V3 {
  const [a, b, c] = v as [V3, V3, V3];
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  return [u[1]! * w[2]! - u[2]! * w[1]!, u[2]! * w[0]! - u[0]! * w[2]!, u[0]! * w[1]! - u[1]! * w[0]!];
}
/** Añade la cara mirando hacia 'dir' (le da la vuelta si hace falta). */
function faceToward(g: GeoBuilder, v: V3[], uv: [number, number][], dir: V3, color?: RGB): void {
  const n = normalOf(v);
  if (n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2] < 0) { v = [...v].reverse(); uv = [...uv].reverse(); }
  g.face(v, uv, color);
}

/** Agrupa los edificios por trozos y devuelve también la base y la altura de cada uno (para los choques). */
export function buildChunks(plans: BuildingPlan[], h: Height): { chunks: Map<string, BuildingChunk>; info: BuiltInfo[] } {
  const chunks = new Map<string, BuildingChunk>(), info: BuiltInfo[] = [];
  for (const p of plans) {
    const i = Math.floor(p.box.x / CHUNK), j = Math.floor(p.box.z / CHUNK), key = i + ',' + j;
    let ch = chunks.get(key);
    if (!ch) { ch = newChunk(key, (i + 0.5) * CHUNK, (j + 0.5) * CHUNK); chunks.set(key, ch); }
    info.push(addBuilding(ch, p, h));
  }
  return { chunks, info };
}

export interface BuiltInfo { base: number; ground: number; top: number }

export function addBuilding(ch: BuildingChunk, p: BuildingPlan, h: Height): BuiltInfo {
  const rnd = seeded(p.seed * 31 + 5);
  const { x, z, hw, hd, c, s } = p.box;
  const W = (lx: number, lz: number): [number, number] => [x + lx * c - lz * s, z + lx * s + lz * c];
  // contorno en sentido horario (área negativa): así las paredes miran hacia fuera y la azotea hacia arriba
  let pts: Pt[] = p.kind === 'rect' ? [W(-hw, -hd), W(-hw, hd), W(hw, hd), W(hw, -hd)] : p.pts;
  if (polyArea(pts) > 0) pts = [...pts].reverse();
  let mn = Infinity, mx = -Infinity;
  for (const [px, pz] of pts) { const y = h(px, pz); mn = Math.min(mn, y); mx = Math.max(mx, y); }
  const y0 = mn - 1.2, ground = mx, top = ground + p.floors * FLOOR_H + 0.3, gTop = ground + FLOOR_H;
  const shade: RGB = tint([1, 1, 1], 0.9 + rnd() * 0.12);
  const up = ch.walls[`${p.facade}:up`], gr = ch.walls[`${p.facade}:gr`];
  for (let k = 0; k < pts.length; k++) {
    const [ax, az] = pts[k]!, [bx, bz] = pts[(k + 1) % pts.length]!, L = Math.hypot(bx - ax, bz - az);
    if (L < 0.05) continue;
    const out: V3 = [(bz - az) / L * -1, 0, (bx - ax) / L]; // perpendicular hacia fuera (contorno horario)
    const uu = Math.max(1, Math.round(L / 3.2)), ug = Math.max(0.5, Math.round((L / 6.4) * 2) / 2), v0 = (y0 - ground) / FLOOR_H;
    faceToward(gr, [[ax, y0, az], [bx, y0, bz], [bx, gTop, bz], [ax, gTop, az]], [[0, v0], [ug, v0], [ug, 1], [0, 1]], out, shade);
    if (top > gTop + 0.05) {
      const v1 = (top - gTop) / FLOOR_H;
      faceToward(up, [[ax, gTop, az], [bx, gTop, bz], [bx, top, bz], [ax, top, az]], [[0, 0], [uu, 0], [uu, v1], [0, v1]], out, shade);
    }
  }
  const wallC = WALL_COLOR[p.facade];
  if (p.pitched) {
    // tejado de teja a dos aguas, cumbrera a lo largo del lado largo
    const alongX = hw >= hd, rh = Math.min(hw, hd) * (0.42 + rnd() * 0.13), o = 0.4;
    const P = (lx: number, y: number, lz: number): V3 => { const [px, pz] = W(lx, lz); return [px, y, pz]; };
    const tile = tint([1, 1, 1], 0.9 + rnd() * 0.15);
    const up3: V3 = [0, 1, 0];
    if (alongX) {
      const D = Math.hypot(hd + o, rh + 0.2), Lr = 2 * hw + 2 * o;
      const uv: [number, number][] = [[0, 0], [Lr / 1.6, 0], [Lr / 1.6, D / 1.6], [0, D / 1.6]];
      faceToward(ch.roof, [P(-hw - o, top - 0.2, -hd - o), P(hw + o, top - 0.2, -hd - o), P(hw + o, top + rh, 0), P(-hw - o, top + rh, 0)], uv, up3, tile);
      faceToward(ch.roof, [P(-hw - o, top - 0.2, hd + o), P(hw + o, top - 0.2, hd + o), P(hw + o, top + rh, 0), P(-hw - o, top + rh, 0)], uv, up3, tile);
      faceToward(ch.plain, [P(-hw, top, -hd), P(-hw, top, hd), P(-hw, top + rh, 0)], [[0, 0], [1, 0], [0.5, 1]], P(-1, 0, 0).map((v, i) => v - [x, 0, z][i]!) as V3, wallC);
      faceToward(ch.plain, [P(hw, top, -hd), P(hw, top, hd), P(hw, top + rh, 0)], [[0, 0], [1, 0], [0.5, 1]], P(1, 0, 0).map((v, i) => v - [x, 0, z][i]!) as V3, wallC);
    } else {
      const D = Math.hypot(hw + o, rh + 0.2), Lr = 2 * hd + 2 * o;
      const uv: [number, number][] = [[0, 0], [Lr / 1.6, 0], [Lr / 1.6, D / 1.6], [0, D / 1.6]];
      faceToward(ch.roof, [P(-hw - o, top - 0.2, -hd - o), P(-hw - o, top - 0.2, hd + o), P(0, top + rh, hd + o), P(0, top + rh, -hd - o)], uv, up3, tile);
      faceToward(ch.roof, [P(hw + o, top - 0.2, -hd - o), P(hw + o, top - 0.2, hd + o), P(0, top + rh, hd + o), P(0, top + rh, -hd - o)], uv, up3, tile);
      faceToward(ch.plain, [P(-hw, top, -hd), P(hw, top, -hd), P(0, top + rh, -hd)], [[0, 0], [1, 0], [0.5, 1]], P(0, 0, -1).map((v, i) => v - [x, 0, z][i]!) as V3, wallC);
      faceToward(ch.plain, [P(-hw, top, hd), P(hw, top, hd), P(0, top + rh, hd)], [[0, 0], [1, 0], [0.5, 1]], P(0, 0, 1).map((v, i) => v - [x, 0, z][i]!) as V3, wallC);
    }
    if (rnd() < 0.4) boxAt(ch.plain, W((rnd() - 0.5) * hw * 1.2, (rnd() - 0.5) * hd * 0.8), top, 0.35, rh + 1.2, 0.35, c, s, wallC);
    return { base: y0, ground, top: top + rh };
  }
  // azotea: suelo gris claro y pretil
  const roofY = top + 0.02, flat = hex('#cfc5b2');
  ch.plain.tris(pts.map(([px, pz]) => [px, roofY, pz] as V3), pts.map(([px, pz]) => [px / 2, pz / 2] as [number, number]), triangulate(pts), flat);
  for (let k = 0; k < pts.length; k++) {
    const [ax, az] = pts[k]!, [bx, bz] = pts[(k + 1) % pts.length]!, L = Math.hypot(bx - ax, bz - az);
    if (L < 0.05) continue;
    const out: V3 = [-(bz - az) / L, 0, (bx - ax) / L];
    faceToward(ch.plain, [[ax, top, az], [bx, top, bz], [bx, top + 0.8, bz], [ax, top + 0.8, az]], [[0, 0], [1, 0], [1, 1], [0, 1]], out, wallC);
    faceToward(ch.plain, [[ax, top + 0.8, az], [bx, top + 0.8, bz], [bx - out[0] * 0.2, top + 0.8, bz - out[2] * 0.2], [ax - out[0] * 0.2, top + 0.8, az - out[2] * 0.2]], [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 1, 0], wallC);
  }
  return { base: y0, ground, top: top + 0.8 };
}

/** Caja orientada (chimeneas, etc.). (px,pz) centro de la base. */
export function boxAt(g: GeoBuilder, [px, pz]: [number, number], y: number, hx: number, hy: number, hz: number, c: number, s: number, color: RGB): void {
  const P = (a: number, b: number, yy: number): V3 => [px + a * hx * c - b * hz * s, yy, pz + a * hx * s + b * hz * c];
  const sides: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let k = 0; k < 4; k++) {
    const [a1, b1] = sides[k]!, [a2, b2] = sides[(k + 1) % 4]!;
    const m = P((a1 + a2) / 2, (b1 + b2) / 2, 0), out: V3 = [m[0] - px, 0, m[2] - pz];
    faceToward(g, [P(a1, b1, y), P(a2, b2, y), P(a2, b2, y + hy), P(a1, b1, y + hy)], [[0, 0], [1, 0], [1, 1], [0, 1]], out, color);
  }
  faceToward(g, sides.map(([a, b]) => P(a, b, y + hy)), [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 1, 0], color);
}
