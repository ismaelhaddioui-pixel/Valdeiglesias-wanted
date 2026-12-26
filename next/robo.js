// Subir, robar y bajar de los vehículos dentro del propio mundo: se elige la puerta libre, se rodea lo que estorbe, se rompe el
// cristal si está cerrado, se saca a quien conduzca y se hace el puente con el juego en marcha. Nada de pantallas aparte.
const T = globalThis.window?.THREE;
const gira = (de, a) => Math.atan2(Math.sin(a - de), Math.cos(a - de)), suave = (k) => k * k * (3 - 2 * k), lim = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * Camino a pie hasta una puerta, en coordenadas del coche (+x izquierda, +z delante). `libre(x, z)` dice si se puede pisar.
 * Prueba las dos puertas y las esquinas, y devuelve { lado: 1 | -1, puntos, largo } con lo más corto, o null si no hay por dónde.
 */
export function ruta(px, pz, ancho, largo, sit, libre, lados = [1, -1]) {
  const ax = ancho / 2 + .5, az = largo / 2 + .55, E = [[ax, az], [ax, -az], [-ax, -az], [-ax, az]];
  const pasa = (a, b, sale) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / .3); for (let i = 1; i <= n; i++) { const k = i / n, x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k; if (Math.abs(x) < ancho / 2 + .22 && Math.abs(z) < largo / 2 + .22 && !(sale && k * d < .5)) return false; if (!(sale && k * d < .4) && !libre(x, z)) return false; } return true; };
  let mejor = null;
  for (const lado of lados) {
    const meta = [ax * lado, sit]; if (!libre(...meta)) continue;
    const prueba = (de, usados, puntos, L) => {
      const pena = lado < 0 && lados[0] > 0 ? 2.4 : 0; if (mejor && L + pena >= mejor.coste) return;
      if (pasa(de, meta, !puntos.length)) { const l = L + Math.hypot(meta[0] - de[0], meta[1] - de[1]); if (!mejor || l + pena < mejor.coste) mejor = { lado, puntos: [...puntos, meta], largo: l, coste: l + pena }; return; }
      for (let i = 0; i < 4; i++) if (!usados.includes(i) && pasa(de, E[i], !puntos.length)) prueba(E[i], [...usados, i], [...puntos, E[i]], L + Math.hypot(E[i][0] - de[0], E[i][1] - de[1]));
    };
    prueba([px, pz], [], [], 0);
  }
  return mejor;
}
/** El puente: aguja que gira y zona buena. `toca` devuelve true (acierto), false (chispazo). */
export function creaPuente(nivel, azar = Math.random) {
  const P = { a: 0, v: 3 + nivel * .7, zona: 1 + azar() * 4, ancho: 1.15 - nivel * .16, van: 0, hacen: 1 + nivel, fallos: 0,
    paso(dt) { P.a = (P.a + P.v * dt + Math.PI * 4) % (Math.PI * 2); },
    toca() { if (Math.abs(gira(P.zona, P.a)) < P.ancho / 2 + .06) { P.van++; P.zona = (P.a + 1.8 + azar() * 2.6) % (Math.PI * 2); P.v *= -1.08; return true; } P.fallos++; return false; } };
  return P;
}

