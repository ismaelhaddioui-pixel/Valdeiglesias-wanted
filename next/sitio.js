// Los sitios construidos aquí: piezas de Molde agrupadas por material, con sus choques, sus suelos pisables y su gente. Se levantan
// al acercarse y se esconden de lejos.
import { Molde, material } from './molde.js';
const T = window.THREE;
const LUZ = new T.MeshBasicMaterial({ vertexColors: true }), NEON = new T.MeshBasicMaterial({ vertexColors: true }), HALO = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -32 }), CRISTAL = new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .42, depthWrite: false, side: 2 });
/** Oro: un reflejo pintado (matcap). Cuesta menos que un material normal y brilla igual en un móvil flojo. */
function creaOro() {
  const q = document.createElement('canvas'); q.width = q.height = 128; const C = q.getContext('2d'); C.fillStyle = '#6b3d06'; C.fillRect(0, 0, 128, 128);
  const v = C.createLinearGradient(0, 8, 0, 122); for (const [a, c] of [[0, '#fff3c0'], [.18, '#ffdc77'], [.42, '#e0a129'], [.53, '#9a5d0c'], [.6, '#c98a1e'], [.8, '#f0bb45'], [1, '#7a4707']]) v.addColorStop(a, c);
  C.fillStyle = v; C.beginPath(); C.arc(64, 64, 63, 0, 7); C.fill(); const h = C.createRadialGradient(44, 34, 2, 44, 34, 34); h.addColorStop(0, '#fffdf0'); h.addColorStop(1, '#fff3c000'); C.fillStyle = h; C.fillRect(0, 0, 128, 128);
  const X = new T.CanvasTexture(q); X.colorSpace = T.SRGBColorSpace; return new T.MeshMatcapMaterial({ matcap: X, vertexColors: true });
}
export const ORO = creaOro();
/** uv por material: metros que mide la foto. */
const PISO = { hierba: 2, tierra: 2, acera: 2, empedrado: 2, asfalto: 4, raya: 7 }, matDe = (m) => material(MIDE[m] ? m : '', PISO[m] ? { polygonOffset: true, polygonOffsetFactor: -PISO[m], polygonOffsetUnits: -PISO[m] * 4 } : {});
const MIDE = { ladrillo: 2.4, revoco: 4, tejado: 3, asfalto: 5, acera: 3, hierba: 4, tierra: 4, granito: 4, empedrado: 3 };
export function creaObrador(g, op, comarca) {
  const lista = [], salas = [], focos = [], rot = []; let t = 0;
  /** solo: vuelve a dibujarlo sin repetir choques, suelos, puertas ni gente (para reformas). */
  function levanta(s, solo = false) {
    s.hecho = true; let seco = solo; if (solo) { s.g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); g.scene.remove(s.g); } const c = Math.cos(s.yaw), n = Math.sin(s.yaw), M = {}, Y0 = typeof s.y === 'function' ? s.y() : s.y ?? g.hgt(s.x, s.z), G = new T.Group(); G.name = 'sitio-' + s.id; s.g = G; if (!solo) s.gente = []; s.y = Y0; s.puesto ??= new Set();
    // local (x a la derecha, z al frente) → mundo
    const W = (x, z) => [s.x + x * c + z * n, s.z - x * n + z * c], mol = (k) => M[k] ??= new Molde();
    const k = { s, W, Y0, mol, Molde, ang: s.yaw, g: G, movil: [],
      /** Caja: material, centro abajo, medidas, color; o.ch = choca, o.piso = se pisa por encima, o.ry = giro. */
      caja(m, x, y, z, w, h, d, col, o = {}) { mol(m).caja(x, y, z, w, h, d, col, o.ry || 0, o.rx || 0, o.rz || 0); if (o.ch !== false && (o.ch || h > .5)) k.muro(x, z, w, d, y + h, o.ry, y); if (o.piso) k.suelo(x, y + h, z, w, d, o.ry); return k; },
      muro(x, z, w, d, alto = 50, ry = 0, desde = 0) { if (seco) return k; const [X, Z] = W(x, z), a = s.yaw + ry, b = { x: X, z: Z, hw: w / 2, hd: d / 2, c: Math.cos(a), s: -Math.sin(a), top: Y0 + alto - .25, nx: 1, ...(desde > .8 && { bot: Y0 + desde, alto: desde > 2 }) }, r = Math.hypot(b.hw, b.hd); g.bGrid.add(X - r, Z - r, X + r, Z + r, b); return k; },
      tubo(m, x, y, z, r1, r2, h, col, seg = 10, ch = true) { mol(m).tubo(x, y, z, r1, r2, h, col, 0, 0, 0, seg); if (ch && !seco) { const [X, Z] = W(x, z); { const q = g.addCirc(X, Z, Math.max(r1, .15), Y0 + y + h); if (y > .8) { q.bot = Y0 + y; q.alto = y > 2; } } } return k; },
      suelo(x, y, z, w, d, ry = 0) { if (seco) return k; const a = W(x - Math.cos(ry) * w / 2, z + Math.sin(ry) * w / 2), b = W(x + Math.cos(ry) * w / 2, z - Math.sin(ry) * w / 2); comarca.piso(a[0], a[1], Y0 + y, b[0], b[1], Y0 + y, d); return k; },
      /** Rampa o escalera pisable de (x0,z0,y0) a (x1,z1,y1). */
      rampa(x0, y0, z0, x1, y1, z1, ancho) { if (seco) return k; const a = W(x0, z0), b = W(x1, z1); comarca.piso(a[0], a[1], Y0 + y0, b[0], b[1], Y0 + y1, ancho); return k; },
      /** Planta de un edificio: solo se pisa desde su altura, así que debajo se puede andar (suelo() sube siempre arriba). */
      planta(x, y, z, w, d, ry = 0, y1 = y) { if (seco) return k; const [X, Z] = W(x, z), a = s.yaw + ry; g.addPlat({ x: X, z: Z, hw: w / 2, hd: d / 2, c: Math.cos(a), s: -Math.sin(a), y0: Y0 + y, y1: Y0 + y1 }); return k; },
      /** Escalera de planta(): del pie (x0,z0,y0) a lo alto (x1,z1,y1). hueca: solo los peldaños, sin macizo debajo. */
      sube(m, x0, y0, z0, x1, y1, z1, ancho, col, hueca = false) { const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0), N = Math.max(1, Math.ceil(Math.abs(y1 - y0) / .2)); for (let i = 0; i < N; i++) { const u = (i + .5) / N, h = (y1 - y0) * (i + 1) / N; mol(m).caja(x0 + (x1 - x0) * u, hueca ? y0 + h - .12 : Math.min(y0, y0 + h - .2), z0 + (z1 - z0) * u, L / N + .03, hueca ? .12 : Math.max(.2, h), ancho, col, ry); } return k.planta((x0 + x1) / 2, y0, (z0 + z1) / 2, L + .1, ancho, ry, y1); },
      /** Algo que se añade después (una reforma): sus choques y puertas se ponen solo la primera vez. */
      nuevo(id, f) { const ant = seco; seco = s.puesto.has(id); s.puesto.add(id); f(); seco = ant; return k; }, get solo() { return seco; },
      escalera(m, x, z0, z1, y0, y1, ancho, col) { const N = Math.ceil(Math.abs(y1 - y0) / .19); for (let i = 0; i < N; i++) { const u = (i + .5) / N, h = (y1 - y0) * (i + 1) / N; mol(m).caja(x, y0 + h - .19, z0 + (z1 - z0) * u, ancho, .19, Math.abs(z1 - z0) / N + .02, col); } return k.rampa(x, y0, z0, x, y1, z1, ancho); },
      valla(P, h = 2.4, col = '#8d9499', alambre = false) { for (let i = 0; i + 1 < P.length; i++) { const [a, b] = P[i], [e, f] = P[i + 1], L = Math.hypot(e - a, f - b), q = Math.ceil(L / 4), ry = Math.atan2(-(f - b), e - a); for (let j = 0; j <= q; j++) { const x = a + (e - a) * j / q, z = b + (f - b) * j / q; mol('').caja(x, 0, z, .08, h, .08, col); } for (const y of [.1, h * .5, h - .06]) mol('').caja((a + e) / 2, y, (b + f) / 2, L, .05, .04, col, ry); mol('malla').caja((a + e) / 2, .08, (b + f) / 2, L, h - .1, .012, col, ry); if (alambre) for (const y of [.14, .3]) mol('').caja((a + e) / 2, h + y, (b + f) / 2, L, .025, .025, '#b8bec3', ry); k.muro((a + e) / 2, (b + f) / 2, L, .3, h + .2, ry); } return k; },
      cartel(txt, x, y, z, ancho, fondo = '#1d3f73', tinta = '#fff', ry = 0, doble = false) { const q = document.createElement('canvas'); q.width = 512; q.height = 128; const C = q.getContext('2d'); C.fillStyle = fondo; C.fillRect(0, 0, 512, 128); C.strokeStyle = tinta; C.lineWidth = 5; C.strokeRect(8, 8, 496, 112); C.fillStyle = tinta; C.textAlign = 'center'; C.textBaseline = 'middle'; let f = 70; do C.font = `700 ${f}px "Barlow Condensed","Arial Narrow",sans-serif`; while (C.measureText(txt).width > 470 && (f -= 4) > 18); C.fillText(txt, 256, 67); const X = new T.CanvasTexture(q); X.colorSpace = T.SRGBColorSpace; X.anisotropy = 4; const o = new T.Mesh(new T.PlaneGeometry(ancho, ancho / 4), new T.MeshBasicMaterial({ map: X, side: 0 })); o.position.set(x, y, z); o.rotation.y = ry; G.add(o); if (doble) { const o2 = o.clone(); o2.rotation.y += Math.PI; G.add(o2); } return k; },
      /** Luz de color que alumbra de verdad lo que tiene cerca (la suma luces.js en la imagen final). */
      foco(x, y, z, r, col, f = 4) { if (seco) return k; const [X, Z] = W(x, z), c = new T.Color(col); focos.push({ s, x: X, y: Y0 + y, z: Z, r, c: [c.r * f, c.g * f, c.b * f] }); return k; },
      /** Mancha de luz en el suelo: sirve en todos los móviles, también sin efectos. */
      halo(x, y, z, r, col) { const G = new T.CircleGeometry(r, 20).rotateX(-Math.PI / 2).toNonIndexed(), p = G.attributes.position, a = new Float32Array(p.count * 3), c = new T.Color(col); for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i), p.getZ(i)) < r * .5) a.set([c.r, c.g, c.b], i * 3); G.setAttribute('color', new T.BufferAttribute(a, 3)); mol('halo').pon(G, null, x, y, z); return k; },
      /** Rótulo de tubo de neón, sin caja: letra hueca que brilla. */
      rotulo(txt, x, y, z, ancho, col, ry = 0) { const q = document.createElement('canvas'); q.width = 512; q.height = 128; const C = q.getContext('2d'); let f = 96; C.textAlign = 'center'; C.textBaseline = 'middle'; do C.font = `400 ${f}px Anton,"Arial Narrow",sans-serif`; while (C.measureText(txt).width > 450 && (f -= 4) > 18); C.lineJoin = 'round'; for (const [w, a, c] of [[26, .16, col], [15, .3, col], [7, 1, col], [2.4, 1, '#fff']]) { C.lineWidth = w; C.globalAlpha = a; C.strokeStyle = c; C.strokeText(txt, 256, 68); } const X = new T.CanvasTexture(q); X.colorSpace = T.SRGBColorSpace; X.anisotropy = 4; const o = new T.Mesh(new T.PlaneGeometry(ancho, ancho / 4), new T.MeshBasicMaterial({ map: X, transparent: true, depthWrite: false })); rot.push(o.material); o.position.set(x, y, z); o.rotation.y = ry; G.add(o); return k; },
      puerta(x, z, r, label, short, act, y) { if (seco) return null; const [X, Z] = W(x, z), d = { x: X, z: Z, r, label, short, act }; if (y !== undefined) d.y = Y0 + y; g.DOORS.push(d); return d; },
      persona(x, z, yaw, accion, look, y = 0, opt = {}) { if (seco) return null; const p = g.personMesh(look?.[0] ?? g.pickM(g.SHIRTS), look?.[1] ?? g.pickM(g.SKINS), look?.[2] ?? g.pickM(g.PANTS), look?.[3] ?? '#1d1613', opt), [X, Z] = W(x, z); p.position.set(X, Y0 + y + .05, Z); p.rotation.y = s.yaw + yaw; if (accion) p.userData.accion = { n: accion, bucle: true, t: Math.random() * 3, v: .85 + Math.random() * .3 }; g.scene.add(p); s.gente.push(p); return p; },
      /** Algo que se mueve aparte: devuelve el objeto, y f(o, dt, t) se llama cuando está a la vista. */
      suelto(mo, m, x, y, z, f) { const o = new T.Mesh(mo.hecho(MIDE[m] || 0), m === 'luz' ? LUZ : m === 'oro' ? ORO : matDe(m)); o.position.set(x, y, z); G.add(o); if (f) k.movil.push([o, f]); return o; } };
    s.k = k; s.haz(k); for (const m in M) if (M[m].L.length) { const o = new T.Mesh(M[m].hecho(MIDE[m] || 0), m === 'luz' ? LUZ : m === 'neon' ? NEON : m === 'halo' ? HALO : m === 'oro' ? ORO : m === 'cristal' ? CRISTAL : m === 'malla' ? malla() : matDe(m)); o.castShadow = o.receiveShadow = !['luz', 'neon', 'halo', 'cristal', 'malla'].includes(m); o.name = s.id + '-' + m; o.userData.nxP = true; G.add(o); }
    G.position.set(s.x, Y0, s.z); G.rotation.y = s.yaw; G.updateMatrixWorld(true); g.scene.add(G); if (!solo) s.alHacer?.(s);
  }
  let ma = null; const malla = () => { if (ma) return ma; const q = document.createElement('canvas'); q.width = q.height = 32; const C = q.getContext('2d'); C.strokeStyle = '#fff'; C.lineWidth = 2.4; C.beginPath(); C.moveTo(0, 0); C.lineTo(32, 32); C.moveTo(32, 0); C.lineTo(0, 32); C.stroke(); const X = new T.CanvasTexture(q); X.wrapS = X.wrapT = T.RepeatWrapping; ma = new T.MeshLambertMaterial({ vertexColors: true, map: X, transparent: true, side: 2, depthWrite: false, opacity: .8 }); MIDE.malla = .3; return ma; }; MIDE.malla = .3;
  return {
    lista, LUZ, NEON, HALO, focos,
    /** { id, n, x, z, yaw, r (radio), lejos (hasta dónde se ve), haz(k), cada(s, dt, d) } */
    pon(s) { s.yaw ??= 0; s.r ??= 60; s.lejos ??= 900; lista.push(s); return s; }, busca: (id) => lista.find((s) => s.id === id), levanta(s) { if (!s.hecho) levanta(s); return s; }, repinta(s) { if (s.hecho) levanta(s, true); return s; },
    /** Interior: { id, n, ox, oz, w, d, alto, haz(k), sale } → sala del juego (se entra con g.enterRoom(id)). */
    sala(s) {
      const y = g.IY, w = s.w, d = s.d; Object.assign(s, { x: s.ox, z: s.oz, y, yaw: 0, r: 0, sala: true }); levanta(s); const k = s.k; s.g.visible = false;
      for (const [x, z, a, b] of [[0, -d / 2 - .2, w, .4], [0, d / 2 + .2, w, .4], [-w / 2 - .2, 0, .4, d], [w / 2 + .2, 0, .4, d]]) k.muro(x, z, a, b, 6);
      const plat = g.addPlat({ x: s.ox, z: s.oz, hw: w / 2, hd: d / 2, y0: y, clamp: true }); g.ROOMS[s.id] = { id: s.id, ox: s.ox, oz: s.oz, w, d, plat, spawn: { x: s.ox + (s.sx ?? 0), z: s.oz + (s.sz ?? d / 2 - 2) } }; if (g.ROOM_NAMES) g.ROOM_NAMES[s.id] = s.n; salas.push(s); return s;
    },
    /** En nuestras salas las paredes son de verdad: la cámara se queda siempre del lado de dentro. */
    encuadra(cam) { const s = salas.find((q) => q.ve); if (!s) return false; const p = g.player, c = cam.position, y = p.y + 1.5; let k = 1; for (const [a, b, m] of [[c.x - s.ox, p.x - s.ox, s.w / 2 - .5], [c.z - s.oz, p.z - s.oz, s.d / 2 - .5]]) if (Math.abs(a) > m && Math.abs(a - b) > .01) k = Math.min(k, Math.max(.12, (Math.sign(a) * m - b) / (a - b))); if (k < 1) { c.set(p.x + (c.x - p.x) * k, y + (c.y - y) * k + (1 - k) * .5, p.z + (c.z - p.z) * k); cam.lookAt(p.x, y, p.z); cam.updateMatrixWorld(); } return true; },
    /** Puerta dentro de una sala; a = [x, z] de la calle a la que lleva (o nada: por donde se entró). */
    salida(s, x, z, label, a) { g.DOORS.push({ room: s.id, x: s.ox + x, z: s.oz + z, r: 1.9, label, short: 'SALIR', act: () => { if (a) g.S.ret = typeof a === 'function' ? a() : { x: a[0], z: a[1] }; g.exitRoom(); } }); },
    antes(dt, noche) {
      CRISTAL.emissive.setRGB(1, .72, .38); CRISTAL.emissiveIntensity = .4 * noche; for (const s of salas) { const ve = g.S.inside === s.id; if (ve !== s.ve) { s.ve = ve; s.g.visible = ve; for (const q of s.gente) q.visible = ve; if (ve) s.entra?.(s); else s.sale?.(s); } if (ve) { for (const [o, f] of s.k.movil) f(o, dt, t); s.cada?.(s, dt); } }
      t += dt; LUZ.color.setScalar(.35 + .75 * noche); { const v = .8 + noche * (op.directo ? .3 : 1.9) * (1 + .05 * Math.sin(t * 9) * Math.sin(t * 2.3)); NEON.color.setScalar(v); HALO.color.setScalar(noche * (op.directo ? .3 : .12)); for (const m of rot) m.color.setScalar(.9 + (v - .8) * .3); } ORO.color.setScalar(1 - .62 * noche); const p = g.cine ? g.camera.position : g.player, V = op.directo ? .75 : 1; let una = null, cer = 1e9;
      for (const s of lista) { const d = Math.hypot(s.x - p.x, s.z - p.z) - s.r; if (!s.hecho) { if (d < cer && d < s.lejos * V && !g.S.inside) { una = s; cer = d; } continue; } const ve = d < s.lejos * V * 1.05 && !g.S.inside; s.g.visible = ve; const cerca = d < (op.directo ? 70 : 130); for (const q of s.gente) q.visible = ve && cerca && !s.vacio; if (ve) { if (d < 300) for (const [o, f] of s.k.movil) f(o, dt, t); s.cada?.(s, dt, d + s.r, noche); } }
      if (una) levanta(una); // uno por fotograma, el más cercano primero
    },
  };
}
