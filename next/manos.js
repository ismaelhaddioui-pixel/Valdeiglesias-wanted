// Las manos de la primera persona: son las del propio personaje (piel, reloj y mangas), con los dedos doblados sobre lo que lleva.
// Se colocan una vez por arma y se guardan ya dobladas en una malla quieta: después no cuestan ni un hueso por fotograma.
const T = globalThis.window?.THREE;
const DEDOS = ['index', 'middle', 'ring', 'pinky'];
/** Cómo agarra cada mano. m: muñeca; f: hacia dónde van los nudillos; a: hacia dónde queda el índice; c: hacia dónde baja el antebrazo;
 *  d: cuánto se dobla cada dedo (índice, corazón, anular, meñique); p: el pulgar (cuánto cruza al otro lado y cómo se doblan sus dos falanges). La derecha queda en -x: el arma mira a +z. */
export const GESTOS = {
  corta: { r: { m: [-.02, -.05, -.086], f: [.1, -.1, 1], a: [.1, 1, .1], c: [-.2, -.42, -.88], d: [.5, 1.2, 1.25, 1.3], p: [1.15, -.55, -.3] }, l: { m: [.05, -.085, -.066], f: [-.25, -.12, 1], a: [-.25, 1, .15], c: [.42, -.42, -.8], d: [1.05, 1.1, 1.1, 1.1], p: [.75, -.45, -.15] } },
  larga: { r: { m: [-.02, -.054, -.086], f: [.1, -.12, 1], a: [.1, 1, .12], c: [-.36, -.55, -.75], d: [.5, 1.2, 1.25, 1.3], p: [1.15, -.5, -.3] }, l: { m: [.045, -.075, .2], f: [-.62, .22, .74], a: [.35, .1, .9], c: [.34, -.6, -.72], d: [.75, .8, .85, .9], p: [.55, -.1, .1] } },
  mango: { r: { m: [-.022, 0, -.084], f: [.08, 0, 1], a: [.05, 1, 0], c: [-.18, -.5, -.85], d: [1.25, 1.25, 1.3, 1.35], p: [1.15, -.1, .3] } },
  bola: { r: { m: [-.045, -.045, -.064], f: [.12, .15, 1], a: [.1, 1, -.1], c: [-.18, -.5, -.85], d: [.8, .85, .95, 1], p: [.95, -.3, .1] } },
  puno: { r: { m: [-.05, 0, -.06], f: [.1, .1, 1], a: [.45, .9, 0], c: [-.25, -.42, -.88], d: [1.6, 1.6, 1.6, 1.6], p: [.1, -.15, .7] }, l: { m: [.36, -.02, -.02], f: [-.12, .12, 1], a: [-.45, .9, 0], c: [.25, -.42, -.88], d: [1.6, 1.6, 1.6, 1.6], p: [.1, -.15, .7] } },
};
/** Base ortonormal con f hacia delante y a lo más parecido posible al índice; s = 1 mano derecha, -1 izquierda. */
export function base(f, a, s) {
  const F = new T.Vector3(...f).normalize(), A = new T.Vector3(...a); A.addScaledVector(F, -A.dot(F)).normalize(); const P = new T.Vector3().crossVectors(A, F).multiplyScalar(s); return { f: F, a: A, p: P };
}
const matriz = (b) => new T.Matrix4().makeBasis(b.f, b.a, new T.Vector3().crossVectors(b.f, b.a)); // la palma va aparte: así las dos manos dan giros de verdad, no espejos

