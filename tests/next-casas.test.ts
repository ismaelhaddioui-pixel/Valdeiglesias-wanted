// Cuentas de Next que no necesitan navegador: niveles, terrenos, casas, cultivos, salas de amigos y carreras entre sitios.
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';

(globalThis as unknown as { window: unknown }).window ??= {};
describe('casas, niveles y salas de Next', async () => {
  // @ts-expect-error módulo de JavaScript sin tipos
  const O = await import('../next/obra.js');
  // @ts-expect-error módulo de JavaScript sin tipos
  const { nivelDe, xpPara } = await import('../next/progreso.js');
  // @ts-expect-error módulo de JavaScript sin tipos
  const { empaqueta, desempaqueta, leeCodigo, codigoNuevo, clasifica, leeEstado, SITIOS } = await import('../next/salas.js');
  // @ts-expect-error módulo de JavaScript sin tipos
  const { circuitoDe } = await import('../next/carreras.js');
  // @ts-expect-error módulo de JavaScript sin tipos
  const { MOTORES, DE } = await import('../next/motor.js');

  it('los niveles suben justo al llegar a su experiencia', () => {
    for (let n = 1; n < 40; n++) { expect(nivelDe(xpPara(n))).toBe(n); if (n > 1) expect(nivelDe(xpPara(n) - 1)).toBe(n - 1); }
    expect(nivelDe(-5)).toBe(1);
  });
  it('en todos los terrenos cabe alguna casa, y cuanto más cara es la casa más nivel pide', () => {
    for (const p of O.PARCELAS) expect(O.CASAS.some((_: unknown, i: number) => i > 0 && O.cabeCasa(p, i)), p.id).toBe(true);
    for (let i = 2; i < O.CASAS.length; i++) expect(O.CASAS[i].nivel).toBeGreaterThanOrEqual(O.CASAS[i - 1].nivel);
  });
  it('no deja construir encima de otra cosa ni fuera del terreno', () => {
    const p = O.PARCELAS[2], a = { t: 'piscina', x: 0, z: 6, r: 0 };
    expect(O.pega(p, 0, [], a)).toBeFalsy(); expect(O.pega(p, 0, [a], { ...a, x: 1 })).toBeTruthy(); expect(O.pega(p, 0, [], { ...a, x: 99 })).toBeTruthy();
    expect(O.pega(p, 0, [], { t: 'cama', x: 0, z: 6, r: 0 })).toBeTruthy(); // la cama, dentro de casa
  });
  it('vender devuelve menos de lo que costó y los cultivos crecen hasta el tope, antes con riego', () => {
    for (const k of Object.keys(O.COSAS)) { expect(O.reventa(k)).toBeGreaterThanOrEqual(0); expect(O.reventa(k)).toBeLessThan(O.COSAS[k][1]); }
    const c = { t: 'bancal', x: 0, z: 0, r: 0, p: 'tomate', h: 10 }; expect(O.crece(c, 10, false)).toBe(0); expect(O.crece(c, 1e4, false)).toBeGreaterThanOrEqual(1);
    expect(O.crece(c, 16, true)).toBeGreaterThan(O.crece(c, 16, false));
  });
  it('una partida estropeada no rompe la finca', () => {
    for (const x of [null, 5, 'x', { casa: 99, suelo: -3, cosas: 'no' }, { casa: 1, suelo: 0, cosas: [{ t: 'inventada', x: 0, z: 0, r: 0 }, { t: 'gnomo', x: 'a', z: 0, r: 0 }, null] }]) { const f = O.limpia(x); if (f) { expect(O.CASAS[f.casa]).toBeTruthy(); for (const c of f.cosas) { expect(O.COSAS[c.t]).toBeTruthy(); expect(Number.isFinite(c.x)).toBe(true); } } }
  });
  it('el coche tuneado viaja entero, y lo que llega raro se descarta', () => {
    const m = { pint: '#123abc', vin: 2, aler: 3, placa: 'ISMA 07' }, t = empaqueta('pleya', m); expect(t.length).toBeLessThanOrEqual(140);
    expect(desempaqueta(t, ['pleya'])).toEqual({ modelo: 'pleya', mods: m }); expect(desempaqueta(t, ['padel'])).toBeNull();
    expect(desempaqueta('pleya|url(x)|9|99', ['pleya'])?.mods).toEqual({}); expect(desempaqueta(undefined, ['pleya'])).toBeNull();
  });
  it('los códigos de sala se leen aunque se escriban mal, y coinciden con las reglas del servidor', () => {
    expect(leeCodigo(' abc-234 ')).toBe('ABC234'); expect(leeCodigo('ABC10O')).toBeNull(); expect(leeCodigo('ABC23')).toBeNull(); expect(leeCodigo(null)).toBeNull();
    const re = /\$cod\.matches\(\/(.+?)\/\)/.exec(readFileSync('nube/database.rules.json', 'utf8'))![1]; for (let i = 0; i < 200; i++) expect(codigoNuevo()).toMatch(new RegExp(re));
  });
  it('la clasificación pone antes a quien ha llegado', () => {
    expect(clasifica([{ id: 'a', s: 900, fin: 0 }, { id: 'b', s: 500, fin: 62 }, { id: 'c', s: 500, fin: 60 }, { id: 'd', s: 950, fin: 0 }]).map((x: { id: string }) => x.id)).toEqual(['c', 'b', 'd', 'a']);
    expect(leeEstado('c|17|350|61.2')).toEqual({ k: 'c', plan: 17, s: 350, fin: 61.2 }); expect(leeEstado('<b>').k).toBe(''); expect(leeEstado(undefined).k).toBe('');
  });
  it('se puede correr de un sitio a otro, y no de un sitio a sí mismo', () => {
    expect(circuitoDe('castillo>estacion')).toMatchObject({ desde: 'castillo', por: ['estacion'], ida: true }); expect(circuitoDe('castillo>castillo')).toBeNull(); expect(circuitoDe('../x')).toBeNull(); expect(circuitoDe(undefined)).toBeNull();
    for (const [a] of SITIOS) for (const [b] of SITIOS) if (a !== b) expect(`${a}>${b}`.length).toBeLessThanOrEqual(30);
  });
  it('los coches nuevos tienen motor propio y los muebles están', () => {
    for (const k of ['pleya', 'padel', 'horiz']) expect(MOTORES[DE[k]], k).toBeTruthy(); for (const f of ['muebles.glb', 'muebles.webp', 'muebles-m.webp']) expect(existsSync('next/' + f)).toBe(true);
  });
});
