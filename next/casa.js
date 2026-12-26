// Tu casa es la mansión: empiezas arriba, con el garaje lleno. Aquí están el catálogo de coches, las reformas y la piscina en la que se nada.

import { creaPuntos } from './humo.js';
import { ESTILOS, REFORMAS, PISCINA, PISCINAS, PLAZAS } from './mansion.js';
import { mejora } from './taller.js';
const T = window.THREE, D = document, e$ = (n) => Math.round(n).toLocaleString('es-ES', { useGrouping: 'always' }) + ' €', lim = (v, a, b) => Math.max(a, Math.min(b, v));
/** Con lo que arrancas: el Golf y el Subaru preparados, una berlina ancha y el blindado. */
export const COCHAZOS = {
  padel: ['Pádel GTR', { pint: '#b8140f', vin: 1, vcol: '#0f1012', llanta: '#e0b52e', talla: 1, aler: 2, alto: 1, kit: 2, cris: 1, neon: '#ff2d2d', placa: 'JAKI 1', motor: 2, turbo: 2, gomas: 1, frenos: 1, nitro: 1, esc: 3 }],
  pleya: ['Pléyade STR', { pint: '#13409f', vin: 2, vcol: '#e0b52e', llanta: '#e0b52e', aler: 3, alto: 1, kit: 1, placa: 'JAKI 2', motor: 2, turbo: 2, gomas: 2, frenos: 1, nitro: 1, esc: 2 }],
  bav3: ['Baviera S3', { pint: '#101114', acab: 'mate', llanta: '#c9a227', talla: 1, aler: 1, alto: 1, kit: 2, cris: 2, neon: '#ffb400', placa: 'JAKI 3', motor: 1, turbo: 1, gomas: 1, esc: 4 }],
  titan: ['Titán G63 blindado', { pint: '#0c0d0f', llanta: '#c9a227', cris: 2, placa: 'JAKI 4', motor: 2, turbo: 1, gomas: 2, esc: 1 }],
};
/** Nota del salto a la piscina: cuenta la altura y si te has tirado con ganas. */
export const nota = (caida, carrera) => Math.round(lim(1.5 + caida * .72 + Math.min(3, carrera * .45), 0, 10) * 2) / 2;

