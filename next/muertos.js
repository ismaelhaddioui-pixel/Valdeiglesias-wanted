// La noche de los muertos: cuatro sellos perdidos por el monte, un puzle con la historia del monasterio, una tumba y lo que sale de ella.
import { creaPuntos } from './humo.js';
import { Molde } from './molde.js';
const T = globalThis.window?.THREE, R = Math.random;
/** En orden: así se abre la tumba. */
export const SELLOS = [
  { id: 'cruz', n: 'Sello de la Santa Cruz', pista: 'lo de los eremitas, que es lo primero de todo', col: '#d9b24a', poi: 'guarro', de: [473, 1417], donde: 'Canto el Guarro' },
  { id: 'corona', n: 'Sello del rey', pista: 'la donación de Alfonso VII, en 1150', col: '#c5362b', de: [5390, -1518], donde: 'el Cerro de San Esteban' },
  { id: 'cister', n: 'Sello del Císter', pista: 'los monjes blancos, en 1177', col: '#e9e6dc', de: [570, 2490], donde: 'los Castillejos' },
  { id: 'castilla', n: 'Sello de Castilla', pista: 'la Observancia, a finales del XV', col: '#7a3fa0', de: [1417, -4340], donde: 'el Cerro Almodón' },
];
export const enOrden = (L) => L.length === SELLOS.length && L.every((v, i) => v === i);
/** Cuántos salen en cada oleada, cuánto aguantan y a qué paso andan. */
export const oleada = (n) => ({ n: Math.min(24, 4 + n * 2), hp: Math.min(260, 45 + n * 14), corre: Math.min(.75, Math.max(0, (n - 2) * .12)) });
export const esHalloween = (d = new Date()) => (d.getMonth() === 9 && d.getDate() >= 28) || (d.getMonth() === 10 && d.getDate() <= 2);

