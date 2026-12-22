import { describe, expect, it } from 'vitest';
import { minAreaRect, pointInPoly, polyArea, seeded, stripBoxes, triangulate, type Pt } from '../src/world/polygon';

const L: Pt[] = [[0, 0], [10, 0], [10, 4], [4, 4], [4, 10], [0, 10]]; // planta en L, área 64

describe('polígonos', () => {
  it('calcula el área con signo', () => {
    expect(Math.abs(polyArea(L))).toBeCloseTo(64);
    expect(polyArea([...L].reverse())).toBeCloseTo(-polyArea(L));
  });

  it('detecta puntos dentro y fuera de una L', () => {
    expect(pointInPoly(2, 8, L)).toBe(true);
    expect(pointInPoly(8, 8, L)).toBe(false);
  });

  it('el rectángulo mínimo de un rectángulo girado es él mismo', () => {
    const a = 0.6, c = Math.cos(a), s = Math.sin(a);
    const P = (x: number, z: number): Pt => [5 + x * c - z * s, 3 + x * s + z * c];
    const r = minAreaRect([P(-4, -2), P(4, -2), P(4, 2), P(-4, 2)]);
    expect(r.area).toBeCloseTo(32);
    expect(r.x).toBeCloseTo(5);
    expect(r.z).toBeCloseTo(3);
  });

  it('triangula una L sin salirse (la suma de triángulos es el área)', () => {
    for (const poly of [L, [...L].reverse()]) {
      const t = triangulate(poly);
      expect(t.length).toBe((poly.length - 2) * 3);
      let sum = 0;
      for (let i = 0; i < t.length; i += 3) sum += Math.abs(polyArea([poly[t[i]!]!, poly[t[i + 1]!]!, poly[t[i + 2]!]!]));
      expect(sum).toBeCloseTo(64);
    }
  });

  it('las franjas de choque cubren la L y no el hueco', () => {
    const boxes = stripBoxes(L, minAreaRect(L));
    const inside = (x: number, z: number): boolean => boxes.some((b) => {
      const lx = (x - b.x) * b.c + (z - b.z) * b.s, lz = -(x - b.x) * b.s + (z - b.z) * b.c;
      return Math.abs(lx) <= b.hw && Math.abs(lz) <= b.hd;
    });
    expect(inside(2, 8)).toBe(true);
    expect(inside(8, 2)).toBe(true);
    expect(inside(8, 8)).toBe(false);
  });

  it('el azar con semilla se repite', () => {
    const a = seeded(42), b = seeded(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});
