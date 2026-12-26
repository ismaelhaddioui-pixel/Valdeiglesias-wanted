// Las zonas del pueblo: unas las tiene la banda de Pelayos, en otras toca montar una fiesta, y las tuyas dan dinero cada día. Se ven en el mapa.
import { Molde } from './molde.js';
const T = globalThis.window?.THREE, R = Math.random;
/** de: 'rival' (hay que echarlos), 'libre' (toca fiesta), 'tuya'. */
export const ZONAS = [
  { id: 'estacion', n: 'La Estación', poi: 'estacion', r: 85, de: 'libre' }, { id: 'plaza', n: 'Plaza Real', poi: 'ayto', r: 70, de: 'libre' }, { id: 'chopera', n: 'La Chopera', poi: 'chopera', r: 85, de: 'rival' },
  { id: 'toros', n: 'La Plaza de Toros', poi: 'toros', r: 80, de: 'rival' }, { id: 'futbol', n: 'El campo de fútbol', poi: 'deportes', r: 90, de: 'libre' }, { id: 'super', n: 'El Mercadona', xz: [-930, 300], r: 100, de: 'rival' },
  { id: 'pelayos', n: 'Pelayos centro', poi: 'pelayos', r: 150, de: 'rival' }, { id: 'costa', n: 'Costa de Madrid', xz: [800, -4120], r: 170, de: 'rival' }, { id: 'pantano', n: 'El pantano', xz: [6610, -770], r: 150, de: 'libre' },
];
export const COLOR = { rival: '#b0308a', libre: '#ffc62e', tuya: '#2fbf62' }, ROTULO = { rival: 'SIN CONQUISTAR', libre: 'HAZ UNA FIESTA AQUÍ', tuya: 'TUYA' };
export const estadoDe = (z, g) => g?.[z.id] ?? z.de, renta = (g) => ZONAS.filter((z) => estadoDe(z, g) === 'tuya').length * 180;
/** Cuántos hay en cada zona: más cuantas más lleves ganadas. */
export const cuantos = (tuyas) => ({ n: Math.min(8, 4 + (tuyas / 2 | 0)), armados: Math.min(3, tuyas / 3 | 0), refuerzo: Math.min(6, 2 + (tuyas / 2 | 0)) });

