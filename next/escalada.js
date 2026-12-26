// Escalar la pared: hacia delante se sube, el aguante se gasta y se recupera en las repisas. Si se acaba, caes (con paracaídas si hay altura).
export function creaEscalada(g, op, aereo) {
  let e = null; const caja = document.createElement('div'); caja.id = 'nxAg'; caja.innerHTML = '<b>Aguante</b><i><u></u></i><span></span>'; const st = document.createElement('style'); st.textContent = '#nxAg{display:none;position:fixed;left:50%;bottom:19%;transform:translateX(-50%);z-index:9;color:#fff;font:700 18px/1.2 "Barlow Condensed","Arial Narrow",sans-serif;text-shadow:0 1px 3px #000;text-align:center}#nxAg i{display:block;width:210px;height:10px;margin:4px 0;border-radius:5px;background:#0008;overflow:hidden}#nxAg u{display:block;height:100%;background:#ffd23f;transform-origin:0 0}'; document.head.append(st); document.body.append(caja);
  const fin = (cae) => { const p = g.player; caja.style.display = 'none'; p.ocupado = false; p.g.userData.accion = null; if (cae) { aereo.paracas(); g.hint('¡Sin fuerzas!', 1.6); g.uiSnd('fail'); } const q = e; e = null; q.al?.(!cae); };
  return {
    get activa() { return !!e; }, get alto() { return e ? e.y : 0; },
    empieza(k, al) { if (e || g.player.car) return; e = { k, y: .3, x: 0, ag: 1, t0: performance.now(), al }; caja.style.display = 'block'; g.player.ocupado = true; g.player.vx = g.player.vz = 0; g.hint('Adelante para subir, descansa en las repisas', 4); },
    antes(dt) {
      if (!e || !(dt > 0)) return; const p = g.player, sube = g.uiOpen() ? 0 : g.inp.y, corre = g.inp.run; const cerca = e.y - Math.round(e.y / 8) * 8, rep = e.y > 4 && Math.abs(cerca) < .45; e.y = Math.max(.2, e.y + sube * (corre ? 2.3 : 1.35) * dt); e.x += ((sube ? Math.sin(e.y * 1.2) * .7 : e.x) - e.x) * Math.min(1, dt * 2);
      e.ag = Math.min(1, Math.max(0, e.ag + (rep && !sube ? .45 : sube ? (corre ? -.15 : -.072) : -.022) * dt)); caja.querySelector('u').style.transform = `scaleX(${e.ag})`; caja.querySelector('u').style.background = e.ag < .3 ? '#ff5a3c' : '#ffd23f'; caja.lastChild.textContent = rep && !sube ? 'Repisa: respira' : Math.round(Math.min(34, e.y)) + ' de 34 m';
      const [X, Z] = e.k.W(e.x, 1.15); p.x = X; p.z = Z; p.y = e.k.Y0 + e.y; p.vy = 0; const G = p.g; G.visible = true; G.position.set(X, p.y, Z); G.rotation.y = e.k.ang + Math.PI; p.yaw = G.rotation.y; if (!G.userData.accion || G.userData.accion.n !== 'Sprint') G.userData.accion = { n: 'Sprint', bucle: true, t: 0, v: 0 }; G.userData.accion.v = sube ? (corre ? .55 : .32) : 0;
      if (e.y >= 33.7) { const [a, b] = e.k.W(0, -2.2); p.x = a; p.z = b; p.y = e.k.Y0 + 34; const s = (performance.now() - e.t0) / 1000; g.banner('¡CIMA!', `${s.toFixed(0)} segundos · salta al vacío y se abre el paracaídas`, 4); g.uiSnd('success'); fin(false); } else if (e.ag <= 0) fin(true); else if (e.y <= .2 && sube < 0) { const [a, b] = e.k.W(0, 3.4); p.x = a; p.z = b; fin(false); }
    },
  };
}
