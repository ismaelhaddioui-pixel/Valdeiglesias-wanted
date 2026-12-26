// La parte de palacio de la mansión: torre gótica con campanario al que se sube (y del que se salta), puertas para coches, carril de
// neón, pórtico griego, arcos túmidos de Al-Ándalus con dovelas y pináculos. Todo son piezas de Molde: tres órdenes de dibujo más.
const T = globalThis.window?.THREE, TAU = Math.PI * 2;
/** Carril para coches de puerta a puerta [x, z]: de la carretera al garaje, por delante de la casa, y salida por detrás. */
export const CARRIL = [[58, 8], [40, 8], [31, 9.6], [24.6, 15.6], [16, 20.2], [6, 20.6], [0, 23], [-6, 25.8], [-30, 25.8], [-41, 21.5], [-49, 14.5], [-58, 12]];
export const PUERTAS = [{ x: 58, z: 8, hueco: 13 }, { x: -58, z: 12, hueco: 10 }], TORRE = { x: 21.7, z: -17.2, y: 18.2, lado: 6.6 };

/** Media curva del arco túmido (herradura apuntada), de la imposta a la clave: [[x, y], …] con y = 0 en la línea de los centros. */
export function tumido(hueco, e = 1, a0 = -.45, n = 7) { const R = hueco * .56, c = hueco / 2 - R, a1 = Math.acos(-c / R), L = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; L.push([c + R * Math.cos(a), R * Math.sin(a) * e]); } L[n][0] = 0; return L; }
/** Curva entera, de derecha a izquierda. */
export const entera = (L) => [...L, ...L.slice(0, -1).reverse().map(([x, y]) => [-x, y])];

