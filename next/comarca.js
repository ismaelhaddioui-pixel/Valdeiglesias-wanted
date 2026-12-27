// La comarca a escala real, de San Martín al pantano: suelo por losas de 600 m que se hacen al acercarse, agua del embalse de
// San Juan, la presa, los embarcaderos y las pistas. Los datos salen de scripts/next-comarca.py.
const T = globalThis.window?.THREE;
export const LADO = 600, X0 = -1800, X1 = 9000, Z0 = -6600, Z1 = 3000;
/** ¿Esa losa es de la comarca? (el pueblo y el sur ya tienen su propio suelo) */
export const esLosa = (x, z) => x > X0 && x < X1 && z > Z0 && z < Z1 && !(x < 1800 && z > -1800);

export function creaComarca(g, op, u) {
  const C = g.COM; if (!C) return { on: false, antes() {}, hondo: () => false, nivel: 0 };
  const losas = new Map(), P = new Map(), Q = new Map(), AG = C.agua; let mat = null, s = 0, tierra = null, espera = 0, agua = null, listo = false;

  // ---- pisos: muelles, puentes y tablas por los que se anda (rectángulos con su altura, y con cuesta si hace falta) ----
  const kP = (x, z) => Math.floor(x / 40) * 4096 + Math.floor(z / 40);
  // máscara del embalse a 8 m: dentro se flota o se nada; aguas abajo de la presa el valle queda más bajo y no es agua
  const LA = { x: C.foto[0], z: C.foto[1], n: Math.ceil(C.foto[2] / 8), m: Math.ceil(C.foto[3] / 8) }, LM = new Uint8Array(LA.n * LA.m); { const L = C.lago; for (let j = 0; j < LA.m; j++) { const z = LA.z + (j + .5) * 8, X = []; for (let i = 0; i + 3 < L.length; i += 2) { const a = L[i + 1], b = L[i + 3]; if ((a > z) !== (b > z)) X.push(L[i] + (z - a) / (b - a) * (L[i + 2] - L[i])); } X.sort((a, b) => a - b); for (let k = 0; k + 1 < X.length; k += 2) LM.fill(1, j * LA.n + Math.max(0, Math.round((X[k] - LA.x) / 8)), j * LA.n + Math.min(LA.n, Math.round((X[k + 1] - LA.x) / 8))); } }
  const enLago = C.enLago = (x, z) => { const i = Math.floor((x - LA.x) / 8), j = Math.floor((z - LA.z) / 8); return i >= 0 && j >= 0 && i < LA.n && j < LA.m && LM[j * LA.n + i] === 1; };
  let liso = false;
  C.piso = (x, z, y) => { if (liso) return y; if (y < AG && enLago(x, z)) y = g.player?.car?.agua ? AG - .3 : Math.max(y, AG - 1.15); const L = P.get(kP(x, z)); if (!L) return y; for (const p of L) { const a = x - p.x, b = z - p.z, l = a * p.c + b * p.s, w = -a * p.s + b * p.c; if (Math.abs(l) < p.hl && Math.abs(w) < p.hw) { const h = p.y + p.k * l; if (h > y && (!p.si || p.si(y))) y = h; } } return y; };
  C.llano = (x, z) => { liso = true; const y = g.hgt(x, z); liso = false; return y; };
  /** Un piso de A a B con anchura: { ax, az, ay, bx, bz, by, ancho }. */
  function piso(ax, az, ay, bx, bz, by, ancho, si) {
    const L = Math.hypot(bx - ax, bz - az) || 1, p = { x: (ax + bx) / 2, z: (az + bz) / 2, y: (ay + by) / 2, k: (by - ay) / L, c: (bx - ax) / L, s: (bz - az) / L, hl: L / 2 + .1, hw: ancho / 2, si }, r = Math.hypot(p.hl, p.hw);
    for (let i = Math.floor((p.x - r) / 40); i <= Math.floor((p.x + r) / 40); i++) for (let j = Math.floor((p.z - r) / 40); j <= Math.floor((p.z + r) / 40); j++) { const k = i * 4096 + j; if (!P.has(k)) P.set(k, []); P.get(k).push(p); } return p;
  }

  // ---- suelo ----
  function geo(ox, oz, n) { // una losa con faldón, para que no se vean rendijas entre losas de distinto detalle
    const N = n + 1, T4 = 4 * N, V = N * N + T4, p = new Float32Array(V * 3), q = new Float32Array(V * 3), c = new Float32Array(V * 3), uv = new Float32Array(V * 2), ix = new Uint16Array((n * n + T4) * 6), d = LADO / n; let k = 0, i6 = 0;
    const pon = (x, z, baja) => { const y = C.llano(x, z), a = C.llano(x - 3, z) - C.llano(x + 3, z), b = C.llano(x, z - 3) - C.llano(x, z + 3), l = Math.hypot(a, 6, b), r = Math.sin(x * .013) * Math.cos(z * .011) + Math.sin(x * .031 + z * .02) * .5, t = r > .4 ? [.27, .3, .09] : r < -.6 ? [.48, .37, .18] : [.4, .33, .13], cal = !baja && g.roadHitEx(x, z, 6);
      p.set([x, y - baja - (cal ? .45 : 0), z], k * 3); q.set([a / l, 6 / l, b / l], k * 3); c.set(t, k * 3); uv.set([x / 9, z / 9], k * 2); return k++; };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) pon(ox + i * d, oz + j * d, 0);
    const cara = (a, b, e, f) => { ix.set([a, e, b, b, e, f], i6); i6 += 6; };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * N + i; cara(a, a + 1, a + N, a + N + 1); }
    const borde = (f) => { let ant, an; for (let i = 0; i <= n; i++) { const [a, b] = f(i), m = b * N + a, w = pon(ox + a * d, oz + b * d, 9); if (i) cara(ant, m, an, w); ant = m; an = w; } };
    borde((i) => [n - i, 0]); borde((i) => [0, i]); borde((i) => [i, n]); borde((i) => [n, n - i]);
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(p, 3)); G.setAttribute('normal', new T.BufferAttribute(q, 3)); G.setAttribute('color', new T.BufferAttribute(c, 3)); G.setAttribute('uv', new T.BufferAttribute(uv, 2)); G.setIndex(new T.BufferAttribute(ix.subarray(0, i6), 1)); G.computeBoundingSphere(); return G;
  }
  function losa(k, cx, cz, n) { const L = losas.get(k), G = geo(cx - LADO / 2, cz - LADO / 2, n); if (L) { L.m.geometry.dispose(); L.m.geometry = G; L.n = n; return; } const m = new T.Mesh(G, mat); m.name = 'losa'; m.receiveShadow = true; tierra.add(m); losas.set(k, { m, n, cx, cz }); }
  function suelo(p, cam) { // como mucho una losa por fotograma, primero la más cercana
    const lejos = Math.min(1900, g.scene.fog.far + 420), fina = op.directo ? 620 : 900; let mejor = null, md = 1e9;
    for (const [k, L] of losas) { const d = Math.max(Math.abs(L.cx - p.x), Math.abs(L.cz - p.z)) - LADO / 2; if (d > lejos + 500) { tierra.remove(L.m); L.m.geometry.dispose(); losas.delete(k); } }
    for (let cx = X0 + LADO / 2 + Math.floor((p.x - lejos - X0) / LADO) * LADO; cx < p.x + lejos + LADO; cx += LADO) for (let cz = Z0 + LADO / 2 + Math.floor((p.z - lejos - Z0) / LADO) * LADO; cz < p.z + lejos + LADO; cz += LADO) {
      if (!esLosa(cx, cz)) continue; const d = Math.max(Math.abs(cx - p.x), Math.abs(cz - p.z)) - LADO / 2; if (d > lejos) continue; const k = cx + ',' + cz, L = losas.get(k), n = d < fina ? LADO / s : Math.ceil(LADO / s / 2.6); if (L && (L.n === n || (L.n > n && d < fina + 250))) continue; const v = d + (L ? 300 : 0); if (v < md) { md = v; mejor = [k, cx, cz, n]; } }
    if (mejor) losa(...mejor); return mejor ? md : 1e9;
  }

  // ---- agua ----
  function lamina(ring, y, nom) {
    const V = []; for (let i = 0; i < ring.length - 2; i += 2) V.push(new T.Vector2(ring[i], ring[i + 1])); const F = T.ShapeUtils.triangulateShape(V, []), p = new Float32Array(V.length * 3); V.forEach((v, i) => p.set([v.x, 0, v.y], i * 3)); const ix = [];
    for (const [a, b, c] of F) { const A = V[a], B = V[b], D = V[c]; ix.push(...((B.x - A.x) * (D.y - A.y) - (B.y - A.y) * (D.x - A.x) > 0 ? [a, c, b] : [a, b, c])); }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(p, 3)); G.setAttribute('normal', new T.BufferAttribute(new Float32Array(p.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); G.setIndex(ix); G.computeBoundingSphere();
    const m = new T.Mesh(G, agua); m.position.y = y; m.name = nom; m.receiveShadow = false; g.scene.add(m); return m;
  }
  function haceAgua() {
    const uA = { tAg: { value: 0 }, tAz: u.tAz, cieloA: u.cieloA, cieloB: u.cieloB, sol: { value: g.sun.position }, cSol: { value: g.sun.color } }; agua = new T.MeshLambertMaterial({ color: 0x0f3b40, transparent: !op.directo, opacity: op.directo ? 1 : .94 }); agua.userData.u = uA;
    agua.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, uA); sh.vertexShader = 'varying vec3 vAg;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAg = (modelMatrix * vec4(transformed, 1.)).xyz;');
      sh.fragmentShader = 'varying vec3 vAg; uniform float tAg; uniform sampler2D tAz; uniform vec3 cieloA, cieloB, sol, cSol;\nfloat rAg(vec2 p){ vec2 i = floor(p), g = fract(p); return texture2D(tAz, (i + g * g * (3. - 2. * g) + .5) / 64.).r; }\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
{ vec3 v = normalize(cameraPosition - vAg); float d = distance(cameraPosition, vAg), a = 1. / (1. + d * .012); vec2 p = vAg.xz;
  float n1 = rAg(p * .55 + tAg * vec2(.5, .3)), n2 = rAg(p * .55 + vec2(1.7, 0.) + tAg * vec2(.5, .3)), n3 = rAg(p * .55 + vec2(0., 1.7) + tAg * vec2(.5, .3)), m1 = rAg(p * .13 - tAg * vec2(.12, .2)), m2 = rAg(p * .13 + vec2(.8, 0.) - tAg * vec2(.12, .2)), m3 = rAg(p * .13 + vec2(0., .8) - tAg * vec2(.12, .2));
  vec3 n = normalize(vec3(((n2 - n1) * .34 + (m2 - m1) * .3) * a, 1., ((n3 - n1) * .34 + (m3 - m1) * .3) * a)); float fr = .03 + .97 * pow(clamp(1. - dot(v, n), 0., 1.), 5.); vec3 r = reflect(-v, n); vec3 ci = mix(cieloA, cieloB, clamp(r.y * 1.4, 0., 1.));
  outgoingLight = mix(outgoingLight * (.8 + .5 * rAg(p * .021)), ci * .85, clamp(fr * 1.15, 0., .92)); float b = pow(clamp(dot(r, normalize(sol - vAg * vec3(1., 0., 1.) + vec3(0., .01, 0.))), 0., 1.), 220.); outgoingLight += cSol * b * 1.6 * smoothstep(0., 60., sol.y); }
