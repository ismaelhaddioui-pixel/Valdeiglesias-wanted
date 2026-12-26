// «Queso y plomo»: ratas como perros en el colector, una reina, y al salir, la banda de Pelayos detrás del coche con todo el grupo disparando.
import { Molde } from './molde.js';
const T = window.THREE, R = Math.random;
const CHISTES = [['Fonsi', '¡A las ruedas! ¡A las ruedas! …Esa era la nuestra, perdón.'], ['Papi', 'Me he dejado las llaves de casa en la alcantarilla. Luego volvemos, ¿no?'], ['Fuki', 'Gano menos que un repartidor y me disparan más.'], ['Fonsi', 'Huele a rata aquí dentro. Papi, sube los pies.'], ['Papi', '¡Que no soy yo, que es la chaqueta!'], ['Fuki', 'Si salimos de esta, invito yo. Mentira, pero motiva.'], ['Fonsi', '¡Písale, que en este coche soy el más guapo y el que más tiene que perder!'], ['Papi', '¿Alguien ha pagado la ITV? Lo digo porque suena.']];
export function creaRatas(g, op, { obrador: O, arsenal, prog, extra, guion: G }) {
  const S = g.S, p = g.player, N = extra.N, OX = 6000, OZ = 4300, geos = {}; let L = [], tAm = 0, tCh = 0, coche = null, activa = false; const ojos = new T.MeshBasicMaterial({ color: '#ff3b1e' });
  function cuerpo() {
    if (geos.c) return; const m = new Molde(), PE = '#4a4038', RO = '#b98379'; m.bola(0, .36, -.12, .34, PE, .92, 12).bola(0, .4, -.45, .38, '#40372f', .9, 12).bola(0, .42, .3, .24, '#574b41', .95, 10); m.tubo(0, .42, .4, .19, .05, .34, '#5f5348', 0, Math.PI / 2, 0, 10).bola(0, .42, .76, .045, '#e09a90', 1, 7); for (const s of [-1, 1]) { m.bola(s * .17, .64, .26, .11, RO, 1.1, 8); m.caja(s * .025, .28, .68, .03, .09, .02, '#f3ead2'); m.barra([s * .22, .3, .12], [s * .27, 0, .22], .05, RO, 5).barra([s * .27, .32, -.5], [s * .32, 0, -.38], .07, RO, 5).caja(s * .27, 0, .28, .1, .04, .18, RO).caja(s * .32, 0, -.3, .11, .04, .22, RO); for (let i = 0; i < 3; i++) m.barra([s * .05, .42, .68], [s * .32, .36 + i * .07, .74], .006, '#d9d2c4', 3); }
    let a = [0, .3, -.78]; for (let i = 0; i < 7; i++) { const b = [Math.sin(i * .9) * .12, .26 - i * .03, -.95 - i * .19]; m.barra(a, b, .05 - i * .006, RO, 6); a = b; } geos.c = m.hecho(); const o = new Molde(); for (const s of [-1, 1]) o.bola(s * .13, .52, .47, .035, '#ffffff', 1, 6); geos.o = o.hecho();
  }
  /** Una rata que pelea como los demás, pero con cuerpo de rata. */
  function rata(x, z, tam = 1.5, hp = 60, reina = false) {
    cuerpo(); const b = g.spawnFoes(x, z, 1, '', 'colector', .1)[0]; g.scene.remove(b.g); const G1 = new T.Group(), I = new T.Group(), nada = () => new T.Object3D(); G1.userData = { arms: [nada(), nada()], legs: [nada(), nada()], nxP: true }; const c = new T.Mesh(geos.c, g.matCar), e = new T.Mesh(geos.o, ojos); c.castShadow = true; for (const q of [c, e]) { q.userData.nxP = true; I.add(q); } I.scale.setScalar(tam); G1.add(I); G1.position.set(b.x, g.IY, b.z); g.scene.add(G1); Object.assign(b, { g: G1, hp, rata: I, tam, reina, armed: false, gang: true, dropped: true, evt: true, st: 'fight', f: R() * 6 }); L.push(b); return b;
  }
  const vivas = () => L.filter((b) => b.st !== 'down' && g.brawlers.includes(b)), barre = () => g.clearEvtFoes(L);
  function mueve(dt) {
    for (const b of L) { const I = b.rata; if (b.st === 'down') { if (!b.chil) { b.chil = 1; g.beep(1500, .18, 'sawtooth', .07); g.beep(900, .25, 'square', .05); } I.rotation.x = Math.PI / 2; I.rotation.z += (Math.PI - I.rotation.z) * Math.min(1, dt * 7); I.position.z = b.tam * .7 * (I.rotation.z / Math.PI); continue; } const d = Math.hypot(p.x - b.x, p.z - b.z); b.f += dt * (d > 1.6 ? 17 : 7); I.position.y = Math.abs(Math.sin(b.f)) * .09 * b.tam; I.rotation.set(Math.sin(b.f * 2) * .06 + (b.punchT > 0 ? -.35 : 0), Math.sin(b.f) * .09, 0); if (d > 2 && d < 26 && !b.reina) { b.x += Math.sin(b.yaw) * dt * 1.6; b.z += Math.cos(b.yaw) * dt * 1.6; } if (R() < dt * .12) g.beep(1900 + R() * 700, .07, 'square', .025); }
  }
  const di = (w, t, d = 3) => g.hint(`${w}: «${t}»`, d);
  const oleada = (txt, F, dice) => G.haz(txt, () => { if (S.inside !== 'colector') return; for (const f of F) rata(OX + f[0], OZ + f[1], f[2] ?? 1.4 + R() * .5, f[3] ?? 60, f[4]); if (dice) di(...dice); }, (dt, st) => { if (S.inside !== 'colector') return S.over > 0 ? 'fail' : false; if (!L.length) { for (const f of F) rata(OX + f[0], OZ + f[1], f[2] ?? 1.5, f[3] ?? 60, f[4]); return false; } const n = vivas().length; st.txt = `${txt} · ${n === 1 ? 'queda 1' : 'quedan ' + n}`; if (n) return false; barre(); return true; });
  const sube = G.haz('Súbete al coche del grupo', (st) => { const x = -860, z = 352, r = g.nearSeg(x, z, 60, (s) => s.drive), X = r ? r.s.ax + r.s.dx * r.t : x, Z = r ? r.s.az + r.s.dz * r.t : z; coche = extra.suv(X, Z, r ? Math.atan2(r.s.dx, r.s.dz) : 0); st.c = coche; G.guia({ x: X, z: Z }); di('Papi', '¡Aquí, aquí! ¡Que vienen esos!', 3); }, (dt, st) => { if (p.car) { G.fin(true); return true; } if (st.c && !g.cars.includes(st.c)) return 'fail'; return false; }, 'Te has quedado sin coche');
  const PASOS = () => [
    G.ve('colector', 'Ve a la boca de las alcantarillas', { r: 7, pie: true, charla: [['Fuki', 'Tío, que se han comido el pedido de quesos del Mercadona. Entero. Con el palé.'], ['Papi', '¿El palé también?'], ['Fuki', 'El palé lo han dejado. Son ratas, no termitas.']] }),
    G.haz('Baja por la alcantarilla', () => { extra.sinVecinos = true; activa = true; if (!Object.keys(S.weap).some((k) => arsenal.W[k]?.gun && k !== 'pistola')) arsenal.da('escopeta', 40); else S.ammo = Math.max(S.ammo, 60); g.updWeapHUD(); }, () => S.inside === 'colector'),
    oleada('Limpia la entrada de ratas', [[-6, 4], [6, 4], [-9.5, 8], [9.5, 6], [0, 0]], ['Fonsi', 'Eso no es una rata. Eso es un pony con problemas.']),
    oleada('Acaba con las del fondo', [[-28, 6], [-26, -8], [27, 0], [28, -10], [-4, -8], [9, -3], [-9, -10]], ['Papi', 'A la que lleve corona no le digáis nada feo.']),
    oleada('¡La Reina!', [[0, -6, 3.6, op.directo ? 520 : 640, true], [-5, -3], [5, -3], [-9.5, 0], [9.5, 0]], ['Fuki', '¡Esa se ha comido a las otras! ¡Y el palé!']),
    G.haz('Sal de la alcantarilla', () => { di('Maese Bigotes', 'Era mi suegra. Os debo una… muy grande.', 4); }, () => !S.inside), sube,
    G.haz('¡Písale! Que el grupo se encargue de ellos', () => { G.habla([]); G.persiguen(3, 'riverside', { nombre: `${N.rival}: «¡Esos quesos eran nuestros!»`, hp: 170, punt: .32 }); tCh = 2; }, (dt) => { grupo(dt); return !G.perros.length; }, 'Os han cogido'),
    G.ve('cubil', `Lleva al grupo a ${N.cubil}`, { r: 24, charla: [['Fonsi', 'Hemos perdido un retrovisor y la dignidad.'], ['Papi', 'El retrovisor cuesta noventa euros.'], ['Fuki', '¿Y la dignidad?'], ['Papi', 'Eso no venía de serie.']] }),
  ];
  /** El grupo dispara desde las ventanillas al más cercano y no se calla. */
  function grupo(dt) {
    const c = p.car; if (!c) return; if ((tCh -= dt) < 0) { tCh = 6 + R() * 3; const [w, t] = CHISTES[(grupo.i = ((grupo.i ?? -1) + 1) % CHISTES.length)]; di(w, t, 3.4); } if ((tAm -= dt) > 0) return; tAm = .34 + R() * .5; let q = null, bd = 62; for (const o of G.perros) { const d = Math.hypot(o.c.x - c.x, o.c.z - c.z); if (d < bd) { bd = d; q = o.c; } } if (!q) return; const s = R() < .5 ? 1 : -1, o = { x: c.x + Math.cos(c.yaw) * 1.1 * s, y: c.mesh.position.y + 1.4, z: c.z - Math.sin(c.yaw) * 1.1 * s }, da = R() < .62; arsenal.traza(o, { x: q.x + (da ? 0 : (R() - .5) * 5), y: q.mesh.position.y + .9, z: q.z + (da ? 0 : (R() - .5) * 5) }); arsenal.fogonazo(o.x, o.y, o.z, .5); g.sfxShot('subfusil'); if (da) { g.damageCar(q, 9); g.puff(g.sparkMat, q.x, q.mesh.position.y + .9, q.z, 3, { s0: .1, s1: .25, vy0: 1, vy1: 3, life: .3, spread: 3 }); }
  }
  function empieza() { if (S.mission) return g.hint('Termina antes lo que llevas entre manos', 2); g.startMission2({ id: 'queso', hidden: 1, name: 'Queso y plomo', pay: 6000, steps: PASOS() }); }
  /** Solo la persecución, para repetirla cuando apetezca. */
  function huida() { if (S.mission) return g.hint('Termina antes lo que llevas entre manos', 2); g.startMission2({ id: 'huida', hidden: 1, name: 'Que nos cogen', pay: 1500, steps: PASOS().slice(6, 8) }); }
  O.pon({ id: 'boca-cartel', n: 'Las alcantarillas', x: -880, z: 344, yaw: 0, r: 8, lejos: 420, haz(k) {
    const m = k.mol(''); k.tubo('', -3.4, 0, -1.6, .12, .12, 5.4, '#3b3f44', 8); k.cartel('ALCANTARILLAS', -3.4, 4.7, -1.5, 5.4, '#16351f', '#8dff5a', 0, true); k.cartel('Abajo: ratas. Arriba: ofertas', -3.4, 3.45, -1.5, 4.2, '#111', '#fff', 0, true); m.caja(-3.4, 2.3, -1.5, .5, .7, .08, '#8dff5a').caja(-3.4, 1.9, -1.5, 1, .2, .08, '#8dff5a', 0, 0, 0); k.mol('luz').bola(-3.4, 5.6, -1.6, .2, '#8dff5a');
    for (const [x, z, ry] of [[-2.2, 1.6, .3], [2.4, -1.4, -.3], [2.3, 1.9, .9]]) { for (const s of [-.7, .7]) m.barra([x + Math.cos(ry) * s, 0, z - Math.sin(ry) * s], [x + Math.cos(ry) * s, 1, z - Math.sin(ry) * s], .04, '#8d9499'); for (let i = 0; i < 4; i++) m.caja(x + Math.cos(ry) * (-.6 + i * .4), .65, z - Math.sin(ry) * (-.6 + i * .4), .4, .3, .05, i % 2 ? '#f3f1ec' : '#d8301f', ry); }
    k.persona(-1.7, 2.7, .5, 'Hablar', ['#2b62a8', '#c98e68', '#1b2631', '#1b1512']); k.puerta(-2.4, 3.4, 2, 'Hablar con Fuki', 'HABLAR', () => { const hecha = prog.nx().queso; g.openDialog({ name: 'Fuki', text: hecha ? 'Las ratas ya nos respetan. Los de Pelayos no tanto. ¿Qué te apetece?' : 'Ahí abajo hay ratas como perros y se han comido los quesos del Mercadona. Pagan 6.000 por limpiarlo. Tú disparas y yo animo.', opts: [[hecha ? 'Otra de ratas' : '¡Vamos a por ellas!', () => { g.closeDlg(); empieza(); }], ...(hecha ? [['Que nos persigan los de Pelayos', () => { g.closeDlg(); huida(); }]] : []), ['Otro día', () => g.closeDlg()]] }); });
  } }); const vapor = new T.Sprite(new T.SpriteMaterial({ map: g.smokeMat.map, color: '#8dff9a', transparent: true, opacity: .16, depthWrite: false })); vapor.visible = false; g.scene.add(vapor);
  return {
    empieza, huida, rata, vivas, barre, PASOS, CHISTES, get lista() { return L; },
    antes(dt) {
      if (!(dt > 0)) return; if (L.length) mueve(dt); const d = Math.hypot(p.x + 880, p.z - 344); vapor.visible = d < 260 && !S.inside; if (vapor.visible) { const t = performance.now() / 1400 % 1; vapor.position.set(-880, g.hgt(-880, 344) + .6 + t * 4.4, 344); vapor.scale.setScalar(1.4 + t * 3.4); vapor.material.opacity = .32 * (1 - t); }
      const m = S.mission; if (activa && (!m || m.id !== 'queso')) { activa = false; extra.sinVecinos = false; barre(); if (S.done?.queso || prog.nx().quesoOk) prog.nx().queso = 1; }
      if (m?.id === 'queso' && G.perros.length) prog.nx().queso = 1;
    },
  };

}
