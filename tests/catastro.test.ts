import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodeRow, planBuildings } from '../src/world/catastro';
import { buildRoadNet, onRoad } from '../src/world/roads';
import type { WorldDataV2 } from '../src/world/types';

describe('edificios del Catastro', () => {
  it('decodifica decímetros y limita las plantas', () => {
    expect(decodeRow([9, 10, 20, 30, 40, 50, 60])).toEqual({ floors: 7, pts: [[1, 2], [3, 4], [5, 6]] });
    expect(decodeRow([0, 0, 0, 10, 0, 10, 10]).floors).toBe(1);
  });

  it('un edificio junto a una calle mira hacia ella y no la pisa', () => {
    const net = buildRoadNet([['residential', 'Calle de prueba', [-50, 0, 50, 0]]]);
    // casa de 8 × 10 m al norte de la calle (z negativa), con la fachada a 4 m del eje
    const row = [2, -40, -40, 40, -40, 40, -140, -40, -140];
    const { plans, stats } = planBuildings([row], net);
    expect(stats.ok).toBe(1);
    const p = plans[0]!;
    expect(p.kind).toBe('rect');
    expect(p.floors).toBe(2);
    expect(p.front).not.toBe(0);
    const fx = p.box.x - p.front * p.box.hd * p.box.s, fz = p.box.z + p.front * p.box.hd * p.box.c;
    expect(Math.abs(fz)).toBeCloseTo(4, 1); // el centro de la fachada principal queda en z = -4
    expect(Math.abs(fx)).toBeLessThan(0.01);
    expect(onRoad(net, p.box.x, p.box.z, 0)).toBe(false);
  });

  it('descarta los que caen encima de la calzada', () => {
    const net = buildRoadNet([['primary', 'M-501', [-50, 0, 50, 0]]]);
    const { stats } = planBuildings([[1, -30, -30, 30, -30, 30, 30, -30, 30]], net);
    expect(stats.road).toBe(1);
  });

  it('con los datos reales salen miles de edificios, todos con números válidos', () => {
    const data = JSON.parse(readFileSync('data.json', 'utf8')) as WorldDataV2;
    expect(data.cat?.length).toBeGreaterThan(5000);
    const { plans, stats } = planBuildings(data.cat!, buildRoadNet(data.roads));
    expect(stats.ok).toBeGreaterThan(4500);
    for (const p of plans) {
      expect(Number.isFinite(p.box.x + p.box.z + p.box.hw + p.box.hd)).toBe(true);
      expect(p.colliders.length).toBeGreaterThan(0);
    }
  });
});