#include <opaque_fragment>`); }; agua.customProgramCacheKey = () => 'nx-agua';
    lamina(C.lago, AG, 'pantano'); lamina(C.picadas, -146, 'picadas');
  }
  const hondo = (x, z, m = .6) => enLago(x, z) && C.llano(x, z) < AG - m; // ¿hay agua de sobra para flotar?

  // ---- presa, muro y embarcaderos ----
  const caja = (L, x, y, z, hx, hy, hz, ry, c) => { const G = new T.BoxGeometry(hx * 2, hy * 2, hz * 2).rotateY(ry).translate(x, y, z), n = G.attributes.position.count, k = new Float32Array(n * 3), q = new T.Color(c); for (let i = 0; i < n; i++) k.set([q.r, q.g, q.b], i * 3); G.setAttribute('color', new T.BufferAttribute(k, 3)); G.deleteAttribute('uv'); L.push(G.toNonIndexed()); };
  const junta = (L, m, nom) => { const n = L.reduce((a, q) => a + q.attributes.position.count, 0), G = new T.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const A = new Float32Array(n * 3); let o = 0; for (const q of L) { A.set(q.attributes[k].array, o); o += q.attributes[k].array.length; } G.setAttribute(k, new T.BufferAttribute(A, 3)); } for (const q of L) q.dispose(); G.computeBoundingSphere(); const o = new T.Mesh(G, m); o.name = nom; o.castShadow = o.receiveShadow = true; g.scene.add(o); return o; };
  let liso2 = null; const matC = () => liso2 ??= new T.MeshLambertMaterial({ vertexColors: true }); matC.nx = 1;
  function presa() {
    const V = []; for (let i = 0; i < C.presa.length - 2; i += 2) V.push([C.presa[i], C.presa[i + 1]]); const y1 = AG + 7.8, y0 = AG - 62, p = [], c = [], n = []; const tri = (a, b, d, t) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2], N = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.hypot(...N) || 1; p.push(...a, ...b, ...d); for (let i = 0; i < 3; i++) { n.push(N[0] / l, N[1] / l, N[2] / l); c.push(t, t * .97, t * .9); } };
    let area = 0; V.forEach(([x, z], i) => { const [a, b] = V[(i + 1) % V.length]; area += x * b - a * z; }); const W = area > 0 ? V : V.slice().reverse();
    W.forEach(([x, z], i) => { const [a, b] = W[(i + 1) % W.length], H = 6; for (let k = 0; k < H; k++) { const u0 = y0 + (y1 - y0) * k / H, u1 = y0 + (y1 - y0) * (k + 1) / H, t = .42 + .1 * ((i * 7 + k * 3) % 5) / 5; tri([x, u0, z], [x, u1, z], [a, u0, b], t); tri([a, u0, b], [x, u1, z], [a, u1, b], t); } });
    for (const [a, b, d] of T.ShapeUtils.triangulateShape(W.map(([x, z]) => new T.Vector2(x, z)), [])) { const A = W[a], B = W[b], D = W[d]; tri([A[0], y1, A[1]], [D[0], y1, D[1]], [B[0], y1, B[1]], .5); }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); G.setAttribute('color', new T.Float32BufferAttribute(c, 3)); const m = new T.Mesh(G, new T.MeshLambertMaterial({ vertexColors: true, side: 2 })); m.name = 'presa'; m.castShadow = m.receiveShadow = true; g.scene.add(m);
  }
  const muelles = [];
  /** Un pantalán desde la orilla más cercana a (x, z) hacia el agua. */
  function muelle(x, z, id, n) {
    let mejor = null; for (let r = 4; r < 260 && !mejor; r += 4) for (let i = 0; i < 32; i++) { const a = i / 32 * 6.283, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; if (hondo(X, Z, 1.2)) { mejor = [X, Z]; break; } } if (!mejor) return null;
    let [mx, mz] = mejor, ang = 0, m = 1e9; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; let t = 0; for (const d of [12, 24, 40, 60]) t += Math.min(0, C.llano(mx + Math.sin(a) * d, mz + Math.cos(a) * d) - AG + 8) + C.llano(mx + Math.sin(a) * d, mz + Math.cos(a) * d); if (t < m) { m = t; ang = a; } }
    const sx = Math.sin(ang), sz = Math.cos(ang); let d0 = 0; while (d0 > -60 && C.llano(mx + sx * d0, mz + sz * d0) < AG + .7) d0 -= 1; const ax = mx + sx * (d0 - 1), az = mz + sz * (d0 - 1), l = 34 - d0, bx = ax + sx * l, bz = az + sz * l, y = AG + .55, ya = Math.max(y, C.llano(ax, az)), L = [], tab = '#8a7253', hie = '#5c6266';
    piso(ax, az, ya, ax + sx * 7, az + sz * 7, y, 2.4); piso(ax + sx * 6.9, az + sz * 6.9, y, bx, bz, y, 2.4); const R = [Math.cos(ang), -Math.sin(ang)];
    { const h = new T.BoxGeometry(2.4, .14, 7.4); h.rotateX(Math.atan2(ya - y, 7)).rotateY(ang).translate(ax + sx * 3.5, (ya + y) / 2 - .07, az + sz * 3.5); const k = new Float32Array(h.attributes.position.count * 3).fill(.2); h.setAttribute('color', new T.BufferAttribute(k, 3)); h.deleteAttribute('uv'); L.push(h.toNonIndexed()); }
    for (let d = 7; d < l; d += 1) caja(L, ax + sx * (d + .5), y - .06, az + sz * (d + .5), 1.2, .05, .46, ang, (d * 7 | 0) % 3 ? tab : '#7a6448'); for (let d = 8; d <= l; d += 6.5) for (const w of [-1.25, 1.25]) { caja(L, ax + sx * d + R[0] * w, y - 1, az + sz * d + R[1] * w, .09, 1.7, .09, ang, hie); caja(L, ax + sx * d + R[0] * w, y - .3, az + sz * d + R[1] * w, .3, .24, .8, ang, '#2c5f86'); }
    const plazas = []; for (let d = 14; d < l - 2; d += 7.5) for (const w of [-1, 1]) plazas.push({ x: ax + sx * d + R[0] * w * 3.4, z: az + sz * d + R[1] * w * 3.4, yaw: ang });
    junta(L, matC(), 'muelle'); const M = { id, n, x: ax, z: az, ex: bx, ez: bz, ang, plazas, y }; muelles.push(M); return M;
  }

  // ---- pistas de tierra ----
  for (const [t, , p] of C.pistas) for (let i = 0; i + 3 < p.length; i += 2) { const s = [p[i], p[i + 1], p[i + 2], p[i + 3], t ? .75 : 1.7], a = Math.floor(Math.min(s[0], s[2]) / 60 - .15), b = Math.floor(Math.max(s[0], s[2]) / 60 + .15), c = Math.floor(Math.min(s[1], s[3]) / 60 - .15), d = Math.floor(Math.max(s[1], s[3]) / 60 + .15); for (let u1 = a; u1 <= b; u1++) for (let v = c; v <= d; v++) { const k = u1 * 4096 + v; if (!Q.has(k)) Q.set(k, []); Q.get(k).push(s); } }
  C.pista = (x, z) => { let m = 99; for (const [ax, az, bx, bz, w] of Q.get(Math.floor(x / 60) * 4096 + Math.floor(z / 60)) || []) { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(x - ax - dx * t, z - az - dz * t) - w); } return m; };

  // ---- el monte: pinos y encinas por celdas de 200 m, donde la foto dice que hay copa ----
  const monte = (() => {
    const celdas = new Map(), choca = new Set(), CE = 200, M = new T.Matrix4(), V = new T.Vector3(), Qt = new T.Quaternion(), S3 = new T.Vector3(), Y = new T.Vector3(0, 1, 0), c = new T.Color(); let bos = null, t = 0;
    const az = (a, b, k) => { const v = Math.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); }, copa = (x, z) => { const e = C.elev, i = Math.round((x - e.x0) / e.dx), j = Math.round((z - e.z0) / e.dz); return i < 0 || j < 0 || i >= e.nx || j >= e.nz ? 0 : C.copa[j * e.nx + i] / 255; };
    const especie = (f) => bos.especies.find(f), hoja = (d) => { for (const K of Object.values(g.ARB.kinds)) for (const p of K.parts) if (p.material.alphaTest > 0 && !p.material.nxA) { p.material.nxA = 1; if (K === g.ARB.kinds.pino) p.material.color.set('#a9a080'); p.material.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', 'vec2 nxU = vMapUv * vec2(textureSize(map, 0)); float nxLv = .5 * log2(max(dot(dFdx(nxU), dFdx(nxU)), dot(dFdy(nxU), dFdy(nxU))) + 1e-6); diffuseColor.a *= 1. + max(0., nxLv) * .42;\n#include <alphatest_fragment>'); }; p.material.customProgramCacheKey = () => 'nx-hoja'; p.material.needsUpdate = true; } return d; };
    function malla(e, L) { const m = new T.InstancedMesh(e.G, e.m, L.length); L.forEach(([a, k], i) => { m.setMatrixAt(i, a); if (e.color) m.setColorAt(i, k); }); m.computeBoundingSphere(); m.layers.disableAll(); m.matrixAutoUpdate = false; e.L.push(m); return m; }
    // bosquetes de pinos sueltos dentro del pueblo grande, donde no planta la rejilla: { clave, x, z, L: [[x, z], …] }
    const suelto = new Map();
    function planta(i, j, L) {
      const pi = [], en = [], tr = [], ts = [], dens = L ? L.length : op.directo ? 130 : 250;
      for (let k = 0; k < dens; k++) { const x = L ? L[k][0] : (i + az(i, j, k)) * CE, z = L ? L[k][1] : (j + az(j, i, k + .37)) * CE, d = L ? 1 : copa(x, z); if (!L && (Math.max(Math.abs(x), Math.abs(z)) < 1800 || az(i, k, j) > d * 1.5 - .12 || d < .12)) continue; const y = C.llano(x, z); if ((y < AG + 1.2 && (enLago(x, z) || enLago(x + 14, z) || enLago(x - 14, z) || enLago(x, z + 14) || enLago(x, z - 14))) || g.roadHitEx(x, z, 3) || C.pista(x, z) < 1.4 || api.tapa?.(x, z)) continue;
        const pino = az(k, i, j + 3) < (z < -1500 || d > .55 ? .82 : .3), s = pino ? 2.2 + az(k, j, 1) * 1.9 : 1.6 + az(k, j, 2) * 1.7, th = pino ? 4 + az(j, k, 3) * 4.2 : 1.5, r = az(k, 5, i) * 3, l = .82 + az(k, i, 7) * .3;
        tr.push([M.compose(V.set(x, y + th / 2, z), Qt.identity(), S3.set(1.15, th, 1.15)).clone(), null]); (pino ? pi : en).push([M.compose(V.set(x, pino ? y + th + .5 : y + th + s * .7, z), Qt.setFromAxisAngle(Y, r), S3.set(s, pino ? s : s * .82, s)).clone(), c.set(pino ? '#4e6b35' : '#5b6b3c').multiplyScalar(l).clone()]);
        ts.push({ x, y, z, k: pino ? 2 : 0, h: (th + s * (pino ? .9 : 1.7)) * 1.05, r, it: tr.length - 1, ic: (pino ? pi : en).length - 1 }); }
      const eP = especie((e) => e.G.type === 'SphereGeometry' && e.color && e.G.parameters.widthSegments === 9), eE = especie((e) => e.G.type === 'IcosahedronGeometry' && e.color), eT = especie((e) => e.G.type === 'CylinderGeometry' && Math.abs(e.G.parameters.radiusBottom - .26) < .001), q = { ts, m: [] };
      if (!ts.length || !eP || !eE || !eT) return q; const mP = pi.length && malla(eP, pi), mE = en.length && malla(eE, en), mT = malla(eT, tr); for (const [e, m] of [[eP, mP], [eE, mE], [eT, mT]]) if (m) q.m.push([e, m]);
      for (const a of ts) { a.tronco = { im: mT, i: a.it }; a.copa = { im: a.k === 2 ? mP : mE, i: a.ic }; g.TSP.push(a); } return q;
    }
    return { celdas, copa, usa(b) { bos = b; }, bosquete(x, z, L) { suelto.set(`${x / CE - .5},${z / CE - .5}`, L); }, quita(x, z, r) { for (const [k, q] of celdas) if (q.ts.some((a) => Math.hypot(a.x - x, a.z - z) < r)) borra(k, q); },
      antes(dt) { if (!bos?.especies || g.S.inside || (t -= dt) > 0) return; t = .12; hoja(); const p = g.cine ? g.camera.position : g.player, R = Math.min(1100, ({ minimo: 240, bajo: 420, medio: 900, alto: 1100, ultra: 1100 })[op.nivel] + 60); let mejor = null, md = 1e9;
        for (const [k, q] of celdas) { const [i, j] = k.split(',').map(Number), d = Math.hypot((i + .5) * CE - p.x, (j + .5) * CE - p.z); if (d > R + 420) borra(k, q); else if (d < 230 && !choca.has(k)) { choca.add(k); for (const a of q.ts) g.addCirc(a.x, a.z, .42, a.y + 6); } }
        for (let i = Math.floor((p.x - R) / CE); i <= (p.x + R) / CE; i++) for (let j = Math.floor((p.z - R) / CE); j <= (p.z + R) / CE; j++) { const x = (i + .5) * CE, z = (j + .5) * CE; if (celdas.has(i + ',' + j) || !(x > X0 && x < X1 && z > Z0 && z < Z1) || (x < 1800 && z > -1800)) continue; const d = Math.hypot(x - p.x, z - p.z); if (d < R + 100 && d < md) { md = d; mejor = [i, j]; } }
        for (const [k, L] of suelto) if (!celdas.has(k)) { const [i, j] = k.split(',').map(Number), d = Math.hypot((i + .5) * CE - p.x, (j + .5) * CE - p.z); if (d < R && d < md) { celdas.set(k, planta(i, j, L)); mejor = null; break; } }
        if (mejor) celdas.set(mejor[0] + ',' + mejor[1], planta(...mejor)); } };
    function borra(k, q) { if (q.ts.some((a) => a.near)) return; const S = new Set(q.ts); for (const [e, m] of q.m) { e.L.splice(e.L.indexOf(m), 1); m.dispose(); } if (S.size) { let w = 0; for (const a of g.TSP) if (!S.has(a)) g.TSP[w++] = a; g.TSP.length = w; } celdas.delete(k); }
  })();

  function mapa() { const M = g.mapa, x = M?.img?.getContext?.('2d'); if (!x) return; const X = (a) => (a - M.bounds.ox) * M.MS, Z = (a) => (a - M.bounds.oz) * M.MS; x.save(); x.globalCompositeOperation = 'destination-over'; x.lineCap = 'round'; for (const [t, , p] of C.pistas) { x.strokeStyle = t ? 'rgba(196,164,112,.3)' : 'rgba(214,176,112,.55)'; x.lineWidth = t ? .7 : 1.2; x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo(X(p[i]), Z(p[i + 1])); x.stroke(); } x.restore(); }
  const api = {
    on: true, tapa: null, losas, piso, hondo, enLago, nivel: AG, muelles, caja, junta, matC, C,
    prepara() {
      if (listo) return true; const o = g.scene.children.find((q) => q.geometry?.parameters?.width === LADO && q.geometry.type === 'PlaneGeometry' && q.geometry.attributes.color); if (!o) return false; mat = o.material; s = LADO / o.geometry.parameters.widthSegments; tierra = new T.Group(); tierra.name = 'comarca'; g.scene.add(tierra);
      haceAgua(); presa(); muelle(6720, -880, 'muro', 'Embarcadero de El Muro'); muelle(4470, -2160, 'nautico', 'Club náutico de San Ramón'); muelle(1546, -4880, 'nueva', 'Playa de la Virgen de la Nueva'); muelle(6050, -2950, 'norte', 'Cala del Yelmo'); muelle(7180, -2500, 'cofio', 'Boca del Cofio'); mapa(); listo = true; return true;
    },
    monte, antes(dt) { if (!this.prepara()) return; monte.antes(dt); agua.userData.u.tAg.value += dt; const p = g.cine ? g.camera.position : g.player.car ?? g.player; if (!g.S.inside && (espera -= dt) <= 0) { let q = 0, d; do d = suelo(p); while (d < 350 && ++q < 9); espera = d < 1e9 ? 0 : .3; } },
  };
  return api;
}