export function creaCasa(g, op, { prog, flota, taller, obrador, sitios, extra, sonido, ropa }) {
  const S = g.S, s = sitios.S.mansion, agua = creaPuntos(g, op.directo ? 50 : 120, [.86, .96, 1], 1.1, .7, 9), P = PISCINA, M = { on: false }; if (!s) return { on: false, antes() {} };
  const nx = () => { const n = prog.nx(); n.casa ??= { estilo: 'neon', ref: {} }; if (!n.casa.v7) { n.casa.v7 = 1; (n.casa.est ??= { oro: 1 }).neon = 1; if (n.casa.estilo === 'oro') n.casa.estilo = 'neon'; } return n; }, c0 = Math.cos(s.yaw), n0 = Math.sin(s.yaw), W = (x, z) => [s.x + x * c0 + z * n0, s.z - x * n0 + z * c0], L = (x, z) => { const a = x - s.x, b = z - s.z; return [a * c0 - b * n0, a * n0 + b * c0]; }, lejos = () => Math.hypot(g.player.x - s.x, g.player.z - s.z);
  extra.casa = () => nx().casa; let listo = false, lento = 0, cerca = false, super_ = null, onda = 0, cayo = 0, dentro = false, chor = 0, giro = .4, alza = .3, zoom = 1, arr = null;
  // ---------- coches ----------
  const calla = () => { const h = D.getElementById('hint'); if (h) { h.textContent = ''; h.style.opacity = 0; } };
  function coche(id) { if (!S.cars[id]) return null; let c = g.cars.find((o) => o.ownId === id && !o.burnt); if (!c) { g.spawnOwned(id, g.player.x, g.player.z); calla(); c = g.cars.find((o) => o.ownId === id && !o.burnt); if (!c) return null; c.garaje = true; } if (c.label) { c.mesh.remove(c.label); c.label = null; } c.secOk = true; flota.vistela(c); g.applyMods(c); return c; }
  const pon = (c, x, z, yaw) => { Object.assign(c, { x, z, yaw, vx: 0, vz: 0, mode: 'parked', driver: false, hp: Math.max(c.hp, 100), dead: false, boomT: 0 }); g.placeCar(c); };
  const orden = () => { const k = Object.keys(S.cars), f = nx().casa.plazas ?? []; return [...f.filter((q) => k.includes(q)), ...k.filter((q) => !f.includes(q))]; };
  function llena() { orden().slice(0, PLAZAS.length).forEach((id, i) => { let c = g.cars.find((o) => o.ownId === id && !o.burnt); if (c && (c === g.player.car || (Math.hypot(c.x - s.x, c.z - s.z) < 130 && !c.garaje))) return; c = coche(id); if (!c) return; const [x, z] = W(...PLAZAS[i]); pon(c, x, z, s.yaw); c.garaje = true; }); }
  function vacia() { for (const c of [...g.cars]) if (c.garaje && c !== g.player.car) g.removeCar(c); }
  /** Te sienta en el coche elegido: en casa sale por la puerta del garaje; fuera te lo acercan. */
  function conduce(id) {
    if (S.inside || g.player.ocupado) return g.hint('Sal a la calle para sacar un coche', 2); if (S.wanted > 0) return g.hint('Con la policía detrás no te lo pueden acercar', 2.4); const c = coche(id); if (!c) return; c.garaje = false; const p = g.player; if (p.car && p.car !== c) { p.car.vx = p.car.vz = 0; g.enterExit(); } if (p.car === c) return;
    if (lejos() < 140) { const [x, z] = W(36, 5.5); pon(c, x, z, s.yaw + Math.PI / 2); } else { g.spawnOwned(id, p.x, p.z); calla(); } p.x = c.x; p.z = c.z; p.vy = 0; g.montar(c); nx().casa.ultimo = id; g.save(); g.banner(S.cars[id].n.toUpperCase(), '', 1.8);
  }
  // ---------- catálogo ----------
  const C = D.createElement('div'); C.id = 'nxCat'; C.className = 'ver gta'; C.setAttribute('role', 'dialog'); C.setAttribute('aria-label', 'Garaje'); D.body.append(C); let tab = 'mio', i = 0, muestra = null, lista = [];
  const quitaMuestra = () => { const c = muestra; muestra = null; if (!c) return; if (!c.ownId || (c.garaje && lejos() > 220)) g.removeCar(c); else g.placeCar(c); }; // lo tuyo vuelve a donde estaba aparcado
  function ensena() {
    const id = lista[i]; quitaMuestra(); if (!id) return taller.expone(null); if (S.cars[id]) muestra = coche(id); else { const q = g.CARSHOP.find((o) => o.id === id), c = g.makeCar('civil', q.color); c.nxQ = [q.nx, q.color]; c.acc = q.acc; c.max = q.max; c.keep = c.noSteal = true; c.x = 4260; c.z = 3360; flota.vistela(c); muestra = c; }
    taller.expone(muestra, C); sonido.brum?.(muestra);
  }
  function catalogo(t = 'mio') { if (S.inside || g.player.ocupado) return g.hint('Sal a la calle para ver el garaje', 2); D.exitPointerLock?.(); tab = t; i = Math.max(0, t === 'mio' ? orden().indexOf(g.player.car?.ownId ?? nx().casa.ultimo) : 0); C.classList.add('on'); pintaCat(true); }
  function cierraCat() { C.classList.remove('on'); taller.expone(null); quitaMuestra(); if (lejos() < 220) llena(); }
  function pintaCat(nuevo) {
    lista = tab === 'mio' ? orden() : g.CARSHOP.filter((q) => q.nx && !S.cars[q.id]).sort((a, b) => a.price - b.price).map((q) => q.id); i = lim(i, 0, Math.max(0, lista.length - 1)); if (nuevo) ensena();
    const id = lista[i], q = g.CARSHOP.find((o) => o.id === id), mio = S.cars[id], c = muestra, k = mejora(c?.mods?.nx ?? mio?.mods?.nx), b = c?.base ?? c ?? { acc: 9, max: 33 }, bar = (n, v, x) => `<div class="b"><span>${n}</span><i><b style="width:${lim(v * 100, 4, 100)}%"></b></i><em>${x}</em></div>`, falta = q && !mio && S.money < q.price;
    C.innerHTML = `<header><h2>Garaje</h2><nav><button data-t="mio" class="${tab === 'mio' ? 'on' : ''}">Tus coches <b>${Object.keys(S.cars).length}</b></button><button data-t="venta" class="${tab === 'venta' ? 'on' : ''}">Comprar</button></nav><button class="x" aria-label="Cerrar">✕</button></header>
<button class="fl a" data-d="-1" aria-label="Anterior">‹</button><button class="fl z" data-d="1" aria-label="Siguiente">›</button>
<div class="pa"><h3></h3><p class="pr">${mio ? (c === g.player.car ? 'Lo llevas ahora' : 'En propiedad') : q ? e$(q.price) : ''}</p>${id ? bar('Velocidad', b.max * k.max / 88, Math.round(b.max * k.max * 3.6) + ' km/h') + bar('Aceleración', b.acc * k.acc / 32, (b.acc * k.acc).toFixed(1).replace('.', ',')) + bar('Agarre', k.agarre / 1.6, Math.round(k.agarre * 100) + ' %') : '<p>No tienes ninguno.</p>'}
<div class="ac">${!id ? '' : mio ? '<button class="si" data-a="conduce">Conducir</button><button data-a="tunea">Tunear</button><button data-a="primero">A la primera plaza</button>' : `<button class="si" data-a="compra" ${falta ? 'disabled' : ''}>${falta ? 'Te faltan ' + e$(q.price - S.money) : 'Comprar'}</button>`}</div></div>
<ol>${lista.map((q2, j) => `<li><button data-i="${j}" class="${j === i ? 'on' : ''}"></button></li>`).join('')}</ol>`;
    C.querySelector('h3').textContent = mio?.n ?? q?.n ?? 'Garaje vacío'; C.querySelectorAll('ol button').forEach((o, j) => { const a = lista[j]; o.textContent = S.cars[a]?.n ?? g.CARSHOP.find((x) => x.id === a).n; }); C.querySelector('ol .on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  C.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return; if (b.classList.contains('x')) return cierraCat(); if (b.dataset.t) { tab = b.dataset.t; i = 0; g.uiSnd('click'); return pintaCat(true); } if (b.dataset.d) { i = (i + +b.dataset.d + lista.length) % Math.max(1, lista.length); return pintaCat(true); } if (b.dataset.i) { i = +b.dataset.i; return pintaCat(true); }
    const id = lista[i]; if (b.dataset.a === 'conduce') { cierraCat(); conduce(id); } else if (b.dataset.a === 'tunea') { const c = muestra; C.classList.remove('on'); taller.expone(null); muestra = null; if (!taller.abre(c)) g.hint('Espera a que cargue el coche', 1.6); } else if (b.dataset.a === 'primero') { nx().casa.plazas = [id, ...orden().filter((q) => q !== id)]; i = 0; g.save(); g.uiSnd('success'); pintaCat(true); }
    else if (b.dataset.a === 'compra') { const q = g.CARSHOP.find((o) => o.id === id); if (S.money < q.price) return; S.money -= q.price; S.cars[id] = { n: q.n }; g.updMoney(); g.save(); g.uiSnd('success'); g.banner('¡COCHE NUEVO!', q.n, 2.6); tab = 'mio'; i = orden().indexOf(id); pintaCat(true); }
  });
  // ---------- reformas ----------
  const Rf = D.createElement('div'); Rf.id = 'nxRe'; Rf.className = 'ver gta'; Rf.setAttribute('role', 'dialog'); Rf.setAttribute('aria-label', 'Reformas'); D.body.append(Rf);
  function reformas() { if (S.inside || g.player.car) return g.hint('Bájate y entra en la mansión', 2); D.exitPointerLock?.(); M.on = true; giro = .4; alza = .3; zoom = 1; D.body.classList.add('taller'); Rf.classList.add('on'); pintaRe(); }
  function cierraRe() { M.on = false; D.body.classList.remove('taller'); Rf.classList.remove('on'); }
  function pintaRe() {
    const c = nx().casa, fila = (k, n, p, t, on, si) => `<li><div><b>${n}</b>${t ? `<span>${t}</span>` : ''}</div><button data-${k} class="${on ? 'on' : 'si'}" ${!si && S.money < p ? 'disabled' : ''}>${on ? 'Puesto' : si ? 'Poner' : p ? e$(p) : 'Gratis'}</button></li>`, y = Rf.querySelector('ul')?.scrollTop ?? 0; c.est ??= { oro: 1 };
    Rf.innerHTML = `<header><h2>Reformas</h2><button class="x" aria-label="Cerrar">✕</button></header><div class="pa"><p class="pr">${e$(S.money)}</p><ul><li class="ti">Estilo de la casa</li>${Object.entries(ESTILOS).map(([k, v]) => fila(`e="${k}"`, v.n, v.p, '', c.estilo === k, c.est[k])).join('')}<li class="ti">Para presumir</li>${Object.entries(REFORMAS).map(([k, v]) => fila(`r="${k}"`, v[0], v[1], v[2], c.ref[k], false)).join('')}</ul></div>`; Rf.querySelector('ul').scrollTop = y;
  }
  Rf.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return; if (b.classList.contains('x')) return cierraRe(); const c = nx().casa, k = b.dataset.e, r = b.dataset.r, p = k ? (c.est[k] ? 0 : ESTILOS[k].p) : REFORMAS[r]?.[1]; if (p === undefined || (k ? c.estilo === k : c.ref[r]) || S.money < p) return;
    S.money -= p; if (k) { c.est[k] = 1; c.estilo = k; } else c.ref[r] = 1; g.updMoney(); g.save(); g.uiSnd('success'); obrador.repinta(s); if (p) prog.da(40, 'reforma'); pintaRe();
  });
  for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel', 'touchstart', 'touchmove']) Rf.addEventListener(t, (e) => { e.stopPropagation(); if (e.target.closest('.pa')) return; if (t === 'pointerdown') arr = [e.clientX, e.clientY]; else if (t === 'pointermove' && arr) { giro -= (e.clientX - arr[0]) * .008; alza = lim(alza + (e.clientY - arr[1]) * .004, .08, 1.2); arr = [e.clientX, e.clientY]; } else if (t === 'wheel') zoom = lim(zoom + e.deltaY * .0008, .5, 1.5); else if (/up|cancel/.test(t)) arr = null; }, { passive: true });
  for (const el of [C, Rf]) el.addEventListener('keydown', (e) => e.stopPropagation());
  addEventListener('keydown', (e) => { if (C.classList.contains('on')) { e.stopImmediatePropagation(); if (e.code === 'Escape') cierraCat(); else if (/ArrowLeft|KeyA/.test(e.code)) { i = (i - 1 + lista.length) % lista.length; pintaCat(true); } else if (/ArrowRight|KeyD/.test(e.code)) { i = (i + 1) % lista.length; pintaCat(true); } } else if (M.on) { e.stopImmediatePropagation(); if (e.code === 'Escape') cierraRe(); } }, true);
  Object.assign(extra, { garaje: () => catalogo(), reformas, vestidor: () => ropa?.abre(), alMansion() { cerca = false; }, jacuzzi([x, z], y) { const p = g.player; p.x = x; p.z = z; p.y = y; S.hp = 100; S.tox = 0; g.fade(); g.hint('Burbujas, vistas y ninguna prisa. Salud al máximo', 3); g.save(); } });
  // ---------- piscina ----------
  function hazAgua() {
    const q = D.createElement('canvas'); q.width = q.height = 128; const x = q.getContext('2d'); x.fillStyle = '#3fc4dc'; x.fillRect(0, 0, 128, 128); x.lineCap = 'round'; for (let k = 0; k < 26; k++) { x.strokeStyle = `rgba(235,253,255,${.12 + (k % 5) * .07})`; x.lineWidth = 1 + k % 3; const a = (k * 47) % 128, b = (k * 83) % 128; for (const [u, v] of [[0, 0], [128, 0], [-128, 0], [0, 128], [0, -128]]) { x.beginPath(); x.moveTo(a + u, b + v); x.bezierCurveTo(a + 18 + u, b - 14 + v, a + 26 + u, b + 20 + v, a + 46 + u, b + 4 + v); x.stroke(); } }
    const X = new T.CanvasTexture(q); X.wrapS = X.wrapT = T.RepeatWrapping; X.colorSpace = T.SRGBColorSpace; X.repeat.set(P.w / 5, P.d / 5); const m = new T.MeshLambertMaterial({ map: X, transparent: true, opacity: .8, emissive: '#1490ad', emissiveIntensity: .25 }); super_ = PISCINAS.map((q) => { const o = new T.Mesh(new T.PlaneGeometry(q.w, q.d).rotateX(-Math.PI / 2), m), [a, b] = W(q.x, q.z); o.name = 'piscina'; o.position.set(a, s.y + q.agua, b); o.rotation.y = s.yaw; g.scene.add(o); return o; });
  }
  function salpica(x, z, n, f) { for (let k = 0; k < n; k++) { const a = Math.random() * 6.283, v = f * (.3 + Math.random() * .7); agua.echa(x + Math.sin(a) * .3, s.y + P.agua + .05, z + Math.cos(a) * .3, Math.sin(a) * v, f * (.7 + Math.random() * .8), Math.cos(a) * v, .5 + Math.random() * .5); } }
  function chof(f) { const A = g.AC; if (!A || !g.master || !S.snd) return; const n = A.createBufferSource(), b = A.createBuffer(1, A.sampleRate * .9 | 0, A.sampleRate), d = b.getChannelData(0); for (let k = 0; k < d.length; k++) { const u = k / d.length; d[k] = (Math.random() * 2 - 1) * (1 - u) ** 2.2 * Math.min(1, u * 60); } n.buffer = b; const q = A.createBiquadFilter(), v = A.createGain(); q.type = 'lowpass'; q.frequency.setValueAtTime(2600, A.currentTime); q.frequency.exponentialRampToValueAtTime(300, A.currentTime + .8); v.gain.value = Math.min(.9, .2 + f * .09); n.connect(q); q.connect(v); v.connect(g.master); n.start(); }
  function nada(dt) {
    const p = g.player, u = p.g.userData, fuera = p.car || p.ocupado || S.inside || S.over > 0; if (fuera || lejos() > 80) { if (dentro) { dentro = false; u.nada = false; u.accion = null; } return; }
    const [x, z] = L(p.x, p.z), en = PISCINAS.some((q) => Math.abs(x - q.x) < q.w / 2 - .05 && Math.abs(z - q.z) < q.d / 2 - .05), y = p.y - s.y, suelo = g.groundAt(p.x, p.z, p.y) - s.y; if (en && y > P.borde) cayo = Math.max(cayo, y); if (!en && !p.air) cayo = 0;
    const moja = en && y < P.agua - .55; if (moja && !dentro) { const h = Math.max(0, cayo - P.agua), v = Math.hypot(p.vx, p.vz); salpica(p.x, p.z, h > 1 ? 46 : 12, 2 + Math.min(4, h)); chof(h + 1); if (h > 1.4) { const q = nota(h, v), c = nx().casa; g.banner('¡CHAPUZÓN!', `Nota: ${q.toLocaleString('es-ES')}${q > (c.salto ?? 0) ? ' · tu mejor salto' : ''}`, 2.4); if (q > (c.salto ?? 0)) { c.salto = q; prog.da(15, 'chapuzón'); } } S.tox = Math.max(0, (S.tox || 0) - 10); cayo = 0; }
    if (moja) { dentro = true; u.nada = true; if (p.vy < -4) p.vy = -4; const v = Math.hypot(p.vx, p.vz), m = g.inp.run ? 3 : 1.9; if (v > m) { p.vx *= m / v; p.vz *= m / v; } const w = v > .35 ? 'Nada' : 'NadaQuieto'; if (!p.cl) { if (suelo < .5 && !((p.vy || 0) > 0)) { if (u.accion?.n !== w) u.accion = { n: w, bucle: true, v: 1 }; } else if (/^Nada/.test(u.accion?.n)) u.accion = null; } if ((chor -= dt) < 0 && v > .6) { chor = .16; salpica(p.x + Math.sin(p.yaw) * .5, p.z + Math.cos(p.yaw) * .5, 3, .9); } S.hp = Math.min(100, S.hp + dt * 1.5); }
    else if (dentro) { dentro = false; u.nada = false; if (/^Nada/.test(u.accion?.n)) u.accion = null; }
  }
  // ---------- arranque ----------
  function arriba() { const p = g.player, [x, z] = W(-9, .2); obrador.levanta(s); Object.assign(p, { x, z, y: s.y + 4.25, vx: 0, vz: 0, vy: 0, yaw: s.yaw }); p.g.position.set(x, p.y, z); g.camS.yaw = s.yaw; g.camS.x = x; g.camS.z = z - 4; g.camS.y = p.y + 2; }
  function presenta() {
    const y = s.y, q = { x: s.x, z: s.z, y }; g.playCine([g.orbitShot(q, 78, 30, 2.5, 3.3, 5, null, 'San Martín de Valdeiglesias, Madrid. Abajo, el pueblo. Arriba, tú.'), g.orbitShot(q, 46, 10, 3.5, 2.9, 4.6, null, 'La casa, el garaje y la piscina se pagaron pinchando. Lo demás, mejor no preguntar.')], () => { arriba(); g.banner('ISMAJAKI', 'DJ. Vecino. Leyenda del pueblo.', 4); setTimeout(() => g.hint('Esta es tu casa: vestidor detrás, garaje fuera y la piscina justo debajo del trampolín', 5), 4200); });
  }
  Object.defineProperties(M, { nadando: { get: () => dentro }, abierto: { get: () => M.on || C.classList.contains('on') } });
  return Object.assign(M, {
    on: false, catalogo, cierraCat, reformas, conduce, coche, llena, arriba, orden, W, L, nx, sitio: s,
    camara(cam) { const pa = Rf.querySelector('.pa').getBoundingClientRect(), alto = pa.width > innerWidth * .9, d = (alto ? 74 : 60) * zoom, x = s.x, z = s.z, y = s.y + 3; cam.position.set(x + Math.sin(s.yaw + giro) * Math.cos(alza) * d, y + Math.sin(alza) * d, z + Math.cos(s.yaw + giro) * Math.cos(alza) * d); cam.lookAt(x, y, z); const tv = Math.tan(cam.fov * Math.PI / 360); if (alto) cam.rotateX(-Math.atan(tv * pa.height / innerHeight)); else cam.rotateY(-Math.atan(tv * cam.aspect * pa.width / innerWidth)); cam.updateMatrixWorld(); },
    antes(dt, noche) {
      extra.noche = noche; if (!(dt > 0)) return; const n = nx(), p = g.player;
      if (!listo) { listo = true; n.mansion = 1; if (!n.cochazos) { n.cochazos = 1; for (const k in COCHAZOS) S.cars[k] ??= { n: COCHAZOS[k][0], mods: { nx: { h: true, ...COCHAZOS[k][1] } } }; g.save(); } if (!S.inside && !p.car && !S.mission) { arriba(); if (!S.chap && !n.presentado) { n.presentado = 1; g.save(); presenta(); } } }
      agua.antes(dt, 1); nada(dt); const d = lejos(), ve = s.hecho && d < 420 && !S.inside; if (ve && !super_) hazAgua(); if (super_) { for (const o of super_) o.visible = ve; if (ve) { onda += dt; const m = super_[0].material; m.map.offset.set(onda * .03, Math.sin(onda * .5) * .06); m.emissiveIntensity = .22 + noche * .75; for (const o of super_) o.position.y = s.y + P.agua + Math.sin(onda * 1.4) * .015; } }
      if ((lento -= dt) > 0) return; lento = .6; if (s.hecho && !cerca && d < 230) { cerca = true; llena(); } else if (cerca && d > 420) { cerca = false; vacia(); }
      for (const c of g.cars) if (c.garaje && (c === p.car || c.mode !== 'parked')) c.garaje = false;
    },
  });
}
