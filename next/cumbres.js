// El monte con sentido: ocho riscos que se escalan (con cofre arriba y salto), dianas donde posarse y doce secretos escondidos que se buscan de oído.
import { canto, granito, ruido } from './granito.js';
import { Molde } from './molde.js';
import { dado } from './dado.js';
const T = globalThis.window?.THREE, lim = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
/** Cimas del relieve real (el punto más alto de cada una se afina al levantarla). Los nombres son del juego, no del mapa. */
export const CIMAS = [
  ['cima1', 'La Muela Picada', 280, 1700, 16], ['cima2', 'El Risco del Resacón', 820, 1580, 18], ['cima3', 'La Peña del Suegro', 1780, -640, 16], ['cima4', 'El Dedo Tieso', 1600, -1660, 20],
  ['cima5', 'La Silla de Papi', 880, -2740, 24], ['cima6', 'El Techo', -320, -3100, 26], ['cima7', 'La Bragueta', -860, -4300, 22], ['cima8', 'El Último Mono', 40, -4240, 24],
];
export const SECRETOS = [
  ['La bota de vino de Papi', 'Vacía. Como siempre.'], ['Una dentadura', 'Sonríe. Está mejor que la tuya.'], ['El móvil de Fonsi', 'Tiene 214 llamadas perdidas de su madre.'], ['Una multa de 1998', 'A nombre de un burro. La pagó.'],
  ['Medio jamón enterrado', 'Alguien pensaba volver. Tú has llegado antes.'], ['Un sujetador de leopardo', 'Talla única. Dentro pone «Propiedad del párroco».'], ['La llave de un tractor', 'Del tractor no hay ni rastro.'], ['Una cinta de casete', 'Cara A: rumbas. Cara B: más rumbas.'],
  ['Un gnomo de jardín', 'Lleva aquí años y te estaba mirando.'], ['Una botella con un mensaje', '«Se me ha acabado el papel. Ayuda.»'], ['Una peluca', 'Aún está caliente.'], ['Un lingote que no es de oro', 'Es de queso. Muy curado.'],
];
/** Un peñasco de H metros: ancho por abajo, roto en capas y grietas, con la cara de escalar (z +) casi a plomo y la cima plana. */
const azar = (a, b) => { const v = Math.sin(a * 12.99 + b * 78.23) * 43758.5; return v - Math.floor(v); };
export function penasco(H, sem, poco) {
  const N = poco ? 26 : 52, V = poco ? 15 : 34, p = [], P = []; for (let j = 0; j <= V; j++) { const v = j / V, y = -6 + v * (H + 6), fila = []; for (let i = 0; i < N; i++) { const a = i / N * TAU, s = Math.sin(a), c = Math.cos(a), cara = lim((c - .62) / .25, 0, 1), sq = 4.3 / Math.max(Math.abs(s), Math.abs(c)) ** .82, u = Math.max(0, y / H), capa = .5 * Math.sin(y * 1.15 + ruido(s * 2 + sem, y * .2, c * 2) * 2.4), pie = (1 - u) ** 2.2 * 3.6, gr = ruido(s * 3.1 + sem, y * .55, c * 3.1) * 1.15 + ruido(s * 9, y * 1.7 + sem, c * 9) * .42 - .75 * Math.max(0, 1 - 7 * Math.abs(Math.sin(a * 3.5 + sem + y * .06))) + azar(j, i) * .3; let r = sq + (pie + capa + gr) * (1 - cara); if (y > H - .9) r = Math.max(4.4, r - .3); if (cara > .5) r = 4.28 / c + ruido(s * 8, y * .9, sem) * .16 + azar(i, j) * .22; fila.push([s * r, j === V ? H : y, c * r]); } P.push(fila); }
  const t = (a, b, c) => p.push(...a, ...b, ...c); for (let j = 0; j < V; j++) for (let i = 0; i < N; i++) { const a = P[j][i], b = P[j][(i + 1) % N], c = P[j + 1][(i + 1) % N], d = P[j + 1][i]; t(a, b, c); t(a, c, d); } for (let i = 0; i < N; i++) t([0, H, 0], P[V][i], P[V][(i + 1) % N]);
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.computeVertexNormals(); return G;
}
/** Lo que paga una diana según a cuántos metros del centro te posas. */
export const premioDiana = (d, r = 14) => d > r ? 0 : d < 1.6 ? 500 : d < 5 ? 260 : d < 9 ? 140 : 70;
/** Cada cuánto pita el detector: más seguido cuanto más cerca; nada a más de 55 m. */
export const pitido = (d) => d > 55 ? 0 : .12 + (d / 55) ** 1.25 * 1.5;

