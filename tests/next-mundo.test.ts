import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error módulos de JavaScript sin tipos: los usa el navegador tal cual
import { clase, compuerta } from '../next/equipo.js';
// @ts-expect-error módulo de JavaScript sin tipos
import { creaRitmo } from '../next/ritmo.js';
// @ts-expect-error módulo de JavaScript sin tipos
import { creaPuente, ruta } from '../next/robo.js';
// @ts-expect-error módulo de JavaScript sin tipos
import { DE, HZ, MOTORES, explosiones, mezcla } from '../next/motor.js';
// @ts-expect-error módulo de JavaScript sin tipos
import { GOLPES } from '../next/sonido.js';
// @ts-expect-error módulo de JavaScript sin tipos
import { TROZOS, VOCES } from '../next/disparos.js';
// @ts-expect-error módulo de JavaScript sin tipos
import { enCuna } from '../next/bosque.js';
// @ts-expect-error módulo de JavaScript sin tipos
import { firmeDe, leeCaminos, plano } from '../next/campo.js';
// @ts-expect-error módulo de JavaScript sin tipos
import { basta } from '../next/parche.js';
// @ts-expect-error módulo de JavaScript sin tipos
import { codo } from '../next/jinete.js';

describe('equipos', () => {
  it.each([
    ['PowerVR Rogue GE8320', 4, 'minimo'], ['Mali-G52 MC2', 4, 'minimo'], ['Mali-G57 MC2', 6, 'bajo'], ['Mali-G715', 8, 'medio'], ['Adreno (TM) 610', 4, 'minimo'], ['Adreno (TM) 740', 8, 'medio'], ['', 2, 'minimo'], ['', 0, 'bajo'],
  ])('%s con %i GB empieza en su calidad', (gpu, mem, q) => { expect(clase(gpu, mem, true)).toBe(q); });
  it('un ordenador nunca empieza en mínimo', () => { expect(clase('ANGLE (Intel, Intel(R) UHD Graphics)', 4, false)).toBe('medio'); });
  it('la compuerta da 30 por segundo en pantallas de 60, 90 y 120', () => {
    for (const hz of [60, 90, 120]) { const pasa = compuerta(33.3); let n = 0; for (let i = 0; i < hz * 4; i++) if (pasa(i * 1000 / hz)) n++; expect(n / 4, `${hz} Hz`).toBeGreaterThan(28); expect(n / 4, `${hz} Hz`).toBeLessThan(31.5); }
  });
  it('a 30 fijos no se recorta nada si llega, y sí si no llega', () => {
    const a = creaRitmo(3, 4, 33.3), b = creaRitmo(3, 4, 33.3); for (let i = 0; i < 400; i++) { a.mide(33.3); b.mide(52); } expect(a.i).toBeGreaterThanOrEqual(3); expect(a.vista).toBe(0); expect(b.i + 4 - b.vista).toBeLessThan(6);
  });
});

describe('robo de coches', () => {
  const libre = () => true;
  it('va a la puerta del conductor y nunca cruza la chapa', () => {
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * 6.283, r = ruta(Math.sin(a) * 4, Math.cos(a) * 4, 1.8, 4.4, .2, libre); expect(r).not.toBeNull(); let [x, z] = [Math.sin(a) * 4, Math.cos(a) * 4];
      for (const [u, v] of r.puntos) { for (let k = 0; k <= 20; k++) { const X = x + (u - x) * k / 20, Z = z + (v - z) * k / 20; expect(Math.abs(X) < .9 && Math.abs(Z) < 2.2).toBe(false); } x = u; z = v; }
      expect(Math.abs(x)).toBeCloseTo(1.4); expect(z).toBeCloseTo(.2);
    }
  });
  it('con la puerta del conductor contra una pared entra por la otra, y sin sitio no entra', () => {
    expect(ruta(-3, 0, 1.8, 4.4, .2, (x: number) => x < 1).lado).toBe(-1); expect(ruta(-3, 0, 1.8, 4.4, .2, () => false)).toBeNull();
  });
  it('el puente se hace acertando en la zona y falla fuera de ella', () => {
    const P = creaPuente(1, () => .5); P.a = P.zona; expect(P.toca()).toBe(true); P.a = P.zona + Math.PI; expect(P.toca()).toBe(false); P.a = P.zona; expect(P.toca()).toBe(true); expect(P.van).toBe(P.hacen); expect(P.fallos).toBe(1);
  });
});

