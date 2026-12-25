// Sitios de verdad donde parar: La Rastraera (la piedra-tobogán de la calle Lanchas, según el propio Ayuntamiento), Las Lanchas del
// botellón (las pone el juego) y Canto el Guarro (donde lo sitúa OpenStreetMap). Y las quedadas: avisas a los tuyos, vais, os sentáis
// en las piedras, se fuma, se charla y se ve caer la tarde.
import { creaPuntos } from './humo.js';
import { canto, granito, ruido, suaviza } from './granito.js';
const T = window.THREE, azar = (a) => a[Math.random() * a.length | 0], lim = (v, a, b) => Math.max(a, Math.min(b, v));
const FRASES = {
  papi: ['Aquí sí que se está bien, hermano.', 'Pásalo, que se te apaga.', '¿Y si no volvemos hoy?'], fonsi: ['¡QUÉ BIEN SE ESTÁ AQUÍ, JODER!', '¡Ese coche no pasa la ITV ni de coña!', '¡Pásalo, pásalo, que eres un acaparador!'],
  guarro: ['Desde aquí se ve todo el pueblo. Parece mentira lo pequeño que es.', 'Subir andando es de valientes. En jeep, mejor.', 'Aquí ponían el belén los del senderismo. Te lo juro.'],
  rastra: ['Mi abuela ya se tiraba por esta piedra. Y su abuela, igual.', 'De crío me dejé aquí dos pantalones y media rodilla.', 'Ni parque acuático ni nada: La Rastraera.'],
  lanchas: ['Cuántas noches en estas piedras…', '¿Te acuerdas de la que liamos aquí en fiestas?', 'Quien inventó el hielo en bolsa merece una estatua.'],
  todos: ['Échate para allá, que esa piedra es mía.', 'Mira qué cielo.', 'Mañana madrugo… bueno, mañana ya veremos.', 'Cuando me toque la lotería, asfalto el camino. Bueno, no, que se llena.', '¿Alguien ha traído algo de comer?', 'Un ratito más y nos vamos.'],
};

