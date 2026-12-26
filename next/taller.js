// Taller de personalización: el coche gira en un plató y se prueba todo antes de pagar.
// Lo que se monta se guarda con el coche (S.cars[…].mods.nx) y cambia de verdad cómo corre, agarra y frena. Y el nitro.
const T = window.THREE;
export const DE_SERIE = { pint: null, acab: 'brillo', vin: 0, vcol: '#f2f2ee', llanta: null, talla: 0, via: 0, caida: 0, alto: 0, aler: 0, kit: 0, cris: 0, neon: null, placa: null, motor: 0, turbo: 0, gomas: 0, frenos: 0, nitro: 0, esc: 0, bajo: 0, cent: 0, libre: 0 };
export const ACABADOS = { brillo: [.24, .18, 0], mate: [.85, 0, 0], metal: [.3, .75, 0], perla: [.22, .35, 1], cromo: [.06, 1, 0] };
const COLORES = ['#e6e6e1', '#1b1b1d', '#6c7176', '#b8140f', '#ff4a12', '#ffb400', '#ffe21f', '#5fc21e', '#0c6b3c', '#00a7b5', '#1469d6', '#13255c', '#6a25b8', '#e0218a', '#7a4a26', '#c9a227'];
/** Qué se puede montar: [clave, título, tipo, opciones [valor, nombre, precio]] por pestañas. */
export const PIEZAS = {
  Pintura: [['pint', 'Color', 'color', 200], ['acab', 'Acabado', 'lista', [['brillo', 'Brillo', 0], ['metal', 'Metalizado', 150], ['mate', 'Mate', 250], ['perla', 'Perlado', 400], ['cromo', 'Cromo', 900]]]],
  Vinilos: [['vin', 'Diseño', 'lista', [[0, 'Sin vinilo', 0], [1, 'Doble raya', 120], [2, 'Raya lateral', 100], [3, 'Bicolor', 180], [4, 'Llamas', 260], [5, 'Cuadros', 220], [6, 'Zarpazo', 240]]], ['vcol', 'Color del vinilo', 'color', 40]],
  Ruedas: [['llanta', 'Color de llanta', 'color', 180], ['talla', 'Tamaño', 'lista', [[0, 'De serie', 0], [1, '+1 pulgada', 300], [2, '+2 pulgadas', 550]]], ['via', 'Ancho de vía', 'lista', [[0, 'De serie', 0], [1, 'Separadores', 150], [2, 'Ancho total', 320]]], ['caida', 'Caída', 'lista', [[0, 'Recta', 0], [1, 'Deportiva', 90], [2, 'Extrema', 160]]]],
  Carrocería: [['alto', 'Suspensión', 'lista', [[0, 'De serie', 0], [1, 'Rebajada', 250], [2, 'A ras de suelo', 600], [-1, 'Elevada', 300]]], ['aler', 'Alerón', 'lista', [[0, 'Ninguno', 0], [1, 'Labio', 150], [2, 'Deportivo', 350], [3, 'De competición', 700], [4, 'Doble plano', 950]]], ['kit', 'Kit de carrocería', 'lista', [[0, 'De serie', 0], [1, 'Faldones', 400], [2, 'Faldones y labio', 750]]]],
  Luces: [['neon', 'Neón', 'color', 300, true], ['cris', 'Cristales', 'lista', [[0, 'De serie', 0], [1, 'Tintados', 120], [2, 'Negros', 200]]], ['placa', 'Matrícula', 'texto', 90]],
  Escape: [['esc', 'Tubo de escape', 'lista', [[0, 'De serie', 0], [1, 'Doble salida', 350], [2, 'Cañón ancho', 600], [3, 'Doble cañón de titanio', 1200], [4, 'Cuádruple', 1800], [5, 'Lateral', 1500]]]],
  Sonido: [['bajo', 'Equipo de graves', 'lista', [[0, 'De serie', 0], [1, 'Subwoofer', 700], [2, 'Doble de 15 pulgadas', 1700], [3, 'Muro de graves', 3600]]]],
  Motor: [['motor', 'Motor', 'lista', [[0, 'De serie', 0], [1, 'Admisión', 600], [2, 'Preparado', 1400], [3, 'De carreras', 3200]]], ['turbo', 'Turbo', 'lista', [[0, 'No lleva', 0], [1, 'Baja presión', 800], [2, 'Alta presión', 1900], [3, 'Doble turbo', 3600]]], ['gomas', 'Neumáticos', 'lista', [[0, 'De calle', 0], [1, 'Deportivos', 350], [2, 'Semilisos', 900]]], ['frenos', 'Frenos', 'lista', [[0, 'De serie', 0], [1, 'Ventilados', 300], [2, 'Cerámicos', 1100]]], ['nitro', 'Nitro', 'lista', [[0, 'No lleva', 0], [1, 'Botella', 900], [2, 'Doble botella', 1800], [3, 'Inyección directa', 3500]]]],
};
/** Solo en el taller clandestino: corre y suena más, pero la Guardia Civil lo reconoce por la calle. */
export const ILEGAL = { Ilegal: [['cent', 'Centralita', 'lista', [[0, 'Legal', 0], [1, 'Trucada', 900], [2, 'Sin límite', 2400]]], ['libre', 'Escape', 'lista', [[0, 'Con silencioso', 0], [1, 'Sin silencioso', 450], [2, 'Escape libre', 1100]]]] };
/** Lo que cuesta pasar de una configuración a otra: solo se paga lo que se añade o se cambia. */
export function precio(antes, ahora) {
  const a = { ...DE_SERIE, ...antes }, b = { ...DE_SERIE, ...ahora }; let t = 0;
  for (const L of Object.values({ ...PIEZAS, ...ILEGAL })) for (const [k, , tipo, x] of L) if (a[k] !== b[k] && b[k] !== null) t += tipo === 'lista' ? x.find((o) => o[0] === b[k])?.[2] ?? 0 : x;
  return t;
}
/** Cuánto mejora el coche: multiplicadores de aceleración, velocidad punta, agarre y frenada. */
export const mejora = (m) => ({ acc: 1 + .12 * (m?.motor ?? 0) + .13 * (m?.turbo ?? 0) + (m?.esc ? .03 : 0) + .11 * (m?.cent ?? 0) + .02 * (m?.libre ?? 0), max: 1 + .07 * (m?.motor ?? 0) + .035 * (m?.turbo ?? 0) + .05 * (m?.cent ?? 0), agarre: 1 + .16 * (m?.gomas ?? 0) + (m?.alto > 0 ? .05 * m.alto : 0) + (m?.aler > 1 ? .04 * (m.aler - 1) : 0), freno: .35 * (m?.frenos ?? 0) });

