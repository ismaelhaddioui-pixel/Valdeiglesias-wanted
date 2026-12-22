import { GeoBuilder, type RGB, type V3 } from '../render/geoBuilder';
import { OLD_TOWN } from './geo';
import type { RoadNet, RoadSeg } from './roads';
import type { Height } from './terrain';

export interface RoadMeshes { asphalt: GeoBuilder; cobble: GeoBuilder; walk: GeoBuilder; shoulder: GeoBuilder; paint: GeoBuilder }

const WHITE: RGB = [1, 1, 1];
const URBAN = /^(residential|tertiary|secondary|unclassified)$/;

function quadUp(g: GeoBuilder, q: V3[], us: number, color: RGB): void {
  // proyección en planta para las UV (textura continua entre tramos)
  const uv = q.map(([x, , z]) => [x / us, z / us] as [number, number]);
  const [a, b, c] = q as [V3, V3, V3];
  const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
  if (ny < 0) g.face([...q].reverse(), [...uv].reverse(), color); else g.face(q, uv, color);
}

/** Banda a lo largo de un tramo, pegada al terreno cada 'step' metros. */
function strip(g: GeoBuilder, h: Height, s: RoadSeg, hw: number, off: number, us: number, color = WHITE, t0 = 0, t1 = s.len, step = 5, lat = 0): void {
  const nx = -s.dz, nz = s.dx, n = Math.max(1, Math.ceil((t1 - t0) / step));
  const P = (t: number, l: number): V3 => { const x = s.ax + s.dx * t + nx * l, z = s.az + s.dz * t + nz * l; return [x, h(x, z) + off, z]; };
  for (let i = 0; i < n; i++) {
    const ta = t0 + ((t1 - t0) * i) / n, tb = t0 + ((t1 - t0) * (i + 1)) / n;
    quadUp(g, [P(ta, lat + hw), P(tb, lat + hw), P(tb, lat - hw), P(ta, lat - hw)], us, color);
  }
}

/** Disco en un cruce, para que las uniones entre tramos no tengan huecos. */
function fan(g: GeoBuilder, h: Height, x: number, z: number, r: number, off: number, us: number, n = 12): void {
  const P = (rr: number, a: number): V3 => { const px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr; return [px, h(px, pz) + off, pz]; };
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
    quadUp(g, [P(0, 0), P(r, a0), P(r, a1)], us, WHITE);
  }
}

export function buildRoadGeo(net: RoadNet, h: Height): RoadMeshes {
  const m: RoadMeshes = { asphalt: new GeoBuilder(), cobble: new GeoBuilder(), walk: new GeoBuilder(), shoulder: new GeoBuilder(), paint: new GeoBuilder() };
  const townD = (x: number, z: number): number => Math.hypot(x - OLD_TOWN.x, z - OLD_TOWN.z);
  const line: RGB = [0.96, 0.96, 0.92], edgeStone: RGB = [0.61, 0.58, 0.51], edge: RGB = [0.85, 0.82, 0.76];
  for (const s of net.segs) {
    const ped = s.type === 'pedestrian' || s.type === 'living_street';
    const td = townD((s.ax + s.bx) / 2, (s.az + s.bz) / 2), nearOld = td < 330;
    if (td < 620 && URBAN.test(s.type)) strip(m.walk, h, s, s.w / 2 + 1.8, 0.22, 2.4);
    else if (!ped) strip(m.shoulder, h, s, s.w / 2 + 0.9, 0.21, 3.5);
    strip(ped || (nearOld && s.type === 'residential' && s.w <= 6) ? m.cobble : m.asphalt, h, s, s.w / 2, 0.3, ped ? 1.8 : 7);
    if (!ped && (s.type === 'primary' || s.type === 'secondary' || (nearOld && s.type === 'residential'))) {
      const stone = nearOld && s.type === 'residential', ew = stone ? 0.13 : 0.09;
      strip(m.paint, h, s, ew, 0.37, 1, stone ? edgeStone : edge, 0, s.len, 5, s.w / 2 - 0.18);
      strip(m.paint, h, s, ew, 0.37, 1, stone ? edgeStone : edge, 0, s.len, 5, -s.w / 2 + 0.18);
    }
    if (/trunk|primary|secondary/.test(s.type)) for (let t = 3; t < s.len - 3; t += 8) strip(m.paint, h, s, 0.09, 0.34, 1, line, t, Math.min(t + 4, s.len), 4);
    if (/trunk|primary/.test(s.type)) { strip(m.paint, h, s, 0.08, 0.34, 1, line, 0, s.len, 6, s.w / 2 - 0.4); strip(m.paint, h, s, 0.08, 0.34, 1, line, 0, s.len, 6, -s.w / 2 + 0.4); }
  }
  for (const n of net.nodes) {
    let w = 0, ped = true, urban = false;
    for (const s of n.segs) {
      w = Math.max(w, s.w);
      if (s.type !== 'pedestrian' && s.type !== 'living_street') ped = false;
      if (townD((s.ax + s.bx) / 2, (s.az + s.bz) / 2) < 620 && URBAN.test(s.type)) urban = true;
    }
    const nearOld = townD(n.x, n.z) < 330;
    if (urban) fan(m.walk, h, n.x, n.z, w / 2 + 1.8, 0.22, 2.4);
    else if (!ped) fan(m.shoulder, h, n.x, n.z, w / 2 + 0.9, 0.21, 3.5);
    fan(ped || (nearOld && w <= 6) ? m.cobble : m.asphalt, h, n.x, n.z, w / 2, 0.3, ped ? 1.8 : 7);
    // pasos de cebra en los cruces del centro
    const drive = n.segs.filter((s) => s.drive);
    if (drive.length >= 3 && townD(n.x, n.z) < 600) for (const s of drive) {
      if (s.len < 20 || s.w < 6) continue;
      const t0 = s.na === n.id ? s.w / 2 + 2 : s.len - s.w / 2 - 4;
      for (let l = -s.w / 2 + 0.6; l < s.w / 2 - 0.4; l += 1) strip(m.paint, h, s, 0.25, 0.35, 1, line, t0, t0 + 2, 2, l);
    }
  }
  return m;
}
