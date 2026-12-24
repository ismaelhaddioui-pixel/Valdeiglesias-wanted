import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error módulo de JavaScript sin tipos: lo usa el navegador tal cual
import { P, creaCuerpo, inercia, muelle, mueveCuerpo } from '../next/fisica.js';

const DE_PIE = [[0, 0.95, 0], [0, 1.35, 0], [0, 1.65, 0], [0.25, 1.15, 0], [0.27, 0.9, 0], [-0.25, 1.15, 0], [-0.27, 0.9, 0], [0.1, 0.5, 0], [0.1, 0.08, 0], [-0.1, 0.5, 0], [-0.1, 0.08, 0], [0.19, 1.42, 0], [-0.19, 1.42, 0], [0.1, 0.92, 0], [-0.1, 0.92, 0]];
const largo = (p: number[][], a: number, b: number) => Math.hypot(p[a][0] - p[b][0], p[a][1] - p[b][1], p[a][2] - p[b][2]);

describe('física de Next', () => {
  it.each([1 / 144, 1 / 60, 1 / 20])('la suspensión se queda en su sitio con fotogramas de %f s', (dt) => {
    const s = { x: 0, v: 0 }; let pico = 0;
    for (let t = 0; t < 4; t += dt) pico = Math.max(pico, muelle(s, 0.1, 9, 0.34, dt));
    expect(s.x).toBeCloseTo(0.1, 3); expect(pico).toBeGreaterThan(0.11); expect(pico).toBeLessThan(0.16);
  });

  it('en una curva el coche arrastra algo de lado y no gana velocidad', () => {
    const v = inercia({ x: 0, z: 20 }, { x: 20 * Math.sin(0.1), z: 20 * Math.cos(0.1) }, 0.1, 7.5, 1 / 60);
    expect(v).not.toBeNull(); expect(Math.hypot(v.x, v.z)).toBeLessThanOrEqual(20.01); expect(Math.atan2(v.x, v.z)).toBeLessThan(0.1);
  });
  it('no toca nada al chocar, parado o al teletransportarse', () => {
    expect(inercia({ x: 0, z: 20 }, { x: 0, z: 6 }, 0, 7.5, 1 / 60)).toBeNull();
    expect(inercia({ x: 0, z: 1 }, { x: 0, z: 1 }, 0, 7.5, 1 / 60)).toBeNull();
    expect(inercia({ x: 0, z: 5 }, { x: 0, z: 30 }, 0, 7.5, 1 / 60)).toBeNull();
  });

  it.each([1 / 144, 1 / 60, 1 / 20])('un cuerpo atropellado cae al suelo entero y se para (fotogramas de %f s)', (dt) => {
    const c = creaCuerpo(DE_PIE, (i: number) => [0, 2, 7 * (1.7 - DE_PIE[i][1] * 0.8)]), brazo = largo(DE_PIE, P.homI, P.codoI);
    for (let t = 0; t < 5; t += dt) mueveCuerpo(c, dt, () => 0, null);
    for (const p of c.p) { expect(p.every(Number.isFinite)).toBe(true); expect(p[1]).toBeGreaterThan(0); expect(p[1]).toBeLessThan(0.75); }
    expect(largo(c.p, P.homI, P.codoI)).toBeCloseTo(brazo, 1);
    expect(Math.hypot(...(c.v[0] as [number, number, number]))).toBeLessThan(0.6);
  });
});

describe('recursos de Next', () => {
  const lista = JSON.parse(readFileSync('next/gente/lista.json', 'utf8')) as Record<string, string>, colores = JSON.parse(readFileSync('next/gente/colores.json', 'utf8')) as Record<string, string[]>;
  it('cada vecino tiene modelo, texturas y colores', () => {
    for (const n of Object.keys(lista)) {
      for (const f of ['.glb', '-body-c.webp', '-body-n.webp', '-head-c.webp', '-head-n.webp']) expect(existsSync(`next/gente/${n}${f}`), n + f).toBe(true);
      expect(colores[n]).toHaveLength(4); for (const c of colores[n]) expect(c).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
  it('hay hombres, mujeres y policías, y está la foto del pueblo en los dos tamaños', () => {
    expect(new Set(Object.values(lista))).toEqual(new Set(['h', 'm', 'p']));
    for (const f of ['cerca', 'cerca-m', 'lejos', 'lejos-m']) expect(existsSync(`next/pueblo/${f}.webp`), f).toBe(true);
  });
  it('cada material que pide el pueblo tiene color y relieve, y está el horizonte', () => {
    const codigo = readFileSync('next/pueblo.js', 'utf8'), pide = [...codigo.match(/const MAT = \{.*\};/)![0].matchAll(/'(\w+)'/g), ...codigo.matchAll(/\{ m: '(\w+)'/g)].map((m) => m[1]);
    expect(new Set(pide).size).toBeGreaterThan(6);
    for (const n of pide) for (const s of ['c', 'n']) expect(existsSync(`next/materiales/${n}-${s}.webp`), n + s).toBe(true);
    expect(existsSync('next/pueblo/horizonte.webp')).toBe(true);
  });
});
