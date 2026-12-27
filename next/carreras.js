// Carreras ilegales por las calles de verdad, contra tres coches tuneados. Se gana dinero para el taller.
const T = window.THREE, CLAVE = 'vw_next_carreras';
export const CIRCUITOS = [
  { id: 'casco', n: 'Vuelta al casco', por: ['toros', 'castillo', 'cristo', 'conchas'], premio: 700, vmax: 21, rival: 'La Trini' },
  { id: 'ermitas', n: 'Las tres ermitas', por: ['ecce', 'sangre', 'supeco', 'cristo'], premio: 1300, vmax: 26, rival: 'El Nano' },
  { id: 'pantanos', n: 'Carretera de los Pantanos', por: ['supeco', 'pelayos'], premio: 2600, vmax: 37, rival: 'La Sombra', ida: true },
  { id: 'ferro', n: 'Sprint de la Estación', desde: 'estacion', por: ['piscina', 'cristo'], premio: 900, vmax: 27, rival: 'Raíles' },
  { id: 'bajada', n: 'Bajada de la Sangre', desde: 'sangre', por: ['conchas', 'castillo'], premio: 1100, vmax: 28, rival: 'La Trini', ida: true },
  { id: 'poligono', n: 'Noche en el Supeco', desde: 'supeco', por: ['valder', 'toros'], premio: 1900, vmax: 33, rival: 'El Nano' },
];
/** Un circuito por su nombre corto, o una carrera libre de un sitio a otro: 'castillo>estacion'. */
export function circuitoDe(id, nombre = (k) => k) { const c = CIRCUITOS.find((q) => q.id === id); if (c) return c; const m = /^([a-z]{2,12})>([a-z]{2,12})$/.exec(id ?? ''); return m && m[1] !== m[2] ? { id, n: `${nombre(m[1])} → ${nombre(m[2])}`, desde: m[1], por: [m[2]], premio: 600, vmax: 31, rival: 'El Nano', ida: true } : null; }
/** Suaviza una ruta de puntos y la deja con uno cada `paso` metros: [{x,z,s,yaw,v}], con la velocidad que admite cada curva. */
export function traza(puntos, vmax, paso = 4, lateral = 7) {
  let P = puntos.filter((p, i) => !i || Math.hypot(p.x - puntos[i - 1].x, p.z - puntos[i - 1].z) > .5);
  for (let k = 0; k < 2; k++) { const Q = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z), m = Math.min(.25, 5 / l); Q.push({ x: a.x + (b.x - a.x) * m, z: a.z + (b.z - a.z) * m }, { x: b.x + (a.x - b.x) * m, z: b.z + (a.z - b.z) * m }); } Q.push(P[P.length - 1]); P = Q; }
  const R = []; let queda = 0, s = 0; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z); while (queda <= l) { const k = l ? queda / l : 0; R.push({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, s, yaw: Math.atan2(b.x - a.x, b.z - a.z), v: vmax }); s += paso; queda += paso; } queda -= l; }
  const dif = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  for (let i = 0; i < R.length; i++) { const a = R[Math.max(0, i - 2)], b = R[Math.min(R.length - 1, i + 2)], c = dif(a.yaw, b.yaw) / (4 * paso); R[i].v = Math.max(5, Math.min(vmax, Math.sqrt(lateral / Math.max(1e-4, c)))); }
  for (let i = R.length - 2; i >= 0; i--) R[i].v = Math.min(R[i].v, Math.sqrt(R[i + 1].v ** 2 + 2 * 7 * paso)); return R; // frenar a tiempo
}