export function creaCumbres(g, op, { obrador: O, escalada, salto, prog }) {
  let roca2 = null; const S = g.S, p = g.player, P = g.POI, poco = op.directo, DI = [], nx = () => { const n = prog.nx(); n.cimas ??= {}; n.secretos ??= {}; return n; }, cobra = (e, xp, por) => { S.money += e; g.updMoney(); prog.da(xp, por); g.save(); };
  const pt = { x: 0, z: 0 }, libre = (x, z, r) => { pt.x = x; pt.z = z; g.collideCircle(pt, r, 0); return Math.hypot(pt.x - x, pt.z - z) < .02 && !g.roadHitEx(x, z, 2); };
  /** Sube desde la semilla hasta lo más alto que haya cerca y sin nada encima. */
  function afina(x, z) { for (let r = 24; r > 2; r *= .6) for (let k = 0; k < 6; k++) { let b = null, h = g.hgt(x, z); for (let i = 0; i < 12; i++) { const X = x + Math.cos(i / 12 * TAU) * r, Z = z + Math.sin(i / 12 * TAU) * r, q = g.hgt(X, Z); if (q > h) { h = q; b = [X, Z]; } } if (!b) break; [x, z] = b; } for (let d = 0; d < 40; d += 3) for (let i = 0; i < 10; i++) { const X = x + Math.cos(i / 10 * TAU) * d, Z = z + Math.sin(i / 10 * TAU) * d; if (libre(X, Z, 7)) return [X, Z]; } return [x, z]; }
  const baja = (x, z, d) => { let m = 1e9, a = 0; for (let i = 0; i < 24; i++) { const q = i / 24 * TAU, h = g.hgt(x + Math.sin(q) * d, z + Math.cos(q) * d); if (h < m) { m = h; a = q; } } return a; };

  function risco(k, H, n, id, sem) {
    const R = dado(sem * 97 + 5);
    k.muro(0, 0, 8.6, 8.2, H); k.suelo(0, H, 0, 8.4, 8); const roca = new Molde(); roca.pon(penasco(H, sem, poco), '#ffffff');
    for (let i = 0; i < 9; i++) { const a = .75 + i / 9 * (TAU - 1.5), r = 7.6 + R() * 4, e = 1.1 + R() * 2; roca.pon(canto(e, e * (.6 + R() * .4), e * .9, R() * 60, poco ? 1 : 2, false), '#ffffff', Math.sin(a) * r, .1, Math.cos(a) * r); }
    const CO = ['#c5362b', '#f1c40f', '#2b8fc8', '#3aa35a']; for (let y = .7, i = 0; y < H - .2; y += .55, i++) k.mol('').bola(Math.sin(i * 1.9) * 1.1 + Math.sin(i * .31) * .7, y, 4.72, .1 + (i % 3) * .03, CO[(i / 11 | 0) % 4], .8, 6); for (let y = 8; y < H - 2; y += 8) roca.pon(canto(1.5, .3, .75, y, 1, false), '#ffffff', 0, y - .25, 4.7);
    // arriba: hito de piedras, bandera, manga de viento y cofre
    for (let i = 0; i < 6; i++) roca.pon(canto(.7 - i * .09, .24, .6 - i * .08, i * 7, 1, false), '#ffffff', -2.6, H + .15 + i * .3, -2.4); k.tubo('', -2.6, H + 1.7, -2.4, .035, .03, 2.6, '#dfe3e6', 5, false); k.suelto(new Molde().caja(.62, 0, 0, 1.2, .7, .02, '#c5362b').caja(.62, .23, .012, 1.2, .24, .02, '#f1c40f'), '', -2.6, H + 3.4, -2.4, (o, dt, t) => { o.rotation.y = .5 + Math.sin(t * 2.1) * .35; });
    k.tubo('', 3.4, H, -3, .04, .04, 2.8, '#dfe3e6', 5, false); k.mol('').barra([3.4, H + 2.7, -3], [2.2, H + 2.45, -3.5], .2, '#ff7a1f', 7); k.mol('madera').caja(2.5, H, .6, 1.1, .55, .7, '#7a5632', .3).caja(2.5, H + .55, .6, 1.14, .16, .74, '#5a3a22', .3); k.mol('oro').caja(2.38, H + .4, .97, .2, .24, .05, '#e0b13a', .3);
    k.cartel(n.toUpperCase() + ` · ${H} m`, -3.9, 1.5, 6.3, 2.8, '#3d4a2c', '#f3ead8'); k.tubo('', -3.9, -.6, 6.24, .05, .05, 2, '#6b4a2c', 6, false);
    k.puerta(0, 6.6, 2.8, 'Escalar ' + n, 'ESCALAR', () => { if (p.y > k.Y0 + H - 2) return; escalada.empieza(k, (si) => si && corona(id, n), { alto: H, z: 5 }); });
    k.puerta(2.5, .8, 1.9, 'Abrir el cofre', 'COFRE', () => corona(id, n, true), H);
    const o = new T.Mesh(roca.hecho(), roca2 ??= (() => { const m = granito(op).clone(); m.color.set('#a8a29a'); m.onBeforeCompile = granito(op).onBeforeCompile; return m; })()); o.castShadow = o.receiveShadow = true; o.userData.nxP = true; k.g.add(o);
  }
  function corona(id, n, cofre) {
    const q = nx(), ya = q.cimas[id]; if (cofre) { if (ya === 2) return g.hint('Ya lo abriste. Dentro queda un chicle usado', 2.4); q.cimas[id] = 2; const L = Object.keys(q.cimas).filter((k) => q.cimas[k] === 2).length, e = 300 + L * 100; cobra(e, 80, 'cofre de ' + n); g.uiSnd('success'); g.banner(L === CIMAS.length ? '¡LOS OCHO RISCOS!' : 'COFRE ABIERTO', L === CIMAS.length ? 'Eres más cabra que persona · +5.000 €' : `${L} de ${CIMAS.length} · +${e} €`, 4); if (L === CIMAS.length) cobra(5000, 300, 'los ocho riscos'); return; }
    if (!ya) { q.cimas[id] = 1; cobra(150, 60, n); } setTimeout(() => g.hint('Mira hacia el valle y salta: abajo hay una diana pintada', 4), 4200);
  }
  CIMAS.forEach(([id, n, x, z, H], i) => {
    P[id] = { id, name: n, x, z, kind: 'nx', rp: { x, z } }; let listo = false;
    const s = O.pon({ id, n, x, z, r: 12, lejos: -99, y() { return g.hgt(s.x, s.z); }, haz(k) { risco(k, H, n, id, i + 1); diana(i, n); } }); s.coloca = () => { if (listo) return; listo = true; s.lejos = 760; const [a, b] = afina(x, z); s.x = a; s.z = b; let m = 1e9; for (let j = 0; j < 16; j++) { const q = j / 16 * TAU, d = Math.abs(g.hgt(a + Math.sin(q) * 6, b + Math.cos(q) * 6) - g.hgt(a, b)); if (d < m) { m = d; s.yaw = q; } } P[id].x = a; P[id].z = b; const [u, v] = [a + Math.sin(s.yaw) * 8, b + Math.cos(s.yaw) * 8]; P[id].rp = { x: u, z: v }; };
  });
  // ---------- dianas ----------
  function diana(i, n) {
    const s = O.busca(CIMAS[i][0]), a = baja(s.x, s.z, 190); let b = null; for (const d of [170, 200, 140, 230, 120, 260]) { for (const e of [0, .25, -.25, .5, -.5, .8, -.8]) { const x = s.x + Math.sin(a + e) * d, z = s.z + Math.cos(a + e) * d; let ll = 0; for (let j = 0; j < 8; j++) ll = Math.max(ll, Math.abs(g.hgt(x + Math.sin(j) * 12, z + Math.cos(j) * 12) - g.hgt(x, z))); if (libre(x, z, 14) && g.hgt(x, z) < g.hgt(s.x, s.z) - 6 && (!b || ll < b.ll)) b = { x, z, ll }; } if (b && b.ll < 5) break; } if (!b) return;
    const pos = [], col = [], Y = g.hgt(b.x, b.z), an = [[0, 1.6, '#f4efe4'], [1.6, 5, '#d8351f'], [5, 9, '#f4efe4'], [9, 14, '#1d6fb0']], N = poco ? 28 : 44, v = (r, q) => { const x = Math.cos(q) * r, z = Math.sin(q) * r; return [x, g.hgt(b.x + x, b.z + z) - Y + .16, z]; }, c = new T.Color(); for (const [r0, r1, co] of an) { c.set(co); for (let k = Math.floor(r0); k < r1; k += 2) { const q0 = Math.max(r0, k), q1 = Math.min(r1, k + 2); for (let j = 0; j < N; j++) { const A = j / N * TAU, B = (j + 1) / N * TAU; pos.push(...v(q0, A), ...v(q1, B), ...v(q1, A), ...v(q0, A), ...v(q0, B), ...v(q1, B)); for (let u = 0; u < 6; u++) col.push(c.r, c.g, c.b); } } }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setAttribute('color', new T.Float32BufferAttribute(col, 3)); G.computeVertexNormals(); const m = new T.Mesh(G, new T.MeshLambertMaterial({ vertexColors: true, side: 2, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.position.set(b.x, Y, b.z); m.userData.nxP = true; m.receiveShadow = true; g.scene.add(m); DI.push({ ...b, y: Y, m, n });
  }
  salto.alPosar = (l, q) => { const o = DI.find((k) => Math.hypot(k.x - l.x, k.z - l.z) < 14); if (!o || Math.abs(l.y - o.y) > 8) return 0; const d = Math.hypot(o.x - l.x, o.z - l.z), e = premioDiana(d) + (q === 'perfecta' ? 60 : 0), n = nx(), r = d < (n.diana ?? 99); if (r) n.diana = Math.round(d * 10) / 10; cobra(e, d < 1.6 ? 90 : 45, 'diana'); g.uiSnd('success'); g.banner(d < 1.6 ? '¡EN TODO EL CENTRO!' : 'DIANA', `A ${d.toFixed(1)} m del centro${r ? ' · ¡tu mejor!' : ''} · +${e} €`, 3.6); return e; };
  // ---------- secretos ----------
  let SE = null, tP = 0, obj = null, aviso = 0; function esconde() { const R = dado(4471); SE = SECRETOS.map(([n, txt], i) => { const c = CIMAS[i % CIMAS.length]; for (let k = 0; k < 40; k++) { const a = R() * TAU, d = 70 + R() * 210, x = c[2] + Math.sin(a) * d, z = c[3] + Math.cos(a) * d; if (x > -1650 && z > -6200 && z < 2440 && libre(x, z, 1.2)) return { i, n, txt, x, z }; } return { i, n, txt, x: c[2] + 30, z: c[3] + 30 }; }); }
  function toma(q) { const n = nx(); n.secretos[q.i] = 1; const k = Object.keys(n.secretos).length; cobra(200, 50, 'secreto'); g.uiSnd('success'); if (obj) obj.visible = false; g.banner(q.n.toUpperCase(), `${q.txt} · ${k} de ${SECRETOS.length} secretos · +200 €`, 5); if (k === SECRETOS.length) { cobra(8000, 400, 'todos los secretos'); setTimeout(() => g.banner('¡LOS TIENES TODOS!', 'El gnomo dice que ya puedes irte a casa · +8.000 €', 5), 5200); } }
  function caja() { const M = new Molde(); M.caja(0, 0, 0, .7, .42, .5, '#7a5632', .2).caja(0, .42, 0, .74, .1, .54, '#5a3a22', .2).caja(0, .2, .27, .16, .18, .04, '#e0b13a', .2); obj = new T.Group(); const c = new T.Mesh(M.hecho(), g.matCar), r = new T.Mesh(new T.TorusGeometry(.62, .035, 5, 22).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false })); r.position.y = .08; for (const o of [c, r]) { o.userData.nxP = true; obj.add(o); } obj.userData.nxP = true; g.scene.add(obj); }
  let t = 0, tS = 0; const cerca = () => { if (!SE) return null; const n = nx(); let b = null, m = 1e9; for (const q of SE) { if (n.secretos[q.i]) continue; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < m) { m = d; b = q; } } return b && { q: b, d: m }; };
  return {
    CIMAS, DI, /** Ahí no crece hierba. */ tapa: (x, z) => DI.some((o) => Math.abs(o.x - x) < 14 && Math.abs(o.z - z) < 14) || CIMAS.some(([id]) => Math.abs(P[id].x - x) < 6 && Math.abs(P[id].z - z) < 6), corona, toma, cerca, get secretos() { return SE; }, cuenta: () => { const n = nx(); return { cimas: Object.values(n.cimas).filter((v) => v === 2).length, de: CIMAS.length, secretos: Object.keys(n.secretos).length, sde: SECRETOS.length }; },
    antes(dt) {
      if (!(dt > 0)) return; t += dt; if (t < 2.5) return; if (!SE) { for (const [id] of CIMAS) O.busca(id).coloca(); return esconde(); } for (const o of DI) o.m.visible = !S.inside && Math.hypot(o.x - g.camera.position.x, o.z - g.camera.position.z) < (poco ? 420 : 800);
      if ((tS -= dt) > 0) { tP -= dt; return; } tS = .1; tP -= .1; if (S.inside || p.car || S.mission || p.y > g.hgt(p.x, p.z) + 6) { if (obj) obj.visible = false; return; }
      const c = cerca(), k = c ? pitido(c.d) : 0; if (!k) { if (obj) obj.visible = false; aviso = 0; return; } if (!obj) caja(); obj.visible = true; obj.position.set(c.q.x, g.hgt(c.q.x, c.q.z), c.q.z); if (!aviso) { aviso = 1; g.hint('Suena algo por aquí: sigue el pitido', 3); } if (c.d < 1.9) return toma(c.q); if (tP <= 0) { tP = k; g.beep(520 + (1 - lim(c.d / 55, 0, 1)) * 760, .05, 'sine', .11); }
    },
  };
}
