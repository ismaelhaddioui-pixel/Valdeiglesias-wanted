// Costa de Madrid: la urbanización de dinero camino del pantano. Las calles son las de verdad (OpenStreetMap); los chalés, la garita y Las
// Curvas son del juego. Cochazos en la puerta, concurso de derrapes, un taller sin cartel y la Guardia Civil cerrando la entrada.
import { CAROS } from './flota.js';

export const RIVALES = [['La Trini', 2200], ['El Nano', 4300], ['La Sombra', 7600]], PREMIOS = [3500, 1500, 600, 0], PLAZO = 95;
/** Puesto (1 a 4) con estos puntos. */
export const puesto = (n) => 1 + RIVALES.filter((r) => r[1] > n).length;
/** Lo que pagan por un coche ajeno, y lo que cuestan unos papeles nuevos. */
export const pagan = (precio, hp = 100) => Math.round(precio * .22 * (.35 + .65 * Math.max(0, Math.min(100, hp)) / 100) / 50) * 50, papeles = (precio) => Math.round(precio * .28 / 50) * 50;
export const enCosta = (x, z) => x > 740 && x < 3760 && z < -2400 && z > -4260 || Math.hypot(x - 2410, z + 2600) < 260;

export function creaCosta(g, op, { comarca, obrador: O, deriva, taller, guion: G, extra, prog }) {
  const S = g.S, C = comarca.C; if (!C?.chales?.length) return { on: false, antes() {}, cierra() {} };
  const CH = C.chales, col = ['#b8140f', '#ffb400', '#16181c', '#e6e6e1', '#1469d6', '#0c6b3c', '#6c7176', '#ff4a12'], aparcados = new Map(); let t = 0, corte = null, cdC = 0;
  g.zonaCara = (c) => enCosta(c.x, c.z);

  // ---------- los chalés: tres trazas, con piscina, porche y muro ----------
  const PARED = ['#efe9dc', '#e9e4da', '#d8c7a8', '#f3f1ec'], VID = '#27404d';
  function chale(k, i, q) {
    const p = PARED[i % 4], tipo = i % 3, cim = q.y - q.lo + 2.5, osc = '#2b2d30', mad = '#7b5230', R = 'revoco'; k.mol(R).caja(0, -cim, 0, 20, cim, 16, '#b9ae9a'); k.muro(0, 0, 20, 16, .1, 0, -cim); k.planta(0, 0, 0, 20, 16);
    const caja = (x, y, z, w, h, d, c = p, ch = true) => { k.mol(R).caja(x, y, z, w, h, d, c); if (ch) k.muro(x, z, w, d, y + h, 0, y); }, hueco = (x, y, z, w, h, d) => k.mol('').caja(x, y, z, w, h, d, VID);
    if (tipo === 0) { // racionalista: dos cajas cruzadas y voladizo de madera
      caja(-2.5, 0, -2, 13, 3.1, 8.6); caja(1, 3.1, -2.4, 12, 2.9, 7.4, '#f6f5f1'); k.mol('').caja(1, 6, -2.4, 12.6, .22, 8, osc); k.mol('').caja(-2.5, 3.1, -.6, 13.6, .22, 11, osc); hueco(-4.6, .15, 2.32, 6.4, 2.6, .06); hueco(1.4, 3.6, 1.32, 9, 2, .06); k.mol('').caja(3, .1, 2.33, 1.3, 2.4, .08, mad); for (const x of [-8.4, 3.6]) k.tubo('', x, 0, 4.4, .12, .12, 3.1, osc, 8);
    } else if (tipo === 1) { // serrano: piedra, teja y porche con arcos
      caja(0, 0, -2.4, 15, 3.2, 8, '#cdbb9b'); caja(-3, 3.2, -2.4, 9, 2.6, 7.6, p); for (const [x, y, w, d] of [[0, 3.2, 16, 9], [-3, 5.8, 10, 8.6]]) for (const s of [1, -1]) k.mol('tejado').caja(x, y + .75, -2.4 + s * d / 4, w, .16, d / 2 + .5, '#a4553a', 0, s * .36); for (const x of [-5.4, -1.8, 5.4]) hueco(x, .8, 1.63, 1.7, 1.6, .06); for (const x of [-5.6, -.6]) hueco(x, 3.9, 1.43, 1.4, 1.3, .06); k.mol('').caja(2, 0, 1.64, 1.4, 2.4, .08, mad); k.tubo('granito', 6.2, 0, -5, .7, .55, 7.6, '#9d978c', 8);
    } else { // blanco de escalones, con torre de cristal
      caja(-3.4, 0, -2.6, 11, 3.2, 7.6, '#f4f2ee'); caja(4.4, 0, -1.6, 5, 6.4, 6, '#f4f2ee'); caja(-3.8, 3.2, -3.4, 8, 2.7, 5.6, '#f4f2ee'); hueco(4.4, .3, 1.43, 3.6, 5.6, .06); hueco(-4.6, .5, 1.23, 6.6, 2.2, .06); hueco(-3.8, 3.7, -.57, 5.8, 1.7, .06); k.mol('').caja(-3.4, 3.2, .7, 11.2, .12, .1, '#c9ccd0'); k.mol('').caja(-3.4, 4.05, .9, 11, .06, .06, '#c9ccd0'); k.mol('').caja(.6, 0, 1.24, 1.2, 2.4, .08, osc);
    }
    // piscina, tumbonas, seto y la escalera hasta la calle
    const px = i % 2 ? 5.6 : -5.6; k.mol('').caja(px, .01, 5.4, 7.4, .06, 3.9, '#e7e1d4'); k.mol('').caja(px, .02, 5.4, 6.4, .08, 3, '#2fb4cf'); if (!op.directo) for (const s of [-1, 1]) k.mol('').caja(px + s * 1.4, .1, 7.5, .7, .22, 1.5, '#f2efe8', 0, -.12);
    k.mol('').caja(0, 0, -7.9, 20, 1.7, .5, '#2f4a26'); for (const s of [-1, 1]) { k.mol('').caja(s * 9.8, 0, 0, .5, 1.7, 16, '#31502a'); k.muro(s * 9.8, 0, .5, 16, 1.7); } k.muro(0, -7.9, 20, .5, 1.7); for (const s of [-1, 1]) { k.mol(R).caja(s * 6, 0, 7.8, 8, 1, .3, p); k.muro(s * 6, 7.8, 8, .3, 1); }
    const [ax, az] = k.W(0, 11.5), sue = g.hgt(ax, az) - k.Y0; if (Math.abs(sue) > .15) k.sube(R, 0, sue, 8 + Math.min(4.5, Math.abs(sue) * 1.5 + .6), 0, 0, 8, 3, '#c9bfae'); if (!op.directo && i % 4 === 1) k.mol('luz').caja(0, 2.5, tipo === 1 ? 1.72 : 2.4, .3, .16, .1, '#ffd9a0');
  }
  CH.forEach((q, i) => O.pon({ id: 'chale' + i, n: 'Chalé', x: q.x, z: q.z, y: q.y, yaw: q.yaw, r: 13, lejos: op.directo ? 260 : 420, haz: (k) => chale(k, i, q) }));

  // ---------- la entrada: arco, garita y barreras ----------
  const puerta = (() => { const p = C.calles.find((c) => /Gale/.test(c[1] || '') && Math.hypot(c[2][0] - 771, c[2][1] + 4213) < 5)?.[2]; if (!p) return null; let m = 48; for (let i = 0; i + 3 < p.length; i += 2) { const l = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); if (l >= m) { const dx = (p[i + 2] - p[i]) / l, dz = (p[i + 3] - p[i + 1]) / l; return { x: p[i] + dx * m, z: p[i + 1] + dz * m, yaw: Math.atan2(dx, dz), dx, dz }; } m -= l; } return null; })();
  if (puerta) O.pon({ id: 'costa', n: 'Costa de Madrid', x: puerta.x, z: puerta.z, yaw: puerta.yaw, r: 14, lejos: 420, haz(k) {
    for (const s of [-1, 1]) { k.caja('granito', s * 6.4, -.6, 0, 1.4, 6.2, 1.4, '#b7ae9e'); k.mol('oro').bola(s * 6.4, 6, 0, .42, '#ffffff'); k.caja('revoco', s * 11, -.6, 0, 8, 2.4, .4, '#efe9dc'); } k.mol('granito').caja(0, 4.7, 0, 14.4, .9, .9, '#c4bbab'); k.cartel('COSTA DE MADRID', 0, 5.15, .48, 7, '#14323f', '#f4e3b0'); k.cartel('BUEN VIAJE', 0, 5.15, -.48, 7, '#14323f', '#f4e3b0', Math.PI);
    k.caja('revoco', 8.6, 0, -4.4, 2.4, 2.7, 2.4, '#f3f1ec'); k.mol('').caja(8.6, 1.1, -4.4, 2.46, 1, 2.46, VID).caja(8.6, 2.7, -4.4, 3, .16, 3, '#2b2d30'); k.persona(6.9, -4.4, -Math.PI / 2, 'Guardia', ['#22384f', '#c98e68', '#1c2733', '#1b1512']); for (const s of [-1, 1]) k.suelto(new k.Molde().caja(-s * 2, 0, 0, 4, .1, .1, '#f3f1ec').caja(-s * 2.6, -.01, 0, .9, .12, .12, '#c9301f').caja(-s * .9, -.01, 0, .9, .12, .12, '#c9301f'), '', s * 5.2, 1, -2, (o, dt) => { const m = corte ? 0 : -s * 1.35; o.rotation.z += (m - o.rotation.z) * Math.min(1, dt * 2.5); });
  } });

  // ---------- la explanada de derrapes, al empezar Las Curvas ----------
  O.pon({ id: 'derrapes', n: 'Explanada de Las Curvas', x: 2438, z: -2760, yaw: -Math.PI / 2, r: 30, lejos: 380, haz(k) {
    k.mol('asfalto').caja(0, -1.2, 0, 40, 1.27, 46, '#6f7174').caja(0, -.62, 26, 40, .6, 7, '#6f7174', 0, .09); for (let i = 0; i < 26; i++) { const a = i * .24, r = 9 + (i % 3) * .25; k.mol('').caja(Math.sin(a) * r, .075, Math.cos(a) * r, 2.3, .008, .26, '#1b1c1e', a); k.mol('').caja(Math.sin(a + .1) * (r - 1.6), .075, Math.cos(a + .1) * (r - 1.6), 2.2, .008, .24, '#202124', a); }
    k.caja('', -11, 0, -15, 7, .9, 4.4, '#1d2024', { piso: 1 }); for (const s of [-1, 1]) { k.caja('', -11 + s * 4.6, 0, -15, 1.2, 3, 1.1, '#141618'); for (const y of [.75, 2.05]) k.mol('').tubo(-11 + s * 4.6, y, -14.43, .46, .46, .05, '#2c3036', 0, Math.PI / 2, 0, 16); } k.caja('', -11, .9, -15.4, 2, .95, .8, '#c9a227'); k.cartel('LAS CURVAS', -11, 3.6, -16.6, 8, '#111', '#ffb400'); k.mol('').barra([-15, 0, -16.7], [-15, 4.6, -16.7], .07, '#8d9499').barra([-7, 0, -16.7], [-7, 4.6, -16.7], .07, '#8d9499');
    for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) k.mol('').tubo(17 - i * .02, j * .24, -12 + i * 2.8, .36, .36, .23, j % 2 ? '#c9301f' : '#ecece6', 0, 0, 0, 12); k.muro(17, 0, .8, 26, .8);
    const L = ['Baile', 'Hablar', 'Brazos', 'Bebe', 'Baile', 'Si', 'Hablar', 'Baile', 'Telefono', 'Brazos']; for (let i = 0; i < (op.directo ? 5 : 10); i++) k.persona(-4 + i * 1.7, -17 - (i % 2) * 1.1, i * .3 - 1, L[i]); k.persona(-11, -12, 0, 'Hablar', ['#e0218a', '#c98e68', '#1b1b1d', '#2b1d14']); k.puerta(-11, -10.4, 5, 'Concurso de derrapes', 'CONCURSO', concurso);
    k.mol('luz').caja(-15, 4.6, -16.6, .5, .3, .2, '#fff0cf').caja(-7, 4.6, -16.6, .5, .3, .2, '#fff0cf');
  } });

  // ---------- el taller sin cartel ----------
  O.pon({ id: 'clandestino', n: 'La nave del Titi', x: 2562, z: -2486, yaw: Math.PI, r: 20, lejos: 340, haz(k) {
    const ch = '#6f7a80'; k.mol('').caja(0, .02, 3, 30, .05, 20, '#4d4a45'); for (const [x, z, w, d] of [[-8, -4, .3, 12], [8, -4, .3, 12], [0, -10, 16, .3]]) k.caja('', x, 0, z, w, 4.6, d, ch); for (const s of [-1, 1]) k.mol('').caja(s * 4.1, 4.78, -4, 8.6, .12, 13, '#5b6468', 0, 0, -s * .12); k.caja('', -5.9, 0, 2, 4, 4.4, .25, ch); k.caja('', 5.9, 0, 2, 4, 4.4, .25, ch); k.mol('').caja(0, 3.7, 2, 8, .7, .3, '#3c4246');
    for (let i = 0; i < 4; i++) { k.caja('', -6.6 + i * 1.5, 0, -9.3, 1.4, 1, .7, i % 2 ? '#8d1f14' : '#2b3036'); for (let j = 0; j < 4; j++) k.mol('').tubo(4 + i * .95, j * .23, -9.1, .36, .36, .22, '#151619', 0, 0, 0, 12); } for (const s of [-1, 1]) { k.caja('', s * 1.5, 0, -4.6, .5, .35, 4.6, '#c9a227'); k.caja('', s * 2.1, 0, -4.6, .3, 3, .35, '#a33b1f'); }
    for (let i = 0; i < 3; i++) { k.caja('', 6.6, 0, -6.6 + i * 1.6, 1.3, 1.3, 1.4, '#141618'); k.mol('').tubo(5.93, .65, -6.6 + i * 1.6, .5, .5, .05, '#30353b', 0, 0, Math.PI / 2, 18).tubo(5.9, .65, -6.6 + i * 1.6, .16, .16, .06, '#8d949b', 0, 0, Math.PI / 2, 12); } k.mol('luz').caja(0, 4.2, -4, 8, .1, .3, '#ff4fb0').caja(-7.8, 2.4, -4, .08, .1, 9, '#39d5ff').caja(7.8, 3, -4, .08, .1, 9, '#39d5ff');
    k.persona(3, .6, -.4, 'Hablar', ['#1b1b1d', '#c98e68', '#3a3d40', '#1b1512']); k.persona(-3.4, -4, 1.4, 'Interactuar', ['#8d1f14', '#e0ac83', '#24303a', '#5a3a22']); k.puerta(0, 3.4, 6, 'Hablar con el Titi', 'EL TITI', titi);
  } });
  const chapa = (m) => { const f = g.CARSHOP.find((q) => q.nx === m); return f ?? null; }, enCoche = () => { const c = g.player.car; return c?.nxF && !c.police && !c.bike && !c.aire && !c.agua && !c.tren ? c : null; };
  function titi() {
    const c = enCoche(), f = c && chapa(c.nxF.n), mio = c && (c.ownId || c.mine), op1 = [];
    if (c) op1.push(['Trucarlo: centralita, escape libre y graves', () => { g.closeDlg(); taller.abre(c, true); }]);
    if (c && f && !mio) { const v = pagan(f.price, c.hp), n = papeles(f.price); op1.push([`Vendérselo · +${v.toLocaleString('es-ES')} €`, () => { g.closeDlg(); if (c.burnt || c.hp <= 0) return; g.enterExit(); setTimeout(() => { if (g.cars.includes(c) && g.player.car !== c) g.removeCar(c); }, 900); S.money += v; g.updMoney(); prog.da(60, 'coche'); g.uiSnd('success'); g.banner('VENDIDO', `${f.n} · +${v.toLocaleString('es-ES')} €`, 3); g.save(); }]);
      if (!S.cars[f.id]) op1.push([`Papeles nuevos: a tu garaje · ${n.toLocaleString('es-ES')} €`, () => { if (S.money < n) return g.hint(`Te faltan ${(n - S.money).toLocaleString('es-ES')} €`, 2.4); g.closeDlg(); S.money -= n; g.updMoney(); S.cars[f.id] = { n: f.n }; c.ownId = f.id; c.mine = true; c.secOk = true; c.col = c.nxF.look[1]; const m = g.carMods(c); m.nx = { ...taller.nx(c), h: true, pint: c.col }; g.saveMods(c); g.save(); g.uiSnd('success'); g.banner('YA ES TUYO', `${f.n}, con papeles «casi» buenos`, 3.4); }]); }
    op1.push(['¿Y esto es legal?', () => g.dlgText('El Titi', 'Legal, legal… ¿Tú ves algún cartel? Pues eso. Si te paran, el coche te lo dejó un primo. Todos tenemos un primo.')], ['Me voy', () => g.closeDlg()]);
    g.openDialog({ name: 'El Titi', text: c ? mio ? 'Buena máquina. Te la dejo que se oiga desde Pelayos. Eso sí: la Guardia Civil también tiene orejas.' : 'Ese coche no es tuyo, y aquí no se pregunta. ¿Vender, papeles o caña?' : 'Tráeme un coche, hombre. A pie no te puedo poner turbo. Por la urbanización hay unos cuantos con las llaves puestas.', opts: op1 });
  }

  // ---------- el concurso ----------
  function concurso() {
    const m = prog.nx().concurso || 0; g.openDialog({ name: 'La Juez', text: `${PLAZO} segundos bajando Las Curvas. Cruzado y seguido, cuanto más mejor; si te das, pierdes esa tanda. ${m ? `Tu mejor marca: ${m.toLocaleString('es-ES')}.` : 'Hoy corren la Trini, el Nano y la Sombra.'}`, opts: [['Me apunto · 200 €', () => { if (S.money < 200) return g.hint('Son 200 € de inscripción', 2); if (S.mission) return g.hint('Termina antes lo que llevas entre manos', 2); g.closeDlg(); S.money -= 200; g.updMoney(); empieza(); }], ['Solo miro', () => g.closeDlg()]] });
  }
  let puntos = 0;
  function empieza() {
    puntos = 0; g.startMission2({ id: 'curro-derrapes', hidden: 1, name: 'Concurso de Las Curvas', pay: 0, steps: [
      G.haz('Súbete a un coche', null, () => !!enCoche(), ''),
      G.haz('Derrapa por Las Curvas', (x) => { x.q = PLAZO; puntos = 0; deriva.oye = (n) => { puntos += n; }; G.guia({ x: 2368, z: -1450 }); g.banner('¡DALE!', 'Freno de mano, contravolante y gas', 1.8); }, (dt, x) => {
        x.q -= dt; if (!enCoche()) { x.f = (x.f || 0) + dt; if (x.f > 12) { deriva.oye = null; return G.fin('fail'); } } else x.f = 0; const p = puesto(puntos); x.txt = `${Math.max(0, Math.ceil(x.q))} s · ${puntos.toLocaleString('es-ES')} puntos · ${p}.º`; if (x.q > 0) return false; if (deriva.D && x.q > -4) return false;
        deriva.oye = null; const nx = prog.nx(), pre = PREMIOS[p - 1], r = puntos > (nx.concurso || 0); if (r) nx.concurso = puntos; S.money += pre; g.updMoney(); prog.da([140, 80, 50, 25][p - 1], 'derrape'); g.save(); g.uiSnd(p < 4 ? 'success' : 'fail'); g.banner(p === 1 ? '¡HAS GANADO!' : `${p}.º PUESTO`, `${puntos.toLocaleString('es-ES')} puntos${pre ? ` · +${pre.toLocaleString('es-ES')} €` : ''}`, 4); return true;
      }, 'Te has quedado sin coche'),
      G.haz('¡La Guardia Civil! Han cerrado la entrada: sal por Las Curvas o por las pistas', () => { G.guia({ x: 2500, z: -850 }); g.setWanted(2); cierra(); g.banner('¡AGUA, AGUA!', 'Vienen por la entrada principal', 3); }, () => S.wanted === 0),
    ] });
  }

  // ---------- la Guardia Civil cierra la entrada ----------
  function cierra() {
    if (corte || !puerta) return; const q = corte = { cars: [], cops: [] }; if (Math.hypot(g.player.x - puerta.x, g.player.z - puerta.z) < 60) { corte = null; return; }
    for (const s of [-1, 1]) { const c = g.makeCar('gc'); c.x = puerta.x + puerta.dx * 9 - puerta.dz * s * 1.9; c.z = puerta.z + puerta.dz * 9 + puerta.dx * s * 1.9; c.yaw = puerta.yaw + Math.PI / 2 + (s > 0 ? Math.PI : 0); c.mode = 'parked'; c.keep = true; c.checkCar = true; g.placeCar(c); q.cars.push(c); }
    for (let i = 0; i < 3; i++) { const b = g.newCop(puerta.x + puerta.dx * (13 + i) + puerta.dz * (i - 1) * 3, puerta.z + puerta.dz * (13 + i) - puerta.dx * (i - 1) * 3, true); b.st = 'fight'; b.temp = true; q.cops.push(b); }
    g.roadblocks.push({ t: 240, cars: q.cars, cops: q.cops }); q.t = 0; if (!S.mission) g.hint('Han cerrado la entrada de Costa de Madrid. Sal por Las Curvas o por las pistas del pinar', 4.5);
  }

  // ---------- cochazos en la puerta ----------
  function reparte() {
    const p = g.player, V = op.directo ? 190 : 300; for (const [i, c] of aparcados) { if (!g.cars.includes(c)) { aparcados.set(i, null); continue; } const q = CH[i]; if (c === p.car || c.mine || c.ownId || Math.hypot(c.x - q.rx, c.z - q.rz) > 14) { c.keep = false; aparcados.set(i, null); } else if (Math.hypot(q.x - p.x, q.z - p.z) > V * 1.25) { g.removeCar(c); aparcados.delete(i); } }
    for (let i = 0; i < CH.length; i++) { const q = CH[i]; if (aparcados.has(i) || i % 3 === 2 || Math.hypot(q.x - p.x, q.z - p.z) > V) continue; const c = g.makeCar('civil', col[i * 5 % col.length]), l = (g.nearSeg(q.rx, q.rz, 8)?.s.w ?? 6) / 2 - .4, a = Math.atan2(q.x - q.rx, q.z - q.rz); c.nxQ = [CAROS[i * 3 % CAROS.length], col[i * 5 % col.length]]; const f = chapa(c.nxQ[0]); if (f) { c.acc = f.acc; c.max = f.max; } c.x = q.rx + Math.sin(a) * l + Math.sin(q.ry) * 7; c.z = q.rz + Math.cos(a) * l + Math.cos(q.ry) * 7; c.yaw = q.ry + (i % 2 ? Math.PI : 0); c.mode = 'parked'; c.keep = true; c.driver = false; g.placeCar(c); aparcados.set(i, c); return; }
  }
  const P = g.POI; if (puerta) P.costa = { id: 'costa', name: 'Costa de Madrid', x: puerta.x + puerta.dx * 20, z: puerta.z + puerta.dz * 20, kind: 'nx' }; P.derrapes = { id: 'derrapes', name: 'Las Curvas (derrapes)', x: 2414, z: -2760, kind: 'nx', rp: { x: 2391, z: -2760 } }; P.clandestino = { id: 'clandestino', name: 'La nave del Titi', x: 2562, z: -2498, kind: 'nx', rp: { x: 2558, z: -2508 } };
  extra.concurso = empieza;
  return { on: true, CH, puerta, cierra, titi, concurso, empieza, aparcados, get corte() { return corte; }, get puntos() { return puntos; },
    antes(dt) { if (!(dt > 0) || (t -= dt) > 0) return; t = .35; const p = g.player; if (corte && (corte.t = (corte.t ?? 0) + .35) > 2 && (S.wanted === 0 || corte.t > 240)) { corte = null; cdC = 60; } cdC -= .35; const en = enCosta(p.x, p.z); if (S.wanted >= 2 && !corte && cdC < 0 && en && p.car && !p.car.aire && !S.inside) cierra(); if ((en || aparcados.size) && !S.inside) reparte(); } };
}
