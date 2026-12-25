// La mansión de Haki: casa de dos plantas, piscina alta para tirarse desde la terraza, cabina, garaje de seis plazas y jardín.
// El estilo y las reformas se guardan con la partida (S.nx.casa) y se vuelven a dibujar al momento.
const NEG = '#22262b', TAU = Math.PI * 2;
export const ESTILOS = {
  oro: { n: 'Mármol y oro', p: 0, W: '#f6eedb', S: '#eee2c6', P: '#241b10', t: '#8c1f2b', M: '#5a3a22', oro: 1 },
  toda: { n: 'Entera de oro', p: 25000, W: 'oro', S: '#f3e6c4', P: '#1a120a', t: '#6b1020', M: '#3a2412', oro: 1 },
  negra: { n: 'Negra y oro', p: 9000, W: '#202126', S: '#34353b', P: '#0d0d10', t: '#7a5a12', M: '#141416', oro: 1 },
  blanca: { n: 'Blanca moderna', p: 4000, W: '#f4f3ef', S: '#e7e3d9', P: '#3a3f45', t: '#2f5f7d', M: '#8a6440', oro: 0 },
};
/** Reformas: [nombre, precio, para qué]. */
export const REFORMAS = {
  estatua: ['Estatua de oro', 6000, 'Tú, pinchando, a tamaño de ego'], fuente: ['Fuente con chorros', 4500, 'En la entrada, para que se oiga'], palmeras: ['Palmeras con luces', 3500, 'Doce, como en Miami'],
  focos: ['Cañones de luz', 5000, 'De noche se te ve desde Pelayos'], pista: ['Pista de baile', 8000, 'Suelo de colores y gente bailando'], jacuzzi: ['Jacuzzi en la terraza', 5500, 'Con vistas al pueblo'],
};
export const PISCINA = { x: -15, z: 11.5, w: 22, d: 8.6, agua: 1.25, borde: 1.36 };
export const PLAZAS = [0, 1, 2, 3, 4, 5].map((i) => [27.8 + i * 4.3, -11.6]);

