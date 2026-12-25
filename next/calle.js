// Lo que se ve de cerca en la calle: sombra bajo personas y coches cuando no hay sombras de verdad (móvil),
// contenedores con forma en lugar de cajas y coches de calle en lugar de los de juguete, con el color que pide el juego.
const T = window.THREE;
const MAXS = 48, MAXC = 36, COLOR = ['#2f6b3a', '#d9ab1e', '#235a9c', '#6d7173'];

function mancha(largo) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), im = x.createImageData(64, 64);
  for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const u = Math.abs(i / 31.5 - 1), v = Math.abs(j / 31.5 - 1), d = largo ? Math.hypot(Math.max(0, u - .55) / .45, Math.max(0, v - .72) / .28) : Math.hypot(u, v), a = Math.max(0, 1 - d); im.data[(j * 64 + i) * 4 + 3] = 255 * a * a * (3 - 2 * a); }
  x.putImageData(im, 0, 0); return new T.CanvasTexture(c);
}
function contenedor() { // cuba con costillas, tapa curva, asas y ruedas: algo mayor que la caja del juego, que queda dentro
  const L = [], pon = (g, x, y, z, t, cierra = 0) => { g = g.toNonIndexed(); const p = g.attributes.position; if (cierra) for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { p.setX(i, p.getX(i) * cierra); p.setZ(i, p.getZ(i) * cierra); } g.translate(x, y, z); g.computeVertexNormals(); const c = new Float32Array(g.attributes.position.count * 3).fill(t); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.deleteAttribute('uv'); L.push(g); };
  pon(new T.BoxGeometry(1.4, 1.12, 1.1), 0, .72, 0, 1, .955);
  for (const x of [-.45, -.15, .15, .45]) for (const z of [-1, 1]) pon(new T.BoxGeometry(.07, .9, .05), x, .72, z * .55, .86);
  pon(new T.BoxGeometry(1.5, .07, 1.2), 0, 1.3, 0, .72);
  const tapa = new T.CylinderGeometry(.6, .6, 1.46, 12, 1, false, -Math.PI / 2, Math.PI); tapa.rotateZ(Math.PI / 2); tapa.rotateX(-Math.PI / 2); tapa.scale(1, .42, 1); tapa.computeBoundingBox(); if (tapa.boundingBox.max.y < .1) tapa.rotateX(Math.PI); pon(tapa, 0, 1.33, 0, 1.12);
  for (const x of [-.78, .78]) pon(new T.BoxGeometry(.1, .06, .5), x, 1.05, 0, .16);
  for (const x of [-.52, .52]) for (const z of [-.38, .38]) { const r = new T.CylinderGeometry(.1, .1, .07, 10); r.rotateZ(Math.PI / 2); pon(r, x, .1, z, .08); }
  const n = L.reduce((s, g) => s + g.attributes.position.count, 0), geo = new T.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) { const a = new Float32Array(n * 3); let o = 0; for (const g of L) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } geo.setAttribute(k, new T.BufferAttribute(a, 3)); }
  return geo;
}

