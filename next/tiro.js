// Campo de tiro: armería y tres pruebas (dianas, siluetas y platos). Se apunta en primera persona y cada prueba tiene su premio de verdad.
import { Molde } from './molde.js';
const T = globalThis.window?.THREE, R = Math.random;
/** Puntos según lo lejos que cae del centro (0 = clavado, 1 = borde). */
export const puntua = (u) => u > 1 ? 0 : u < .16 ? 10 : u < .36 ? 8 : u < .62 ? 5 : 2;
export const PRUEBAS = {
  dianas: { n: 'Dianas', txt: '20 balas de pistola. Cuanto más al centro, más puntos.', arma: 'pistola', balas: 20, s: 50, oro: 140, plata: 95, gana: 'revolver', cd: .22 },
  siluetas: { n: 'Siluetas', txt: 'Salen y se esconden. A las del chaleco verde no se les dispara.', arma: 'subfusil', balas: 90, s: 45, oro: 220, plata: 140, gana: 'subfusil', cd: .1 },
  platos: { n: 'Tiro al plato', txt: 'Doce platos y una escopeta. Dispara un pelo por delante.', arma: 'escopeta', balas: 24, s: 70, oro: 90, plata: 60, gana: 'escopeta', cd: .55 },
};
export const medalla = (k, pts) => pts >= PRUEBAS[k].oro ? 'oro' : pts >= PRUEBAS[k].plata ? 'plata' : pts > 0 ? 'bronce' : '';
export const cobro = (m) => ({ oro: 800, plata: 300, bronce: 60 })[m] ?? 0;

