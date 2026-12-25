// Armas: modelos con forma de arma, cuatro nuevas (fusil, precisión, granadas y cócteles), disparar desde el coche o la lancha y que
// los demás también disparen. Los daños, la munición y la rueda siguen siendo los del juego.
import { Molde } from './molde.js';
const T = window.THREE, lim = (v, a, b) => Math.max(a, Math.min(b, v)), gira = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const N = '#17191c', G = '#3b4046', C = '#8a8f96', M = '#5a3a22';
// cada arma mira a +z, con la empuñadura en el origen
const HACE = {
  porra: (m) => m.barra([0, 0, -.08], [0, 0, .52], .02, N, 10).tubo(0, 0, .02, .013, .013, .1, N, 0, 0, Math.PI / 2), navaja: (m) => m.caja(0, -.014, -.06, .018, .028, .12, M).caja(0, -.012, .11, .004, .022, .13, C).caja(0, -.012, .055, .02, .026, .012, C),
  bate: (m) => { m.pon(new T.LatheGeometry([[.02, 0], [.022, .02], [.014, .04], [.015, .28], [.03, .58], [.034, .8], [.026, .86], [0, .87]].map((q) => new T.Vector2(...q)), 14).rotateX(Math.PI / 2), '#b98a52', 0, 0, -.12); m.barra([0, 0, -.1], [0, 0, .12], .0165, N, 10); },
  machete: (m) => { m.caja(0, -.02, -.06, .022, .036, .14, N); m.caja(0, -.018, .28, .004, .055, .46, C); m.caja(0, .005, .5, .004, .035, .06, C, 0, .4); },
  taser: (m) => { m.caja(0, -.1, 0, .032, .12, .045, N, 0, -.16); m.caja(0, .0, .055, .038, .06, .17, '#e2b714'); m.caja(0, .006, .145, .034, .045, .02, N); },
  pistola: (m) => { m.caja(0, -.1, -.004, .028, .115, .044, N, 0, -.2); m.caja(0, .018, .06, .028, .034, .19, G); m.caja(0, -.002, .05, .026, .022, .16, N); m.tubo(0, .036, .155, .007, .007, .012, N, 0, Math.PI / 2); m.caja(0, .052, -.02, .008, .008, .008, C); m.caja(0, .052, .145, .005, .008, .006, C); m.caja(0, -.03, .042, .006, .026, .05, N); },
  revolver: (m) => { m.caja(0, -.1, -.01, .026, .11, .04, M, 0, -.3); m.caja(0, .0, .03, .024, .05, .1, C); m.tubo(0, .024, .0, .024, .024, .055, C, 0, Math.PI / 2, 0, 12); m.tubo(0, .034, .06, .011, .011, .17, C, 0, Math.PI / 2); m.caja(0, .045, .15, .006, .012, .16, C); m.caja(0, .04, -.03, .008, .024, .012, C, 0, -.4); },
  escopeta: (m) => { m.caja(0, -.06, -.24, .034, .085, .26, M, 0, .14); m.caja(0, -.015, -.02, .038, .062, .2, G); m.tubo(0, .03, .08, .012, .012, .56, N, 0, Math.PI / 2); m.tubo(0, .002, .08, .011, .011, .44, N, 0, Math.PI / 2); m.caja(0, -.018, .29, .042, .042, .16, M); m.caja(0, -.08, -.06, .026, .08, .034, M, 0, -.35); },
  subfusil: (m) => { m.caja(0, -.012, .04, .04, .062, .24, N); m.caja(0, -.11, -.012, .028, .11, .04, N, 0, -.2); m.caja(0, -.17, .085, .022, .17, .034, G, 0, .1); m.tubo(0, .02, .16, .013, .013, .1, G, 0, Math.PI / 2); m.caja(0, .05, .02, .014, .016, .13, G); m.barra([-.014, .01, -.08], [-.014, .01, -.26], .006, G); m.barra([.014, .01, -.08], [.014, .01, -.26], .006, G); m.caja(0, -.05, -.265, .04, .075, .012, N); },
  fusil: (m) => { m.caja(0, -.05, -.24, .034, .1, .19, N, 0, .06); m.caja(0, -.02, -.1, .03, .05, .12, G); m.caja(0, -.02, .05, .042, .066, .24, G); m.caja(0, -.11, -.012, .028, .105, .04, N, 0, -.25); m.caja(0, -.17, .1, .026, .16, .05, N, 0, .24); m.caja(0, -.005, .3, .046, .056, .27, '#4a3a22'); m.tubo(0, .022, .43, .01, .01, .2, N, 0, Math.PI / 2); m.tubo(0, .022, .6, .015, .015, .055, N, 0, Math.PI / 2); m.caja(0, .046, .06, .02, .012, .3, N); m.caja(0, .058, .05, .03, .036, .07, N); m.caja(0, .046, .42, .008, .04, .01, N); },
  precision: (m) => { m.caja(0, -.06, -.26, .038, .105, .25, M, 0, .08); m.caja(0, -.02, .06, .04, .056, .42, M); m.caja(0, -.1, -.03, .03, .09, .04, M, 0, -.4); m.tubo(0, .03, .12, .013, .01, .68, N, 0, Math.PI / 2); m.tubo(0, .03, .78, .017, .017, .07, N, 0, Math.PI / 2); m.tubo(0, .085, -.08, .017, .017, .26, N, 0, Math.PI / 2, 0, 12); m.tubo(0, .085, .16, .026, .026, .07, N, 0, Math.PI / 2, 0, 12); m.caja(0, .045, .0, .012, .03, .02, N); m.caja(0, .045, .1, .012, .03, .02, N); m.barra([0, .03, -.02], [.06, .02, -.03], .006, C); },
  granada: (m) => { m.bola(0, 0, .02, .042, '#46552f', 1.2); m.tubo(0, .045, .02, .016, .014, .03, C); m.caja(.012, .02, .045, .012, .055, .006, C); }, molotov: (m) => { m.pon(new T.LatheGeometry([[0, 0], [.036, 0], [.037, .13], [.014, .18], [.013, .24], [0, .24]].map((q) => new T.Vector2(...q)), 14), '#3c5a2c', 0, -.1, .02); m.caja(0, .13, .02, .02, .07, .016, '#e8dcc0', .4, .3); },
};
const NUEVAS = {
  fusil: { n: 'Fusil', gun: 1, dmg: 42, ammo: 1, cd: .115, range: 85, cone: .12, ic: 'crosshair' }, precision: { n: 'Rifle de precisión', gun: 1, dmg: 190, ammo: 3, cd: 1.3, range: 260, cone: .035, ic: 'crosshair' },
  granada: { n: 'Granadas', lanza: 1, cd: .9, ic: 'bomb' }, molotov: { n: 'Cócteles', lanza: 1, cd: .9, ic: 'flame' },
};
const PRECIO = { fusil: 2600, precision: 3800, granada: 90, molotov: 45 };
export function creaArsenal(g, op) {
  const geos = {}; let puesta = null, mira = 0, ult = 0, listo = false, apunta = 0; const W = g.WEAP, tac = document.body.classList.contains('touch');
  Object.assign(W, NUEVAS); g.W_ORDER.push(...Object.keys(NUEVAS)); for (const k in PRECIO) { g.ITEMS['w_' + k] = { n: W[k].n + (W[k].lanza ? ' (3 uds.)' : ' (arma)'), p: PRECIO[k], k: 'arma' }; g.SHOPS.camello?.items.push('w_' + k); }
  // trazadoras y fogonazos: una sola orden de dibujo
  const K = 28, TG = new T.BufferGeometry(), tp = new Float32Array(K * 6), tc = new Float32Array(K * 6), tv = new Float32Array(K); let ti = 0; TG.setAttribute('position', new T.BufferAttribute(tp, 3)); TG.setAttribute('color', new T.BufferAttribute(tc, 3)); const TM = new T.LineSegments(TG, new T.LineBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); TM.frustumCulled = false; TM.visible = false; g.scene.add(TM);
  const FO = Array.from({ length: 5 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: g.smokeMat.map, color: '#ffc861', blending: T.AdditiveBlending, transparent: true, depthWrite: false })); s.visible = false; s.userData.t = 0; g.scene.add(s); return s; }); let fi = 0;
  const cruz = document.createElement('div'); cruz.id = 'nxMira'; cruz.innerHTML = '<i></i>'; const st = document.createElement('style'); st.textContent = '#nxMira{position:fixed;left:50%;top:50%;width:26px;height:26px;margin:-13px;pointer-events:none;display:none;z-index:6}#nxMira:before,#nxMira:after{content:"";position:absolute;background:linear-gradient(90deg,#fffc 0 7px,#0000 7px 19px,#fffc 19px);left:0;right:0;top:12px;height:2px}#nxMira:after{transform:rotate(90deg)}#nxMira i{position:absolute;left:12px;top:12px;width:2px;height:2px;background:#ff5a3c}#nxMira.on{display:block}#nxMira.z{width:min(78vh,78vw);height:min(78vh,78vw);margin:calc(min(78vh,78vw)/-2);border-radius:50%;box-shadow:0 0 0 200vmax #05070a;border:3px solid #05070a}#nxMira.z:before,#nxMira.z:after{background:#111c;top:50%;height:1px}'; document.head.append(st); document.body.append(cruz);
  function traza(a, b, c = [1, .85, .5]) { const k = ti++ % K; tp.set([a.x, a.y, a.z, b.x, b.y, b.z], k * 6); tc.set([...c, ...c.map((v) => v * .25)], k * 6); tv[k] = .075; TM.visible = true; TG.attributes.position.needsUpdate = TG.attributes.color.needsUpdate = true; }
  function fogonazo(x, y, z, r = .5) { const s = FO[fi++ % FO.length]; s.position.set(x, y, z); s.scale.setScalar(r * (.8 + Math.random() * .5)); s.material.rotation = Math.random() * 6; s.visible = true; s.userData.t = .05; }
  // ---- explosiones y fuego ----
  const vuelan = [], charcos = [];
  function revienta(x, y, z, r = 8, dano = 130) {
    g.puff(g.fireMat, x, y + .6, z, op.directo ? 6 : 14, { s0: 1, s1: 2.6, vy0: 1, vy1: 5, life: .7, spread: 5 }); g.puff(g.smokeMat, x, y + 1, z, op.directo ? 4 : 9, { s0: 1.2, s1: 2.8, vy0: 1.5, vy1: 4, life: 2.2, grow: 1.4, spread: 3 }); fogonazo(x, y + 1, z, 9); FO[(fi - 1) % FO.length].userData.t = .12; g.sfxShot(); g.sfxShot(); const p = g.player, dp = Math.hypot(p.x - x, p.z - z); g.sacude(lim(1.1 - dp / 60, 0, .9));
    for (const b of [...g.brawlers, ...g.peds]) if (b.st !== 'down' && (b.room || null) === (g.S.inside || null)) { const d = Math.hypot(b.x - x, b.z - z); if (d < r) g.hitPerson(b, x, z, dano * (1 - d / r * .7)); } for (const c of [...g.cars]) { const d = Math.hypot(c.x - x, c.z - z); if (d < r + 1.5) { if (c === p.car) c.hp -= dano * .3 * (1 - d / (r + 1.5)); else g.damageCar(c, dano * 1.1 * (1 - d / (r + 2))); } }
    if (!p.car && dp < r * .8 && Math.abs(p.y - y) < 5) g.S.hp -= dano * .42 * (1 - dp / r);
  }
  function lanza() {
    const k = g.S.eq, p = g.player, n = g.S.lanza ??= {}; if (!(n[k] > 0)) { g.hint('No te quedan ' + W[k].n.toLowerCase(), 1.4); delete g.S.weap[k]; g.equip('puno'); return; } n[k]--; p.punchCd = W[k].cd; p.punchT = .3; const yaw = g.camS.yaw, pc = p.car; p.yaw = pc ? p.yaw : yaw; forma(k);
    const m = new T.Mesh(geos[k], g.matCar); m.scale.setScalar(1.5); g.scene.add(m); const v = 15; vuelan.push({ m, k, x: p.x + Math.sin(yaw) * .5, y: p.y + 1.7, z: p.z + Math.cos(yaw) * .5, vx: Math.sin(yaw) * v + (pc?.vx ?? p.vx) * .8, vy: 6.2 - lim(g.camS.pitch, -.4, .8) * 6, vz: Math.cos(yaw) * v + (pc?.vz ?? p.vz) * .8, t: 0 }); if (!g.S.inside) g.crime(1); g.updWeapHUD(); g.save();
  }
  // ---- disparar desde un vehículo ----
  function desdeCoche() {
    const p = g.player, A = W[g.S.eq]; if (!A?.gun || g.S.eq === 'precision') { g.hint('Desde el coche: pistola, revólver, subfusil, escopeta o fusil', 1.8); p.punchCd = .5; return; } const nec = A.ammo || 1; if (g.S.ammo < nec) { g.hint('Sin balas', 1.2); p.punchCd = .4; return; }
    g.S.ammo -= nec; g.updWeapHUD(); p.punchCd = A.cd || .28; const yaw = g.camS.yaw, R = Math.min(75, A.range || 40), y = p.y + (p.car.agua ? 1.6 : 1.2), o = { x: p.x + Math.sin(yaw) * 1.3, y, z: p.z + Math.cos(yaw) * 1.3 }; let mejor = null, nota = 1e9;
    const mira1 = (q, tipo) => { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d > R || d < 1.5) return; const a = Math.abs(gira(Math.atan2(dx, dz) - yaw)), n = a * 40 + d * .4; if (a < (tac ? .34 : .24) + 1.6 / d && n < nota) { nota = n; mejor = [q, tipo, d]; } }; for (const b of [...g.brawlers, ...g.peds]) if (b.st !== 'down' && !b.room) mira1(b, 'p'); for (const c of g.cars) if (c !== p.car && !c.burnt && !c.hidden && c.hp > 0 && (c.driver || c.agua && c.noSteal)) mira1(c, 'c');
    const f = mejor ? { x: mejor[0].x + (Math.random() - .5), y: mejor[1] === 'c' ? mejor[0].mesh.position.y + .7 : g.hgt(mejor[0].x, mejor[0].z) + 1.2, z: mejor[0].z + (Math.random() - .5) } : { x: p.x + Math.sin(yaw) * R, y: y + 1, z: p.z + Math.cos(yaw) * R }; for (let i = 0; i < Math.min(4, A.pellets || 1); i++) traza(o, i ? { x: f.x + (Math.random() - .5) * 4, y: f.y, z: f.z + (Math.random() - .5) * 4 } : f); fogonazo(o.x, o.y, o.z); g.sfxShot(); g.sacude(.12);
    if (mejor) { const [q, tipo, d] = mejor, k = (A.pellets ? lim(3 - d / 9, .5, 3) : 1); if (tipo === 'p') { g.hitPerson(q, p.x, p.z, (A.dmg || 60) * k); g.blood(q.x, q.z, g.hgt(q.x, q.z), q.st === 'down'); if (!q.gang) g.crime(1); } else { g.damageCar(q, (A.dmg || 60) * .34 * k); if (!q.agua) g.crime(1); } } else if (!p.car.agua && Math.random() < .3) g.crime(1);
  }
  function forma(k) { if (!geos[k] && HACE[k]) { const m = new Molde(); HACE[k](m); geos[k] = m.hecho(); } return geos[k]; }
  let sig = 0;
  const api = {
    W, forma, traza, fogonazo, revienta, HACE,
    /** Da un arma (y balas). */
    da(k, balas = 0) { g.S.weap[k] = 1; if (W[k]?.lanza) { const n = g.S.lanza ??= {}; n[k] = (n[k] || 0) + (balas || 3); } else g.S.ammo += balas; g.equip(k); g.save(); },
    gatillo() { apunta = 1.4; },
    /** Lo llama el juego al pulsar el botón de pegar: true si ya se encarga Next. */
    dispara() { const p = g.player; if (p.punchCd > 0 || g.S.over > 0) return false; const A = W[g.S.eq]; if (A?.lanza && !p.ocupado) { lanza(); return true; } if (p.car && !p.car.isTruck && !p.ocupado) { if (A?.gun) desdeCoche(); return true; } return false; },
    /** Alguien te dispara desde de = {x,y,z}. punt: 0 a 1. */
    enemigo(de, punt = .5, dano = 7) {
      const p = g.player, c = p.car, d = Math.hypot(p.x - de.x, p.z - de.z), v = c ? Math.hypot(c.vx, c.vz) : Math.hypot(p.vx, p.vz), da = Math.random() < punt * lim(1.25 - d / 70, .12, 1) * lim(1.1 - v / 38, .35, 1) * (tac ? .75 : 1), y = p.y + 1.1, r = da ? .2 : 1.6; traza(de, { x: p.x + (Math.random() - .5) * r * 2, y: y + (Math.random() - .5) * r, z: p.z + (Math.random() - .5) * r * 2 }, [1, .6, .35]); fogonazo(de.x, de.y, de.z, .6); if (d < 90) g.sfxShot();
      if (da) { if (c) { c.hp -= dano * .7; g.S.hp -= dano * .35; g.puff(g.sparkMat, c.x, c.mesh.position.y + .8, c.z, 3, { s0: .1, s1: .22, vy0: 1, vy1: 3, life: .3, spread: 3 }); } else g.S.hp -= dano; g.sacude(.22); g.uiSnd('hurt'); } return da;
    },
    /** Que esta gente vaya armada: b.tira = { p: puntería, cd }. */
    arma(L, punt = .4, k = 'pistola') { for (const b of L) { b.tira = { p: punt, cd: 1 + Math.random() * 2, k }; const h = new T.Mesh(forma(k), g.matCar), brazo = b.g.userData.arms?.[1]; if (brazo) { h.position.set(0, -.62, .02); brazo.add(h); } } return L; },
    camara(cam) { if (api.zoom) { cam.fov = 17; cam.updateProjectionMatrix(); } }, zoom: false,
    antes(dt) {
      if (!(dt > 0)) return; const p = g.player, S = g.S; if (!listo) { listo = true; const ad = S.lanza ??= {}; for (const k of ['granada', 'molotov']) if (S.weap[k] && !(ad[k] > 0)) ad[k] = 3; }
      if (g.handMesh !== puesta) { puesta = g.handMesh; if (puesta) { const G2 = forma(S.eq); if (G2) { puesta.geometry = G2; puesta.material = g.matCar; puesta.scale.setScalar(1.15); } } }
      for (const k of ['granada', 'molotov']) if (S.weap[k] && !(S.lanza[k] > 0) && ult !== S.weap) S.lanza[k] = 3; ult = S.weap;
      apunta -= dt; const A = W[S.eq], jugando = !g.uiOpen() && !g.cine && S.over <= 0; if ((mira -= dt) <= 0) { mira = .1; const on = jugando && !!(A?.gun || A?.lanza) && !(p.car && S.eq === 'precision'); cruz.classList.toggle('on', on); api.zoom = on && S.eq === 'precision' && !p.car && apunta > 0; cruz.classList.toggle('z', api.zoom); }
      if (TM.visible) { let hay = false; for (let k = 0; k < K; k++) if (tv[k] > 0) { tv[k] -= dt; if (tv[k] <= 0) tp.fill(0, k * 6, k * 6 + 6); else hay = true; } TG.attributes.position.needsUpdate = true; TM.visible = hay; } for (const s of FO) if (s.visible && (s.userData.t -= dt) <= 0) s.visible = false;
      for (let i = vuelan.length - 1; i >= 0; i--) { const q = vuelan[i], suelo = S.inside ? g.groundAt(q.x, q.z, q.y) : g.hgt(q.x, q.z); q.t += dt; q.vy -= 17 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const toca = { x: q.x, z: q.z, vx: q.vx, vz: q.vz }; g.collideCircle(toca, .12, .4); const pared = Math.hypot(toca.x - q.x, toca.z - q.z) > .01; if (pared) { q.x = toca.x; q.z = toca.z; q.vx = toca.vx; q.vz = toca.vz; } let pum = q.k === 'granada' ? q.t > 2.1 : pared; if (q.y < suelo + .06) { q.y = suelo + .06; if (q.k === 'molotov') pum = true; else { q.vy *= -.35; q.vx *= .6; q.vz *= .6; } } q.m.position.set(q.x, q.y, q.z); q.m.rotation.x += dt * 9;
        if (pum) { g.scene.remove(q.m); vuelan.splice(i, 1); if (q.k === 'granada') revienta(q.x, q.y, q.z); else { charcos.push({ x: q.x, z: q.z, y: suelo, t: 6.5, p: 0, d: 0 }); revienta(q.x, q.y, q.z, 3.6, 45); } } }
      for (let i = charcos.length - 1; i >= 0; i--) { const q = charcos[i]; q.t -= dt; q.p -= dt; q.d -= dt; if (q.p <= 0) { q.p = op.directo ? .22 : .09; g.puff(g.fireMat, q.x + (Math.random() - .5) * 4, q.y + .3, q.z + (Math.random() - .5) * 4, 2, { s0: .5, s1: 1.2, vy0: .8, vy1: 2.4, life: .6, spread: .6 }); } if (q.d <= 0) { q.d = .5; for (const b of [...g.brawlers, ...g.peds]) if (b.st !== 'down' && Math.hypot(b.x - q.x, b.z - q.z) < 3) g.hitPerson(b, q.x, q.z, 22); for (const c of g.cars) if (c !== p.car && Math.hypot(c.x - q.x, c.z - q.z) < 3.6) g.damageCar(c, 14); if (!p.car && Math.hypot(p.x - q.x, p.z - q.z) < 2.6) S.hp -= 7; } if (q.t <= 0) charcos.splice(i, 1); }
      if ((sig -= dt) <= 0) { sig = .12; for (const b of g.brawlers) { const q = b.tira; if (!q || b.st !== 'fight' || (b.room || null) !== (S.inside || null)) continue; const d = Math.hypot(b.x - p.x, b.z - p.z); q.cd -= .12; if (q.cd <= 0 && d < 38 && d > 2.2 && jugando) { q.cd = (q.k === 'fusil' || q.k === 'subfusil' ? .35 : 1) + Math.random() * 1.3; const y = (b.y0 ?? (S.inside ? p.y : g.hgt(b.x, b.z))) + 1.35; b.punchT = .25; api.enemigo({ x: b.x + Math.sin(b.yaw) * .6, y, z: b.z + Math.cos(b.yaw) * .6 }, q.p, q.k === 'escopeta' ? 11 : 6); } } }
    },
  };
  return api;
}