export function creaCalle(g, op) {
  const M = new T.Matrix4(), Q = new T.Quaternion(), QI = new T.Quaternion(), E = new T.Vector3(), P = new T.Vector3(), Y = new T.Vector3(0, 1, 0), C = new T.Color(), pintados = {}, domin = {};
  const alza = new Map(); let coches = null, gente = null, cubos = null, lista = null, vivos = [], t = 0, tc = 0;
  function empieza() {
    const plano = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m = (l, o) => new T.MeshBasicMaterial({ map: mancha(l), color: 0, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    coches = new T.InstancedMesh(plano, m(true, .8), MAXS); gente = new T.InstancedMesh(plano.clone(), m(false, .85), MAXS);
    cubos = new T.InstancedMesh(contenedor(), new T.MeshLambertMaterial({ vertexColors: true }), MAXC); cubos.castShadow = cubos.receiveShadow = true;
    for (const x of [coches, gente, cubos]) { x.frustumCulled = false; x.count = 0; g.scene.add(x); } coches.renderOrder = gente.renderOrder = 1;
    // los contenedores del juego se reconocen por su medida exacta; los que van seguidos son del mismo grupo
    lista = []; let a = null, k = 0; for (const b of g.blds) if (b.hw === .65 && b.hd === .5) { k = a && Math.hypot(b.x - a.x, b.z - a.z) < 4.6 ? k + 1 : 0; a = b; lista.push([b, k % 4]); }
  }
  // el color que más chapa ocupa en la textura de un coche de calle
  function chapa(s, i) {
    if (domin[i]) return domin[i]; const cv = s.mat.map.image, d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, p = s.geo.attributes.position, uv = s.geo.attributes.uv, cuenta = {}, a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
    for (let j = 0; j < p.count; j += 3) { a.fromBufferAttribute(p, j); b.fromBufferAttribute(p, j + 1).sub(a); c.fromBufferAttribute(p, j + 2).sub(a); const u = (uv.getX(j) + uv.getX(j + 1) + uv.getX(j + 2)) / 3, v = (uv.getY(j) + uv.getY(j + 1) + uv.getY(j + 2)) / 3, o = (Math.min(cv.height - 1, v * cv.height | 0) * cv.width + Math.min(cv.width - 1, u * cv.width | 0)) * 4;
      if (Math.max(d[o], d[o + 1], d[o + 2]) < 60 || Math.min(d[o], d[o + 1], d[o + 2]) > 252) continue; const k = (d[o] >> 4) + ',' + (d[o + 1] >> 4) + ',' + (d[o + 2] >> 4), e = cuenta[k] ??= [0, d[o], d[o + 1], d[o + 2]]; e[0] += b.cross(c).length(); }
    return domin[i] = Object.values(cuenta).sort((x, y) => y[0] - x[0])[0]?.slice(1) || [200, 200, 200];
  }
  function pinta(s, i, color) {
    const k = i + color; if (pintados[k]) return pintados[k]; const D = chapa(s, i), cv = document.createElement('canvas'), A = cv.width = cv.height = 256, x = cv.getContext('2d'); x.drawImage(s.mat.map.image, 0, 0, A, A);
    const im = x.getImageData(0, 0, A, A), d = im.data, n = parseInt(color.slice(1), 16), R = [n >> 16, (n >> 8) & 255, n & 255], lD = Math.hypot(...D);
    for (let o = 0; o < d.length; o += 4) { const l = Math.hypot(d[o], d[o + 1], d[o + 2]); if (l < 30) continue; const cs = (d[o] * D[0] + d[o + 1] * D[1] + d[o + 2] * D[2]) / (l * lD), w = Math.min(1, Math.max(0, (cs - .955) / .03)) * Math.min(1, Math.max(0, (l / lD - .35) / .2)); if (!w) continue; const q = Math.min(1.35, l / lD); for (let c = 0; c < 3; c++) d[o + c] += (Math.min(255, R[c] * q + 6) - d[o + c]) * w; }
    x.putImageData(im, 0, 0); const mat = s.mat.clone(); mat.onBeforeCompile = s.mat.onBeforeCompile; mat.map = new T.CanvasTexture(cv); mat.map.flipY = false; mat.map.colorSpace = s.mat.map.colorSpace; mat.map.anisotropy = 4; window.STREET.mats.push(mat); return pintados[k] = mat;
  }
  // lo que se ve aparcado en un pueblo: blancos, grises y negros, y algún rojo o azul
  const CHAPAS = ['#e3e3de', '#8b8f93', '#e3e3de', '#1d1d1f', '#c9c9c4', '#6a6f75', '#13284d', '#8b8f93', '#7d1f1b', '#e3e3de', '#3a3d40', '#5b6b60'];
  function cambia(c) {
    if (c.nxF) return; // ya lleva carrocería de la flota
    if (c.street && !c.nxPinta && window.STREET?.ready && !c.real && !c.burnt) { const L = window.STREET.list, i = L.findIndex((m) => m.mat === c.mesh.material); if (i >= 0) { c.nxPinta = true; c.mesh.material = pinta(L[i], i, CHAPAS[Math.floor(c.hueco ? Math.abs(Math.sin(c.x * 3.1 + c.z * 1.7)) * CHAPAS.length : Math.random() * CHAPAS.length)]); } return; }
    const S = window.STREET, cg = c.mesh.geometry?.userData.cg; if (!S?.ready || !cg || !/^#[0-9a-f]{6}$/i.test(cg[0]) || c.police || c.bike || c.isTruck || c.burnt || !['civil', 'hatch', 'suv', 'van'].includes(cg[1])) return;
    const N = S.list.length, i = cg[1] === 'van' ? N - 2 : cg[1] === 'suv' ? N - 1 : Math.floor(Math.abs(Math.sin(parseInt(cg[0].slice(1), 16) + (cg[1] === 'hatch' ? 3 : 0))) * 97) % Math.max(1, N - 3), s = S.list[i]; if (!s) return;
    c.mesh.geometry = s.geo; c.mesh.material = pinta(s, i, cg[0]);
  }
  // el juego pone a la gente a 8 cm del terreno, pero dibuja la calle entre 20 y 35 más arriba (next/suelo.js): se les veían los pies hundidos
  function pisa(v) {
    const x = v.position.x, z = v.position.z, d = v.userData, k = Math.round(x * 4) * 1e5 + Math.round(z * 4); if (d.nxK !== k) { d.nxK = k; d.nxA = g.firme ? g.firme(x, z) : 0; }
    const y = v.position.y, h = g.hgt(x, z); if (!d.nxA || y < h - .05 || y > h + d.nxA) return; alza.set(v, y); v.position.y = h + d.nxA; v.updateMatrixWorld?.(true);
  }
  return {
    viste: cambia,
    get n() { return { coches: coches?.count, gente: gente?.count, cubos: cubos?.count, total: lista?.length }; },
    antes(dt, cam, noche) {
      if (!g.blds) return; if (!coches) empieza(); const p = cam.position;
      if ((t -= dt) <= 0) { t = .25; vivos = []; if (op.calle) for (const c of g.cars) if (Math.abs(c.x - p.x) + Math.abs(c.z - p.z) < 260) cambia(c);
        const mira = (o) => { if (o.userData.sk) { if (vivos.length < MAXS && Math.hypot(o.position.x - p.x, o.position.z - p.z) < 45) vivos.push(o); } else if (o.isGroup) o.children.forEach(mira); }; g.scene.children.forEach(mira); }
      if ((tc -= dt) <= 0) { tc = .8; let n = 0; if (op.calle) for (const [b, k] of lista) { if (n >= MAXC || Math.hypot(b.x - p.x, b.z - p.z) > 95) continue; cubos.setMatrixAt(n, M.compose(P.set(b.x, b.top - 1.3, b.z), Q.setFromAxisAngle(Y, Math.atan2(-b.s, b.c)), E.setScalar(1))); cubos.setColorAt(n++, C.set(COLOR[k])); }
        cubos.count = n; if (n) { cubos.instanceMatrix.needsUpdate = true; cubos.instanceColor.needsUpdate = true; } }
      if (op.calle && !g.S.inside) for (const v of vivos) if (v.visible && v.parent === g.scene) pisa(v);
      cubos.visible = !g.S.inside; const hay = op.calle && !g.renderer.shadowMap.enabled; coches.visible = gente.visible = hay; if (!hay) return;
      const s = g.sun.position, o = g.sun.target.position, a = Math.atan2(o.x - s.x, o.z - s.z), dia = 1 - noche; let n = 0;
      for (const c of g.cars) { const m = c.mesh; if (n >= MAXS || !m.visible || c.bike || Math.hypot(c.x - p.x, c.z - p.z) > 70) continue; P.copy(m.position); P.y += .05; P.x += Math.sin(a) * .22 * dia; P.z += Math.cos(a) * .22 * dia; coches.setMatrixAt(n++, M.compose(P, m.quaternion, E.set(2.7, 1, 5.3))); }
      coches.count = n; if (n) coches.instanceMatrix.needsUpdate = true; n = 0;
      for (const v of vivos) { if (!v.visible || !v.parent) continue; const L = .85 + .9 * dia; P.copy(v.position); const x = P.x, z = P.z; // la mancha se inclina con la cuesta: plana se quedaba medio enterrada
        P.y += .04; if (!g.S.inside && v.parent === g.scene) { const hx = g.hgt(x + .6, z) - g.hgt(x - .6, z), hz = g.hgt(x, z + .6) - g.hgt(x, z - .6), dx = Math.sin(a) * (L - .85) * .5, dz = Math.cos(a) * (L - .85) * .5; P.x += dx; P.z += dz; P.y += (hx * dx + hz * dz) / 1.2; QI.setFromUnitVectors(Y, E.set(-hx, 1.2, -hz).normalize()); } else QI.identity();
        gente.setMatrixAt(n++, M.compose(P, QI.multiply(Q.setFromAxisAngle(Y, a)), E.set(.95, 1, L))); }
      gente.count = n; if (n) gente.instanceMatrix.needsUpdate = true;
    },
    despues() { for (const [v, y] of alza) v.position.y = y; alza.clear(); if (coches) coches.visible = gente.visible = false; },
  };
}

/** Quita de en medio los postes y troncos que pisan la calzada: con el mapa real, alguno caía dentro del carril. Devuelve cuántos. */
export function despeja(g) { let n = 0; for (const c of g.circs ?? []) { if (c.r > .6) continue; const q = g.nearSeg(c.x, c.z, 6, (s) => s.drive && s.w > 3.4); if (!q) continue; const s = q.s, d = Math.abs((c.x - s.ax) * s.dz - (c.z - s.az) * s.dx); if (d < s.w / 2 - .1 + c.r) { c.r = 0; c.top = -1e9; n++; } } return n; }