export function creaBandas(g, op, { arsenal, prog, extra }) {
  const S = g.S, p = g.player, N = extra.N, D = () => prog.nx().zonas ??= {}, de = (z) => estadoDe(z, D()), P = (z) => { const q = z.poi ? g.POI[z.poi]?.rp ?? g.POI[z.poi] : { x: z.xz[0], z: z.xz[1] }; return q; }, tuyas = () => ZONAS.filter((z) => de(z) === 'tuya').length;
  let en = null, L = [], gente = [], kit = null, tR = 0, ola = 0, suena = false, dia = -1, luces = [], avis = null;
  const CHUFLA = [['Fuki', 'Traigo hielo, altavoces y cero permisos.'], ['Papi', 'Como venga la Guardia Civil, esto es un cumpleaños.'], ['Fonsi', 'Baja el bajo, que se me mueve el empaste.'], ['La Trini', 'He puesto en el grupo «solo los de siempre». Vienen ochenta.'], ['El Nano', 'Yo vengo por la música. Y por la tortilla.']];
  /** Un hueco sin paredes cerca del centro de la zona. */
  function hueco(z) { if (z.c) return z.c; const q = P(z); if (!q) return null; const o = {}; for (let r = 4; r < 60; r += 4) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, x = q.x + Math.sin(a) * r, y = q.z + Math.cos(a) * r; o.x = x; o.z = y; g.collideCircle(o, 5, 0); const s = g.nearSeg(x, y, 12, (e) => e.drive); if (Math.hypot(o.x - x, o.z - y) < .02 && !s) return z.c = { x, z: y }; } return z.c = { x: q.x, z: q.z }; }
  const quitaKit = () => { if (!kit) return; g.scene.remove(kit); kit = null; luces = []; };
  function ponKit(z) {
    quitaKit(); const c = hueco(z), m = new Molde(), l = new Molde(); m.caja(0, 0, -3.6, 7, .5, 2.6, '#1d2024').caja(0, .5, -3.4, 2.6, 1, .9, '#111316'); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { m.caja(s * 3, .5 + i * 1, -3.6, 1.2, .96, 1, '#15171a'); m.tubo(s * 3, 1 + i * 1, -3.08, .36, .3, .05, '#3a3f45', 0, Math.PI / 2, 0, 16); } m.barra([s * 3.8, 0, -4.4], [s * 3.8, 4.6, -4.4], .07, '#8d9499').tubo(s * .7, 1.5, -3.4, .34, .34, .06, '#33373c', 0, 0, 0, 16); } m.barra([-3.8, 4.6, -4.4], [3.8, 4.6, -4.4], .07, '#8d9499'); l.caja(0, .7, -2.93, 2.3, .6, .03, '#ffb400'); for (let i = 0; i < 5; i++) l.bola(-3 + i * 1.5, 4.4, -4.3, .2, ['#ff3d7f', '#5ad1ff', '#8dff5a', '#ffd23f', '#b46bff'][i]); m.caja(5.4, 0, 1, 1.8, 1, .7, '#8a4a2a'); for (let i = 0; i < 6; i++) m.tubo(4.8 + i * .22, 1, 1, .05, .04, .26, i % 2 ? '#2f7d4a' : '#c9d3d8');
    kit = new T.Group(); const a = new T.Mesh(m.hecho(), g.matCar), b = new T.Mesh(l.hecho(), new T.MeshBasicMaterial({ vertexColors: true })); a.castShadow = true; for (const o of [a, b]) { o.userData.nxP = true; kit.add(o); } luces = [b.material]; kit.position.set(c.x, g.hgt(c.x, c.z), c.z); g.scene.add(kit);
  }
  const vacia = () => { for (const q of gente.splice(0)) g.scene.remove(q); };
  function ponGente(z, baila) { vacia(); const c = hueco(z), n = baila ? (op.directo ? 9 : 18) : op.directo ? 4 : 7, AC = baila ? ['Baile', 'Baile', 'Baile', 'Brazos', 'Bebe'] : ['Hablar', 'Bebe', 'Brazos', 'Telefono', 'Hablar']; for (let i = 0; i < n; i++) { const a = baila ? (R() - .5) * 2.4 : i / n * 6.283, r = baila ? 1 + R() * 6 : 2.2 + (i % 2) * .5, x = c.x + Math.sin(a) * r, y = c.z + Math.cos(a) * r, m = g.personMesh(g.pickM(g.SHIRTS), g.pickM(g.SKINS), g.pickM(g.PANTS), '#1d1613', { mujer: i % 2 === 1 }); m.position.set(x, g.hgt(x, y) + .05, y); m.rotation.y = baila ? Math.PI + (R() - .5) * .8 : a + Math.PI; m.userData.accion = { n: AC[i % 5], bucle: true, t: R() * 3, v: .85 + R() * .3 }; g.scene.add(m); gente.push(m); } }
  function entra(z) { en = z; ola = 0; const e = de(z); if (e === 'rival') { const c = hueco(z), q = cuantos(tuyas()); L = g.spawnFoes(c.x, c.z, q.n, N.rival, null, 5); arsenal.arma(L.slice(0, q.armados), .28); for (const b of L) b.st = 'idle'; } else { if (e === 'libre') ponKit(z); ponGente(z, e === 'tuya'); if (e === 'tuya') ponKit(z); } avisa(z); }
  function sale() { if (!en) return; g.clearEvtFoes(L); vacia(); quitaKit(); if (suena) { suena = false; if (!S.inside) g.stopMusic(); } en = null; }
  function avisa(z) { if (avis === z.id + de(z) || S.mission || window.__next?.grupo?.on || window.__next?.noche?.on) return; avis = z.id + de(z); const e = de(z); g.banner(z.n.toUpperCase(), { rival: `La tienen ${N.rival}. Échalos y es tuya`, libre: 'Nadie manda aquí. Monta una fiesta', tuya: 'Zona tuya' }[e], 2.6); }
  function gana(z, e) { D()[z.id] = e; g.save(); const n = tuyas(); if (e === 'libre') { g.banner('ZONA LIBRE', `${z.n}: ahora toca fiesta`, 3); prog.da(60, 'zona limpia'); S.money += 400; g.updMoney(); } else { prog.da(140, 'zona ganada'); g.banner(`${z.n.toUpperCase()} ES TUYA`, `${n} de ${ZONAS.length} · cobras ${renta(D())} € al día`, 4); if (n === ZONAS.length && !prog.nx().rey) { prog.nx().rey = 1; S.money += 25000; setTimeout(() => g.banner('LA COMARCA ES TUYA', '+25.000 €. ' + N.rival + ' se han pasado al pádel', 5), 4600); } g.updMoney(); g.save(); } g.uiSnd('success'); }
  function fiesta() {
    const z = en; if (!z || de(z) !== 'libre' || S.mission) return; if (S.money < 200) return g.hint('Hacen falta 200 € para los altavoces', 2.4); S.money -= 200; g.updMoney(); ponGente(z, true); const [w, t] = g.pickM(CHUFLA); g.hint(`${w}: «${t}»`, 3.4);
    g.startDJ(9, 1.05, (h, r) => { if (h / r >= .45) { gana(z, 'tuya'); window.__next?.fuegos?.lanza(z.c.x, z.c.z - 30, 14); } else { g.banner('SE HAN IDO A CASA', `${h} de ${r}. Prueba otra vez`, 3); ponGente(z, false); } });
  }
  g.DOORS.push({ get x() { return en && de(en) === 'libre' ? hueco(en).x : 1e6; }, get z() { return en ? hueco(en).z : 1e6; }, r: 4.5, label: 'Montar una fiesta (200 €)', short: 'FIESTA', act: fiesta });
  extra.radar = () => ZONAS.filter((z) => de(z) !== 'tuya' && P(z)).map((z) => ({ x: P(z).x, z: P(z).z, c: COLOR[de(z)], r: 5 }));
  extra.pintaZonas = (c, W2S, ve2, pill, u) => { for (const z of ZONAS) { const q = P(z); if (!q) continue; const e = de(z), [x, y] = W2S(q.x, q.z), r = Math.max(9 * u, Math.abs(W2S(q.x + z.r, q.z)[0] - x)); if (x < -r || y < -r) continue; c.save(); c.globalAlpha = .3; c.fillStyle = COLOR[e]; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.globalAlpha = 1; c.strokeStyle = COLOR[e]; c.lineWidth = 2.5 * u; if (e !== 'tuya') c.setLineDash([9 * u, 6 * u]); c.stroke(); c.restore(); if (r > 26 * u && ve2(x, y)) pill(c, ROTULO[e], x, y + r + 12 * u, e === 'libre' ? '#17120a' : '#fff', COLOR[e], 12 * u); } };
  return {
    ZONAS, de, P, tuyas, fiesta, gana, hueco, get en() { return en; }, get rivales() { return L; }, get gente() { return gente.length; },
    enMapa: () => ZONAS.filter((z) => P(z)).map((z) => ({ n: `${z.n}: ${ROTULO[de(z)].toLowerCase()}`, t: 'Zona', x: P(z).x, z: P(z).z })),
    antes(dt) {
      if (!(dt > 0) || S.over > 0) return; if (dia < 0) dia = S.dayN; if (S.dayN !== dia) { dia = S.dayN; const n = renta(D()); if (n) { S.money += n; g.updMoney(); g.hint(`Tus zonas dejan ${n} €`, 3); } }
      if (en && luces[0]) luces[0].color.setHSL(performance.now() / 900 % 1, .5, .72);
      if ((tR -= dt) > 0) return; tR = .4; if (S.inside) return; const z = ZONAS.find((q) => { const o = P(q); return o && Math.hypot(o.x - p.x, o.z - p.z) < (q === en ? q.r + 60 : q.r + 10); }) ?? null, alto = p.car?.aire && p.car.alto;
      if (en && (z !== en || S.mission)) return sale(); if (!en) { if (z && !S.mission && !alto && !g.cine && S.chap !== undefined && g.running !== false) entra(z); return; }
      const e = de(en), c = hueco(en), d = Math.hypot(c.x - p.x, c.z - p.z), son = e === 'tuya' && d < 60 && !g.mini && !p.car; if (son !== suena && !g.mini) { suena = son; if (son) g.startMusic(true); else g.stopMusic(); }
      if (e === 'rival' && L.length && !L.some((b) => b.st !== 'down' && g.brawlers.includes(b))) { if (!ola) { ola = 1; const q = cuantos(tuyas()), M = g.spawnFoes(c.x + 14, c.z, q.refuerzo, N.rival, null, 4); if (q.armados) arsenal.arma(M.slice(0, 1), .28); L.push(...M); g.banner('¡VIENEN MÁS!', N.rival, 1.8); } else { const q = en; setTimeout(() => g.clearEvtFoes(L), 2500); gana(q, 'libre'); ponKit(q); ponGente(q, false); } }
    },
  };
}
