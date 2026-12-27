import { describe, expect, it } from 'vitest';
// @ts-expect-error los módulos de Next son JavaScript sin tipos
import { alza, rayoCaja, sens, siguiente } from '../next/vista.js';
// @ts-expect-error los módulos de Next son JavaScript sin tipos
import { alcanza } from '../next/punteria.js';

describe('desde dónde se mira', () => {
  it('el botón pasa por las cuatro cámaras y la primera persona va la segunda', () => {
    const v = [0]; for (let i = 0; i < 4; i++) v.push(siguiente(v[v.length - 1]));
    expect(v).toEqual([0, 3, 1, 2, 0]);
  });
  it('mirando al horizonte la vista va recta, y al bajar la cámara mira hacia abajo', () => {
    expect(alza(0.3)).toBeCloseTo(0); expect(alza(0.8)).toBeLessThan(0); expect(alza(-0.1)).toBeGreaterThan(0);
  });
  it('por la mira de lejos el dedo mueve mucho menos', () => {
    expect(sens('mira', true)).toBeLessThan(sens('hombro', true)); expect(sens('hombro', true)).toBeLessThan(sens('', false));
  });
});

describe('a qué da la bala', () => {
  const O = { x: 0, y: 1.6, z: 0 }, F = { x: 0, y: 0, z: 1 };
  it('un coche de lado delante se lleva el tiro, y uno al lado no', () => {
    expect(rayoCaja(O, { x: 0, y: -0.06, z: 1 }, { x: 0, y: 0, z: 12, yaw: Math.PI / 2 }, 0.95, 2.15, 1.4)).toBeCloseTo(11.05, 1);
    expect(rayoCaja(O, F, { x: 4, y: 0, z: 12, yaw: 0 }, 0.95, 2.15, 1.7)).toBe(Infinity);
  });
  it('por encima del techo pasa de largo', () => { expect(rayoCaja({ x: 0, y: 2.4, z: 0 }, F, { x: 0, y: 0, z: 9, yaw: 0 }, 0.95, 2.15, 1.4)).toBe(Infinity); });
  it('apuntando a la cara da en la cabeza; al pecho, en el cuerpo', () => {
    const L = [{ x: 0, y: 1.62, z: 14, r: 0.15, cab: 1 }, { x: 0, y: 1.05, z: 14, r: 0.42 }];
    expect(alcanza(O, F, L, 40, 1).cab).toBe(1);
    const b = Math.atan2(-0.55, 14); expect(alcanza(O, { x: 0, y: Math.sin(b), z: Math.cos(b) }, L, 40, 1).cab).toBeUndefined();
  });
});
