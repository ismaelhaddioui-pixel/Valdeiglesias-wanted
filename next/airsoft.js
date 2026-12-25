// Airsoft en el polígono de Ávila: dos equipos, barricadas y bolitas. Contra bots si juegas solo; contra los tuyos si hay sala.
import { alcanza, corta } from './punteria.js';
const T = globalThis.window?.THREE, R = Math.random, lim = (v, a, b) => Math.max(a, Math.min(b, v));
export const CAMPO = [-1157, -70], MED = [31, 22];
/** Barricadas: [x, z, ancho, fondo, alto, color]. El campo es simétrico para que nadie se queje. */
export const MUROS = [[0, 0, 7, 2.4, 2.5, '#b8421f'], [0, 8.500, 2.4, 6, 2.5, '#1f5a8a'], [0, -8.500, 2.4, 6, 2.5, '#3f7f5a'], [-9, 4, 4, 1, 1.5, '#8a6238'], [9, -4, 4, 1, 1.5, '#8a6238'], [-9, -7, 1, 5, 1.7, '#6d6a62'], [9, 7, 1, 5, 1.7, '#6d6a62'], [-15, 11, 5, 2.4, 2.5, '#c9a227'], [15, -11, 5, 2.4, 2.5, '#c9a227'], [-16, -1, 1.2, 5, 1.6, '#8a6238'], [16, 1, 1.2, 5, 1.6, '#8a6238'], [-15, -14, 4, 1, 1.5, '#6d6a62'], [15, 14, 4, 1, 1.5, '#6d6a62'], [-22, 6, 3, 1, 1.4, '#59634a'], [22, -6, 3, 1, 1.4, '#59634a'], [-22, -7, 3, 1, 1.4, '#59634a'], [22, 7, 3, 1, 1.4, '#59634a']];
export const ve = (a, b) => !MUROS.some((m) => m[4] > 1.45 && corta(a, b, m));
const EQ = [['Rojos', '#c9301f'], ['Azules', '#1f6fd0']], PIQUES = ['¡Eso ha rebotado!', '¡Tramposo!', '¡En el culo no vale!', '¡Me ha dado en el móvil!', '¡Tiempo, que se me ha caído la lentilla!', '¡Mi madre tiraba mejor!'];

