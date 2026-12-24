// Cuerpos con peso: cuando el juego tumba a alguien, en vez de girarlo como un tablón cae con sus articulaciones.
// El juego sigue mandando en dónde está la persona y cuándo se levanta; aquí solo se colocan los huesos.
import { P, creaCuerpo, mueveCuerpo } from './fisica.js';

const T = window.THREE, MAX = 14;
const HUESO = ['pelvis', 'spine_03', 'head', 'lowerarm_l', 'hand_l', 'lowerarm_r', 'hand_r', 'calf_l', 'foot_l', 'calf_r', 'foot_r', 'upperarm_l', 'upperarm_r', 'thigh_l', 'thigh_r'];
const APUNTA = [['neck_01', 'head', P.pecho, P.cabeza], ['upperarm_l', 'lowerarm_l', P.homI, P.codoI], ['lowerarm_l', 'hand_l', P.codoI, P.manoI], ['upperarm_r', 'lowerarm_r', P.homD, P.codoD], ['lowerarm_r', 'hand_r', P.codoD, P.manoD],
  ['thigh_l', 'calf_l', P.cadI, P.rodI], ['calf_l', 'foot_l', P.rodI, P.pieI], ['thigh_r', 'calf_r', P.cadD, P.rodD], ['calf_r', 'foot_r', P.rodD, P.pieD]];

export function creaCuerpos(g, op) {
  const vivos = new Map(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), M = new T.Matrix4(), q = new T.Quaternion(), qp = new T.Quaternion();
  const vec = (v, p) => v.set(p[0], p[1], p[2]);
  // giro del tronco, sacado de cadera, pecho y hombros
  function tronco(p, out) {
    vec(a, p[P.pecho]).sub(vec(c, p[P.pelvis])).normalize();
    b.set(p[P.homI][0] - p[P.homD][0] + p[P.cadI][0] - p[P.cadD][0], p[P.homI][1] - p[P.homD][1] + p[P.cadI][1] - p[P.cadD][1], p[P.homI][2] - p[P.homD][2] + p[P.cadI][2] - p[P.cadD][2]);
    b.addScaledVector(a, -b.dot(a)).normalize(); c.crossVectors(b, a);
    return out.setFromRotationMatrix(M.makeBasis(b, a, c));
  }
  function nace(o, sk) {
    if (HUESO.some((h) => !sk.bones[h]) || !sk.bones.neck_01) return null;
    o.g.updateWorldMatrix(true, true);
    const pts = HUESO.map((h) => sk.bones[h].getWorldPosition(a).toArray());
    let coche = null, dc = 5; for (const k of g.cars) { const d = Math.hypot(k.x - o.x, k.z - o.z); if (d < dc && Math.hypot(k.vx, k.vz) > 4) { dc = d; coche = k; } }
    const base = pts[P.pelvis][1] - .9, gira = (Math.random() - .5) * 3;
    // un coche pega abajo (las piernas salen antes que la cabeza); un puñetazo, arriba
    const cuerpo = creaCuerpo(pts, (i) => { const alto = Math.max(0, Math.min(1, (pts[i][1] - base) / 1.7)), k = coche ? 1.7 - 1.35 * alto : .35 + .9 * alto; return [o.vx * k - (pts[i][2] - pts[0][2]) * gira, Math.max(0, o.vy) * (coche ? .9 : .4), o.vz * k + (pts[i][0] - pts[0][0]) * gira]; });
    cuerpo.q0 = tronco(cuerpo.p, new T.Quaternion()).invert().multiply(sk.bones.pelvis.getWorldQuaternion(new T.Quaternion()));
    return cuerpo;
  }
  function coloca(sk, cuerpo) {
    const pel = sk.bones.pelvis, padre = pel.parent;
    padre.updateWorldMatrix(true, false);
    pel.position.copy(padre.worldToLocal(vec(a, cuerpo.p[P.pelvis])));
    tronco(cuerpo.p, q).multiply(cuerpo.q0); padre.getWorldQuaternion(qp).invert(); pel.quaternion.copy(qp.multiply(q));
    pel.updateMatrixWorld(true);
    for (const [h, hijo, i, j] of APUNTA) {
      const B = sk.bones[h]; B.getWorldPosition(a); sk.bones[hijo].getWorldPosition(b).sub(a).normalize();
      vec(c, cuerpo.p[j]).sub(vec(a, cuerpo.p[i])).normalize(); q.setFromUnitVectors(b, c);
      B.parent.getWorldQuaternion(qp); B.quaternion.premultiply(qp.clone().invert().multiply(q).multiply(qp)); B.updateMatrixWorld(true);
    }
  }
  return {
    vivos,
    antes(dt, cam) {
      if (!op.cuerpos) { vivos.clear(); return; }
      for (const lista of [g.peds, g.brawlers]) for (const o of lista) {
        const caido = o.st === 'down' || o.st === 'stun', sk = o.g?.userData.sk;
        if (!caido || !sk?.on || !sk.bones || !o.g.visible) { if (vivos.has(o)) vivos.delete(o); continue; }
        let cu = vivos.get(o);
        if (cu === undefined) {
          if (vivos.size >= MAX || o.g.position.distanceToSquared(cam.position) > 3600 || (o.y <= 0 && Math.abs(o.vx) + Math.abs(o.vz) < .05)) continue; // lejos o ya en el suelo: como siempre
          cu = nace(o, sk); vivos.set(o, cu);
        }
        if (!cu) continue;
        const plano = o.g.position.y - (o.y || 0) - .15, dentro = !!g.S.inside;
        if (dt > 0) mueveCuerpo(cu, Math.min(dt, .05), dentro ? () => plano : (x, z) => Math.max(plano - .6, g.hgt(x, z) + .04), { x: o.x, z: o.z });
        if (!cu.p.every((p) => p.every(Number.isFinite))) { vivos.set(o, null); continue; }
        coloca(sk, cu);
      }
      for (const o of vivos.keys()) if (!g.peds.includes(o) && !g.brawlers.includes(o)) vivos.delete(o);
    },
  };
}
