// El Chispas, el mecánico: repara, vende un coche de desguace por cuatro perras y viene con la grúa si te quedas tirado.
/** Lo que cuesta dejarlo nuevo, según lo tocado que esté (hp de 0 a 100). La grúa se paga aparte. */
export const presupuesto = (hp, grua = false) => Math.round((100 - Math.max(0, Math.min(100, hp))) * 5 / 10) * 10 + (grua ? 150 : 0);
export const CHATARRA = { id: 'chatarra', n: 'Utilitario de desguace', price: 600, color: '#8a5a3a', v: 'civil', acc: 7.4, max: 28 };
export function creaMecanico(g, op, O) {
  const S = g.S; let d = null;
  const cerca = (m) => { const p = g.player; if (p.car && !p.car.aire && !p.car.agua && !p.car.tren) return p.car; let b = null, D = m; for (const c of g.cars) { if (!c.mine && !c.ownId) continue; const q = Math.hypot(c.x - p.x, c.z - p.z); if (q < D) { D = q; b = c; } } return b; };
  const paga = (n) => { if (S.money < n) { g.hint(`Te faltan ${n - S.money} €`, 2.2); return false; } S.money -= n; g.updMoney(); g.save(); return true; };
  function repara(c, grua) { const n = presupuesto(c.hp, grua); if (c.burnt) return g.hint('Eso ya no es un coche, es un cenicero', 2.4); if (!paga(n)) return; c.hp = 100; c.dead = false; c.boomT = 0; g.uiSnd('success'); g.banner(grua ? 'GRÚA EN CAMINO… Y LISTO' : 'COMO NUEVO', `−${n} €`, 2.6); }
  function compra() { if (S.cars[CHATARRA.id]) { g.closeDlg(); return g.spawnOwned(CHATARRA.id, d.x, d.z); } if (!paga(CHATARRA.price)) return; S.cars[CHATARRA.id] = { n: CHATARRA.n }; g.save(); g.closeDlg(); g.banner('¡COCHE… NUEVO!', 'Arranca, frena y casi todas las puertas cierran', 3); g.spawnOwned(CHATARRA.id, d.x, d.z); }
  function habla() {
    const c = cerca(14), o = []; if (c && !c.burnt && c.hp < 99) o.push([`Arreglar el coche · ${presupuesto(c.hp)} €`, () => { g.closeDlg(); repara(c); }]);
    o.push([S.cars[CHATARRA.id] ? 'Trae el de desguace (ya es tuyo)' : `Coche de desguace · ${CHATARRA.price} €`, compra], ['¿Por dónde derrapo sin matarme?', () => g.dlgText('El Chispas', 'Por las pistas de tierra, que perdonan. Las hay buenas y las hay que te dejan los empastes en el volante. Entra suave, freno de mano y contravolante. Cuanto más cruzado, más puntos.')], ['Nada, un saludo', () => g.closeDlg()]);
    g.openDialog({ name: 'El Chispas, mecánico', text: c && !c.burnt && c.hp < 99 ? `¿Pero qué le has hecho? Está al ${Math.max(1, Math.round(c.hp))} %. Te lo dejo nuevo.` : 'Si suena raro, sube la radio. Y si deja de sonar, me lo traes.', opts: o });
  }
  if (!g.CARSHOP.some((c) => c.id === CHATARRA.id)) g.CARSHOP.unshift(CHATARRA);
  // el concesionario lo coloca el juego ya empezada la partida: hasta entonces no hay dónde ponerlo
  function monta() {
    d = g.POI.d_dealer; const r = g.nearSeg(d.x, d.z, 40, (q) => q.drive), s = r?.s, X = d.x + (s?.dx ?? 1) * 7, Z = d.z + (s?.dz ?? 0) * 7, yaw = s ? Math.atan2(s.ax + s.dx * r.t - d.x, s.az + s.dz * r.t - d.z) : 0;
    O.pon({ id: 'mecanico', n: 'El Chispas', x: X, z: Z, yaw, r: 5, lejos: 160, haz(k) { k.persona(0, 0, 0, 'Hablar', ['#2f4a6b', '#c98e68', '#2f4a6b', '#2b1d14', { avatar: 'Construction_Male_05' }]); k.caja('', -1.1, 0, -.1, .7, .85, .45, '#c5362b'); for (let i = 0; i < 3; i++) k.mol('').caja(-1.1, .16 + i * .24, .14, .6, .03, .02, '#e6e6df'); for (let i = 0; i < 3; i++) k.mol('').tubo(1.2, i * .22, -.1, .34, .34, .2, '#1b1d20', 0, 0, 0, 14); k.puerta(0, .9, 2, 'Hablar con el mecánico', 'MECÁNICO', habla); } });
    g.POI.mecanico = { id: 'mecanico', name: 'El Chispas, mecánico', x: X, z: Z, kind: 'nx', rp: { x: d.x, z: d.z } };
  }
  return { on: true, antes() { if (!d && g.POI.d_dealer) monta(); }, habla, repara, compra, cerca, grua() { const c = cerca(60); if (!c) return g.hint('No veo ningún coche tuyo por aquí', 2.4); if (c.hp >= 99) return g.hint('Si está perfecto, no me hagas ir', 2.2); repara(c, true); }, presupuesto };
}
