// Tus terrenos en el mundo: se compran, se construye la casa, se amuebla y se vive en ellos (dormir, bañarse, cultivar, música, coches).
// Las cuentas están en obra.js, el dibujo en piezas.js y el editor tipo Sims en editor.js.
import { CASAS, COSAS, CULTIVOS, PARCELAS, SUELOS, caja, crece, limpia, mide, planta, valor } from './obra.js';
import { cargaMuebles, casa, cosa, creaMonton, materiales, tira } from './piezas.js';
import { PREMIOS } from './progreso.js';
const T = window.THREE, euros = (n) => Math.round(n).toLocaleString('es-ES') + ' €';
const PISTAS = [['crossroads', 'Crossroads'], ['daybreak', 'Daybreak'], ['defiance', 'Defiance'], ['honky-tonk_villain', 'Honky-Tonk Villain'], ['now_or_never', 'Now or Never'], ['reign_of_anarchy', 'Reign of Anarchy'], ['retribution', 'Retribution'], ['syntheticity', 'Syntheticity'], ['thugs', 'Thugs']];
const ACCION = { dormir: ['Acostarte en', 'DORMIR'], sentar: ['Sentarte en', 'SENTARSE'], tumbar: ['Echarte en', 'TUMBARSE'], comer: ['Cocinar en', 'COCINAR'], musica: ['Poner música en', 'MÚSICA'], tele: ['Encender', 'TELE'], cultivo: ['Trabajar', 'CULTIVAR'], coche: ['Sacar un coche en', 'COCHES'], taller: ['Tunear en', 'TALLER'], quedar: ['Quedar con los colegas en', 'QUEDAR'] };
const NOTICIAS = ['«…y en San Martín, un coche ha vuelto a aparcar en la fuente. Van tres este mes.»', '«La vendimia viene buena, dicen los que siempre dicen que viene mala.»', '«Última hora: el alcalde niega que las obras vayan a acabar.»', '«Y ahora, dos horas de anuncios. No se vaya.»'];

