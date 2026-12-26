// Boxeo y artes marciales: gimnasio con ring, saco y tatami, combates con guardia, esquiva y combos,
// una historia de secundarias con cine, y lo aprendido se nota al pelear en la calle.
const T = window.THREE, CLAVE = 'vw_next_gym';
// clip, velocidad, segundo del impacto (medido en la animación), daño, cansancio, alcance y dónde pega
export const GOLPES = {
  jab: { n: 'Jab', v: 1.35, hit: .2, d: 5, c: 6, r: 1.5, a: .62, txt: 'Jab' },
  directo: { n: 'Cross', v: 1.25, hit: .27, d: 9, c: 11, r: 1.5, a: .7, txt: 'Directo' },
  gancho: { n: 'Gancho', v: 1.1, hit: .25, d: 14, c: 18, r: 1.4, a: .75, txt: 'Gancho' },
  patada: { n: 'PatadaFrontal', v: 1.15, hit: .37, d: 13, c: 16, r: 1.75, a: .95, cuerpo: 1, txt: 'Patada' },
  circular: { n: 'PatadaCircular', v: 1.1, hit: .43, d: 20, c: 26, r: 1.7, a: 1.05, txt: 'Circular' },
};
/** Daño de un golpe según combo, contraataque, cansancio y guardia del otro. */
export function dano(k, { combo = 0, contra = false, cansado = false, guardia = false, fuerza = 1 } = {}) { return GOLPES[k].d * fuerza * (1 + Math.min(5, combo) * .1) * (contra ? 1.7 : 1) * (cansado ? .5 : 1) * (guardia ? .18 : 1); }
const COMBOS = [['jab', 'jab', 'directo'], ['jab', 'directo', 'gancho'], ['jab', 'gancho', 'directo'], ['directo', 'gancho', 'jab', 'directo'], ['jab', 'jab', 'gancho', 'directo']], KATAS = [['jab', 'patada'], ['patada', 'directo', 'circular'], ['jab', 'directo', 'patada'], ['circular', 'patada', 'gancho'], ['jab', 'patada', 'circular']];
const RIVALES = {
  sparring: { n: 'Toni «el Mimbre»', look: ['#2f6f9f', '#d8a47f', '#1b1b1b', '#1a120c', { avatar: 'Male_Adult_08' }], hp: 70, nivel: 1, fza: .7 },
  karate: { n: 'Sensei Aurora', look: ['#f2f2ee', '#e6bd98', '#f2f2ee', '#2b1d14', { mujer: true, avatar: 'Female_Adult_08' }], hp: 85, nivel: 2, fza: .8, pies: true },
  semi: { n: '«El Grúa» de Cadalso', look: ['#7a2f2a', '#c68a5e', '#1b1b1b', '#111111', { avatar: 'Male_Adult_07' }], hp: 110, nivel: 3, fza: 1.05, cae: 1 },
  final: { n: '«Lince» Barroso', look: ['#151515', '#b57f56', '#7d1f1b', '#0d0d0d', { avatar: 'Male_Adult_18' }], hp: 135, nivel: 4, fza: 1.15, cae: 1, pies: true },
};

