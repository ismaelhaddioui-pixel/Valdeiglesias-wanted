// Apuntar por encima del hombro: la cámara de los juegos de grupo (airsoft, caza) y a qué le da el tiro.
const T = globalThis.window?.THREE;
/** ¿Pasa el segmento a→b por el rectángulo r = [x, z, ancho, fondo]? */
export function corta(a, b, r) { let t0 = 0, t1 = 1; for (const [o, d, c, m] of [[a.x, b.x - a.x, r[0], r[2] / 2], [a.z, b.z - a.z, r[1], r[3] / 2]]) { if (Math.abs(d) < 1e-9) { if (Math.abs(o - c) > m) return false; continue; } let u = (c - m - o) / d, v = (c + m - o) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return false; } return true; }
/** El más centrado de L (con x, y, z, r) para el rayo O + D·l, o null. */
export function alcanza(O, D, L, max = 90, holgura = 1) { let q = null, nota = 1; for (const o of L) { const x = o.x - O.x, y = o.y - O.y, z = o.z - O.z, l = x * D.x + y * D.y + z * D.z; if (l < .5 || l > max) continue; const e = Math.hypot(x - D.x * l, y - D.y * l, z - D.z * l) / ((o.r + l * .012) * holgura); if (e < nota) { nota = e; q = o; } } return q; }
export function creaPunteria(g) {
  const p = g.player, O = T && new T.Vector3(), D = T && new T.Vector3(), tac = globalThis.document?.body.classList.contains('touch');
  return { O, D, holgura: tac ? 2.1 : 1.25,
    camara(cam) { const vi = window.__next?.vista; if (vi?.primera) { const a = g.camS.yaw; vi.oculta(p.g); vi.ojos(cam, p.x + Math.sin(a) * .1, p.y + 1.63, p.z + Math.cos(a) * .1, a, Math.max(-1.2, Math.min(1.1, -(g.camS.pitch - .3) * 1.1)), 0, 64); O.copy(vi.O); D.copy(vi.F); return; } const a = g.camS.yaw, b = -(g.camS.pitch - .3) * 1.1, s = Math.sin(a), c = Math.cos(a), cb = Math.cos(b); D.set(s * cb, Math.sin(b), c * cb); const y = p.y + 1.85; O.set(p.x - s * cb * 2.9 - c * .75, Math.max(y - D.y * 2.6, g.hgt(p.x - s * 2.9, p.z - c * 2.9) + .4), p.z - c * cb * 2.9 + s * .75); cam.position.copy(O); cam.up.set(0, 1, 0); cam.lookAt(O.x + D.x, O.y + D.y, O.z + D.z); if (cam.fov !== 60) { cam.fov = 60; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); } };
}