export function creaMuertos(g, op, valle, prog, arsenal) {
  if (!valle.on) return { on: false, antes() {} };
  const S = g.S, nx = () => prog.nx().tumba ??= { s: {}, abierta: 0, rec: 0 }, piezas = [], humo = creaPuntos(g, op.directo ? 50 : 120, [.42, .62, .36], 2.4, .3), chispa = creaPuntos(g, 60, [1, .8, .4], .8, .9);
  const H = document.createElement('div'); H.id = 'nxZo'; H.setAttribute('role', 'status'); H.innerHTML = '<b></b><span></span>'; const st = document.createElement('style'); st.textContent = '#nxZo{position:fixed;left:max(16px,env(safe-area-inset-left));top:38%;z-index:8;color:#fff;font:700 18px/1.1 "Barlow Condensed","Arial Narrow",sans-serif;text-shadow:0 1px 4px #000;pointer-events:none;display:none}#nxZo.on{display:block}#nxZo b{display:block;font-size:46px;color:#d8281c}'; document.head.append(st); document.body.append(H);
  let puesto = [], J = null, veta = 0, cH = 0;
  const cuantos = () => SELLOS.filter((s) => nx().s[s.id]).length, siguiente = () => SELLOS.find((s) => !nx().s[s.id]);
  function monta() { for (const s of SELLOS) { const m = new Molde(); m.tubo(0, 0, 0, .34, .34, .1, s.col, 0, Math.PI / 2, 0, 18); m.caja(0, -.2, .06, .08, .4, .1, '#2b2e31'); m.caja(0, -.02, .06, .3, .08, .1, '#2b2e31'); const o = new T.Mesh(m.hecho(), g.matCar); o.userData.nxP = true; o.visible = false; g.scene.add(o); piezas.push({ s, o, x: s.de[0], z: s.de[1], y: 0 }); } }
  // sin tapar nada: se busca un hueco cerca del punto
  function asienta(q) { const pt = {}; for (let r = 0; r < 30; r += 2) for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, x = q.s.de[0] + Math.sin(a) * r, z = q.s.de[1] + Math.cos(a) * r; pt.x = x; pt.z = z; g.collideCircle(pt, .9, 0); if (Math.hypot(pt.x - x, pt.z - z) < .02) { q.x = x; q.z = z; q.ok = true; return; } } q.ok = true; }
  const guia = () => { const s = siguiente(); if (!s) return g.routeTo(g.POI.monasterio); g.routeTo({ x: s.de[0], z: s.de[1] }); g.hint(`${s.n}: busca por ${s.donde}`, 3.5); };
  valle.guardes = () => { const n = cuantos(), q = nx(); g.openDialog({ name: 'El guardés', text: q.abierta ? 'Te dije que no la abrieras… Cierran solas cuando subes, pero cada noche vuelven a empujar la losa.' : n === 4 ? 'Los cuatro sellos… Baja por la escalera del claustro y ponlos por orden, del más antiguo al más moderno. En los paneles tienes la historia.' : n ? `Llevas ${n} de cuatro. Los monjes los repartieron por el monte para que nadie abriese la tumba.` : 'Bajo el claustro hay una tumba que los monjes cerraron con cuatro sellos. Y luego los perdieron aposta, por el monte. Yo que tú no los buscaba.', opts: [n === 4 || q.abierta ? ['Bajar a la cripta', () => { g.closeDlg(); baja(); }] : ['¿Por dónde empiezo?', () => { g.closeDlg(); guia(); }], ['¿Quién hizo todo esto?', () => g.dlgText('El guardés', 'Los monjes del Císter. Se cayó a cachos hasta que lo compró un arquitecto en 1974, lo fue salvando piedra a piedra y luego se lo regaló al pueblo. Un señor.')]] }); };
  function baja() { if (S.mission) return g.hint('Termina antes la misión', 2); g.enterRoom('cripta'); }
  valle.baja = baja;
  const pinta = () => { while (colocados.length) g.scene.remove(colocados.pop()); puesto.forEach((k, i) => { const m = new Molde(); m.tubo(0, 0, 0, .3, .3, .08, SELLOS[k].col, 0, 0, 0, 18); m.caja(0, .08, 0, .08, .03, .36, '#2b2e31'); m.caja(0, .08, -.05, .26, .03, .08, '#2b2e31'); const o = new T.Mesh(m.hecho(), g.matCar), [x, z] = valle.pies[i]; o.position.set(6200 + x, g.IY + 1.15, 4300 + z); o.userData.nxP = true; g.scene.add(o); colocados.push(o); }); }, colocados = [];
  valle.sello = (i) => {
    if (J) return; if (nx().abierta) return empieza(); if (cuantos() < 4) return g.hint(`Faltan sellos: tienes ${cuantos()} de 4`, 2.5);
    if (i !== puesto.length) return g.hint('Empieza por la izquierda, un pedestal detrás de otro', 2.4);
    const quedan = SELLOS.map((s, k) => k).filter((k) => !puesto.includes(k)).sort(() => R() - .5);
    g.openDialog({ name: `Pedestal ${i + 1} de 4`, text: ['¿Qué fue lo primero?', '¿Y después?', '¿Qué vino luego?', 'Solo queda uno.'][i], opts: quedan.map((k) => [SELLOS[k].n, () => { g.closeDlg(); puesto.push(k); g.uiSnd('click'); pinta(); if (puesto.length === 4) enOrden(puesto) ? abre() : falla(); }]) });
  };
  function falla() { g.sacude(.5); g.uiSnd('fail'); g.hint('La losa cruje y se vuelve a cerrar. Ese no es el orden: mira los paneles del claustro.', 4); setTimeout(() => { puesto = []; pinta(); }, 1200); }
  function abre() { nx().abierta = 1; prog.da(200, 'la tumba'); g.save(); empieza(); }
  function empieza() { if (J || S.inside !== 'cripta') return; J = { n: 0, L: [], espera: 3.4, faltan: 0, cd: 0, pts: 0, muertos: 0, caja: 0 }; valle.brillo.visible = true; g.banner('LA TUMBA SE ABRE', 'Aguanta todo lo que puedas', 3); g.sacude(1); g.beep(60, 1.6, 'sawtooth', .22); if (!Object.keys(S.weap).some((k) => arsenal.lista?.[k]) && !S.weap.escopeta) { S.weap.escopeta = true; S.ammo = Math.max(S.ammo, 40); g.equip?.('escopeta'); g.updWeapHUD(); } }
  valle.arcon = () => { if (!J) return g.hint('Vacío. De momento.', 2); if (J.pts < 500) return g.hint(`Te faltan ${500 - J.pts} puntos`, 1.8); J.pts -= 500; const A = ['escopeta', 'subfusil', 'fusil', 'revolver', 'machete'].filter((k) => !S.weap[k]), k = A[R() * A.length | 0]; if (k) { S.weap[k] = true; g.equip?.(k); } S.ammo += 60; S.hp = 100; g.updWeapHUD(); g.uiSnd('success'); g.hint(k ? `¡${k[0].toUpperCase() + k.slice(1)} y 60 balas!` : '60 balas y como nuevo', 2.4); };
  function sale1(n) { const o = oleada(n), i = R() * 10 | 0, tumba = J.muertos + J.L.length < 1 || R() < .3, x = 6200 + (tumba ? (R() - .5) * 2 : (i % 2 ? 16.6 : -16.6)), z = 4300 + (tumba ? -7 : -11 + (i / 2 | 0) * 5.2), b = g.spawnFoes(x, z, 1, '', 'cripta', .1)[0]; g.scene.remove(b.g);
    b.g = g.personMesh(g.pickM(['#4b4a3a', '#5a4a3c', '#3c4238', '#54403c']), g.pickM(['#8fa070', '#7f9468', '#a3a888']), g.pickM(['#2d2a26', '#3a352c']), '#1d1a16', {}); b.g.userData.muerto = true; const m = new Molde(); for (const s of [.045, -.045]) m.bola(s, 1.63, .115, .02, '#ff3b1e', 1, 6); const ojos = new T.Mesh(m.hecho(), valle.brillo.material); b.g.add(ojos); b.g.position.set(b.x, g.IY, b.z); g.scene.add(b.g); b.hp = o.hp; b.muerto = true; b.gang = false; b.armed = false; b.corre = R() < o.corre; b.lento = b.corre ? 1 : .42 + R() * .2; J.L.push(b); for (let k = 0; k < 7; k++) humo.echa(b.x, g.IY + .4 + R(), b.z, (R() - .5) * 2, .7, (R() - .5) * 2, .7); g.beep(90 + R() * 50, .5, 'sawtooth', .07); }
  function acaba() { if (!J) return; const n = J.n, q = nx(), eur = J.muertos * 25; g.clearEvtFoes(J.L); J = null; H.className = ''; puesto = nx().abierta ? puesto : []; valle.brillo.visible = false; if (eur) { S.money += eur; g.updMoney(); } if (n > (q.rec || 0)) { q.rec = n; prog.da(n * 25, 'oleadas'); } g.save(); setTimeout(() => g.banner(`OLEADA ${n}`, `Récord: ${q.rec} · +${eur} €`, 3.4), 600); }
  valle.sale = acaba; valle.entra = () => { pinta(); g.hint(nx().abierta ? 'Toca un pedestal para despertarlos otra vez' : cuantos() < 4 ? 'Cuatro pedestales y una losa sin nombre' : 'Coloca los sellos por orden, del más antiguo al más moderno', 4); };
  return {
    on: true, nx, SELLOS, cuantos, guia, empieza, get J() { return J; }, get piezas() { return piezas; },
    /** Truco: los cuatro sellos y a la cripta. */
    atajo() { for (const s of SELLOS) nx().s[s.id] = 1; nx().abierta = 1; if (S.inside) g.exitRoom(true); g.player.x = g.POI.monasterio.x; g.player.z = g.POI.monasterio.z; baja(); if (S.inside === 'cripta') empieza(); },
    antes(dt) {
      if (!(dt > 0)) return; const p = g.player, noche = (g.hora > 20.5 || g.hora < 6.5) ? 1 : 0; if (!piezas.length) monta(); humo.antes(dt, 1); chispa.antes(dt, 1);
      if (!S.inside) for (const q of piezas) { const d = Math.hypot(q.x - p.x, q.z - p.z), ya = nx().s[q.s.id]; q.o.visible = !ya && d < 240; if (!q.o.visible) continue; if (!q.ok) asienta(q); veta += dt; q.o.position.set(q.x, g.hgt(q.x, q.z) + 1.25 + Math.sin(veta * 2) * .12, q.z); q.o.rotation.y += dt * 1.6; if (R() < dt * 7) chispa.echa(q.x + (R() - .5), q.o.position.y, q.z + (R() - .5), 0, .6, 0, .12); if (d < (p.car ? 4 : 2.2) && !(p.car?.aire && p.car.alto)) { nx().s[q.s.id] = 1; q.o.visible = false; prog.da(60, q.s.n); g.uiSnd('success'); g.banner(q.s.n.toUpperCase(), `${cuantos()} de 4 · ${q.s.pista}`, 4); g.save(); } }
      else for (const q of piezas) q.o.visible = false;
      // ambiente de las noches de difuntos alrededor del monasterio
      if (!S.inside && (esHalloween() || cuantos() > 0) && noche > .5) { const m = valle.M, d = Math.hypot(m.x - p.x, m.z - p.z); if (d < 140 && (cH -= dt) < 0) { cH = .16; const a = R() * 6.283, r = R() * 34; humo.echa(m.x + Math.sin(a) * r, m.y + .4, m.z + Math.cos(a) * r, (R() - .5), .16, (R() - .5), 1.6); } }
      if (!J) return; if (S.over > 0 || S.inside !== 'cripta') return acaba();
      const vivos = J.L.filter((b) => b.st !== 'down' && g.brawlers.includes(b)); for (const b of J.L) { if (b.st === 'down' && !b.cont) { b.cont = true; b.fin = 2.6; J.muertos++; J.pts += 100; for (let k = 0; k < 9; k++) humo.echa(b.x, g.IY + .6, b.z, (R() - .5) * 3, 1, (R() - .5) * 3, .5); } if (b.cont && (b.fin -= dt) < 0 && !b.ido) { b.ido = true; g.clearEvtFoes([b]); } if (b.st === 'fight' && b.lento < 1) { const f = (1 - b.lento) * dt * 3.2, d = Math.hypot(p.x - b.x, p.z - b.z); if (d > 1.4) { b.x -= Math.sin(b.yaw) * f; b.z -= Math.cos(b.yaw) * f; } } } J.L = J.L.filter((b) => !b.ido);
      if (J.espera > 0) { J.espera -= dt; if (J.espera <= 0) { J.n++; J.faltan = oleada(J.n).n; g.banner(`OLEADA ${J.n}`, '', 2); g.beep(110, 1, 'sawtooth', .16); S.ammo += 14; g.updWeapHUD(); } } else if (J.faltan > 0) { if ((J.cd -= dt) < 0 && vivos.length < (op.directo ? 7 : 11)) { J.cd = .5 + R() * .9; J.faltan--; sale1(J.n); } } else if (!vivos.length) J.espera = 5;
      H.className = 'on'; H.firstChild.textContent = J.n || '…'; H.lastChild.textContent = `${J.pts} puntos · quedan ${vivos.length + J.faltan}`; if (R() < dt * 5) humo.echa(6200 + (R() - .5) * 2, g.IY + 1.3, 4290.6 + (R() - .5) * 3, 0, .8, 0, .6);
    },
  };
}