export function creaPelea(g, op) {
  const P = { on: false, guardado: { box: 0, kar: 0, saga: 0, ganadas: 0 } }; try { Object.assign(P.guardado, JSON.parse(localStorage.getItem(CLAVE) || '{}')); } catch { /* sin guardado */ }
  const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(P.guardado)); } catch { /* modo privado */ } };
  const H = document.createElement('div'); H.id = 'nxPe'; H.innerHTML = `<div class="v"><div class="yo"><b>Tú</b><i><u></u></i><i class="a"><u></u></i></div><time></time><div class="el"><b></b><i><u></u></i><i class="a"><u></u></i></div></div><p class="t" aria-live="polite"></p><p class="q"></p>
<div class="bo"><button data-a="jab">Jab<kbd>J</kbd></button><button data-a="directo">Directo<kbd>K</kbd></button><button data-a="gancho">Gancho<kbd>L</kbd></button><button data-a="patada">Patada<kbd>U</kbd></button><button data-a="circular">Circular<kbd>I</kbd></button><button data-a="guardia" class="g">Guardia<kbd>Espacio</kbd></button><button data-a="esquiva" class="g">Esquiva<kbd>Mayús</kbd></button></div><button class="fin">Dejarlo</button>`; document.body.append(H);
  // los rótulos que flotan (nombres, cartel de la sala) estorban en una pelea y en el cine
  const rotulos = (ver) => { if (ver) { for (const o of tapados) o.visible = true; tapados = []; } else if (sala && !tapados.length) g.scene.traverse((o) => { if (o.isSprite && o.visible && Math.abs(o.matrixWorld.elements[12] - sala.ox) < 9 && Math.abs(o.matrixWorld.elements[14] - sala.oz) < 7) { o.visible = false; tapados.push(o); } }); }; let tapados = [];
  const $ = (s) => H.querySelector(s), TECLA = { KeyJ: 'jab', KeyK: 'directo', KeyL: 'gancho', KeyU: 'patada', KeyI: 'circular', Space: 'guardia', ShiftLeft: 'esquiva', ShiftRight: 'esquiva' };
  let sala = null, saco = null, yo = null, ri = null, modo = '', reloj = 0, fin = null, combo = null, cam0 = null, publico = [], entrena = null, calleN = 0, calleT = 0, sacude = 0, avisoT = 0, elRival = null;
  const azar = (a) => a[Math.random() * a.length | 0], suelo = (x, z) => g.S.inside ? g.IY + .08 : g.hgt(x, z) + .08, texto = (s, d = 1) => { $('.t').textContent = s; avisoT = d; };

  // ---- la sala ----
  function monta() {
    const R = g.ROOMS.gym; if (!R || sala) return; const { ox, oz } = R, y = g.IY; sala = { ox, oz, y, ring: [ox - 4.6, oz + 2], tat: [ox + 4.6, oz + 2.4], saco: [ox - .9, oz + .3] };
    const G = new T.Group(); G.position.set(ox, y, oz); const M = (c, r = .8, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), caja = (w, h, d, x, yy, z, m) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x - ox, yy, z - oz); G.add(o); return o; }, cil = (r, h, x, yy, z, m, rx = 0, rz = 0) => { const o = new T.Mesh(new T.CylinderGeometry(r, r, h, 14), m); o.position.set(x - ox, yy, z - oz); o.rotation.set(rx, 0, rz); G.add(o); return o; };
    const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace; x.anisotropy = 4; return x; }, [rx, rz] = sala.ring, [tx, tz] = sala.tat, L = 2.25;
    const lona = new T.Mesh(new T.PlaneGeometry(4.7, 4.7), new T.MeshStandardMaterial({ roughness: .9, map: lienzo(512, 512, (c) => { c.fillStyle = '#d9d4c7'; c.fillRect(0, 0, 512, 512); c.strokeStyle = '#1d3a63'; c.lineWidth = 26; c.strokeRect(13, 13, 486, 486); c.fillStyle = '#1d3a63'; c.font = '700 54px "Barlow Condensed",sans-serif'; c.textAlign = 'center'; c.fillText('SAN MARTÍN', 256, 245); c.font = '700 34px "Barlow Condensed",sans-serif'; c.fillText('CLUB DE BOXEO', 256, 288); c.globalAlpha = .06; c.fillStyle = '#4a2c1c'; for (let i = 0; i < 60; i++) { c.beginPath(); c.arc(Math.random() * 512, Math.random() * 512, 4 + Math.random() * 26, 0, 7); c.fill(); } }) })); lona.rotation.x = -Math.PI / 2; lona.position.set(rx - ox, .05, rz - oz); G.add(lona);
    const post = M('#22252c', .4, .6), rojo = M('#a8221a', .6), azul = M('#1f4c8a', .6), blanco = M('#e9e6dd', .6); for (const a of [-1, 1]) for (const b of [-1, 1]) { cil(.045, 1.35, rx + a * L, .7, rz + b * L, post); caja(.2, .95, .2, rx + a * (L - .07), .82, rz + b * (L - .07), a * b > 0 ? rojo : azul); }
    [[.5, rojo], [.85, blanco], [1.2, azul]].forEach(([h, m]) => { for (const s of [-1, 1]) { cil(.022, L * 2, rx, h, rz + s * L, m, 0, Math.PI / 2); cil(.022, L * 2, rx + s * L, h, rz, m, Math.PI / 2); } });
    const tat = new T.Mesh(new T.PlaneGeometry(4.6, 4.2), new T.MeshStandardMaterial({ roughness: .95, map: lienzo(512, 512, (c) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const borde = !i || !j || i === 3 || j === 3; c.fillStyle = borde ? '#9c2a22' : (i + j) % 2 ? '#3c6b57' : '#427461'; c.fillRect(i * 128 + 1, j * 128 + 1, 126, 126); } }) })); tat.rotation.x = -Math.PI / 2; tat.position.set(tx - ox, .045, tz - oz); G.add(tat);
    // saco colgado del techo, con su cadena
    saco = new T.Group(); saco.position.set(sala.saco[0] - ox, 2.9, sala.saco[1] - oz); const cuero = M('#6e1d15', .45), cu = new T.Mesh(new T.CapsuleGeometry(.19, .85, 6, 18), cuero); cu.position.y = -1.6; saco.add(cu); for (const h of [-1.25, -1.95]) { const a = new T.Mesh(new T.CylinderGeometry(.196, .196, .07, 18), M('#e8e2d2', .6)); a.position.y = h; saco.add(a); } const cad = new T.Mesh(new T.CylinderGeometry(.013, .013, 1, 6), post); cad.position.y = -.5; saco.add(cad); G.add(saco);
    // carteles
    const cartel = (tit, sub, col, x, z, ry) => { const m = new T.Mesh(new T.PlaneGeometry(1.1, 1.5), new T.MeshStandardMaterial({ roughness: .8, map: lienzo(300, 410, (c) => { c.fillStyle = col; c.fillRect(0, 0, 300, 410); c.fillStyle = '#f7efe0'; c.font = '400 58px Anton,Impact,sans-serif'; c.textAlign = 'center'; tit.split('|').forEach((q, i) => c.fillText(q, 150, 120 + i * 66, 270)); c.font = '600 26px "Barlow Condensed",sans-serif'; sub.split('|').forEach((q, i) => c.fillText(q, 150, 320 + i * 32, 270)); }) })); m.position.set(x - ox, 1.7, z - oz); m.rotation.y = ry; G.add(m); };
    cartel('LA|VELADA', 'San Martín de Valdeiglesias|Sábado, a las nueve', '#7d1f1b', ox - 7.85, oz + 2, Math.PI / 2); cartel('KÁRATE', 'Con la sensei Aurora|Martes y jueves', '#1f4a3c', ox + 7.85, oz + 2.4, -Math.PI / 2);
    g.scene.add(G); g.addCirc(...sala.saco, .3, y + 5);
    entrena = { name: 'Chema Roldán', g: g.personMesh('#3a3f45', '#d8a47f', '#20242b', '#8a8378', { avatar: 'Male_Adult_14' }), x: ox - 1.7, z: oz + 3.6, yaw: 1.6, room: 'gym', talk: () => menu() }; entrena.g.position.set(entrena.x, y + .08, entrena.z); entrena.g.rotation.y = entrena.yaw; entrena.g.userData.accion = { n: 'Brazos', bucle: true }; const nm = g.textSprite('Chema Roldán', .3, '#ffe08a', 'rgba(0,0,0,.6)'); nm.position.y = 2.1; entrena.g.add(nm); g.scene.add(entrena.g); g.inNPC.push(entrena);
  }
  const nivelTxt = () => `Boxeo ${P.guardado.box}/5 · Kárate ${P.guardado.kar}/5`;
  const SAGA = [['Guantes prestados (saco)', () => empiezaSaga(0)], ['Primer sparring', () => empiezaSaga(1)], ['Lo que enseña la sensei (kárate)', () => empiezaSaga(2)], ['«El Grúa» de Cadalso', () => empiezaSaga(3)], ['La velada de San Martín', () => empiezaSaga(4)]];
  function menu() {
    const s = P.guardado.saga, ir = (f) => () => { g.closeDlg(); f(); };
    g.openDialog({ name: 'Chema Roldán', text: s === 0 ? 'Tú pegas como quien espanta moscas. ¿Quieres aprender de verdad? Los guantes te los presto yo.' : s < SAGA.length ? `${nivelTxt()}. Te falta poco para la velada. ¿Qué hacemos hoy?` : `Campeón. ${nivelTxt()}. Aquí tienes tu casa.`, opts: [
      ...(s < SAGA.length ? [['Historia: ' + SAGA[s][0], ir(SAGA[s][1])]] : [['Repetir la velada (bolsa de 800 €)', ir(() => empiezaSaga(4))]]), ['Entrenar en el saco', ir(() => entrenaSaco(COMBOS))], ...(s > 0 ? [['Sparring en el ring', ir(() => combate('sparring'))]] : []), ...(s > 1 ? [['Kárate en el tatami', ir(() => combate('karate'))]] : []), ['Ahora no', () => g.closeDlg()]] });
  }

  // ---- cine ----
  const cine = (planos, sigue) => { rotulos(false); g.playCine(planos, () => { rotulos(true); sigue(); }); }, sube = (n, k) => { const G = P.guardado; if (k) { G.kar = Math.min(5, G.kar + n); } else G.box = Math.min(5, G.box + n); guarda(); };
  const pasa = (n) => { if (P.guardado.saga === n) P.guardado.saga = n + 1; guarda(); };
  function rival(k) { const R = RIVALES[k]; if (elRival?.k !== k) { if (elRival) g.scene.remove(elRival.g); elRival = { k, g: g.personMesh(R.look[0], R.look[1], R.look[2], R.look[3], R.look[4] ?? {}), name: R.n, room: 'gym', yaw: 0 }; g.scene.add(elRival.g); } elRival.g.visible = true; elRival.g.rotation.set(0, 0, 0); elRival.g.userData.accion = { n: 'Guardia', bucle: true }; return elRival; }
  function coloca(c, x, z, yaw, acc) { c.x = x; c.z = z; c.yaw = yaw; if (c.g && c !== g.player) { c.g.position.set(x, suelo(x, z), z); c.g.rotation.y = yaw; } if (acc) c.g.userData.accion = { n: acc, bucle: true }; }
  function gente(n) { const [rx, rz] = sala.ring; for (let i = publico.length; i < n; i++) { const p = g.personMesh(azar(['#7a3b2e', '#2f4f6f', '#c9b458', '#3f6b4a', '#8d8d92', '#5a3f6b']), azar(['#e0ac83', '#c68a5e', '#f1c9a5']), azar(['#26303f', '#3b3f45', '#4a3a2c']), azar(['#2b1d14', '#111111', '#8a6a4a']), i % 2 ? { mujer: true } : {}); publico.push(p); g.scene.add(p); } publico.forEach((p, i) => { p.visible = i < n; const a = [[2.9, -1.4], [2.9, .2], [2.9, 1.7], [-1.2, -2.75], [.4, -2.75], [1.7, -2.75]][i % 6]; p.position.set(rx + a[0], g.IY + .08, rz + a[1]); p.rotation.y = Math.atan2(-a[0], -a[1]); p.userData.accion = { n: i % 3 ? 'Si' : 'Baile', bucle: true, v: .8 + i * .07, t: i * .4 }; }); }
  function empiezaSaga(n) {
    const p = g.player, [rx, rz] = sala.ring, [tx, tz] = sala.tat, y = g.IY, C = entrena; p.ocupado = true;
    if (n === 0) { coloca(p, sala.saco[0] - .1, sala.saco[1] + 2, -.6); return cine([g.faceShot(C, 3.6, 'Chema Roldán', 'Estos guantes fueron míos. Con ellos gané poco y aprendí mucho.', .5, 2), g.orbitShot({ x: sala.saco[0], z: sala.saco[1], y: y - .6 }, 2.6, 1.9, .4, 1.5, 3.6, 'Chema Roldán', 'El saco no se queja, no se cansa y no miente. Empieza por él.')], () => entrenaSaco(COMBOS, (ok) => { if (ok) { pasa(0); g.banner('GUANTES PRESTADOS', 'Ya puedes subir al ring', 3); } })); }
    if (n === 1) { const r = rival('sparring'); coloca(r, rx, rz - .8, 0); coloca(p, rx, rz + .8, Math.PI); return cine([g.orbitShot({ x: rx, z: rz, y: y - .9 }, 3.1, 1.9, .6, 1.8, 3.4, 'Chema Roldán', 'Toni pega flojo, pero pega siempre. Guardia arriba y a respirar.'), g.faceShot(r, 2.8, r.name, 'Tranquilo, que hoy vengo cenado.', .4, 1.7)], () => combate('sparring', (ok) => { if (ok) { pasa(1); g.banner('PRIMER SPARRING', 'La sensei Aurora quiere conocerte', 3); } })); }
    if (n === 2) { const r = rival('karate'); coloca(r, tx, tz - .8, 0); coloca(p, tx, tz + .8, Math.PI); return cine([g.faceShot(r, 3.4, r.name, 'Los puños abren la puerta. Las piernas la cierran.', .5, 1.9), g.twoShot(p, r, 3.6, r.name, 'Aquí no se viene a ganar. Se viene a no tener que pelear.')], () => entrenaSaco(KATAS, (ok) => { if (!ok) return; g.player.ocupado = true; const q = rival('karate'); coloca(q, tx, tz - .8, 0); coloca(p, tx, tz + .8, Math.PI); cine([g.faceShot(q, 2.6, q.name, 'Bien. Ahora, conmigo.', -.4, 1.7)], () => combate('karate', (k) => { if (k) { pasa(2); g.banner('CINTURÓN GANADO', 'Ya sabes dar patadas en la calle', 3); } })); })); }
    if (n === 3) { const r = rival('semi'); coloca(r, rx, rz - .8, 0); coloca(p, rx, rz + .8, Math.PI); coloca(C, sala.ox - 1.7, sala.oz + 3.6, -1.9); return cine([g.orbitShot({ x: rx, z: rz, y: y - .6 }, 3.3, 2.1, 2.6, 1.2, 3.2, 'Chema Roldán', 'Este viene de Cadalso y ha tumbado a tres. Si te levanta el codo, agáchate.'), g.faceShot(r, 3, r.name, '¿Este es el de San Martín? Pensaba que venía con su padre.', .35, 1.6), g.faceShot(p, 2.4, 'Tú', 'Menos hablar.', -.4, 1.6)], () => combate('semi', (ok) => { if (ok) { pasa(3); g.S.money += 300; g.updMoney(); g.banner('CADALSO, A CASA', '300 € y un sitio en la velada', 3); } })); }
    const r = rival('final'); gente(document.body.classList.contains('touch') ? 3 : 6); coloca(r, rx, rz - .8, 0); coloca(p, rx, rz + .8, Math.PI);
    cine([g.orbitShot({ x: rx, z: rz, y: y - .3 }, 3.5, 2.3, -.6, 1.4, 4, 'Megafonía', '¡Buenas noches, San Martín! ¡Esta noche, en nuestro ring, la final de la velada!'), g.faceShot(r, 3.2, r.name, 'Treinta combates. Cero derrotas. Tú serás el treinta y uno.', .3, 1.6), g.faceShot(C, 3.2, 'Chema Roldán', 'Mírame. Todo lo que sabe él, tú lo has sudado aquí. Sal y disfruta.', .4, 1.7), g.twoShot(p, r, 2.6, '', '')], () => combate('final', (ok) => { if (!ok) return publico.forEach((q) => { q.visible = false; });
      const era = P.guardado.saga; pasa(4); g.S.money += era === 4 ? 2500 : 800; g.updMoney(); p.ocupado = true; p.g.userData.accion = { n: 'Baile', bucle: true, v: .7 };
      cine([g.orbitShot({ x: rx, z: rz, y: y - .3 }, 3.2, 1.8, 0, 2.6, 4.2, 'Megafonía', '¡Ganador y nuevo campeón de la velada de San Martín!'), g.faceShot(C, 3.4, 'Chema Roldán', 'Los guantes ya no son prestados. Quédatelos.', -.4, 1.7)], () => { p.ocupado = false; p.g.userData.accion = null; publico.forEach((q) => { q.visible = false; }); g.banner('CAMPEÓN DE SAN MARTÍN', era === 4 ? '2.500 € y el respeto del pueblo' : 'Bolsa de 800 €', 4); }); }));
  }

  // ---- un combate (en el gimnasio o en la calle) ----
  const luchador = (c, hp, f) => ({ c, g: c.g, hp, hp0: hp, st: 100, golpe: null, guardia: false, esq: 0, aturde: 0, combo: 0, ct: 0, contra: 0, f, caidas: 0, suelo: 0 });
  function arranca(m, f) { modo = m; fin = f; P.on = true; combo = null; cam0 = null; g.player.ocupado = true; g.player.vx = g.player.vz = 0; document.exitPointerLock?.(); rotulos(false); H.querySelectorAll('.toca').forEach((b) => b.classList.remove('toca')); $('.q').textContent = ''; H.classList.add('on'); H.classList.toggle('sin', m === 'saco'); document.body.classList.add('pelea'); H.classList.toggle('pies', !!(P.guardado.saga > 1 || f?.pies)); }
  function para(ok) { if (!P.on) return; const f = fin; P.on = false; fin = null; H.classList.remove('on', 'ojo'); rotulos(true); document.body.classList.remove('pelea'); g.player.ocupado = false; g.player.dz = 0; g.player.g.userData.accion = null; if (elRival && modo === 'gym') elRival.g.visible = false; f?.(ok); }
  function combate(k, f) {
    const R = RIVALES[k], r = rival(k), [x, z] = k === 'karate' ? sala.tat : sala.ring; coloca(r, x, z - .8, 0); g.player.x = x; g.player.z = z + .8; const cb = (ok) => { if (ok) { P.guardado.ganadas++; sube(1, k === 'karate'); g.uiSnd('success'); } else g.hint('Hoy no ha podido ser. Chema dice que vuelvas mañana.', 3); f?.(ok); if (!f && ok) g.banner('BIEN PELEADO', nivelTxt(), 2.5); }; cb.pies = k === 'karate';
    arranca('gym', cb); yo = luchador(g.player, 100, 1 + .06 * P.guardado.box); ri = luchador(r, R.hp, R.fza); ri.ia = { cd: 1.6, cola: [], nivel: R.nivel, pies: R.pies }; ri.vidas = R.cae ?? 0; yo.vidas = 1; reloj = 90; $('.el b').textContent = R.n; texto('¡A pelear!', 1.2); g.beep(880, .5, 'triangle', .22);
  }
  /** Pelea a manos con alguien de la calle: c = { g, x, z }, al acabar llama a f(ganas). */
  P.calleja = (c, nombre, f) => { if (P.on) return false; arranca('calle', f); yo = luchador(g.player, Math.max(35, g.S.hp), 1 + .06 * P.guardado.box); ri = luchador(c, 60, .75); ri.ia = { cd: 1, cola: [], nivel: 1 + (Math.random() * 2 | 0) }; ri.vidas = yo.vidas = 0; reloj = 60; $('.el b').textContent = nombre; texto('¡Pelea!', 1); return true; };
  function pega(a, b, k) {
    if (a.golpe || a.aturde > 0 || a.suelo || a.esq > 0) return false; const G = GOLPES[k]; a.guardia = false; a.golpe = { k, t: 0, hecho: false, flojo: a.st < G.c }; a.st = Math.max(0, a.st - G.c); a.g.userData.accion = { n: G.n, v: G.v * (a.golpe.flojo ? .75 : 1) * (a.ia ? .82 : 1), t: 0 }; return true;
  }
  function llega(a, b) {
    const { k, flojo } = a.golpe, G = GOLPES[k], d = Math.hypot(a.c.x - b.c.x, a.c.z - b.c.z); if (d > G.r + .15 || b.suelo) return;
    if (b.esq > .08) { b.contra = 1; a.combo = 0; if (b === yo) texto('¡Contra!', .7); return g.uiSnd('whoosh'); }
    const x = dano(k, { combo: a.combo, contra: a.contra > 0, cansado: flojo, guardia: b.guardia, fuerza: a.f }); a.contra = 0; b.hp -= x; a.combo++; a.ct = 1.3; g.uiSnd('punch'); sacude = Math.min(1, x / 16);
    if (b.guardia) { b.st = Math.max(0, b.st - G.c * 1.1); if (b.st <= 0) { b.guardia = false; b.aturde = .8; if (b === ri) texto('¡Guardia rota!', .8); } return; }
    b.golpe = null; b.combo = 0; b.aturde = k === 'jab' ? .24 : .4; b.g.userData.accion = { n: G.cuerpo || k === 'gancho' ? 'GolpePecho' : 'GolpeCara', v: 1.5, t: 0 }; const e = Math.min(.45, x * .02), dx = b.c.x - a.c.x, dz = b.c.z - a.c.z; b.c.x += dx / (d || 1) * e; b.c.z += dz / (d || 1) * e;
    if (a === yo && a.combo > 1) texto(`${a.combo} seguidos`, .8); if (b.hp <= 0) cae(b);
  }
  function cae(b) { b.hp = 0; b.suelo = .01; b.golpe = null; b.guardia = false; b.g.userData.accion = { n: 'Muere', v: 1.3, t: 0, queda: true }; b.toques = 0; sacude = 1; texto(b.vidas > 0 ? (b === yo ? '¡Arriba! Toca los golpes para levantarte' : '¡A la lona!') : b === yo ? 'Fuera de combate' : '¡K.O.!', 3); g.beep(880, .5, 'triangle', .22); }
  function enSuelo(b, dt) { b.suelo += dt; if (b.vidas > 0) { if (b === yo ? b.toques >= 10 : b.suelo > 3.2) { b.vidas--; b.suelo = 0; b.hp = b.hp0 * .4; b.st = 100; b.aturde = 1; b.g.userData.accion = { n: 'Levanta', v: 1.6, t: 0 }; texto('¡Sigue el combate!', 1); } else if (b.suelo > 7) para(false); else if (b === yo) $('.q').textContent = `${Math.min(9, b.suelo * 1.3 | 0) + 1} · ${'●'.repeat(Math.min(10, b.toques))}${'○'.repeat(Math.max(0, 10 - b.toques))}`; } else if (b.suelo > 2.3) { $('.q').textContent = ''; para(b !== yo); } }
  function piensa(dt) {
    const I = ri.ia, n = I.nivel; I.cd -= dt; if (ri.suelo || yo.suelo) return; if (I.g > 0 && (I.g -= dt) <= 0) ri.guardia = false;
    if (yo.golpe && !I.vio && !ri.golpe && ri.aturde <= 0) { I.vio = true; const q = Math.random(); if (q < .1 + n * .1) { ri.guardia = true; I.g = .55; } else if (q < .14 + n * .13 && n > 1) esquiva(ri); } if (!yo.golpe) I.vio = false;
    if (I.cd <= 0 && !ri.golpe && ri.aturde <= 0 && !ri.guardia) { if (!I.cola.length) { I.cola = [...azar(I.pies ? [...KATAS, ...COMBOS] : COMBOS)].slice(0, 1 + Math.random() * Math.min(4, n + 1) | 0); if (!I.cola.length) I.cola = ['jab']; } if (I.aviso === undefined) { I.aviso = .34 - n * .035; H.classList.add('ojo'); } else if ((I.aviso -= dt) <= 0) { I.aviso = undefined; H.classList.remove('ojo'); pega(ri, yo, I.cola.shift()); I.cd = I.cola.length ? .38 : (1.9 - n * .22) * (.7 + Math.random() * .7) * (ri.st < 25 ? 1.8 : 1); } }
  }
  function esquiva(a) { if (a.esq > 0 || a.golpe || a.aturde > 0 || a.suelo || a.st < 8) return; a.esq = .42; a.st -= 8; a.guardia = false; a.lado = Math.random() < .5 ? -1 : 1; a.g.userData.accion = { n: 'Agachado', v: 1.4, t: 0, a: .5 }; }

  // ---- el saco: sigue la serie a buen ritmo ----
  function entrenaSaco(lista, f) { const p = g.player; p.x = sala.saco[0]; p.z = sala.saco[1] + 1.02; const cb = (ok) => { if (ok) sube(1, lista === KATAS); f ? f(ok) : ok && g.banner('BUEN ENTRENO', nivelTxt(), 2.5); }; cb.pies = lista === KATAS; arranca('saco', cb); yo = luchador(p, 100, 1); ri = null; combo = { lista, n: 0, i: 0, serie: lista[0], t: 7, bien: 0 }; H.classList.toggle('pies', lista === KATAS); reloj = 0; pintaSerie(); texto('Sigue la serie', 1.5); }
  const pintaSerie = () => { $('.q').innerHTML = combo.serie.map((k, i) => `<span class="${i < combo.i ? 'ya' : i === combo.i ? 'on' : ''}">${GOLPES[k].txt}</span>`).join(''); H.querySelectorAll('[data-a]').forEach((b) => b.classList.toggle('toca', b.dataset.a === combo.serie[combo.i])); };
  function enSaco(k) { if (!GOLPES[k] || yo.golpe) return; if (k === combo.serie[combo.i]) { pega(yo, null, k); combo.i++; if (combo.i >= combo.serie.length) { combo.bien++; g.uiSnd('pickup'); texto(azar(['¡Eso es!', '¡Buena!', '¡Otra!', '¡Así!']), .9); siguienteSerie(); } else pintaSerie(); } else { combo.i = 0; texto('Desde el principio', .8); g.uiSnd('fail'); pintaSerie(); } }
  function siguienteSerie() { combo.n++; combo.i = 0; if (combo.n >= 6) { const ok = combo.bien >= 4; combo.fin = .9; combo.ok = ok; return; } combo.serie = combo.lista[combo.n % combo.lista.length]; combo.t = 7 - combo.n * .45; pintaSerie(); }

  function accion(a, baja = true) {
    if (!P.on || g.cine) return; if (a === 'guardia') { if (yo) yo.guardia = baja && !yo.golpe && !yo.suelo && yo.aturde <= 0; return; } if (!baja) return; if (yo?.suelo) { yo.toques++; return; }
    if (modo === 'saco') return combo.fin ? null : enSaco(a); if (a === 'esquiva') return esquiva(yo); if (/patada|circular/.test(a) && !H.classList.contains('pies')) return; if (!pega(yo, ri, a)) yo.luego = [a, .3];
  }
  H.addEventListener('pointerdown', (e) => { e.stopPropagation(); const b = e.target.closest('button'); if (!b) return; e.preventDefault(); if (b.classList.contains('fin')) return para(false); accion(b.dataset.a); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) H.addEventListener(n, () => accion('guardia', false));
  for (const n of ['touchstart', 'touchmove', 'wheel', 'click']) H.addEventListener(n, (e) => e.stopPropagation(), { passive: true });
  addEventListener('keydown', (e) => { if (!P.on || g.cine) return; if (e.code === 'Escape') { e.stopImmediatePropagation(); return para(false); } if (TECLA[e.code]) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) accion(TECLA[e.code]); } }, true); addEventListener('keyup', (e) => { if (P.on && TECLA[e.code] === 'guardia') accion('guardia', false); }, true);

  // ---- cada fotograma ----
  function vive(a, b, dt) {
    a.st = Math.min(100, a.st + dt * (a.guardia ? 7 : a.golpe ? 0 : 17)); a.aturde -= dt; a.esq -= dt; a.contra -= dt; if ((a.ct -= dt) < 0) a.combo = 0; if (a.suelo) return;
    if (a.golpe) { const G = GOLPES[a.golpe.k], v = a.g.userData.accion?.v ?? G.v; a.golpe.t += dt * v; if (!a.golpe.hecho && a.golpe.t >= G.hit) { a.golpe.hecho = true; if (b) llega(a, b); else { saco.userData.v = (saco.userData.v ?? 0) + G.d * .09; g.uiSnd('punch'); sacude = .3; } } if (a.golpe && a.golpe.t > G.a) a.golpe = null; }
    if (a.luego && (a.luego[1] -= dt) < 0) a.luego = null; if (a.luego && !a.golpe && a.aturde <= 0) { const k = a.luego[0]; a.luego = null; pega(a, b, k); }
    const u = a.g.userData; if (!u.accion || (!a.golpe && a.aturde <= 0 && a.esq <= 0 && u.accion.n !== 'Guardia')) u.accion = { n: 'Guardia', bucle: true, t: Math.random() };
    if (!b) return; const dx = b.c.x - a.c.x, dz = b.c.z - a.c.z, d = Math.hypot(dx, dz) || 1; a.c.yaw = Math.atan2(dx, dz); const quiere = a.golpe || a.guardia ? 1.02 : 1.35, paso = Math.max(-1.6, Math.min(3.2, (d - quiere) * 5)) * dt * (b.suelo ? 0 : 1); a.c.x += dx / d * paso * .5; a.c.z += dz / d * paso * .5; const r = (a.ia ? .16 : 0) * dt; a.c.x += dz / d * r; a.c.z -= dx / d * r; a.dz = a.guardia ? -.06 : 0;
    if (a.esq > 0) { const s = a.lado * Math.sin(a.esq / .42 * Math.PI * 2) * 2.2 * dt; a.c.x += dz / d * s; a.c.z -= dx / d * s; }
  }
  Object.defineProperties(P, Object.getOwnPropertyDescriptors({
    menu: () => menu(), empieza: combate, golpe: accion, get estado() { return { modo, yo: yo?.hp, ri: ri?.hp, combo: combo && [combo.n, combo.bien], serie: combo?.serie, i: combo?.i }; },
    /** Lleva directamente al gimnasio (panel de Next). */
    ve() { monta(); if (!sala || g.S.inside || g.player.car) return false; g.enterRoom('gym'); return g.S.inside === 'gym'; },
    calle() { if (P.on) return 1; if (!g.S.inside) window.__next.accion?.corrillo(); const ahora = performance.now(); calleN = ahora - calleT < 1100 ? calleN + 1 : 0; calleT = ahora; const L = P.guardado.kar ? ['jab', 'directo', 'patada', 'gancho', 'circular'] : ['jab', 'directo', 'gancho'], G = GOLPES[L[calleN % L.length]], w = g.S.eq; if (!w || w === 'puno') g.player.g.userData.accion = { n: G.n, v: G.v * 1.25, t: 0 }; return 1 + .07 * P.guardado.box + .05 * P.guardado.kar; },
    recibe(o) { if (!P.on && !o.cop && !o.gang && o.seg && !(o.hp <= 0)) setTimeout(() => o.st !== 'down' && window.__next.accion?.corre(o), 500); if (!P.on && o.g?.userData && !(o.hp <= 0)) o.g.userData.accion = { n: Math.random() < .5 ? 'GolpeCara' : 'GolpePecho', v: 1.4, t: 0 }; },
    pega(b) { if (!P.on && b.g?.userData) b.g.userData.accion = { n: Math.random() < .6 ? 'Cross' : 'Jab', v: 1.4, t: 0 }; },
    antes(dt) {
      if (!sala && g.ROOMS?.gym) monta(); if (g.S.inside === 'gym' && saco) { const u = saco.userData; u.a = (u.a ?? 0) + (u.v ?? 0) * dt; u.v = ((u.v ?? 0) - u.a * 14 * dt) * Math.exp(-1.5 * dt); saco.rotation.x = -u.a; }
      if (!P.on || g.cine || !dt) return; if (g.S.over > 0 || !g.player.ocupado) return para(false); if ((avisoT -= dt) < 0) $('.t').textContent = '';
      if (ri) { piensa(dt); vive(yo, ri, dt); vive(ri, yo, dt); if (!P.on) return; for (const a of [yo, ri]) if (a.suelo) { enSuelo(a, dt); if (!P.on) return; } if (!yo.suelo && !ri.suelo && (reloj -= dt) <= 0) { texto('¡Tiempo!', 2); return para(yo.hp / yo.hp0 >= ri.hp / ri.hp0); }
        if (modo === 'gym') { const [cx, cz] = elRival.k === 'karate' ? sala.tat : sala.ring; for (const a of [yo, ri]) { a.c.x = Math.max(cx - 1.7, Math.min(cx + 1.7, a.c.x)); a.c.z = Math.max(cz - 1.6, Math.min(cz + 1.6, a.c.z)); } } ri.g.position.set(ri.c.x, suelo(ri.c.x, ri.c.z) + (ri.dz ?? 0), ri.c.z); ri.g.rotation.set(0, ri.c.yaw, 0); if (modo === 'calle') ri.c.vx = ri.c.vz = 0;
      } else { yo.st = 100; vive(yo, null, dt); g.player.yaw = Math.PI; if (combo.fin) { if ((combo.fin -= dt) <= 0) { $('.q').textContent = ''; return para(combo.ok); } } else if ((combo.t -= dt) <= 0) { texto('Demasiado lento', .9); siguienteSerie(); } }
      const p = g.player; p.vx = p.vz = 0; p.dz = yo.dz ?? 0; p.g.position.set(p.x, suelo(p.x, p.z) + p.dz, p.z); p.g.rotation.y = p.yaw;
      const L = H.querySelectorAll('i u'), v = (i, k) => { L[i].style.transform = `scaleX(${Math.max(0, k)})`; }; v(0, yo.hp / yo.hp0); v(1, yo.st / 100); if (ri) { v(2, ri.hp / ri.hp0); v(3, ri.st / 100); } $('time').textContent = combo ? `${Math.min(6, combo.n + 1)}/6 · ${Math.max(0, combo.t).toFixed(0)} s` : Math.max(0, Math.ceil(reloj));
      if (!ri) H.classList.remove('ojo'); if (ri && !yo.suelo && !ri.suelo && !combo) $('.q').textContent = '';
    },
    camara(cam, dt) {
      const p = g.player, bx = ri ? ri.c.x : sala.saco[0], bz = ri ? ri.c.z : sala.saco[1], dx = bx - p.x, dz = bz - p.z, d = Math.hypot(dx, dz) || 1, vi = window.__next?.vista; if (vi?.primera) { vi.sinCabeza(); sacude = Math.max(0, sacude - dt * 4); const q = sacude * .05; return vi.ojos(cam, p.x + dx / d * .27 + (Math.random() - .5) * q, suelo(p.x, p.z) + (yo.dz ?? 0) + (yo.suelo ? .5 : 1.66), p.z + dz / d * .27, Math.atan2(dx, dz), -.12, yo.suelo ? .5 : 0, 70); }
      const ux = dx / d, uz = dz / d, y = suelo(p.x, p.z), v = innerWidth < innerHeight, at = v ? 2.5 : 1.75, la = v ? .75 : 1.15; let x = p.x - ux * at - uz * la, z = p.z - uz * at + ux * la;
      if (g.S.inside) { x = Math.max(sala.ox - 7.7, Math.min(sala.ox + 7.7, x)); z = Math.max(sala.oz - 5.2, Math.min(sala.oz + 5.2, z)); }
      const k = 1 - Math.exp(-dt * 5); cam0 ??= [x, z, (p.x + bx) / 2, (p.z + bz) / 2]; cam0[0] += (x - cam0[0]) * k; cam0[1] += (z - cam0[1]) * k; cam0[2] += ((p.x + bx * 1.4) / 2.4 - cam0[2]) * k; cam0[3] += ((p.z + bz * 1.4) / 2.4 - cam0[3]) * k; sacude = Math.max(0, sacude - dt * 4); const s = sacude * .05;
      cam.position.set(cam0[0] + (Math.random() - .5) * s, y + 1.72 + (Math.random() - .5) * s, cam0[1]); cam.lookAt(cam0[2], y + (v ? .5 : 1.12), cam0[3]); if (!v) cam.translateX(.42); cam.updateMatrixWorld();
    },
  }));
  return P;
}
