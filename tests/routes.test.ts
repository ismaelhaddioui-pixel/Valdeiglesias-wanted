import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { seeded } from '../src/world/polygon';
import { buildRoadNet } from '../src/world/roads';
import { cornerPoint, dirFrom, nextStep, startOn, type Step } from '../src/world/routes';
import type { WorldData } from '../src/world/types';

const net = buildRoadNet((JSON.parse(readFileSync('data.json', 'utf8')) as WorldData).roads);

describe('rutas del tráfico', () => {
  it('un coche encadena 200 tramos conectados sin salirse de calles con tráfico', () => {
    const rnd = seeded(7);
    const s0 = net.segs.find((s) => s.drive && s.type === 'residential')!;
    let st: Step | null = startOn(s0, rnd), uTurns = 0;
    for (let i = 0; i < 200 && st; i++) {
      const nx = nextStep(net, st.to, st.seg, 'coche', rnd);
      if (!nx) break;
      expect(nx.from).toBe(st.to);                 // conectado
      expect(nx.seg.drive).toBe(true);             // calle con tráfico
      if (nx.seg === st.seg) uTurns++;
      st = nx;
    }
    expect(uTurns).toBeLessThan(40);               // media vuelta solo en callejones sin salida
  });

  it('el carril queda a la derecha del sentido de marcha', () => {
    const rnd = seeded(3);
    for (const s of net.segs.filter((q) => q.drive).slice(0, 300)) {
      const a = startOn(s, rnd);
      const [px, pz] = cornerPoint(net, a, null, 'coche');
      const n = net.nodes[a.to]!, d = dirFrom(a.seg, a.from);
      // derecha = (-dz, dx): producto escalar positivo con el desplazamiento
      expect((px - n.x) * -d[1] + (pz - n.z) * d[0]).toBeGreaterThan(0);
    }
  });

  it('los peatones van por la acera, fuera de la calzada', () => {
    const s = net.segs.find((q) => q.drive && q.w >= 6)!;
    const a: Step = { seg: s, from: s.na, to: s.nb };
    const [px, pz] = cornerPoint(net, a, null, 'peaton'), n = net.nodes[a.to]!;
    expect(Math.hypot(px - n.x, pz - n.z)).toBeGreaterThan(s.w / 2);
  });
});
