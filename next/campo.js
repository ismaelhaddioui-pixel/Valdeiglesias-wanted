// El monte: 43 km de caminos de tierra reales (OpenStreetMap), terreno sin el escalón que ponía el juego a 1.500 m del centro,
// agarre según lo que se pise y lo que se lleve, baches, polvo y el mapa con sus pistas.
import { creaPuntos } from './humo.js';
import { creaParche } from './parche.js';
import { canto } from './granito.js';
const T = globalThis.window?.THREE, lim = (v, a, b) => Math.max(a, Math.min(b, v));
export const O = [-1800, -1800, 3600], ANCHO = [1.7, .75]; // esquina y lado de la zona; media anchura de pista y de senda

/** Deshace las diferencias del archivo: [{ t: 0 pista | 1 senda, n: nombre, p: [[x, z], …] }]. */
export const leeCaminos = (d) => d.v.map(([t, n, q]) => { const p = []; let x = 0, z = 0; for (let i = 0; i < q.length; i += 2) p.push([x += q[i], z += q[i + 1]]); return { t, n, p }; });
/** Plano de distancias al borde del camino más cercano: 128 = en el borde, menos = dentro; cada unidad son 6,25 cm (8 m como mucho). */
export function plano(caminos, N) {
  const D = new Uint8Array(N * N).fill(255), k = N / O[2];
  for (const { t, p } of caminos) for (let i = 1; i < p.length; i++) {
    const [ax, az] = p[i - 1], [bx, bz] = p[i], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, M = 8 + ANCHO[t];
    const u0 = Math.max(0, Math.floor((Math.min(ax, bx) - M - O[0]) * k)), u1 = Math.min(N - 1, Math.ceil((Math.max(ax, bx) + M - O[0]) * k)), v0 = Math.max(0, Math.floor((Math.min(az, bz) - M - O[1]) * k)), v1 = Math.min(N - 1, Math.ceil((Math.max(az, bz) + M - O[1]) * k));
    for (let v = v0; v <= v1; v++) { const z = (v + .5) / k + O[1]; for (let u = u0; u <= u1; u++) { const x = (u + .5) / k + O[0], s = lim(((x - ax) * dx + (z - az) * dz) / L, 0, 1), d = Math.hypot(x - ax - dx * s, z - az - dz * s) - ANCHO[t], q = lim(Math.round(128 + d * 16), 0, 255), j = v * N + u; if (q < D[j]) D[j] = q; } }
  }
  return D;
}
export const TODOTERRENO = ['bokaroo', 'eugene', 'conquer', 'lifted', 'suvx', 'titan', 'urban'];
/** Cómo se comporta un vehículo según el firme: 'asfalto', 'pista' o 'monte'. Devuelve { agarre, punta, brinca }. */
export function firmeDe(suelo, tipo) { // tipo: 'coche' | '4x4' | 'cross' | 'moto'
  const F = { asfalto: { coche: [1, 1, 0], '4x4': [.95, 1, 0], cross: [.92, 1, 0], moto: [1, 1, 0] }, pista: { coche: [.72, .72, .6], '4x4': [.9, .95, .45], cross: [.95, 1, .4], moto: [.68, .6, .6] }, monte: { coche: [.55, .38, 1], '4x4': [.8, .72, .85], cross: [.84, .8, .8], moto: [.5, .34, 1] } }[suelo][tipo];
  return { agarre: F[0], punta: F[1], brinca: F[2] };
}