/** Dónde queda cada hueso de la mano (y del brazo) con el gesto g: gira q alrededor de «de» y lleva ese punto a «a». H: huesos en reposo; z: 'r' o 'l'. */
function coloca(H, g, z) {
  const s = z === 'r' ? 1 : -1, R = {}, h = (k) => H[k + '_' + z], pon = (k, q, de, a) => { R[k + '_' + z] = { q, de, a }; };
  const f0 = h('middle_01').clone().sub(h('hand')).normalize(), b0 = base(f0.toArray(), h('index_01').clone().sub(h('pinky_01')).toArray(), s), b1 = base(g.f, g.a, s);
  pon('hand', new T.Quaternion().setFromRotationMatrix(matriz(b1).multiply(matriz(b0).transpose())), h('hand'), new T.Vector3(...g.m));
  const lleva = (r, p) => p.clone().sub(r.de).applyQuaternion(r.q).add(r.a);
  const dedo = (k, ejes) => { let r = R['hand_' + z]; for (let i = 0; i < 3; i++) { const j = `${k}_0${i + 1}`, a = lleva(r, h(j)); let q = r.q; for (const [eje, ang] of ejes[i]) q = new T.Quaternion().setFromAxisAngle(eje, ang).multiply(q); pon(j, q, h(j), a); r = R[j + '_' + z]; } };
  const dobla = new T.Vector3().crossVectors(b1.f, b1.p).normalize(), cruza = new T.Vector3().crossVectors(b1.a, b1.p).normalize(); DEDOS.forEach((k, i) => { const d = g.d[i]; dedo(k, [[[dobla, d * .78]], [[dobla, d]], [[dobla, d * .62]]]); });
  dedo('thumb', [[[cruza, g.p[0]]], [[dobla, g.p[1]]], [[dobla, g.p[2]]]]);
  // el antebrazo sale de la muñeca hacia el codo y gira con la mano: la manga no se retuerce
  const co = new T.Vector3(...g.c).normalize(), tira = (k, hijo, ant, hacia) => { const d = h(hijo).clone().sub(h(k)).applyQuaternion(ant.q).normalize(), q = new T.Quaternion().setFromUnitVectors(d, hacia.clone().negate()).multiply(ant.q), fin = lleva(ant, h(hijo)); pon(k, q, h(k), fin.sub(h(hijo).clone().sub(h(k)).applyQuaternion(q))); return R[k + '_' + z]; };
  tira('upperarm', 'lowerarm', tira('lowerarm', 'hand', R['hand_' + z], co), new T.Vector3(co.x * .3, -.75, -.6).normalize()); return R;
}
const reposo = (root) => { const H = {}; root.updateMatrixWorld(true); root.traverse((o) => { if (o.isBone) H[o.name] = o.getWorldPosition(new T.Vector3()); }); return H; };
/** Para un cuerpo con huesos: giro de la muñeca respecto al arma, dónde va y el giro propio de cada dedo. */
export function agarre(root, gesto) {
  const H = reposo(root), B = {}, sale = {}; root.traverse((o) => { if (o.isBone) B[o.name] = o; });
  for (const z of ['r', 'l']) {
    if (!gesto[z]) continue; const R = coloca(H, gesto[z], z), giro = (n) => R[n].q.clone().multiply(B[n].getWorldQuaternion(new T.Quaternion())), mano = giro('hand_' + z), dedos = [];
    for (const k of [...DEDOS, 'thumb']) { let pa = mano; for (let i = 1; i < 4; i++) { const n = `${k}_0${i}_${z}`, q = giro(n); dedos.push([n, pa.clone().invert().multiply(q)]); pa = q; } } sale[z] = { m: new T.Vector3(...gesto[z].m), q: mano, dedos };
  }
  return sale;
}
/** root: el cuerpo en reposo. Devuelve la geometría de brazos y manos con ese gesto, en las medidas del arma. */
export function moldea(root, gesto) {
  const H = reposo(root), pos = [], nor = [], uv = [], v = new T.Vector3(), n = new T.Vector3(), w = new T.Vector3(); let cuerpo = null; root.traverse((o) => { if (o.isSkinnedMesh && /^body/.test(o.name)) cuerpo = o; }); if (!cuerpo) return null;
  const G = cuerpo.geometry, ix = G.index, si = G.attributes.skinIndex, sw = G.attributes.skinWeight, N = G.attributes.normal, UV = G.attributes.uv, hu = cuerpo.skeleton.bones, L3 = hu.map((b, i) => new T.Matrix3().setFromMatrix4(new T.Matrix4().multiplyMatrices(b.matrixWorld, cuerpo.skeleton.boneInverses[i]).multiply(cuerpo.bindMatrix)));
  for (const z of ['r', 'l']) {
    if (!gesto[z]) continue; const R = coloca(H, gesto[z], z), br = R['upperarm_' + z], suyo = hu.map((b) => R[b.name] ?? null), manda = (i) => { let b = 0; for (let k = 1; k < 4; k++) if (sw.getComponent(i, k) > sw.getComponent(i, b)) b = k; return si.getComponent(i, b); }, entra = (i) => !!suyo[manda(i)], hecho = new Map();
    const punto = (i) => { let q = hecho.get(i); if (q) return q; cuerpo.getVertexPosition(i, v).applyMatrix4(cuerpo.matrixWorld); const P = new T.Vector3(), Q = new T.Vector3(); let t = 0; n.fromBufferAttribute(N, i).applyMatrix3(L3[manda(i)]).normalize();
      for (let k = 0; k < 4; k++) { const p = sw.getComponent(i, k); if (!(p > 0)) continue; const r = suyo[si.getComponent(i, k)] ?? br; P.addScaledVector(w.copy(v).sub(r.de).applyQuaternion(r.q).add(r.a), p); Q.addScaledVector(w.copy(n).applyQuaternion(r.q), p); t += p; } hecho.set(i, q = [P.multiplyScalar(1 / t), Q.normalize()]); return q; };
    for (let t = 0; t < ix.count; t += 3) { const c = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)]; if (!c.every(entra)) continue; for (const i of c) { const [P, Q] = punto(i); pos.push(P.x, P.y, P.z); nor.push(Q.x, Q.y, Q.z); uv.push(UV.getX(i), UV.getY(i)); } }
  }
  const S = new T.BufferGeometry(); S.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); S.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); S.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); S.computeBoundingSphere(); return S;
}
/** Qué gesto pide cada arma. */
export const gestoDe = (k, W) => W?.gun ? (/fusil|escopeta|precision/.test(k) ? 'larga' : 'corta') : W?.lanza ? 'bola' : W && k !== 'puno' ? 'mango' : 'puno';
