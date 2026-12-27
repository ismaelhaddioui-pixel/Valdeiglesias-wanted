// Coches con peso: la carrocería se inclina sobre la suspensión, el coche arrastra inercia y la chapa se abolla.
// No cambia las cuentas del juego: antes de pintar se inclina la malla y después se deja como estaba.
import { muelle, limita } from './fisica.js';

const T = window.THREE;

export function creaCoches(g, op) {
  const est = new Map(), tocados = [];
  let lim = 0;

  function abolla(car, e, dx, dz, golpe) {
    const m = car.mesh; if (!m.geometry?.attributes.position || car.bike || car.agua || car.aire || car.tren) return;
    if (e.geo !== m.geometry) {
      e.geo?.dispose(); e.orig = m.geometry; const geo = e.orig.clone(), p = e.orig.attributes.position, n = e.orig.attributes.normal;
      // los modelos vienen comprimidos: posiciones y normales se pasan a números normales para poder moverlas
      for (const [k, a] of [['position', p], ['normal', n]]) if (a) { const f = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); } geo.setAttribute(k, new T.BufferAttribute(f, 3)); }
      geo.computeBoundingBox(); geo.computeBoundingSphere(); e.geo = m.geometry = geo; e.golpes = 0;
    }
    if (e.golpes++ > 14) return;
    const geo = e.geo, bb = geo.boundingBox, P = geo.attributes.position, N = geo.attributes.normal;
    const hx = (bb.max.x - bb.min.x) / 2, hz = (bb.max.z - bb.min.z) / 2, k = Math.min(hx / (Math.abs(dx) + 1e-3), hz / (Math.abs(dz) + 1e-3));
    const cx = dx * k + (Math.random() - .5) * .5, cz = dz * k + (Math.random() - .5) * .3, cy = bb.min.y + (bb.max.y - bb.min.y) * .38, fondo = limita((golpe - 4) * .016, .05, .3), R = .85 + fondo;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), d = Math.hypot(x - cx, (y - cy) * 1.2, z - cz); if (d > R) continue;
      const c = (1 - d / R) ** 1.3, r = .65 + .35 * Math.sin(x * 23 + y * 31) * Math.sin(z * 27 + y * 17);
      P.setXYZ(i, x - dx * fondo * c * r, y - fondo * c * .12, z - dz * fondo * c * r);
      if (N) { const nx = N.getX(i) + Math.sin(y * 41 + z * 13) * c * .5, ny = N.getY(i) + Math.sin(x * 37) * c * .5, nz = N.getZ(i) + Math.sin(x * 29 + y * 19) * c * .5, l = Math.hypot(nx, ny, nz) || 1; N.setXYZ(i, nx / l, ny / l, nz / l); }
    }
    P.needsUpdate = true; if (N) N.needsUpdate = true;
  }

  const api = {
    est, /** Aviso de golpe fuerte (coche, estado, dirección en el coche, cambio de velocidad). Lo usa next/solidos.js. */ alGolpe: null,
    antes(dt, cam) {
      tocados.length = 0;
      if (dt <= 0) return;
      for (const car of g.cars) {
        const m = car.mesh; if (!m) continue;
        let e = est.get(car); if (!e) est.set(car, e = { r: { x: 0, v: 0 }, p: { x: 0, v: 0 }, h: { x: 0, v: 0 }, vx: car.vx, vz: car.vz, al: 0, af: 0, vy: 0, y: m.position.y, hp: car.hp, x: car.x, z: car.z });
        // el juego lo ha puesto en otro sitio: la suspensión empieza de cero
        if (Math.hypot(car.x - e.x, car.z - e.z) > 4) { e.r.x = e.r.v = e.p.x = e.p.v = e.h.x = e.h.v = e.al = e.af = e.vy = 0; e.vx = car.vx; e.vz = car.vz; e.y = m.position.y; }
        e.x = car.x; e.z = car.z;
        const dvx = car.vx - e.vx, dvz = car.vz - e.vz, dv = Math.hypot(dvx, dvz), f0 = Math.sin(car.yaw), f1 = Math.cos(car.yaw);
        const lejos = Math.hypot(car.x - cam.position.x, car.z - cam.position.z) > 90;
        // golpe: la velocidad cambia mucho más de lo que puede frenar un coche
        if (op.abolladuras && !lejos && dv > 5 + 30 * dt && dv < 60 && car.hp < e.hp) { const lx = (dvx * f1 - dvz * f0) / -dv, lz = (dvx * f0 + dvz * f1) / -dv; abolla(car, e, lx, lz, dv); api.alGolpe?.(car, e, lx, lz, dv); }
        if (e.geo && ((car.hp >= 100 && e.hp < 100) || m.geometry !== e.geo)) { if (m.geometry === e.geo) m.geometry = e.orig; e.geo.dispose(); e.geo = null; } // taller, o el juego le ha cambiado el modelo
        e.hp = car.hp;
        const ax = limita((car.vx - e.vx) / dt, -22, 22), az = limita((car.vz - e.vz) / dt, -22, 22); e.vx = car.vx; e.vz = car.vz;
        if (!op.peso || lejos || car.bike || car.agua || car.aire || car.tren || !m.visible) continue;
        const s = 1 - Math.exp(-12 * dt); e.al += (-ax * f1 + az * f0 - e.al) * s; e.af += (ax * f0 + az * f1 - e.af) * s;
        const vy = limita((m.position.y - e.y) / dt, -8, 8), ay = limita(vy - e.vy, -3, 3); e.vy = vy; e.y = m.position.y;
        const k = car.isTruck ? .6 : 1;
        const br = car === g.player.car ? (window.__next?.campo?.suelo.brinca ?? 0) * Math.min(1, Math.hypot(car.vx, car.vz) / 9) : 0; if (br) { e.bt = (e.bt ?? 0) + Math.hypot(car.vx, car.vz) * dt; e.h.v += (Math.sin(e.bt * 1.9) + Math.sin(e.bt * 4.7 + 1)) * br * 2.6 * dt; e.r.v += Math.sin(e.bt * 1.3 + 2) * br * 1.5 * dt; e.p.v += Math.sin(e.bt * 2.3) * br * 1.1 * dt; } // baches
        e.h.v -= ay * .22; muelle(e.h, 0, 11, .3, dt); e.h.x = limita(e.h.x, -.09, .09);
        const roll = muelle(e.r, limita(-e.al * .0115 * k, -.12, .12), 9, .34, dt), pitch = muelle(e.p, limita(-e.af * .0058 * k, -.08, .08), 10, .32, dt);
        if (Math.abs(roll) + Math.abs(pitch) + Math.abs(e.h.x) < 2e-4) continue;
        tocados.push([m, m.rotation.x, m.rotation.z, m.position.y]);
        m.rotation.x += pitch; m.rotation.z += roll; m.position.y += e.h.x;
      }
      if ((lim += dt) > 5) { lim = 0; const vivos = new Set(g.cars); for (const [c, e] of est) if (!vivos.has(c)) { e.geo?.dispose(); est.delete(c); } }
    },
    despues() { for (const [m, x, z, y] of tocados) { m.rotation.x = x; m.rotation.z = z; m.position.y = y; } },
  };
  return api;
}