export function creaCampo(g, op, pueblo) {
  let C = null, D = null, N = 0, pend = false, polvo = null, nP = 0, ulti = 0, hecho = false; const tactil = op.recorta, suelo = { que: 'asfalto', brinca: 0, punta: 1 };
  const uP = { tPis: { value: null }, kPis: { value: 0 } }; Object.assign(pueblo.u, uP);
  const parche = creaParche(g, pueblo.u);
  { const t = new T.DataTexture(new Uint8Array([255]), 1, 1, T.RedFormat); t.needsUpdate = true; uP.tPis.value = t; }
  fetch('next/caminos.json').then((r) => r.json()).then((d) => { C = leeCaminos(d); }).catch((e) => console.warn('Next: sin caminos de tierra', e.message));

  /** El juego hunde el terreno a partir de 1.500 m del centro; se vuelve a poner con su altura de verdad. */
  function terreno() {
    for (const o of g.scene.children) {
      const q = o.geometry?.parameters; if (q?.width !== 600 || o.geometry.type !== 'PlaneGeometry' || !o.geometry.attributes.color) continue;
      const s = o.geometry.boundingSphere.center, cx = Math.round((s.x - 300) / 600) * 600 + 300, cz = Math.round((s.z - 300) / 600) * 600 + 300; if (Math.hypot(Math.abs(cx) + 300, Math.abs(cz) + 300) <= 1500) continue;
      const n = q.widthSegments, P = new Float32Array((n + 1) ** 2 * 3), R = new Float32Array(P.length); let k = 0;
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = cx - 300 + i / n * 600, z = cz - 300 + j / n * 600, nx = g.hgt(x - 2, z) - g.hgt(x + 2, z), nz = g.hgt(x, z - 2) - g.hgt(x, z + 2), l = Math.hypot(nx, 4, nz); P[k] = x; P[k + 1] = g.hgt(x, z); P[k + 2] = z; R[k++] = nx / l; R[k++] = 4 / l; R[k++] = nz / l; }
      o.geometry.setAttribute('position', new T.BufferAttribute(P, 3)); o.geometry.setAttribute('normal', new T.BufferAttribute(R, 3)); o.geometry.computeBoundingSphere();
    }
    // alrededor, los montes de verdad hasta 4,5 km (el mapa de alturas del juego llega más lejos de lo que se dibujaba)
    const paso = op.directo ? 150 : 100, m = new T.MeshLambertMaterial({ vertexColors: true }), c = new T.Color(), A = g.COM ? [[-4800, -1800, -4800, 5400], [-1800, 1800, 1800, 5400]] : [[-4800, -1800, -4800, 5400], [-1800, 1800, -4800, -1800], [-1800, 1800, 1800, 5400]];
    for (const [x0, x1, z0, z1] of A) { const nx = Math.round((x1 - x0) / paso), nz = Math.round((z1 - z0) / paso), G = new T.PlaneGeometry(x1 - x0, z1 - z0, nx, nz).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2), p = G.attributes.position, K = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = g.hgt(x, z), borde = Math.max(Math.abs(x), Math.abs(z)) < 1801; p.setY(i, y - (borde ? 1.5 : 0)); const r = .5 + .5 * Math.sin(x * .0071 + Math.sin(z * .0043) * 2) * Math.cos(z * .0083), alto = lim((y - 20) / 160, 0, 1); c.setRGB(.2 - .1 * alto - .05 * r, .19 - .055 * alto, .105 - .045 * alto - .02 * r); K.set([c.r, c.g, c.b], i * 3); }
      G.setAttribute('color', new T.BufferAttribute(K, 3)); G.deleteAttribute('uv'); G.computeVertexNormals(); const o = new T.Mesh(G, m); o.name = 'monte'; g.scene.add(o); }
  }
  /** Los pinos no tenían tronco para los choques: por el monte se atravesaban. */
  function troncos() {
    const ya = new Set(), k = (x, z) => Math.round(x * 4) * 1e5 + Math.round(z * 4); for (const c of g.circs) ya.add(k(c.x, c.z)); let n = 0;
    for (const o of g.scene.children) { if (!o.isInstancedMesh || o.geometry.type !== 'CylinderGeometry' || !o.boundingSphere || Math.abs(o.geometry.parameters.radiusBottom - .26) > .001) continue; const M = o.instanceMatrix.array; for (let i = 0; i < o.count * 16; i += 16) { const x = M[i + 12], z = M[i + 14]; if (Math.max(Math.abs(x), Math.abs(z)) > 1800 || (!x && !z) || ya.has(k(x, z))) continue; ya.add(k(x, z)); g.addCirc(x, z, .4, g.hgt(x, z) + 6); n++; } }
    suelo.troncos = n;
  }
  /** Jaras y retamas a los lados de los caminos: sin algo que pase cerca no se nota ni la velocidad ni el monte. */
  function matorral() {
    const o = g.scene.children.find((q) => q.isInstancedMesh && q.geometry.type === 'IcosahedronGeometry' && q.geometry.parameters.detail === 1 && q.material.isMeshLambertMaterial && q.boundingSphere); if (!o) return;
    let s = 11; const az = () => (s = (s * 16807) % 2147483647) / 2147483647, L = new Map(), M = new T.Matrix4(), P = new T.Vector3(), Q = new T.Quaternion(), E = new T.Vector3(), Y = new T.Vector3(0, 1, 0), C = new T.Color(); let n = 0;
    for (const { p } of C0()) for (let i = 1; i < p.length; i++) { const [ax, az0] = p[i - 1], [bx, bz] = p[i], l = Math.hypot(bx - ax, bz - az0); for (let d = az() * 7; d < l; d += 3 + az() * 6) {
      const k = d / l, a = az() * 6.283, r = 2.6 + az() ** 1.7 * 26, x = ax + (bx - ax) * k + Math.cos(a) * r, z = az0 + (bz - az0) * k + Math.sin(a) * r, e = .45 + az() * .75; if (Math.max(Math.abs(x), Math.abs(z)) > 1790 || mide(x, z) < .5 + e || g.roadHitEx(x, z, 3)) continue; tmp.x = x; tmp.z = z; g.collideCircle(tmp, .8, 0); if (Math.hypot(tmp.x - x, tmp.z - z) > .01) continue;
      const q = Math.floor(x / 400) + ',' + Math.floor(z / 400); if (!L.has(q)) L.set(q, []); L.get(q).push([M.compose(P.set(x, g.hgt(x, z) + e * .34, z), Q.setFromAxisAngle(Y, a), E.set(e, e * (.6 + az() * .4), e)).clone(), C.set(['#59663a', '#6b6f3f', '#77703d', '#4d5c38'][az() * 4 | 0]).multiplyScalar(.85 + az() * .3).clone()]); n++; } }
    const G = canto(1, .95, 1, 5, op.directo ? 2 : 3, false); for (const A of L.values()) { const m = new T.InstancedMesh(G, o.material, A.length); A.forEach(([a, c], i) => { m.setMatrixAt(i, a); m.setColorAt(i, c); }); m.computeBoundingSphere(); m.castShadow = false; m.receiveShadow = false; g.scene.add(m); } suelo.matas = n;
  }
  const C0 = () => C, tmp = { x: 0, z: 0 };
  function mapa() { // las pistas, también en el mapa
    const M = g.mapa; if (!M?.img?.getContext) return; const x = M.img.getContext('2d'), X = (a) => (a - M.bounds.ox) * M.MS, Z = (a) => (a - M.bounds.oz) * M.MS; x.save(); x.lineCap = x.lineJoin = 'round';
    for (const t of [1, 0]) { x.strokeStyle = t ? 'rgba(196,164,112,.55)' : 'rgba(214,176,112,.95)'; x.lineWidth = t ? 1 : 2; x.setLineDash(t ? [3, 3] : []); x.beginPath(); for (const c of C) if (c.t === t) c.p.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](X(a), Z(b))); x.stroke(); } x.restore();
  }
  function monta() {
    hecho = true; N = op.directo ? 1024 : tactil ? 2048 : 4096; D = plano(C, N); const t = new T.DataTexture(D, N, N, T.RedFormat); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; uP.tPis.value.dispose(); uP.tPis.value = t; uP.kPis.value = 1; mapa(); troncos(); matorral();
    polvo = creaPuntos(g, 70, [.5, .43, .32], 1.7, .24);
  }
  const mide = (x, z) => { if (!D) return 99; const u = Math.floor((x - O[0]) / O[2] * N), v = Math.floor((z - O[1]) / O[2] * N); return u < 0 || v < 0 || u >= N || v >= N ? g.COM?.pista?.(x, z) ?? 99 : (D[v * N + u] - 128) / 16; };
  const que = (x, z) => g.S.inside || g.roadHitEx(x, z, 1.6) || (g.firme && g.firme(x, z) > .02) ? 'asfalto' : mide(x, z) < .4 ? 'pista' : 'monte';
  /** Caminos buenos y malos: de 0 (recién pasada la niveladora) a 1 (roderas y piedras). Siempre igual en cada sitio. */
  const mal = (x, z) => lim(.5 + .55 * Math.sin(x * .0061 + Math.sin(z * .0043) * 1.7) * Math.cos(z * .0052 - x * .0017), 0, 1);
  const tipo = (c) => c.agua || c.aire || c.tren ? 'coche' : c.bike ? (c.bike === 'cross' ? 'cross' : 'moto') : c.isTruck || TODOTERRENO.includes(c.nxF?.n) ? '4x4' : 'coche';
  return {
    suelo, mide, que, mal, parche, tipo, get listo() { return hecho; }, get caminos() { return C; },
    /** Para la conducción: agarre y punta ahora mismo. */
    bajo(c) { return c === g.player.car && op.peso ? suelo : { agarre: 1, punta: 1, brinca: 0 }; },
    prepara() { if (!pend) { pend = true; terreno(); } if (!hecho && C && pueblo.listo) monta(); return hecho; },
    antes(dt, noche) {
      this.prepara(); const c = g.player.car, p = c ?? g.player; parche.antes(p.x, p.z, hecho && op.pueblo && pueblo.u.kOrto.value > .5);
      if (g.COM ? !g.S.inside && p.x < 15000 : p.x < 1650 && !g.S.inside) { const x = g.COM ? lim(p.x, -1785, 8850) : Math.max(-1785, p.x), z = g.COM ? lim(p.z, -6450, p.x > 1790 ? 2600 : 1785) : lim(p.z, -1785, 1785); if (x !== p.x || z !== p.z) { p.x = x; p.z = z; if (c) { c.vx *= .3; c.vz *= .3; } g.hint('Hasta aquí llega el monte', 1.5); } }
      if ((ulti -= dt) <= 0) { ulti = .1; suelo.que = que(p.x, p.z); Object.assign(suelo, c ? firmeDe(suelo.que, tipo(c)) : { agarre: 1, punta: 1, brinca: 0 }); if (c && suelo.que === 'pista') { const q = mal(p.x, p.z), t = tipo(c) === '4x4' || tipo(c) === 'cross' ? .4 : 1; suelo.mal = q; suelo.brinca *= .45 + q * 1.15; suelo.punta *= 1.12 - q * .3 * t; suelo.agarre *= 1.04 - q * .12 * t; } else suelo.mal = 0; }
      if (!polvo || !(dt > 0)) return; const v = c ? Math.hypot(c.vx, c.vz) : 0, q = suelo.que !== 'asfalto' && !g.S.rain && v > 4;
      if (q) { nP += dt * Math.min(26, v * 1.7); while (nP > 1) { nP--; const lado = Math.random() < .5 ? -1 : 1, s = Math.sin(c.yaw), k = Math.cos(c.yaw), w = c.bike ? .1 : .72, l = c.bike ? -.7 : -1.5, x = c.x + s * l + k * lado * w, z = c.z + k * l - s * lado * w, a = () => (Math.random() - .5) * 1.4; polvo.echa(x, g.hgt(x, z) + .15, z, c.vx * .22 + a(), .5 + Math.random() * .8, c.vz * .22 + a()); } }
      polvo.antes(dt, 1 - noche * .85);
    },
  };
}
