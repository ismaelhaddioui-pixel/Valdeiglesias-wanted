// Lo que llena una calle: bordillos de granito, farolas de forja, papeleras, bancos, maceteros, bolardos, tapas de registro,
// bajantes, cables por la fachada, contadores y antenas. Todo va en piezas instanciadas y solo se dibuja lo que hay cerca.
import { piezasAjuar, colocaAjuar } from './ajuar.js';
const T = window.THREE, CEL = 32;
const az = (x, z, k) => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };

function une(L) { // junta piezas [geometría, color] en una
  const g = L.map(([q, c]) => { q = q.index ? q.toNonIndexed() : q; const n = q.attributes.position.count, a = new Float32Array(n * 3), k = new T.Color(c); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); q.setAttribute('color', new T.BufferAttribute(a, 3)); return q; }), n = g.reduce((s, q) => s + q.attributes.position.count, 0), o = new T.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) { const a = new Float32Array(n * 3); let i = 0; for (const q of g) { a.set(q.attributes[k].array, i); i += q.attributes[k].array.length; } o.setAttribute(k, new T.BufferAttribute(a, 3)); } return o;
}
const caja = (a, b, c, x = 0, y = 0, z = 0) => new T.BoxGeometry(a, b, c).translate(x, y, z), tubo = (r1, r2, h, y = 0, n = 8, x = 0, z = 0) => new T.CylinderGeometry(r1, r2, h, n).translate(x, y + h / 2, z), torno = (P, n = 10) => new T.LatheGeometry(P.map(([r, y]) => new T.Vector2(r, y)), n);
const HIERRO = '#1d2422';
function piezas() {
  // farola: el brazo sale hacia +z y la luz cuelga a 85 cm, justo donde el juego pone el resplandor
  const arco = []; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI, b = (i + 1) / 6 * Math.PI, r = .42, p = [Math.sin((a + b) / 2) * .16, .425 - Math.cos((a + b) / 2) * r]; const q = caja(.045, .05, Math.hypot(Math.sin(b) * .3 - Math.sin(a) * .3, r * (Math.cos(a) - Math.cos(b))) + .03); q.rotateX(-Math.atan2(Math.sin(b) * .3 - Math.sin(a) * .3, r * (Math.cos(a) - Math.cos(b)))); q.translate(0, 4.28 + p[0] * 1.8, p[1]); arco.push([q, HIERRO]); }
  const farola = une([[torno([[.19, 0], [.19, .1], [.15, .16], [.14, .5], [.17, .56], [.1, .66], [.075, .8], [.06, 2.5], [.085, 2.56], [.055, 2.64], [.045, 4.2], [.07, 4.26], [.035, 4.36], [.05, 4.42], [0, 4.52]]), HIERRO], ...arco, [caja(.03, .3, .03, 0, 4.12, .3).rotateX(0), HIERRO], [torno([[0, 4.36], [.05, 4.32], [.07, 4.26], [.21, 4.14], [.22, 4.1], [0, 4.1]], 6).translate(0, 0, .85), HIERRO], [torno([[.12, 3.64], [.05, 3.58], [0, 3.52]], 6).translate(0, 0, .85), HIERRO], ...[0, 1, 2, 3, 4, 5].map((i) => { const a = i / 6 * 6.283; return [caja(.014, .47, .014).rotateX(0).translate(Math.sin(a) * .165, 3.87, .85 + Math.cos(a) * .165), HIERRO]; })]);
  const cristal = torno([[.115, 3.65], [.19, 4.1]], 6).translate(0, 0, .85);
  const papelera = une([[tubo(.035, .035, 1.05), HIERRO], [torno([[.0, .42], [.16, .42], [.2, .95], [.215, .97], [.19, .95], [.15, .5], [0, .5]], 12).translate(0, 0, .22), '#2f4a3a'], [caja(.06, .05, .1, 0, .9, .05), HIERRO]]);
  const L = []; for (let i = 0; i < 4; i++) L.push([caja(1.75, .035, .09, 0, .45, -.16 + i * .11), '#6b4526']); for (let i = 0; i < 3; i++) L.push([caja(1.75, .09, .03, 0, .6 + i * .12, -.24 - i * .025), '#6b4526']); for (const x of [-.72, .72]) L.push([caja(.05, .44, .05, x, .22, .15), HIERRO], [caja(.05, .9, .05, x, .45, -.22), HIERRO], [caja(.05, .05, .42, x, .42, -.02), HIERRO], [caja(.05, .04, .38, x, .66, 0), HIERRO], [caja(.05, .24, .04, x, .55, .17), HIERRO]);
  const hojas = []; for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .06 + .17 * az(i, 1, 1), y = .62 + .3 * az(i, 2, 1), h = new T.PlaneGeometry(.17, .13); h.rotateX(-.9 + az(i, 3, 1)); h.rotateY(a); h.translate(Math.cos(a) * r, y, Math.sin(a) * r); hojas.push([h, i % 6 === 0 ? '#c0392b' : i % 3 ? '#3f6b2a' : '#55813a']); }
  return {
    ...piezasAjuar({ une, caja, tubo, torno }),
    bordillo: { g: une([[caja(1, .2, .17, 0, -.1, 0), '#c9c2b6']]), max: 1500, r: 78, sombra: false },
    farola: { g: farola, max: 90, r: 150 }, cristal: { g: cristal, max: 90, r: 150, sombra: false, luz: true },
    papelera: { g: papelera, max: 60, r: 60 }, banco: { g: une(L), max: 50, r: 75 },
    macetero: { g: une([[torno([[0, 0], [.2, 0], [.3, .5], [.34, .52], [.34, .6], [.28, .6], [.26, .55], [0, .55]], 12), '#8f887a'], ...hojas]), max: 60, r: 70, doble: true },
    bolardo: { g: une([[torno([[.075, 0], [.075, .08], [.05, .12], [.045, .66], [.065, .7], [.045, .74], [.06, .8], [.035, .88], [0, .9]], 9), HIERRO]]), max: 220, r: 65 },
    tapa: { g: une([[tubo(.33, .33, .014, 0, 18), '#3a3a3c'], [tubo(.27, .27, .02, 0, 18), '#2a2a2c']]), max: 50, r: 50, sombra: false },
    bajante: { g: une([[tubo(.045, .045, 1, 0, 6), '#8d9296']]), max: 260, r: 85, sombra: false },
    cable: { g: une([[caja(1, .022, .022), '#17181a']]), max: 900, r: 60, sombra: false },
    contador: { g: une([[caja(.42, .56, .07), '#d9d8d2'], [caja(.36, .5, .02, 0, 0, .04), '#c4c3bc'], [caja(.03, .05, .02, .14, 0, .055), '#444444']]), max: 120, r: 45, sombra: false },
    antena: { g: une([[caja(.025, 1.7, .025, 0, .85), '#9a9da0'], [caja(.02, .02, 1.05, 0, 1.6), '#9a9da0'], ...[0, 1, 2, 3, 4, 5].map((i) => [caja(.62 - i * .05, .014, .014, 0, 1.6, -.48 + i * .19), '#b4b7ba'])]), max: 160, r: 130, sombra: false },
  };
}