export function creaAirsoft(g, op, { obrador: O, arsenal, punteria: P }) {
  const p = g.player, S = g.S, [X, Z] = CAMPO; let J = null, gun = null, t = 0;
  const sitio = O.pon({ id: 'airsoft', n: 'Airsoft El Polígono', x: X, z: Z, yaw: 0, r: 34, lejos: 420, haz(k) {
    const m = k.mol(''); k.mol('tierra').caja(0, -.6, 0, 66, .64, 48, '#a58d68'); k.valla([[-MED[0], -MED[1]], [MED[0], -MED[1]], [MED[0], MED[1]], [4, MED[1]]], 3, '#59634a', true); k.valla([[-4, MED[1]], [-MED[0], MED[1]], [-MED[0], -MED[1]]], 3, '#59634a', true);
    for (const [x, z, w, d, h, c] of MUROS) { k.caja('', x, 0, z, w, h, d, c); if (h > 2) { const L = w > d; for (let i = 0; i < 8; i++) { const u = -.5 + (i + .5) / 8; for (const s of [-1, 1]) m.caja(x + (L ? u * w : s * w / 2), .15, z + (L ? s * d / 2 : u * d), L ? .14 : .07, h - .3, L ? .07 : .14, c); } } else for (let i = 0; i < 3; i++) m.tubo(x + (w > d ? (i - 1) * w / 3 : 0), h, z + (w > d ? 0 : (i - 1) * d / 3), .3, .3, .22, '#1b1b1d', 0, 0, 0, 12); }
    for (const [s, c] of [[-1, '#c9301f'], [1, '#1f6fd0']]) { m.caja(s * 28, .02, 0, 4, .04, 14, c); k.tubo('', s * 29.5, 0, 0, .06, .06, 5, '#c9ccd0', 6); m.caja(s * 29.5 - s * .8, 3.9, 0, 1.5, 1, .05, c); }
    for (let i = 0; i < 26; i++) { const x = (R() - .5) * 58, z = (R() - .5) * 40; m.bola(x, .06, z, .1 + R() * .12, ['#e8d23a', '#e0533b', '#3f8fd8'][i % 3], .3, 6); }
    k.cartel('AIRSOFT EL POLÍGONO', 0, 3.4, MED[1] + .1, 8, '#59634a', '#fff', 0, true); k.persona(-5.500, MED[1] + 2, 0, 'Hablar', ['#59634a', '#c98e68', '#2b2f34', '#1b1512']); k.puerta(0, MED[1] + 1.6, 3, 'Jugar al airsoft', 'JUGAR', () => window.__next.grupo.empieza('airsoft'));
  } });
  g.POI.airsoft = { id: 'airsoft', name: 'Airsoft El Polígono', x: X, z: Z, kind: 'nx', rp: { x: X, z: Z + MED[1] + 5 } };
  const Y = () => sitio.k.Y0, base = (e, i = 0) => [(e ? 1 : -1) * 27.5, -6 + (i % 4) * 4];
  function mete(o, r = .45) { o.x = lim(o.x, -MED[0] + .8, MED[0] - .8); o.z = lim(o.z, -MED[1] + .8, MED[1] - .8); for (const m of MUROS) { const cx = lim(o.x, m[0] - m[2] / 2, m[0] + m[2] / 2), cz = lim(o.z, m[1] - m[3] / 2, m[1] + m[3] / 2), dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz); if (d < r) { if (d > 1e-3) { o.x = cx + dx / d * r; o.z = cz + dz / d * r; } else o.x += (o.x > m[0] ? 1 : -1) * r; } } }
  function meta(b) { const s = b.e ? 1 : -1, m = MUROS[R() * MUROS.length | 0]; b.mx = m[0] + s * (m[2] / 2 + .8); b.mz = m[1] + (R() - .5) * m[3]; b.pa = .6 + R() * 1.6; }
  function bot(e, i) { const [x, z] = base(e, i), G = g.personMesh(EQ[e][1], g.pickM(g.SKINS), '#3a4030', '#1b1512', { cap: EQ[e][1], mujer: i === 1 }); g.scene.add(G); const b = { e, i, x, z, g: G, yaw: 0, fuera: 0, cd: 1 + R(), ap: 0 }; const a = new T.Mesh(arsenal.forma('fusil'), g.matCar); a.position.set(.12, 1.22, .3); a.userData.nxP = true; G.add(a); meta(b); J.B.push(b); }
  const local = (o) => ({ x: o.x - X, z: o.z - Z });
  function bola(a, f, c) { arsenal.traza(a, f, c); }
  function elimina(b) { b.fuera = 3.2; b.g.userData.accion = { n: 'Brazos', bucle: true, t: 0, v: 1.4 }; if (R() < .4) J.dice?.(PIQUES[R() * PIQUES.length | 0]); }
  function tocado(quien) { if (J.fuera > 0) return; J.fuera = 2.6; J.L[1 - J.e]++; J.caidas++; g.sacude(.5); g.uiSnd('hurt'); g.hint(`${quien ?? 'Un contrario'}: «${PIQUES[R() * PIQUES.length | 0]}» Vuelves a tu base`, 2.4); }
  function aBase() { const [x, z] = base(J.e, J.i); p.x = X + x; p.z = Z + z; p.y = Y() + .05; p.vx = p.vz = 0; g.camS.yaw = J.e ? -Math.PI / 2 : Math.PI / 2; g.camS.pitch = .3; }
  return {
    get on() { return !!J; }, get J() { return J; }, sitio, EQ, tocado: (n) => J && tocado(n),
    /** o: { equipo, puesto, bots, amigos(): [{id, i, n, x, z, e}], alDar(i), dice(t) } */
    empieza(o) { O.levanta(sitio); if (p.car) g.enterExit(); J = { ...o, e: o.equipo ?? 0, i: o.puesto ?? 0, B: [], L: [0, 0], mios: 0, caidas: 0, cd: 0, fuera: 0 }; if (o.bots) for (let i = 0; i < (op.directo ? 6 : 7); i++) bot(i < (op.directo ? 3 : 4) ? 1 - J.e : J.e, i); gun ??= new T.Mesh(arsenal.forma('fusil'), g.matCar); gun.userData.nxP = true; g.scene.add(gun); aBase(); if (S.wanted) g.setWanted(0); },
    acaba() { if (!J) return; for (const b of J.B) g.scene.remove(b.g); g.scene.remove(gun); const r = { mios: J.mios, L: J.L, e: J.e, caidas: J.caidas }; J = null; p.g.userData.accion = null; p.x = X; p.z = Z + MED[1] + 3; p.y = g.hgt(p.x, p.z); return r; },
    camara: (cam) => P.camara(cam),
    dispara() {
      if (!J) return false; if (J.cd > 0 || J.fuera > 0 || g.uiOpen()) return true; J.cd = .13; g.beep(1500, .025, 'square', .05); g.sacude(.05); const o = { x: p.x + P.D.x * .7, y: p.y + 1.45, z: p.z + P.D.z * .7 }, L = [...J.B.filter((b) => b.e !== J.e && b.fuera <= 0).map((b) => ({ x: X + b.x, y: Y() + 1.1, z: Z + b.z, r: .62, b })), ...(J.amigos?.() ?? []).filter((a) => a.e !== J.e).map((a) => ({ x: a.x, y: Y() + 1.1, z: a.z, r: .7, a }))].filter((q) => ve(local(p), local(q)));
      const q = alcanza(P.O, P.D, L, 60, P.holgura), f = q ?? { x: P.O.x + P.D.x * 45, y: Math.max(Y() + .1, P.O.y + P.D.y * 45), z: P.O.z + P.D.z * 45 }; bola(o, f, [1, .9, .2]); if (!q) return true; if (q.b) { elimina(q.b); J.L[J.e]++; J.mios++; } else { if ((J.ult ??= {})[q.a.id] > t) return true; J.ult[q.a.id] = t + 3; J.L[J.e]++; J.mios++; J.alDar?.(q.a.i); } g.uiSnd('pickup'); return true;
    },
    antes(dt) {
      if (!J || !(dt > 0)) return; t += dt; J.cd -= dt; const y = Y(), l = local(p); if (J.fuera > 0) { p.vx = p.vz = 0; if ((J.fuera -= dt) <= 0) aBase(); } else { const q = { ...l }; mete(q); if (Math.hypot(q.x - l.x, q.z - l.z) > .02) { p.x = X + q.x; p.z = Z + q.z; } }
      p.yaw = g.camS.yaw; const s = Math.sin(p.yaw), c = Math.cos(p.yaw); gun.visible = J.fuera <= 0; gun.position.set(p.x + s * .35 - c * .16, p.y + 1.3, p.z + c * .35 + s * .16); gun.rotation.order = 'YXZ'; gun.rotation.set(-Math.asin(lim(P.D.y, -1, 1)), p.yaw, 0);
      for (const b of J.B) {
        const u = b.g.userData; if (b.fuera > 0) { b.fuera -= dt; const [bx, bz] = base(b.e, b.i), d = Math.hypot(bx - b.x, bz - b.z); if (d > 1) { b.x += (bx - b.x) / d * 5 * dt; b.z += (bz - b.z) / d * 5 * dt; b.yaw = Math.atan2(bx - b.x, bz - b.z); mete(b); } if (b.fuera <= 0) { u.accion = null; meta(b); } }
        else {
          let q = null, bd = 34; const pr = (o, r) => { const d = Math.hypot(o.x - b.x, o.z - b.z); if (d < bd && ve(b, o)) { bd = d; q = r; } }; if (b.e !== J.e && J.fuera <= 0) pr(l, { yo: 1, ...l }); for (const o of J.B) if (o.e !== b.e && o.fuera <= 0) pr(o, o);
          if (q) { b.yaw += Math.atan2(Math.sin(Math.atan2(q.x - b.x, q.z - b.z) - b.yaw), Math.cos(Math.atan2(q.x - b.x, q.z - b.z) - b.yaw)) * Math.min(1, dt * 8); b.ap += dt; if ((b.cd -= dt) < 0 && b.ap > .55) { b.cd = .32 + R() * .4; const da = R() < (q.yo ? .13 : .2) * (1 - bd / 60) * (q.yo && Math.hypot(p.vx, p.vz) > 4 ? .6 : 1), e = da ? 0 : .5 + R(); bola({ x: X + b.x, y: y + 1.35, z: Z + b.z }, { x: X + q.x + (R() - .5) * 2 * e, y: y + 1.1 + e * .4, z: Z + q.z + (R() - .5) * 2 * e }, b.e ? [.4, .7, 1] : [1, .45, .3]); if (da) { if (q.yo) tocado(); else { elimina(q); J.L[b.e]++; } } } } else b.ap = 0;
          const dx = b.mx - b.x, dz = b.mz - b.z, d = Math.hypot(dx, dz); let v = 0; if (d < .9 || b.pega > 1.2) { b.pega = 0; if ((b.pa -= dt) < 0) meta(b); } else if (!q || b.i % 2) { v = q ? 2.2 : 3.6; const ox = b.x, oz = b.z; b.x += dx / d * v * dt; b.z += dz / d * v * dt; mete(b); const m = Math.hypot(b.x - ox, b.z - oz); if (m < v * dt * .4) b.pega = (b.pega ?? 0) + dt; if (!q) b.yaw = Math.atan2(dx, dz); } const n = v > 3 ? 'Jog' : v ? 'Walk' : 'Apunta'; if (u.accion?.n !== n) u.accion = { n, bucle: true, t: 0, v: 1 };
        } b.g.position.set(X + b.x, y + .04, Z + b.z); b.g.rotation.y = b.yaw;
      }
    },
  };
}
