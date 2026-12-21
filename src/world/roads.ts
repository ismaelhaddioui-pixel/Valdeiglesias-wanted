import type { RoadRecord } from './types';

export const ROAD_W: Record<string, number> = { trunk: 10, primary: 9, secondary: 8, tertiary: 7.5, unclassified: 6.5, residential: 6, living_street: 5, pedestrian: 5.5, service: 4.5 };
export const ROAD_V: Record<string, number> = { trunk: 17, primary: 14, secondary: 11, tertiary: 10, unclassified: 9, residential: 7.5, living_street: 5, pedestrian: 0, service: 6 };

export interface RoadSeg {
  ax: number; az: number; bx: number; bz: number;
  /** dirección unitaria de A a B */
  dx: number; dz: number;
  len: number;
  /** ancho de la calzada en metros */
  w: number;
  type: string;
  name: string;
  drive: boolean;
  na: number; nb: number;
}
export interface RoadNode { id: number; x: number; z: number; segs: RoadSeg[] }
export interface RoadNet { segs: RoadSeg[]; nodes: RoadNode[]; grid: SegGrid }

/** Rejilla espacial para buscar tramos cercanos rápido. */
export class SegGrid {
  private readonly cells = new Map<string, RoadSeg[]>();
  constructor(private readonly size = 40) {}
  add(s: RoadSeg): void {
    const m = s.w / 2 + 3;
    const x0 = Math.floor((Math.min(s.ax, s.bx) - m) / this.size), x1 = Math.floor((Math.max(s.ax, s.bx) + m) / this.size);
    const z0 = Math.floor((Math.min(s.az, s.bz) - m) / this.size), z1 = Math.floor((Math.max(s.az, s.bz) + m) / this.size);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
      const k = i + ',' + j; let c = this.cells.get(k); if (!c) { c = []; this.cells.set(k, c); } c.push(s);
    }
  }
  near(x: number, z: number, r: number, fn: (s: RoadSeg) => void): void {
    const seen = new Set<RoadSeg>();
    for (let i = Math.floor((x - r) / this.size); i <= Math.floor((x + r) / this.size); i++)
      for (let j = Math.floor((z - r) / this.size); j <= Math.floor((z + r) / this.size); j++)
        for (const s of this.cells.get(i + ',' + j) ?? []) if (!seen.has(s)) { seen.add(s); fn(s); }
  }
}

/** Distancia del punto al eje del tramo. */
export function segDist(s: RoadSeg, x: number, z: number): { d: number; t: number } {
  const px = x - s.ax, pz = z - s.az, t = Math.max(0, Math.min(s.len, px * s.dx + pz * s.dz));
  return { d: Math.hypot(px - s.dx * t, pz - s.dz * t), t };
}

export function buildRoadNet(roads: RoadRecord[]): RoadNet {
  const segs: RoadSeg[] = [], nodes: RoadNode[] = [], ids = new Map<string, number>(), grid = new SegGrid();
  const node = (x: number, z: number): number => {
    const k = Math.round(x * 2) + ',' + Math.round(z * 2);
    let id = ids.get(k);
    if (id === undefined) { id = nodes.length; nodes.push({ id, x, z, segs: [] }); ids.set(k, id); }
    return id;
  };
  for (const [type, name, pts] of roads) {
    const w = ROAD_W[type] ?? 6;
    for (let i = 0; i + 3 < pts.length; i += 2) {
      const ax = pts[i]!, az = pts[i + 1]!, bx = pts[i + 2]!, bz = pts[i + 3]!, len = Math.hypot(bx - ax, bz - az);
      if (len < 0.3) continue;
      const s: RoadSeg = { ax, az, bx, bz, dx: (bx - ax) / len, dz: (bz - az) / len, len, w, type, name, drive: (ROAD_V[type] ?? 8) > 0, na: node(ax, az), nb: node(bx, bz) };
      segs.push(s); nodes[s.na]!.segs.push(s); nodes[s.nb]!.segs.push(s); grid.add(s);
    }
  }
  return { segs, nodes, grid };
}

/** ¿El punto (x,z) está sobre la calzada (más un margen, que puede ser negativo)? */
export function onRoad(net: RoadNet, x: number, z: number, margin: number): boolean {
  let hit = false;
  net.grid.near(x, z, 14, (s) => { if (!hit && segDist(s, x, z).d < s.w / 2 + margin) hit = true; });
  return hit;
}

/** Distancia al borde de la calzada más cercana (negativa si está encima). */
export function roadEdgeDist(net: RoadNet, x: number, z: number, r = 30): number {
  let best = Infinity;
  net.grid.near(x, z, r, (s) => { best = Math.min(best, segDist(s, x, z).d - s.w / 2); });
  return best;
}
