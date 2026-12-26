import { describe, expect, it } from 'vitest';
(globalThis as Record<string, unknown>).window ??= {};
// @ts-expect-error módulo del juego en JavaScript
const { pasoCaida, pasoVela, haySalto, margen, posada } = await import('../next/salto.js');
// @ts-expect-error módulo del juego en JavaScript
const { CIMAS, SECRETOS, premioDiana, pitido } = await import('../next/cumbres.js');
// @ts-expect-error módulo del juego en JavaScript
const { CARRIL, PUERTAS, tumido, entera } = await import('../next/palacio.js');
// @ts-expect-error módulo del juego en JavaScript
const { rotulos, TONOS } = await import('../next/neones.js');

type Paso = (o: Record<string, number>, x: number, y: number, dt: number) => void;
const cae = (f: Paso, y: number, s: number, dt = 1 / 60, vy = 0) => { const o: Record<string, number> = { x: 0, y: 0, z: 0, vx: 0, vz: 0, v: 5, vy, yaw: 0 }; for (let t = 0; t < s; t += dt) f(o, 0, y, dt); return o; };

describe('saltar desde lo alto', () => {
  it.each([1 / 144, 1 / 60, 1 / 20])('en caída libre: picar corre más que abrir los brazos, con fotogramas de %f s', (dt) => {
    const [pica, libre, abre] = [1, 0, -1].map((y) => -cae(pasoCaida, y, 12, dt).vy);
    expect(pica).toBeGreaterThan(libre); expect(libre).toBeGreaterThan(abre); expect(pica).toBeLessThan(60); expect(abre).toBeGreaterThan(25);
  });
  it('el paracaídas frena una caída a tope en menos altura de la que deja el margen', () => {
    const v = 42, o = cae(pasoVela, 0, 1.6, 1 / 60, -v); expect(-o.vy).toBeLessThan(9); expect(margen(v)).toBeGreaterThan(15);
    expect(-cae(pasoVela, 0, 6).vy).toBeCloseTo(2.5, 1); expect(cae(pasoVela, 1, 6).v).toBeGreaterThan(cae(pasoVela, 0, 6).v);
  });
  it('tirar de los frenos al final posa suave, y a lo loco se rueda', () => {
    const o = cae(pasoVela, 0, 5); for (let i = 0; i < 60; i++) pasoVela(o, 0, -1, 1 / 60); expect(posada(o.v, o.vy)).toBe('perfecta'); expect(posada(13, -6)).toBe('rodando'); expect(posada(9, -2.5)).toBe('buena');
  });
  it('se puede saltar desde un borde alto o una ladera, no desde un bordillo', () => { expect(haySalto(12, 0, 0)).toBe(true); expect(haySalto(0, 6, 18)).toBe(true); expect(haySalto(2, 1, 3)).toBe(false); });
});

describe('riscos y secretos', () => {
  it('ocho riscos distintos, separados entre sí, y doce secretos', () => {
    expect(CIMAS).toHaveLength(8); expect(new Set(CIMAS.map((c: string[]) => c[1])).size).toBe(8); expect(SECRETOS).toHaveLength(12);
    for (const a of CIMAS) for (const b of CIMAS) if (a !== b) expect(Math.hypot(a[2] - b[2], a[3] - b[3]), a[1] + ' ' + b[1]).toBeGreaterThan(120);
  });
  it('cuanto más cerca del centro, más premio; y cuanto más cerca del secreto, más deprisa pita', () => {
    expect([0, 3, 7, 12, 20].map((d) => premioDiana(d))).toEqual([500, 260, 140, 70, 0]); expect(pitido(80)).toBe(0); expect(pitido(5)).toBeLessThan(pitido(40));
  });
});

describe('mansión y neones', () => {
  it('el carril va de una puerta a la otra sin curvas imposibles para un coche', () => {
    expect(CARRIL[0]).toEqual([PUERTAS[0].x, PUERTAS[0].z]); expect(CARRIL.at(-1)).toEqual([PUERTAS[1].x, PUERTAS[1].z]); for (const p of PUERTAS) expect(p.hueco).toBeGreaterThan(8);
    for (let i = 1; i + 1 < CARRIL.length; i++) { const [a, b, c] = [CARRIL[i - 1], CARRIL[i], CARRIL[i + 1]], q = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.atan2(c[1] - b[1], c[0] - b[0]); expect(Math.abs(Math.atan2(Math.sin(q), Math.cos(q)))).toBeLessThan(0.95); }
  });
  it('el arco túmido es más ancho por dentro que en el arranque, y simétrico', () => {
    const m = tumido(4), t = entera(m); expect(Math.max(...m.map((p: number[]) => Math.abs(p[0])))).toBeGreaterThan(Math.abs(m[0][0])); expect(t[0][0]).toBeCloseTo(-t.at(-1)[0], 6);
  });
  it('cada cartel colgado da un marco que mira a la calle, y los quitados no', () => {
    const m = (x: number, ry: number, w = 3) => ({ parent: {}, geometry: { parameters: { width: w, height: 1 } }, position: { x, y: 3, z: 0 }, rotation: { y: ry } }), L = rotulos([m(0, 0), m(5, Math.PI / 2), { ...m(9, 0), parent: null }, m(4, 0, .3)]);
    expect(L).toHaveLength(2); expect(L[0]).toMatchObject({ y0: 2.5, y1: 3.5, nz: 1 }); expect(L[1].nx).toBeCloseTo(1, 6); for (const r of L) expect(r.nx * r.tx + r.nz * r.tz).toBeCloseTo(0, 6); expect(new Set(TONOS).size).toBe(6);
  });
});
