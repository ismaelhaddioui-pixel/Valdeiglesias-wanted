import { HeightField } from './heightField';
import { LAKE, clamp, lerp } from './geo';
import type { ElevationRaster } from './types';

/** Altura del suelo en (x,z), en metros relativos a la cota base del MDT. */
export type Height = (x: number, z: number) => number;

export function makeHeight(raster: ElevationRaster): Height {
  const f = new HeightField(raster);
  const { x0, z0, dx, dz, nx, nz } = raster;
  return (x, z) => f.sample(clamp(x, x0, x0 + (nx - 1) * dx), clamp(z, z0, z0 + (nz - 1) * dz));
}

/** Cota del agua del pantano: el MDT ya trae la lámina de agua plana, se toma la mínima cerca del centro. */
export function lakeLevel(h: Height): number {
  let m = Infinity;
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) m = Math.min(m, h(LAKE.x + i * 60, LAKE.z + j * 40));
  return m + 0.4;
}

export type RGB = [number, number, number];
const hex = (s: string): RGB => [parseInt(s.slice(1, 3), 16) / 255, parseInt(s.slice(3, 5), 16) / 255, parseInt(s.slice(5, 7), 16) / 255];
const PASTO = hex('#a99b65'), MONTE = hex('#78864f'), SECO = hex('#b9a476'), ROCA = hex('#928a7a');

/** Color del terreno: pasto seco, matorral y roca según pendiente y ruido (igual que la versión de Codex en game.js). */
export function groundColor(x: number, z: number, y: number, ny: number): RGB {
  const n = 0.5 + 0.2 * Math.sin(x * 0.0017 + z * 0.0009) + 0.16 * Math.sin(z * 0.0031 - x * 0.0011) + 0.08 * Math.cos((x + z) * 0.006);
  const veg = clamp(n + clamp((y + 22) / 160, -0.12, 0.12), 0.08, 0.84), rock = clamp((0.94 - ny) * 1.65, 0, 0.48), dry = clamp(0.2 + (y + 55) / 360, 0.08, 0.46);
  return [0, 1, 2].map((k) => lerp(lerp(lerp(PASTO[k]!, MONTE[k]!, veg), SECO[k]!, dry), ROCA[k]!, rock)) as RGB;
}

export interface TerrainTile { positions: number[]; normals: number[]; colors: number[]; uvs: number[]; indices: number[] }

/** Malla de una parcela cuadrada de terreno (cx,cz centro, size lado, n divisiones). */
export function terrainTile(h: Height, cx: number, cz: number, size: number, n: number, drop = 0): TerrainTile {
  const positions: number[] = [], normals: number[] = [], colors: number[] = [], uvs: number[] = [], indices: number[] = [];
  const e = Math.max(2, size / n / 2);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const x = cx - size / 2 + (size * i) / n, z = cz - size / 2 + (size * j) / n, y = h(x, z) - drop;
    const gx = h(x - e, z) - h(x + e, z), gz = h(x, z - e) - h(x, z + e), l = Math.hypot(gx, 2 * e, gz), ny = (2 * e) / l;
    positions.push(x, y, z); normals.push(gx / l, ny, gz / l); uvs.push(x / 9, z / 9);
    const c = groundColor(x, z, y, ny); colors.push(c[0], c[1], c[2], 1);
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1;
    indices.push(a, c, b, b, c, d); // antihorario visto desde arriba (sistema diestro, y hacia arriba)
  }
  return { positions, normals, colors, uvs, indices };
}