export function creaTiro(g, op, { obrador: O, arsenal, prog, extra }) {
  const S = g.S, p = g.player, X = -262, Z = 462, pts = document.createElement('div'), st = document.createElement('style'); let J = null, gun = null;
  g.SHOPS.armeria = { t: 'Armería La Diana', sub: 'Campo de tiro de San Martín', items: ['municion', ...['escopeta', 'revolver', 'subfusil', 'fusil', 'precision', 'granada', 'molotov'].map((k) => 'w_' + k).filter((k) => g.ITEMS[k])] };
  st.textContent = '#nxTi{position:fixed;left:0;right:0;top:max(12px,env(safe-area-inset-top));z-index:9;text-align:center;pointer-events:none;display:none;color:#fff;font:400 40px/1 Anton,"Arial Narrow",sans-serif;text-shadow:0 2px 0 #000,0 0 6px #000}#nxTi small{display:block;font:700 18px/1.4 "Barlow Condensed","Arial Narrow",sans-serif}#nxTi.on{display:block}body.nxTiro #radarw,body.nxTiro #nxMC,body.nxTiro .cb:not(#bPunch):not(#bAct){visibility:hidden}#nxTiS{display:none;position:fixed;right:max(16px,env(safe-area-inset-right));top:max(14px,env(safe-area-inset-top));z-index:10;min-height:44px;padding:0 18px;border:0;border-radius:4px;background:#000a;color:#fff;font:700 18px "Barlow Condensed","Arial Narrow",sans-serif}body.nxTiro #nxTiS{display:block}'; document.head.append(st); pts.id = 'nxTi'; pts.innerHTML = '<b></b><small></small>'; document.body.append(pts);
  const sal = document.createElement('button'); sal.id = 'nxTiS'; sal.textContent = 'Dejarlo'; sal.onclick = () => acaba(true); document.body.append(sal);
  const sitio = O.pon({ id: 'tiro', n: 'Campo de tiro', x: X, z: Z, yaw: 0, r: 24, lejos: 380, haz(k) {
    const m = k.mol(''), MA = '#7a5632'; k.mol('tierra').caja(0, -.6, 0, 46, .64, 33, '#b39a72'); for (const [x, z, w, d] of [[0, -15.6, 46, 2.2], [-22, -4, 2, 22], [22, -4, 2, 22]]) { k.mol('hierba').caja(x, 0, z, w, 3.4, d, '#8d8a58'); k.muro(x, z, w, d, 3.6); } k.mol('hierba').caja(0, 3.3, -15.6, 45, .7, 1.2, '#7d7f4e');
    k.mol('acera').caja(0, 0, 11, 30, .14, 5, '#c9c4ba'); for (let i = 0; i <= 5; i++) { const x = -12.5 + i * 5; m.caja(x, 0, 9.6, .12, 2, 1.6, MA); if (i < 5) { m.caja(x + 2.5, 0, 9.2, 4.6, 1, .5, '#8a6238').caja(x + 2.5, 1, 9.2, 4.8, .06, .62, MA); } } k.muro(0, 9.2, 25, .6, 1.1); for (const x of [-14.6, -2.5, 2.5, 14.6]) for (const z of [8.6, 13.2]) k.tubo('', x, 0, z, .1, .1, 3.2, '#3a3f45', 6); m.caja(0, 3.2, 11, 30.4, .12, 5.6, '#7b2f22', 0, .05);
    for (let i = 1; i < 4; i++) m.caja(0, .03, 9 - i * 7, 40, .02, .16, '#f3f1ec'); k.cartel('CAMPO DE TIRO', 0, 3.8, 14, 7, '#7b2f22', '#fff3d6', 0, true);
    // armería
    k.caja('revoco', 17.6, 0, 11, 6, 3.1, 5, '#e6dcc6'); k.mol('tejado').caja(17.6, 3.1, 11, 6.6, .25, 5.6, '#a4583a'); m.caja(17.6, 0, 13.52, 1.2, 2.2, .08, '#26303a'); k.cartel('ARMERÍA LA DIANA', 17.6, 2.68, 13.56, 4.4, '#17191c', '#ffb400'); for (const s of [-1.8, 1.8]) m.caja(17.6 + s, 1, 13.52, 1.4, 1, .06, '#ffd98a'); k.puerta(17.6, 14.6, 1.9, 'Comprar armas y balas', 'ARMERÍA', () => g.openShop('armeria')); k.persona(14.2, 14.3, .3, 'Brazos', ['#3f5a3c', '#e0ac83', '#2b2f34', '#777']);
    k.persona(-15.5, 12.4, 1.2, 'Hablar', ['#c0181f', '#c98e68', '#24303a', '#1b1512']); k.puerta(-13.6, 12.4, 2.4, 'Practicar tiro', 'DISPARAR', menu); for (let i = 0; i < 3; i++) k.caja('', -19 + i * 1.1, 0, 14, .9, .7 + i % 2 * .3, .7, '#59634a');
    for (const [x, z] of [[-10, 13.4], [8, 13.4]]) { k.caja('', x, 0, z, 2, .45, .5, MA, { ch: false }); } for (const s of [-1, 1]) { m.caja(s * 19.6, 0, -1, 1.1, 1.3, 1.1, '#46552f'); }
  } });
  g.POI.tiro = { id: 'tiro', name: 'Campo de tiro', x: X, z: Z, kind: 'nx', rp: { x: X - 12, z: Z + 20 } };
  function menu() { const r = prog.nx().tiro ??= {}; if (S.mission) return g.hint('Termina antes la misión', 2); g.openDialog({ name: 'Sargento Peñalver', text: 'Las balas las pongo yo. El oro se lleva 800 € y el arma puesta. Y apuntando para allá, que nos conocemos.', opts: [...Object.keys(PRUEBAS).map((k) => [`${PRUEBAS[k].n}${r[k] ? ` · récord ${r[k]}` : ''}`, () => { g.closeDlg(); empieza(k); }]), ['Otro día', () => g.closeDlg()]] }); }
  // ---------- piezas ----------
  const GE = {}; const geo = (k) => { if (GE[k]) return GE[k]; const m = new Molde(); if (k === 'diana') { for (const [r, c, z] of [[.62, '#f3f1ec', 0], [.5, '#1b1b1d', .012], [.385, '#2f7fd0', .024], [.223, '#c9301f', .036], [.1, '#ffd23f', .048]]) m.tubo(0, 0, z, r, r, .03, c, 0, Math.PI / 2, 0, 26); m.barra([0, -.6, -.04], [0, -1.9, -.04], .05, '#7a5632'); } else if (k === 'plato') m.tubo(0, -.05, 0, .28, .2, .1, '#ff6a1f', 0, 0, 0, 18); else { const c = k === 'malo' ? '#5a1f4a' : '#2f9e52'; m.caja(0, -.9, 0, .62, 1, .05, c).bola(0, .38, 0, .2, '#d9a77f', 1.1).caja(0, -1.6, 0, .4, .7, .05, '#1b1f26'); if (k === 'malo') m.barra([.2, -.2, .05], [.2, -.1, .35], .05, '#17191c').caja(0, .5, .02, .42, .1, .1, '#f4d03f'); else m.caja(0, -.62, .04, .5, .12, .03, '#f3f1ec'); } return GE[k] = m.hecho(); };
  const W = (x, z) => [X + x, Z + z], suelo = () => sitio.k.Y0;
  function blanco(tipo, x, y, z) { const o = new T.Mesh(geo(tipo), g.matCar), [a, b] = W(x, z); o.position.set(a, suelo() + y, b); o.castShadow = true; o.userData.nxP = true; g.scene.add(o); const q = { o, tipo, t: 0, x, y, z, vivo: true, r: tipo === 'diana' ? .62 : tipo === 'plato' ? .3 : .45 }; J.L.push(q); return q; }
  const quita = (q) => { g.scene.remove(q.o); J.L.splice(J.L.indexOf(q), 1); };
  function empieza(k) {
    O.levanta(sitio); const D = PRUEBAS[k]; if (p.car) g.enterExit(); J = { k, D, balas: D.balas, t: D.s, pts: 0, L: [], cd: 0, sale: .6, n: 0, retro: 0, eq: S.eq }; const [x, z] = W(0, 10.6); p.x = x; p.z = z; p.vx = p.vz = 0; p.y = suelo() + .14; p.ocupado = true; g.camS.yaw = Math.PI; g.camS.pitch = .32; document.body.classList.add('nxTiro'); pts.className = 'on';
    if (gun) g.scene.remove(gun); gun = new T.Mesh(arsenal.forma(D.arma), g.matCar); gun.userData.nxP = true; gun.frustumCulled = false; gun.scale.setScalar(.9); g.scene.add(gun); if (k === 'dianas') for (const [x1, y1, z1] of [[-9, 1.9, 1], [-3, 1.9, -3], [3.5, 1.9, -7], [9.5, 1.9, -11]]) blanco('diana', x1, y1, z1); g.banner(D.n.toUpperCase(), D.txt, 3);
  }
  const AR = new T.Vector3(), OJ = new T.Vector3(), V = new T.Vector3();
  const mira = () => { const a = g.camS.yaw, b = -(g.camS.pitch - .32) * 1.1; OJ.set(p.x, suelo() + 1.72, p.z); return AR.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)); };
  function dispara() {
    if (!J) return false; if (J.cd > 0 || g.uiOpen()) return true; if (J.balas <= 0) { g.hint('Sin balas', .8); return true; } J.balas--; J.cd = J.D.cd; J.retro = 1; g.sfxShot(J.D.arma ?? 'fusil'); const d = mira(); let mejor = null, dm = 1e9; const im = document.body.classList.contains('touch') ? 1.35 : 1, per = J.k === 'platos' ? 2.6 : J.k === 'siluetas' ? 1.15 : 1;
    for (const q of J.L) { if (!q.vivo) continue; V.copy(q.o.position).sub(OJ); if (q.tipo !== 'diana' && q.tipo !== 'plato') V.y -= .35; const l = V.dot(d); if (l < 1) continue; const e = V.addScaledVector(d, -l).length() / (q.r * im * per); if (e <= 1 && l < dm) { dm = l; mejor = [q, e]; } }
    const f = { x: OJ.x + d.x * Math.min(dm, 40), y: OJ.y + d.y * Math.min(dm, 40), z: OJ.z + d.z * Math.min(dm, 40) }; arsenal.traza({ x: gun.position.x + d.x * .5, y: gun.position.y + .05, z: gun.position.z + d.z * .5 }, f); arsenal.fogonazo(gun.position.x + d.x * .6, gun.position.y + .05, gun.position.z + d.z * .6, .3);
    if (!mejor) return true; const [q, e] = mejor; let v = q.tipo === 'diana' ? puntua(e) : q.tipo === 'plato' ? 10 : q.tipo === 'malo' ? 10 : -20; J.pts = Math.max(0, J.pts + v); g.beep(v < 0 ? 160 : 620 + v * 40, .08, 'triangle', .2); g.puff(g.sparkMat, f.x, f.y, f.z, 5, { s0: .06, s1: .2, vy0: 1, vy1: 3, life: .4, spread: 2 }); flota(v, f);
    if (q.tipo === 'diana') { q.o.rotation.x = -.35; } else { q.vivo = false; if (q.tipo === 'plato') { g.puff(g.smokeMat, f.x, f.y, f.z, 6, { s0: .2, s1: .6, vy0: -1, vy1: 1, life: .7, spread: 2 }); quita(q); } else q.cae = 1; } return true;
  }
  const letras = []; function flota(v, f) { const s = g.textSprite(v > 0 ? '+' + v : '' + v, .5, v >= 10 ? '#ffd23f' : v > 0 ? '#ffffff' : '#ff5a3c', 'rgba(0,0,0,0)'); s.position.set(f.x, f.y + .5, f.z); g.scene.add(s); letras.push([s, .8]); }
  function acaba(deja) {
    if (!J) return; const { k, D } = J, n = J.pts, r = prog.nx().tiro ??= {}; for (const q of [...J.L]) quita(q); S.eq = J.eq; J = null; g.scene.remove(gun); gun = null; p.ocupado = false; document.body.classList.remove('nxTiro'); pts.className = ''; g.camS.pitch = .28; if (deja) return; const m = medalla(k, n), mejor = n > (r[k] ?? 0), eu = mejor || !r['d' + k + S.dayN] ? cobro(m) : 0; r['d' + k + S.dayN] = 1; if (mejor) r[k] = n;
    if (eu) { S.money += eu; g.updMoney(); } let ex = ''; if (m === 'oro' && !r['a' + k]) { r['a' + k] = 1; arsenal.da(D.gana, 60); ex = ` · te quedas ${arsenal.W[D.gana].n.toLowerCase()}`; prog.da(120, 'oro en el campo de tiro'); } else if (m) prog.da(20, 'tiro'); g.save(); g.uiSnd(m ? 'success' : 'fail'); g.banner(m ? `MEDALLA DE ${m.toUpperCase()}` : 'NI UNA', `${n} puntos${mejor ? ' · ¡récord!' : ''}${eu ? ` · +${eu} €` : ''}${ex}`, 4); extra.alTirar?.(k, n);
  }
  return {
    get on() { return !!J; }, get J() { return J; }, sitio, menu, empieza, acaba, dispara, mira,
    camara(cam) { const d = mira(); cam.position.copy(OJ); cam.up.set(0, 1, 0); cam.lookAt(OJ.x + d.x, OJ.y + d.y, OJ.z + d.z); const der = V.set(-d.z, 0, d.x).normalize(), q = J.retro; if (cam.fov !== 58) { cam.fov = 58; cam.updateProjectionMatrix(); } gun.position.set(OJ.x + d.x * (.52 - q * .06) + der.x * .2, OJ.y + d.y * .52 - .2 + q * .015, OJ.z + d.z * (.52 - q * .06) + der.z * .2); gun.rotation.order = 'YXZ'; gun.rotation.set(-Math.asin(d.y) - q * .12, Math.atan2(d.x, d.z), 0); cam.updateMatrixWorld(); },
    antes(dt) {
      if (!(dt > 0)) return; for (let i = letras.length - 1; i >= 0; i--) { const L = letras[i]; L[1] -= dt; L[0].position.y += dt * .9; if (L[1] <= 0) { g.scene.remove(L[0]); letras.splice(i, 1); } }
      if (!J) return; if (S.over > 0 || S.inside || g.cine) return acaba(true); p.g.visible = false; J.cd -= dt; J.retro = Math.max(0, J.retro - dt * 7); J.t -= dt; const Y = suelo();
      if (J.k === 'dianas') for (const q of J.L) { q.t += dt; q.o.rotation.x *= Math.exp(-7 * dt); if (q.z < -4) q.o.position.x = X + q.x + Math.sin(q.t * (q.z < -8 ? 1.1 : .8)) * 3.2; }
      else if (J.k === 'siluetas') { if ((J.sale -= dt) < 0 && J.t > 1.5) { J.sale = .55 + R() * .5; const q = blanco(R() < .24 ? 'bueno' : 'malo', -16 + R() * 32, -2, 3 - R() * 15); q.dura = 1.7 + R() * .9; q.vx = R() < .4 ? (R() - .5) * 5 : 0; } for (const q of [...J.L]) { q.t += dt; q.o.position.y = Y + 1.65 - Math.max(0, 1 - q.t * 5) * 2.4 - Math.max(0, q.t - q.dura) * 9; q.o.position.x += q.vx * dt; if (q.cae) q.o.rotation.x -= dt * 7; if (q.t > q.dura + .4 || q.o.rotation.x < -1.5) quita(q); } }
      else { if ((J.sale -= dt) < 0 && J.n < 12) { J.sale = 3 + R() * 1.2; J.n++; const s = R() < .5 ? -1 : 1, q = blanco('plato', s * 19.6, 1.4, -1); q.v = [-s * (7 + R() * 5), 11 + R() * 2.5, -(4 + R() * 4)]; g.beep(240, .12, 'square', .12); } for (const q of [...J.L]) { q.t += dt; q.v[1] -= 6.6 * dt; q.o.position.x += q.v[0] * dt; q.o.position.y += q.v[1] * dt; q.o.position.z += q.v[2] * dt; q.o.rotation.y += dt * 14; if (q.o.position.y < Y) quita(q); } if (J.n >= 12 && !J.L.length) J.t = Math.min(J.t, 0); }
      pts.firstChild.textContent = J.pts; pts.lastChild.textContent = `${Math.max(0, Math.ceil(J.t))} s · ${J.balas} balas · oro con ${J.D.oro}`; if (J.t <= 0 || (J.balas <= 0 && J.cd < -.8)) acaba();
    },
  };
}
