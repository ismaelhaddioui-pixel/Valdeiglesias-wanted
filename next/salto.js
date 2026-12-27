// Saltar desde cualquier sitio alto: caída libre y, a elegir, paracaídas o ala delta (o el traje, si hay altura de sobra). Cada uno vuela a su manera.
import { Molde } from './molde.js';
const T = globalThis.window?.THREE, D = globalThis.window?.document, lim = (v, a, b) => Math.max(a, Math.min(b, v)), va = (a, b, k) => a + (b - a) * k;
/** Caída libre: de pie se frena a unos 42 m/s, picando a 58 y con los brazos abiertos a 33. */
export function pasoCaida(o, x, y, dt) {
  const tope = y > .2 ? 58 : y < -.2 ? 33 : 42, av = y > .2 ? 15 : y < -.2 ? 6 : 9; o.yaw -= x * 1.5 * dt; o.vy = Math.max(-tope, o.vy - 22 * dt * (o.vy < -tope ? 0 : 1)); if (o.vy < -tope) o.vy = va(o.vy, -tope, 1 - Math.exp(-dt * 1.4));
  const k = 1 - Math.exp(-dt * .9); o.vx = va(o.vx, Math.sin(o.yaw) * av, k); o.vz = va(o.vz, Math.cos(o.yaw) * av, k); o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; return o;
}
/** Paracaídas: adelante corre y baja más, atrás frena; en el giro se inclina y pierde altura. Tirar de los frenos al final posa suave. */
export function pasoVela(o, x, y, dt) {
  const pica = y > .2, frena = y < -.2; o.w = va(o.w ?? 0, -x * (frena ? 1.35 : 1), 1 - Math.exp(-dt * 2.6)); o.yaw += o.w * dt;
  o.fr = frena ? Math.min(3, (o.fr ?? 0) + dt) : Math.max(0, (o.fr ?? 0) - dt * 2); const v = pica ? 13 : frena ? 4.6 : 9, c = (pica ? 6 : frena ? (o.fr < 1.1 ? .7 : 2.9) : 2.5) + Math.abs(o.w) * 1.6;
  o.v = va(o.v, v, 1 - Math.exp(-dt * (frena ? 1.8 : 1.1))); o.vy = va(o.vy, -c, 1 - Math.exp(-dt * (o.vy < -9 ? 5.5 : 2.4))); o.vx = Math.sin(o.yaw) * o.v; o.vz = Math.cos(o.yaw) * o.v; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; return o;
}
/** ¿Hay salto? h: altura de golpe delante; d: lo que baja el monte a 60 m. */
export const haySalto = (h, d25, d60) => h > 9 || (d25 > 4 && d60 > 15);
/** Lo que falta para que se abra solo lo último que usaste. */
export const margen = (vy) => 4 + Math.abs(vy) * .36;
export const posada = (v, vy) => vy > -1.6 && v < 7 ? 'perfecta' : vy < -4.6 || v > 11.5 ? 'rodando' : 'buena';

function vela() {
  const M = new Molde(), N = 11, W = 8.4, C = 2.7, COL = ['#e2451f', '#f4efe4', '#1d8fb0'], pt = (u, w, up) => { const a = (u - .5) * 2, x = Math.sin(a * 1.02) * W / 2 / Math.sin(1.02), y = Math.cos(a * 1.02) * 2.5 - 2.5 * Math.cos(1.02), c = C * (1 - .22 * a * a); return [x, y + (up ? .34 * Math.sin(Math.PI * Math.min(1, w * .8 + .12)) : 0), (.5 - w) * c]; };
  for (let i = 0; i < N; i++) { const p = [], q = (a, b, c, d) => p.push(...a, ...b, ...c, ...a, ...c, ...d); for (const up of [true, false]) for (let j = 0; j < 4; j++) { const a = pt(i / N, j / 4, up), b = pt((i + 1) / N, j / 4, up), c = pt((i + 1) / N, (j + 1) / 4, up), d = pt(i / N, (j + 1) / 4, up); if (up) q(a, b, c, d); else q(d, c, b, a); } const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.computeVertexNormals(); M.pon(G, COL[i % 4 === 0 ? 1 : i % 2 ? 0 : 2]); }
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) for (const w of [.15, .8]) { const a = pt(.5 + s * (.1 + i * .17), w, false); M.barra(a, [s * .22, -4.1, 0], .012, '#dfe3e6', 3); } return new T.Mesh(M.hecho(), new T.MeshLambertMaterial({ vertexColors: true, side: 2 }));
}

