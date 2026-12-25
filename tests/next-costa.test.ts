import { describe, expect, it } from 'vitest';

describe('Costa de Madrid', async () => {
  (globalThis as unknown as { window: unknown }).window ??= {};
  // @ts-expect-error módulo de JavaScript sin tipos
  const { BASES, delito, teCalan } = await import('../next/clandestino.js');
  // @ts-expect-error módulo de JavaScript sin tipos
  const { PREMIOS, RIVALES, enCosta, pagan, papeles, puesto } = await import('../next/costa.js');
  // @ts-expect-error módulo de JavaScript sin tipos
  const { cuna } = await import('../next/escuadron.js');
  // @ts-expect-error módulo de JavaScript sin tipos
  const { DE_SERIE, mejora, precio } = await import('../next/taller.js');

  it('la Guardia Civil solo te cala si el coche lleva algo ilegal, y desde más lejos cuanto más ruido', () => {
    expect(teCalan(null, true)).toBe(0); expect(teCalan({ motor: 3, bajo: 1 }, true)).toBe(0); expect(delito({ cent: 2, libre: 2, bajo: 3 })).toBe(5);
    expect(teCalan({ cent: 1 }, false)).toBeGreaterThan(0); expect(teCalan({ cent: 2, libre: 2 }, true)).toBeGreaterThan(teCalan({ cent: 2, libre: 2 }, false));
  });
  it('lo ilegal corre más y se paga', () => {
    expect(mejora({ cent: 2, libre: 2 }).acc).toBeGreaterThan(mejora({}).acc); expect(precio(DE_SERIE, { ...DE_SERIE, cent: 2, libre: 1, bajo: 3 })).toBeGreaterThan(0);
  });
  it('en el concurso manda la puntuación y ganar siempre renta', () => {
    expect(puesto(0)).toBe(4); expect(puesto(RIVALES[0][1])).toBe(3); expect(puesto(99999)).toBe(1); expect(PREMIOS).toHaveLength(4); expect(PREMIOS[0]).toBeGreaterThan(PREMIOS[1]);
  });
  it('un coche robado vale menos roto, y nunca sale a cuenta comprar papeles para revenderlo', () => {
    expect(pagan(40000, 20)).toBeLessThan(pagan(40000, 100)); for (const v of [9000, 40000, 180000]) expect(papeles(v)).toBeGreaterThan(pagan(v));
  });
  it('la zona rica no llega al pueblo', () => { expect(enCosta(1900, -3065)).toBe(true); expect(enCosta(0, 0)).toBe(false); expect(enCosta(490, 1690)).toBe(false); });
  it('las bases caben en un compás', () => { for (const b of BASES) { for (const k of [...b.k, ...b.c, ...b.h]) expect(k).toBeLessThan(16); for (const [p, , l] of b.b) expect(p + l).toBeLessThanOrEqual(16); } });
  it('en el escuadrón nadie choca', () => { const L = Array.from({ length: 40 }, (_, i) => cuna(i)); for (let i = 0; i < 40; i++) for (let j = 0; j < i; j++) expect(Math.hypot(L[i][0] - L[j][0], L[i][1] - L[j][1])).toBeGreaterThan(9); });
});
