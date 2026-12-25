import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error módulos de JavaScript sin tipos: los usa el navegador tal cual
import { clase, compuerta } from '../next/equipo.js';
// @ts-expect-error módulo de JavaScript sin tipos
import { creaRitmo } from '../next/ritmo.js';
// @ts-expect-error módulo de JavaScript sin tipos
import { creaPuente, ruta } from '../next/robo.js';
// @ts-expect-error módulo de JavaScript sin tipos
import { bucleMotor, MOTORES, paraMovil } from '../next/motor.js';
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
  it.each(Object.keys(MOTORES))('%s: el bucle suena, no satura y empalma sin chasquido', (t) => {
    const b = bucleMotor(t, 3000, 1, 32000, 14, () => .5) as Float32Array; let pico = 0, e = 0, salto = 0; for (let i = 0; i < b.length; i++) { pico = Math.max(pico, Math.abs(b[i])); e += b[i] * b[i]; if (i) salto = Math.max(salto, Math.abs(b[i] - b[i - 1])); }
    expect(b.length).toBeGreaterThan(4000); expect(pico).toBeLessThanOrEqual(1); expect(Math.sqrt(e / b.length)).toBeGreaterThan(.05); expect(Math.abs(b[0] - b[b.length - 1])).toBeLessThanOrEqual(salto * 1.5 + 1e-6);
  });
});

describe('motores en el altavoz del móvil', () => {
  const medios = (b: Float32Array) => { let m = 0, p = 0, q = 0, a = b[0], c = 0; const k = Math.exp(-2 * Math.PI * 400 / 32000); for (const x of b) { p = k * (p + x - a); a = x; q = k * (q + p - c); c = p; m += q * q; } return Math.sqrt(m / b.length); };
  it.each(Object.keys(MOTORES))('%s: gana medios sin saturar', (t) => { const b = bucleMotor(t, 1100, .15, 32000, 14, () => .5), v = paraMovil(b); expect(medios(v)).toBeGreaterThan(.1); expect(medios(v)).toBeGreaterThan(medios(b)); let n = 0; for (const x of v) if (Math.abs(x) > .97) n++; expect(n / v.length).toBeLessThan(.005); });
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