export function hazMansion(k, { g, N, extra, sofa, cipres, arbol, farola }) {
  const casa = extra.casa?.() ?? {}, e = ESTILOS[casa.estilo] ?? ESTILOS.oro, tengo = casa.ref ?? {}, cx = 0, cz = -8, y1 = .32, y2 = 4.2, S = e.S, P = e.P;
  const W = e.W === 'oro' ? '#f2d492' : e.W, mW = e.W === 'oro' ? 'oro' : '', A = e.oro ? 'oro' : '', cA = e.oro ? '#fff' : '#c8a03c', B = (m, x, y, z, w, h, d, c, ry) => k.mol(m).caja(x, y, z, w, h, d, c, ry);
  const muro = (x, z, w, d, y, h, m = mW, c = W) => k.caja(m, x, y, z, w, h, d, c, { ch: true });
  B('acera', 0, 0, 0, 118, .12, 98, '#b5ad99'); for (const [x, z, w, d] of [[0, -36, 116, 22], [-44, -4, 24, 38], [2, 36, 40, 10], [-22, 32, 18, 18], [42, 27, 26, 34], [27.5, 42, 3, 10]]) { B('hierba', x, .05, z, w, .1, d, '#557a3e'); for (const s of [-1, 1]) { B('acera', x, .05, z + s * d / 2, w + .3, .18, .3, '#e2d8c0'); B('acera', x + s * w / 2, .05, z, .3, .18, d + .3, '#e2d8c0'); } }
  for (let i = 0; i < 11; i++) { k.mol('').bola(-31 + i * 1.8, .45, 24.4, .62, i % 2 ? '#4a6a35' : '#557a3e', .8, 7); if (i % 2) k.mol('').bola(-31 + i * 1.8, .85, 24.6, .22, ['#d8405f', '#f2b632', '#f3efe6'][i % 3], .8, 6); }
  B('luz', 0, 3.755, -7.5, 33, .02, 16, '#6d6455'); B('luz', -6, 8.16, -8.8, 23.4, .02, 14, '#6d6455');
  // forjados: el de arriba lleva el hueco de la escalera (x 12…15, z −10,5…−2,5)
  k.caja('acera', cx, 0, cz, 34, y1, 17, S, { ch: false }); k.planta(cx, y1, cz, 34, 17.4);
  for (const [x, z, w, d] of [[-3.5, -6.5, 31, 20], [17, -6.5, 4, 20], [13.5, .5, 3, 6], [13.5, -13.5, 3, 6]]) { B(mW, x, y2 - .4, z, w, .4, d, W); k.planta(x, y2, z, w + .05, d + .05); }
  B(A, cx, y2 - .42, 3.52, 38.1, .46, .08, cA); B(A, cx, y2 - .42, -16.5, 38.1, .46, .08, cA); for (const s of [-1, 1]) B(A, s * 19.02, y2 - .42, -6.5, .08, .46, 20.1, cA);
  B(mW, cx - 6, 8.2, cz - 1, 24, .45, 15, W); B(A, cx - 6, 8.62, cz - 1, 24.6, .42, 15.6, cA); B('', cx - 6, 9.02, cz - 1, 23.6, .06, 14.6, P); k.planta(cx - 6, 9.06, cz - 1, 24.4, 15.4);
  // planta baja
  muro(cx, cz - 8.3, 34, .4, 0, y2 - .4); muro(cx - 16.8, cz, .4, 17, 0, y2 - .4); muro(cx + 16.8, cz - 3, .4, 11, 0, y2 - .4); muro(cx - 5, cz - 5, .3, 6.6, y1, 3.5); muro(cx + 8, cz - 4, .3, 8.6, y1, 3.5, '', e.M);
  for (const q of [-14, -4.6, 4.6, 14]) { k.tubo(A, cx + q, .3, cz + 9.6, .26, .2, y2 - .8, cA, 14); B(A, cx + q, 0, cz + 9.6, .8, .3, .8, cA); B(A, cx + q, y2 - .62, cz + 9.6, .72, .22, .72, cA); }
  for (let i = 0; i < 6; i++) if (i !== 2 && i !== 3) { const x = cx - 14 + i * 5.6; B('cristal', x, y1, cz + 8.3, 5.4, 3.45, .06, '#9cc3d3'); k.muro(x, cz + 8.3, 5.5, .2, 3.5); for (const s of [-1, 0, 1]) B(A, x + s * 2.72, y1, cz + 8.3, .09, 3.45, .12, cA); }
  for (const s of [-1, 1]) B(A, s * 5.5, y1, cz + 8.3, .26, 3.45, .3, cA); B(A, 0, 3.42, cz + 8.3, 11.2, .35, .3, cA); k.cartel(N.alias.toUpperCase(), 0, 3.02, cz + 8.52, 2.6, '#140f08', '#ffd76a');
  k.sube('acera', 0, 0, 2.3, 0, y1, 1, 8, S);
  // planta alta
  muro(cx - 6, cz - 8.3, 24, .35, y2, 4); muro(cx - 17.8, cz - 1, .35, 14.6, y2, 4); muro(cx + 5.8, cz - 5, .35, 7, y2, 4);
  for (let i = 0; i < 5; i++) if (i !== 2) { const x = cx - 15.4 + i * 4.8; B('cristal', x, y2, cz + 6.2, 4.6, 3.9, .06, '#9cc3d3'); k.muro(x, cz + 6.2, 4.6, .2, y2 + 3.9); B(A, x - 2.35, y2, cz + 6.2, .1, 3.95, .14, cA); B(A, x + 2.35, y2, cz + 6.2, .1, 3.95, .14, cA); }
  k.sube('acera', 13.5, y1, -2.5, 13.5, y2, -10.5, 2.8, S); for (const s of [-1, 1]) k.mol(A).barra([13.5 + s * 1.36, y1 + 1, -2.5], [13.5 + s * 1.36, y2 + 1, -10.5], .045, cA, 6); for (const [x, z, w, d] of [[12, -6, .06, 7], [15, -6, .06, 7], [13.5, -2.5, 3, .06]]) { B('cristal', x, y2, z, w, 1, d, '#ffe9b8'); B(A, x, y2 + 1, z, Math.max(w, .1), .07, Math.max(d, .1), cA); k.muro(x, z, Math.max(w, .16), Math.max(d, .16), y2 + 1); }
  // barandilla con un hueco: por ahí sale el trampolín a la piscina
  const baranda = (x, z, w, d) => { B('cristal', x, y2, z, w, 1, d, '#cfe6ee'); B(A, x, y2 + 1, z, w + .04, .08, d + .04, cA); k.muro(x, z, Math.max(w, .2), Math.max(d, .2), y2 + 1); };
  baranda(-18, 3.4, 2, .05); baranda(2.75, 3.4, 32.4, .05); for (const s of [-1, 1]) baranda(s * 18.95, -3, .05, 12.8);
  B(A, -15.2, y2 - .12, 5.3, 1.5, .12, 4, cA); k.planta(-15.2, y2, 5.3, 1.6, 4.1); B('raya', -15.2, y2 + .005, 5.3, 1.2, .012, 3.8, '#1b1b1d');
  // salón, cocina y dormitorio
  sofa(k, cx - 10.5, cz + 3, 4.6, Math.PI, '#efe6d2'); sofa(k, cx - 14, cz - .4, 3.4, Math.PI / 2, '#efe6d2'); k.caja(A, cx - 10.5, y1, cz - .2, 2, .4, 1.1, cA, { ch: true }); k.caja('', cx - 10.5, y1 + .3, cz - 7.9, 5.2, .5, .5, NEG); B('luz', cx - 10.5, y1 + 1, cz - 8.04, 4, 2.1, .08, '#35506e'); B(A, cx - 10.5, y1 + .92, cz - 8.07, 4.2, 2.26, .06, cA);
  k.caja('', cx + 1.5, y1, cz - 3, 4.4, .95, 1.2, NEG); B(A, cx + 1.5, y1 + .95, cz - 3, 4.8, .08, 1.5, cA); k.caja('', cx + 1.5, y1, cz - 7.7, 8.6, 2.4, .7, e.M); for (let i = 0; i < 4; i++) k.tubo(A, cx - .2 + i * 1.15, y1, cz - 1.7, .18, .18, .72, cA, 10, false);
  for (let i = 0; i < 3; i++) { k.mol('luz').bola(cx + i * 1.4, 2.9, cz - 3, .18, '#ffdf9e', 1, 8); k.mol('').barra([cx + i * 1.4, 3, cz - 3], [cx + i * 1.4, 3.8, cz - 3], .012, NEG, 4); }
  B('raya', cx - 10.5, y1 + .02, cz + 1, 6.4, .02, 5, e.t); B('raya', 0, y1 + .02, cz + 5, 3, .02, 6, e.t); for (const s of [-1, 1]) B(A, s * 1.52, y1 + .02, cz + 5, .08, .03, 6, cA);
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; k.mol(A).barra([0, 3.62, cz + 4], [Math.sin(a) * .9, 3.05, cz + 4 + Math.cos(a) * .9], .03, cA, 5); k.mol('luz').bola(Math.sin(a) * .9, 3.12, cz + 4 + Math.cos(a) * .9, .08, '#ffe7ad', 1.4, 6); } k.mol(A).bola(0, 3.5, cz + 4, .22, cA, 1, 10); // lámpara de araña
  k.caja(A, cx - 9, y2, cz - 5, 3.7, .3, 3.9, cA, { ch: false }); k.caja('', cx - 9, y2 + .28, cz - 5, 3.4, .36, 3.6, '#f4efe4'); k.caja(A, cx - 9, y2, cz - 7.05, 4.4, 2, .22, cA); B('', cx - 9, y2 + .62, cz - 4.4, 3.42, .06, 2.4, e.t); for (const s of [-1, 1]) { B('', cx - 9 + s * .8, y2 + .62, cz - 6.2, 1.2, .2, .6, '#fff'); k.caja(A, cx - 9 + s * 2.7, y2, cz - 6.6, .8, .6, .7, cA); k.mol('luz').bola(cx - 9 + s * 2.7, y2 + .95, cz - 6.6, .2, '#ffdf9e', 1.1, 8); } B('raya', cx - 9, y2 + .02, cz - 1.4, 7, .02, 4, e.t);
  // vestidor (arriba) y tocadiscos
  k.caja('', 1.2, y2, cz - 7.7, 7, 2.6, .9, e.M); for (let i = 0; i < 9; i++) B('', -1.6 + i * .7, y2 + .9, cz - 7.2, .5, 1.2, .12, ['#c0392b', '#f4f1e8', '#1b1b1d', '#c9a227', '#13409f', '#0c6b3c', '#e0218a', '#ddd', '#5a1f8a'][i]); B(A, 1.2, y2 + 2.55, cz - 7.7, 7.2, .1, 1, cA); B('luz', 1.2, y2 + 2.4, cz - 7.22, 6.6, .04, .05, '#fff2cf'); B('cristal', 4.6, y2, cz - 4.6, .06, 2.4, 1.6, '#e9f4ff'); B(A, 4.66, y2, cz - 4.6, .05, 2.5, 1.75, cA);
  for (let i = 0; i < 6; i++) B('luz', cx - 14 + i * 5.6, 3.78, cz + 2, 1.6, .03, .12, '#ffeccc');
  k.puerta(cx - 9, cz - 2.4, 2, 'Dormir hasta la noche o la mañana', 'DORMIR', () => extra.duerme?.(), y2); k.puerta(1.2, cz - 6.4, 2, 'Vestidor: elige qué te pones', 'ROPA', () => extra.vestidor?.(), y2);
  k.puerta(cx - 15.6, cz + 1.5, 1.8, 'Armario de armas', 'ARMAS', () => extra.armario?.(), y1); k.caja('', cx - 16.3, y1, cz + 1.5, .5, 2.2, 1.6, NEG); B('luz', cx - 16.02, y1 + .3, cz + 1.5, .05, 1.6, 1.3, '#cfe6ff'); k.puerta(1.5, cz - 1.4, 1.7, 'Reformar la mansión', 'REFORMAS', () => extra.reformas?.(), y1);
  piscina(k, A, cA, S);
  // tumbonas y cabina
  for (let i = 0; i < 5; i++) { B('', -24 + i * 4.4, .12, 20.4, .9, .3, 2, '#f2ead8'); B(A, -24 + i * 4.4, .38, 21.2, .9, .1, .7, cA); }
  k.caja('', 15, 0, 26, 4.4, 1.1, 1.4, '#1a1c20'); B(A, 15, 1.08, 26, 4.5, .05, 1.5, cA); B('luz', 15, .2, 26.74, 4, .7, .04, '#ffb52e'); for (const q of [-.9, .9]) { k.mol('').tubo(15 + q, 1.12, 26, .36, .36, .06, '#33373c', 0, 0, 0, 18); k.mol(A).tubo(15 + q, 1.18, 26, .1, .1, .02, cA, 0, 0, 0, 10); } B('', 15, 1.12, 26, .6, .08, .7, '#33373c'); for (const q of [-3.8, 3.8]) { k.caja('', 15 + q, 0, 26.4, 1.3, 2.7, 1, '#111316'); for (const y of [.75, 1.9]) k.mol(A).tubo(15 + q, y, 26.92, .42, .36, .06, cA, 0, Math.PI / 2, 0, 16); } k.cartel(N.dj.toUpperCase(), 15, 3.4, 26.1, 6, '#0f0b06', '#ffd76a', 0, true); k.puerta(15, 24.8, 2.4, 'Pinchar en la terraza', 'PINCHAR', () => extra.pincha?.('mansion'));
  // garaje de seis plazas
  k.caja('acera', 38.5, 0, -12, 27.6, .14, 13, '#3b3d42', { ch: false }); muro(38.5, -18.4, 27.6, .4, 0, 3.6); muro(52.3, -12, .4, 13, 0, 3.6); muro(24.8, -12, .4, 13, 0, 3.6); B(mW, 38.5, 3.6, -12, 28.4, .4, 14, W); B(A, 38.5, 3.58, -4.98, 28.5, .46, .08, cA);
  for (const [x] of PLAZAS) { B('luz', x, 3.55, -11.5, .16, .04, 9, '#fff4dc'); B(A, x - 2.15, .15, -11.8, .09, .014, 10.6, cA); B('luz', x, .9, -18.17, 2.6, .05, .04, '#ffb52e'); } B(A, 51.45, .15, -11.8, .09, .014, 10.6, cA); k.cartel('GARAJE ' + N.alias.toUpperCase(), 38.5, 3.8, -4.9, 5, '#140f08', '#ffd76a'); k.caja('', 38.5, 0, -17.9, 24, .9, .5, '#8d1f14'); k.puerta(38.5, -5, 3.4, 'Catálogo de coches: cambia, compra o tunea', 'GARAJE', () => extra.garaje?.());
  // helipuerto, árboles, valla y puerta
  k.mol('').tubo(-42, .1, 30, 8.5, 8.5, .06, '#4a4d4f', 0, 0, 0, 30); for (const [a, b, w, d] of [[-44.8, 30, .9, 6.4], [-39.2, 30, .9, 6.4], [-42, 30, 5.6, .9]]) B('raya', a, .17, b, w, .02, d, '#f1c40f'); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; B('luz', -42 + Math.sin(a) * 8.3, .16, 30 + Math.cos(a) * 8.3, .2, .08, .2, '#39e06a'); }
  for (let i = 0; i < 10; i++) cipres(k, -54 + i * 5, -43, 7); for (const [a, b] of [[24, 36], [32, 38], [-30, 38], [50, 30], [-26, -30], [22, -34]]) arbol(k, a, b, 5.5); for (const [a, b] of [[-54, 8], [54, 40], [20, 42], [-54, 44]]) farola(k, a, b, 4); k.valla([[-58, 6], [-58, -48], [58, -48], [58, 46]], 2.2, '#4a4f55');
  for (const q of [4, 14]) { k.caja(mW, -58, 0, q + 3, 1.2, 3, 1.2, W); k.mol(A).bola(-58, 3.35, q + 3, .42, cA, 1, 12); } k.cartel(N.banda.toUpperCase(), -58.7, 2.2, 17.1, 2.2, '#140f08', '#ffd76a', -Math.PI / 2);
  if (tengo.estatua) k.nuevo('estatua', () => estatua(k, 4, 12.5)); if (tengo.fuente) k.nuevo('fuente', () => fuente(k, 7, 31, A, cA)); if (tengo.palmeras) k.nuevo('palmeras', () => { for (let i = 0; i < 6; i++) { palmera(k, -30 + i * 10.5, 34, A, cA); palmera(k, -31.5, -8 + i * 6.6, A, cA); } });
  if (tengo.focos) k.nuevo('focos', () => { for (const [x, z, f] of [[-34, -20, 0], [22, 14, 2]]) { k.caja('', x, 0, z, 1.2, .7, 1.2, NEG); const m = new k.Molde(); m.tubo(0, 0, 0, .5, 5.5, 120, '#fff0c0', 0, 0, 0, 14); const o = k.suelto(m, 'luz', x, .8, z, (q, dt, t) => { const no = extra.noche ?? 0; q.visible = no > .35; q.rotation.set(Math.sin(t * .35 + f) * .5, 0, Math.cos(t * .28 + f) * .5); }); o.material = haz(); o.castShadow = false; } });
  if (tengo.jacuzzi) k.nuevo('jacuzzi', () => { k.tubo(A, 11, y2, 1, 1.7, 1.7, .8, cA, 24); k.mol('luz').tubo(11, y2 + .72, 1, 1.5, 1.5, .1, '#6fdcf2', 0, 0, 0, 24); k.puerta(11, -.9, 1.7, 'Meterte en el jacuzzi', 'JACUZZI', () => extra.jacuzzi?.(k.W(11, 1), k.Y0 + y2), y2); });
  if (tengo.pista) k.nuevo('pista', () => { const col = ['#ff3d7f', '#ffb52e', '#39c6ff', '#8a4dff', '#3ddc84']; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const m = new k.Molde(); m.caja(0, 0, 0, 1.42, .1, 1.42, col[(i + j * 2) % 5]); if ((i + j) % 2) k.suelto(m, 'luz', 10 + i * 1.5, .12, 29 + j * 1.5, null); else k.mol('luz').caja(10 + i * 1.5, .12, 29 + j * 1.5, 1.42, .1, 1.42, col[(i * 2 + j) % 5]); } for (let i = 0; i < 5; i++) k.persona(10.5 + i * 1.7, 30 + (i % 2) * 2.4, Math.PI + (i - 2) * .3, 'Baile', undefined, .1); });
}

