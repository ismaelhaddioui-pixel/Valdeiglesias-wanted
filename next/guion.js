// Herramientas para escribir misiones: ir a un sitio con charla por el camino, peleas, perseguidores en coche, actores para las escenas.
import { Molde } from './molde.js';
const T = window.THREE, R = Math.random;
export function creaGuion(g, op, { arsenal, extra }) {
  const S = g.S, faro = new T.Mesh(new T.CylinderGeometry(2.6, 2.6, 46, 22, 1, true), new T.MeshBasicMaterial({ color: '#ffb400', transparent: true, opacity: .28, side: 2, depthWrite: false })); faro.visible = false; g.scene.add(faro);
  const perros = [], rastro = [], actores = []; let cola = [], tC = 0, tR = 0;
  const P = (id) => typeof id === 'function' ? id() : typeof id === 'string' ? g.POI[id]?.rp ?? g.POI[id] : id;
  const dist = (p) => Math.hypot(p.x - g.player.x, p.z - g.player.z), llano = (p) => p.y ?? g.hgt(p.x, p.z);
  const habla = (L) => { cola = L.slice(); tC = 2.5; };
  const guia = (p) => { g.routeTo(p); faro.position.set(p.x, llano(p) + 22, p.z); faro.visible = true; };
  /** Ir a un sitio, sin reloj. o: { r, charla: [[quién, frase]…], pie, en: () => bool (condición de más), aviso, al } */
  const ve = (id, txt, o = {}) => ({ txt, done: o.done, custom: { begin(st) { st.p = P(id); st.v = 0; guia(st.p); if (o.charla) habla(o.charla); o.al?.(); }, upd(dt, st) {
    if ((st.v += dt) > 6 && !g.uiOpen()) { st.v = 0; g.routeTo(st.p); } if (o.falla?.()) return end('fail'); if (S.inside || dist(st.p) > (o.r ?? 12)) return false; if (o.pie && g.player.car) { if (!st.av) { st.av = 1; g.hint('Bájate del vehículo', 2); } return false; } if (o.en && !o.en()) { if (!st.av) { st.av = 1; g.hint(o.aviso ?? 'Falta algo', 3); } return false; } return end(true); } }, failTxt: o.failTxt });
  const end = (v) => { faro.visible = false; return v; };
  /** Tumbar a n enemigos junto a un sitio. o: { armas: cuántos van armados, arma, sala, mas: segunda oleada } */
  const tumba = (id, n, quien, txt, o = {}) => ({ txt, custom: { begin(st) { st.L = []; st.ola = 0; st.p = P(id); echa(st); }, upd(dt, st) { const v = st.L.filter((b) => b.st !== 'down' && g.brawlers.includes(b)).length; if (!v) { if (o.mas && !st.ola) { st.ola = 1; g.banner('¡VIENEN MÁS!', quien, 1.8); st.n = o.mas; echa(st); return false; } if (o.sala) g.clearEvtFoes(st.L); return true; } if (!o.sala && dist(st.p) > 170) return 'fail'; st.txt = `${txt} · quedan ${v}`; return false; } }, failTxt: 'Has dejado tirados a los tuyos' }), echa = (st) => { const n = st.n ?? st.custom.n0, m = P(st.p), L = g.spawnFoes(m.x, m.z, n, st.custom.quien, st.custom.sala, st.custom.r); if (st.custom.armas) arsenal.arma(L.slice(0, st.custom.armas), .3, st.custom.arma ?? 'pistola'); for (const b of L) { b.evt = true; } st.L.push(...L); };
  const pelea = (...a) => { const s = tumba(...a), o = a[4] ?? {}; Object.assign(s.custom, { n0: a[1], quien: a[2], sala: o.sala, armas: o.armas, arma: o.arma, r: o.r ?? 8 }); return s; };
  /** Escena corta en medio de una misión. */
  const escena = (f) => ({ txt: '…', custom: { begin(st) { st.ok = false; g.playCine(f(), () => { suelta(); st.ok = true; }); }, upd: (dt, st) => st.ok } });
  const haz = (txt, begin, upd, failTxt) => ({ txt, custom: { begin(st) { begin?.(st); }, upd(dt, st) { return upd ? upd(dt, st) : true; } }, failTxt });
  // ---- actores: gente que solo existe durante la escena ----
  function actor(n, look, x, z, yaw = 0, o = {}) { const m = g.personMesh(look[0], look[1], look[2], look[3] ?? '#222', o); if (o.accion) m.userData.accion = { n: o.accion, bucle: true, t: R(), v: 1 }; const c = { name: n, g: m, x, z, yaw, room: o.room }; m.position.set(x, o.y ?? (o.room ? g.IY + .08 : g.hgt(x, z) + .05), z); m.rotation.y = yaw; g.scene.add(m); actores.push(c); return c; }
  const suelta = () => { for (const a of actores) g.scene.remove(a.g); actores.length = 0; };
  // ---- perseguidores en coche: van por tu rastro, así nunca se quedan atascados ----
  function persiguen(n, modelo = 'riverside', { nombre = extra.N.rival, punt = .4, hp = 90, color = '#17181b', lejos = 34 } = {}) {
    for (let i = 0; i < n; i++) { const c = g.makeCar('civil', color); c.nxQ = [modelo, color]; c.mode = 'nx'; c.driver = true; c.keep = false; c.noSteal = true; c.hp = hp; const p = g.player; c.x = p.x - Math.sin(p.yaw) * (lejos + i * 13); c.z = p.z - Math.cos(p.yaw) * (lejos + i * 13); g.placeCar(c); perros.push({ c, k: 0, v: 12, lado: i % 2 ? 1.7 : -1.7, cd: 2 + R() * 2, quiero: 15 + i * 13, perdido: 0 }); }
    g.banner('¡TE SIGUEN!', nombre, 2);
  }
  const huye = (n, modelo, txt, o = {}) => ({ txt, custom: { begin() { persiguen(n, modelo, o); }, upd() { return !perros.length; } } });
  const quitaPerro = (q, i) => { perros.splice(i, 1); const c = q.c; if (g.cars.includes(c)) { c.mode = 'free'; if (!c.fuse) c.driver = false; } };
  function sigue(dt) {
    const p = g.player; if ((tR -= dt) <= 0 && !S.inside) { tR = .12; const u = rastro.at(-1); if (!u || Math.hypot(u.x - p.x, u.z - p.z) > 2.2) { if (u && Math.hypot(u.x - p.x, u.z - p.z) > 60) rastro.length = 0; rastro.push({ x: p.x, z: p.z }); if (rastro.length > 260) rastro.shift(); } }
    for (let i = perros.length - 1; i >= 0; i--) {
      const q = perros[i], c = q.c, d = Math.hypot(c.x - p.x, c.z - p.z); if (!g.cars.includes(c) || c.hp <= 0 || c.burnt || S.inside || S.over > 0) { quitaPerro(q, i); continue; }
      if (d > 230 || p.car?.aire || p.car?.agua) { if ((q.perdido += dt) > 5) { g.removeCar(c); perros.splice(i, 1); if (!perros.length) g.hint('Los has perdido', 2); continue; } } else q.perdido = 0;
      let k = -1, md = 1e9; for (let j = 0; j < rastro.length; j++) { const a = Math.hypot(rastro[j].x - c.x, rastro[j].z - c.z); if (a < md) { md = a; k = j; } } const t = rastro[Math.min(rastro.length - 1, k + 3)] ?? p, vp = Math.hypot(p.vx ?? 0, p.vz ?? 0) || Math.hypot(p.car?.vx ?? 0, p.car?.vz ?? 0), yw = Math.atan2(t.x - c.x, t.z - c.z), giro = Math.atan2(Math.sin(yw - c.yaw), Math.cos(yw - c.yaw)); const meta = Math.min(46, Math.max(d < q.quiero * .7 ? 0 : 5, vp + (d - q.quiero) * .45)); q.v += Math.max(-14 * dt, Math.min(9 * dt, meta - q.v)); c.yaw += giro * Math.min(1, dt * (2 + q.v * .12)); c.vx = Math.sin(c.yaw) * q.v; c.vz = Math.cos(c.yaw) * q.v; c.x += c.vx * dt; c.z += c.vz * dt; c.fw = q.v; c.steer = giro; if (md > 14) { c.x += (t.x - c.x) * dt; c.z += (t.z - c.z) * dt; }
      for (const o of g.cars) if (o !== c && !o.aire && Math.abs(o.x - c.x) < 4 && Math.abs(o.z - c.z) < 4) { const a = c.x - o.x, b = c.z - o.z, l = Math.hypot(a, b) || 1; if (l < 2.6) { if (o === p.car && !(q.gol > 0)) { q.gol = 1; g.sacude(.35); g.uiSnd('hurt'); c.hp -= 14 + vp * .4; } c.x += a / l * (2.6 - l); c.z += b / l * (2.6 - l); } } q.gol = (q.gol ?? 0) - dt; g.placeCar(c);
      if ((q.cd -= dt) <= 0 && d < 55 && !g.uiOpen() && !g.cine) { q.cd = .7 + R() * 1.7; arsenal.enemigo({ x: c.x + Math.cos(c.yaw), y: g.hgt(c.x, c.z) + 1.3, z: c.z - Math.sin(c.yaw) }, .32, 5); }
    }
  }
  // cajas que se recogen
  const cosas = []; function caja(x, z, color = '#8a6440', al, y) { const m = new Molde(); m.caja(0, 0, 0, 1.1, .8, .8, color); m.caja(0, .8, 0, 1.16, .06, .86, '#2b2f34'); m.caja(0, .3, .41, .5, .2, .02, '#efede6'); const o = new T.Mesh(m.hecho(), g.matCar); o.position.set(x, y ?? g.hgt(x, z), z); o.castShadow = true; o.userData.nxP = true; g.scene.add(o); const q = { o, x, z, al }; cosas.push(q); return q; }
  const recoge = (txt, f) => ({ txt, custom: { begin(st) { st.L = f().map(([x, z, c, y]) => caja(x, z, c, null, y)); st.n = st.L.length; }, upd(dt, st) { for (const q of [...st.L]) if (dist(q) < (g.player.car ? 5 : 2.4) && !S.inside) { g.scene.remove(q.o); st.L.splice(st.L.indexOf(q), 1); cosas.splice(cosas.indexOf(q), 1); g.uiSnd('click'); g.beep(880, .08, 'triangle', .2); } st.txt = `${txt} · ${st.n - st.L.length}/${st.n}`; if (st.L[0]) { faro.position.set(st.L[0].x, st.L[0].o.position.y + 20, st.L[0].z); faro.visible = true; } return st.L.length ? false : end(true); } } });
  return {
    ve, pelea, escena, haz, huye, recoge, actor, suelta, persiguen, habla, perros, faro, guia, P, dist, fin: end,
    limpia() { faro.visible = false; cola = []; for (const q of perros.splice(0)) if (g.cars.includes(q.c)) g.removeCar(q.c); for (const q of cosas.splice(0)) g.scene.remove(q.o); suelta(); },
    antes(dt) { if (!(dt > 0)) return; if (cola.length && !g.cine && !g.uiOpen() && !S.inside && (tC -= dt) <= 0) { const [w, t] = cola.shift(); g.hint(`${w === 'Tú' ? (S.name || extra.N.prota) : w}: «${t}»`, 2.6 + t.length * .045); tC = 3.6 + t.length * .055; } sigue(dt); if (faro.visible) faro.material.opacity = .2 + Math.sin(performance.now() / 260) * .07; },
  };
}
