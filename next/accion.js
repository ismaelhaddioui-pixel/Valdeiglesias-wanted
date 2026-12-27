// Lo que se nota en el cuerpo: saltar y caer, pegar siempre con golpes de verdad, apuntar con las dos manos, que quien cae se desplome,
// que la policía dispare según las estrellas, que la gente huya de los tiros y que la vista se cierre poco a poco al perder vida.
const R = Math.random, BRAZOS = ['clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r', 'clavicle_l', 'upperarm_l', 'lowerarm_l', 'hand_l'];
/** Cuánto se cierra la vista con esta vida: nada por encima de 40 y, como mucho, los bordes (antes se ponía todo negro en las peleas). */
export const cierre = (hp) => hp >= 40 ? 0 : Math.min(.55, ((40 - Math.max(0, hp)) / 40) ** 1.35 * .55);
/** Con qué y con cuánta puntería tira un agente. null: todavía intenta detenerte a mano. */
export const tiraPoli = (estrellas, civil) => estrellas < 2 ? null : { p: Math.min(.5, .14 + estrellas * .07), k: estrellas >= 4 ? (civil ? 'fusil' : 'subfusil') : 'pistola' };

export function creaAccion(g, op, { arsenal, sonido, prog }) {
  const S = g.S, poses = new WeakMap(), caidos = new Set(), velo = document.createElement('div'), st = document.createElement('style');
  velo.id = 'nxVelo'; st.textContent = '#nxVelo{position:fixed;inset:0;pointer-events:none;z-index:0;opacity:0;background:radial-gradient(ellipse at center,#0000 calc(62% - var(--c,0)*52%),#1a0000d9 calc(100% - var(--c,0)*38%),#000 calc(128% - var(--c,0)*34%))}#nxNegro{position:fixed;inset:0;pointer-events:none;z-index:1;background:#000;opacity:0}body.lowhp #hurt{opacity:0!important;animation:none!important}'; document.head.append(st);
  const negro = document.createElement('div'); negro.id = 'nxNegro'; document.body.prepend(velo, negro);
  let salto = null, balas = S.ammo, apunta = 0, tiro = 9, visto = 0, corro = 0, late = 0, tP = 0, avisado = 0, k0 = -1, muerte = 0, tI = 3;
  const pon = (m, n, x) => { const u = m.userData; if (u.accion?.n !== n) u.accion = { n, t: 0, v: 1, ...x }; };
  /** Giros de los brazos en el instante t de una animación (se leen una vez por esqueleto). */
  function brazos(k, n, t) {
    let c = poses.get(k.clips); if (!c) poses.set(k.clips, c = {}); const L = c[n] ??= BRAZOS.map((h) => { const tr = k.clips[n]?.tracks.find((q) => q.name === h + '.quaternion'); return tr && [h, tr.createInterpolant()]; }).filter(Boolean);
    for (const [h, i] of L) { const b = k.bones[h]; if (b) b.quaternion.fromArray(i.evaluate(t)); }
  }
  function encara(m, t) { const k = m.userData.sk; if (!k?.on || !k.clips?.Apunta) return; if (t < k.clips.Dispara.duration) brazos(k, 'Dispara', t); else brazos(k, 'Apunta', 0); }
  function salta() {
    const p = g.player, u = p.g.userData; if (p.car || p.ocupado || S.inside && !p.air || S.over > 0) { if (salto) { salto = null; if (u.accion?.salto) u.accion = null; } return; }
    const vy = p.vy || 0, alto = p.y - Math.max(g.groundAt(p.x, p.z, p.y), g.roofAt?.(p.x, p.z, p.y) ?? -1e9);
    if (!salto && vy > 3 && alto > .02) { salto = { alto: 0 }; u.accion = { n: 'SaltoSale', t: .1, v: 1.7, queda: true, salto: 1 }; }
    else if (!salto && alto > 1.6 && vy < -3 && !u.accion) { salto = { alto }; }
    if (!salto) return; salto.alto = Math.max(salto.alto, alto);
    if (alto > .35 && vy < 4 && u.accion?.n !== 'SaltoAire' && !p.cl) u.accion = { n: 'SaltoAire', t: 0, v: 1, bucle: true, salto: 1 };
    if (alto < .3 && vy <= .01) { const corre = Math.hypot(p.vx, p.vz) > 2.5; if (!u.accion || u.accion.salto) u.accion = salto.alto > 4 ? { n: 'Rodar', t: 0, v: 1.5, salto: 1 } : corre ? null : { n: 'SaltoCae', t: .05, v: 1.9, a: .75, salto: 1 }; salto = null; sonido.golpe?.(); }
  }
  /** Quien cae se desploma en vez de volcarse como una tabla. */
  function desploma() {
    for (const L of [g.brawlers, g.peds]) for (const b of L) {
      const m = b.g, k = m.userData.sk; if (b.st === 'down') { if (k?.on && k.clips?.Muere && !m.userData.muerto) { if (!caidos.has(m)) { caidos.add(m); m.userData.accion = { n: 'Muere', t: .12, v: 1.5, queda: true }; } m.rotation.x = 0; m.position.y -= .12; } }
      else if (caidos.has(m)) { caidos.delete(m); m.userData.accion = b.g.visible ? { n: 'Levanta', t: 0, v: 1.8 } : null; m.rotation.x = 0; }
    }
  }
  function policia(dt) {
    if ((tP -= dt) > 0) return; tP = .3; const q = S.wanted | 0, p = g.player; if (q !== k0) { if (q >= 2 && k0 < 2 && performance.now() - avisado > 40000) { avisado = performance.now(); g.hint('¡La policía va armada! Cúbrete, huye o responde', 2.6); } k0 = q; }
    for (const b of g.brawlers) if (b.cop && !b.mission && !b.muerto) { const t = tiraPoli(q, b.gc); if (!t) { if (b.tira?.poli) { b.tira = null; if (b.arma) b.arma.visible = false; } continue; } if (b.tira?.k !== t.k) { if (b.arma) b.arma.removeFromParent(); arsenal.arma([b], t.p, t.k); b.tira.poli = 1; b.tira.cd = 1.2 + R(); } else { b.tira.p = t.p; if (b.arma) b.arma.visible = true; } }
    if (q >= 3 && !S.inside && !g.uiOpen() && !g.cine && S.over <= 0) for (const c of g.cars) if (c.police && c.mode !== 'parked' && c.hp > 0 && c !== p.car) { const d = Math.hypot(c.x - p.x, c.z - p.z); c.nxT = (c.nxT ?? 2) - .3; if (d < 42 && d > 5 && c.nxT <= 0) { c.nxT = 1.1 + R() * 1.6; arsenal.enemigo({ x: c.x, y: c.mesh.position.y + 1.2, z: c.z }, .1 + q * .05, 5); } }
  }
  /** Sale corriendo por la acera, siempre alejándose. */
  function corre(o) { const s = o.seg, p = g.player; o.miedo = 5 + R() * 4; o.mira = 0; if (o.g.userData.accion?.mira) o.g.userData.accion = null; if (!s) return; const k = o.fromA ? 1 : -1; if ((o.x - p.x) * s.dx * k + (o.z - p.z) * s.dz * k < 0) { o.fromA = !o.fromA; o.t = s.len - o.t; o.side = -o.side; } }
  /** Una pelea en plena calle: unos se van y otros se paran a mirar o a grabarla. */
  function corrillo() { const p = g.player, t = performance.now(); if (t - corro < 1500) return; corro = t; for (const o of g.peds) { const d = Math.hypot(o.x - p.x, o.z - p.z); if (o.st === 'down' || d > 20 || d < 2.4 || o.miedo > 0 || o.mira > 0) continue; if (d < 6 || R() < .4) corre(o); else { o.mira = 4 + R() * 4; o.g.userData.accion = { n: ['Telefono', 'Brazos', 'No'][R() * 3 | 0], bucle: true, t: R(), v: 1, mira: 1 }; } } }
  function susto() { // un tiro: la calle se vacía
    const p = g.player, t = performance.now(); if (t - visto < 500) return; visto = t; let n = 0;
    for (const o of g.peds) if (o.st !== 'down' && Math.hypot(o.x - p.x, o.z - p.z) < 34) { corre(o); if (n++ < 1 && R() < .4) g.hint(['¡Un tiro!', '¡Al suelo!', '¡Que está loco!', '¡Llamad a la Guardia Civil!'][R() * 4 | 0], 1.6); }
  }
  return {
    corrillo, corre, get negro() { return muerte; }, get apuntando() { return apunta > 0; }, encara,
    antes(dt) {
      if (!(dt > 0)) return; const p = g.player, A = g.WEAP[S.eq], u = p.g.userData, gun = !!A?.gun && !p.car && !p.ocupado && S.over <= 0;
      salta(); desploma(); policia(dt);
      if ((tI -= dt) <= 0) { tI = 2; const n = prog.nx(); if (!n.arma && !g.cine && !S.inside && !S.mission && S.over <= 0) { n.arma = 1; if (!S.weap.pistola) { arsenal.da('pistola', 60); g.banner('PISTOLA Y 60 BALAS', 'Toca el dibujo del arma para cambiar a los puños', 3.6); } } }
      if (S.ammo < balas) { tiro = 0; apunta = 2.6; susto(); } balas = S.ammo; tiro += dt; apunta -= dt;
      if (gun && (apunta > 0 || window.__next?.vista?.apunta) && !salto && !u.accion) encara(p.g, tiro);
      for (const b of g.brawlers) if (b.tira && b.st === 'fight' && b.g.visible && !b.g.userData.accion) { const d = Math.hypot(b.x - p.x, b.z - p.z); b.nxT = b.punchT > .2 ? 0 : (b.nxT ?? 9) + dt; if (d < 40) encara(b.g, b.nxT); }
      for (const o of g.peds) if (o.g.userData.accion?.mira && !(o.mira > 0)) o.g.userData.accion = null;
      // la vista
      const c = S.over > 0 && S.hp <= 0 ? 1 : cierre(S.hp), v = c && c > .45 ? .06 * Math.sin(performance.now() / 1000 * (4 + c * 5)) : 0; velo.style.opacity = c ? Math.min(.7, .2 + c * .8) : 0; velo.style.setProperty('--c', (c + v).toFixed(3));
      muerte = S.over > 0 && S.hp <= 0 ? Math.min(1, muerte + dt * .42) : Math.max(0, muerte - dt * 1.4); negro.style.opacity = muerte; if (S.over > 0 && S.hp <= 0 && !p.car) pon(p.g, 'Muere', { v: 1.1, queda: true }); else if (u.accion?.n === 'Muere') u.accion = null;
      if (S.hp < 35 && S.hp > 0 && (late -= dt) <= 0) { late = .55 + S.hp / 60; sonido.latido?.(1 - S.hp / 45); }
    },
  };
}