describe('motores', () => {
  const M = MOTORES as Record<string, { f: [number, number]; b: [number, number, number][] }>;
  it.each(Object.keys(MOTORES))('%s: tiene su grabación, los trozos van en orden y ninguno se estira más de la cuenta', (t) => {
    const { f, b } = M[t]; expect(existsSync(`next/sonido/m-${t}.mp3`)).toBe(true); expect(f[1]).toBeGreaterThan(f[0] * 2);
    for (let i = 1; i < b.length; i++) { expect(b[i][2]).toBeGreaterThan(b[i - 1][2]); expect(b[i][0]).toBeGreaterThanOrEqual(b[i - 1][0] + b[i - 1][1]); }
    expect(statSync(`next/sonido/m-${t}.mp3`).size / 10000).toBeGreaterThan((b[b.length - 1][0] + b[b.length - 1][1]) / HZ - .2); // 80 kbps: 10.000 bytes por segundo
    for (let r = 900; r <= 6600; r += 100) { const F = explosiones(t, r), w = mezcla(t, F) as number[]; expect(w.filter((x) => x > 1e-6).length).toBeLessThanOrEqual(2); expect(w.reduce((a, x) => a + x * x, 0)).toBeCloseTo(1, 5); w.forEach((x, i) => { if (x > .5) { expect(F / b[i][2]).toBeGreaterThan(.45); expect(F / b[i][2]).toBeLessThan(2.1); } }); }
  });
  it('cada coche lleva un motor que existe y al subir de vueltas sube el tono', () => { for (const t of Object.values(DE)) expect(MOTORES).toHaveProperty(t as string); expect(explosiones('v8', 6000)).toBeGreaterThan(explosiones('v8', 1000) * 3); });
  it('todas las armas tienen sus trozos y caben en la pista', () => {
    const T = TROZOS as Record<string, number[]>; for (const V of Object.values(VOCES) as { voz: string[]; luego?: [string, number] }[]) for (const n of [...V.voz, ...(V.luego ? [V.luego[0]] : [])]) expect(T, n).toHaveProperty(n);
    for (const [f, q, k] of [['g-armas', T, 14000], ['g-coche', GOLPES as Record<string, number[]>, 12000]] as const) for (const [t, d] of Object.values(q)) expect((t + d) * k).toBeLessThan(statSync(`next/sonido/${f}.mp3`).size * 1.03);
  });
});

describe('monte', () => {
  const caminos = leeCaminos(JSON.parse(readFileSync('next/caminos.json', 'utf8')));
  it('los caminos reales están en su sitio y suman más de 40 km', () => {
    let km = 0; for (const { p } of caminos) for (let i = 1; i < p.length; i++) km += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) / 1000; expect(km).toBeGreaterThan(40);
    expect(caminos.some((c: { n: string }) => c.n === 'Camino Lanchas Pino')).toBe(true); for (const { p } of caminos) for (const [x, z] of p) { expect(Math.abs(x)).toBeLessThan(1800); expect(Math.abs(z)).toBeLessThan(1800); }
  });
  it('el plano da la distancia al borde del camino', () => {
    const N = 1800, D = plano([{ t: 0, n: '', p: [[-100, 1], [100, 1]] }], N), en = (x: number, z: number) => (D[Math.floor((z + 1800) / 2) * N + Math.floor((x + 1800) / 2)] - 128) / 16; expect(en(0, 1)).toBeCloseTo(-1.7, 1); expect(en(0, 5)).toBeCloseTo(2.3, 1); expect(en(0, 40)).toBeGreaterThan(7);
  });
  it('por el monte manda el todoterreno y la moto de campo, y en la calle no', () => {
    for (const s of ['pista', 'monte']) { expect(firmeDe(s, '4x4').agarre).toBeGreaterThan(firmeDe(s, 'coche').agarre); expect(firmeDe(s, 'cross').punta).toBeGreaterThan(firmeDe(s, 'moto').punta); } expect(firmeDe('asfalto', 'coche').agarre).toBeGreaterThan(firmeDe('asfalto', '4x4').agarre);
  });
  it('la malla basta coincide con el terreno en sus puntos y en un plano inclinado', () => {
    const h = (x: number, z: number) => x * .1 - z * .05 + 3; expect(basta(h, 37, -81, 24)).toBeCloseTo(h(37, -81), 6); const k = (x: number, z: number) => Math.sin(x * .05) + z * .01; expect(basta(k, -1800 + 48, -1800 + 72, 24)).toBeCloseTo(k(-1752, -1728), 6);
  });
  it('solo se pintan los árboles de delante', () => { expect(enCuna(0, 100, 0, 1, .7)).toBe(true); expect(enCuna(0, -100, 0, 1, .7)).toBe(false); expect(enCuna(0, -10, 0, 1, .7)).toBe(true); });
  it('el brazo llega si puede y se estira si no', () => { const r = codo(.28, .26, .4); expect(r.cerca).toBeCloseTo(.4); expect(codo(.28, .26, 2).cerca).toBeLessThan(.54); expect(codo(.28, .26, 2).coseno).toBeGreaterThan(.99); });
});
