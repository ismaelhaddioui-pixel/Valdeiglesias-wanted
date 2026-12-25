// Subirse a lo alto y tirarse: el adarve y la torre del homenaje del castillo, el andamio de la iglesia, el ala delta y la obra de parkour.
// Las medidas de castillo e iglesia son las del juego (planta del Catastro); escaleras, andamio, interior de la torre y obra son nuestras.
import { Molde } from './molde.js';
import { lejos } from './guia.js';
const T = window.THREE;
/** Tiempos de la obra: quién manda, en segundos. */
export const MARCAS = [['Fuki', 62], ['El Nano', 85], ['La Trini', 120]], PREMIO = [900, 450, 200, 60];
export const puestoObra = (s) => 1 + MARCAS.filter((m) => m[1] < s).length;
/** Lo que se cobra por un vuelo: solo si es largo, y más si es récord. */
export const vuelo = (m, rec = 0) => m < 200 ? 0 : Math.round(m / 12) + (m > rec ? 150 : 0);

export function creaAltura(g, op, { obrador: O, aereo, extra, prog }) {
  const S = g.S, p = g.player, P = g.POI, MA = '#7a5632', MA2 = '#94693d', HI = '#8d9499';
  const suelta = () => { S.onTower = false; S.clampP = null; };
  /** Sube y deja al jugador en un punto alto de fuera (sale de la sala si hace falta). */
  function ponle(x, z, y) { if (S.inside) { S.ret = { x, z }; g.exitRoom(); } suelta(); p.x = x; p.z = z; p.y = y + .05; p.vx = p.vz = p.vy = 0; g.fade(); }

  // el relieve llega después de crear esto: las alturas se piden al usarlas
  const yc = () => g.hgt(P.castillo.x, P.castillo.z), yi = () => g.hgt(P.iglesia.x, P.iglesia.z), TOP = () => yi() + 30;

  // ---------- ala delta ----------
  let V = null; function lanza(x, z, y, rad = 9) { const a = g.camS.yaw; suelta(); aereo.monta('delta', x + Math.sin(a) * rad, z + Math.cos(a) * rad, a, y + 1.6); V = { x, z, t: 0 }; g.banner('ALA DELTA', 'Pasa por las columnas de aire para subir', 3); }
  const TER = [[P.castillo.x + 40, P.castillo.z - 60], [P.iglesia.x + 40, P.iglesia.z - 190], [-520, 120], [122, 452], [430, 260], [-300, 620], [490, 1500], [700, -420]], NT = op.directo ? 10 : 22; let ter = null;
  function termicas(dt, c) {
    if (!ter) { const m = new Molde(); m.caja(0, 0, 0, .5, 5, .5, '#fff1c8'); ter = new T.InstancedMesh(m.hecho(), new T.MeshBasicMaterial({ color: '#ffe9b0', transparent: true, opacity: .3, depthWrite: false }), TER.length * NT); ter.frustumCulled = false; ter.userData.nxP = true; g.scene.add(ter); }
    ter.visible = !!c; if (!c) return; const M = new T.Matrix4(), q = performance.now() / 1000; TER.forEach(([x, z], i) => { const y = g.hgt(x, z); for (let j = 0; j < NT; j++) { const h = (j / NT * 130 + q * 9) % 130, a = j * 2.4 + q * .8, r = 13 + Math.sin(j) * 4; ter.setMatrixAt(i * NT + j, M.makeTranslation(x + Math.cos(a) * r, y + h, z + Math.sin(a) * r)); } const d = Math.hypot(c.x - x, c.z - z); if (d < 24 && c.y < y + 150) { c.sopla = 7; if (!V?.av) { if (V) V.av = 1; g.hint('¡Aire caliente! Da vueltas aquí para subir', 2.4); } } }); ter.instanceMatrix.needsUpdate = true;
  }

  // ---------- castillo: escalera al adarve y torre del homenaje ----------
  const C = P.castillo, KX = 9.95, KZ = -13;
  O.pon({ id: 'castillo', n: 'Castillo de la Coracera', x: C.x, z: C.z, y: yc, r: 34, lejos: 320, haz(k) {
    const pie = (x, z) => { const [a, b] = k.W(x, z); return g.hgt(a, b) - yc(); }, y0 = pie(2.4, -10); k.sube('', 2.4, y0, -10, -15.6, 11, -10, 2, MA, true); for (let i = 0; i < 6; i++) { const u = (i + .8) / 6, x = 2.4 - 18 * u, h = y0 + (11 - y0) * u; for (const z of [-10.9, -9.1]) k.mol('').caja(x, pie(x, z) - .3, z, .18, h - pie(x, z) + .3, .18, MA2); } for (const y of [.55, 1.05]) k.mol('').barra([2.4, y0 + y, -9.05], [-15.6, 11 + y, -9.05], .045, MA2);
    k.mol('').caja(-16.9, 10.88, -10.2, 2.8, .12, 2.6, MA); k.planta(-16.9, 11, -10.2, 3.2, 2.8); k.planta(-8, 11, 15.8, 4, 2.4); for (const [x, z] of [[-18, -9.1], [-15.7, -9.1]]) k.mol('').caja(x, pie(x, z) - .3, z, .2, 11.2 - pie(x, z), .2, MA2);
    // patio: pozo, puesto de armas, bancos, estandartes y quien lo enseña
    const pa = pie(-3, 4); k.tubo('granito', -3, pa - .3, 4, 1.1, 1.1, 1.2, '#b9b0a0', 16); k.mol('').tubo(-3, pa + .82, 4, .85, .85, .1, '#0f1a20', 0, 0, 0, 16); for (const s of [-1, 1]) k.mol('').caja(-3 + s, pa + .8, 4, .14, 2, .14, MA); k.mol('').barra([-4.1, pa + 2.8, 4], [-1.900, pa + 2.8, 4], .08, MA2).caja(-3, pa + 1.9, 4, .34, .34, .34, MA2);
    for (const [x, z, ry] of [[6, 6, .2], [8.6, 3.4, .2]]) { const q = pie(x, z); k.caja('', x, q, z, 2.2, .9, .9, MA, { ry }); for (let i = 0; i < 4; i++) k.mol('').barra([x - .8 + i * .5, q + .92, z - .3], [x - .7 + i * .5, q + .95, z + .4], .025, i % 2 ? '#c9ccd0' : HI); } for (let i = 0; i < 4; i++) { const x = 10.75, z = -3 + i * 5; k.suelto(new Molde().caja(0, -2.6, 0, .05, 2.6, 1.3, i % 2 ? '#8d1f14' : '#d8a92c').caja(.03, -1.7, 0, .05, .8, .5, i % 2 ? '#d8a92c' : '#8d1f14'), '', x, 8.6, z, (o, dt, t) => { o.rotation.z = Math.sin(t * 1.6 + i) * .05; }); }
    k.persona(-6, 9.5, 0, 'Hablar', ['#8d1f14', '#e0ac83', '#3a2f28', '#5a3a22'], pie(-6, 9.5)); const ma = pie(4, 1); k.caja('', 3.6, ma, 1, .3, 1.8, .3, MA2); k.mol('').bola(3.6, ma + 1.95, 1, .2, '#b8bec3').caja(3.6, ma + .9, 1, .8, .9, .4, '#9aa1a8');
    // puerta de la torre, en la cara del patio
    const pt = pie(7, -6); k.mol('granito').caja(7, pt - .3, -6.35, 2.4, 3.5, .3, '#cfc6b6'); k.mol('').caja(7, pt, -6.17, 1.5, 2.6, .08, '#4a2f1a'); for (const y of [.5, 1.9]) k.mol('').caja(7, pt + y, -6.12, 1.4, .1, .05, '#1d1a18'); k.puerta(7, -5, 2, 'Entrar en la torre del homenaje', 'ENTRAR', () => g.enterRoom('torreon'), pt);
    for (const s of [-1.5, 1.5]) k.mol('luz').bola(7 + s, pt + 2.5, -6, .14, '#ffb45a');
    // arriba del todo
    const t = 25; k.mol('').barra([KX, t, KZ], [KX, t + 7.5, KZ], .07, HI); k.suelto(new Molde().caja(1.5, -1.6, 0, 3, 1.6, .04, '#8d1f14').caja(1.5, -1.05, .01, 3, .5, .05, '#e2b33a'), '', KX, t + 7.4, KZ, (o, dt, q) => { o.rotation.y = .6 + Math.sin(q * .9) * .25; }); k.mol('').tubo(KX + 4.4, t, KZ + 4.4, .06, .06, 1.3, HI).barra([KX + 4.4, t + 1.35, KZ + 4.4], [KX + 4.9, t + 1.5, KZ + 4.9], .09, '#2b2f34', 10);
    k.puerta(KX - 3.4, KZ - 3.4, 1.8, 'Bajar por dentro de la torre', 'BAJAR', () => { S.ret = null; g.enterRoom('torreon'); const [a, b] = k.W(7, -4.6); S.ret = { x: a, z: b }; }, t); k.mol('').caja(KX - 3.4, t, KZ - 3.4, 1.4, .1, 1.4, MA);
    const [dx, dz] = k.W(KX, KZ); k.puerta(KX + 3.2, KZ + 3.200, 1.9, 'Coger el ala delta', 'ALA DELTA', () => lanza(dx, dz, yc() + t, 11), t); k.mol('').barra([KX + 2, t + .3, KZ + 4.600], [KX + 4.600, t + 1.6, KZ + 2], .05, HI).caja(KX + 3.3, t + .5, KZ + 3.3, 3, .04, .5, '#d8451f', Math.PI / 4, 0, .3);
  } });
  O.salida(O.sala({ id: 'torreon', n: 'Torre del homenaje', ox: 6360, oz: 4300, w: 11.4, d: 11.4, sz: 4.2, haz(k) {
    const PI = '#b8ad9a', R = 5.7; k.mol('granito').caja(0, -.1, 0, 11.8, .1, 11.8, '#8f877a'); for (const [x, z, w, d] of [[0, -R, 11.8, .4], [0, R, 11.8, .4], [-R, 0, .4, 11.8], [R, 0, .4, 11.8]]) k.mol('granito').caja(x, 0, z, w, 7.4, d, PI); for (let i = -2; i <= 2; i++) k.mol('').caja(i * 2.2, 6.7, 0, .35, .45, 11.4, '#4a3220'); k.mol('').caja(0, 7.15, 0, 11.8, .15, 11.8, '#5d4028');
    k.mol('').caja(0, .01, -.4, 3, .02, 8.6, '#7d1a17').caja(-1.4, .015, -.4, .1, .02, 8.6, '#d8a92c').caja(1.4, .015, -.4, .1, .02, 8.6, '#d8a92c'); k.caja('granito', 0, 0, -4.4, 4.4, .35, 2, '#a59b8b', { piso: 1, ch: false }); k.caja('', 0, .35, -4.7, 1.2, .55, 1, '#4a2f1a'); k.mol('').caja(0, .9, -5.1, 1.3, 1.9, .18, '#4a2f1a').caja(0, .9, -4.7, 1, .1, .8, '#8d1f14'); for (const s of [-1, 1]) { k.mol('').caja(s * .6, .9, -4.7, .14, .4, .9, '#4a2f1a'); k.mol('oro').bola(s * .6, 2.86, -5.1, .13, '#fff'); }
    k.caja('', -3.7, 0, .6, 1.2, .85, 4.4, MA); for (const x of [-4.6, -2.8]) k.caja('', x, 0, .6, .35, .45, 4, MA2, { ch: false }); for (let i = 0; i < 4; i++) k.mol(i % 2 ? 'oro' : '').tubo(-3.9 + (i % 2) * .4, .85, -.9 + i, .09, .06, .2, i % 2 ? '#fff' : '#9aa1a8'); k.mol('').bola(-3.7, .98, .6, .14, '#a33b1f').bola(-3.5, .97, .75, .12, '#c98a1e');
    // chimenea, armaduras, tapices y cofre
    k.caja('granito', 5, 0, 0, 1.2, 1.5, 2.6, '#8f877a'); k.mol('').caja(4.38, .1, 0, .06, 1.2, 1.6, '#0d0c0b'); k.mol('granito').caja(5.1, 1.5, 0, 1, 5, 1.8, '#a59b8b'); for (let i = 0; i < 3; i++) k.suelto(new Molde().bola(0, 0, 0, .2 + i * .04, ['#ff7a1f', '#ffb13d', '#ffd98a'][i], 1.8), 'luz', 4.34, .42, -.4 + i * .4, (o, dt, t) => { o.scale.y = 1 + Math.sin(t * 9 + i * 2) * .3; });
    for (const [x, z] of [[-5, -4.6], [5, -4.6], [-5, 4.6]]) { k.caja('granito', x, 0, z, .9, .25, .9, '#8f877a'); const m = k.mol(''); for (const s of [-1, 1]) m.tubo(x + s * .14, .25, z, .1, .12, .85, '#9aa1a8').barra([x + s * .3, 1.6, z], [x + s * .36, 1.02, z + .12], .07, '#8d949b'); m.caja(x, 1.08, z, .5, .62, .32, '#aeb5bb').bola(x, 1.88, z, .17, '#b8bec3', 1.15).caja(x, 1.84, z + .15, .2, .04, .05, '#111').barra([x + .42, .25, z + .16], [x + .42, 2.5, z + .16], .025, MA); }
    for (const [x, z, ry, c] of [[-2.6, -5.47, 0, '#8d1f14'], [2.6, -5.47, 0, '#1f3f6d'], [-5.47, -2, Math.PI / 2, '#1f5a35'], [5.47, 3, -Math.PI / 2, '#8d1f14']]) k.mol('').caja(x, 2.2, z, 1.5, 3.2, .05, c, ry).caja(x + Math.sin(ry) * .03, 3.2, z + Math.cos(ry) * .03, .7, .9, .06, '#e2b33a', ry); for (const [x, z] of [[-5.3, 1.6], [5.3, -2.4], [-1.4, -5.3], [1.4, -5.3]]) k.mol('luz').bola(x, 2.7, z, .15, '#ffb45a');
    k.caja('', 3.4, 0, -4.6, 1.1, .55, .7, MA); k.mol('oro').caja(3.4, .3, -4.23, .2, .2, .05, '#fff'); k.puerta(3.4, -3.6, 1.3, 'Abrir el cofre', 'COFRE', () => { const n = prog.nx(); if (n.cofre) return g.hint('Ya lo vaciaste. Queda un recibo del Catastro', 2.6); n.cofre = 1; S.money += 1500; g.updMoney(); g.save(); g.uiSnd('success'); g.banner('EL TESORO DE LA CORACERA', '+1.500 € y un reloj de los noventa', 3.4); });
    // caracol
    for (let i = 0; i < 26; i++) { const a = i * .42; k.mol('granito').caja(3.9 + Math.cos(a) * .7, i * .28, 4.0 + Math.sin(a) * .7, 1.3, .2, .42, '#a59b8b', -a); } k.tubo('granito', 3.9, 0, 4, .16, .16, 7.2, '#8f877a'); k.puerta(2.6, 3.2, 1.6, 'Subir a lo alto', 'SUBIR', () => { ponle(C.x + KX - 1.8, C.z + KZ - 3.4, yc() + 25); g.hint('Si te asomas y saltas, se abre el paracaídas', 3.6); });
  } }), 0, 5, 'Salir al patio', () => ({ x: C.x + 7, z: C.z - 4.4 }));

  // ---------- iglesia: andamio de obra hasta el tejado, y de ahí al campanario ----------
  const I = P.iglesia, TX = I.x - 12, TZ = I.z + 13.6, RID = 20.55;
  O.pon({ id: 'andamio', n: 'Andamio de la iglesia', x: I.x - 12.35, z: I.z - .25, y: yi, yaw: -1.75, r: 14, lejos: 260, haz(k) {
    const pie = (x, z) => { const [a, b] = k.W(x, z); return g.hgt(a, b) - yi(); }, y0 = pie(8.6, 2), N = 7, dh = (RID - y0) / N, y = (i) => y0 + dh * i, mi = Math.min(pie(-9, 3), pie(9, 3), y0) - .4, m = k.mol('');
    for (let i = 0; i < N; i++) { const s = i % 2 ? -1 : 1, z = i % 2 ? 3.35 : 1.95; k.planta(0, y(i), z, 15.4, 1.35, s > 0 ? Math.PI : 0, y(i + 1)); m.caja(0, (y(i) + y(i + 1)) / 2 - .09, z, 15.7, .08, 1.3, i % 2 ? '#a57a48' : '#b58a55', 0, 0, -s * Math.atan2(dh, 15.4)); const e = -s * 8.4; k.planta(e, y(i + 1), 2.65, 1.9, 2.8); m.caja(e, y(i + 1) - .09, 2.65, 1.7, .08, 2.7, '#b58a55'); for (const h of [.5, 1]) m.barra([s * 7.7, y(i) + h, 4.05], [-s * 7.7, y(i + 1) + h, 4.05], .025, '#d8a92c', 5).barra([e - s * .85, y(i + 1) + h, 1.3], [e - s * .85, y(i + 1) + h, 4], .025, '#d8a92c', 5); }
    for (let x = -9.2; x < 9.3; x += 4.6) for (const z of [1.25, 4.1]) m.barra([x, mi, z], [x, RID + 1.1, z], .035, HI, 6); for (let x = -9.2; x < 9; x += 4.6) for (let i = 0; i < N; i += 2) m.barra([x, y(i), 4.12], [x + 4.6, y(i + 1), 4.12], .022, HI, 5); if (!op.directo) k.mol('malla').caja(-4.6, y(2), 4.18, 9, y(5) - y(2), .02, '#3f7f5a');
    // pasarela por el caballete hasta la torre
    k.planta(-8.4, RID, -.2, 1.900, 5.400); m.caja(-8.4, RID - .09, -.2, 1.7, .08, 5.2, '#b58a55'); k.planta(.6, RID, -2.6, 18.6, 1.7); m.caja(.6, RID - .09, -2.6, 18.6, .08, 1.5, '#b58a55'); for (const z of [-3.35, -1.85]) for (const h of [.5, 1]) m.barra([z < -2 ? -8.4 : -7.4, RID + h, z], [9.4, RID + h, z], .022, '#d8a92c', 5); for (let x = -8; x < 10; x += 3) for (const z of [-3.35, -1.85]) m.barra([x, RID - 1, z], [x, RID + 1, z], .025, HI, 5);
    m.caja(9.62, RID, -2.75, .1, 2.2, 1.2, '#3a2a1f'); k.puerta(8.7, -2.6, 1.7, 'Subir a las campanas', 'SUBIR', () => { const d = g.DOORS.find((q) => q.label === 'Subir al campanario de la iglesia'); d?.act(); }, RID); k.cartel('POR AQUÍ SE SUBE', 6.4, y0 + 2.6, 4.16, 2.6, '#d8a92c', '#17120a'); k.cartel('SALTA Y ESTIRA LOS BRAZOS', -8.2, RID + 1.7, -3.4, 2.2, '#111', '#ffb400', 0, true);
    for (const [x, z] of [[11, 3], [11, 1.3]]) k.mol('').tubo(x, pie(x, z), z, .22, .05, .7, '#ff6a1f'); k.mol('luz').bola(9.2, y0 + 2.4, 4.2, .1, '#ffcf6a');
  }, cada(s, dt) { void dt; if (!s.ok) { s.ok = 1; g.DOORS.push({ x: TX + 2.8, z: TZ - 2.8, y: TOP(), r: 1.5, label: 'Coger el ala delta', short: 'ALA DELTA', act: () => lanza(TX, TZ, TOP()) }, { x: TX - 2.8, z: TZ + 2.8, y: TOP(), r: 1.5, label: 'Saltar en paracaídas', short: 'SALTAR', act: salta }); } } });
  function salta() { const a = g.camS.yaw; suelta(); p.x = TX + Math.sin(a) * 6.4; p.z = TZ + Math.cos(a) * 6.4; p.y = TOP() + 1.6; p.vy = 5; p.vx = Math.sin(a) * 7; p.vz = Math.cos(a) * 7; aereo.paracas(); g.uiSnd('success'); }

  // ---------- la obra: parkour hasta la punta de la grúa ----------
  const AR = [[-19, 1.3, 12], [-4.5, 4, 10], [4, 6.4, 8], [12, 7.9, -5], [16, 11.2, -5], [7, 14.4, -6], [-4, 26, -13], [-4, 35.6, -10], [-4, 35.6, 16]]; let carrera = null; const HG = 34.3;
  const obra = O.pon({ id: 'parkour', n: 'La Obra', x: 122, z: 452, yaw: 0, r: 24, lejos: 420, haz(k) {
    const cont = (x, z, y, c, w = 6) => { k.caja('', x, y, z, w, 2.4, 2.4, c, { piso: 0 }); k.planta(x, y + 2.4, z, w, 2.4); for (let i = 0; i < (op.directo ? 5 : 11); i++) for (const s of [-1, 1]) k.mol('').caja(x - w / 2 + .3 + i * (w - .6) / (op.directo ? 4 : 10), y + .12, z + s * 1.2, .12, 2.16, .06, c); }, Hz = 3.2, bx = 12, bz = -6, HO = '#b4aea4';
    k.mol('tierra').caja(0, -.6, 0, 47, .64, 38, '#a8977a'); k.valla([[-23, 18.500], [-23, -18.500], [23, -18.500], [23, 18.500], [-12, 18.500]], 2, '#c9a227'); k.cartel('LA OBRA · NO PASAR (GUIÑO)', -6, 2.6, 18.6, 7, '#d8a92c', '#17120a');
    k.caja('', -18, 0, 9.4, 1.3, 1.15, 1.3, MA2, { piso: 0 }); k.planta(-18, 1.15, 9.4, 1.3, 1.3); cont(-13.6, 10, 0, '#b8421f'); cont(-4.5, 10, 0, '#1f5a8a'); cont(4, 8, 0, '#3f7f5a'); cont(4, 8, 2.4, '#c9a227');
    // el edificio a medio hacer
    for (let f = 1; f <= 4; f++) { const y = f * Hz; k.mol('').caja(bx, y - .25, bz, 14, .25, 12, HO); k.planta(bx, y, bz, 14, 12); for (const s of [-1, 1]) { k.muro(bx, bz + s * 5.95, 14, .15, y, 0, y - .25); k.muro(bx + s * 6.95, bz, .15, 12, y, 0, y - .25); } for (const x of [-6.4, 0, 6.4]) for (const z of [-5.4, 5.4]) k.caja('', bx + x, y - Hz, bz + z, .4, Hz - .25, .4, '#a39c91'); } for (const x of [-6.4, 0, 6.4]) for (const z of [-5.4, 5.4]) for (const s of [-.1, .1]) k.mol('').barra([bx + x + s, 12.8, bz + z], [bx + x + s, 13.9, bz + z], .02, '#7a3b22', 4);
    const viga = (a, b, w = .5) => { const L = Math.hypot(b[0] - a[0], b[2] - a[2]), ry = Math.atan2(-(b[2] - a[2]), b[0] - a[0]); k.planta((a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2, L, w + .3, ry, b[1]); k.mol('').barra([a[0], a[1] - .14, a[2]], [b[0], b[1] - .14, b[2]], .13, '#c9301f', 4); }; viga([6.6, 4.8, 7.6], [10.600, 6.4, -.2]);
    k.sube('', 17.6, 6.4, -9, 17.6, 9.6, -3, 1.3, MA, true); k.sube('', 7, 9.6, -3, 7, 12.8, -9, 1.3, MA, true); for (const [x, z, y] of [[9.4, -4, 6.4], [13.4, -8, 6.4], [12, -3.600, 9.6], [15, -8.6, 12.8], [9, -2, 12.8]]) { k.mol('').caja(x, y, z, 1.4, .8, 1, '#a8583a'); k.muro(x, z, 1.4, 1, y + .8, 0, y); k.planta(x, y + .8, z, 1.4, 1); }
    viga([5.4, 12.8, -10], [1.6, 12.8, -10], .7);
    // grúa torre: mástil, escalera en caracol cuadrado y pluma
    const cx = -4, cz = -10, m = k.mol(''), AM = '#e2b714'; for (const a of [-1, 1]) for (const b of [-1, 1]) m.caja(cx + a, 0, cz + b, .16, HG + 6, .16, AM); for (let y = 0; y < HG; y += 2.2) for (const s of [-1, 1]) { m.barra([cx - 1, y, cz + s], [cx + 1, y + 2.2, cz + s], .04, AM, 4); m.barra([cx + s, y, cz - 1], [cx + s, y + 2.2, cz + 1], .04, AM, 4); } k.muro(cx, cz, 2.2, 2.2, HG); k.caja('granito', cx, -.4, cz, 4, .8, 4, '#a39c91', { ch: false });
    const R = 2, ES = [[R, R], [R, -R], [-R, -R], [-R, R]]; let y = 12.8, q = 1; k.planta(cx + R, y, cz, 1.3, 5.2); m.caja(cx + R, y - .08, cz, 1.2, .08, 5, HI); const N = Math.round((HG - y) / 2.4), dy = (HG - y) / N; for (let i = 0; i < N; i++) { const a = ES[q % 4], b = ES[(q + 1) % 4], ux = Math.sign(b[0] - a[0]), uz = Math.sign(b[1] - a[1]); k.sube('', cx + a[0] + ux * .5, y, cz + a[1] + uz * .5, cx + b[0] - ux * .5, y + dy, cz + b[1] - uz * .5, 1.1, HI, true); y += dy; k.planta(cx + b[0], y, cz + b[1], 1.3, 1.3); m.caja(cx + b[0], y - .07, cz + b[1], 1.2, .07, 1.2, HI); q++; }
    k.planta(cx, HG, cz, 5.4, 5.400); m.caja(cx, HG - .08, cz, 5.2, .08, 5.2, HI); k.planta(cx, HG, cz + 14.5, 1.8, 26); m.caja(cx, HG - .08, cz + 14.5, 1.1, .08, 26, HI); for (const s of [-.6, .6]) m.barra([cx + s, HG - .05, cz + 2], [cx + s, HG - .05, cz + 27.4], .07, AM, 4); m.barra([cx, HG + 1.5, cz + 2], [cx, HG + 1.1, cz + 27], .06, AM, 4); for (let z = 3; z < 27; z += 2) for (const s of [-.6, .6]) m.barra([cx + s, HG, cz + z], [cx, HG + 1.4, cz + z + 1], .03, AM, 4);
    m.caja(cx, HG - .3, cz - 7, 1.4, .3, 9, AM).caja(cx, HG - 2, cz - 10, 2, 2, 1.8, '#8f8a80').barra([cx, HG + 6, cz], [cx, HG + 1.2, cz + 22], .035, '#2b2f34', 4).barra([cx, HG + 6, cz], [cx, HG, cz - 11], .035, '#2b2f34', 4); k.caja('', cx + 2.1, HG - 2.8, cz + 3.6, 1.4, 2, 1.6, '#f3f1ec', { ch: false }); k.mol('').barra([cx, HG - .2, cz + 20], [cx, HG - 14, cz + 20], .02, '#111', 4).caja(cx, HG - 14.6, cz + 20, .5, .6, .3, '#c9301f'); k.mol('luz').bola(cx, HG + 6.2, cz, .16, '#ff3b2a');
    const [ax, az] = k.W(cx, cz + 26); k.puerta(cx, cz + 25.8, 2, 'Coger el ala delta', 'ALA DELTA', () => lanza(ax, az, k.Y0 + HG, 5), HG); k.persona(-19.5, 14.5, .6, 'Hablar', ['#ff6a1f', '#c98e68', '#24303a', '#1b1512']); k.puerta(-19, 13.4, 2.6, 'Parkour hasta la punta de la grúa', 'PARKOUR', reto);
    for (let i = 0; i < 6; i++) k.mol('').tubo(19 - i * .02, 0, 6 + i * 1.2, .3, .3, 1, '#8d9499', 0, 0, 0, 10); k.caja('', -15, 0, -12, 5, 2.6, 2.6, '#e8e4da'); k.mol('').caja(-13.6, .2, -10.66, .9, 2, .06, '#2b3036');
  }, cada(s, dt) { if (carrera) corre(s, dt); } });
  const aro = new T.Mesh(new T.TorusGeometry(1.15, .1, 8, 28), new T.MeshBasicMaterial({ color: '#ffc62e', toneMapped: false })); aro.visible = false; aro.userData.nxP = true; g.scene.add(aro);
  function reto() { const r = prog.nx().parkour; g.openDialog({ name: 'Fuki', text: `Arriba del todo, a la punta de la grúa, pasando por los aros. ${r ? `Tu marca: ${r.toFixed(1)} s. ` : ''}Yo lo hago en ${MARCAS[0][1]}. Y luego te tiras, claro.`, opts: [['¡Vamos!', () => { g.closeDlg(); carrera = { i: 0, t: 0 }; g.hint('Corre y salta: a los bordes te agarras solo', 3.5); }], ['Otro día', () => g.closeDlg()]] }); }
  function corre(s, dt) {
    const c = carrera, q = AR[c.i], [x, z] = s.k.W(q[0], q[2]), y = s.k.Y0 + q[1]; if (c.i) c.t += dt; aro.visible = true; aro.position.set(x, y, z); aro.rotation.y += dt * 1.6; if ((c.p = (c.p ?? 0) - dt) < 0) { c.p = .3; g.hint(`${c.t.toFixed(0)} s · aro ${c.i + 1} de ${AR.length}`, .6); }
    if (Math.hypot(p.x - s.x, p.z - s.z) > 60 || p.car || S.over > 0) { carrera = null; aro.visible = false; return g.hint('Parkour abandonado', 2); }
    if (Math.hypot(p.x - x, p.z - z) < 1.9 && Math.abs(p.y + 1 - y) < 2.4) { c.i++; g.beep(760 + c.i * 60, .1, 'triangle', .2); if (c.i < AR.length) return; carrera = null; aro.visible = false; const n = prog.nx(), u = puestoObra(c.t), r = !n.parkour || c.t < n.parkour; if (r) n.parkour = c.t; S.money += PREMIO[u - 1]; g.updMoney(); prog.da(r ? 90 : 30, 'parkour'); g.save(); g.uiSnd('success'); g.banner(u === 1 ? '¡LE GANAS A FUKI!' : r ? '¡MARCA NUEVA!' : 'ARRIBA', `${c.t.toFixed(1)} s · +${PREMIO[u - 1]} € · ahora, a volar`, 4); }
  }
  P.parkour = { id: 'parkour', name: 'La Obra (parkour)', x: 122, z: 452, kind: 'nx', rp: { x: 104, z: 474 } }; 
  return {
    lanza, salta, obra, get carrera() { return carrera; }, AR,
    antes(dt) {
      if (!(dt > 0)) return; const c = p.car?.tipo === 'delta' ? p.car : null; if (c || ter?.visible) termicas(dt, c); if (c && V) V.t += dt;
      if (V && !c && !p.car && !aereo.cayendo) { const m = Math.hypot(p.x - V.x, p.z - V.z), n = prog.nx(), d = vuelo(m, n.delta ?? 0); if (V.t > 3) { if (d) { S.money += d; g.updMoney(); prog.da(30, 'vuelo'); } const r = m > (n.delta ?? 0); if (r) n.delta = Math.round(m); g.save(); g.banner(r ? '¡RÉCORD DE VUELO!' : 'TIERRA', `${lejos(m)} en ${Math.round(V.t)} s${d ? ` · +${d} €` : ''}`, 3.4); } V = null; }
    },
  };
}