export function creaFinca(g, op, prog, taller, lugares) {
  const E = new Map(), V = new T.Vector3(); let listo = false, lento = 0, cerca = null, sent = null, firme0 = null, dentro = null, noche = false, musica = null, enchufe = null, editor = null, cambio = null, ultHora = 0;
  const hora = () => (g.S.dayN || 0) * 24 + g.hora, mia = (id) => prog.nx().fincas[id] ?? null, alMundo = (p, x, z) => [p.x + Math.cos(p.yaw) * x + Math.sin(p.yaw) * z, p.z - Math.sin(p.yaw) * x + Math.cos(p.yaw) * z], aLocal = (p, X, Z) => { const a = X - p.x, b = Z - p.z, c = Math.cos(p.yaw), s = Math.sin(p.yaw); return [c * a - s * b, s * a + c * b]; };
  const alto = (p, x, z) => g.hgt(...alMundo(p, x, z));

  // ---- lo que se ve ----
  function valla(p, B) {
    const w = p.w / 2, d = p.d / 2, y0 = E.get(p.id).y, tramo = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2)), ry = Math.atan2(-(z1 - z0), x1 - x0); for (let i = 0; i <= n; i++) { const f = i / n, x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f, y = alto(p, x, z) - y0; if (p.campo) B.tubo('liso', .06, .07, 1.5, x, y + .55, z, '#7a6246', { lados: 6 }); else if (i % 2 === 0 || i === n) B.caja('muro', .26, 1.5, .26, x, y + .45, z, '#f3ead6'); if (i < n) { const X = x + (x1 - x0) / n / 2, Z = z + (z1 - z0) / n / 2, l = L / n + .02, yb = alto(p, x + (x1 - x0) / n, z + (z1 - z0) / n) - y0, rz = Math.atan2(yb - y, l), Y = (y + yb) / 2; if (p.campo) for (const h of [.45, 1]) B.caja('liso', l, .1, .05, X, Y + h, Z, '#8a7152', { ry, rz }); else { B.caja('muro', l, 1.1, .16, X, Y + .2, Z, '#f3ead6', { ry, rz }); B.caja('losa', l, .07, .24, X, Y + .78, Z, '#d2cbbd', { ry, rz }); } } } };
    tramo(-w, d, -2, d); tramo(2, d, w, d); tramo(w, d, w, -d); tramo(w, -d, -w, -d); tramo(-w, -d, -w, d);
    const y = alto(p, 2.5, d) - y0; B.caja('liso', .1, 1.2, .1, 2.6, y + .6, d - .3, '#4d5158'); B.caja('liso', .36, .3, .24, 2.6, y + 1.25, d - .3, '#b8301c'); B.caja('liso', .26, .03, .01, 2.6, y + 1.28, d - .175, '#1b1b1d'); // el buzón
  }
  function suelo(p, f, B) {
    const y0 = E.get(p.id).y, m = [null, 'hierba', 'losa', 'arena'][f.suelo], paso = p.w > 40 ? 2 : 1; const cuadro = (x0, z0, x1, z1, mat, color, sube) => { const nx = Math.max(1, Math.round((x1 - x0) / paso)), nz = Math.max(1, Math.round((z1 - z0) / paso)), G = new T.PlaneGeometry(x1 - x0, z1 - z0, nx, nz).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2), P = G.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, alto(p, P.getX(i), P.getZ(i)) - y0 + sube); G.computeVertexNormals(); B.mete(mat, G, 0, 0, 0, { color }); };
    if (m) cuadro(-p.w / 2 + .1, -p.d / 2 + .1, p.w / 2 - .1, p.d / 2 - .1, m, m === 'hierba' ? '#b4c78f' : m === 'losa' ? '#d8cfc0' : '#efe4cf', .07); const H = planta(p, f.casa); if (H) cuadro(-.8, H.z + H.d / 2 + .9, .8, p.d / 2 - .1, 'losa', '#c2b9a8', .1);
  }
  function rehace(id) {
    const p = PARCELAS.find((q) => q.id === id), e = E.get(id), f = mia(id); for (const k of ['fijo', 'cosas', 'casa']) if (e[k]) { if (k === 'casa') for (const x of Object.values(e.casa)) tira(x); else tira(e[k]); e[k] = null; } if (e.cartel) e.cartel.visible = !f; if (!f) return;
    const B = creaMonton(); valla(p, B); suelo(p, f, B); e.fijo = B.cierra(op); e.g.add(e.fijo); const H = planta(p, f.casa); e.suelo = null;
    if (H) { let hi = -1e9, lo = 1e9; for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) { const h = alto(p, H.x + (i / 12 - .5) * H.w, H.z + (j / 12 - .5) * H.d); hi = Math.max(hi, h); lo = Math.min(lo, h); } e.suelo = hi + .14; e.casa = casa(f.casa, CASAS[f.casa], H, e.suelo - e.y, hi - lo + .5, op); for (const x of Object.values(e.casa)) e.g.add(x); }
    pueblaCosas(id); huecos(p, e, f); e.dentro = undefined;
  }
  /** Altura a la que se apoya una cosa: el suelo de la casa o el del terreno. */
  const apoya = (p, e, f, x, z) => { const H = planta(p, f.casa); return H && Math.abs(x - H.x) < H.w / 2 && Math.abs(z - H.z) < H.d / 2 ? e.suelo : alto(p, x, z) + .04; };
  /** Las obras grandes (piscinas, plazas, bancales) se nivelan con el punto más alto que pisan: si no, el césped asoma por una esquina. */
  const NIVELA = new Set(['piscina', 'piscinon', 'jacuzzi', 'fuente', 'bancal', 'plaza', 'cochera']), posa = (p, e, f, c) => { if (!NIVELA.has(c.t)) return apoya(p, e, f, c.x, c.z); const q = caja(c); let h = -1e9; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) h = Math.max(h, alto(p, q.x + q.w * i / 4, q.z + q.d * j / 4)); return h + .05; };
  function pueblaCosas(id) {
    const p = PARCELAS.find((q) => q.id === id), e = E.get(id), f = mia(id); if (e.cosas) tira(e.cosas); const B = creaMonton(), h = hora(), riego = f.cosas.some((c) => c.t === 'riego'); e.etapa = '';
    for (const c of f.cosas) { const k = crece(c, h, riego), q = k >= 1 ? 1 : Math.floor(k * 6) / 6; if (c.p) e.etapa += q.toFixed(2); cosa(B, c, posa(p, e, f, c) - e.y, { crece: q, on: enchufe === c || c === e.tele, noche }); } e.cosas = B.cierra(op); e.g.add(e.cosas); const n = f.cosas.map((c) => c.t + c.x + c.z).join() + f.suelo + f.casa; if (n !== e.firma) { e.firma = n; cambio?.(); }
  }
  /** ¿Aquí no crece hierba silvestre? Patio arreglado, casa, camino o algo encima. */
  function tapa(X, Z) { if (listo) for (const p of PARCELAS) { const f = mia(p.id); if (!f) continue; const [x, z] = aLocal(p, X, Z); if (Math.abs(x) > p.w / 2 || Math.abs(z) > p.d / 2) continue; const H = planta(p, f.casa); return !!f.suelo || (H && ((Math.abs(x - H.x) < H.w / 2 + .3 && Math.abs(z - H.z) < H.d / 2 + .3) || (Math.abs(x) < 1 && z > H.z))) || f.cosas.some((c) => { const q = caja(c); return Math.abs(x - q.x) < q.w / 2 + .1 && Math.abs(z - q.z) < q.d / 2 + .1; }); } return false; }
  // ---- con lo que se choca: rectángulos en las coordenadas de la parcela ----
  const PISABLE = new Set(['agua', 'coche']), LIBRES = new Set(['alfombra', 'bombillas', 'hoguera', 'bancal']);
  function huecos(p, e, f) {
    const L = [], w = p.w / 2, d = p.d / 2, m = (x, z, W, D) => L.push([x, z, W / 2, D / 2]); m(-(w + 2) / 2, d, w - 2, .2); m((w + 2) / 2, d, w - 2, .2); m(0, -d, p.w, .2); m(w, 0, .2, p.d); m(-w, 0, .2, p.d); const H = planta(p, f.casa);
    if (H) { const a = H.w / 2, b = H.d / 2, g2 = .22, z1 = H.z + b - .11; m((H.x - a + H.x - .55) / 2, z1, a - .55, g2); m((H.x + a + H.x + .55) / 2, z1, a - .55, g2); m(H.x, H.z - b + .11, H.w, g2); m(H.x - a + .11, H.z, g2, H.d); m(H.x + a - .11, H.z, g2, H.d); }
    for (const c of f.cosas) { const k = COSAS[c.t]; if (PISABLE.has(k[7]) || LIBRES.has(c.t)) continue; const q = caja(c); m(q.x, q.z, q.w - .16, q.d - .16); } e.L = L;
  }
  function empuja(p, e, o, r) {
    const [x, z] = aLocal(p, o.x, o.z); if (Math.abs(x) > p.w / 2 + 3 || Math.abs(z) > p.d / 2 + 3) return false; let X = x, Z = z, toca = false;
    for (const [cx, cz, a, b] of e.L) { const dx = X - cx, dz = Z - cz, nx = Math.max(-a, Math.min(a, dx)), nz = Math.max(-b, Math.min(b, dz)), l = Math.hypot(dx - nx, dz - nz); if (l >= r) continue; toca = true; if (l > 1e-4) { X += (dx - nx) / l * (r - l); Z += (dz - nz) / l * (r - l); } else if (a - Math.abs(dx) < b - Math.abs(dz)) X = cx + Math.sign(dx || 1) * (a + r); else Z = cz + Math.sign(dz || 1) * (b + r); }
    if (toca) [o.x, o.z] = alMundo(p, X, Z); return toca;
  }

  // ---- comprar y gestionar ----
  function cartel(p) {
    const e = E.get(p.id), G = e.cartel = new T.Group(), B = creaMonton(), y = alto(p, 0, p.d / 2 - .6) - e.y; for (const x of [-1.1, 1.1]) B.caja('liso', .1, 2.2, .1, x, y + 1.1, p.d / 2 - .6, '#6b4a30'); B.caja('liso', 2.6, 1.1, .06, 0, y + 1.75, p.d / 2 - .6, '#f4efe2'); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = x * p.w / 2, Z = z * p.d / 2; B.caja('liso', .08, 1, .08, X, alto(p, X, Z) - e.y + .4, Z, '#d8541f'); } G.add(B.cierra(op));
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 208; const x = cv.getContext('2d'); x.fillStyle = '#f4efe2'; x.fillRect(0, 0, 512, 208); x.fillStyle = '#b8301c'; x.fillRect(0, 0, 512, 66); x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '700 50px "Barlow Condensed","Arial Narrow",sans-serif'; x.fillText('SE VENDE', 256, 51); x.fillStyle = '#1b1b1d'; x.font = '700 58px "Barlow Condensed","Arial Narrow",sans-serif'; x.fillText(euros(p.precio), 256, 128); x.font = '500 34px "Barlow Condensed","Arial Narrow",sans-serif'; x.fillText(`${p.w * p.d} m² · nivel ${p.nivel}`, 256, 180);
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(2.5, 1.02), new T.MeshLambertMaterial({ map: t })); m.position.set(0, y + 1.75, p.d / 2 - .565); G.add(m); e.g.add(G);
  }
  function compra(p) {
    if (mia(p.id)) return true; const falta = prog.nivel < p.nivel ? `Hace falta nivel ${p.nivel}. Ahora tienes ${prog.nivel}.` : g.S.money < p.precio ? `Te faltan ${euros(p.precio - g.S.money)}.` : null; if (falta) { g.hint(falta, 3); return false; }
    g.S.money -= p.precio; g.updMoney(); prog.nx().fincas[p.id] = { casa: 0, suelo: 0, cosas: [] }; rehace(p.id); prog.da(PREMIOS.compra, 'terreno'); g.uiSnd('success'); g.banner('TERRENO COMPRADO', p.n + ' · ahora, a construir', 3); g.save(); return true;
  }
  function ficha(p) { const f = mia(p.id); if (f) return editor.abre(p); g.openDialog({ name: p.n, text: `${p.w * p.d} m² en ${p.calle}. Puedes construir la casa, hacer el patio, poner piscina, huerto, música y tus coches. Cuesta ${euros(p.precio)}${prog.nivel < p.nivel ? ` y hace falta nivel ${p.nivel} (tienes ${prog.nivel})` : ''}.`, opts: [...(prog.nivel >= p.nivel ? [[`Comprar por ${euros(p.precio)}`, () => { if (compra(p)) { g.closeDlg(); setTimeout(() => editor.abre(p), 900); } }]] : []), ['Ahora no', () => g.closeDlg()]] }); }

  // ---- música en casa ----
  const son = () => musica ??= Object.assign(new Audio(), { preload: 'none', volume: 0 });
  function pon(src, titulo, c, sigue) { const a = son(); a.src = src; a.onended = sigue || null; a.onerror = () => { if (enchufe) g.hint('Esa emisora no responde ahora mismo', 2.5); }; a.play().catch(() => { }); const antes = enchufe; enchufe = c; if (antes !== c) repinta(c); g.hint('Suena: ' + titulo, 2.6); }
  const repinta = (c) => { for (const [id] of E) if (mia(id)?.cosas.includes(c)) pueblaCosas(id); };
  function calla() { const c = enchufe; enchufe = null; musica?.pause(); if (c) repinta(c); }
  function lista(L, i, c) { const [f, n] = L[i % L.length]; pon(f, n, c, () => lista(L, i + 1, c)); }
  const CASCOS = { t: 'cascos' }, aparato = (c) => COSAS[c.t]?.[0] ?? 'Tus auriculares';
  function menuMusica(c) {
    const fuera = () => g.closeDlg(), pistas = PISTAS.map(([f, n]) => [`music/${f}.mp3`, n + ' · Tanner Helland']), mias = (g.miMusica || []).map((t) => [t.url, t.name]);
    const elige = (n, L) => g.openDialog({ name: n, text: 'Elige por dónde empezar. Luego sigue sola.', opts: [...L.map((q, i) => [q[1], () => { fuera(); lista(L, i, c); }]), ['Volver', () => menuMusica(c)]] });
    const online = () => { const R = g.emisoras || [], K = [...new Set(R.map((r) => r[0]))]; g.openDialog({ name: 'Radios en directo', text: 'Emisoras de verdad por internet. Gastan datos.', opts: [...K.map((k) => [k, () => g.openDialog({ name: k, text: 'En directo ahora.', opts: [...R.filter((r) => r[0] === k).map((r) => [r[1], () => { fuera(); pon(r[2], r[1], c); }]), ['Volver', online]] })]), ['Volver', () => menuMusica(c)]] }); };
    g.openDialog({ name: aparato(c), text: enchufe ? 'Está sonando. ¿Qué ponemos?' : '¿Qué ponemos?', opts: [['Música del juego', () => elige('Música del juego', pistas)], [`Mi música${mias.length ? ` (${mias.length})` : ''}`, () => mias.length ? elige('Mi música', mias) : g.dlgText(aparato(c), 'Todavía no has añadido canciones. Se añaden desde el móvil, en Radio: «Añadir mis canciones».')], ['Radios en directo', online], ...(enchufe ? [['Apagar', () => { fuera(); calla(); }]] : []), ['Nada', fuera]] });
  }

  // ---- hacer cosas ----
  function haz(p, c) {
    const f = mia(p.id), k = COSAS[c.t], q = k[7], u = g.player, [X, Z] = alMundo(p, c.x, c.z); if (q === 'musica') return menuMusica(c);
    if (q === 'dormir') return g.openDialog({ name: 'Tu cama', text: 'La casa es tuya. Nadie te va a despertar.', opts: [['Dormir hasta la mañana', () => duerme(.3)], ['Dormir hasta la noche', () => duerme(.86)], ['Todavía no', () => g.closeDlg()]] });
    if (q === 'sentar' || q === 'tumbar') { const e = E.get(p.id), y = apoya(p, e, f, c.x, c.z), [lx, lz] = aLocal(p, u.x, u.z), a = c.r * Math.PI / 2, lado = (v) => Math.sign(v) || 1, wx = Math.cos(a) * (lx - c.x) + Math.sin(a) * (lz - c.z) * -1; sent = { p, c, t: 0, de: [u.x, u.z], y: y + (q === 'tumbar' ? .02 : .06) }; let ox = 0, oz = /^(sof|sil|but)/.test(c.t) ? .28 : .05, yaw = -a; if (c.t === 'picnic') { ox = lado(wx) * .95; yaw = -a - lado(wx) * Math.PI / 2; } else if (c.t === 'terraza') { oz = lado(lz - c.z) * .62; yaw = -a + (oz > 0 ? Math.PI : 0); } else if (/^sofa/.test(c.t)) ox = Math.max(-.6, Math.min(.6, wx)); else if (q === 'tumbar') { ox = -.3; oz = -.05; } const s = Math.sin(-a), co = Math.cos(-a); [sent.x, sent.z] = alMundo(p, c.x + co * ox + s * oz, c.z - s * ox + co * oz); sent.yaw = p.yaw + yaw; u.vx = u.vz = 0; u.g.userData.seatHip = c.t === 'taburete' ? .74 : q === 'tumbar' ? .4 : .47; u.g.userData.accion = { n: 'SentadoHabla', bucle: true }; u.ocupado = true; return g.hint('Muévete para levantarte', 2); }
    if (q === 'comer') { if (g.S.money < 6) return g.hint('Ni para un chorizo te llega', 2); g.S.money -= 6; g.updMoney(); g.S.hp = Math.min(100, g.S.hp + 45); if (g.S.hunger !== undefined) g.S.hunger = 0; u.g.userData.accion = { n: 'Bebe', v: .9 }; g.uiSnd('pickup'); return g.hint(c.t === 'barbacoa' ? 'Chuletillas a la brasa. Se huelen desde la plaza.' : 'Un plato como los de tu madre. Casi.', 2.8); }
    if (q === 'tele') { const e = E.get(p.id); e.tele = e.tele === c ? null : c; pueblaCosas(p.id); if (e.tele) g.hint(NOTICIAS[Math.random() * NOTICIAS.length | 0], 4); return; }
    if (q === 'coche') { const L = Object.keys(g.S.cars); return g.openDialog({ name: k[0], text: L.length ? '¿Cuál te traigo?' : 'Todavía no tienes coches. Cómpralos en Talleres Pasa y Monta o apunta los robados en un garaje.', opts: [...L.map((id) => [g.S.cars[id].n, () => { g.closeDlg(); trae(id, p, c); }]), ['Cerrar', () => g.closeDlg()]] }); }
    if (q === 'taller') { const v = g.cars.filter((o) => o.nxF && !o.police && Math.hypot(o.x - X, o.z - Z) < 14).sort((a, b) => Math.hypot(a.x - X, a.z - Z) - Math.hypot(b.x - X, b.z - Z))[0]; return v ? taller.abre(v) : g.hint('Trae un coche cerca del banco', 2.4); }
    if (q === 'quedar') { lugares.pon({ id: 'micasa', n: 'tu casa', x: X, z: Z, giro: p.yaw, mira: [X + Math.sin(p.yaw) * 50, Z + Math.cos(p.yaw) * 50], sitios: [0, 1, 2, 3, 4].map((i) => { const a = i * 1.2566 + .3 + p.yaw - c.r * Math.PI / 2, x = X + Math.sin(a) * 1.7, z = Z + Math.cos(a) * 1.7; return { x, z, y: g.hgt(x, z) + .42, yaw: Math.atan2(X - x, Z - z) }; }) }); return g.openDialog({ name: 'La hoguera', text: '¿Avisas a los tuyos o te quedas un rato a solas?', opts: [['Llamar a los colegas', () => { g.closeDlg(); lugares.queda('micasa'); }], ['Sentarme', () => { g.closeDlg(); lugares.sienta(lugares.L.find((l) => l.id === 'micasa')); }], ['Nada', () => g.closeDlg()]] }); }
    if (q === 'cultivo') {
      const riego = f.cosas.some((o) => o.t === 'riego'), kr = crece(c, hora(), riego), C = CULTIVOS[c.p]; if (c.p && kr < 1) { const h = (1 - kr) * C.h * (riego ? .6 : 1); return g.hint(`${C.n}: al ${Math.floor(kr * 100)} %. Le ${h < 1.5 ? 'queda una hora' : `quedan ${Math.ceil(h)} horas`}.`, 2.6); }
      if (c.p) { if (C.item) { g.addItem(C.item, C.un); g.banner('COSECHA', `${C.un} de ${C.n.toLowerCase()} a la mochila`, 2.6); } else { g.S.money += C.da; g.updMoney(); g.banner('COSECHA', `${C.n}: +${euros(C.da)}`, 2.6); } g.uiSnd('success'); delete c.p; delete c.h; prog.da(PREMIOS.cosecha, 'cosecha'); return pueblaCosas(p.id); }
      const L = f.cosas.filter((o) => o.t === 'bancal' && !o.p); return g.openDialog({ name: 'Bancal', text: `¿Qué siembras?${riego ? ' Con el riego por goteo va casi el doble de rápido.' : ''}`, opts: [...Object.entries(CULTIVOS).flatMap(([id, q]) => [[`${q.n} · ${q.cuesta} € · ${Math.round(q.h * (riego ? .6 : 1))} h`, () => siembra(p, [c], id)], ...(L.length > 1 ? [[`${q.n} en los ${L.length} bancales · ${q.cuesta * L.length} €`, () => siembra(p, L, id)]] : [])]), ['Nada', () => g.closeDlg()]] });
    }
  }
  /** El juego solo cambia de día si el reloj salta más de medio día hacia atrás: el resto lo contamos aquí, para que el huerto no rejuvenezca. */
  function duerme(f) { const a = g.hora / 24; if (f < a && a - f <= .5) g.S.dayN = (g.S.dayN || 0) + 1; g.sleepTo(f); }
  function siembra(p, L, id) { const t = CULTIVOS[id].cuesta * L.length; if (g.S.money < t) return g.dlgText('Bancal', `Te faltan ${euros(t - g.S.money)}.`); g.S.money -= t; g.updMoney(); for (const c of L) { c.p = id; c.h = Math.round(hora() * 100) / 100; } g.closeDlg(); g.uiSnd('pickup'); pueblaCosas(p.id); g.save(); }
  function trae(id, p, c) { g.spawnOwned(id, p.x, p.z); const v = g.cars.find((o) => o.ownId === id); if (!v || v === g.player.car) return; [v.x, v.z] = alMundo(p, c.x, c.z); v.yaw = p.yaw - c.r * Math.PI / 2; v.vx = v.vz = 0; v.mode = 'parked'; g.placeCar(v); }
  function levanta() { if (!sent) return; const u = g.player; u.x = sent.de[0]; u.z = sent.de[1]; u.g.userData.seatHip = undefined; u.g.userData.accion = { n: 'Levantarse', v: 1.6 }; u.ocupado = false; u.dz = 0; sent = null; }

  // un solo punto de «pulsa E» que se va moviendo a lo que tienes más cerca
  const D = { x: 1e9, z: 1e9, r: 2, label: '', short: '', act() { cerca?.act(); } };
  function mira() {
    cerca = null; D.x = D.z = 1e9; const u = g.player; if (u.car || sent || g.S.inside || editor.on) return; let bd = 9;
    for (const p of PARCELAS) { const [x, z] = aLocal(p, u.x, u.z); if (Math.abs(x) > p.w / 2 + 4 || Math.abs(z) > p.d / 2 + 4) continue; const f = mia(p.id), prueba = (cx, cz, r, label, short, act) => { const d = Math.hypot(x - cx, z - cz); if (d < r && d / r < bd) { bd = d / r; cerca = { act }; [D.x, D.z] = alMundo(p, cx, cz); D.r = r + .1; D.label = label; D.short = short; } };
      if (!f) { prueba(0, p.d / 2 - .2, 3.4, 'Ver el terreno en venta', 'TERRENO', () => ficha(p)); continue; } prueba(2.6, p.d / 2 - .3, 1.9, 'Construir y decorar', 'OBRA', () => ficha(p));
      for (const c of f.cosas) { const A = ACCION[COSAS[c.t][7]]; if (!A) continue; const [w, d] = mide(c.t, c.r), q = COSAS[c.t][7]; let l = `${A[0]} ${{ m: 'el', f: 'la' }[/^(Mesa|Silla|Tumbona|Cama|Butaca|Tele|Pantalla|Cocina|Barbacoa|Torre|Cabina|Plaza|Cochera|Hoguera)/.test(COSAS[c.t][0]) ? 'f' : 'm']} ${COSAS[c.t][0].toLowerCase()}`; if (q === 'cultivo') l = c.p ? crece(c, hora(), f.cosas.some((o) => o.t === 'riego')) >= 1 ? 'Recoger ' + CULTIVOS[c.p].n.toLowerCase() : 'Mirar cómo van' : 'Sembrar'; prueba(c.x, c.z, Math.max(w, d) / 2 + (q === 'coche' ? .2 : .9), l, q === 'cultivo' && c.p ? 'RECOGER' : A[1], () => haz(p, c)); }
    }
  }

  function monta() {
    listo = true; firme0 = g.firme; const f1 = (x, z) => { for (const p of PARCELAS) { const f = mia(p.id); if (!f) continue; const [a, b] = aLocal(p, x, z); if (Math.abs(a) > p.w / 2 || Math.abs(b) > p.d / 2) continue; const e = E.get(p.id), H = planta(p, f.casa); if (H && Math.abs(a - H.x) < H.w / 2 && Math.abs(b - H.z) < H.d / 2 && e.suelo) return e.suelo + .02 - g.hgt(x, z); for (const c of f.cosas) if (COSAS[c.t][7] === 'agua' || NIVELA.has(c.t)) { const q = caja(c); if (COSAS[c.t][7] === 'agua' && Math.abs(a - q.x) < q.w / 2 - .4 && Math.abs(b - q.z) < q.d / 2 - .4) return posa(p, e, f, c) + (c.t === 'jacuzzi' ? -.1 : -.75) - g.hgt(x, z); if ((c.t === 'plaza' || c.t === 'cochera') && Math.abs(a - q.x) < q.w / 2 && Math.abs(b - q.z) < q.d / 2) return posa(p, e, f, c) + .05 - g.hgt(x, z); } return .06; } return firme0(x, z); }; f1.triangulos = firme0.triangulos; g.firme = f1;
    const F = prog.nx().fincas; for (const id of Object.keys(F)) { const f = limpia(F[id]); if (f && PARCELAS.some((p) => p.id === id)) F[id] = f; else delete F[id]; }
    for (const p of PARCELAS) { const G = new T.Group(); let y = 0; for (let i = 0; i < 9; i++) y += alto(p, ((i % 3) - 1) * p.w / 3, ((i / 3 | 0) - 1) * p.d / 3) / 9; G.position.set(p.x, y, p.z); G.rotation.y = p.yaw; g.scene.add(G); E.set(p.id, { g: G, y, L: [] }); cartel(p); rehace(p.id); }
    g.DOORS.push(D); const M = g.mapa; if (M?.img?.getContext) { const x = M.img.getContext('2d'); x.save(); x.textAlign = 'center'; x.font = '700 14px "Barlow Condensed",Arial,sans-serif'; for (const p of PARCELAS) { const X = (p.x - M.bounds.ox) * M.MS, Z = (p.z - M.bounds.oz) * M.MS; x.lineWidth = 4; x.strokeStyle = '#12161a'; x.strokeText(p.n, X, Z - 8); x.fillStyle = '#8ff0b0'; x.fillText(p.n, X, Z - 8); x.fillRect(X - 4, Z - 4, 8, 8); } x.restore(); }
  }
  const api = {
    E, mia, compra, ficha, rehace, pueblaCosas, apoya, posa, alMundo, aLocal, alto, trae, calla, cascos: () => menuMusica(CASCOS), haz, levanta, siembra, tapa, alCambiar(f) { cambio = f; }, usaEditor(e) { editor = e; }, get listo() { return listo; }, get sentado() { return sent; }, get dentro() { return dentro; }, get suena() { return enchufe; }, get cerca() { return cerca ? D : null; },
    /** Marca el sitio en el mapa. */
    ve(p) { g.routeTo({ x: p.x + Math.sin(p.yaw) * (p.d / 2 + 2), z: p.z + Math.cos(p.yaw) * (p.d / 2 + 2) }); g.hint(p.n + ', marcado en el mapa', 2.4); },
    resumen: (p) => { const f = mia(p.id); return f ? `${CASAS[f.casa].n} · ${f.cosas.length} cosas · vale ${euros(valor(p, f))}` : `${p.w * p.d} m² · ${euros(p.precio)} · nivel ${p.nivel}`; }, SUELOS,
    antes(dt, n) {
      if (!listo) { if (g.firme && lugares.listo) monta(); return; } if (!(dt > 0)) return; const u = g.player, c = u.car; const Mt = materiales(op); Mt.tiempo.value += dt; const nn = n > .45; Mt.cristal.emissive.setHex(nn ? 0xffb65c : 0); Mt.cristal.emissiveIntensity = nn ? .9 : 0; Mt.cristal.opacity = nn ? .75 : .42; let cambia = nn !== noche; noche = nn;
      if ((lento -= dt) <= 0) {
        lento = .15; mira(); const h = hora(); if (Math.abs(h - ultHora) > .3) { ultHora = h; for (const p of PARCELAS) { const f = mia(p.id), e = E.get(p.id); if (!f?.cosas.some((o) => o.p) || !e.g.visible) continue; const r = f.cosas.some((o) => o.t === 'riego'); let s = ''; for (const o of f.cosas) if (o.p) { const k = crece(o, h, r); s += (k >= 1 ? 1 : Math.floor(k * 6) / 6).toFixed(2); } if (s !== e.etapa) pueblaCosas(p.id); } }
        for (const p of PARCELAS) { const e = E.get(p.id), d = Math.hypot(p.x - u.x, p.z - u.z) - p.w / 2; e.g.visible = d < (op.directo ? 130 : 260) || editor.on; if (e.cosas) e.cosas.visible = d < (op.directo ? 45 : 110) || editor.on; if (d < 160 && mia(p.id) && !e.pedidos) { e.pedidos = true; cargaMuebles(op, () => pueblaCosas(p.id)); } if (cambia && mia(p.id)) pueblaCosas(p.id); }
      }
      dentro = null; for (const p of PARCELAS) { const e = E.get(p.id), f = mia(p.id); if (!f || !e.g.visible) continue; const o = c ?? u; if (!sent && !g.S.inside && !(c && c.isTruck)) { const x0 = o.x, z0 = o.z; if (empuja(p, e, o, c ? .95 : .3)) { if (c) { const l = Math.hypot(o.x - x0, o.z - z0); if (l > .02) { const nx = (o.x - x0) / l, nz = (o.z - z0) / l, v = c.vx * nx + c.vz * nz; if (v < 0) { c.vx -= v * 1.2 * nx; c.vz -= v * 1.2 * nz; } g.placeCar(c); u.x = c.x; u.z = c.z; } } } }
        const H = planta(p, f.casa); let d = false; if (H) { const [x, z] = aLocal(p, u.x, u.z); d = !c && Math.abs(x - H.x) < H.w / 2 + .1 && Math.abs(z - H.z) < H.d / 2 + .1; if (d) dentro = p; } const ver = d || (editor.on && editor.p === p); if (e.casa && e.dentro !== ver) { e.dentro = ver; e.casa.alto.visible = e.casa.techo.visible = !ver; e.casa.bajo.visible = ver; }
        if (!c && f.cosas.some((q) => COSAS[q.t][7] === 'agua')) { const [x, z] = aLocal(p, u.x, u.z), q = f.cosas.find((o) => COSAS[o.t][7] === 'agua' && Math.abs(x - o.x) < mide(o.t, o.r)[0] / 2 - .4 && Math.abs(z - o.z) < mide(o.t, o.r)[1] / 2 - .4); if (q && g.S.hp < 100) g.S.hp = Math.min(100, g.S.hp + dt * 4); }
      }
      if (sent) { sent.t += dt; u.x = sent.x; u.z = sent.z; u.yaw = sent.yaw; u.vx = u.vz = 0; u.dz = Math.max(0, sent.y - g.hgt(u.x, u.z) - (g.firme(u.x, u.z) || 0)); if (!u.g.userData.accion) u.g.userData.accion = { n: 'SentadoHabla', bucle: true }; if (g.S.hp < 100) g.S.hp = Math.min(100, g.S.hp + dt * 2); if (sent.t > .5 && (Math.hypot(g.inp.x, g.inp.y) > .3 || g.S.over > 0 || g.S.wanted > 0 || c)) levanta(); }
      if (enchufe) { let d = enchufe === CASCOS ? 0 : 1e9; for (const p of PARCELAS) if (mia(p.id)?.cosas.includes(enchufe)) { const [x, z] = alMundo(p, enchufe.x, enchufe.z); d = Math.hypot(x - u.x, z - u.z); } if (d === 1e9) calla(); else { const v = g.S.snd === false || g.S.inside ? 0 : Math.max(0, 1 - Math.max(0, d - 5) / 60) ** 1.6 * (c ? .5 : 1) * { radiocasete: .45, altavoz: .8, dj: .9, cascos: c ? 0 : .7 }[enchufe.t]; musica.volume += (v - musica.volume) * Math.min(1, dt * 5); if (d > 90 && !musica.paused) musica.pause(); else if (d < 80 && musica.paused && !musica.ended && !document.hidden) musica.play().catch(() => { }); } }
    },
    V,
  };
  return api;
}
