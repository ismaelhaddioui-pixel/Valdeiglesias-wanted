// Manos al manillar: en moto y en patinete los brazos se estiran hasta los puños (dos huesos por brazo, cada fotograma).
import { vespa } from './vespa.js';
const T = globalThis.window?.THREE;
/** Codo de un brazo de largos a y b que va de la raíz al objetivo: { cerca: distancia usada, coseno: ángulo en la raíz }. */
export function codo(a, b, d) { const c = Math.max(Math.abs(a - b) + .005, Math.min(a + b - .005, d)); return { cerca: c, coseno: Math.max(-1, Math.min(1, (a * a + c * c - b * b) / (2 * a * c))) }; }
export function creaJinete(g) {
  let mira = 0, n = 0; const tonos = [], punos = new Map(), A = T && new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), D = new T.Vector3(), O = new T.Vector3(), E = new T.Vector3(), q = new T.Quaternion(), p = new T.Quaternion(), X = new T.Vector3(1, 0, 0), ult = new T.Quaternion();
  function manillar(c) { // los puños son lo más ancho de la mitad alta y delantera
    const G = c.mesh.geometry; let m = punos.get(G); if (m) return m; const P = G.attributes.position; if (!P.array && !P.data?.array) return null; if (!G.boundingBox) G.computeBoundingBox(); const b = G.boundingBox, y0 = b.min.y + (b.max.y - b.min.y) * .6; let w = 0;
    for (let i = 0; i < P.count; i++) if (P.getZ(i) > -.05 && P.getY(i) > y0) w = Math.max(w, Math.abs(P.getX(i)));
    let y = 0, z = 0, n = 0; for (let i = 0; i < P.count; i++) if (P.getZ(i) > -.05 && P.getY(i) > y0 && Math.abs(P.getX(i)) > w - .05) { y += P.getY(i); z += P.getZ(i); n++; }
    m = n ? [Math.max(.12, w - .07), y / n + .03, z / n - .02] : null; punos.set(G, m); return m;
  }
  const gira = (h, de, a) => { q.setFromUnitVectors(de.normalize(), a.normalize()); h.parent.getWorldQuaternion(p); h.quaternion.premultiply(p.clone().invert().multiply(q).multiply(p)); h.updateMatrixWorld(true); };
  return {
    manillar,
    antes(dt) {
      if ((mira -= dt) <= 0) { mira = 2; for (const c of g.cars) if (c.bike === 'ciclo' && !c.burnt && !c.mesh.geometry.userData.nxVespa) { const k = n++ % 4; c.mesh.geometry = tonos[k] ??= vespa(['#7fb8ad', '#c9372c', '#e8e2d0', '#27456b'][k]); } }
      const c = g.player.car, yo = g.player.g, k = yo.userData.sk; if (!c?.bike || !k?.on || !yo.visible || yo.userData.accion) return; const m = manillar(c); if (!m) return;
      c.mesh.updateMatrixWorld(true); yo.updateMatrixWorld(true); const h = k.bones, es = h.spine_01;
      if (es && c.bike !== 'scooter' && !es.quaternion.equals(ult)) { yo.getWorldQuaternion(q); es.parent.getWorldQuaternion(p); A.copy(X).applyQuaternion(q).applyQuaternion(p.invert()); es.quaternion.premultiply(q.setFromAxisAngle(A, c.bike === 'moto' ? .62 : c.bike === 'cross' ? .3 : .12)); ult.copy(es.quaternion); es.updateMatrixWorld(true); }
      for (const [l, x] of [['l', 1], ['r', -1]]) {
        const s = h['upperarm_' + l], e = h['lowerarm_' + l], n = h['hand_' + l]; if (!s || !e || !n) continue; s.getWorldPosition(A); e.getWorldPosition(B); n.getWorldPosition(C); c.mesh.localToWorld(O.set(m[0] * x, m[1] + .02, m[2] - .06));
        const a = A.distanceTo(B), b = B.distanceTo(C), d = O.clone().sub(A), r = codo(a, b, d.length()); d.normalize(); D.set(x * .75, -1, -.25).transformDirection(c.mesh.matrixWorld); D.addScaledVector(d, -D.dot(d)).normalize(); // hacia dónde dobla el codo
        E.copy(d).multiplyScalar(r.coseno * a).addScaledVector(D, Math.sqrt(1 - r.coseno ** 2) * a).add(A); gira(s, B.clone().sub(A), E.clone().sub(A)); e.getWorldPosition(B); n.getWorldPosition(C); gira(e, C.clone().sub(B), O.clone().sub(B));
      }
    },
  };
}