export function creaSalto(g, op, { aereo, altura, ladera, prog, mandos: H }) {
  const p = g.player, S = g.S; let L = null, tela = null, apto = 0, tA = 0, enAire = 0; const suelo = (x, z, y) => Math.max(g.hgt(x, z), g.roofAt?.(x, z, y) ?? -1e9, g.groundAt?.(x, z, y) ?? -1e9), ult = () => prog.nx().vela === 'delta' ? 'delta' : 'para';
  const caja = D.createElement('div'), st = D.createElement('style'); caja.id = 'nxSa'; caja.innerHTML = '<button data-v="para" type="button"><b>Paracaídas</b><small></small></button><button data-v="delta" type="button"><b>Ala delta</b><small></small></button>';
  st.textContent = `#nxSa{position:fixed;left:50%;bottom:calc(max(14px,env(safe-area-inset-bottom)) + 8px);transform:translateX(-50%);z-index:9;display:none;gap:8px;flex-wrap:wrap;justify-content:center;pointer-events:none;font-family:"Barlow Condensed","Arial Narrow",sans-serif;color:#fff;text-shadow:0 1px 3px #000}#nxSa.on{display:flex}#nxSa button{pointer-events:auto;touch-action:manipulation;border:0;border-left:4px solid #ffb52e;background:#0c1116d0;color:#fff;padding:8px 14px;min-width:132px;min-height:50px;text-align:left;border-radius:3px;cursor:pointer}#nxSa button+button{border-left-color:#35c6e8}#nxSa b{display:block;font:400 19px/1 Anton,"Arial Narrow",sans-serif}#nxSa small{font:600 14px/1.2 "Barlow Condensed","Arial Narrow",sans-serif;color:#cfd8de}#nxSa button:focus-visible{outline:2px solid #ffd23f}body.touch #nxSa{bottom:auto;top:31%}`; D.head.append(st); D.body.append(caja); { const [a, b] = caja.querySelectorAll('small'), t = H.tac; a.textContent = t ? 'Lento y fácil de posar' : 'Salta y pulsa Espacio'; b.textContent = t ? 'Rápida, llega lejos' : 'Salta y pulsa E'; }
  for (const b of caja.querySelectorAll('button')) b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); elige(b.dataset.v); });
  const libre = () => !p.car && !p.ocupado && !p.cl && !S.inside && S.over <= 0 && !g.cine && !S.onTower && !window.__next?.batalla?.on, guarda = (v) => { const n = prog.nx(); if (n.vela !== v) { n.vela = v; g.save(); } };
  function mide() { const a = g.camS.yaw, s = Math.sin(a), c = Math.cos(a), y = p.y, q = (d) => y - suelo(p.x + s * d, p.z + c * d, y + 1); return libre() && haySalto(Math.min(q(5), q(8)), q(25), q(60)); }
  /** Desde el suelo (o a medio salto): carrerilla y a volar. */
  function elige(v) { if (L) return v === 'delta' ? ala() : v === 'traje' ? traje() : abre(); if (!libre() || !(apto > 0 || enAire > 0)) return; guarda(v); const a = g.camS.yaw; if (v === 'delta') { altura.lanza(p.x, p.z, p.y + 1.6, 3); const c = p.car; if (c) c.sopla = 6; } else { empieza('para', a); L.y += 2.6; L.vy = 3.4; L.v = 9; } g.uiSnd('success'); }
  function empieza(m, yaw = p.yaw ?? g.camS.yaw) { if (L) return; L = { m, x: p.x, y: p.y, z: p.z, x0: p.x, z0: p.z, y0: p.y, vx: p.vx || 0, vy: p.vy || 0, vz: p.vz || 0, yaw, v: lim(Math.hypot(p.vx || 0, p.vz || 0), 5, 13), w: 0, t: 0, tv: 0, cy: p.y, mio: !(ladera.cae || window.__next?.cohete?.on || window.__next?.batalla?.on) }; p.ocupado = true; p.vx = p.vz = p.vy = 0; p.g.rotation.order = 'YXZ'; if (S.eq && g.equip) g.equip('puno'); if (m === 'para') pinta(); else H.abre({ A: abre, B: ala, ...(L.y - suelo(L.x, L.z, L.y) > 60 && { X: traje }) }, { A: 'PARACAÍDAS', B: 'ALA DELTA', X: 'TRAJE' }, H.tac ? 'Adelante: picar. Atrás: frenar la caída.' : 'W picar · S abrir los brazos · Espacio, paracaídas · E, ala delta · X, traje de alas', 'v'); }
  function pinta() { L.m = 'para'; L.tv = 0; tela ??= vela(); tela.userData.nxP = true; tela.castShadow = true; g.scene.add(tela); H.abre({ B: suelta }, { B: 'SOLTAR' }, H.tac ? 'Adelante: correr. Atrás: frenar. Frena justo antes de tocar el suelo.' : 'W correr · S frenar · A y D girar · frena justo antes de tocar el suelo', 'v'); }
  function abre() { if (!L || L.m !== 'libre') return; if (L.y - suelo(L.x, L.z, L.y) < 2.5) return; L.v = lim(Math.hypot(L.vx, L.vz), 6, 13); guarda('para'); g.uiSnd('success'); if (L.vy < -12) { H.golpe(1.1, 150); g.sacude(.35); } pinta(); }
  function fuera() { if (tela) g.scene.remove(tela); p.ocupado = false; p.g.rotation.set(0, L.yaw, 0); p.g.rotation.order = 'XYZ'; p.g.userData.accion = null; p.yaw = L.yaw; p.x = L.x; p.y = L.y; p.z = L.z; p.vx = L.vx; p.vy = L.vy; p.vz = L.vz; const l = L; L = null; H.cierra(); return l; }
  function ala() { if (!L || L.m !== 'libre') return; const l = fuera(); guarda('delta'); p.vx = p.vy = p.vz = 0; g.camS.yaw = l.yaw; altura.lanza(l.x, l.z, l.y, 2); const c = p.car; if (c) { c.vy = l.vy * .45; c.vel = lim(Math.hypot(l.vx, l.vz) + Math.abs(l.vy) * .35, 14, 28); } H.golpe(.8, 170); }
  function traje() { if (!L || L.m !== 'libre' || L.y - suelo(L.x, L.z, L.y) < 60) return; const l = fuera(); ladera.desde(l.x, l.y, l.z, l.yaw, Math.min(40, Math.abs(l.vy) + 8)); }
  function suelta() { if (!L || L.m !== 'para' || L.tv < .6) return; if (L.y - suelo(L.x, L.z, L.y) < 14) return void H.canta('MUY BAJO', .8); g.scene.remove(tela); const l = fuera(); empieza('libre', l.yaw); if (L) { L.mio = l.mio; L.x0 = l.x0; L.z0 = l.z0; L.y0 = l.y0; } }
  function toca(su, tejado) {
    const v = Math.hypot(L.vx, L.vz), vy = L.vy, m = L.m, l = fuera(); p.y = su; p.vy = 0; if (m === 'libre') { p.vx = p.vz = 0; S.hp = Math.max(0, S.hp - 70); H.golpe(1.5); g.sacude(1.1); g.uiSnd('hurt'); return; }
    const q = posada(v, vy); p.vx = l.vx * .5; p.vz = l.vz * .5; if (q === 'rodando') { p.g.userData.accion = { n: 'Levantarse', t: 0, v: 1.2 }; S.hp = Math.max(8, S.hp - 6); H.golpe(.8); g.sacude(.4); } else H.golpe(.35, 130);
    const d = Math.round(Math.hypot(l.x - l.x0, l.z - l.z0)), n = prog.nx(); if (l.t < 4 || !l.mio) return; const dia = api.alPosar?.(l, q) ?? 0; if (dia) return; const e = Math.round((lim(d, 0, 1500) * .12 + (q === 'perfecta' ? 40 : 0)) / 5) * 5, r = d > (n.para ?? 60); if (r) n.para = d; S.money += e; g.updMoney(); prog.da(q === 'perfecta' ? 30 : 15, 'paracaídas'); g.save(); g.banner(tejado ? '¡EN TODO EL TEJADO!' : { perfecta: 'POSADA PERFECTA', buena: 'TIERRA', rodando: 'RODANDO, PERO VIVO' }[q], `${d} m${r ? ' · ¡récord!' : ''} · +${e} €`, 3);
  }
  function vuela(dt) {
    const x = lim(g.inp.x || 0, -1, 1), y = g.uiOpen() ? 0 : lim(g.inp.y || 0, -1, 1), G = p.g; L.t += dt; L.tv += dt; if (L.m === 'libre') pasoCaida(L, x, y, dt); else pasoVela(L, x, y, dt); L.x = lim(L.x, -1690, 8700); L.z = lim(L.z, -6300, 2480);
    const hs = g.hgt(L.x, L.z), su = suelo(L.x, L.z, L.y + 1), h = L.y - su, cq = { x: L.x, z: L.z, vx: 0, vz: 0 }; if (L.y - hs < 40) { g.collideCircle(cq, .6, 0, L.y); if (Math.hypot(cq.x - L.x, cq.z - L.z) > .01) { L.x = cq.x; L.z = cq.z; if (L.m === 'para') L.v *= Math.exp(-dt * 6); else { L.vx *= .4; L.vz *= .4; } } }
    p.x = L.x; p.y = L.y; p.z = L.z; p.vx = p.vz = p.vy = 0; p.yaw = L.yaw; g.camS.yaw = L.yaw; if (h < .25) return toca(su, su > hs + 2.5);
    G.visible = true; G.position.set(L.x, L.y, L.z); if (L.m === 'libre') { G.rotation.set(y > .2 ? 2.1 : 1.35, L.yaw, x * .4); if (G.userData.accion?.n !== 'NadaQuieto') G.userData.accion = { n: 'NadaQuieto', bucle: true, t: 0, v: .5 }; H.pinta(`${Math.round(Math.hypot(L.vx, L.vy, L.vz) * 3.6)} km/h`, `${Math.round(h)} m de altura`); H.ruido(lim(-L.vy / 58, .05, .8) * .55, 300 + Math.abs(L.vy) * 18); if (h < margen(L.vy)) ult() === 'delta' && h > 8 && L.t > .3 ? ala() : abre(); }
    else { const s = Math.min(1, L.tv / .55), b = -L.w * .5, pi = lim((L.v - 9) * .05, -.25, .22); G.rotation.set(pi * .5, L.yaw, b * .6); if (G.userData.accion?.n !== 'SaltoAire') G.userData.accion = { n: 'SaltoAire', bucle: true, t: .35, v: .06 }; tela.scale.set(.25 + .75 * s, .5 + .5 * s, .4 + .6 * s); tela.rotation.set(pi, L.yaw, b, 'YXZ'); const u = 5.4; tela.position.set(L.x - Math.cos(L.yaw) * Math.sin(b) * u, L.y + Math.cos(b) * u, L.z + Math.sin(L.yaw) * Math.sin(b) * u); H.pinta(`${Math.round(Math.max(0, h))} m`, `${Math.round(L.v * 3.6)} km/h · baja ${Math.max(0, -L.vy).toFixed(1)} m/s${h < 9 && h > 1.5 ? ' · ¡frena!' : ''}`); H.ruido(.06 + L.v * .012, 260 + L.v * 28); }
  }
  addEventListener('keydown', (e) => { if (L || e.repeat || !(enAire > 0) || g.uiOpen() || /INPUT|TEXTAREA/.test(e.target?.tagName)) return; const v = { Space: 'para', KeyE: 'delta' }[e.code]; if (!v) return; e.preventDefault(); e.stopImmediatePropagation(); elige(v); }, true);
  const api = {
    get on() { return !!L; }, get L() { return L; }, get apto() { return apto > 0; }, elige, abre, ala, suelta, dispara: () => !!L, alPosar: null,
    /** Te has quedado en el aire (te bajas de un avión, se acaba el aguante…): caída libre, y luego eliges. */
    cae() { if (!L && !p.car && p.y - suelo(p.x, p.z, p.y + 1) > 9) empieza('libre'); },
    /** Directo con el paracaídas abierto. */
    paracas() { if (!L && !p.car && p.y - suelo(p.x, p.z, p.y + 1) > 9) { empieza('para', Math.hypot(p.vx, p.vz) > 2 ? Math.atan2(p.vx, p.vz) : g.camS.yaw); } },
    camara(cam, vi) { if (vi?.primera) { vi.oculta(p.g); return vi.ojos(cam, L.x + Math.sin(L.yaw) * .35, L.y + 1.55, L.z + Math.cos(L.yaw) * .35, L.yaw, L.m === 'para' ? -.22 : -.75, L.m === 'para' ? -(L.w ?? 0) * .1 : 0, 72); } const a = L.yaw, s = Math.sin(a), c = Math.cos(a), pa = L.m === 'para', d = pa ? 10.5 : 6.2; L.cy = va(L.cy, L.y, pa ? .25 : .6); const x = L.x - s * d, z = L.z - c * d; cam.position.set(x, Math.max(L.cy + (pa ? 4.4 : 4.2), g.hgt(x, z) + 1.2), z); cam.lookAt(L.x + s * (pa ? 8 : 3), L.cy + (pa ? 1.6 : -2), L.z + c * (pa ? 8 : 3)); if (pa) cam.rotateZ(L.w * .1); cam.fov = pa ? 62 + lim(L.v - 9, -3, 6) : 62 + lim(-L.vy * .35, 0, 18); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); },
    antes(dt) {
      if (!(dt > 0)) return; if (L) { caja.classList.remove('on'); if (S.over > 0 || S.inside || p.car) { fuera(); return; } return vuela(dt); }
      const pisa = !p.air; if (pisa && (tA -= dt) <= 0) { tA = .25; apto = mide() ? .6 : 0; } if (!pisa && libre()) { if (apto > 0) enAire = 1.2; if (p.vy < -7 && p.y - suelo(p.x, p.z, p.y + 1) > 9) return empieza('libre'); } else enAire = 0; if (!libre()) apto = 0; caja.classList.toggle('on', (apto > 0 || enAire > 0) && !g.uiOpen());
    },
  };
  return api;
}