export function creaLugares(g, op, campo) {
  const L = [], B = document.createElement('div'); let listo = false, Q = null, yo = null, desliza = null, bruma = null, pasa = 0, rato = 0, plano = 0; const humo = creaPuntos(g, 60, [.82, .82, .8], 2.6, .13), V = new T.Vector3(), W = new T.Vector3();
  B.id = 'nxQu'; B.innerHTML = '<div><button data-q="fumar" type="button">Fumar</button><button data-q="charla" type="button">Charlar</button><button data-q="vistas" type="button">Ver el paisaje</button><button data-q="fuera" type="button">Levantarse</button></div>';
  const st = document.createElement('style'); st.textContent = `#nxQu{position:fixed;left:0;right:0;bottom:max(20px,env(safe-area-inset-bottom));z-index:17;display:none;justify-content:center;pointer-events:none}#nxQu.on{display:flex}#nxQu div{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding:0 12px;pointer-events:auto}
body.nxSentado #ctl,body.nxSentado #prompt{display:none!important}#nxQu button{font:700 18px/1 "Barlow Condensed","Arial Narrow",sans-serif;color:#fff;background:rgba(14,17,20,.62);border:0;border-radius:8px;min-height:46px;padding:0 16px;cursor:pointer}#nxQu button:hover{background:rgba(40,46,52,.8)}#nxQu button:focus-visible{outline:2px solid #ffd23f;outline-offset:2px}#nxQu button:active{transform:translateY(1px)}.quedar{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 12px}`;
  document.head.append(st); document.body.append(B);

  // ---- piedras de granito ----
  function tobogan() { // lomo de granito pulido: 8,4 m de largo y 2,3 de alto
    const G = new T.PlaneGeometry(4.6, 8.4, 14, 26).rotateX(-Math.PI / 2), p = G.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 2.3, z = p.getZ(i) / 4.2, lomo = perfil(z), lado = Math.sqrt(Math.max(0, 1 - Math.abs(x) ** 3.2)), surco = .1 * Math.exp(-((x * 3.2) ** 2)) * lim(1 - Math.abs(z), 0, 1); p.setXYZ(i, p.getX(i) * (1 + .08 * Math.sin(z * 5 + x)), lomo * lado - surco + .06 * ruido(x * 3, 1, z * 5) * lado - .15, p.getZ(i)); } return suaviza(G); }
  const perfil = (z) => z < -.62 ? 2.35 * Math.sin(lim((z + 1) / .38, 0, 1) * Math.PI / 2) : 2.35 * (.5 + .5 * Math.cos(lim((z + .62) / 1.62, 0, 1) * Math.PI)); // sube por detrás y baja larga por delante
  const CARAS = op.directo ? 3 : 8;
  const pon = (G, x, y, z, ry) => { const o = new T.Mesh(G, granito(op)); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; g.scene.add(o); return o; }, pt = { x: 0, z: 0 }, libre = (x, z, r) => { pt.x = x; pt.z = z; g.collideCircle(pt, r, 0); return Math.hypot(pt.x - x, pt.z - z) < .02; };
  /** El hueco despejado más cercano a un punto. */
  function hueco(x, z, r, fuera = 0) { for (let d = 0; d < 90; d += 2.5) for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (libre(X, Z, r) && !g.roadHitEx(X, Z, fuera)) return [X, Z]; } return [x, z]; }
  function asientos(l, x, z, r) { l.x = x; l.z = z; l.sitios = [0, 1, 2, 3, 4].map((i) => { const a = l.giro + (i - 2) * .92, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r, y = g.hgt(X, Z); pon(canto(.42, .3, .36, i * 3.1 + x, op.directo ? 2 : 5), X + Math.sin(a) * .14, y, Z + Math.cos(a) * .14, i); return { x: X, z: Z, y: y + .4, yaw: Math.atan2(x - X, z - Z) }; }); } // corro de piedras bajas
  function monta() {
    listo = true;
    { const [x, z] = hueco(473, 1417, 9), l = { id: 'guarro', n: 'Canto el Guarro', giro: 0, mira: [0, 0] }; // el sitio del nombre en OpenStreetMap
      for (const [a, d, rx, ry, rz] of [[-.55, 9.5, 3.6, 3.4, 3], [.1, 11, 2.6, 2, 2.9], [.6, 9, 1.7, 1.2, 2], [-1.35, 7.5, 1.4, .9, 1.6], [1.3, 7, 1, .7, 1.2], [2.3, 8.5, 1.2, .5, 1.5]]) { const X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; pon(canto(rx, ry, rz, a * 7, CARAS), X, g.hgt(X, Z) - .3, Z, a); g.addCirc(X, Z, Math.min(rx, rz) * .92, g.hgt(X, Z) + ry); }
      l.giro = 0; asientos(l, x, z, 1.9); L.push(l); }
    { const S = g.segs.filter((s) => /Lanchas/.test(s.name || s.n || '') && !/Camino/.test(s.name || s.n || '')), s = S.sort((a, b) => b.len - a.len)[0], x0 = s ? (s.ax + s.bx) / 2 : 90, z0 = s ? (s.az + s.bz) / 2 : -38, [x, z] = hueco(x0, z0, 4.6, 1), l = { id: 'rastra', n: 'La Rastraera', giro: 0, mira: [0, 0] };
      let ry = 0, m = 1e9; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, h = g.hgt(x + Math.sin(a) * 4, z + Math.cos(a) * 4); if (h < m) { m = h; ry = a; } } const y = Math.min(m, g.hgt(x, z)); pon(tobogan(), x, y, z, ry); l.tob = { x, y, z, ry }; for (const k of [-2.6, -1]) g.addCirc(x + Math.sin(ry) * k, z + Math.cos(ry) * k, 1.6, y + 2.2);
      const [ax, az] = hueco(x + Math.sin(ry) * 7.5, z + Math.cos(ry) * 7.5, 2.4, .6); l.giro = ry; asientos(l, ax, az, 1.7); L.push(l); }
    { const p = g.lanchas?.(); if (p) { const l = { id: 'lanchas', n: 'Las Lanchas', giro: 1, mira: [0, 0] }, [x, z] = hueco(p.x, p.z, 2.4, 1); asientos(l, x, z, 1.8); L.push(l); } }
    for (const l of L) { g.DOORS.push({ x: l.x, z: l.z, r: 3, get label() { return yo || desliza ? '' : 'Sentarse en ' + l.n; }, short: 'SENTARSE', act: () => sienta(l) });
      if (l.tob) { const q = l.tob; g.DOORS.push({ x: q.x - Math.sin(q.ry) * 5, z: q.z - Math.cos(q.ry) * 5, r: 2.4, get label() { return desliza ? '' : 'Tirarte por La Rastraera'; }, short: 'TIRARSE', act: () => { desliza = { q, t: 0, de: [g.player.x, g.player.z] }; g.player.ocupado = true; g.player.vx = g.player.vz = 0; } }); } }
    const M = g.mapa; if (M?.img?.getContext) { const x = M.img.getContext('2d'); x.save(); x.textAlign = 'center'; x.font = '700 15px "Barlow Condensed",Arial,sans-serif'; for (const l of L) { const X = (l.x - M.bounds.ox) * M.MS, Z = (l.z - M.bounds.oz) * M.MS; x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(X, Z, 4, 0, 7); x.fill(); x.lineWidth = 4; x.strokeStyle = '#12161a'; x.strokeText(l.n, X, Z - 8); x.fillStyle = '#fff'; x.fillText(l.n, X, Z - 8); } x.restore(); }
    // un todoterreno y una moto de campo aparcados donde empieza la tierra, con las llaves puestas
    const c0 = campo.caminos.filter((c) => c.t === 0 && /Marañones/.test(c.n)).flatMap((c) => c.p).sort((a, b) => Math.hypot(...a) - Math.hypot(...b))[0]; if (c0) { const r = g.nearSeg(c0[0], c0[1], 200), c = g.makeCar('civil', '#c9a227'), s = Math.sign(c0[0]) || 1; c.nxQ = ['bokaroo', '#c9a227']; c.acc = 13; c.max = 36; c.keep = true; c.secOk = true; const [x, z] = hueco(c0[0], c0[1], 2.6); c.x = x; c.z = z; c.yaw = r ? Math.atan2(r.s.dx, r.s.dz) : s; g.placeCar(c); const b = g.cars.find((q) => q.bike === 'cross'); if (b) { [b.x, b.z] = hueco(x + 4, z + 2, 1); b.yaw = c.yaw; g.placeCar(b); } }
  }

  // ---- quedar ----
  const conocidos = () => [...new Set(['papi', 'fonsi', ...Object.keys(g.S.friends || {}).filter((k) => g.S.friends[k] > 0)])].map((k) => g.chr(k)).filter(Boolean);
  function queda(id) {
    const l = L.find((q) => q.id === id); if (!l) return false; deshaz(); const van = conocidos().sort((a, b) => (g.S.friends[b.id] || 0) - (g.S.friends[a.id] || 0)).slice(0, op.directo ? 3 : 4); Q = { l, van, gente: [], fase: 'ir' }; g.routeTo(l);
    g.banner('QUEDADA', `${l.n} · ${van.map((c) => c.name).join(', ')}`, 3); return true;
  }
  function llegan() { // ya están allí, sentados, con su coche al lado
    Q.fase = 'alli'; Q.van.forEach((c, i) => { const s = Q.l.sitios[[1, 3, 0, 4][i]]; if (!s || g.allies.some((a) => a.c === c)) return; const k = c.look || ['#888', '#e0ac83', '#333', '#222'], m = g.personMesh(k[0], k[1], k[2], k[3], c.opt || {}), n = g.textSprite(c.name, .26, '#ffffff', 'rgba(0,0,0,.5)'); n.position.y = 1.75; m.add(n); m.position.set(s.x, s.y - .4, s.z); m.rotation.y = s.yaw; m.userData.nombre = n; m.userData.seatHip = .5; m.userData.accion = { n: 'SentadoHabla', bucle: true, t: Math.random() * 3 }; Q.gente.push({ c, g: m, s, oculto: c.hidden }); c.hidden = true; if (c.g) c.g.visible = false; });
    const [x, z] = hueco(Q.l.x + 9, Q.l.z + 6, 2.8, .4), c = Q.coche = g.makeCar('civil', '#33538a'); c.nxQ = [azar(['bav3', 'conquer', 'eugene']), '#33538a']; c.x = x; c.z = z; c.yaw = Math.random() * 6; c.keep = true; c.secOk = true; g.placeCar(c);
  }
  function deshaz() { if (!Q) return; for (const a of Q.gente) { g.scene.remove(a.g); a.c.hidden = a.oculto; if (a.c.g) a.c.g.visible = !a.oculto; } if (Q.coche && Q.coche !== g.player.car) { Q.coche.keep = false; } Q = null; }
  function sienta(l) {
    if (yo) return; const p = g.player, s = l.sitios[2]; yo = { l, s, t: 0, modo: 'corro', de: [p.x, p.z] }; p.ocupado = true; p.vx = p.vz = 0; p.x = s.x; p.z = s.z; p.yaw = s.yaw; p.g.userData.seatHip = .5; p.g.userData.accion = { n: 'SentadoHabla', bucle: true }; rato = 0; plano = 0; B.classList.add('on'); document.body.classList.add('nxSentado'); document.exitPointerLock?.();
  }
  function cierra() { bruma = null; g.vistaClara = false; } // el juego devuelve la niebla a su sitio poco a poco
  function levanta() { if (!yo) return; cierra(); const p = g.player, s = yo.s; p.x = s.x + Math.sin(s.yaw) * .7; p.z = s.z + Math.cos(s.yaw) * .7; p.g.userData.seatHip = undefined; p.g.userData.accion = { n: 'Levantarse', v: 1.4 }; p.ocupado = false; yo = null; B.classList.remove('on'); document.body.classList.remove('nxSentado'); g.save(); }
  const cabeza = (m, yaw, f) => { f.set(m.position.x + Math.sin(yaw) * .3, m.position.y + 1.12, m.position.z + Math.cos(yaw) * .3); return f; };
  function fuma(m, yaw) { m.userData.accion = { n: 'Bebe', v: .9 }; m.userData.fuma = { t: 0, yaw }; }
  function hace(q) {
    if (!yo) return; const p = g.player; if (q === 'fuera') return levanta(); if (q === 'vistas') { yo.modo = yo.modo === 'vistas' ? 'corro' : 'vistas'; plano = 0; B.querySelector('[data-q=vistas]').textContent = yo.modo === 'vistas' ? 'Volver al corro' : 'Ver el paisaje'; return; }
    if (q === 'charla') { const v = [...(Q?.gente ?? [])], a = v.length ? azar(v) : null; if (!a) return g.hint('No hay nadie. Solo tú, la piedra y el pueblo al fondo.', 2.5); return dice(a); }
    const k = ['maria', 'polen', 'dry', 'hachis', 'tabaco'].find((n) => g.S.inv[n]); fuma(p.g, yo.s.yaw); if (k) g.useItem(k); else g.hint(Q?.gente.length ? `${azar(Q.gente).c.name}: «Toma, anda, del mío.»` : 'No llevas nada para fumar', 2.2);
  }
  function dice(a) { const c = a.c.id, F = [...FRASES.todos, ...FRASES[yo?.l.id ?? 'lanchas'], ...(FRASES[c] || [])]; g.hint(`${a.c.name}: «${azar(F)}»`, 3.4); a.g.userData.accion = { n: 'SentadoHabla', bucle: true, v: 1.5 }; if (yo) yo.habla = a; }
  B.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) hace(b.dataset.q); });
  addEventListener('keydown', (e) => { if (!yo) return; const q = { Escape: 'fuera', KeyE: 'fuera', Digit1: 'fumar', Digit2: 'charla', Digit3: 'vistas' }[e.code]; if (q) { e.preventDefault(); e.stopImmediatePropagation(); hace(q); } }, true);

  return {
    L, queda, sienta, /** Un sitio nuevo donde quedar (tu casa): se cambia si ya estaba. */ pon(l) { const o = L.find((q) => q.id === l.id); if (o) Object.assign(o, l); else L.push(l); }, levanta, hace, get quedada() { return Q; }, get sentado() { return yo; }, get desliza() { return !!desliza; }, get listo() { return listo; },
    /** Botones para quedar, dentro de la lista de colegas del móvil. */
    lista(caja) { if (!listo) return; const t = document.createElement('div'); t.className = 'jrow'; t.textContent = Q ? `Habéis quedado en ${Q.l.n}.` : `Quedar con ${conocidos().slice(0, 4).map((c) => c.name).join(', ')} en…`; const d = document.createElement('div'); d.className = 'quedar'; for (const l of L) { const b = document.createElement('button'); b.className = 'sb'; b.textContent = l.n; b.onclick = () => { queda(l.id); t.textContent = `Habéis quedado en ${l.n}. Te lo marco en el mapa.`; }; d.append(b); } if (Q) { const b = document.createElement('button'); b.className = 'sb'; b.textContent = 'Anular'; b.onclick = () => { deshaz(); t.textContent = 'Quedada anulada.'; }; d.append(b); } caja.prepend(t, d); },
    antes(dt, noche) {
      if (!listo) { if (campo.listo && g.POI.estacion && g.firme) monta(); return; } if (!(dt > 0)) return; const p = g.player; humo.antes(dt, 1 - noche * .75);
      if (desliza) { const a = desliza, q = a.q; a.t += dt; const u = p.g.userData, s = Math.sin(q.ry), k = Math.cos(q.ry); let z, y; if (a.t < .9) { const e = a.t / .9; z = -4.8 + 2.2 * e; p.x = a.de[0] + (q.x + s * z - a.de[0]) * Math.min(1, e * 1.6); p.z = a.de[1] + (q.z + k * z - a.de[1]) * Math.min(1, e * 1.6); y = perfil(z / 4.2); u.accion?.n === 'Walk' || (u.accion = { n: 'Walk', bucle: true, v: 1.4 }); }
        else { const e = Math.min(1, (a.t - .9) / 1.35); z = -2.6 + 7 * e * e; p.x = q.x + s * z; p.z = q.z + k * z; y = Math.max(0, perfil(Math.min(1, z / 4.2)) - .25); u.seatHip = .3; u.accion?.n === 'SentadoHabla' || (u.accion = { n: 'SentadoHabla', bucle: true }); if (!a.son) { a.son = 1; g.uiSnd('whoosh'); } if (e === 1) { u.seatHip = undefined; u.accion = { n: 'Levantarse', v: 1.6 }; p.dz = 0; p.ocupado = false; desliza = null; g.hint(azar(['El tobogán más antiguo del pueblo. Y el que más pantalones ha roto.', '¡Otra!', 'Como tu abuelo, pero con móvil.']), 2.6); return; } }
        p.yaw = q.ry; p.dz = Math.max(0, q.y + y - g.hgt(p.x, p.z)); return; }
      if (Q) { const d = Math.hypot(Q.l.x - p.x, Q.l.z - p.z); if (Q.fase === 'ir' && d < 130) llegan(); else if (Q.fase === 'alli' && d > 260) deshaz(); else if (Q?.fase === 'alli' && !Q.vistos && d < 14 && !p.car) { Q.vistos = true; g.hint(`${Q.gente[0]?.c.name ?? 'Papi'}: «¡Hombre! Siéntate, que te hemos guardado piedra.»`, 3); } }
      if (yo) {
        const s = yo.s; if (g.S.over > 0 || g.S.wanted > 0 || p.car) return levanta(); yo.t += dt; rato += dt; p.x = s.x; p.z = s.z; p.yaw = s.yaw; p.dz = Math.max(0, s.y - .4 - g.hgt(s.x, s.z)); if (!p.g.userData.accion) p.g.userData.accion = { n: 'SentadoHabla', bucle: true };
        g.setClock(((g.hora + dt / 45) % 24) / 24); if (g.S.hp < 100) g.S.hp = Math.min(100, g.S.hp + dt * 2); // la tarde pasa: una hora cada tres cuartos de minuto
        if ((pasa -= dt) < 0) { pasa = 7 + Math.random() * 8; const v = Q?.gente ?? []; if (v.length) { if (Math.random() < .55) dice(azar(v)); else { const a = azar(v); fuma(a.g, a.s.yaw); } } }
        if (rato > 60 && Q?.gente.length) { rato = 0; for (const a of Q.gente) g.frAdd(a.c.id, .5); }
      }
      for (const m of [p.g, ...(Q?.gente ?? []).map((a) => a.g)]) { const u = m.userData, f = u.fuma; if (!f) { if (m !== p.g && !u.accion) u.accion = { n: 'SentadoHabla', bucle: true }; continue; } f.t += dt; if (f.t > 1.5 && f.t < 2.6 && Math.random() < dt * 16) { cabeza(m, f.yaw, V); humo.echa(V.x, V.y, V.z, Math.sin(f.yaw) * .5, .25, Math.cos(f.yaw) * .5, .13); } if (f.t > 2.8) u.fuma = null; }
    },
    /** Sentado, la cámara da una vuelta lenta al corro o se queda detrás mirando al pueblo. */
    camara(cam, dt) {
      if (!yo) return; plano += dt; const l = yo.l, y = g.hgt(l.x, l.z), k = Math.min(1, plano / .8), e = k * k * (3 - 2 * k);
      const F = g.scene.fog, abre = yo.modo === 'vistas' && !g.S.rain && (bruma || F.far > 700); if (abre) { bruma = true; F.near = 500; F.far = 3000; } g.vistaClara = abre; for (const a of Q?.gente ?? []) a.g.userData.nombre.visible = !abre; // al mirar el paisaje se tiene que ver el pueblo, que está a kilómetro y medio
      if (yo.modo === 'vistas') { const a = Math.atan2(l.mira[0] - l.x, l.mira[1] - l.z), s = Math.sin(a), c = Math.cos(a); V.set(l.x - s * 4.2, Math.max(y, g.hgt(l.x - s * 4.2, l.z - c * 4.2)) + 2.5, l.z - c * 4.2); W.set(l.x + s * 60, y + 1 - 3, l.z + c * 60); }
      else { const a = l.giro + Math.PI + Math.sin(yo.t * .07) * 1.1; V.set(l.x + Math.sin(a) * 4.4, 0, l.z + Math.cos(a) * 4.4); V.y = Math.max(y, g.hgt(V.x, V.z)) + 1.75; W.set(l.x + Math.sin(l.giro) * .7, y + .75, l.z + Math.cos(l.giro) * .7); }
      cam.position.lerp(V, e); cam.lookAt(W); cam.updateMatrixWorld();
    },
  };
}
