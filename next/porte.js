// El arma, en la mano de verdad: en tercera persona se ve lo que llevas (antes colgaba del muñeco antiguo, que está escondido), los dedos se
// cierran sobre la empuñadura y, al apuntar, los dos brazos la sujetan y el cañón va adonde se mira. Vale para ti y para quien te dispara.
import { GESTOS, agarre, gestoDe } from './manos.js';
const T = globalThis.window?.THREE, ARRIBA = T && new T.Vector3(0, 1, 0);
/** Dónde se pone el codo: a y t son hombro y muñeca, l1 y l2 lo que miden brazo y antebrazo, polo hacia dónde cae. Escribe el codo en sale. */
export function codo(a, t, l1, l2, polo, sale) {
  const V3 = a.constructor, d = new V3().subVectors(t, a), L = Math.min(Math.max(d.length(), Math.abs(l1 - l2) + .01), (l1 + l2) * .999); d.normalize(); t.copy(a).addScaledVector(d, L); // si no llega, la mano se queda donde da el brazo
  const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), P = new V3().copy(polo).addScaledVector(d, -polo.dot(d)).normalize(); return sale.copy(a).addScaledVector(d, x).addScaledVector(P, h);
}
export function creaPorte(g, op, { arsenal, gente, vista, alza }) {
  const p = g.player, armas = new WeakMap(), AG = {}, repon = [], v = (() => { const L = Array.from({ length: 10 }, () => new T.Vector3()); let i = 0; return () => L[i++ % 10]; })(), Qa = new T.Quaternion(), Qb = new T.Quaternion(), Qc = new T.Quaternion(), QT = new T.Quaternion(), E = new T.Euler(0, 0, 0, 'YXZ'), M = new T.Matrix4(), M2 = new T.Matrix4(), UNO = new T.Vector3(1, 1, 1), TILT = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -.95); let mia = null;
  const guarda = (b) => repon.push([b, b.quaternion.clone()]);
  /** Gira un hueso (en el mundo) para que «hijo» quede en la dirección de t. */
  function apuntaA(b, hijo, t) { const o = b.getWorldPosition(v()), d = hijo.getWorldPosition(v()).sub(o).normalize(); Qa.setFromUnitVectors(d, v().copy(t).sub(o).normalize()); b.parent.getWorldQuaternion(Qb); b.getWorldQuaternion(Qc).premultiply(Qa); b.quaternion.copy(Qb.invert().multiply(Qc)); b.updateMatrixWorld(true); }
  function brazo(B, z, ag, X, q, polo) {
    const U = B['upperarm_' + z], L = B['lowerarm_' + z], H = B['hand_' + z], a = U.getWorldPosition(v()), e = L.getWorldPosition(v()), m = H.getWorldPosition(v()), t = v().copy(ag.m).applyQuaternion(q).add(X); guarda(U); guarda(L); guarda(H);
    const c = codo(a, t, a.distanceTo(e), e.distanceTo(m), polo, new T.Vector3()); apuntaA(U, L, c); apuntaA(L, H, t); L.getWorldQuaternion(Qb).invert(); H.quaternion.copy(Qb.multiply(Qa.copy(q).multiply(ag.q))); H.updateMatrixWorld(true);
  }
  function lleva(gr, k, apunta, yaw, pit, suya) {
    const sk = gr.userData.sk; if (!sk?.on || !sk.root || !sk.nxN) return null; const mod = gente.M[sk.nxN], G = arsenal.forma(k); if (!mod || !G) return null;
    const B = sk.bones, W = arsenal.W[k], ge = gestoDe(k, W), K = sk.nxN + ge, ag = AG[K] ??= agarre(mod.root, GESTOS[ge]); let a = armas.get(sk.root); if (!a) { a = new T.Mesh(G, g.matCar); a.matrixAutoUpdate = false; a.castShadow = true; armas.set(sk.root, a); a.userData.de = sk.root; }
    if (a.parent !== B.hand_r) B.hand_r.add(a); a.geometry = G; a.visible = true; gr.updateWorldMatrix(true, false); sk.root.updateMatrixWorld(true);
    // el arma cuelga del hueso de la mano con el giro justo del agarre: vaya donde vaya la mano, va bien cogida
    const s = B.hand_r.getWorldScale(v()).x; M2.compose(ag.r.m, ag.r.q, UNO).invert(); if (ge === 'mango') M2.multiply(M.makeRotationFromQuaternion(TILT)); a.matrix.copy(M.makeScale(1 / s, 1 / s, 1 / s).multiply(M2)); a.matrixWorldNeedsUpdate = true;
    for (const [n, q] of ag.r.dedos) { guarda(B[n]); B[n].quaternion.copy(q); }
    const larga = ge === 'larga'; if (W?.gun && (apunta || larga)) {
      const C = B.upperarm_l.getWorldPosition(v()).add(B.upperarm_r.getWorldPosition(v())).multiplyScalar(.5).clone(), de = v().set(-Math.cos(yaw), 0, Math.sin(yaw)).clone();
      if (apunta) QT.setFromEuler(E.set(-pit, yaw, 0)); else QT.setFromEuler(E.set(.62, yaw + .72, .1)); const f = v().set(0, 0, 1).applyQuaternion(QT).clone();
      const X = apunta ? C.addScaledVector(f, larga ? .33 : .44).addScaledVector(ARRIBA, larga ? .055 : .13).addScaledVector(de, larga ? .13 : .03) : C.addScaledVector(v().set(Math.sin(yaw), 0, Math.cos(yaw)), .2).addScaledVector(ARRIBA, -.27).addScaledVector(de, .13);
      const polo = v().copy(ARRIBA).multiplyScalar(-1).addScaledVector(de, .55).clone(); brazo(B, 'r', ag.r, X, QT, polo); polo.set(0, -1, 0).addScaledVector(de, -.45); brazo(B, 'l', ag.l, X, QT, polo); for (const [n, q] of ag.l.dedos) { guarda(B[n]); B[n].quaternion.copy(q); }
    }
    if (suya) mia = a; return a;
  }
  const quita = (gr) => { const r = gr.userData.sk?.root, a = r && armas.get(r); if (a) a.visible = false; };
  return {
    /** Punta del cañón del arma que llevas, en el mundo. */
    get boca() { return mia?.visible && mia.parent ? new T.Vector3(0, .025, /fusil|escopeta|precision/.test(g.S.eq) ? .64 : .17).applyMatrix4(mia.matrixWorld) : null; },
    antes(cam) {
      const S = g.S, W = arsenal.W[S.eq], lucha = p.g.userData.accion && !p.g.userData.accion.salto; mia = null;
      if (p.g.visible && S.eq !== 'puno' && W && !p.car && !p.ocupado && !p.cl && !p.nada && S.over <= 0 && !(vista.on && vista.modo === 'primera') && !document.body.classList.contains('nxTiro')) lleva(p.g, S.eq, !!W.gun && !lucha && (vista.apunta || vista.modo === 'hombro'), p.yaw, alza(g.camS.pitch), true); else quita(p.g);
      for (const b of g.brawlers) { if (!b.tira) continue; const e = b.g; if (!b.g.visible || b.st === 'down' || b.arma?.visible === false || (e.position.x - cam.position.x) ** 2 + (e.position.z - cam.position.z) ** 2 > (op.directo ? 900 : 2500)) { quita(e); continue; } lleva(e, b.tira.k, b.st === 'fight', b.yaw ?? e.rotation.y, 0); }
    },
    despues() { for (let i = repon.length; i--;) repon[i][0].quaternion.copy(repon[i][1]); repon.length = 0; },
  };
}
