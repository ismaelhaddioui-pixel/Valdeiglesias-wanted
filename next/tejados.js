// Tejados de verdad: el juego cubre las casas del Catastro con una tapa plana. Aquí se les pone un tejado a dos aguas con
// alero, solo a las que en la ortofoto oficial son de teja; naves y azoteas se quedan planas.
import { foto } from './foto.js';
const T = window.THREE;

/** Se queda con la parte del polígono (puntos [x, z] en ejes de la casa) donde `lado * z >= 0`. */
export function mitad(P, lado) {
  const s = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], u = a[1] * lado, v = b[1] * lado; if (u >= 0) s.push(a); if ((u > 0 && v < 0) || (u < 0 && v > 0)) { const t = u / (u - v); s.push([a[0] + (b[0] - a[0]) * t, 0]); } } return s;
}
/** Agranda el polígono `d` metros hacia fuera (el alero), sin que las puntas muy agudas se disparen. */
export function agranda(P, d) {
  let ar = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; ar += a[0] * b[1] - b[0] * a[1]; } const g = ar > 0 ? 1 : -1, n = P.length;
  const N = P.map((a, i) => { const b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l * g, -(b[0] - a[0]) / l * g]; });
  return P.map((a, i) => { const u = N[(i + n - 1) % n], v = N[i], x = u[0] + v[0], z = u[1] + v[1], q = Math.max(.7, x * x + z * z) / 2; return [a[0] + x / q * d, a[1] + z / q * d]; });
}
/** Ejes de la casa: la cumbrera va a lo largo del lado más largo del polígono. */
export function ejes(P) {
  let m = 0, c = 1, s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > m) { m = l; c = (b[0] - a[0]) / l; s = (b[1] - a[1]) / l; } }
  const caja = (c, s) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of P) { const u = x * c + z * s, v = -x * s + z * c; x0 = Math.min(x0, u); x1 = Math.max(x1, u); z0 = Math.min(z0, v); z1 = Math.max(z1, v); } return { c, s, x0, x1, z0, z1 }; };
  const e = caja(c, s); return e.x1 - e.x0 >= e.z1 - e.z0 ? e : caja(-s, c);
}
const CEL = 110;

