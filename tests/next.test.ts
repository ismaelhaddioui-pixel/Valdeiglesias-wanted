import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error módulo de JavaScript sin tipos: lo usa el navegador tal cual
import { P, creaCuerpo, inercia, muelle, mueveCuerpo } from '../next/fisica.js';

// @ts-expect-error módulo de JavaScript sin tipos
import { creaRitmo, ESCALAS } from '../next/ritmo.js';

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

describe('Next en el móvil', () => {
  const corre = (r: { mide: (ms: number) => boolean }, ms: () => number, seg: number) => { for (let t = 0; t < seg * 1000; t += ms()) r.mide(ms()); };
  it('sube la resolución si va sobrado', () => { const r = creaRitmo(2, 4); corre(r, () => 16.6, 30); expect(r.i).toBe(4); });
  it('baja si no llega y se queda donde va bien', () => {
    const r = creaRitmo(2, 4); corre(r, () => 14 + ESCALAS[r.i] ** 2 * 14, 60); expect(r.i).toBeLessThan(2); expect(r.fijo).toBe(false);
  });
  it('si bajar no arregla nada, vuelve a la de partida y no la toca más', () => { const r = creaRitmo(2, 4); corre(r, () => 33.3, 40); expect(r.i).toBe(2); expect(r.fijo).toBe(true); });
  it('ignora los parones sueltos', () => { const r = creaRitmo(2, 4); for (let i = 0; i < 50; i++) r.mide(900); expect(r.i).toBe(2); });

  it('repartir una malla en cuadros no pierde ni repite triángulos', async () => {
    (globalThis as { window?: unknown }).window ??= globalThis;
    // @ts-expect-error módulo de JavaScript sin tipos
    const { reparte } = await import('../next/tijera.js');
    const pos: number[] = []; for (let i = 0; i < 200; i++) { const x = (i * 37) % 170 - 85, z = (i * 53) % 130 - 65; pos.push(x, 0, z, x + 1, 0, z, x, 1, z + 1); }
    const { indice, cuadros } = reparte(pos, null, 40) as { indice: Uint32Array; cuadros: { inicio: number; n: number }[] };
    expect([...indice].sort((a, b) => a - b)).toEqual(Array.from({ length: 600 }, (_, i) => i));
    expect(cuadros.length).toBeGreaterThan(4); expect(cuadros.reduce((s, c) => s + c.n, 0)).toBe(600);
    for (const c of cuadros) { const xs = [...indice.slice(c.inicio, c.inicio + c.n)].map((k) => pos[k * 3]); expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(42); }
  });

  it('el tejado parte la planta sin perder superficie y el alero sale hacia fuera', async () => {
    (globalThis as { window?: unknown }).window ??= globalThis;
    // @ts-expect-error módulo de JavaScript sin tipos
    const { mitad, agranda, ejes } = await import('../next/tejados.js');
    const area = (P: number[][]) => Math.abs(P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
    const planta = [[-6, -3], [6, -3], [6, 4], [1, 4], [1, 2], [-6, 2]];
    expect(area(mitad(planta, 1)) + area(mitad(planta, -1))).toBeCloseTo(area(planta), 6);
    for (const P of [planta, [...planta].reverse()]) expect(area(agranda(P, 0.4))).toBeGreaterThan(area(P) + 10);
    const e = ejes(planta.map(([x, z]) => [x * 0.8 - z * 0.6, x * 0.6 + z * 0.8])); expect(e.x1 - e.x0).toBeCloseTo(12, 5); expect(e.z1 - e.z0).toBeCloseTo(7, 5);
  });

  it('cada material tiene su versión ligera y la portada, sus archivos', () => {
    for (const m of ['adoquin', 'arena', 'asfalto', 'hierba', 'ladrillo', 'piedra', 'revoco', 'teja']) for (const k of ['c', 'n']) expect(existsSync(`next/materiales/${m}-${k}-m.webp`), m + k).toBe(true);
    expect(existsSync('next/portada.webp')).toBe(true); expect(readFileSync('next/interfaz.css', 'utf8')).toContain('portada.webp'); expect(readFileSync('next.html', 'utf8')).toContain('next/interfaz.css');
  });
});

describe('coches, taller, peleas y carreras de Next', async () => {
  (globalThis as unknown as { window: unknown }).window ??= {};
  // @ts-expect-error módulo de JavaScript sin tipos
  const { REPARTO, elige } = await import('../next/flota.js');
  // @ts-expect-error módulo de JavaScript sin tipos
  const { PIEZAS, DE_SERIE, precio, mejora } = await import('../next/taller.js');
  // @ts-expect-error módulo de JavaScript sin tipos
  const { GOLPES, dano } = await import('../next/pelea.js');
  // @ts-expect-error módulo de JavaScript sin tipos
  const { CIRCUITOS, traza } = await import('../next/carreras.js');

  it('cada coche del reparto tiene su modelo para ordenador y para móvil, y está en los créditos', () => {
    const n = new Set(Object.values(REPARTO as Record<string, Record<string, number>>).flatMap((x) => Object.keys(x))), cred = readFileSync('CREDITOS.md', 'utf8');
    expect(n.size).toBe(16); for (const k of n) for (const f of ['', '-m']) expect(existsSync(`next/coches/${k}${f}.glb`), k + f).toBe(true);
    expect(cred.match(/sketchfab\.com\/3d-models\/[0-9a-f]{32}/g)).toHaveLength(16);
  });
  it('el reparto da siempre un modelo del tipo pedido', () => {
    for (const t of Object.keys(REPARTO)) for (const a of [0, .3, .77, 1, 5]) expect(Object.keys(REPARTO[t])).toContain(elige(t, a));
    expect(Object.keys(REPARTO.civil)).toContain(elige('desconocido', .5));
  });
  it('en el taller solo se paga lo que cambia y quitar no cuesta', () => {
    expect(precio(DE_SERIE, DE_SERIE)).toBe(0); expect(precio({}, { nitro: 1 })).toBe(900); expect(precio({ nitro: 1 }, { nitro: 1, motor: 1 })).toBe(600);
    expect(precio({ neon: '#fff', aler: 3 }, {})).toBe(0);
    const claves = (Object.values(PIEZAS) as [string][][]).flat().map((x) => x[0]); expect(new Set(claves)).toEqual(new Set(Object.keys(DE_SERIE)));
  });
  it('cada pieza de motor mejora el coche', () => {
    const a = mejora({}), b = mejora({ motor: 3, turbo: 3, gomas: 2, frenos: 2 }); expect(a).toEqual({ acc: 1, max: 1, agarre: 1, freno: 0 });
    for (const k of ['acc', 'max', 'agarre', 'freno']) expect(b[k]).toBeGreaterThan(a[k]); expect(b.max).toBeLessThan(1.5);
  });
  it('la guardia para casi todo, el cansancio resta y el contraataque suma', () => {
    for (const k of Object.keys(GOLPES)) { const d = dano(k); expect(d).toBeGreaterThan(0); expect(dano(k, { guardia: true })).toBeLessThan(d * .25); expect(dano(k, { cansado: true })).toBeLessThan(d); expect(dano(k, { contra: true })).toBeGreaterThan(d); expect(dano(k, { combo: 99 })).toBe(dano(k, { combo: 5 })); }
  });
  it('la trazada va de principio a fin sin saltos y frena antes de la curva', () => {
    const r = traza([{ x: 0, z: 0 }, { x: 0, z: 200 }, { x: 200, z: 200 }], 40), v = r.map((p: { v: number }) => p.v), curva = v.indexOf(Math.min(...v));
    for (let i = 1; i < r.length; i++) expect(Math.hypot(r[i].x - r[i - 1].x, r[i].z - r[i - 1].z)).toBeLessThan(4.01);
    expect(Math.hypot(r.at(-1).x - 200, r.at(-1).z - 200)).toBeLessThan(5); expect(v[2]).toBeGreaterThan(30); expect(v[curva]).toBeLessThan(15);
    for (let i = 1; i <= curva; i++) expect(v[i - 1] ** 2 - v[i] ** 2).toBeLessThan(2 * 7.1 * 4); expect(CIRCUITOS).toHaveLength(3);
  });
});
