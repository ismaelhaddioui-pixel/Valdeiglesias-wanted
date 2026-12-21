import { OLD_TOWN } from './geo';
import { minAreaRect, polyArea, pointInPoly, seeded, stripBoxes, type OBB, type Pt } from './polygon';
import { onRoad, roadEdgeDist, type RoadNet } from './roads';

export type Facade = 'cal' | 'ocre' | 'granito' | 'ladrillo';

export interface BuildingPlan {
  /** 'rect': casi rectangular, tejado a dos aguas. 'poly': planta irregular, azotea. */
  kind: 'rect' | 'poly';
  box: OBB;
  /** plantas sobre rasante (1–7) */
  floors: number;
  facade: Facade;
  /** lado de la fachada principal en el eje local Z (+1 / -1), 0 si no da a ninguna calle */
  front: number;
  pts: Pt[];
  /** cajas para los choques */
  colliders: OBB[];
  pitched: boolean;
  seed: number;
}

export interface CatastroStats { ok: number; road: number; zone: number }

/** Zonas donde no se levantan edificios del Catastro (plazas, monumentos hechos a mano…). */
export interface Exclusion { x: number; z: number; r: number }

export function pickFacade(d: number, r: number): Facade {
  if (d < 300) return r < 0.35 ? 'granito' : r < 0.8 ? 'cal' : 'ocre';
  if (d < 650) return r < 0.15 ? 'granito' : r < 0.55 ? 'cal' : r < 0.8 ? 'ocre' : 'ladrillo';
  return r < 0.5 ? 'cal' : r < 0.75 ? 'ocre' : 'ladrillo';
}

/** Decodifica una fila de data.cat: [plantas, x1, z1, x2, z2, …] en decímetros. */
export function decodeRow(row: number[]): { floors: number; pts: Pt[] } {
  const pts: Pt[] = [];
  for (let i = 1; i + 1 < row.length; i += 2) pts.push([row[i]! / 10, row[i + 1]! / 10]);
  return { floors: Math.max(1, Math.min(7, row[0] ?? 1)), pts };
}

export function planBuildings(cat: number[][], net: RoadNet, exclusions: Exclusion[] = [], noBuild: Pt[][] = []): { plans: BuildingPlan[]; stats: CatastroStats } {
  const plans: BuildingPlan[] = [], stats: CatastroStats = { ok: 0, road: 0, zone: 0 };
  cat.forEach((row, index) => {
    const { floors, pts } = decodeRow(row);
    if (pts.length < 3) return;
    const area = Math.abs(polyArea(pts));
    if (area < 9) return;
    let cx = 0, cz = 0; for (const [x, z] of pts) { cx += x; cz += z; } cx /= pts.length; cz /= pts.length;
    if (noBuild.some((pg) => pointInPoly(cx, cz, pg)) || exclusions.some((e) => Math.hypot(cx - e.x, cz - e.z) < e.r)) { stats.zone++; return; }
    // los anchos de calle de OSM son aproximados: solo se descarta lo que cae de lleno en la calzada
    // (el resto se queda; la calzada que quede debajo no se ve, y la calle se estrecha como en la realidad)
    const inside = pts.filter(([x, z]) => onRoad(net, x, z, -1.2)).length;
    if (onRoad(net, cx, cz, -0.8) || inside > pts.length / 2) { stats.road++; return; }
    // si el contorno tapa el eje de una calle (Catastro y OSM no cuadran ahí), se quita: si no, cortaría la calle
    if (coversCenterline(net, pts)) { stats.road++; return; }
    let box: OBB;
    try { box = minAreaRect(pts); } catch { return; }
    if (box.hw < 0.8 || box.hd < 0.8) return;
    const rnd = seeded(index * 7919 + 17);
    const facade = pickFacade(Math.hypot(box.x - OLD_TOWN.x, box.z - OLD_TOWN.z), rnd());
    const rect = area / (4 * box.hw * box.hd) > 0.86 && pts.length <= 8;
    let front = 0;
    if (rect) {
      // fachada principal: el lado más cerca de una calle; se gira el rectángulo para que sea el lado +/-Z
      const sides = [[box.hw, 0], [-box.hw, 0], [0, box.hd], [0, -box.hd]].map(([lx, lz]) =>
        roadEdgeDist(net, box.x + lx! * box.c - lz! * box.s, box.z + lx! * box.s + lz! * box.c));
      const min = Math.min(...sides), mi = sides.indexOf(min);
      if (mi < 2) { box = { x: box.x, z: box.z, hw: box.hd, hd: box.hw, c: box.s, s: -box.c }; front = mi === 0 ? 1 : -1; }
      else front = mi === 2 ? 1 : -1;
      if (min > 6) front = 0;
    }
    plans.push({
      kind: rect ? 'rect' : 'poly', box, floors, facade, front, pts,
      colliders: rect ? [box] : stripBoxes(pts, box),
      pitched: rect && rnd() < (floors <= 1 && area < 40 ? 0.95 : 0.85),
      seed: index,
    });
    stats.ok++;
  });
  return { plans, stats };
}

/** ¿El punto cae dentro de algún edificio? (rejilla de 50 m para que sea rápido) */
export function buildingIndex(plans: BuildingPlan[]): (x: number, z: number) => boolean {
  const cell = 50, grid = new Map<string, BuildingPlan[]>();
  for (const p of plans) {
    const r = Math.hypot(p.box.hw, p.box.hd);
    for (let i = Math.floor((p.box.x - r) / cell); i <= Math.floor((p.box.x + r) / cell); i++)
      for (let j = Math.floor((p.box.z - r) / cell); j <= Math.floor((p.box.z + r) / cell); j++) {
        const k = i + ',' + j; let l = grid.get(k); if (!l) { l = []; grid.set(k, l); } l.push(p);
      }
  }
  return (x, z) => (grid.get(Math.floor(x / cell) + ',' + Math.floor(z / cell)) ?? []).some((p) => pointInPoly(x, z, p.pts));
}

/** ¿Algún punto del eje de una calle (cada 1,5 m) cae dentro del contorno? */
export function coversCenterline(net: RoadNet, pts: Pt[]): boolean {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, r = Math.hypot(x1 - x0, z1 - z0) / 2;
  let hit = false;
  net.grid.near(cx, cz, r, (s) => {
    if (hit) return;
    const n = Math.max(1, Math.ceil(s.len / 1.5));
    for (let k = 0; k <= n && !hit; k++) {
      const x = s.ax + s.dx * s.len * (k / n), z = s.az + s.dz * s.len * (k / n);
      if (x >= x0 && x <= x1 && z >= z0 && z <= z1 && pointInPoly(x, z, pts)) hit = true;
    }
  });
  return hit;
}
