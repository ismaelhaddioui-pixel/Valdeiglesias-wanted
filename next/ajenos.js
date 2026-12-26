// Cómo se ve en tu pantalla a un amigo de la sala que va con traje de alas, dentro de la bola o en monopatín.
import { leeGesto } from './gestos.js';
import { RB } from './ladera.js';
const T = globalThis.window?.THREE;
/** Lo último que ha dicho que hace: v traje, r bola, k monopatín; q lo quita. Marcar un sitio no cambia nada. */
export const sigue = (antes, k) => 'vrk'.includes(k) ? k : k === 'm' ? antes : '';
export function creaAjenos(g, { salas, ladera, skate }) {
  const X = new Map(), Q = T && new T.Quaternion(), E = T && new T.Vector3();
  const hace = { v: () => ladera.traje(), r: () => ladera.bola(), k: () => skate.mallaTabla() };
  function quita(id) { const o = X.get(id); if (!o) return; o.m?.parent?.remove(o.m); if (o.g) { o.g.rotation.order = 'XYZ'; o.g.userData.accion = null; } X.delete(id); }
  return { X, antes(dt) {
    if (!(dt > 0)) return; if (!salas.codigo) { for (const id of [...X.keys()]) quita(id); return; } const hay = new Set();
    for (const q of salas.gente) { if (q.yo) continue; const e = leeGesto(q.g), o = g.ONL?.others[q.id], v = X.get(q.id), k = e ? sigue(v?.k ?? '', e.k) : ''; if (!k || !o?.g || o.car) continue; hay.add(q.id); let w = v; if (!w || w.k !== k || w.g !== o.g) { quita(q.id); w = { k, g: o.g, m: hace[k](), x: o.x, z: o.z, t: 0 }; X.set(q.id, w); g.scene.add(w.m); }
      const G = o.g, m = w.m, vis = G.visible; m.visible = vis; if (!vis) continue; w.t += dt; const u = G.userData, pon = (n, t, v2) => { if (u.accion?.n !== n) u.accion = { n, bucle: true, t, v: v2 }; }, y = G.position.y; G.rotation.order = 'YXZ';
      if (k === 'v') { pon('NadaQuieto', .2, .12); G.rotation.set(1.75, o.yaw, 0); m.position.copy(G.position); m.quaternion.copy(G.quaternion); }
      else if (k === 'r') { const dx = o.x - w.x, dz = o.z - w.z, d = Math.hypot(dx, dz); m.position.set(o.x, y + RB, o.z); if (d > 1e-4 && d < 4) m.quaternion.premultiply(Q.setFromAxisAngle(E.set(dz / d, 0, -dx / d), d / RB)); pon('SaltoAire', 0, 1.5); E.set(0, -.86, 0).applyQuaternion(m.quaternion); G.position.set(o.x + E.x, y + RB + E.y, o.z + E.z); G.quaternion.copy(m.quaternion); }
      else { const aire = y > g.hgt(o.x, o.z) + .5; pon(aire ? 'Agachado' : 'Guardia', .3, .3); m.position.set(o.x, y + .09, o.z); m.rotation.set(0, o.yaw, 0); G.position.y = y + .1; G.rotation.set(0, o.yaw + (aire ? 1.25 : .3), 0); } w.x = o.x; w.z = o.z; }
    for (const id of [...X.keys()]) if (!hay.has(id)) quita(id);
  } };
}
