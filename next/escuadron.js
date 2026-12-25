// El escuadrón: una formación de helicópteros de guerra que llega, te acompaña, dispara cohetes delante de ti y se va.
// Son una sola malla repetida, así que caben muchos incluso en un móvil flojo.
const T = window.THREE;
/** Sitio de cada uno en la cuña: [a un lado, atrás, altura]. */
export const cuna = (i) => { const f = Math.floor((Math.sqrt(8 * i + 1) - 1) / 2), k = i - f * (f + 1) / 2; return [(k - f / 2) * 17, -f * 15, (f % 3) * 3.5]; };
export function creaEscuadron(g, op, aereo, arsenal) {
  const N = op.directo ? 12 : op.nivel === 'bajo' ? 20 : 40, M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(0, 0, 0, 'YXZ'), P = new T.Vector3(), U = new T.Vector3(1, 1, 1), eje = new T.Vector3(0, 1, 0), R = new T.Quaternion(); let cu = null, ro = null, V = null, t = 0;
  function malla() {
    const c = aereo.saca('guerra', g.player.x, g.player.z + 30); cu = new T.InstancedMesh(c.mesh.geometry, g.matCar, N); ro = new T.InstancedMesh(c.gira[0].o.geometry, g.matCar, N); aereo.quita(c);
    for (const m of [cu, ro]) { m.frustumCulled = false; m.visible = false; m.userData.nxP = true; m.name = 'escuadron'; g.scene.add(m); }
  }
  return {
    get on() { return !!V; }, N,
    llama(seg = 45) { if (g.S.inside) return g.hint('Sal a la calle, que aquí no caben', 2); if (!cu) malla(); const p = g.player, a = (p.car ? p.car.yaw : g.camS.yaw); V = { x: p.x - Math.sin(a) * 420, z: p.z - Math.cos(a) * 420, y: g.hgt(p.x, p.z) + 70, a, seg, tiro: 6, v: 60 }; g.banner('ESCUADRÓN EN CAMINO', `${N} helicópteros de guerra`, 3); },
    antes(dt) {
      if (!V || !(dt > 0)) return; t += dt; V.seg -= dt; const p = g.player, c = p.car, ir = c ? c.yaw : V.a, fuera = V.seg < 0, tx = p.x + Math.sin(ir) * 46, tz = p.z + Math.cos(ir) * 46, dx = tx - V.x, dz = tz - V.z, d = Math.hypot(dx, dz);
      const obj = fuera || d < 25 ? V.a : Math.atan2(dx, dz); V.a += Math.atan2(Math.sin(obj - V.a), Math.cos(obj - V.a)) * Math.min(1, dt * 1.3); V.v += ((fuera ? 62 : Math.min(62, d * .8)) - V.v) * Math.min(1, dt); V.x += Math.sin(V.a) * V.v * dt; V.z += Math.cos(V.a) * V.v * dt;
      const alto = Math.max(g.hgt(V.x, V.z), c?.aire ? c.y - 20 : g.hgt(p.x, p.z)) + 34 + (fuera ? -V.seg * 6 : 0); V.y += (alto - V.y) * Math.min(1, dt * .9); if (V.seg < -14) { V = null; cu.visible = ro.visible = false; return; }
      const s = Math.sin(V.a), k = Math.cos(V.a); for (let i = 0; i < N; i++) { const [l, a, h] = cuna(i), b = Math.sin(t * 1.1 + i * 1.7) * .8; P.set(V.x + k * l + s * a, V.y + h + b, V.z - s * l + k * a); Q.setFromEuler(E.set(.06 + V.v * .0035, V.a, Math.sin(t * .8 + i) * .04)); cu.setMatrixAt(i, M.compose(P, Q, U)); P.add(new T.Vector3(0, 2.72, -.1).applyQuaternion(Q)); R.setFromAxisAngle(eje, t * 34 + i); ro.setMatrixAt(i, M.compose(P, Q.multiply(R), U)); }
      cu.instanceMatrix.needsUpdate = ro.instanceMatrix.needsUpdate = true; cu.visible = ro.visible = !g.S.inside;
      // de vez en cuando, una salva por delante, lejos de ti y del pueblo cerrado
      if (!fuera && d < 120 && (V.tiro -= dt) < 0) { V.tiro = 3.2 + Math.random() * 3; const w = g.S.wanted; for (let i = 0; i < (op.directo ? 2 : 4); i++) { const [l, a, h] = cuna(i * 2), x = V.x + k * l + s * a, z = V.z - s * l + k * a; arsenal.misil({ x, y: V.y + h, z }, { x: s * 120 + (Math.random() - .5) * 14, y: -14 - Math.random() * 8, z: k * 120 + (Math.random() - .5) * 14 }); } if (g.S.wanted !== w) g.setWanted(w); }
    },
  };
}