export function creaRobo(g, op, flota) {
  let sub = null, baja = null, cristales = [], ficha = null, tF = 0, acerca = 0; const V = new T.Vector3();
  const alMundo = (c, x, z) => { const s = Math.sin(c.yaw), k = Math.cos(c.yaw); return [c.x + x * k + z * s, c.z - x * s + z * k]; }, alCoche = (c, x, z) => { const s = Math.sin(c.yaw), k = Math.cos(c.yaw), dx = x - c.x, dz = z - c.z; return [dx * k - dz * s, dx * s + dz * k]; };
  /** Medidas de cualquier vehículo: los nuestros las traen, los demás se miden. */
  const mide = (c) => { const e = c.nxF?.e; if (e) return { an: e.ancho, la: e.largo, al: e.alto, sit: c.nxF.n === 'lct' || c.nxF.n === 'furgon' ? 1 : e.puerta ? e.puerta[1] - .75 : -.1 }; if (c.bike) return { an: .5, la: 1.7, al: 1, sit: -.1 }; const b = c.mesh.geometry.boundingBox ?? (c.mesh.geometry.computeBoundingBox(), c.mesh.geometry.boundingBox); return { an: lim(b.max.x - b.min.x, 1.6, 2.6), la: lim(b.max.z - b.min.z, 3.4, 9), al: b.max.y, sit: c.isTruck ? 2.2 : .2 }; };
  const pt = { x: 0, z: 0 };
  function libre(c) { const cerca = g.cars.filter((o) => o !== c && !o.hidden && Math.hypot(o.x - c.x, o.z - c.z) < 9); return (x, z) => { const [wx, wz] = alMundo(c, x, z); pt.x = wx; pt.z = wz; g.collideCircle(pt, .3, 0); if (Math.hypot(pt.x - wx, pt.z - wz) > .1) return false; for (const o of cerca) { const [a, b] = alCoche(o, wx, wz); if (Math.abs(a) < 1.15 && Math.abs(b) < 2.4) return false; } return true; }; }
  /** 0 abierto · 1 a 3 cerrado, según lo caro que sea. */
  const cierre = (c) => c.mine || c.driver || c.secOk || c.bike || c.isTruck ? 0 : c.nxCie ??= c.police ? 3 : (c.max || 30) > 40 || (c.acc || 9) > 14 ? 2 : Math.random() < .3 ? 0 : 1;

  // ---- lo que se ve en pantalla ----
  const H = document.createElement('div'); H.id = 'nxRo'; H.innerHTML = '<div class="fi"><b></b><span></span></div><button class="pu" type="button" aria-label="Puentear"><canvas width="264" height="264"></canvas><b>Puentea</b></button><p aria-live="polite"></p><div class="ne"></div>';
  const st = document.createElement('style'); st.textContent = `#nxRo{position:fixed;inset:0;z-index:16;pointer-events:none;color:#fff;font-family:"Barlow Condensed","Arial Narrow",sans-serif}
#nxRo .fi{position:absolute;left:0;top:0;opacity:0;transition:opacity .16s;white-space:nowrap;text-align:center;text-shadow:0 1px 3px #000c,0 0 10px #0008;will-change:transform}#nxRo .fi.on{opacity:1}
#nxRo .fi b{display:block;font:700 19px/1.1 "Barlow Condensed","Arial Narrow",sans-serif;letter-spacing:.01em}#nxRo .fi span{display:inline-block;margin-top:3px;font-weight:600;font-size:14px;line-height:1;color:#d7dde2}#nxRo .fi span.r{color:#ff9a7a}#nxRo .fi span.v{color:#a9e28c}
#nxRo .pu{position:absolute;left:50%;bottom:max(12vh,64px);width:132px;height:132px;margin-left:-66px;padding:0;border:0;background:none;color:#fff;display:none;touch-action:none;pointer-events:auto;cursor:pointer}#nxRo .pu.on{display:block}#nxRo .pu canvas{width:132px;height:132px;display:block}#nxRo .pu b{position:absolute;inset:0;display:grid;place-items:center;font:700 19px "Barlow Condensed","Arial Narrow",sans-serif;text-shadow:0 1px 4px #000}#nxRo .pu.mal canvas{animation:nxRoM .25s}@keyframes nxRoM{25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}
#nxRo p{position:absolute;left:50%;bottom:calc(max(12vh,64px) + 140px);transform:translateX(-50%);margin:0;font-weight:700;font-size:18px;text-shadow:0 1px 4px #000;opacity:0;transition:opacity .15s;white-space:nowrap}#nxRo p.on{opacity:1}
#nxRo .ne{position:absolute;inset:0;background:#000;opacity:0;transition:opacity .16s}#nxRo .ne.on{opacity:1}@media (prefers-reduced-motion:reduce){#nxRo .pu.mal canvas{animation:none}}`;
  document.head.append(st); document.body.append(H); const $ = (s) => H.querySelector(s), aro = $('.pu'), cx = $('canvas').getContext('2d'); let dicho = '';
  const di = (t) => { if (t !== dicho) { dicho = t; if (t) $('p').textContent = t; $('p').classList.toggle('on', !!t); } };
  function pinta(P) { cx.clearRect(0, 0, 264, 264); cx.lineCap = 'round'; const aa = (r, w, s, a, b) => { cx.lineWidth = w; cx.strokeStyle = s; cx.beginPath(); cx.arc(132, 132, r, a, b); cx.stroke(); }; aa(104, 26, 'rgba(12,15,18,.62)', 0, 7); aa(104, 18, '#8fd46a', P.zona - P.ancho / 2, P.zona + P.ancho / 2);
    cx.lineWidth = 8; cx.strokeStyle = '#fff'; cx.beginPath(); cx.moveTo(132 + Math.cos(P.a) * 84, 132 + Math.sin(P.a) * 84); cx.lineTo(132 + Math.cos(P.a) * 124, 132 + Math.sin(P.a) * 124); cx.stroke(); for (let i = 0; i < P.hacen; i++) { cx.fillStyle = i < P.van ? '#8fd46a' : 'rgba(255,255,255,.35)'; cx.beginPath(); cx.arc(132 + (i - (P.hacen - 1) / 2) * 20, 176, 6, 0, 7); cx.fill(); } }
  function toca() { const a = sub; if (a?.fase !== 'puente' || a.fin2) return; if (a.P.toca()) { g.uiSnd('click'); window.__next?.sonido?.chispa?.(.1); if (a.P.van >= a.P.hacen) { a.fin2 = .35; a.t = 0; di('¡Arranca!'); window.__next?.sonido?.arranque?.(); } } else { aro.classList.remove('mal'); void aro.offsetWidth; aro.classList.add('mal'); window.__next?.sonido?.chispa?.(.3); if (!(a.c.alarmT > 0)) g.carAlarm(a.c); } }
  aro.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); toca(); });
  addEventListener('keydown', (e) => { if (sub?.fase !== 'puente') return; if (['Space', 'KeyE', 'KeyF', 'Enter'].includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) toca(); } else if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); deja(); } }, true);

  // ---- trozos de cristal ----
  function rompe(c, lado, y, z, an) { const n = op.directo ? 14 : 30, m = new T.InstancedMesh(new T.PlaneGeometry(.05, .04), new T.MeshBasicMaterial({ color: '#cfe6ea', side: T.DoubleSide, transparent: true, opacity: .85 }), n), P = []; const [x0, z0] = alMundo(c, an / 2 * lado, z), s = Math.cos(c.yaw) * lado, k = -Math.sin(c.yaw) * lado; for (let i = 0; i < n; i++) P.push([x0 + (Math.random() - .5) * .7 * Math.sin(c.yaw), c.mesh.position.y + y + Math.random() * .3, z0 + (Math.random() - .5) * .7 * Math.cos(c.yaw), s * (Math.random() * 2.2 - .7) + (Math.random() - .5), Math.random() * 1.6, k * (Math.random() * 2.2 - .7) + (Math.random() - .5), Math.random() * 6]); m.frustumCulled = false; g.scene.add(m); cristales.push({ m, P, t: 0, y: c.mesh.position.y + .03 }); window.__next?.sonido?.cristal?.(c.x, c.z); }
  const M4 = T && new T.Matrix4(), E = T && new T.Euler(), Q = T && new T.Quaternion(), U = T && new T.Vector3(1, 1, 1);
  function vuela(dt) { for (const s of cristales) { s.t += dt; s.P.forEach((p, i) => { if (p[1] > s.y) { p[4] -= 9.8 * dt; p[0] += p[3] * dt; p[1] = Math.max(s.y, p[1] + p[4] * dt); p[2] += p[5] * dt; p[6] += dt * 11; } else p[6] = 0; M4.compose(V.set(p[0], p[1], p[2]), Q.setFromEuler(E.set(p[6] || Math.PI / 2, p[6], i)), U); s.m.setMatrixAt(i, M4); }); s.m.instanceMatrix.needsUpdate = true; if (s.t > 7) { g.scene.remove(s.m); s.m.geometry.dispose(); s.m.material.dispose(); s.m.dispose(); } } cristales = cristales.filter((s) => s.t <= 7); }

  // ---- subir ----
  const acc = (n, v, x) => { const u = g.player.g.userData; if (u.accion?.n !== n || x?.otra) u.accion = { n, v, t: 0, queda: true, ...x }; }, mira = (yaw, v, dt) => { g.player.yaw += gira(g.player.yaw, yaw) * Math.min(1, dt * v); };
  const puerta = (F, lado, v) => { if (F) { if (lado > 0) F.pue = v; else F.pueD = v; } };
  function sube(c, fin) {
    if (c.agua || c.aire || c.tren) return false; // a la lancha se salta directamente
    const p = g.player; if (!op.flota || sub || !p.g.visible) return false; const m = mide(c), [lx, lz] = alCoche(c, p.x, p.z), F = c.nxF, dos = !F || F.e.derecha !== false;
    const r = ruta(lx, lz, m.an, m.la, m.sit, libre(c), c.bike || dos ? [1, -1] : [1]); c.vx = c.vz = 0; if (c.mode !== 'parked') c.mode = 'parked'; p.ocupado = true; p.vx = p.vz = 0; baja = null;
    sub = { c, fin, m, R: r?.puntos, lado: r?.lado ?? 1, i: 0, t: 0, tope: 0, fase: r ? 'va' : 'negro', nivel: cierre(c), robado: false, atasco: 0 }; return true;
  }
  function acaba() { const p = g.player; p.ocupado = false; p.dz = 0; p.g.userData.accion = null; p.g.visible = true; aro.classList.remove('on'); $('.ne').classList.remove('on'); di(''); sub = null; }
  /** Dejar el robo a medias: se sale por la puerta por la que se entró. */
  function deja() { const a = sub; if (!a) return; const dentro = a.fase === 'puente' || a.fase === 'cierra'; puerta(a.c.nxF, a.lado, 0); acaba(); if (dentro) sale(a.c, a.lado); }
  function listo() { const { fin, robado, c } = sub; if (c.nxF) c.nxF.pue = c.nxF.pueD = 0; c.secOk = true; acaba(); fin(robado); if (c.bike) g.hint('Te subes a: ' + c.bikeName, 2); }
  const fase = (n) => { sub.fase = n; sub.t = 0; };
  function paso(dt) {
    const p = g.player, a = sub, c = a.c, F = c.nxF, m = a.m, L = a.lado; a.t += dt; if (a.fase !== 'puente') a.tope += dt;
    if (!g.cars.includes(c) || c.hp <= 0 || g.S.over > 0 || g.S.hp <= 0 || p.car || a.tope > 12) return deja();
    const haciaCoche = c.yaw - Math.PI / 2 * L;
    if (a.fase === 'va') {
      if (g.inp && (Math.hypot(g.inp.x, g.inp.y) > .6)) { if ((a.quita = (a.quita ?? 0) + dt) > .35) return acaba(); } else a.quita = 0; // con mover el mando basta para arrepentirse
      const [tx, tz] = alMundo(c, ...a.R[a.i]), dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), v = 4.4 * dt;
      if (d > v) { const x0 = p.x, z0 = p.z; p.x += dx / d * v; p.z += dz / d * v; g.collideCircle(p, .28, 0); mira(Math.atan2(dx, dz), 14, dt); acc('Jog', 1.45, { bucle: true }); if (Math.hypot(p.x - x0, p.z - z0) < v * .3 && (a.atasco += dt) > .6) fase('negro'); }
      else { p.x = tx; p.z = tz; if (++a.i >= a.R.length) { if (c.bike) { a.de = [tx, tz]; fase('monta'); } else fase(a.nivel ? 'rompe' : 'abre'); } }
    } else if (a.fase === 'rompe') { // un codazo al cristal
      mira(haciaCoche, 14, dt); acc('Gancho', 1.25); di('');
      if (a.t > .34 && !a.roto) { a.roto = 1; if (F) F.roto[L > 0 ? 0 : 1] = 1; rompe(c, L, m.al * .72, m.sit + .1, m.an); g.fxS.shake = Math.max(g.fxS.shake || 0, .12); if (a.nivel > 1 && Math.random() < .35 + .2 * a.nivel) g.carAlarm(c); }
      if (a.t > .85) fase('abre');
    } else if (a.fase === 'abre') {
      mira(haciaCoche, 14, dt); acc('Interactuar', 2.2, { t: .35 }); puerta(F, L, Math.min(1, Math.max(0, (a.t - .16) / .3)) * 1.1); if (a.t > .28 && !a.son) { a.son = 1; g.uiSnd('door'); }
      if (a.t > .5) {
        if (c.driver && !a.robado) { a.robado = true; const q = g.echar(c), [x, z] = alMundo(c, (m.an / 2 + 1.5) * L, m.sit - .4); q.x = x; q.z = z; const s = Math.cos(c.yaw) * L, k = -Math.sin(c.yaw) * L; g.knock(q, { vx: s * 4.5, vz: k * 4.5 }, 5); c.driver = false; acc('Empujon', 1.5, { otra: true }); g.hint(['«¡Eh, eh! ¡Mi coche!»', '«¡Pero tío, que lo estoy pagando!»', '«¡Socorro! ¡Que me roban!»', '«¡Que llevo la compra dentro!»'][Math.random() * 4 | 0], 2); a.espera = .6; }
        if (a.t > .5 + (a.espera ?? 0)) { a.de = [p.x, p.z]; fase('entra'); }
      }
    } else if (a.fase === 'entra') {
      const k = Math.min(1, a.t / .6), e = suave(k), [x, z] = alMundo(c, m.an * .21 * L, m.sit - .15); p.x = a.de[0] + (x - a.de[0]) * e; p.z = a.de[1] + (z - a.de[1]) * e; p.dz = -.12 * e; mira(c.yaw, 12, dt); acc('Sentarse', 2.2); if (k === 1) fase('cierra');
    } else if (a.fase === 'cierra') {
      puerta(F, L, Math.max(0, 1.1 - a.t / .22 * 1.1)); p.yaw = c.yaw; if (a.t > .22) { puerta(F, L, 0); g.uiSnd('door'); if (!a.nivel) return listo(); p.g.visible = false; a.P = creaPuente(a.nivel); aro.classList.add('on'); di('Pulsa en la zona verde'); fase('puente'); }
    } else if (a.fase === 'puente') { p.x = c.x; p.z = c.z; p.yaw = c.yaw; p.g.visible = false; if (a.fin2) { if (a.t > a.fin2) return listo(); } else { a.P.paso(dt); if (g.inp && g.inp.y < -.7 && (a.quita = (a.quita ?? 0) + dt) > .8) return deja(); if (Math.random() < dt * 5) window.__next?.sonido?.chispa?.(.04); } pinta(a.P); if (a.t > 1.6 && !a.fin2) di(''); }
    else if (a.fase === 'monta') { // moto y patinete: pierna por encima
      const k = Math.min(1, a.t / .5), e = suave(k), [x, z] = alMundo(c, 0, -.25); p.x = a.de[0] + (x - a.de[0]) * e; p.z = a.de[1] + (z - a.de[1]) * e; p.dz = Math.sin(k * Math.PI) * .22 + (c.bike === 'scooter' ? .12 : .1) * e; mira(c.yaw, 12, dt); acc('SaltoAire', .8); if (k === 1) return listo();
    } else { $('.ne').classList.add('on'); if (a.t > .22) { a.nivel = 0; if (c.driver) { a.robado = true; g.echar(c); c.driver = false; } g.uiSnd('door'); return listo(); } } // encajonado entre paredes: corte, como en el cine
  }

  // ---- bajar ----
  function sale(c, lado) {
    if (!op.flota || c.agua || c.aire || c.tren) return; const p = g.player, m = mide(c), ok = libre(c), x = m.an / 2 + .5, dos = c.bike || !c.nxF || c.nxF.e.derecha !== false, L = lado ?? (ok(x, m.sit) || !dos || !ok(-x, m.sit) ? 1 : -1);
    const [ax, az] = alMundo(c, c.bike ? 0 : m.an * .21 * L, m.sit - .15), [bx, bz] = alMundo(c, x * L, m.sit); pt.x = bx; pt.z = bz; g.collideCircle(pt, .3, 0);
    baja = { c, L, t: 0, a: [ax, az], b: [pt.x, pt.z], son: 0 }; p.x = ax; p.z = az; p.yaw = c.yaw; p.vx = p.vz = 0; p.ocupado = true; p.g.userData.accion = c.bike ? { n: 'SaltoCae', v: 1.2 } : { n: 'Levantarse', v: 1.7, t: .2, queda: true };
  }
  function pasoBajar(dt) {
    const b = baja, p = g.player, F = b.c.nxF; b.t += dt; const t = b.t; if (p.car || g.S.over > 0) { puerta(F, b.L, 0); p.ocupado = false; baja = null; return; }
    puerta(F, b.L, t < .18 ? t / .18 * 1.1 : t < .75 ? 1.1 : Math.max(0, 1.1 - (t - .75) / .22 * 1.1)); if (!b.son && t > .05) { b.son = 1; g.uiSnd('door'); }
    if (t < .7) { const k = suave(lim((t - .15) / .5, 0, 1)); p.x = b.a[0] + (b.b[0] - b.a[0]) * k; p.z = b.a[1] + (b.b[1] - b.a[1]) * k; p.dz = -.12 * (1 - k); p.yaw += gira(p.yaw, b.c.yaw + Math.PI / 2 * b.L) * Math.min(1, dt * 5); } else if (!b.ya) { b.ya = 1; p.ocupado = false; p.dz = 0; p.g.userData.accion = null; }
    if (t > .97) { puerta(F, b.L, 0); if (!b.c.bike) g.uiSnd('door'); baja = null; }
  }

  // ---- la ficha del coche que tienes al lado ----
  const NIVEL = ['', 'Cerrado', 'Cerrado y con alarma', 'Patrulla cerrada'];
  function mirar(cam, dt) {
    const p = g.player, fi = $('.fi'); if ((tF -= dt) <= 0) {
      tF = .12; let b = null, bd = 3.3; if (op.flota && !p.car && !p.ocupado && !g.S.inside && !g.cine && !g.uiOpen() && !g.S.onTower) for (const c of g.cars) { if (c.noSteal || c.hidden || c.hp <= 0) continue; const [x, z] = alCoche(c, p.x, p.z), d = Math.hypot(Math.max(0, Math.abs(x) - .9), Math.max(0, Math.abs(z) - 2)); if (d < bd && d < 2.2) { bd = d; b = c; } }
      if (b !== ficha) { ficha = b; if (b) { const n = cierre(b), s = $('.fi span'); $('.fi b').textContent = b.bike ? b.bikeName : b.agua ? window.__next.lanchas.TIPOS[b.tipo].n : b.aire ? window.__next.aereo.TIPOS[b.tipo].n : b.isTruck ? 'Camión de bomberos' : b.police ? 'Coche patrulla' : g.S.cars[b.ownId]?.n ?? flota.NOMBRE[b.nxF?.n] ?? 'Coche'; s.textContent = b.mine ? 'Es tuyo' : b.driver ? 'Con alguien al volante' : NIVEL[n] || (b.bike ? 'Llaves puestas' : 'Abierto'); s.className = b.mine || (!n && !b.driver) ? 'v' : 'r'; } }
      fi.classList.toggle('on', !!ficha);
    }
    if (ficha) { const m = ficha.mesh.position; V.set(m.x, m.y + mide(ficha).al + .42, m.z).project(cam); if (V.z > 1) fi.classList.remove('on'); else fi.style.transform = `translate(${lim((V.x + 1) / 2 * innerWidth, 90, innerWidth - 90).toFixed(1)}px,${lim((1 - V.y) / 2 * innerHeight, 70, innerHeight - 120).toFixed(1)}px) translate(-50%,-100%)`; }
  }
  return {
    sube, sale, toca, deja, get fase() { return sub?.fase ?? (baja ? 'baja' : ''); }, get sub() { return sub; }, cierre,
    antes(dt, cam) { if (dt > 0) { if (sub) paso(dt); if (baja) pasoBajar(dt); if (cristales.length) vuela(dt); } mirar(cam, dt || .016); },
    /** La cámara se arrima mientras dura la faena. */
    camara(cam, dt) { const q = sub && sub.fase !== 'va' && sub.fase !== 'negro' ? 1 : 0; acerca += (q - acerca) * (1 - Math.exp(-dt * 5)); if (acerca < .01 || !op.flota) return; const p = g.player; V.set(p.x, p.g.position.y + 1.1, p.z); if (sub?.fase === 'puente') V.y = sub.c.mesh.position.y + .9; const d = V.distanceTo(cam.position), k = Math.max(0, 1 - 2.7 / d) * acerca * .8; cam.position.lerp(V, k); cam.updateMatrixWorld(); },
  };
}
