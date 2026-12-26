// Taller de piezas: cajas, tubos, bolas y cascos por secciones que acaban en una sola malla con color por vértice. Lo usan las
// lanchas, el tren, la mansión, las armas y los sitios nuevos: una orden de dibujo por objeto, sin archivos que descargar.
const T = globalThis.window?.THREE;
const E = T && new T.Euler(), Q = T && new T.Quaternion(), M = T && new T.Matrix4(), P = T && new T.Vector3(), S = T && new T.Vector3(1, 1, 1);
export class Molde {
  constructor() { this.L = []; this.origen = null; }
  /** Todo lo que se ponga después va movido y girado con esta base (o null para quitarla). */
  base(x, y, z, ry = 0) { this.origen = x === null ? null : new T.Matrix4().makeRotationY(ry).setPosition(x, y, z); return this; }
  pon(G, color, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    let q = G.index ? G.toNonIndexed() : G; q.applyMatrix4(M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(1, 1, 1))); if (this.origen) q.applyMatrix4(this.origen);
    if (color) { const n = q.attributes.position.count, a = new Float32Array(n * 3), c = new T.Color(color); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); q.setAttribute('color', new T.BufferAttribute(a, 3)); } this.L.push(q); return this;
  }
  /** Caja: centro abajo (y es la base), medidas completas. */
  caja(x, y, z, w, h, d, color, ry = 0, rx = 0, rz = 0) { return this.pon(new T.BoxGeometry(w, h, d).translate(0, h / 2, 0), color, x, y, z, ry, rx, rz); }
  /** Tubo de pie desde (x, y, z); con giros se tumba. */
  tubo(x, y, z, r1, r2, h, color, ry = 0, rx = 0, rz = 0, n = 10) { return this.pon(new T.CylinderGeometry(r2, r1, h, n).translate(0, h / 2, 0), color, x, y, z, ry, rx, rz); }
  bola(x, y, z, r, color, sy = 1, n = 10) { return this.pon(new T.SphereGeometry(r, n, Math.max(5, n * .7 | 0)).scale(1, sy, 1), color, x, y, z); }
  /** Barra redonda de un punto a otro. */
  barra(a, b, r, color, n = 6) { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), G = new T.CylinderGeometry(r, r, l, n).translate(0, l / 2, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); return this.pon(G, color, ...a); }
  /** Casco por secciones: secs = [{ z, p: [[x, y], …] }], de la quilla hacia fuera; se hace el espejo. colores: uno por franja. */
  casco(secs, colores) {
    const k = secs[0].p.length, m = secs.length; for (let f = 0; f < k - 1; f++) for (const s of [1, -1]) { const p = [], ix = []; for (const q of secs) for (const j of [f, f + 1]) p.push(q.p[j][0] * s, q.p[j][1], q.z);
      for (let i = 0; i < m - 1; i++) { const a = i * 2; if (s > 0) ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); else ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setIndex(ix); G.computeVertexNormals(); this.pon(G, colores[f]); }
    return this;
  }
  /** Una sola malla. uv: metros que mide la textura (coordenadas por la cara dominante). */
  hecho(uv = 0) {
    const n = this.L.reduce((a, q) => a + q.attributes.position.count, 0), G = new T.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const A = new Float32Array(n * 3); let o = 0; for (const q of this.L) { A.set(q.attributes[k].array, o); o += q.attributes[k].array.length; } G.setAttribute(k, new T.BufferAttribute(A, 3)); }
    if (uv) { const p = G.attributes.position.array, q = G.attributes.normal.array, U = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const a = Math.abs(q[i * 3]), b = Math.abs(q[i * 3 + 1]), c = Math.abs(q[i * 3 + 2]); U.set(b >= a && b >= c ? [p[i * 3] / uv, p[i * 3 + 2] / uv] : a > c ? [p[i * 3 + 2] / uv, p[i * 3 + 1] / uv] : [p[i * 3] / uv, p[i * 3 + 1] / uv], i * 2); } G.setAttribute('uv', new T.BufferAttribute(U, 2)); }
    for (const q of this.L) q.dispose(); this.L = []; G.computeBoundingSphere(); G.computeBoundingBox(); return G;
  }
}
/** Texturas escaneadas del juego (Poly Haven, CC0) listas para repetir. */
const tx = new Map();
export function textura(n) { let t = tx.get(n); if (!t) { t = new T.TextureLoader().load(`tex/${n}.webp`); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; tx.set(n, t); } return t; }
const mt = new Map();
/** Media lineal de cada foto: se divide por ella para que el color por vértice sea el que se ve y la foto ponga solo el grano. */
const MEDIA = { acera: [.176, .136, .085], asfalto: [.112, .11, .098], empedrado: [.2, .186, .151], granito: [.225, .193, .158], hierba: [.081, .049, .022], ladrillo: [.195, .092, .046], revoco: [.277, .227, .157], tejado: [.31, .087, .027], tierra: [.238, .201, .148] };
/** Material mate con foto escaneada y color por vértice encima. */
export function material(n, extra = {}) { const k = n + JSON.stringify(extra); let m = mt.get(k); if (!m) { m = new T.MeshLambertMaterial({ vertexColors: true, map: n ? textura(n) : null, ...extra }); const q = MEDIA[n]; if (q) m.color.setRGB(...q.map((v) => .94 / Math.max(v, .02))); mt.set(k, m); } return m; }
