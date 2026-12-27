// Desde dónde se mira. Al apuntar o disparar, la cámara se pega al hombro; con el rifle de precisión se mira por la mira, y la primera
// persona está siempre a mano (C, o el ojo en el móvil): a pie, al volante, en los juegos de tiros, en el ring, volando y en el monopatín.
// Aquí se decide también a qué da la bala: a lo que hay en el centro de la pantalla, con más daño en la cabeza.
import { GESTOS, gestoDe, moldea } from './manos.js';
import { ALZA } from './armas.js';
import { alcanza } from './punteria.js';
const T = globalThis.window?.THREE, lim = (v, a, b) => Math.max(a, Math.min(b, v)), gira = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** Orden del botón de cámara: detrás, primera persona, lejos y desde arriba. */
export const siguiente = (c) => ({ 0: 3, 3: 1, 1: 2, 2: 0 })[c] ?? 0;
export const NOMBRES = { 0: 'Detrás', 3: 'Primera persona', 1: 'Lejos', 2: 'Desde arriba' };
/** De la inclinación de la cámara del juego (.3 es el horizonte) al ángulo de la vista. */
export const alza = (pitch) => -(pitch - .3) * 1.1;
/** Cuánto gira la vista por cada píxel: por la mira de lejos, mucho menos. */
export const sens = (modo, apunta) => modo === 'mira' ? .22 : apunta ? .6 : 1;
/** Corta el rayo O + D·l con la caja de un coche (centro c, giro yaw, medio ancho w, medio largo h, alto a). Devuelve l o Infinity. */
export function rayoCaja(O, D, c, w, h, a) {
  const s = Math.sin(c.yaw), k = Math.cos(c.yaw), px = O.x - c.x, pz = O.z - c.z, o = [px * k - pz * s, O.y - c.y, px * s + pz * k], d = [D.x * k - D.z * s, D.y, D.x * s + D.z * k], lo = [-w, 0, -h], hi = [w, a, h]; let t0 = 0, t1 = Infinity;
  for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-9) { if (o[i] < lo[i] || o[i] > hi[i]) return Infinity; continue; } let u = (lo[i] - o[i]) / d[i], v = (hi[i] - o[i]) / d[i]; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return Infinity; }
  return t0;
}
export function creaVista(g, op, { arsenal, prog, choca, tapa, gatillo, gente }) {
  const p = g.player, S = g.S, D = document, tac = D.body.classList.contains('touch'), O = new T.Vector3(), F = new T.Vector3(), P0 = new T.Vector3(), Q0 = new T.Quaternion(), V = new T.Vector3(), Q = new T.Quaternion(), E = new T.Euler(0, 0, 0, 'YXZ');
  let modo = '', k = 0, desde = 9, golpe = 0, paso = 0, near0 = 0, repon = [], arma = null, manos = null, puesto = false, dist = 1.55, baja = 0;
  const st = D.createElement('style'); st.textContent = `#nxOj{position:fixed;right:max(12px,env(safe-area-inset-right));top:50%;width:46px;height:46px;border-radius:50%;border:2px solid #fff8;background:#0009;color:#fff;z-index:6;display:none;padding:9px;touch-action:none}#nxOj svg{width:100%;height:100%;display:block}#nxOj.on{background:#ffd23f;color:#000;border-color:#ffd23f}body.touch #nxOj.ve{display:block}
body.nxMi #mira49,body.nxMi #nxOj,body.nxMi #radarw,body.nxMi #nxQue,body.nxMi #vida,body.nxMi #aviso{opacity:0!important}body.nxP1 #nxMira:not(.z){display:none}#nxMira.z{z-index:0}#nxMira.z i{left:calc(50% - 1px);top:calc(50% - 1px)}body #aim49{right:max(14px,env(safe-area-inset-right));bottom:calc(max(16px,env(safe-area-inset-bottom)) + 222px)}@media(orientation:landscape){body #aim49{right:calc(max(12px,env(safe-area-inset-right)) + 150px);bottom:calc(max(16px,env(safe-area-inset-bottom)) + 74px)}#nxOj{top:auto;right:calc(max(12px,env(safe-area-inset-right)) + 156px);bottom:calc(max(16px,env(safe-area-inset-bottom)) + 6px)}body.incar #nxOj{right:max(12px,env(safe-area-inset-right));bottom:auto;top:27%}}#nxCab{position:fixed;left:50%;top:calc(50% - 64px);transform:translate(-50%,0) scale(.7);font:400 24px/1 Anton,"Arial Narrow",sans-serif;color:#ff4a2b;text-shadow:0 2px 0 #000,0 0 6px #000;opacity:0;pointer-events:none;z-index:7}#nxCab.on{opacity:1;transform:translate(-50%,-6px) scale(1);transition:transform .1s}`; D.head.append(st);
  const ojo = D.createElement('button'); ojo.id = 'nxOj'; ojo.setAttribute('aria-label', 'Primera persona'); ojo.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M1.5 12S5.500 5 12 5s10.500 7 10.500 7-4 7-10.500 7S1.500 12 1.500 12Z"/><circle cx="12" cy="12" r="3.200" fill="currentColor"/></svg>'; D.body.append(ojo);
  const cab = D.createElement('div'); cab.id = 'nxCab'; cab.textContent = '¡A LA CABEZA!'; D.body.append(cab); let cabT = 0;
  const p1 = () => S.cam === 3;
  function pon(c, di = true) { S.cam = c; prog.nx().cam = c === 3 ? 1 : 0; ojo.classList.toggle('on', c === 3); ojo.setAttribute('aria-pressed', c === 3); if (di) g.hint('Cámara: ' + NOMBRES[c].toLowerCase(), 1.2); g.save(); }
  ojo.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); pon(p1() ? 0 : 3); });
  const pistola = () => { const A = arsenal.W[S.eq]; return A?.gun ? A : null; }, apuntaBoton = () => !!g.AIM49?.on;
  /** Oculta algo solo mientras se pinta este fotograma. */
  const oculta = (o) => { if (o?.visible) { o.visible = false; repon.push(() => { o.visible = true; }); } };
  function sinCabeza() { const b = p.g.userData.sk?.on && p.g.userData.sk.bones?.head; if (b) { const e = b.scale.x; b.scale.setScalar(.001); repon.push(() => b.scale.setScalar(e)); } else oculta(p.g); }
  function cerca(cam, n = .08) { near0 ||= cam.near; cam.near = n; }
  /** Las manos y el arma que llevas, pegadas a la vista. */
  // con el ojo en la mira, la culata queda pegada a la cara y fuera de la vista: se quita para no verla cortada por dentro
  const sinCulata = {}, recorte = (k, G) => sinCulata[k] ??= (() => { const P = G.attributes.position, L = []; for (let i = 0; i < P.count; i += 3) if (Math.max(P.getZ(i), P.getZ(i + 1), P.getZ(i + 2)) > -.12) L.push(i, i + 1, i + 2); const q = new T.BufferGeometry(); for (const a in G.attributes) { const A = G.attributes[a], n = A.itemSize, v = new Float32Array(L.length * n); L.forEach((j, i) => { for (let c = 0; c < n; c++) v[i * n + c] = A.getComponent(j, c); }); q.setAttribute(a, new T.BufferAttribute(v, n)); } return q; })();
  const GM = {}; let acero = null, piel = null, manosK = '';
  function empuna(cam, apunta, dt) {
    const eq = S.eq, G = arsenal.forma(eq) ?? NADA, W = arsenal.W[eq], puno = G === NADA, cuerpo = puno || !W?.gun, gesto = gestoDe(eq, W), mango = gesto === 'mango';
    if (!arma) { acero = op.directo ? g.matCar : Object.assign(g.matCar.clone(), { metalness: .5, roughness: .42, envMapIntensity: .9 }); arma = new T.Mesh(G, acero); manos = new T.Mesh(NADA, g.matCar); for (const o of [arma, manos]) { o.userData.nxP = true; o.frustumCulled = false; o.receiveShadow = !op.directo; } arma.add(manos); g.scene.add(arma); }
    if (acero !== g.matCar && acero.envMap !== g.matCar.envMap) { acero.envMap = g.matCar.envMap; acero.needsUpdate = true; }
    arma.geometry = baja < .6 && gesto === 'larga' ? recorte(eq, G) : G; const quien = gente.prota, mod = gente.modelo(quien), K = quien + gesto; // las manos son las de quien llevas; si aún se están bajando, sale solo el arma
    if (mod && manosK !== K) { manosK = K; manos.geometry = GM[K] ??= moldea(mod.root, GESTOS[gesto]) ?? NADA; if (piel?.userData.de !== quien) { let b = null; mod.root.traverse((o) => { if (o.isSkinnedMesh && /^body/.test(o.name)) b = o.material; }); piel?.dispose(); piel = b.clone(); piel.userData.de = quien; manos.material = piel; } }
    manos.visible = !!mod; manos.quaternion.setFromEuler(E.set(mango ? .95 : 0, 0, 0)); // porras y machetes van con la punta hacia arriba; la mano no se inclina con ellos
    baja += ((apunta ? 0 : 1) - baja) * Math.min(1, dt * 12); const v = Math.min(1, Math.hypot(p.vx, p.vz) / 6), corto = /pistola|revolver|taser/.test(eq), vert = innerWidth < innerHeight, pega = cuerpo ? Math.sin(Math.min(1, Math.max(0, (p.punchT ?? 0) / .3)) * Math.PI) : 0, lado = (vert ? .1 : .17) * baja, hondo = (corto || cuerpo ? .5 : .3 + .11 * baja) - golpe * .05 + pega * .28, alto = -(cuerpo ? .092 : ALZA[eq] ?? .06) * (1 - baja) - baja * (puno ? .165 : cuerpo ? .212 : corto ? .177 : .16) + golpe * .018 + pega * .08; if (puno && desde > 2.5) { arma.visible = false; return; }
    arma.visible = true; arma.quaternion.copy(cam.quaternion).multiply(Q.setFromEuler(E.set(-golpe * .13 + (puno ? 0 : pega * .9) - (mango ? .95 : 0), Math.PI - (cuerpo ? pega * .35 : 0), 0))); arma.position.copy(cam.position).add(V.set(lado + Math.cos(paso * .5) * .012 * v * baja, alto + Math.abs(Math.sin(paso * .5)) * .014 * v * baja, -hondo).applyQuaternion(cam.quaternion)); puesto = true;
  }
  /** Mira desde un punto con un giro; fov en vertical para pantalla apaisada. */
  function ojos(cam, x, y, z, yaw, pit = 0, rol = 0, fov = 66) { cam.position.set(x, y, z); cam.quaternion.setFromEuler(E.set(pit, yaw + Math.PI, rol)); const a = innerWidth / innerHeight; cam.fov = a >= 1 ? fov : Math.min(88, fov * 1.24); cerca(cam); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); fija(cam); }
  const fija = (cam) => { O.copy(cam.position); F.set(0, 0, -1).applyQuaternion(cam.quaternion); };
  const nivel = () => 1.63 + (g.S.inside ? .02 : 0);
  function aPie(cam, dt) { const a = g.camS.yaw, s = Math.sin(a), c = Math.cos(a), v = Math.hypot(p.vx, p.vz); if (!p.air) paso += v * dt * 2.1; const bote = Math.sin(paso) * .018 * Math.min(1, v / 4); ojos(cam, p.x + s * .13, p.y + nivel() + bote, p.z + c * .13, a, lim(alza(g.camS.pitch), -1.25, 1.1)); }
  const cajas = new WeakMap();
  /** Dónde van los ojos en cada vehículo, en sus propias medidas. */
  function asiento(c) {
    const e = c.nxF?.e, n = c.nxF?.n; if (e) { const A = { ace: [.36, 1.12, -.1], furgon: [.45, 1.75, 1.05], lct: [.5, 1.98, 1.85] }[n]; return A ?? [e.ancho * .205, e.alto - .21, (e.puerta ? e.puerta[1] - .95 : -.25) + .12]; }
    let b = cajas.get(c.mesh); if (!b) { c.mesh.updateWorldMatrix(true, true); const M = new T.Matrix4().copy(c.mesh.matrixWorld).invert(), X = new T.Box3(), q = new T.Box3(); c.mesh.traverse((o) => { if (!o.isMesh || o.isSprite || !o.geometry?.attributes.position) return; o.geometry.computeBoundingBox(); X.union(q.copy(o.geometry.boundingBox).applyMatrix4(V4.multiplyMatrices(M, o.matrixWorld))); }); b = X; cajas.set(c.mesh, b); }
    if (c.bike) return [0, 1.52, -.16]; if (c.aire) return [0, b.min.y + (b.max.y - b.min.y) * .5, b.max.z + .25]; if (c.agua) return [0, 1.75, .3]; return [0, b.max.y * .82, b.max.z + .1];
  }
  const V4 = new T.Matrix4(), NADA = new T.BufferGeometry();
  function alVolante(cam) {
    const c = p.car, m = c.mesh, [x, y, z] = asiento(c); m.updateWorldMatrix(true, false); V.set(x, y, z).applyMatrix4(m.matrixWorld); const v = Math.hypot(c.vx ?? 0, c.vz ?? 0), atras = (c.fw ?? 0) < -2;
    m.getWorldQuaternion(Q0); const lado = lim(gira(g.camS.yaw - c.yaw - (atras && (g.camS.revT ?? 0) > 1.6 ? Math.PI : 0)), -2.5, 2.5); Q0.multiply(Q.setFromEuler(E.set(lim(-(g.camS.pitch - .19) * .9 - .05, -.8, .7), lado + Math.PI, 0)));
    cam.position.copy(V); cam.quaternion.copy(Q0); const a = innerWidth / innerHeight; cam.fov = (a >= 1 ? 64 : 84) + lim(v * .18, 0, 8); cerca(cam, .06); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); fija(cam); for (const o of m.children) if (o.userData.heroe || o === c.nxF?.vid) oculta(o); if (c.bike) sinCabeza();
  }
  function alHombro(cam, dt) {
    const a = g.camS.yaw, b = lim(alza(g.camS.pitch), -1, .8), s = Math.sin(a), c = Math.cos(a), cb = Math.cos(b), sb = Math.sin(b), vert = innerWidth < innerHeight, quiere = apuntaBoton() ? 1.5 : 2.1; F.set(s * cb, sb, c * cb);
    let der = vert ? .4 : .52; const y = p.y + 1.62; if (!S.inside) { for (; der > .1 && tapa(p.x - c * (der + .2), y, p.z + s * (der + .2)); der -= .12); }
    const x0 = p.x - c * der, z0 = p.z + s * der; let libre = quiere; if (S.inside) libre = Math.min(quiere, 1.3); else for (let t = .3; t <= quiere; t += .15) { const x = x0 - F.x * t, z = z0 - F.z * t, h = y - F.y * t; if (tapa(x, h, z) || h < g.hgt(x, z) + .25 && !(p.y > g.hgt(p.x, p.z) + 2)) { libre = Math.max(.25, t - .2); break; } }
    dist += (libre - dist) * Math.min(1, dt * (libre < dist ? 20 : 7)); V.set(x0 - F.x * dist, y - F.y * dist + .06, z0 - F.z * dist);
    O.copy(V); const f = (vert ? 74 : 55) * (apuntaBoton() ? .8 : 1); P0.copy(cam.position); Q0.copy(cam.quaternion); cam.position.copy(V); cam.up.set(0, 1, 0); cam.lookAt(V.x + F.x, V.y + F.y, V.z + F.z); if (k < 1) { const e = k * k * (3 - 2 * k); cam.position.lerpVectors(P0, V, e); Q.copy(cam.quaternion); cam.quaternion.slerpQuaternions(Q0, Q, e); cam.fov += (f - cam.fov) * e; } else cam.fov = f; cerca(cam, .12); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); if (dist < .5) oculta(p.g);
  }
  const suelta = () => { while (repon.length) repon.pop()(); if (arma && !puesto) arma.visible = false; puesto = false; };
  const api = {
    pon, siguiente: () => pon(siguiente(S.cam)), ojos, sinCabeza, oculta, O, F, asiento,
    /** ¿La cruz va en el centro de la pantalla? */
    get centro() { return api.activa || !!window.__next?.grupo?.mira; },
    /** Primera persona elegida (también la usan los minijuegos). */
    get primera() { return p1(); }, get modo() { return modo; }, get activa() { return !p.car && (modo === 'hombro' ? k > .6 : !!modo); }, get apunta() { return modo === 'hombro' || modo === 'mira'; }, get sens() { return sens(modo, apuntaBoton() && !!pistola()); },
    tira(k2) { desde = 0; golpe = Math.min(1.5, golpe + ({ precision: 1.5, escopeta: 1.4, revolver: 1.1, pistola: .7 }[k2] ?? .4)); },
    /** Punta del cañón cuando el arma va pegada a la vista. */
    get boca() { return modo === 'primera' && arma?.visible ? V.set(0, .02, /fusil|escopeta|precision/.test(S.eq) ? .72 : .24).applyMatrix4(arma.updateMatrixWorld() ?? arma.matrixWorld) : modo === 'mira' ? V.copy(O).addScaledVector(F, .9).setY(O.y - .12) : null; },
    /** ¿A qué daría ahora mismo? { o, cab, d } alguien, { c, d } un coche, o solo { fin } el sitio donde acaba la bala. Null si no se está apuntando con la cámara. */
    rayo(A) {
      if (!api.activa) return null; const R = (A?.range ?? 40) * (apuntaBoton() ? 1.25 : 1), min = modo === 'hombro' ? dist * .9 : 0, L = []; let hasta = S.inside ? 30 : choca(O, F, Math.min(R, 260));
      let car = null, dc = hasta; if (!S.inside) for (const c of g.cars) { if (c.burnt || c.hidden || Math.hypot(c.x - O.x, c.z - O.z) > R + 4) continue; const l = rayoCaja(O, F, { x: c.x, y: c.mesh.position.y, z: c.z, yaw: c.yaw }, c.isTruck ? 1.3 : .95, c.isTruck ? 4 : 2.15, c.isTruck ? 3 : 1.4); if (l > min && l < dc) { dc = l; car = c; } }
      for (const l of [g.brawlers, g.peds, g.CHARS]) for (const o of l) { if (o.st === 'down' || !o.g?.visible || o.moto || (o.room || null) !== (S.inside || null)) continue; const dx = o.x - O.x, dz = o.z - O.z; if (dx * dx + dz * dz > R * R || dx * F.x + dz * F.z < min) continue; const y = o.y0 ?? (S.inside ? p.y : g.groundAt?.(o.x, o.z, 1e9) ?? g.hgt(o.x, o.z)); L.push({ x: o.x, y: y + 1.62, z: o.z, r: .15, o, cab: 1 }, { x: o.x, y: y + 1.05, z: o.z, r: .42, o }, { x: o.x, y: y + .4, z: o.z, r: .3, o }); }
      const dc2 = Math.min(hasta, dc), q = alcanza(O, F, L, dc2 + .8, modo === 'mira' ? 1 : tac ? 1.9 : 1.15), fin = { x: O.x + F.x * dc2, y: O.y + F.y * dc2, z: O.z + F.z * dc2 };
      if (q) { const cabeza = L.find((e) => e.cab && e.o === q.o), ch = q.cab || (cabeza && alcanza(O, F, [cabeza], dc2 + 1, 1.15)); return { o: q.o, cab: !!ch, d: Math.hypot(q.o.x - p.x, q.o.z - p.z), fin: { x: q.o.x, y: ch ? cabeza.y : lim(O.y + F.y * Math.hypot(q.x - O.x, q.z - O.z), q.y - .3, q.y + .3), z: q.o.z } }; }
      return car ? { c: car, d: dc, fin } : { fin, d: dc2, muro: hasta < Math.min(R, 260) };
    },
    cabeza() { cabT = .7; cab.classList.add('on'); g.beep?.(1900, .05, 'square', .06); },
    /** Lo llama Next justo antes de pintar, si no manda otra cámara. */
    camara(cam, dt) {
      if (modo === 'primera') { if (p.car) alVolante(cam); else { aPie(cam, dt); if ((p.punchT ?? 0) > 0 && !pistola()) desde = 0; oculta(p.g); if (!p.nada) empuna(cam, apuntaBoton() && !!pistola(), dt); } }
      else if (modo === 'mira') { const t = performance.now() / 1000, m = Math.hypot(p.vx, p.vz) > .5 ? 3 : 1; aPie(cam, dt); cam.rotateX(Math.sin(t * 1.3) * .0011 * m); cam.rotateY(Math.cos(t * .9) * .0014 * m); cam.fov = innerWidth < innerHeight ? 22 : 13; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); fija(cam); oculta(p.g); }
      else if (modo === 'hombro' || k > 0) alHombro(cam, dt);
    },
    despues(cam) { suelta(); if (near0) { cam.near = near0; near0 = 0; cam.updateProjectionMatrix(); } },
    /** ¿Manda esta cámara? */
    get on() { return !!modo || k > 0; },
    antes(dt, libre) {
      if (!puestaYa) { puestaYa = true; if (prog.nx().cam) pon(3, false); }
      if (!(dt > 0)) return; desde += dt; golpe = Math.max(0, golpe - dt * 7); if (cabT > 0 && (cabT -= dt) <= 0) cab.classList.remove('on');
      const vale = libre && !g.cine && S.over <= 0 && !p.ocupado && !p.cl, A = vale && !p.car && pistola(), ap = A && apuntaBoton(); let m = '';
      if (ap && S.eq === 'precision') m = 'mira'; else if (vale && p1() && !p.car?.dentro) m = 'primera'; else if (A && (ap || desde < 1.5 || gatillo.on)) m = 'hombro';
      // k: cuánto se ha acercado la cámara al hombro; de primera persona a hombro (o al revés) se corta en seco
      k = m === 'hombro' ? (modo && modo !== 'hombro' ? 1 : Math.min(1, k + dt * 7)) : m || modo && modo !== 'hombro' || p.car ? 0 : Math.max(0, k - dt * 5);
      if (modo !== m) { modo = m; D.body.classList.toggle('nxMi', m === 'mira'); D.body.classList.toggle('nxP1', m === 'primera' || m === 'hombro'); }
      if (api.apunta || m === 'primera' && !p.car && Math.hypot(p.vx, p.vz) < .5) p.yaw = g.camS.yaw; arsenal.zoom = m === 'mira'; ojo.classList.toggle('ve', !g.uiOpen() && !g.cine && S.over <= 0);
    },
  };
  let puestaYa = false; return api;
}
