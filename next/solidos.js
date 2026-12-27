// Físicas de ordenador con Jolt (MIT, ya venía en lib/): el terreno, las casas y los árboles son sólidos; el mobiliario de la
// calle se arranca y vuela, los coches pierden el parachoques, el capó o la puerta, vuelcan y saltan al explotar.
// La conducción sigue siendo la del juego (next/fisica.js): los coches son «empujadores», y solo pasan a Jolt cuando vuelcan o revientan.
// En el móvil no se carga nada de esto.
const T = window.THREE, LADO = 32, N = 36, MAXC = 110;
/** Lo que se puede arrancar: masa en kilos, medio tamaño de la caja, y a qué velocidad (m/s) cede. */
export const MUEBLES = {
  papelera: { m: 22, c: [.2, .52, .26], v: 3.5 }, banco: { m: 55, c: [.88, .45, .26], v: 5 }, macetero: { m: 70, c: [.3, .3, .3], v: 4 }, bolardo: { m: 45, c: [.06, .45, .06], v: 9 },
  farola: { m: 130, c: [.12, 2.2, .12], v: 9, con: 'cristal' }, mesa: { m: 13, c: [.34, .37, .34], v: 2.5 }, silla: { m: 4, c: [.21, .45, .21], v: 2 }, sombrillaR: { m: 9, c: [.16, 1.25, .16], v: 2.5 }, sombrillaC: { m: 9, c: [.16, 1.25, .16], v: 2.5 },
  pizarra: { m: 7, c: [.28, .46, .2], v: 2 }, cajas: { m: 34, c: [.75, .38, .33], v: 3 }, bici: { m: 14, c: [.08, .48, .8], v: 2.5 }, moto: { m: 115, c: [.2, .5, .85], v: 4 },
};
/** Con qué velocidad sigue un coche tras llevarse por delante algo de `m` kilos. */
export const frenazo = (v, m, coche = 1300) => v * coche / (coche + m * .8);
/** Zona de la carrocería que se arranca según de dónde viene el golpe (dx, dz en el sistema del coche) y su fuerza. */
export function zona(dx, dz, dv, quitadas) {
  const orden = Math.abs(dz) > Math.abs(dx) * .8 ? (dz > 0 ? ['parachoques', 'capo'] : ['trasero', 'maletero']) : [dx > 0 ? 'puertaI' : 'puertaD'];
  const k = orden.findIndex((z) => !quitadas.has(z)); return k < 0 || dv < (k ? 13 : 8.5) ? null : orden[k];
}