export function hazPalacio(k, { e, A, cA, mW, W, C, N, columna }) {
  const [n1, n2, n3] = e.N, B = (m, x, y, z, w, h, d, c, ry) => k.mol(m).caja(x, y, z, w, h, d, c, ry), PIE = e.P;
  const linea = (P, c, r = .05) => { for (let i = 0; i + 1 < P.length; i++) k.mol('neon').barra(P[i], P[i + 1], r, c, 4); };
  const piramide = (m, x, y, z, r, h, c, n = 4) => { const G = new T.ConeGeometry(r, h, n).toNonIndexed(); G.computeVertexNormals(); k.mol(m).pon(G.rotateY(Math.PI / n).translate(0, h / 2, 0), c, x, y, z); };
  /** Pináculo gótico: fuste, frontones, aguja con frondas y punta encendida. */
  const pinaculo = (x, y, z, h, c = n2) => { const r = h * .13; B('', x, y, z, r * 2, h * .34, r * 2, C); B('', x, y + h * .34, z, r * 2.6, h * .04, r * 2.6, C); piramide('', x, y + h * .38, z, r * 1.35, h * .56, C); for (let i = 1; i < 4; i++) { const q = r * (1.15 - i * .27), v = y + h * (.38 + i * .14); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) B('', x + a * q * .72, v, z + b * q * .72, r * .34, r * .34, r * .34, C); } k.mol('neon').bola(x, y + h * .97, z, r * .42, c, 1.6, 6); };
  /** Rosetón de neón mirando hacia ry. */
  const roseton = (x, y, z, r, ry) => { for (const [q, c, g] of [[r, n1, .06], [r * .56, n2, .045]]) k.mol('neon').pon(new T.TorusGeometry(q, g, 4, 24), c, x, y, z, ry); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, X = Math.cos(ry), Z = -Math.sin(ry), p = (q, b) => [x + Math.cos(b) * q * X, y + Math.sin(b) * q, z + Math.cos(b) * q * Z]; linea([p(r * .56, a), p(r, a + TAU / 16), p(r * .56, a + TAU / 8)], n3, .035); linea([p(.12, a), p(r * .56, a)], n2, .03); } };
  /** Estrella de ocho puntas: dos cuadrados girados. */
  const estrella = (x, y, z, r, ry, c) => { const X = Math.cos(ry), Z = -Math.sin(ry); for (const o of [0, TAU / 8]) { const P = []; for (let i = 0; i <= 4; i++) { const a = o + i * TAU / 4; P.push([x + Math.cos(a) * r * X, y + Math.sin(a) * r, z + Math.cos(a) * r * Z]); } linea(P, c, .035); } };

  // ---- carril de coches: asfalto y dos líneas de neón de puerta a puerta ----
  B('asfalto', 41, .1, 4.6, 34, .05, 19, '#3a3b42'); // explanada del garaje: 19 m para maniobrar
  for (let i = 0; i + 1 < CARRIL.length; i++) { const [x0, z0] = CARRIL[i], [x1, z1] = CARRIL[i + 1], L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0); B('asfalto', (x0 + x1) / 2, .1, (z0 + z1) / 2, L + .4, .05, 5.4, '#3a3b42', ry); k.mol('asfalto').tubo(x1, .1, z1, 2.7, 2.7, .05, '#3a3b42', 0, 0, 0, 20); }
  const borde = (s) => CARRIL.map(([x, z], i) => { const a = CARRIL[Math.max(0, i - 1)], b = CARRIL[Math.min(CARRIL.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x - (b[1] - a[1]) / L * 2.75 * s, .17, z + (b[0] - a[0]) / L * 2.75 * s]; });
  const I = borde(1), D = borde(-1); linea(I.slice(3), n1, .055); linea(D.slice(3), n2, .055); linea([[56.6, .17, 1.4], [56.6, .17, -4.8], [24.2, .17, -4.8], [24.2, .17, 9], D[3]].slice(0, 4), n2, .055); linea([[56.6, .17, 14.6], [29, .17, 14.6], I[3]], n1, .055);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const x = 52 - i * 4.6; k.mol('raya').caja(x + s * .32, .16, 8, .16, .012, 1.3, '#e9e4d8', s * .75); } // flechas: por aquí se entra

  // ---- dos puertas: torres con aguja y arco túmido ----
  for (const p of PUERTAS) {
    const s = Math.sign(p.x), H = 6.2, zs = [-1, 1].map((q) => p.z + q * (p.hueco / 2 + 1.35)), ry = s * Math.PI / 2;
    for (const z of zs) { k.caja(mW, p.x, 0, z, 2.6, H, 2.6, W); B('', p.x, H, z, 3, .3, 3, C); B('', p.x, 0, z, 3, .6, 3, C); piramide('', p.x, H + .3, z, 1.9, 5.4, PIE); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) pinaculo(p.x + a * 1.2, H + .3, z + b * 1.2, 2.5); k.mol('neon').bola(p.x, H + 5.7, z, .2, n1, 1.6, 8); for (const q of [-1, 1]) { linea([[p.x + q * 1.34, .7, z], [p.x + q * 1.34, H - .2, z]], n2, .045); estrella(p.x + q * 1.36, 3.6, z, .72, Math.PI / 2, n1); } }
    const w = p.hueco + .1, c = entera(tumido(w, .5, -.12, 8)), y0 = 4.5, q = new T.Shape(), at = w / 2 + .4; q.moveTo(at, y0 + 1.4); q.lineTo(0, y0 + 5.1); q.lineTo(-at, y0 + 1.4); q.lineTo(-at, y0 - .5); for (const [a, b] of [...c].reverse()) q.lineTo(a, y0 + b); q.lineTo(at, y0 - .5); k.mol('').pon(new T.ExtrudeGeometry(q, { depth: .9, bevelEnabled: false }).translate(0, 0, -.45), C, p.x, 0, p.z, ry);
    for (const l of [-1, 1]) { linea(c.map(([a, b]) => [p.x + l * .5, y0 + b - .08, p.z + a]), n1, .06); linea([[p.x + l * .5, y0 + 1.4, p.z - at], [p.x + l * .5, y0 + 5.15, p.z], [p.x + l * .5, y0 + 1.4, p.z + at]], n2, .05); }
    pinaculo(p.x, y0 + 4.7, p.z, 2.4, n1); k.rotulo(s > 0 ? N.alias.toUpperCase() : N.banda.toUpperCase(), p.x + s * .62, y0 + 4.05, p.z, s > 0 ? 4.4 : 3.6, n1, ry); k.foco(p.x + s * 2, 4.4, p.z, 17, n1, 5); k.halo(p.x, .2, p.z, 9, n1);
    // la reja se aparta sola cuando te acercas: no choca nunca con el coche
    for (const l of [-1, 1]) { const m = new k.Molde(), an = p.hueco / 2; for (let i = 0; i <= 8; i++) m.caja(0, .12, (i / 8 - .5) * an, .07, 3 + Math.sin(i / 8 * Math.PI) * .6, .07, '#17181c'); for (const y of [.3, 1.6, 2.9]) m.caja(0, y, 0, .09, .1, an, '#17181c'); m.caja(0, 1.72, 0, .1, .05, an, n2); k.suelto(m, '', p.x - s * .75, 0, p.z + l * an / 2, (o, dt) => { const g = window.__game, a = k.W(p.x, p.z), d = Math.hypot(g.player.x - a[0], g.player.z - a[1]), u = o.userData.u = (o.userData.u ?? 0) + ((d < 24 ? 1 : 0) - (o.userData.u ?? 0)) * Math.min(1, dt * 2.6); o.position.z = p.z + l * (an / 2 + u * (an - .1)); }); }
  }

  // ---- pórtico griego en la entrada ----
  for (const x of [-7.6, -5, 5, 7.6]) { B('', x, .1, 6.4, 1.3, .22, 1.3, C); k.tubo('', x, .3, 6.4, .44, .36, 3.6, C, 16); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; k.mol('').barra([x + Math.cos(a) * .43, .4, 6.4 + Math.sin(a) * .43], [x + Math.cos(a) * .36, 3.8, 6.4 + Math.sin(a) * .36], .05, W, 4); } k.mol(A).tubo(x, 3.72, 6.4, .37, .6, .3, cA, 0, 0, 0, 16); B('', x, 4, 6.4, 1.3, .2, 1.3, C); }
  B('', 0, 4.2, 5.2, 17.2, .8, 3.7, C); B(mW, 0, 4.34, 7.08, 17, .42, .06, W); for (let i = 0; i < 15; i++) B('', -7.9 + i * 1.129, 4.36, 7.12, .42, .4, .06, C); k.mol('neon').caja(0, 4.24, 7.09, 17.2, .05, .05, n2);
  { const q = new T.Shape(); q.moveTo(-8.6, 0); q.lineTo(8.6, 0); q.lineTo(0, 2.9); k.mol(mW).pon(new T.ExtrudeGeometry(q, { depth: 3, bevelEnabled: false }), W, 0, 5, 3.6); const a = Math.atan2(2.9, 8.6), L = Math.hypot(8.6, 2.9) + .3; for (const s of [-1, 1]) k.mol('').caja(s * 4.3, 6.35, 5.2, L, .26, 3.9, C, 0, 0, -s * a); linea([[-8.1, 5.12, 6.68], [0, 7.7, 6.68], [8.1, 5.12, 6.68], [-8.1, 5.12, 6.68]], n1, .05); roseton(0, 6.15, 6.7, .85, 0); for (const s of [-1, 1]) estrella(s * 3.2, 5.72, 6.7, .45, 0, n2); for (const [x, y] of [[-8.6, 5.1], [8.6, 5.1], [0, 8]]) pinaculo(x, y, 6.4, 2.1, n1); k.muro(0, 5.2, 17, 3.6, 7, 0, 4.4); k.foco(0, 3.4, 8.4, 13, n2, 4.5); k.halo(0, .2, 8.6, 7, n2); }

  // ---- torre gótica: se sube por dentro y arriba hay balcón para saltar ----
  { const { x, z, y, lado } = TORRE; k.caja(mW, x, 0, z, 4.8, y - .5, 4.8, W); B('', x, 0, z, 5.3, 1, 5.3, C); for (const h of [6, 12]) B('', x, h, z, 5.1, .3, 5.1, C); B('', x, y - .5, z, lado, .5, lado, C); k.planta(x, y, z, lado, lado); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { B('', x + a * 2.3, 0, z + b * 2.3, .9, y - .5, .9, C); pinaculo(x + a * 3, y, z + b * 3, 3.6, n2); k.caja('', x + a * 1.5, y, z + b * 1.5, .5, 4, .5, C); }
    for (const [ry, dx, dz] of [[0, 0, 1], [Math.PI, 0, -1], [Math.PI / 2, 1, 0], [-Math.PI / 2, -1, 0]]) { const X = Math.cos(ry), Z = -Math.sin(ry); roseton(x + dx * 2.46, 14.6, z + dz * 2.46, 1.35, ry); for (const [y0, h] of [[1.7, 3.6], [7, 4.2]]) for (const u of [-.85, .85]) { const c = entera(tumido(1, 1.3, 0, 5)), P = [[.5, 0], ...c.map(([a, b]) => [a, b + h - .8]), [-.5, 0]], q = new T.Shape(P.map(([a, b]) => new T.Vector2(a, b))), px = x + dx * 2.43 + X * u, pz = z + dz * 2.43 + Z * u; k.mol('luz').pon(new T.ShapeGeometry(q), '#ffb35c', px, y0, pz, ry); linea(P.map(([a, b]) => [px + dx * .03 + a * X, y0 + b, pz + dz * .03 + a * Z]), n3, .035); }
      const c = entera(tumido(2.4, .9, -.35, 6)); linea(c.map(([a, b]) => [x + dx * 1.76 + a * X, y + 2.4 + b, z + dz * 1.76 + a * Z]), n1, .05); // campanario
      if (dz !== 1) { B('', x + dx * 3.2, y, z + dz * 3.2, dx ? .24 : 5.2, .9, dz ? .24 : 5.2, C); k.muro(x + dx * 3.2, z + dz * 3.2, dx ? .24 : 5.4, dz ? .24 : 5.4, y + 1.1, 0, y); } }
    B('', x, y + 4, z, 4.2, .4, 4.2, C); piramide('', x, y + 4.4, z, 3, 9.5, PIE); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) linea([[x + a * 2.14, y + 4.45, z + b * 2.14], [x, y + 13.9, z]], n2, .05); k.mol(A).tubo(x, y + 13.6, z, .16, .04, 2, cA, 0, 0, 0, 6); k.mol('neon').bola(x, y + 15.7, z, .3, n1, 1, 8); k.mol(A).tubo(x, y + 2, z, 1, .55, 1.3, cA, 0, 0, 0, 14); // la campana
    B('raya', x, y + .02, z + 3, 1.4, .012, .5, '#ffd23f'); k.foco(x, 14.6, z + 5, 20, n1, 6); k.foco(x, 5, z - 4.5, 15, n2, 4);
    const sube = (h, a, b) => () => { const g = window.__game, p = g.player, [X, Z] = k.W(a, b); if (p.car || p.ocupado) return; g.fade(); Object.assign(p, { x: X, z: Z, y: k.Y0 + h + .05, vx: 0, vz: 0, vy: 0 }); };
    k.puerta(x, z + 3, 1.7, 'Subir al campanario', 'SUBIR', () => { sube(y, x, z + 1.9)(); window.__game.hint('Salta por el hueco del balcón y abre el paracaídas o el ala delta', 4); }, 0); k.puerta(x, z, 1.3, 'Bajar por la escalera', 'BAJAR', sube(0, x, z + 3.6), y); }

  // ---- arbotantes detrás y pináculos en las esquinas ----
  for (let i = 0; i < 5; i++) { const x = -17 + i * 5.6; k.caja('', x, 0, -20.6, 1, 6, 1.5, C); pinaculo(x, 6, -20.6, 2.8, i % 2 ? n1 : n2); for (const [a, b, r] of [[5.2, 7.7, .24], [2.6, 3.9, .2]]) k.mol('').barra([x, a, -20.2], [x, b, -16.7], r, C, 4); }
  for (const [x, z, y] of [[-18.3, -16.6, 8.66], [-18.3, 0, 8.66], [6.3, 0, 8.66], [52.6, -5.1, 4.2], [52.6, -18.8, 4.2], [24.5, -5.1, 4.2], [-39.3, 1.1, 6], [-39.3, -15.5, 6]]) pinaculo(x, y + 1.1, z, 3, n2);
  // líneas de neón que dibujan la casa de noche
  linea([[-19, 3.72, 3.74], [-8.6, 3.72, 3.74]], n1); linea([[8.6, 3.72, 3.74], [19, 3.72, 3.74]], n1); linea([[-18.5, 8.2, .3], [6.5, 8.2, .3]], n2); linea([[24.4, 3.7, -4.84], [52.7, 3.7, -4.84]], n2); linea([[-39.4, 5.5, 1.26], [-18.8, 5.5, 1.26]], n1); linea([[-26.2, 1.2, 20.36], [-20, 1.2, 20.36]], n2); linea([[-10, 1.2, 20.36], [-2.3, 1.2, 20.36]], n2);
  { const x = 10, z = -.6, y = 7.9, r = 2.92; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, P = []; for (let j = 0; j <= 6; j++) { const b = j / 6 * Math.PI / 2; P.push([x + Math.cos(a) * Math.cos(b) * r, y + Math.sin(b) * r, z + Math.sin(a) * Math.cos(b) * r]); } linea(P, i % 2 ? n1 : n2, .035); } }
  for (const [x, y, z, r, c, f] of [[-13, 3, 6, 14, n1, 3.5], [38.5, 3.4, -3, 16, n2, 4.5], [-15, 2, 22, 13, n2, 3], [-29, 4, 4, 13, n1, 3], [10, 6.6, 3, 11, n3, 3]]) { k.foco(x, y, z, r, c, f); k.halo(x, .2, z, r * .5, c); }
  void columna;
}
