import type { RoadNet, RoadSeg } from './roads';

export interface Step { seg: RoadSeg; from: number; to: number }
export type Who = 'coche' | 'peaton';

/** tramos por los que puede ir cada uno: los coches, solo calles con tráfico; los peatones, por todas */
const usable = (s: RoadSeg, who: Who): boolean => (who === 'coche' ? s.drive && s.w >= 4.5 : true);

/** Elige el siguiente tramo desde un nodo, sin dar media vuelta salvo en callejones sin salida. */
export function nextStep(net: RoadNet, node: number, cameFrom: RoadSeg | null, who: Who, rnd: () => number): Step | null {
  const opts = net.nodes[node]!.segs.filter((s) => usable(s, who));
  if (!opts.length) return null;
  const fwd = opts.filter((s) => s !== cameFrom);
  const pool = fwd.length ? fwd : opts;
  // preferir seguir recto (menos giros raros): peso según lo alineado que esté con el tramo anterior
  let pick = pool[Math.floor(rnd() * pool.length)]!;
  if (cameFrom && pool.length > 1 && rnd() < 0.6) {
    const inDir = dirFrom(cameFrom, cameFrom.na === node ? cameFrom.nb : cameFrom.na);
    let best = -2;
    for (const s of pool) { const d = dirFrom(s, node); const dot = d[0] * inDir[0] + d[1] * inDir[1]; if (dot > best) { best = dot; pick = s; } }
  }
  return { seg: pick, from: node, to: pick.na === node ? pick.nb : pick.na };
}

/** dirección del tramo saliendo del nodo dado */
export function dirFrom(s: RoadSeg, node: number): [number, number] {
  return s.na === node ? [s.dx, s.dz] : [-s.dx, -s.dz];
}

/** Desplazamiento lateral: carril derecho para coches, acera derecha para peatones. */
export function laneOffset(s: RoadSeg, who: Who): number {
  return who === 'coche' ? Math.min(s.w / 4, 1.9) : s.w / 2 + 0.9;
}

/**
 * Punto del recorrido al final del paso `a` (y principio de `b`): se desplaza a la derecha de la
 * dirección de marcha (derecha = (-dz, dx) en este sistema de coordenadas) y, en los cruces,
 * se usa la media de los dos tramos para que la curva quede por dentro del carril.
 */
export type OffsetFn = (st: Step, who: Who) => number;
export const defaultOffset: OffsetFn = (st, who) => laneOffset(st.seg, who);

export function cornerPoint(net: RoadNet, a: Step, b: Step | null, who: Who, off: OffsetFn = defaultOffset): [number, number] {
  const n = net.nodes[a.to]!;
  const da = dirFrom(a.seg, a.from), oa = off(a, who);
  let rx = -da[1] * oa, rz = da[0] * oa;
  if (b) {
    const db = dirFrom(b.seg, b.from), ob = off(b, who);
    rx = (rx - db[1] * ob) / 2; rz = (rz + db[0] * ob) / 2;
  }
  return [n.x + rx, n.z + rz];
}

/** Nodo de tramo más cercano para empezar: devuelve un paso que sale de un extremo del tramo. */
export function startOn(s: RoadSeg, rnd: () => number): Step {
  return rnd() < 0.5 ? { seg: s, from: s.na, to: s.nb } : { seg: s, from: s.nb, to: s.na };
}

/**
 * Acera "libre" para peatones: en el casco viejo muchas casas llegan hasta la calzada y no hay acera.
 * Para cada tramo y sentido se prueba de fuera hacia dentro y se queda el primer desplazamiento que no
 * cae dentro de un edificio (si ninguno, van por el borde de la calle).
 */
export function sidewalkOffsets(net: RoadNet, blocked: (x: number, z: number) => boolean): OffsetFn {
  const cache = new Map<RoadSeg, [number, number]>();
  const side = (s: RoadSeg, sign: 1 | -1): number => {
    const rx = -s.dz * sign, rz = s.dx * sign;
    const n = Math.max(2, Math.ceil(s.len / 4));
    let best = 0, bestBad = Infinity;
    // de la acera hacia el eje de la calle, cada 30 cm: el primero libre; si ninguno, el que menos choca
    for (let o = s.w / 2 + 0.9; o >= 0; o -= 0.3) {
      let bad = 0;
      for (let k = 0; k <= n; k++) { const t = (k / n) * s.len; if (blocked(s.ax + s.dx * t + rx * o, s.az + s.dz * t + rz * o)) bad++; }
      if (bad === 0) return o;
      if (bad < bestBad) { bestBad = bad; best = o; }
    }
    return best;
  };
  return (st, who) => {
    if (who === 'coche') return laneOffset(st.seg, who);
    let c = cache.get(st.seg);
    if (!c) { c = [side(st.seg, 1), side(st.seg, -1)]; cache.set(st.seg, c); }
    return st.seg.na === st.from ? c[0] : c[1];
  };
}