/** Piscina alta: se sube por la escalinata o se cae desde la terraza. El agua la pinta casa.js. */
function piscina(k, A, cA, S) {
  const { x, z, w, d, borde: h } = PISCINA, b = 1; for (const [a, c, e, f] of [[0, d / 2 + b / 2, w + 2 * b, b], [0, -d / 2 - b / 2, w + 2 * b, b], [w / 2 + b / 2, 0, b, d], [-w / 2 - b / 2, 0, b, d]]) { k.mol('acera').caja(x + a, 0, z + c, e, h, f, S); k.muro(x + a, z + c, e, f, h); k.planta(x + a, h, z + c, e, f); }
  for (const s of [-1, 1]) k.mol(A).caja(x, h - .16, z + s * (d / 2 + b + .02), w + 2 * b + .06, .17, .06, cA); for (const s of [-1, 1]) k.mol(A).caja(x + s * (w / 2 + b + .02), h - .16, z, .06, .17, d + 2 * b + .06, cA);
  k.mol('').caja(x, .02, z, w, .12, d, '#1f8fb0'); for (let i = 0; i < 9; i++) k.mol('').caja(x - w / 2 + 1.4 + i * 2.4, .14, z, .1, .015, d, '#d8b04a');
  k.sube('acera', x + w / 2 + b + 2, 0, z, x + w / 2 + b, h, z, 4, S); k.sube('acera', x + w / 2 - 2.4, .1, z, x + w / 2, h, z, 3, '#e9dfc6'); // por fuera y por dentro
  for (const s of [-1, 1]) { k.mol(A).barra([x + w / 2 + 3, .9, z + s * 2.05], [x + w / 2 + .9, h + .9, z + s * 2.05], .05, cA, 8); for (const [q, y] of [[3, 0], [.9, h]]) k.mol(A).barra([x + w / 2 + q, y, z + s * 2.05], [x + w / 2 + q, y + .92, z + s * 2.05], .05, cA, 8); }
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) k.mol('luz').caja(x - w / 2 + 1.3 + i * 2.4, .75, z + s * (d / 2 - .01), .34, .2, .03, '#bdf3ff');
}
function estatua(k, x, z) {
  const m = k.mol('oro'), c = '#fff'; k.caja('acera', x, 0, z, 2.6, 1.3, 2.6, '#1c1712'); m.caja(x, 1.3, z, 2.2, .12, 2.2, c); const y = 1.42;
  for (const s of [-1, 1]) { m.barra([x + s * .24, y, z + .02], [x + s * .17, y + 1.35, z], .16, c, 10); m.caja(x + s * .25, y, z + .1, .24, .16, .5, c); }
  m.pon(new window.THREE.CapsuleGeometry(.36, .75, 5, 14).scale(1.12, 1, .72), c, x, y + 1.95, z); m.barra([x - .42, y + 2.35, z], [x - .78, y + 2.95, z + .1], .11, c, 9); m.barra([x - .78, y + 2.95, z + .1], [x - .5, y + 3.75, z + .15], .095, c, 9); m.bola(x - .48, y + 3.84, z + .15, .13, c, 1.1, 10); // un brazo en alto
  m.barra([x + .42, y + 2.35, z], [x + .72, y + 1.85, z + .25], .11, c, 9); m.barra([x + .72, y + 1.85, z + .25], [x + .4, y + 1.7, z + .72], .095, c, 9); m.tubo(x + .22, y + 1.62, z + .85, .42, .42, .05, c, 0, .35, 0, 22); m.tubo(x, y + 2.5, z, .13, .12, .2, c); m.bola(x, y + 2.95, z + .02, .29, c, 1.2, 14);
  m.pon(new window.THREE.TorusGeometry(.33, .05, 8, 18, Math.PI), c, x, y + 2.98, z); for (const s of [-1, 1]) m.tubo(x + s * .28, y + 2.93, z, .15, .15, .12, c, 0, 0, Math.PI / 2, 12); // cascos
}
function fuente(k, x, z, A, cA) {
  k.tubo('acera', x, 0, z, 3.4, 3.4, .6, '#e9dfc6', 26); k.mol('luz').tubo(x, .5, z, 3.1, 3.1, .12, '#58c8e6', 0, 0, 0, 26); k.mol(A).tubo(x, .5, z, .35, .22, 1.9, cA, 0, 0, 0, 12); k.mol(A).tubo(x, 2.2, z, .3, 1.5, .4, cA, 0, 0, 0, 20); k.mol(A).tubo(x, 2.6, z, .16, .1, .9, cA, 0, 0, 0, 10); k.mol(A).bola(x, 3.6, z, .22, cA, 1, 10);
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, m = new k.Molde(); for (let j = 0; j < 7; j++) { const u = j / 7, v = (j + 1) / 7, r = (q) => 1.4 + q * 1.5, y = (q) => 2.55 + q * 1.5 - q * q * 3.5; m.barra([Math.sin(a) * r(u), y(u), Math.cos(a) * r(u)], [Math.sin(a) * r(v), y(v), Math.cos(a) * r(v)], .035, '#d9f5ff', 4); } if (i) k.mol('luz').L.push(...m.L.map((q) => q.translate(x, 0, z))); }
}
function palmera(k, x, z, A, cA) {
  k.tubo('', x, 0, z, .24, .16, 5.4, '#7a5a3a', 8); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; let p = [x, 5.4, z]; for (let j = 1; j < 4; j++) { const r = j * .85, q = [x + Math.sin(a) * r, 5.4 + .75 * Math.sin(j * .9) - j * j * .1, z + Math.cos(a) * r]; k.mol('').barra(p, q, .13 - j * .03, '#4f7a35', 4); k.mol('').caja((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, .75 - j * .12, .03, .95, '#5c8b3d', a, j * .22 - .2); p = q; } }
  k.mol(A).tubo(x, 0, z, .5, .42, .5, cA, 0, 0, 0, 12); for (let i = 0; i < 4; i++) k.mol('luz').pon(new window.THREE.TorusGeometry(.24 - i * .015, .025, 5, 12).rotateX(Math.PI / 2), '#ffcf6a', x, 1 + i * 1.1, z);
}
let mh = null; const haz = () => mh ??= new window.THREE.MeshBasicMaterial({ color: '#fff0c0', transparent: true, opacity: .1, depthWrite: false, side: 2, blending: window.THREE.AdditiveBlending });