export function creaTaller(g, op, flota) {
  const C = document.createElement('div'); C.id = 'nxTa'; C.setAttribute('role', 'dialog'); C.setAttribute('aria-label', 'Taller'); document.body.append(C);
  const boton = document.createElement('button'); boton.id = 'bNitro'; boton.className = 'cb'; boton.textContent = 'NITRO'; boton.title = 'Nitro (Mayús izquierda)'; document.getElementById('btns')?.append(boton);
  const M = { on: false }, V = new T.Vector3(), X = 4260, Y = 902, Z = 3360; let car = null, base = null, cfg = null, tab = 'Pintura', giro = .7, alza = .34, zoom = 1, arr = null, plato = null, gas = false, llamas = null, tiempo = 0;
  const dinero = (n) => n.toLocaleString('es-ES', { useGrouping: 'always' }) + ' €';

  function hazPlato() {
    const G = new T.Group(), caja = (w, h, d, x, y, z, m) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); G.add(o); return o; }, gris = new T.MeshStandardMaterial({ color: '#17191f', roughness: .85 }), osc = new T.MeshStandardMaterial({ color: '#0c0d11', roughness: .22, metalness: .3 }), rojo = new T.MeshBasicMaterial({ color: '#ff3d1f' }), tubo = new T.MeshBasicMaterial({ color: '#fff4e2' });
    caja(20, .1, 20, 0, -.05, 0, osc); caja(20, .1, 20, 0, 6, 0, gris); for (const [x, z, w, d] of [[0, -10, 20, .2], [0, 10, 20, .2], [-10, 0, .2, 20], [10, 0, .2, 20]]) caja(w, 6, d, x, 3, z, gris);
    const disco = new T.Mesh(new T.CylinderGeometry(3.6, 3.7, .1, 64), new T.MeshStandardMaterial({ color: '#24262e', roughness: .35, metalness: .4 })); disco.position.y = .05; G.add(disco); const aro = new T.Mesh(new T.TorusGeometry(3.68, .03, 8, 80), rojo); aro.rotation.x = Math.PI / 2; aro.position.y = .1; G.add(aro);
    for (const x of [-3, 0, 3]) caja(.16, .06, 9, x, 5.9, 0, tubo); for (const s of [-1, 1]) { caja(.05, .06, 18, s * 9.85, .5, 0, rojo); caja(18, .06, .05, 0, .5, s * 9.85, rojo); }
    // bancos de herramientas, ruedas apiladas y persiana, para que no sea una caja vacía
    const met = new T.MeshStandardMaterial({ color: '#8d1f14', roughness: .4, metalness: .4 }), goma = new T.MeshStandardMaterial({ color: '#101012', roughness: .9 }), chapa = new T.MeshStandardMaterial({ color: '#41454f', roughness: .5, metalness: .5 });
    for (let i = 0; i < 4; i++) { caja(1.5, 1, .7, -6 + i * 1.7, .5, -9.2, met); for (let k = 0; k < 4; k++) caja(1.3, .02, .02, -6 + i * 1.7, .2 + k * .22, -8.83, chapa); } caja(7, .08, .9, -3.4, 1.04, -9.2, chapa);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) { const r = new T.Mesh(new T.TorusGeometry(.26, .1, 10, 24), goma); r.rotation.x = Math.PI / 2; r.position.set(5 + i * .85, .12 + k * .21, -9); G.add(r); } for (let k = 0; k < 22; k++) caja(6, .2, .06, 0, .15 + k * .22, 9.85, chapa);
    G.position.set(X, Y, Z); g.scene.add(G); G.visible = false; G.updateMatrixWorld(true); return G;
  }

  const nx = (c) => c?.mods?.nx ?? (c?.ownId && g.S.cars[c.ownId]?.mods?.nx) ?? null;
  function aplica(c) { const m = nx(c); if (!m || !c.base) return; const k = mejora(m); c.acc *= k.acc; c.max *= k.max; if (c.nxF) flota.monta(c, m); }

  let hojas = PIEZAS;
  /** ilegal: con la pestaña del taller clandestino. */
  function abre(c, ilegal = false) {
    if (M.on || !c?.nxF) return false; hojas = ilegal ? { ...ILEGAL, ...PIEZAS } : PIEZAS; plato ??= hazPlato(); car = c; base = { ...DE_SERIE, ...nx(c) }; if (!base.pint) base.pint = c.nxF.look[1]; cfg = { ...base }; M.on = true; tab = ilegal ? 'Ilegal' : 'Pintura'; giro = .7; alza = .34; zoom = 1; c.vx = c.vz = 0; plato.visible = true; document.exitPointerLock?.(); document.body.classList.add('taller'); C.classList.add('on'); pinta(); return true;
  }
  /** Un coche en el plató sin el panel del taller: para el catálogo. null para salir. */
  let marco = null;
  function expone(c, el) { if (!c) { if (marco) { marco = null; M.on = false; car = null; if (plato) plato.visible = false; document.body.classList.remove('taller'); } return; } plato ??= hazPlato(); if (!marco) { giro = .7; alza = .2; zoom = 1; } marco = el; arrastra(el); car = c; M.on = true; plato.visible = true; document.body.classList.add('taller'); }
  function cierra(paga) {
    if (marco) return expone(null); if (!M.on) return; const c = car; if (paga) { const t = precio(base, cfg); if (g.S.money < t) { aviso(`Te faltan ${dinero(t - g.S.money)}`); return; } g.S.money -= t; g.updMoney(); const m = g.carMods(c); m.nx = { h: true, ...cfg }; c.col = cfg.pint; c.nitroQ = 1; g.applyMods(c); g.saveMods(c); if (t) { window.__next?.prog?.da(30, 'taller'); g.uiSnd('success'); g.banner('MONTADO', c.ownId ? 'Guardado con tu coche' : 'Regístralo a tu nombre para no perderlo', 3); } }
    else flota.monta(c, base);
    M.on = false; car = null; plato.visible = false; C.classList.remove('on'); document.body.classList.remove('taller');
  }
  const aviso = (t) => { const e = C.querySelector('.av'); if (e) { e.textContent = t; } };
  function pinta() {
    const t = precio(base, cfg), k0 = mejora(base), k = mejora(cfg), b = car.base ?? car, e = (g.carMods(car).motor ? 1.15 : 1) * (g.carMods(car).escape ? 1.05 : 1), a = (g.carMods(car).motor ? 1.2 : 1) * (g.carMods(car).turbo ? 1.25 : 1), antes = C.querySelector('.op')?.scrollTop ?? 0;
    const barra = (n, v, v0, tope, txt) => `<div class="b"><span>${n}</span><i><b style="width:${Math.min(100, v / tope * 100)}%"></b><u style="width:${Math.min(100, v0 / tope * 100)}%"></u></i><em>${txt}</em></div>`;
    const campo = ([id, titulo, tipo, x, quita]) => `<fieldset><legend>${titulo}</legend>${tipo === 'lista' ? x.map(([v, n, p]) => `<button data-k="${id}" data-v="${v}" class="${cfg[id] === v ? 'on' : ''}" aria-pressed="${cfg[id] === v}">${n}<small>${base[id] === v ? 'Puesto' : p ? dinero(p) : 'Gratis'}</small></button>`).join('')
      : tipo === 'color' ? `<div class="co">${quita || id === 'llanta' ? `<button data-k="${id}" data-v="" class="no ${cfg[id] ? '' : 'on'}" aria-label="De serie">${quita ? 'Sin' : 'Serie'}</button>` : ''}${COLORES.map((c) => `<button data-k="${id}" data-v="${c}" class="${cfg[id] === c ? 'on' : ''}" style="background:${c}" aria-label="Color ${c}"></button>`).join('')}<label class="li" aria-label="Otro color"><input type="color" data-k="${id}" value="${cfg[id] || '#ffffff'}"></label></div>`
        : `<input type="text" data-k="${id}" maxlength="9" placeholder="Tu texto" value="${(cfg[id] ?? '').replace(/"/g, '')}" autocomplete="off">`}</fieldset>`;
    C.innerHTML = `<header><h2>Taller</h2><p>${flota.NOMBRE[car.nxF.n] ?? 'Tu coche'}</p></header><div class="pa"><div class="es">${barra('Velocidad', b.max * e * k.max, b.max * e * k0.max, 95, Math.round(b.max * e * k.max * 3.6) + ' km/h')}${barra('Aceleración', b.acc * a * k.acc, b.acc * a * k0.acc, 40, (b.acc * a * k.acc).toFixed(1))}${barra('Agarre', k.agarre, k0.agarre, 1.6, Math.round(k.agarre * 100) + ' %')}${barra('Nitro', cfg.nitro, base.nitro, 3, cfg.nitro || 'No')}</div>
<nav>${Object.keys(hojas).map((n) => `<button data-t="${n}" class="${n === tab ? 'on' : ''}">${n}</button>`).join('')}</nav><div class="op">${hojas[tab].map(campo).join('')}</div>
<footer><button class="sa">Salir</button><span class="av">Tienes ${dinero(g.S.money)}</span><button class="mo">${t ? 'Montar · ' + dinero(t) : 'Listo'}</button></footer></div>`;
    C.querySelector('.op').scrollTop = antes;
  }
  const cambia = (k, v) => { cfg[k] = v; flota.monta(car, cfg); };
  C.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('sa')) return cierra(false); if (b.classList.contains('mo')) return cierra(true); if (b.dataset.t) { tab = b.dataset.t; C.querySelector('.op').scrollTop = 0; pinta(); giro = { Ruedas: 1.25, Carrocería: 2.5, Luces: 2.6, Escape: 2.75, Ilegal: 2.75, Sonido: 2.9, Motor: .4 }[tab] ?? .7; return; }
    if (b.dataset.k) { const def = hojas[tab].find((x) => x[0] === b.dataset.k); cambia(b.dataset.k, def[2] === 'lista' ? def[3].find((o) => String(o[0]) === b.dataset.v)[0] : b.dataset.v || null); g.uiSnd('pickup'); pinta(); } };
  C.oninput = (e) => { const i = e.target; if (i.type === 'color') cambia(i.dataset.k, i.value); else cambia(i.dataset.k, i.value.toUpperCase().replace(/[^A-ZÑ0-9 -]/g, '') || null); }; C.onchange = () => M.on && pinta();
  // arrastrar para girar el coche; dentro del taller nada llega al juego
  const con = new Set(); function arrastra(C) { if (con.has(C)) return; con.add(C); for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel', 'touchstart', 'touchmove']) C.addEventListener(t, (e) => { e.stopPropagation(); if (e.target.closest('.pa,button,ol')) return; if (t === 'pointerdown') arr = [e.clientX, e.clientY]; else if (t === 'pointermove' && arr) { giro -= (e.clientX - arr[0]) * .009; alza = Math.min(1.1, Math.max(.06, alza + (e.clientY - arr[1]) * .005)); arr = [e.clientX, e.clientY]; tiempo = 4; } else if (t === 'wheel') zoom = Math.min(1.35, Math.max(.6, zoom + e.deltaY * .0008)); else if (/up|cancel/.test(t)) arr = null; }, { passive: true }); } arrastra(C);
  addEventListener('keydown', (e) => { if (!M.on) { if (e.code === 'ShiftLeft' && g.player.car && !e.repeat && !/INPUT|TEXTAREA/.test(e.target.tagName)) gas = true; return; } if (e.code === 'Escape') cierra(false); if (!/INPUT/.test(e.target.tagName) || e.code === 'Escape') e.stopImmediatePropagation(); else e.stopPropagation(); }, true);
  addEventListener('keyup', (e) => { if (e.code === 'ShiftLeft') gas = false; }); boton.onpointerdown = (e) => { e.preventDefault(); gas = true; }; boton.onpointerup = boton.onpointerleave = boton.onpointercancel = () => { gas = false; };

  function nitro(dt) {
    const c = g.player.car, m = nx(c), n = m?.nitro ?? 0; document.body.classList.toggle('nitro', !!n); if (!c || !n || !dt) { if (llamas) llamas.visible = false; M.chorro = 0; return; }
    c.nitroQ ??= 1; const da = gas && c.nitroQ > .02 && c.hp > 0 && !g.uiOpen(); boton.style.setProperty('--q', c.nitroQ * 100 + '%');
    if (da) { c.nitroQ = Math.max(0, c.nitroQ - dt / (2 + n * 1.1)); const f0 = Math.sin(c.yaw), f1 = Math.cos(c.yaw), fw = c.vx * f0 + c.vz * f1, k = (9 + n * 3) * Math.max(0, 1 - fw / (c.max * 1.32)) * dt; c.vx += f0 * k; c.vz += f1 * k; } else c.nitroQ = Math.min(1, c.nitroQ + dt * (.035 + .01 * n) * (Math.hypot(c.vx, c.vz) > 8 ? 1.6 : 1));
    M.chorro = (M.chorro ?? 0) + ((da ? 1 : 0) - (M.chorro ?? 0)) * Math.min(1, dt * 9);
    if (da && !llamas) { llamas = new T.Group(); for (const x of [-.42, .42]) for (const [r, l, cl, o] of [[.1, .95, '#3a7bff', .5], [.055, .6, '#d9ecff', .9]]) { const q = new T.Mesh(new T.ConeGeometry(r, l, 12, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -l / 2), new T.MeshBasicMaterial({ color: cl, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); q.position.x = x; llamas.add(q); } }
    if (llamas) { llamas.visible = M.chorro > .05; if (llamas.parent !== c.mesh) c.mesh.add(llamas); llamas.position.set(0, .27, -(c.nxF?.e.largo ?? 4.2) / 2 + .05); llamas.scale.set(1, 1, M.chorro * (.7 + Math.random() * .5)); }
  }
  /** Enseña el taller con un deportivo prestado, sin gastar nada: para probar desde el panel. */
  function prueba() { if (g.S.inside || g.player.ocupado) return false; const c = g.player.car?.nxF ? g.player.car : flota.saca('saba', '#ff4a12'); return c ? abre(c) : false; }
  return Object.assign(M, {
    abre, cierra, expone, aplica, prueba, nx, agarre: (c) => mejora(nx(c)).agarre,
    antes(dt, luces) {
      nitro(dt); const c = g.player.car;
      if (c && dt && g.inp.y < 0 && !g.uiOpen()) { const f = mejora(nx(c)).freno, fw = c.vx * Math.sin(c.yaw) + c.vz * Math.cos(c.yaw); if (f && fw > 1) { const k = Math.min(.5, f * 22 * dt / fw); c.vx *= 1 - k; c.vz *= 1 - k; } }
      if (!M.on) return; if (!g.cars.includes(car) || g.S.over > 0) return marco ? undefined : cierra(false);
      const me = car.mesh; me.position.set(X, Y + .1, Z); me.rotation.set(0, 0, 0); me.visible = true; me.updateMatrixWorld(true); if ((tiempo -= dt) < 0 && !arr) giro += dt * .1;
      const L = (x, y, z, r, v, k = 1) => { if (luces.n < luces.pos.length) { luces.pos[luces.n].set(X + x, Y + y, Z + z, r); luces.col[luces.n++].set(v * k, v * .95 * k, v * .88 * k, 0); } }; luces.n = 0; L(-3, 5.2, 3, 14, 5); L(3, 5.2, 3, 14, 5); L(0, 5.2, -3, 14, 4); L(0, 1.2, 5, 9, 1.6);
    },
    camara(cam) {
      // el coche se centra en el hueco que deja el panel, sea a un lado o abajo
      const R = (marco ?? C).querySelector('.pa').getBoundingClientRect(), alto = R.width > innerWidth * .9, q = alto ? R.height / innerHeight : R.width / innerWidth; if (alto) { cam.fov = 66; cam.updateProjectionMatrix(); }
      const tv = Math.tan(cam.fov * Math.PI / 360), th = tv * cam.aspect, d = Math.min(10.5, Math.max(4.2, alto ? 2.6 / th : 3.9 / (th * (1 - q)), 1.5 / (tv * (alto ? 1 - q : 1))) * zoom), h = .55;
      cam.position.set(X + Math.sin(giro) * Math.cos(alza) * d, Math.min(Y + 5.6, Y + h + Math.sin(alza) * d), Z + Math.cos(giro) * Math.cos(alza) * d); V.set(X, Y + h, Z); cam.lookAt(V); if (alto) cam.rotateX(-Math.atan(q * tv)); else cam.rotateY(-Math.atan(q * th * .86)); // se gira, no se desplaza: así no atraviesa el suelo ni las paredes
      cam.updateMatrixWorld();
    },
  });
}
