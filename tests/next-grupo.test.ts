import { describe, expect, it } from 'vitest';

describe('Juegos, voz, promotora y mapa', async () => {
  (globalThis as unknown as { window: unknown }).window ??= {};
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const m = async (n: string): Promise<any> => import(/* @vite-ignore */ `../next/${n}.js`);
  const [gr, vz, pr, mp, air, pu, cz, ti, ba, te, co, re, de, al, sa] = await Promise.all(['grupo', 'voz', 'promotor', 'mapa', 'airsoft', 'punteria', 'caza', 'tiro', 'bandas', 'tiempo', 'cohete', 'retratos', 'destino', 'altura', 'salas'].map(m));

  it('la misma semilla reparte igual en todos los móviles', () => {
    const a = gr.dado(123456), b = gr.dado(123456), c = gr.dado(9), A = [a(), a(), a()], B = [b(), b(), b()];
    expect(A).toEqual(B); expect(c()).not.toBe(A[0]); for (const v of A) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(1); }
    expect(gr.bits(255)).toBe(8); expect(gr.bits(0b1010)).toBe(2);
  });
  it('gana quien más puntos lleva y sin puntos no se cobra', () => {
    expect(gr.ordena([{ n: 'b', pts: 3 }, { n: 'c', pts: 9 }, { n: 'a', pts: 3 }]).map((q: any) => q.n)).toEqual(['c', 'a', 'b']);
    for (const k of Object.keys(gr.JUEGOS)) { expect(gr.premio(k, 0, 1, 0)).toBe(0); expect(gr.premio(k, 0, 3, 5)).toBeGreaterThan(gr.premio(k, 1, 3, 5)); expect(gr.premio(k, 0, 1, 1e6)).toBeLessThanOrEqual(1200); }
  });
  it('todo juego de grupo lo admite la sala, y su ficha se entiende', () => {
    for (const k of Object.keys(gr.JUEGOS)) expect(sa.PLANES).toContain(k);
    expect(sa.leeEstado('p|1700000000000|1200|101')).toMatchObject({ k: 'p' });
  });
  it('la batalla: la niebla es igual para todos, solo encoge y acaba cerrada', async () => {
    const b = await m('batalla'); let r = 1e9; for (let t = 0; t < b.DURA; t += 1) { const z = b.zona(t, 777), w = b.zona(t, 777); expect(z).toEqual(w); expect(z.r).toBeLessThanOrEqual(r + 1e-9); r = z.r; expect(Math.hypot(z.tx - z.x, z.tz - z.z) + z.tr).toBeLessThanOrEqual(z.r + 1e-6); }
    expect(r).toBeLessThan(5); for (let i = 0; i < 24; i++) { const c = b.caja(9, i); expect(b.ARMAS[c.k]).toBeTruthy(); expect(b.caja(9, i)).toEqual(c); }
  });
  it('la batalla: lo que viaja cabe en las reglas, vuelve igual y la basura no entra', async () => {
    const b = await m('batalla'), B = Array.from({ length: 9 }, (_, i) => ({ x: -260.5 - i, z: 340, yaw: 6.1, vida: 100, arma: 'precision', tiros: 35 })), t = b.escribeBots(B); expect(t.length).toBeLessThanOrEqual(300); const V = b.leeBots(t, 9); expect(V[8].x).toBe(-268.5); expect(V[0].arma).toBe('precision');
    expect(b.leeBots('x', 9)).toBeNull(); for (const q of b.leeBots(Array(9).fill('zzzzzzzzzz.<b>.1').join(','), 9)) { expect(Math.abs(q.x)).toBeLessThanOrEqual(2000); expect(Number.isFinite(q.z)).toBe(true); }
    const ev = Array.from({ length: 6 }, (_, i) => [990 + i, b.codigo('uid-largo-de-verdad-' + i), 200]), f = b.escribeYo({ vida: 100, esc: 100, cofres: 0xffffff, ev, arma: 'precision', tiros: 77 }); expect(`p|${Date.now()}|99|${f}|99.6`.length).toBeLessThanOrEqual(160); expect(b.leeYo(f)).toMatchObject({ vida: 100, esc: 100, cofres: 0xffffff, ev, arma: 'precision' }); expect(b.leeYo('0')).toBeNull(); expect(b.leeYo('900~-4~~1.a.99999~zz')).toMatchObject({ vida: 100, esc: 0 });
  });
  it('la noche de juegos: mismo orden para todos, batalla al final y pasa por la regla del plan', async () => {
    const n = await m('noche'); for (let s = 0; s < 40; s++) { const o = n.orden(s, 5); expect(o).toHaveLength(5); expect(new Set(o).size).toBe(5); expect(o[4]).toBe('batalla'); for (const k of o) expect(sa.PLANES).toContain(k); }
    const q = `noche.5.4.${(2e9).toString(36)}`; expect(q.length).toBeLessThanOrEqual(30); expect(n.leeNoche(q)).toEqual({ n: 5, i: 4, sem: 2e9 }); for (const x of ['noche.5.5.a', 'noche.9.0.a', 'todos', null]) expect(n.leeNoche(x)).toBeNull();
    expect(n.general([{ id: 'b', tot: 5 }, { id: 'a', tot: 5 }, { id: 'c', tot: 9 }]).map((v: any) => v.id)).toEqual(['c', 'a', 'b']);
    const e = await m('gestos'); expect(e.leeGesto('m.12.-300.44')).toEqual({ k: 'm', n: 12, x: -300, z: 44 }); for (const x of ['z.1.1.1', 'b.1.1', '<b>', undefined]) expect(e.leeGesto(x)).toBeNull();
  });
  it('los retos del día: uno por cajón, iguales para todos, y la racha se corta al faltar', async () => {
    const r = await m('retos'); for (let d = 20000; d < 20060; d++) { const L = r.deHoy(d); expect(L.map((q: any) => q.k)).toEqual(r.deHoy(d).map((q: any) => q.k)); L.forEach((q: any, i: number) => expect(r.CAJONES[i].some((c: any) => c[0] === q.k)).toBe(true)); }
    expect(r.sana({ d: 5, h: [1, 'x', 1e9], racha: 3, ult: 4 }, 5)).toEqual({ d: 5, h: [1, 0, 99], racha: 3, ult: 4 }); expect(r.sana({ d: 5, h: [1, 1, 1], racha: 3, ult: 4 }, 6).racha).toBe(0); expect(r.sana({ d: 5, h: [1, 1, 1], racha: 3, ult: 5 }, 6)).toMatchObject({ racha: 3, h: [0, 0, 0] }); expect(r.sana('x', 1).racha).toBe(0);
  });
  it('la voz: llama uno solo y no se traga señales raras', () => {
    expect(vz.llama('ana', 'luis')).toBe(true); expect(vz.llama('luis', 'ana')).toBe(false);
    const ok = { k: 'offer', a: 'x', b: 'y', d: 'v=0\r\n' }; expect(vz.leeSenal(JSON.stringify(ok))).toMatchObject(ok);
    for (const malo of ['', '{', 'null', '3', JSON.stringify({ ...ok, k: 'script' }), JSON.stringify({ ...ok, d: '<b>' }), JSON.stringify({ ...ok, d: 'v=0' + 'x'.repeat(9000) }), undefined]) expect(vz.leeSenal(malo)).toBeNull();
  });
  it('la promotora: clavar plantas renta, el barrio sube y baja y quemar abarata el suelo', () => {
    expect(pr.encaja(0)).toBe(1); expect(pr.encaja(-3)).toBe(pr.encaja(3)); expect(pr.encaja(3)).toBeLessThan(1); expect(pr.encaja(6)).toBe(0);
    const s = pr.SOLARES[6], f = pr.sana({ mio: true, pl: Array(9).fill([0, 1]), uso: 'hotel' }), malo = pr.sana({ mio: true, pl: Array(9).fill([1, .4]), uso: 'hotel' });
    expect(pr.valor(s, f, 3)).toBeGreaterThan(pr.valor(s, malo, 3)); expect(pr.alquiler(f)).toBeGreaterThan(pr.alquiler(malo)); expect(pr.suelo(s, { quemado: true }, 3)).toBeLessThan(pr.suelo(s, null, 3) * .3);
    for (const q of pr.SOLARES) for (let d = 0; d < 60; d++) { const v = pr.mercado(q.id, d); expect(v).toBeGreaterThan(.6); expect(v).toBeLessThan(1.45); }
  });
  it('comprar un solar pelado y venderlo el mismo día no da dinero', () => {
    for (const s of pr.SOLARES) for (let d = 0; d < 30; d++) expect(pr.valor(s, pr.sana({ mio: true }), d)).toBeLessThanOrEqual(pr.suelo(s, null, d));
  });
  it('una partida estropeada no rompe los solares', () => {
    expect(pr.sana(null)).toBeNull(); expect(pr.sana({ pl: 'x', uso: '__proto__', az: 7, col: 'url(x)', nom: 'a'.repeat(99) })).toMatchObject({ pl: [], uso: 'pisos', az: 'nada', col: pr.COLORES[0] }); expect(pr.sana({ pl: Array(50).fill([99, 9]) }).pl).toHaveLength(pr.MAXP);
  });
  it('el mapa agrupa y no amontona', () => {
    expect(mp.clase('solar_felix', {})).toBe('solar'); expect(mp.clase('airsoft', {})).toBe('jugar'); expect(mp.clase('d_gym', {})).toBe('tienda'); expect(mp.clase('castillo', {})).toBe('sitio');
    expect(mp.aclara([{ x: 0, y: 0 }, { x: 5, y: 5 }, { x: 50, y: 0 }], 20)).toHaveLength(2);
  });
  it('en airsoft las barricadas tapan y las bajas dejan ver', () => {
    expect(air.ve({ x: -8, z: 0 }, { x: 8, z: 0 })).toBe(false); expect(air.ve({ x: -28, z: 15 }, { x: -28, z: -15 })).toBe(true); expect(pu.corta({ x: 0, z: 0 }, { x: 10, z: 0 }, [5, 3, 2, 2])).toBe(false);
    const O = { x: 0, y: 0, z: 0 }, D = { x: 0, y: 0, z: 1 }; expect(pu.alcanza(O, D, [{ x: 0, y: 0, z: 20, r: .5, n: 1 }, { x: 3, y: 0, z: 10, r: .5, n: 2 }])).toMatchObject({ n: 1 }); expect(pu.alcanza(O, D, [{ x: 0, y: 0, z: -20, r: .5 }])).toBeNull();
  });
  it('la pesca da peces de su tamaño y la bota existe', () => {
    for (let i = 0; i < 100; i++) { const q = cz.pica(i / 100, i % 10 / 10, .5), P = cz.PECES[q.i]; expect(q.kg).toBeGreaterThanOrEqual(P[1] - .05); expect(q.kg).toBeLessThanOrEqual(P[2] + .05); } expect(cz.pica(.99).i).toBe(5); expect(cz.BICHOS.lince[1]).toBeLessThan(0);
  });
  it('tiro, bandas y tiempo', () => {
    expect(ti.puntua(0)).toBe(10); expect(ti.puntua(2)).toBe(0); for (const k of Object.keys(ti.PRUEBAS)) { expect(ti.medalla(k, ti.PRUEBAS[k].oro)).toBe('oro'); expect(ti.medalla(k, 0)).toBe(''); } expect(ti.cobro('oro')).toBeGreaterThan(ti.cobro('plata'));
    const g = Object.fromEntries(ba.ZONAS.map((z: any) => [z.id, 'tuya'])); expect(ba.renta(g)).toBe(ba.ZONAS.length * 180); expect(ba.estadoDe(ba.ZONAS[0], undefined)).toBe(ba.ZONAS[0].de); expect(ba.cuantos(50)).toEqual({ n: 8, armados: 3, refuerzo: 6 });
    expect(te.tira(0)).toBe(1); expect(te.tira(61)).toBe(0); expect(te.proximo(0)).toBeGreaterThanOrEqual(600);
  });
  it('cohete, saltos y retratos', () => {
    const L = co.tiroParabolico({ x: 0, y: 10, z: 0 }, 0, .8, 80, () => 0); expect(Math.max(...L.map((q: number[]) => q[1]))).toBeGreaterThan(50); expect(co.premioVuelo(99999)).toBe(1500); expect(co.nota(2, 'fino').p).toBe(100);
    expect(al.puestoObra(50)).toBe(1); expect(al.puestoObra(500)).toBe(4); expect(al.vuelo(100)).toBe(0); expect(al.vuelo(900, 0)).toBeGreaterThan(al.vuelo(900, 1000));
    expect(re.quien('Papi: «¡Aquí!»')).toBe('Papi'); expect(re.quien('Has llegado a tu destino')).toBeNull(); expect(de.llano('  Estación  de Robledo!')).toBe('estacion de robledo');
  });
});