export function creaSolidos(g, op, { detalle, coches }) {
  if (op.recorta) return { on: false, n: { cuerpos: 0 }, antes() {}, despues() {}, onda() {}, tiro() {}, restos: () => false };
  const cu = [], losas = new Map(), empujan = new Map(), alturas = new Map(), sueltos = new WeakSet(), previa = new WeakMap(), piezas = new WeakMap(), tocados = [], de = (k) => (Math.random() * 2 - 1) * k;
  const p0 = new T.Vector3(), q0 = new T.Quaternion(), q1 = new T.Quaternion(), M4 = new T.Matrix4(), E = new T.Vector3(), Y = new T.Vector3(0, 1, 0), W = new T.Vector3();
  let J = null, bi = null, v3 = null, r3 = null, qt = null, ley = null, t = 0, tl = 0, sonado = 0, yo = null, roto = false;
  function listo() {
    if (J) return true; const K = g.JOLT50; if (!K || roto) return false; if (K.st === 'off') g.joltLoad50(); if (K.st !== 'ready') return false;
    J = K.J; bi = K.bi; v3 = new J.Vec3(0, 0, 0); r3 = new J.RVec3(0, 0, 0); qt = new J.Quat(0, 0, 0, 1); ley = { ji: K.ji, L1: K.L1 }; return true;
  }
  const V = (x, y, z) => { v3.Set(x, y, z); return v3; }, R = (x, y, z) => { r3.Set(x, y, z); return r3; }, Qj = (q) => { qt.Set(q.x, q.y, q.z, q.w); return qt; };
  const alto = (x, z) => { const k = x * 8192 + z; let h = alturas.get(k); if (h === undefined) { if (alturas.size > 60000) alturas.clear(); alturas.set(k, h = g.hgt(x, z) + (g.firme ? g.firme(x, z) : 0)); } return h; };

  function cuerpo(forma, x, y, z, q, tipo, m, roce = .6, bote = .2) {
    const c = new J.BodyCreationSettings(forma, R(x, y, z), Qj(q), tipo, tipo === J.EMotionType_Static ? 0 : ley.L1); c.mFriction = roce; c.mRestitution = bote;
    if (m) { c.mOverrideMassProperties = J.EOverrideMassProperties_CalculateInertia; c.mMassPropertiesOverride.mMass = m; c.mAngularDamping = .25; c.mLinearDamping = .06; }
    const b = bi.CreateBody(c); J.destroy(c); bi.AddBody(b.GetID(), tipo === J.EMotionType_Static ? J.EActivation_DontActivate : J.EActivation_Activate); return b;
  }
  const quita = (b) => { bi.RemoveBody(b.GetID()); bi.DestroyBody(b.GetID()); };
  const caja = (a, b, c, r = .02) => new J.BoxShape(V(Math.max(a, .02), Math.max(b, .02), Math.max(c, .02)), Math.min(r, a * .5, b * .5, c * .5), null);

  // ---- mundo quieto, por losas de 32 m: terreno, casas, árboles y muebles que aún no se han soltado ----
  function losa(i, j) {
    const k = i + ',' + j; let L = losas.get(k); if (L) { L.t = t; return L; } L = { b: [], circ: new Map(), t, x: (i + .5) * LADO, z: (j + .5) * LADO }; losas.set(k, L); const X = i * LADO, Z = j * LADO;
    const s = new J.HeightFieldShapeSettings(); s.mOffset.Set(X, 0, Z); s.mScale.Set(1, 1, 1); s.mSampleCount = N; s.mBlockSize = 2; s.mHeightSamples.resize(N * N);
    const h = new Float32Array(J.HEAPF32.buffer, J.getPointer(s.mHeightSamples.data()), N * N); for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) h[b * N + a] = alto(X + a, Z + b);
    const f = s.Create().Get(); q0.identity(); L.b.push(cuerpo(f, 0, 0, 0, q0, J.EMotionType_Static, 0, .8, .1)); J.destroy(s);
    const vistas = new Set(); g.bGrid.each(X, Z, X + LADO, Z + LADO, (b) => {
      if (vistas.has(b) || b.x < X || b.x >= X + LADO || b.z < Z || b.z >= Z + LADO) return; vistas.add(b); const y0 = g.hgt(b.x, b.z) - 1, y1 = Math.min(b.top ?? y0 + 9, y0 + 24); if (y1 <= y0 + .1 || b.hw < .05 || b.hd < .05) return;
      if (b.hw === .65 && b.hd === .5) return; // contenedor: lo lleva la calle
      L.b.push(cuerpo(caja(b.hw, (y1 - y0) / 2, b.hd), b.x, (y0 + y1) / 2, b.z, q0.setFromAxisAngle(Y, Math.atan2(-b.s, b.c)), J.EMotionType_Static, 0, .6, .15)); });
    q0.identity(); g.cGrid.each(X, Z, X + LADO, Z + LADO, (c) => { if (c.r < .03 || c.r > 6 || L.circ.has(c) || c.x < X || c.x >= X + LADO || c.z < Z || c.z >= Z + LADO) return; const y = g.hgt(c.x, c.z), a = Math.min((c.top > 1e8 ? y + 5 : c.top) - y, 8); if (a < .1) return; const b = cuerpo(new J.CylinderShape(a / 2, c.r, Math.min(.02, c.r * .4), null), c.x, y + a / 2, c.z, q0, J.EMotionType_Static, 0); L.b.push(b); L.circ.set(c, b); });
    return L;
  }
  function pisa(x, z, r = 7) { const a = Math.floor((x - r) / LADO), b = Math.floor((x + r) / LADO), c = Math.floor((z - r) / LADO), d = Math.floor((z + r) / LADO); for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) losa(i, j); }

  // ---- cosas con peso ----
  /** o: malla que se mueve; c: medio tamaño; dy: a qué altura de la malla está el centro. */
  function mete(o, c, m, x, y, z, q, vel, gi, extra = {}) {
    if (cu.length >= MAXC) { const i = cu.findIndex((e) => !e.coche && !e.mueble); if (i < 0) return null; fuera(i); }
    pisa(x, z); const b = cuerpo(caja(...c), x, y, z, q, J.EMotionType_Dynamic, m, extra.roce ?? .6, extra.bote ?? .22), id = b.GetID();
    bi.SetLinearVelocity(id, V(...vel)); bi.SetAngularVelocity(id, V(...gi)); const e = { b, id, o, m, x, z, dy: 0, t: 0, v: Math.hypot(...vel), ...extra }; cu.push(e); return e;
  }
  function fuera(i) { const e = cu[i]; quita(e.b); if (e.o && !e.coche) g.scene.remove(e.o); if (e.mueble) for (const [L, j, M] of e.mueble.hueco) { L.set(M, j); detalle.refresca(); } if (e.mueble?.as) e.mueble.as.ido = false; if (e.mueble?.circ) e.mueble.circ[0].r = e.mueble.circ[1]; if (e.luz) { e.luz[0][1] = e.luz[1]; } if (e.coche) sueltos.delete(e.coche); cu.splice(i, 1); }

  /** Suelta un mueble de la calle: deja su sitio vacío y pasa a tener peso. */
  function suelta(k, L, j, vel) {
    const D = MUEBLES[k]; M4.fromArray(L, j); M4.decompose(p0, q0, E); if (E.x < .01) return null; const x = p0.x, y = p0.y, z = p0.z, hueco = [[L, j, L.slice(j, j + 16)]]; let circ = null, r = .75;
    g.cGrid.each(x - 1, z - 1, x + 1, z + 1, (c) => { const d = Math.hypot(c.x - x, c.z - z); if (c.r > .02 && c.r < .7 && d < r) { if (k === 'banco') { circ ??= [c, c.r]; quitaCirc(c); } else { r = d; circ = [c, c.r]; } } }); if (circ && k !== 'silla' && !/sombrilla/.test(k)) quitaCirc(circ[0]); else circ = null;
    L.fill(0, j, j + 16); detalle.refresca();
    const o = new T.Mesh(detalle.tipos[k].g, detalle.tipos[k].m.material); o.castShadow = o.receiveShadow = true; o.userData.nxP = true; o.frustumCulled = true; g.scene.add(o);
    const as = k === 'silla' ? detalle.ajuar?.asientos.find((s) => Math.abs(s.x - x) + Math.abs(s.z - z) < .1) : null; if (as) as.ido = true; // quien estuviera sentado sale corriendo
    if (D.con) { const C = detalle.busca(D.con, x, z, .5); if (C) { hueco.push([C[0], C[1], C[0].slice(C[1], C[1] + 16)]); C[0].fill(0, C[1], C[1] + 16); const v = new T.Mesh(detalle.tipos[D.con].g, new T.MeshLambertMaterial({ color: '#9aa3a6' })); o.add(v); g.puff(g.sparkMat, x, y + 4, z, 6, { s0: .06, s1: .16, vy0: .5, vy1: 3, life: .4, spread: 3 }); } }
    W.set(0, D.c[1], 0).applyQuaternion(q0); const e = mete(o, D.c, D.m, x + W.x, y + W.y + .03, z + W.z, q0, vel, [de(2) + vel[2] * .25, de(2), de(2) - vel[0] * .25], { dy: D.c[1], mueble: { k, x, z, hueco, circ, as } });
    if (e && D.con) { const f = g.lampPie.find((q) => Math.hypot(q[0] - x, q[2] - z) < .6); if (f) { e.luz = [f, f[1]]; f[1] = -900; } } if (!e) { g.scene.remove(o); for (const [A, i, M] of hueco) A.set(M, i); if (circ) circ[0].r = circ[1]; } return e;
  }
  function quitaCirc(c) { c.r = 0; for (const L of losas.values()) { const b = L.circ.get(c); if (b) { quita(b); L.b.splice(L.b.indexOf(b), 1); L.circ.delete(c); } } }

  // ---- piezas de los coches ----
  const negro = new T.MeshLambertMaterial({ color: '#0d0e10', side: T.DoubleSide }), cristal = new T.MeshStandardMaterial({ color: '#a9c4c9', transparent: true, opacity: .6, roughness: .1, side: T.DoubleSide }), MT = {}, esquirla = [0, 1, 2].map((i) => { const q = new T.BufferGeometry(), a = [[0, 0, .5], [.45, 0, -.3], [-.4, 0, -.2 + i * .1]], P = []; for (const y of [.08, -.08]) for (const p of y > 0 ? a : [...a].reverse()) P.push(p[0] * (1 + i * .3), y, p[2]); for (let k = 0; k < 3; k++) { const u = a[k], w = a[(k + 1) % 3], s = 1 + i * .3; P.push(u[0] * s, -.08, u[2], w[0] * s, -.08, w[2], w[0] * s, .08, w[2], u[0] * s, -.08, u[2], w[0] * s, .08, w[2], u[0] * s, .08, u[2]); } q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.computeVertexNormals(); return q; });
  function recorta(geo, cual, quitar) {
    const P = geo.attributes.position, H = geo.attributes._tipo, bb = geo.boundingBox ?? (geo.computeBoundingBox(), geo.boundingBox), h = bb.max.y - bb.min.y, F = bb.max.z, A = bb.min.z; if (!H) return null;
    if (!geo.index) geo.setIndex([...Array(P.count).keys()]); const I = geo.index, L = [];
    const va = { parachoques: (x, y, z) => z > F - .5 && y < bb.min.y + h * .44, trasero: (x, y, z) => z < A + .45 && y < bb.min.y + h * .46, capo: (x, y, z, n, T0) => T0 === 1 && z > F - 1.55 && z < F - .1 && n > .72 && y > bb.min.y + h * .4 && y < bb.min.y + h * .76, maletero: (x, y, z, n, T0) => T0 === 1 && z < A + .95 && n > .6 && y > bb.min.y + h * .45 && y < bb.min.y + h * .84 }[cual], pu = cual === 'puertaI' ? 1 : cual === 'puertaD' ? 2 : 0;
    for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2); if (a === b) continue; let k = Math.round(H.getX(a)), d = 0; if (k >= 128) { d = 2; k -= 128; } else if (k >= 64) { d = 1; k -= 64; } if (k >= 8) continue; if (pu) { if (d !== pu) continue; } else { if (d) continue;
        const ux = P.getX(b) - P.getX(a), uy = P.getY(b) - P.getY(a), uz = P.getZ(b) - P.getZ(a), wx = P.getX(c) - P.getX(a), wy = P.getY(c) - P.getY(a), wz = P.getZ(c) - P.getZ(a), nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; if (!va((P.getX(a) + P.getX(b) + P.getX(c)) / 3, (P.getY(a) + P.getY(b) + P.getY(c)) / 3, (P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3, ny / (Math.hypot(nx, ny, nz) || 1), k)) continue; }
      L.push(a, b, c); if (quitar) { I.setX(i + 1, a); I.setX(i + 2, a); } }
    if (L.length < 12) return null; if (quitar) I.needsUpdate = true; const s = new T.BufferGeometry(); for (const n in geo.attributes) { const q = geo.attributes[n], z = q.itemSize, f = new Float32Array(L.length * z); for (let i = 0; i < L.length; i++) for (let c = 0; c < z; c++) f[i * z + c] = q.getComponent(L[i], c); s.setAttribute(n, new T.BufferAttribute(f, z)); }
    const H2 = s.attributes._tipo.array; for (let i = 0; i < H2.length; i++) H2[i] %= 8; s.computeBoundingBox(); return s;
  }
  /** Lanza una pieza ya recortada de la carrocería de un coche. */
  function lanzaPieza(c, s, mat, vel, m, luego) {
    const ce = s.boundingBox.getCenter(new T.Vector3()), ta = s.boundingBox.getSize(new T.Vector3()).multiplyScalar(.5), o = new T.Mesh(s, mat); s.translate(-ce.x, -ce.y, -ce.z); s.computeBoundingSphere(); o.castShadow = true; o.userData.nxP = true; g.scene.add(o); c.mesh.updateWorldMatrix(true, false); c.mesh.getWorldQuaternion(q0); p0.copy(ce).applyMatrix4(c.mesh.matrixWorld);
    const e = mete(o, [ta.x, ta.y, ta.z], m, p0.x, p0.y + .06, p0.z, q0, vel, [de(5), de(4), de(5)], { vida: 70, ...luego }); if (!e) g.scene.remove(o); return e;
  }
  function arranca(c, ec, dx, dz, dv) {
    if (!J || g.S.inside || !c.nxF || c.mesh.geometry !== ec.geo) return; let Q = piezas.get(c); if (!Q) piezas.set(c, Q = { z: new Set(), m: [] }); const cual = zona(dx, dz, dv, Q.z); if (!cual) return; Q.z.add(cual); const s = recorta(ec.geo, cual, true); if (!s) return;
    if (!/puerta/.test(cual)) { const b = s.clone(); for (const n in b.attributes) if (n !== 'position' && n !== 'normal') b.deleteAttribute(n); const o = new T.Mesh(b, negro); o.scale.set(.95, .96, .965); o.position.y = .02; c.mesh.add(o); Q.m.push(o); } // lo que queda debajo
    const f0 = Math.sin(c.yaw), f1 = Math.cos(c.yaw), ox = dx * f1 + dz * f0, oz = -dx * f0 + dz * f1; lanzaPieza(c, s, c.mesh.material, [c.vx * .7 + ox * 2.5 + de(1.5), 2 + Math.min(4, dv * .16), c.vz * .7 + oz * 2.5 + de(1.5)], cual === 'capo' ? 16 : 11);
  }
  coches.alGolpe = arranca;
  /** Cristales y trozos de plástico. Sustituye a los cubos del bloque 50. */
  function restos(x, y, z, vx, vz, n, color, up = 4) {
    if (!listo() || g.S.inside) return false; n = Math.min(n, 9, MAXC - 10 - cu.length); for (let i = 0; i < n; i++) { const vi = Math.random() < .45, m = vi ? cristal : MT[color] ??= new T.MeshLambertMaterial({ color }), s = vi ? .05 + Math.random() * .07 : .09 + Math.random() * .16, o = new T.Mesh(esquirla[i % 3], m); o.scale.set(s, s * (vi ? .5 : .8), s); o.userData.nxP = true; g.scene.add(o); q0.set(de(1), de(1), de(1), 1).normalize(); if (!mete(o, [s * .4, .02, s * .4], vi ? .2 : .6, x + de(.8), y + .2 + Math.random() * .6, z + de(.8), q0, [vx * .6 + de(3), up * (.4 + Math.random() * .6), vz * .6 + de(3)], [de(9), de(9), de(9)], { vida: 14 + Math.random() * 8 })) g.scene.remove(o); } return true;
  }

  // ---- coches que vuelcan o saltan por los aires ----
  function cocheSuelto(c, vel, gi) {
    if (sueltos.has(c) || c.bike || c.agua || c.aire || c.tren || !c.mesh) return null; const m = c.mesh, e = c.nxF?.e, a = (e?.ancho ?? 1.8) / 2, h = (e?.alto ?? 1.4) / 2, l = (e?.largo ?? 4.2) / 2; if (empujan.has(c)) { quita(empujan.get(c)); empujan.delete(c); }
    q0.setFromEuler(m.rotation); W.set(0, h, 0).applyQuaternion(q0); const r = mete(m, [a * .94, h * .92, l * .96], c.isTruck ? 3500 : 1250, m.position.x + W.x, m.position.y + W.y + .05, m.position.z + W.z, q0, vel, gi, { coche: c, dy: h, roce: .45, bote: .12 }); if (r) { sueltos.add(c); c.vx = c.vz = 0; c.fw = 0; } return r;
  }
  function onda(x, y, z, r = 8, menos = null) {
    if (!listo() || g.S.inside) return; const R2 = r * 1.5;
    detalle.cerca(x, z, r, (k, L, j, px, pz) => { if (!MUEBLES[k]) return; const d = Math.hypot(px - x, pz - z) || .1; if (k === 'farola' && d > r * .45) return; const f = (1 - d / (r + 1)) * 13; suelta(k, L, j, [(px - x) / d * f, f * .7, (pz - z) / d * f]); });
    for (const e of cu) { if (e.coche === menos && menos) continue; const p = e.b.GetPosition(), dx = p.GetX() - x, dy = p.GetY() - y + .8, dz = p.GetZ() - z, d = Math.hypot(dx, dy, dz) || .1; if (d > R2 || e.t < .02) continue; const f = (1 - d / R2) * (e.coche ? 5 : 11); bi.ActivateBody(e.id); const w = e.b.GetLinearVelocity(); bi.SetLinearVelocity(e.id, V(w.GetX() + dx / d * f, w.GetY() + Math.abs(dy) / d * f + f * .4, w.GetZ() + dz / d * f)); }
  }
  function revientaCoche(c) {
    const y = c.mesh.position.y, ya = cu.find((e) => e.coche === c), vel = [c.vx * .5 + de(1.6), 6.5 + Math.random() * 2, c.vz * .5 + de(1.6)], gi = [de(2.4), de(1.2), (Math.random() < .5 ? -1 : 1) * (1.4 + Math.random() * 1.8)];
    if (ya) { bi.ActivateBody(ya.id); bi.SetLinearVelocity(ya.id, V(...vel)); bi.SetAngularVelocity(ya.id, V(...gi)); ya.t = 0; } else cocheSuelto(c, vel, gi); onda(c.x, y, c.z, 6, c);
    const G = c.nxF?.e.geos.medio; if (G) for (const k of ['puertaI', 'puertaD', 'capo', 'parachoques']) { const s = recorta(G, k, false); if (s) lanzaPieza(c, s, c.mesh.material, [de(7), 7 + Math.random() * 5, de(7)], 13); }
  }

  /** Un tiro: empuja lo que encuentra en su camino y arranca lo que pesa poco. */
  function tiro(o, f) {
    if (!J || g.S.inside) return; const dx = f.x - o.x, dy = f.y - o.y, dz = f.z - o.z, l = Math.hypot(dx, dy, dz) || 1; if (l > 90) return; const roza = (x, y, z, r) => { const k = Math.max(0, Math.min(1, ((x - o.x) * dx + (y - o.y) * dy + (z - o.z) * dz) / (l * l) + .02)); return Math.hypot(o.x + dx * k - x, o.y + dy * k - y, o.z + dz * k - z) < r; };
    for (const e of cu) { if (e.coche) continue; const p = e.b.GetPosition(); if (!roza(p.GetX(), p.GetY(), p.GetZ(), .38)) continue; const k = Math.min(6, 45 / e.m); bi.ActivateBody(e.id); const w = e.b.GetLinearVelocity(); bi.SetLinearVelocity(e.id, V(w.GetX() + dx / l * k, w.GetY() + k * .4, w.GetZ() + dz / l * k)); bi.SetAngularVelocity(e.id, V(de(k * 2), de(k * 2), de(k * 2))); return; }
    const L2 = []; detalle.cerca((o.x + f.x) / 2, (o.z + f.z) / 2, l / 2 + 1, (k, L, j, px, pz) => { const D = MUEBLES[k]; if (D && D.m < 35 && roza(px, L[j + 13] + D.c[1], pz, .3)) L2.push([Math.hypot(px - o.x, pz - o.z), k, L, j, D.m]); }); L2.sort((a, b) => a[0] - b[0]); if (L2[0]) { const [, k, L, j, m] = L2[0], q = Math.min(5, 40 / m); suelta(k, L, j, [dx / l * q, q * .5, dz / l * q]); }
  }

  /** Coches y persona empujan lo que tiene peso; y arrancan los muebles que pillan. */
  function empuja(dt) {
    const pl = g.player; let algo = cu.length > 0;
    for (const c of g.cars) {
      if (!c.mesh || c.agua || c.aire || c.tren) continue; const d = Math.hypot(c.x - pl.x, c.z - pl.z); if (d > 110) { previa.delete(c); continue; } const v = Math.hypot(c.vx, c.vz), a = previa.get(c);
      if (c.burnt) { if (a && !a.q && d < 110) revientaCoche(c); previa.set(c, { q: 1 }); continue; }
      // un golpe muy fuerte de tu coche hace volcar al del tráfico
      if (a && !a.q && c !== pl.car && pl.car && !c.bike && !c.police && !c.noSteal && c.driver && a.modo === 'road' && c.mode === 'free' && Math.hypot(pl.car.x - c.x, pl.car.z - c.z) < 6 && !window.__next?.carreras?.on) { const yo2 = previa.get(pl.car), rv = yo2 ? Math.hypot(yo2.vx - a.vx, yo2.vz - a.vz) : 0;
        if (rv > 19) { const f0 = Math.sin(c.yaw), f1 = Math.cos(c.yaw), ux = (yo2.vx - a.vx) / rv, uz = (yo2.vz - a.vz) / rv, lado = ux * f1 - uz * f0, k = Math.min(1.5, rv / 24); if (cocheSuelto(c, [a.vx * .5 + ux * rv * .55, 2.4 * k + 1, a.vz * .5 + uz * rv * .55], [f0 * -lado * 5.5 * k + de(.6), de(1.6), f1 * -lado * 5.5 * k + de(.6)])) { c.hp = Math.min(c.hp, 34); c.mode = 'parked'; } } }
      previa.set(c, { vx: c.vx, vz: c.vz, modo: c.mode }); if (piezas.has(c) && c.hp >= 100) { for (const o of piezas.get(c).m) { c.mesh.remove(o); o.geometry.dispose(); } piezas.delete(c); }
      if (v > 2 && d < 70 && !c.alto) { const f0 = Math.sin(c.yaw), f1 = Math.cos(c.yaw), s = Math.sign(c.vx * f0 + c.vz * f1) || 1, l = (c.nxF?.e.largo ?? (c.bike ? 1.8 : 4.2)) / 2, w = c.bike ? .4 : (c.nxF?.e.ancho ?? 1.8) / 2, av = v * dt + .55;
        detalle.cerca(c.x + f0 * s * l, c.z + f1 * s * l, 2.6 + av, (k, L, j, px, pz) => { const D = MUEBLES[k]; if (!D || v < D.v || (c.bike && D.m > 40)) return; const rx = px - c.x, rz = pz - c.z, u = (rx * f0 + rz * f1) * s, q = rx * f1 - rz * f0; if (u < 0 || u > l + av + D.c[2] || Math.abs(q) > w + Math.min(D.c[0], .4) + .06) return;
          const e = suelta(k, L, j, [c.vx * (.75 + Math.random() * .3) + f1 * q * 2, 1.2 + v * (.1 + 12 / (60 + D.m) * .5), c.vz * (.75 + Math.random() * .3) - f0 * q * 2]); if (!e) return; algo = true; const n = frenazo(1, D.m); c.vx *= n; c.vz *= n; if (c === pl.car) { g.sacude(Math.min(.5, D.m / 220)); if (D.m > 20) c.hp -= D.m * v * .003; } if (t - sonado > .12) { sonado = t; window.__next?.golpe?.(Math.min(16, 3 + v * D.m / 160), px, pz); } }); }
      // empujador: solo si hay algo con peso cerca
      const cerca = algo && !sueltos.has(c) && cu.some((e) => e.coche !== c && Math.abs(e.x - c.x) + Math.abs(e.z - c.z) < 14); let b = empujan.get(c); if (!cerca) { if (b) { quita(b); empujan.delete(c); } continue; }
      const m = c.mesh, h = (c.nxF?.e.alto ?? 1.4) / 2; q0.setFromEuler(m.rotation); W.set(0, h, 0).applyQuaternion(q0); const x = m.position.x + W.x, y = m.position.y + W.y, z = m.position.z + W.z;
      if (!b) { b = cuerpo(caja(c.bike ? .3 : (c.nxF?.e.ancho ?? 1.8) / 2, h, (c.nxF?.e.largo ?? 4.2) / 2), x, y, z, q0, J.EMotionType_Kinematic, 0, .4, .1); empujan.set(c, b); } bi.MoveKinematic(b.GetID(), R(x, y, z), Qj(q0), Math.max(dt, .004));
    }
    if (empujan.size) { const S = new Set(g.cars); for (const [c, b] of empujan) if (!S.has(c)) { quita(b); empujan.delete(c); } }
    const pie = algo && !pl.car && cu.some((e) => Math.abs(e.x - pl.x) + Math.abs(e.z - pl.z) < 6); if (!pie) { if (yo) { quita(yo); yo = null; } return; } q0.identity();
    if (!yo) yo = cuerpo(new J.CapsuleShape(.55, .3, null), pl.x, pl.y + .9, pl.z, q0, J.EMotionType_Kinematic, 0, .3, 0); bi.MoveKinematic(yo.GetID(), R(pl.x, pl.y + .9, pl.z), Qj(q0), Math.max(dt, .004));
  }

  function posa(e, i) { // se acabó de mover un coche suelto
    const c = e.coche; W.copy(Y).applyQuaternion(e.o.quaternion); if (c.burnt) return; if (W.y > .7) { p0.set(0, 0, 1).applyQuaternion(e.o.quaternion); c.yaw = Math.atan2(p0.x, p0.z); c.mode = c.driver ? 'free' : 'parked'; c.idle = 0; fuera(i); g.placeCar(c); } else if (c.hp > 0) c.hp = 0; // panza arriba: arde y acaba explotando
  }
  const api = {
    get on() { return !!J && !roto; }, onda, tiro, restos: (...a) => { try { return restos(...a); } catch { return false; } }, cocheSuelto, suelta, cuerpos: cu, get n() { return { cuerpos: cu.length, losas: losas.size, empujan: empujan.size }; },
    antes(dt) {
      tocados.length = 0; if (dt <= 0 || roto) return; t += dt; if (g.S.inside || !listo()) return;
      try {
        empuja(dt); if (!cu.length) { if (losas.size && (tl += dt) > 20) { tl = 0; for (const L of losas.values()) L.b.forEach(quita); losas.clear(); } return; } tl = 0;
        ley.ji.Step(Math.min(dt, .05), dt > .02 ? 2 : 1); const pl = g.player;
        for (let i = cu.length - 1; i >= 0; i--) {
          const e = cu[i], p = e.b.GetPosition(), r = e.b.GetRotation(), x = p.GetX(), y = p.GetY(), z = p.GetZ(); e.t += dt; if (!Number.isFinite(x + y + z)) { fuera(i); continue; } e.x = x; e.z = z; q1.set(r.GetX(), r.GetY(), r.GetZ(), r.GetW()); const vivo = e.b.IsActive(), d = Math.hypot(x - pl.x, z - pl.z);
          if (vivo) { pisa(x, z, 3); const w = e.b.GetLinearVelocity(), v = Math.hypot(w.GetX(), w.GetY(), w.GetZ()); if (e.v - v > 3 && e.m > 3 && d < 45 && t - sonado > .16) { sonado = t; window.__next?.golpe?.(Math.min(e.coche ? 14 : 8, 3 + (e.v - v) * (e.coche ? 1 : .5)), x, z); if (e.coche || e.m > 60) g.puff(g.sparkMat, x, y - e.dy * .8, z, 5, { s0: .05, s1: .14, vy0: .5, vy1: 3, life: .3, spread: 3 }); } e.v = v; }
          if (y < g.hgt(x, z) - 4 || (e.vida && e.t > e.vida && d > 12) || (e.mueble && e.t > 40 && d > 95 && Math.hypot(e.mueble.x - pl.x, e.mueble.z - pl.z) > 95) || (e.coche && !g.cars.includes(e.coche))) { fuera(i); continue; }
          const o = e.o; W.set(0, e.dy, 0).applyQuaternion(q1); if (e.coche) { const c = e.coche; if (pl.car === c || (c.mode === 'chase')) { fuera(i); continue; } c.x = x; c.z = z; c.vx = c.vz = 0; tocados.push([o, o.position.x, o.position.y, o.position.z, o.rotation.x, o.rotation.y, o.rotation.z]); }
          o.position.set(x - W.x, y - W.y, z - W.z); o.quaternion.copy(q1); if (e.coche && !e.fin && (!vivo || e.t > 7)) { e.fin = 1; posa(e, i); }
        }
        if (losas.size > 24) for (const [k, L] of losas) if (t - L.t > 6 && !cu.some((e) => Math.abs(e.x - L.x) < 30 && Math.abs(e.z - L.z) < 30)) { L.b.forEach(quita); losas.delete(k); }
      } catch (e) { roto = true; console.warn('Next: físicas de ordenador apagadas:', e); }
    },
    despues() { for (const [o, x, y, z, a, b, c] of tocados) { o.position.set(x, y, z); o.rotation.set(a, b, c); } },
  };
  return api;
}
