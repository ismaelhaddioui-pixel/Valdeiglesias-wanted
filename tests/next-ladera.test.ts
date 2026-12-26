import { describe, expect, it } from 'vitest';
// @ts-expect-error módulo del juego en JavaScript
import { pasoTraje, pasoBola, premioTraje, premioBola, pinar } from '../next/ladera.js';
// @ts-expect-error módulo del juego en JavaScript
import { altoParque, cadena, RAILES, TRUCOS } from '../next/skate.js';
// @ts-expect-error módulo del juego en JavaScript
import { sigue } from '../next/ajenos.js';
// @ts-expect-error módulo del juego en JavaScript
import { leeGesto } from '../next/gestos.js';

const vuela = (y: number, s = 30) => { const o = { v: 24, gam: -.9, yaw: 0, al: 0 }; let h = 0, d = 0; for (let i = 0; i < s * 60; i++) { pasoTraje(o, 0, y, 1 / 60); h -= Math.sin(o.gam) * o.v / 60; d += Math.cos(o.gam) * o.v / 60; } return { ...o, h, d }; };
describe('traje de alas', () => {
  it('sin tocar nada planea entre 2,2 y 3,2 metros por cada metro que cae', () => { const r = vuela(0); expect(r.d / r.h).toBeGreaterThan(2.2); expect(r.d / r.h).toBeLessThan(3.2); });
  it('picar da velocidad y levantar la quita', () => { expect(vuela(1).v).toBeGreaterThan(vuela(0).v + 8); expect(vuela(-1).v).toBeLessThan(vuela(0).v); });
  it('girar a la derecha cambia el rumbo', () => { const o = { v: 30, gam: -.35, yaw: 0, al: 0 }; for (let i = 0; i < 60; i++) pasoTraje(o, 1, 0, 1 / 60); expect(o.yaw).toBeLessThan(-.2); });
  it('paga más por llegar al pueblo', () => { expect(premioTraje(1200, 3, 5, true)).toBe(premioTraje(1200, 3, 5, false) + 1000); });
});
describe('bola gigante', () => {
  const cuesta = (_x: number, z: number) => -z * .2;
  it('rueda sola cuesta abajo y no atraviesa el suelo', () => { const b = { x: 0, y: 1.7, z: 0, vx: 0, vy: 0, vz: 0 }; for (let i = 0; i < 600; i++) { pasoBola(b, cuesta, 0, 0, 1 / 60); expect(b.y).toBeGreaterThanOrEqual(cuesta(b.x, b.z) + 1.69); } expect(b.z).toBeGreaterThan(30); });
  it('en llano se para', () => { const b = { x: 0, y: 1.7, z: 0, vx: 0, vy: 0, vz: 8 }; for (let i = 0; i < 7200; i++) pasoBola(b, () => 0, 0, 0, 1 / 60); expect(Math.abs(b.vz)).toBeLessThan(.8); });
  it('los golpes suman y los pinos no se pisan', () => { expect(premioBola(100, 10, false)).toBeGreaterThan(premioBola(100, 2, false)); const L = pinar(0, 0, 0, 1000, 40, 45, 230); expect(L.length).toBeGreaterThan(30); L.forEach((a: number[], i: number) => L.slice(i + 1).forEach((q: number[]) => expect(Math.hypot(a[0] - q[0], a[1] - q[1])).toBeGreaterThan(6))); });
});
describe('monopatín', () => {
  it('encadenar cosas distintas multiplica', () => { expect(cadena([{ n: 'Ollie', p: 30 }, { n: 'Kickflip', p: 100 }])).toBe(260); expect(cadena([{ n: 'Ollie', p: 30 }, { n: 'Ollie', p: 30 }])).toBe(60); });
  it('el parque no tiene escalones donde se rueda', () => { for (let x = -18.4; x < 18.4; x += .05) for (const z of [0, -6]) expect(Math.abs(altoParque(x + .05, z) - altoParque(x, z))).toBeLessThan(.25); });
  it('los raíles van por encima del suelo y los trucos caben en un salto', () => { for (const [a, b, c, d, e, f] of RAILES) { expect(b).toBeGreaterThan(altoParque(a, c)); expect(e).toBeGreaterThan(altoParque(d, f)); } for (const k of ['n', 'a', 'd', 's']) expect(TRUCOS[k][2]).toBeLessThan(.75); });
});
describe('lo que se ve de un amigo', () => {
  it('entiende los tres estados y marcar un sitio no los quita', () => { expect(leeGesto('v.3.0.0').k).toBe('v'); expect(sigue('', 'r')).toBe('r'); expect(sigue('k', 'm')).toBe('k'); expect(sigue('k', 'q')).toBe(''); });
});