export function creaTejados(g, op, pueblo) {
  let F = null, hecho = false, L = null, i = 0, casas = 0; const celdas = new Map(), grupo = new T.Group(); grupo.visible = false; let mPared = null;
  foto().then((f) => { F = f; });
  const nueva = () => ({ p: [], c: [], uv: [] });
  const cel = (x, z) => { const k = Math.floor(x / CEL) + ',' + Math.floor(z / CEL); let q = celdas.get(k); if (!q) celdas.set(k, q = { x: (Math.floor(x / CEL) + .5) * CEL, z: (Math.floor(z / CEL) + .5) * CEL, teja: nueva(), pared: nueva(), ms: [] }); return q; };
  function tri(G, a, b, c, col, arriba) { // orienta la cara: hacia arriba, hacia abajo o como venga (null)
    const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); if (arriba !== null && (ny > 0) !== arriba) [b, c] = [c, b]; for (const v of [a, b, c]) { G.p.push(v[0], v[1], v[2]); G.c.push(col[0], col[1], col[2]); G.uv.push(0, 0); } }
  function casa(b) {
    const R = b.real; if (R.length < 3 || b.fl > 5) return; const e = ejes(R), fondo = e.z1 - e.z0, zc = (e.z0 + e.z1) / 2; if (fondo < 2.6 || fondo > 19) return;
    let ar = 0; for (let k = 0; k < R.length; k++) { const a = R[k], d = R[(k + 1) % R.length]; ar += a[0] * d[1] - d[0] * a[1]; } if (Math.abs(ar) / 2 < (e.x1 - e.x0) * fondo * .52) return; // plantas en L muy abiertas: dos aguas quedaría raro
    let rojo = 0, n = 0; for (let k = 0; k < 16; k++) { const u = e.x0 + (e.x1 - e.x0) * (.2 + .2 * (k & 3)), v = e.z0 + fondo * (.2 + .2 * (k >> 2)), o = F.en(u * e.c - v * e.s, u * e.s + v * e.c); if (o < 0) continue; n++; if (F.px[o] > F.px[o + 2] * 1.13) rojo++; }
    if (n && rojo < n * .45) return;
    const top = b.top, al = .42, H = Math.min(3.1, fondo / 2 * .4), pend = H / (fondo / 2), q = cel(b.x, b.z), lp = R.map(([x, z]) => [x * e.c + z * e.s, -x * e.s + z * e.c - zc]), P = agranda(lp, al);
    const alto = (v) => top + .1 + H - Math.abs(v) * pend, W = (u, v, y) => [u * e.c - (v + zc) * e.s, y, u * e.s + (v + zc) * e.c], t = .93 + (Math.abs(Math.sin(b.x * 7.3 + b.z * 3.1)) * .14), blanco = [t, t, t], bajo = [.23, .15, .1], canto = [.3, .13, .075];
    for (const l of [1, -1]) { const M = mitad(P, l); if (M.length < 3) continue; const ix = T.ShapeUtils.triangulateShape(M.map(([x, z]) => new T.Vector2(x, z)), []);
      for (const [i0, i1, i2] of ix) { const V = [M[i0], M[i1], M[i2]]; tri(q.teja, ...V.map(([x, z]) => W(x, z, alto(z))), blanco, true); tri(q.pared, ...V.map(([x, z]) => W(x, z, alto(z) - .13)), bajo, false); } }
    const parte = (A, f) => { for (let k = 0; k < A.length; k++) { const a = A[k], d = A[(k + 1) % A.length]; if (a[1] * d[1] < 0) { const s = a[1] / (a[1] - d[1]), m = [a[0] + (d[0] - a[0]) * s, 0]; f(a, m); f(m, d); } else f(a, d); } };
    const cara = (G, a, d, ya, yd, za, zd, col) => { const A = W(a[0], a[1], ya), B = W(d[0], d[1], yd), C = W(d[0], d[1], zd), D = W(a[0], a[1], za); for (const [x, y, z] of [[A, B, C], [A, C, D], [B, A, C], [C, A, D]]) tri(G, x, y, z, col, null); };
    parte(P, (a, d) => cara(q.pared, a, d, alto(a[1]) - .14, alto(d[1]) - .14, alto(a[1]) + .02, alto(d[1]) + .02, canto)); // canto del alero
    const k = b.type === 'granito' ? [.45, .4, .33] : b.type === 'ladrillo' ? [.42, .13, .06] : b.type === 'ocre' ? [.72, .52, .26] : [.88, .85, .78], ti = b.tint ? [b.tint.r, b.tint.g, b.tint.b] : [1, 1, 1], cp = k.map((x, j) => Math.min(.92, x * ti[j]));
    parte(lp, (a, d) => { if (alto(a[1]) > top + .16 || alto(d[1]) > top + .16) cara(q.pared, a, d, top - .02, top - .02, alto(a[1]) - .1, alto(d[1]) - .1, cp); }); // hastial
    if (Math.sin(b.x * 3.7 + b.z * 9.1) > -.1) { const u = e.x0 + (e.x1 - e.x0) * (.25 + .5 * Math.abs(Math.sin(b.x + b.z))), v = fondo * .16, y0 = alto(v) - .5, y1 = alto(0) + .75; if (dentro(lp, u, v)) { caja(q.pared, W, u, v, .3, .38, y0, y1, cp); caja(q.pared, W, u, v, .38, .46, y1, y1 + .1, canto); } }
    casas++;
  }
  function caja(G, W, u, v, a, b, y0, y1, col) { const E = [[u - a, v - b], [u + a, v - b], [u + a, v + b], [u - a, v + b]]; for (let k = 0; k < 4; k++) { const p = E[k], q = E[(k + 1) % 4], A = W(p[0], p[1], y0), B = W(q[0], q[1], y0), C = W(q[0], q[1], y1), D = W(p[0], p[1], y1); tri(G, A, C, B, col, null); tri(G, A, D, C, col, null); } const t = E.map(([x, z]) => W(x, z, y1)); tri(G, t[0], t[1], t[2], col, true); tri(G, t[0], t[2], t[3], col, true); }
  const dentro = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };
  function malla(G, mat, sombra) { const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(G.p, 3)); o.setAttribute('color', new T.Float32BufferAttribute(G.c, 3)); o.setAttribute('uv', new T.Float32BufferAttribute(G.uv, 2)); o.computeVertexNormals(); const m = new T.Mesh(o, mat); m.castShadow = sombra; m.receiveShadow = true; m.raycast = () => {}; grupo.add(m); return m; }
  return { grupo, get n() { return { casas, celdas: celdas.size, listo: hecho }; },
    /** Trabaja a ratos (ms) para no dar tirones; true cuando ha terminado. */
    prepara(ms) {
      if (hecho) return true; if (!F || !pueblo.mTeja || !g.blds) return false; L ??= g.blds.filter((b) => b.real); const t0 = performance.now(); while (i < L.length) { casa(L[i++]); if (performance.now() - t0 > ms) return false; }
      mPared = pueblo.liso(); for (const q of celdas.values()) { if (q.teja.p.length) q.ms.push(malla(q.teja, pueblo.mTeja, true)); if (q.pared.p.length) q.ms.push(malla(q.pared, mPared, true)); q.teja = q.pared = null; } g.scene.add(grupo); L = null; return hecho = true;
    },
    antes(cam) { if (!hecho && !this.prepara(5)) return; grupo.visible = op.pueblo && !g.S.inside; if (!grupo.visible) return; const lim = op.directo ? 220 : op.nivel === 'bajo' ? 330 : op.nivel === 'medio' ? 700 : 1400; for (const q of celdas.values()) { const v = Math.hypot(q.x - cam.position.x, q.z - cam.position.z) < lim; for (const m of q.ms) m.visible = v; } },
    despues() { grupo.visible = false; } };
}