export function creaDetalle(g, op, tejados) {
  const Y = new T.Vector3(0, 1, 0), M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), E = new T.Vector3(), X = new T.Vector3(), Z = new T.Vector3(), U = new T.Vector3(), tipos = piezas(), grupo = new T.Group(); grupo.visible = false;
  let ajuar = null, paso = 0, i = 0, casas = null, hecho = false, cx = 1e9, cz = 1e9, viejas = null, nv = ''; const grid = new Map();
  for (const k in tipos) tipos[k].c = new Map();
  const mete = (k, x, z) => { const q = Math.floor(x / CEL) + ',' + Math.floor(z / CEL), c = tipos[k].c; let L = c.get(q); if (!L) c.set(q, L = []); for (let j = 0; j < 16; j++) L.push(M.elements[j]); };
  const pon = (k, x, y, z, giro = 0, sx = 1, sy = 1, sz = 1) => { M.compose(P.set(x, y, z), Q.setFromAxisAngle(Y, giro), E.set(sx, sy, sz)); mete(k, x, z); };
  const barra = (k, a, b) => { X.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = X.length(); if (l < .05) return; X.divideScalar(l); Z.crossVectors(X, Y).normalize(); U.crossVectors(Z, X); M.makeBasis(X.multiplyScalar(l), U, Z); M.setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); mete(k, (a[0] + b[0]) / 2, (a[2] + b[2]) / 2); };
  pon.eje = (k, c, d, arriba, sx) => { Z.crossVectors(d, arriba).normalize(); U.crossVectors(Z, d); X.copy(d).multiplyScalar(sx); M.makeBasis(X, U, Z); M.setPosition(c); mete(k, c.x, c.z); };
  const dentro = (b, x, z) => { if (!b.real) return Math.abs((x - b.x) * b.c + (z - b.z) * b.s) < b.hw && Math.abs(-(x - b.x) * b.s + (z - b.z) * b.c) < b.hd; const R = b.real; let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [a, q] = R[i], [d, e] = R[j]; if ((q > z) !== (e > z) && x < (d - a) * (z - q) / (e - q) + a) c = !c; } return c; };
  const casaEn = (x, z, no) => (grid.get(Math.floor(x / CEL) + ',' + Math.floor(z / CEL)) || []).some((b) => b !== no && dentro(b, x, z));
  function calle(s) {
    if (!s.drive) return; const cen = Math.hypot(s.ax - casas.x, s.az - casas.z); if (cen > 1050 || s.type === 'trunk') return; const w = s.w / 2, en = (t, l) => [s.ax + s.dx * t - s.dz * l, s.az + s.dz * t + s.dx * l];
    for (const l of [1, -1]) { const n = Math.max(1, Math.round(s.len / 2.6)); let a = null; for (let k = 0; k <= n; k++) { const [x, z] = en(s.len * k / n, l * (w + .085)), b = [x, g.hgt(x, z) + .43, z]; if (a) { const mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2; if (!g.roadHitEx(mx, mz, -.02, s) && !g.roadHitEx(a[0], a[2], -.35, s) && !g.roadHitEx(b[0], b[2], -.35, s)) barra('bordillo', a, b); } a = b; } }
    if (s.len > 24) for (let t = 9 + az(s.ax, s.az, 5) * 12; t < s.len - 6; t += 34) { const [x, z] = en(t, (az(t, s.az, 1) - .5) * w); pon('tapa', x, g.hgt(x, z) + .3, z); }
    if (cen > 620 || s.type === 'service') return; const giro = Math.atan2(-s.dz, s.dx);
    for (let t = 6 + az(s.ax, s.az, 7) * 6, k = 0; t < s.len - 5; t += 11, k++) { const l = az(s.ax + k, s.az, 8) < .5 ? 1 : -1, q = az(s.ax, s.az + k, 9), [x, z] = en(t, l * (w + 1.45)), y = g.hgt(x, z) + .22; if (g.roadHitEx(x, z, .8, s) || casaEn(x + .5, z) || casaEn(x - .5, z) || casaEn(x, z + .5) || casaEn(x, z - .5) || g.lampPie.some((p) => Math.hypot(p[0] - x, p[2] - z) < 1.6) || g.DOORS.some((p) => Math.hypot(p.x - x, p.z - z) < 3)) continue; const mira = l > 0 ? giro + Math.PI : giro;
      if (q < .2) { pon('papelera', x, y, z, mira); g.addCirc(x, z, .22, y + 1); } else if (q < .34) { pon('banco', x, y, z, mira); for (const e of [-.6, 0, .6]) g.addCirc(x + s.dx * e, z + s.dz * e, .28, y + .5); } else if (q < .5) { pon('macetero', x, y, z, az(x, z, 1) * 6); g.addCirc(x, z, .32, y + .6); }
      else if (q < .64 && cen < 330) for (let e = -2; e <= 2; e++) { const [bx, bz] = en(t + e * 1.5, l * (w + .32)); if (g.roadHitEx(bx, bz, .1, s)) continue; pon('bolardo', bx, g.hgt(bx, bz) + .24, bz); g.addCirc(bx, bz, .09, y + .9); } }
  }
  function casa(b) {
    if (Math.hypot(b.x - casas.x, b.z - casas.z) > 900 || !b.fl || b.top === undefined || (b.hw === .65 && b.hd === .5)) return; const R = b.real || [[-b.hw, -b.hd], [b.hw, -b.hd], [b.hw, b.hd], [-b.hw, b.hd]].map(([u, v]) => [b.x + u * b.c - v * b.s, b.z + u * b.s + v * b.c]);
    const suelo = g.footMinMax(b.x, b.z, b.hw, b.hd, b.c, b.s)[1], alto = suelo + b.fl * 3.45 + .35; let vista = false;
    for (let k = 0; k < R.length; k++) {
      const A = R[k], B = R[(k + 1) % R.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 3) continue; const ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L; let nx = uz, nz = -ux; const mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2; if (dentro(b, mx + nx * .3, mz + nz * .3)) { nx = -nx; nz = -nz; }
      if (casaEn(mx + nx * 1.3, mz + nz * 1.3, b) || !g.roadHitEx(mx + nx * 3, mz + nz * 3, 2.2)) continue; vista = true; const en = (t, o) => [A[0] + ux * t + nx * o, A[1] + uz * t + nz * o], giro = Math.atan2(nx, nz);
      const Z0 = R[(k + R.length - 1) % R.length], esquina = Math.abs((A[0] - Z0[0]) * uz - (A[1] - Z0[1]) * ux) > .5 * Math.hypot(A[0] - Z0[0], A[1] - Z0[1]), tienda = R.some((u, j) => { const v = R[(j + 1) % R.length]; return Math.hypot(v[0] - u[0], v[1] - u[1]) > 3 && g.shopWall(b, [u[0], 0, u[1]], [v[0], 0, v[1]]); }), puerta = tienda || g.DOORS.some((q) => Math.hypot(q.x - A[0], q.z - A[1]) < 4.5);
      if (esquina && !puerta && az(b.x, k, 1) < .7) { const [x, z] = en(.28, .1), y0 = g.hgt(x, z) + .15; pon('bajante', x, y0, z, 0, 1, alto - y0 - .1, 1); }
      if (az(b.z, k, 2) < .4 && L > 4 && !g.shopWall(b, [A[0], 0, A[1]], [B[0], 0, B[1]])) { const [x, z] = en(L - .55, .04); pon('contador', x, Math.max(suelo, g.hgt(x, z)) + 1.35, z, giro); }
      if (az(b.x, k, 31) < .45 && L > 3.4) for (let t = .9; t < L - .7; t += 1.5 + az(t, b.x, 32)) if (az(t, b.z, 33) < .4 && !puerta) { const [x, z] = en(t, .15); pon('tiesto', x, Math.max(suelo, g.hgt(x, z)) + 1.7 + az(t, b.x, 34) * .5, z, giro); }
      if (b.fl >= 2 && L > 4 && az(b.z, k, 35) < .16) { const [x, z] = en(L * (.3 + .4 * az(b.x, k, 36)), .48); pon('tendal', x, suelo + 4.5, z, giro); }
      if (b.fl >= 2) for (const [dy, o, q] of [[3.36, .06, .85], [3.43, .06, .5]]) if (az(b.x, k + dy, 3) < q) { const n = Math.max(1, Math.round(L / 2.6)); let a = null; for (let j = 0; j <= n * 2; j++) { const [x, z] = en(L * j / n / 2, o), c = [x, suelo + dy - (j % 2 ? .05 : 0), z]; if (a) barra('cable', a, c); a = c; } }
    }
    if (vista && az(b.x, b.z, 9) < .5) pon('antena', b.x, alto + (b.real ? .9 : 1), b.z, az(b.x, b.z, 4) * 6.28);
  }
  function prepara(ms) {
    if (hecho) return true; if (!g.blds || !g.lampPie || !tejados.n.listo) return false; const t0 = performance.now();
    if (!casas) { casas = { x: (g.POI.castillo.x + g.POI.iglesia.x) / 2, z: (g.POI.castillo.z + g.POI.iglesia.z) / 2 }; for (const b of g.blds) { const r = Math.hypot(b.hw, b.hd); for (let u = Math.floor((b.x - r) / CEL); u <= (b.x + r) / CEL; u++) for (let v = Math.floor((b.z - r) / CEL); v <= (b.z + r) / CEL; v++) { const k = u + ',' + v; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b); } } for (const [x, y, z, nx, nz] of g.lampPie) { const a = Math.atan2(-nx, -nz); pon('farola', x, y, z, a); pon('cristal', x, y, z, a); } }
    for (const [lista, f] of [[g.segs, calle], [g.blds, casa]]) { if (paso === (f === calle ? 0 : 1)) { while (i < lista.length) { f(lista[i++]); if (performance.now() - t0 > ms) return false; } i = 0; paso++; } }
    if (!g.firme) return false;
    ajuar = colocaAjuar(g, { pon, casaEn, az, grande: !op.recorta });
    for (const k in tipos) { const t = tipos[k]; for (const [q, L] of t.c) t.c.set(q, new Float32Array(L)); const mat = t.luz ? new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide }) : new T.MeshLambertMaterial({ vertexColors: true, side: t.doble ? T.DoubleSide : T.FrontSide }); t.m = new T.InstancedMesh(t.g, mat, t.max); t.m.count = 0; t.m.frustumCulled = false; t.m.castShadow = t.sombra !== false; t.m.receiveShadow = !t.luz; t.m.raycast = () => {}; grupo.add(t.m); }
    viejas = g.scene.children.filter((o) => o.userData.nx === 'farola'); g.scene.add(grupo); return hecho = true;
  }
  const cerca = (x, z, r, f) => { for (let u = Math.floor((x - r) / CEL); u <= Math.floor((x + r) / CEL); u++) for (let v = Math.floor((z - r) / CEL); v <= Math.floor((z + r) / CEL); v++) for (const k in tipos) { if (tipos[k].fijo) continue; const L = tipos[k].c.get(u + ',' + v); if (L?.subarray) for (let j = 0; j < L.length; j += 16) if (L[j + 15] && Math.hypot(L[j + 12] - x, L[j + 14] - z) < r) f(k, L, j, L[j + 12], L[j + 14]); } };
  for (const k of ['bordillo', 'cristal', 'tapa', 'bajante', 'cable', 'contador', 'antena']) tipos[k].fijo = true;
  return { grupo, prepara, tipos, /** Recorre los muebles a menos de r metros: f(tipo, matrices, posición en la lista, x, z). */ cerca,
    /** El de ese tipo que está ahí: [matrices, posición]. */
    busca(k, x, z, r) { const L = tipos[k].c.get(Math.floor(x / CEL) + ',' + Math.floor(z / CEL)); if (L) for (let j = 0; j < L.length; j += 16) if (L[j + 15] && Math.hypot(L[j + 12] - x, L[j + 14] - z) < r) return [L, j]; return null; },
    refresca() { cx = 1e9; }, get ajuar() { return ajuar; }, get n() { return Object.fromEntries(Object.entries(tipos).map(([k, t]) => [k, t.m?.count])); },
    antes(cam, noche) {
      if (!hecho && !prepara(5)) return; grupo.visible = op.pueblo && !g.S.inside; for (const o of viejas) if (grupo.visible) { o.userData.nxV = o.visible; o.visible = false; } if (!grupo.visible) return;
      tipos.cristal.m.material.color.setRGB(.75 + noche * 5, .72 + noche * 3.2, .62 + noche * 1.3); const x = cam.position.x, z = cam.position.z; if (Math.hypot(x - cx, z - cz) < 7 && nv === op.nivel + op.vista) return; cx = x; cz = z; nv = op.nivel + op.vista; const kr = (op.directo ? .42 : op.nivel === 'bajo' ? .55 : op.nivel === 'medio' ? .75 : 1) * op.vista;
      for (const k in tipos) { if (op.directo && /cable|contador|tapa|bajante/.test(k)) { tipos[k].m.count = 0; continue; } const t = tipos[k], r = t.r * kr, e = Math.ceil(r / CEL), u = Math.floor(x / CEL), v = Math.floor(z / CEL), A = t.m.instanceMatrix.array, L = []; let n = 0; for (let a = -e; a <= e; a++) for (let b = -e; b <= e; b++) { const q = t.c.get((u + a) + ',' + (v + b)); if (!q) continue; const d = Math.hypot((u + a + .5) * CEL - x, (v + b + .5) * CEL - z); if (d < r + CEL * .7) L.push([d, q]); } L.sort((p, q) => p[0] - q[0]); for (const [, q] of L) { const c = Math.min(q.length / 16, t.max - n); if (c <= 0) break; A.set(c * 16 < q.length ? q.subarray(0, c * 16) : q, n * 16); n += c; } t.m.count = n; t.m.instanceMatrix.needsUpdate = true; }
    },
    despues() { if (viejas && grupo.visible) for (const o of viejas) o.visible = o.userData.nxV; grupo.visible = false; } };
}