export function creaCarreras(g, op, flota) {
  const D = { on: false, hechas: {} }; try { D.hechas = JSON.parse(localStorage.getItem(CLAVE) || '{}') || {}; } catch { /* sin guardado */ }
  const H = document.createElement('div'); H.id = 'nxCa'; H.innerHTML = '<b></b><span></span>'; document.body.append(H); const cuenta = document.createElement('div'); cuenta.id = 'nxCu'; document.body.append(cuenta);
  let listo = false, R = null, flechas = null, ofrecida = 0, nombre = (k) => k; const B = new Map(), punto = (k) => g.POI[k] ?? window.__next?.lugares?.L.find((l) => l.id === k), circuito = (id) => { const c = circuitoDe(id, nombre); return c && [c.desde ?? 'damaso', ...c.por].every(punto) ? c : null; }; const m4 = new T.Matrix4(), eje = new T.Vector3(0, 1, 0), q4 = new T.Quaternion(), v3 = new T.Vector3(), uno = new T.Vector3(1, 1, 1);
  const base = (k = 'damaso') => { if (!B.has(k)) { const s = sitio(k); if (!s) return null; B.set(k, s); } return B.get(k); }, sitio = (k) => { const p = punto(k) ?? (k === 'damaso' ? g.POI.toros : null); if (!p) return null; const r = g.nearSeg(p.x, p.z, 90, (s) => s.drive && s.len > 24); return r && { x: r.s.ax + r.s.dx * r.s.len / 2, z: r.s.az + r.s.dz * r.s.len / 2, yaw: Math.atan2(r.s.dx, r.s.dz) }; };
  function menu(k = 'damaso') {
    ofrecida = 6; g.openDialog({ name: 'El Nano', text: 'Aquí se corre sin dorsal y sin seguro. El primero se lleva el bote. ¿Te apuntas?', opts: [...CIRCUITOS.filter((c) => (c.desde ?? 'damaso') === k).map((c) => [`${c.n} · ${c.premio} €${D.hechas[c.id] ? ' · mejor ' + D.hechas[c.id].toFixed(1) + ' s' : ''}`, () => { g.closeDlg(); sal(c.id); }]), ['Hoy no', () => g.closeDlg()]] });
  }
  /** Plano que rodea un coche. En cuesta, la cámara va por encima del suelo que tiene debajo, y se busca un lado sin casas ni muros. */
  function toma(c, a0, a1, dur, quien, dice) {
    const R0 = 5.4, sitio = (a) => ({ x: c.x + Math.sin(a) * R0, z: c.z + Math.cos(a) * R0 }), libre = (a) => [.45, .75, 1].every((k) => { const x = c.x + Math.sin(a) * R0 * k, z = c.z + Math.cos(a) * R0 * k, q = { x, z }; g.collideCircle(q, .4, 0); return Math.hypot(q.x - x, q.z - z) < .05; });
    const y = g.hgt(c.x, c.z); let giro = 0; for (const k of [0, Math.PI, -.8, .8, Math.PI - .8, Math.PI + .8]) if ([a0, (a0 + a1) / 2, a1].every((a) => libre(c.yaw + k + a))) { giro = k; break; }
    const S = g.orbitShot({ x: c.x, z: c.z, y: y - .9 }, R0, 0, c.yaw + giro + a0, c.yaw + giro + a1, dur, quien, dice), alto = (a) => { const q = sitio(a); return Math.max(y + 1.15, g.hgt(q.x, q.z) + 1.25); }; // la acera queda unos 0,4 m por encima
    S.p0.y = alto(c.yaw + giro + a0); S.p1.y = Math.max(alto(c.yaw + giro + a1), alto(c.yaw + giro + (a0 + a1) / 2)); return S;
  }
  function sal(id, am = null) {
    const C = circuito(id), b0 = C && base(C.desde); if (D.on || !b0) return false; if (am && !g.player.car?.nxF) conCoche(); const pc = g.player.car; if (!pc?.nxF) return false; const pts = []; let a = b0; for (const k of [...C.por, ...(C.ida ? [] : ['fin'])]) { const b = k === 'fin' ? b0 : punto(k); if (!b) continue; const r = g.findRoute(a.x, a.z, b.x, b.z); if (r) { pts.push(...r); a = r[r.length - 1]; } } const L = traza(pts, C.vmax); if (L.length < 40) return false;
    const mods = [{ pint: '#1b1b1d', vin: 6, vcol: '#e0218a', llanta: '#e0218a', aler: 3, alto: 1, neon: '#e0218a', kit: 2 }, { pint: '#ffb400', vin: 1, vcol: '#1b1b1d', llanta: '#1b1b1d', aler: 2, alto: 1, kit: 1 }, { pint: '#e6e6e1', vin: 2, vcol: '#1469d6', llanta: '#1469d6', aler: 4, alto: 2, neon: '#1469d6', kit: 1 }], modelos = C.id === 'casco' ? ['ace', 'asti', 'milano'] : C.id === 'ermitas' ? ['sigil', 'kiri86', 'asti'] : ['libeccio', 'sigil', 'roadster'];
    const pon = (c, s, lado) => { const p = en(s), f0 = Math.sin(p.yaw), f1 = Math.cos(p.yaw); c.x = p.x + f1 * lado; c.z = p.z - f0 * lado; c.yaw = p.yaw; }; D.L = L;
    for (const c of [...g.cars]) if (c !== pc && !c.keep && !c.mine && Math.hypot(c.x - L[0].x, c.z - L[0].z) < 45) g.removeCar(c);
    const riv = (am ? [] : modelos).map((n, i) => { const c = g.makeCar('civil'); c.nxQ = [n, mods[i].pint]; c.mods = { nx: mods[i] }; c.keep = true; c.mode = 'nx'; c.driver = true; c.s = 22 - i * 7; c.lado = i % 2 ? 1.5 : -1.5; c.lado0 = c.lado; c.fuerza = 1 - i * .035; c.vel = 0; pon(c, c.s, c.lado); g.placeCar(c); return c; });
    if (am) pon(pc, 30 - (am.puesto >> 1) * 6.5, am.puesto % 2 ? -1.5 : 1.5); else pon(pc, 2, 1.5); pc.vx = pc.vz = 0; pc.nitroQ = 1; g.placeCar(pc); g.player.x = pc.x; g.player.z = pc.z; R = { C, L, riv, am, s: 2, t: 0, cta: am ? 1e3 : 3.6, fuera: 0, fin: false }; D.on = true; H.classList.add('on');
    if (!flechas) { const F = new T.Shape(); F.moveTo(-1, -.5); F.lineTo(0, .5); F.lineTo(1, -.5); F.lineTo(1, -1); F.lineTo(0, 0); F.lineTo(-1, -1); flechas = new T.InstancedMesh(new T.ShapeGeometry(F).rotateX(-Math.PI / 2).rotateY(Math.PI), new T.MeshBasicMaterial({ side: T.DoubleSide, color: '#ff5a2b', transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 14); flechas.frustumCulled = false; g.scene.add(flechas); } flechas.visible = true; if (am) { g.banner('CARRERA', C.n + ' · espera la salida', 3); return true; }
    g.playCine([toma(riv[0], .5, 1.5, 3, C.rival, 'Bonito coche. Lástima que hoy vaya a ver mi matrícula todo el rato.'), toma(pc, -.6, .5, 2.6, 'Tú', 'Nos vemos en la meta.')], () => {}); return true;
  }
  const en = (s) => { const L = D.L, i = Math.max(0, Math.min(L.length - 2, Math.floor(s / 4))), k = Math.max(0, Math.min(1, s / 4 - i)), a = L[i], b = L[i + 1]; return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, yaw: a.yaw + Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)) * k, v: a.v }; };
  function acaba(pos) {
    if (!D.on) return; const { C, riv, t } = R; D.on = false; H.classList.remove('on'); cuenta.textContent = ''; flechas.visible = false; for (const c of riv) if (g.cars.includes(c)) { c.keep = false; if (Math.hypot(c.x - g.player.x, c.z - g.player.z) > 30 || !pos) g.removeCar(c); else { c.mode = 'free'; c.keep = false; } }
    if (R.am) { R.am.fin(pos ? t : 9999, R.s); if (pos) { g.S.money += 150; g.updMoney(); g.uiSnd('success'); g.banner('META', `${t.toFixed(1)} s · esperando a los demás`, 3); } else g.banner('CARRERA PERDIDA', 'Te has ido de la carrera', 2.5); return; } window.__next?.prog?.da(...[[0, ''], [140, 'victoria'], [70, 'podio'], [70, 'podio'], [35, 'carrera']][pos]);
    if (!pos) g.banner('CARRERA PERDIDA', 'Te has ido de la carrera', 2.5); else { const pre = Math.round(C.premio * [0, 1, .4, .15, 0][pos]); g.S.money += pre; g.updMoney(); g.save(); if (pos === 1) { D.hechas[C.id] = Math.min(D.hechas[C.id] ?? 1e9, t); try { localStorage.setItem(CLAVE, JSON.stringify(D.hechas)); } catch { /* modo privado */ } } g.uiSnd(pos === 1 ? 'success' : 'fail'); g.banner(pos === 1 ? '¡HAS GANADO!' : `${pos}.º PUESTO`, `${t.toFixed(1)} s · ${pre ? '+' + pre + ' €' : 'Sin premio'}`, 4); } R = null; ofrecida = 12;
  }
  function conCoche() { const p = g.player; if (p.car && !p.car.nxF) return; const id = Object.keys(g.S.cars).find((k) => g.CARSHOP.some((q) => q.id === k && q.nx)); if (id) { g.spawnOwned(id, p.x, p.z); const c = g.cars.find((o) => o.ownId === id); if (c) { g.montar?.(c); if (p.car !== c) { p.car = c; } } } if (!p.car) flota.saca('padel', '#b8140f'); window.__next?.flota?.vistela?.(p.car); }
  return Object.defineProperties(D, Object.getOwnPropertyDescriptors({
    sal, menu, acaba, circuito, base, llama(f) { nombre = f; }, get estado() { return R && { s: R.s, largo: R.L.length * 4, riv: R.riv.map((c) => c.s), t: R.t, cta: R.cta }; },
    /** Lleva al punto de salida, con coche (panel de Next). */
    ve(k) { const b = base(k); if (!b) return false; let c = g.player.car; if (!c?.nxF) c = flota.saca('sigil', '#1469d6'); if (!c) return false; c.x = b.x; c.z = b.z; c.yaw = b.yaw; c.vx = c.vz = 0; g.placeCar(c); g.player.x = c.x; g.player.z = c.z; ofrecida = .3; return true; },
    antes(dt) {
      const p = g.player, pc = p.car; if (!listo && (g.POI.damaso || g.POI.toros)) { listo = true; for (const k of new Set(CIRCUITOS.map((c) => c.desde ?? 'damaso'))) { const b = base(k); if (!b) continue; const m = b.marca = new T.Mesh(new T.TorusGeometry(3.2, .1, 6, 48).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: '#ff5a2b' })); m.position.set(b.x, g.hgt(b.x, b.z) + .15, b.z); g.scene.add(m); } }
      if (!D.on) { ofrecida -= dt; for (const [k, b] of B) { if (b.marca) b.marca.visible = !g.S.mission && Math.hypot(p.x - b.x, p.z - b.z) < 400; if (b.marca && pc?.nxF && ofrecida <= 0 && !g.S.mission && !g.S.inside && !(g.S.wanted > 0) && !g.uiOpen() && Math.hypot(p.x - b.x, p.z - b.z) < 4.5 && Math.hypot(pc.vx, pc.vz) < 2.5) menu(k); } return; }
      if (g.cine || !dt) return; const { L, riv } = R, fin = (L.length - 3) * 4; if (g.S.over > 0 || !pc) { if ((R.fuera += dt) > (g.S.over > 0 ? 0 : 8)) return acaba(0); } else R.fuera = Math.max(0, R.fuera - dt);
      if (R.cta > 0) { if (R.am) R.cta = Math.max(.0001, R.am.falta() + .6); R.cta -= dt; if (pc) { pc.vx = pc.vz = 0; } const n = Math.ceil(R.cta - .6), txt = n > 9 ? `Salida en ${n}` : n > 0 ? String(n) : '¡YA!'; cuenta.classList.toggle('largo', n > 9); if (cuenta.textContent !== txt) { cuenta.textContent = txt; g.uiSnd(n > 0 ? 'pickup' : 'success'); } if (R.cta <= 0) { cuenta.textContent = ''; } if (R.cta > .6) { for (const c of riv) { c.vx = c.vz = 0; } return; } }
      R.t = R.am ? Math.max(0, -R.am.falta()) : R.t + dt; /* con amigos, reloj de verdad: en un móvil lento los fotogramas corren menos */ let mejor = R.s, bd = 24; for (let s = Math.max(0, R.s - 12); s < R.s + 60; s += 4) { const q = en(s), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; mejor = s; } } R.s = Math.max(R.s, mejor);
      for (const c of riv) {
        if (c.hp <= 0 || !g.cars.includes(c)) { c.s = c.s ?? 0; continue; } const q = en(c.s), goma = 1 + Math.max(-.14, Math.min(.2, (R.s - c.s) / 260)), v = Math.min(q.v, en(c.s + c.vel * .6).v) * c.fuerza * goma; c.vel += Math.max(-12 * dt, Math.min((5.6 - 2.6 * Math.min(1, c.vel / 40)) * dt, v - c.vel)); if (c.golpe > 0) { c.golpe -= dt; c.vel *= Math.exp(-dt * 1.5); }
        if (c.s < fin + 40) c.s += c.vel * dt; else c.vel = 0; let quiere = c.lado0; if (pc && Math.abs(R.s - c.s) < 9) { const f0 = Math.sin(q.yaw), f1 = Math.cos(q.yaw), l = (p.x - q.x) * f1 - (p.z - q.z) * f0; if (Math.abs(l - c.lado) < 2.1) quiere = l > 0 ? -2 : 2; if (Math.hypot(p.x - c.x, p.z - c.z) < 2.6) c.golpe = .5; } for (const o of riv) if (o !== c && Math.abs(o.s - c.s) < 7 && Math.abs(o.lado - c.lado) < 1.8) quiere = c.lado > o.lado ? 1.9 : -1.9; c.lado += Math.max(-1.6 * dt, Math.min(1.6 * dt, quiere - c.lado));
        const n = en(c.s), f0 = Math.sin(n.yaw), f1 = Math.cos(n.yaw); c.x = n.x + f1 * c.lado; c.z = n.z - f0 * c.lado; const y0 = c.yaw; c.yaw += Math.atan2(Math.sin(n.yaw - c.yaw), Math.cos(n.yaw - c.yaw)) * (1 - Math.exp(-dt * 7)); c.steer = Math.max(-.5, Math.min(.5, (c.yaw - y0) / Math.max(dt, .001) * 2.6 / Math.max(4, c.vel))); c.vx = Math.sin(c.yaw) * c.vel; c.vz = Math.cos(c.yaw) * c.vel; g.placeCar(c, dt);
      }
      const pos = 1 + (R.am ? R.am.amigos().filter((c) => c.s > R.s || c.fin).length : riv.filter((c) => c.s > R.s).length); H.firstChild.textContent = `${pos}.º`; H.lastChild.textContent = `${Math.min(100, Math.round(R.s / fin * 100))} % · ${R.t.toFixed(0)} s`;
      flechas.position.set(p.x, 0, p.z); flechas.visible = true;
      for (let i = 0; i < 14; i++) { const s = (Math.floor(R.s / 12) + 1 + i) * 12, q = en(Math.min(s, fin)); q4.setFromAxisAngle(eje, q.yaw); m4.compose(v3.set(q.x - p.x, Math.max(g.hgt(q.x, q.z), g.hgt(q.x + 1, q.z), g.hgt(q.x - 1, q.z), g.hgt(q.x, q.z + 1), g.hgt(q.x, q.z - 1)) + .3, q.z - p.z), q4, uno); flechas.setMatrixAt(i, m4); } flechas.instanceMatrix.needsUpdate = true;
      if (R.s >= fin) acaba(R.meta ?? pos);
    },
  }));
}
