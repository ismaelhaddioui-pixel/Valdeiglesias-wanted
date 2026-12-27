// Hierba en 3D alrededor de la cámara, solo donde la ortofoto dice que hay verde o rastrojo: ni en calles ni dentro de casas.
const T = window.THREE;
import { foto, fotoComarca } from './foto.js';
const N = { bajo: 0, medio: 5200, alto: 11000, ultra: 15000 }, R = 34, PASO = 6;

function mata() { // nueve briznas curvas en abanico
  const p = [], n = [], k = [], ix = []; let s = 7; const az = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let b = 0; b < 9; b++) { const a = b * 2.4 + az(), r = az() * .2, x = Math.cos(a * 3) * r, z = Math.sin(a * 3) * r, h = .16 + az() * .2, w = .011 + az() * .008, cu = .05 + az() * .13, cx = Math.cos(a), cz = Math.sin(a), i = p.length / 3;
    for (const [t, f] of [[0, 1], [.55, .8], [1, 0]]) for (const l of t === 1 ? [0] : [-1, 1]) { p.push(x - cz * w * f * l + cx * cu * t * t, h * t, z + cx * w * f * l + cz * cu * t * t); n.push(cx * .35, 1, cz * .35); k.push(t); }
    ix.push(i, i + 1, i + 2, i + 1, i + 3, i + 2, i + 2, i + 3, i + 4); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('alto', new T.Float32BufferAttribute(k, 1)); g.setIndex(ix); return g;
}
const dentro = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };

/** Pavimento de los sitios construidos: ahí no crece nada. */
const enPiso = (E, x, z) => { for (const k of ['central', 'base', 'pista', 'mansion']) { const e = E?.[k]; if (e && Math.abs(x - e[0]) < e[2] && Math.abs(z - e[1]) < e[3]) return true; } return false; };
export function creaHierba(g, op) {
  let px = null, malla = null, cx = 1e9, cz = 1e9; const u = { tie: { value: 0 }, yo: { value: new T.Vector3() } }, celdas = new Map(), casas = new Map(), M = new T.Matrix4(), Q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), P = new T.Vector3(), E = new T.Vector3(), C = new T.Color();
  let F = null; foto().then((f) => { if (f) { F = f; px = f.px; } }); let F2 = null; if (g.COM && !op.recorta) fotoComarca(g.COM.foto).then((f) => { F2 = f; });
  const alea = (x, z, k) => { const v = Math.sin(x * 127.1 + z * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
  function empieza() {
    for (const b of g.blds) { const r = Math.hypot(b.hw, b.hd) + 1; for (let i = Math.floor((b.x - r) / 24); i <= (b.x + r) / 24; i++) for (let j = Math.floor((b.z - r) / 24); j <= (b.z + r) / 24; j++) { const k = i + ',' + j; if (!casas.has(k)) casas.set(k, []); casas.get(k).push(b); } }
    const m = new T.MeshLambertMaterial({ side: T.DoubleSide });
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = 'attribute float alto; varying float vA; uniform float tie; uniform vec3 yo;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(vec3(normal.x, 1.6, normal.z));').replace('#include <project_vertex>', `vA = alto; vec4 gw = instanceMatrix * vec4(transformed, 1.); float vi = sin(gw.x * .7 + gw.z * .5 + tie * 1.9) * .6 + sin(gw.x * 2.1 - gw.z * 1.7 + tie * 3.7) * .4; gw.xz += vec2(.055, .03) * vi * alto * alto;
      vec2 pi = gw.xz - yo.xz; float ap = smoothstep(.75, .1, length(pi)); gw.xz += normalize(pi + 1e-4) * ap * .16 * alto; gw.y -= ap * .13 * alto; gw.y -= smoothstep(${(R * .6).toFixed(1)}, ${R.toFixed(1)}, distance(gw.xz, cameraPosition.xz)) * .4; vec4 mvPosition = viewMatrix * gw; gl_Position = projectionMatrix * mvPosition;`);
      s.fragmentShader = 'varying float vA;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(.42, 1.35, vA);').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); };
    malla = new T.InstancedMesh(mata(), m, N.ultra); malla.count = 0; malla.frustumCulled = false; malla.receiveShadow = true; malla.castShadow = false; malla.visible = false; malla.instanceColor = new T.InstancedBufferAttribute(new Float32Array(N.ultra * 3), 3); g.scene.add(malla);
  }
  function celda(i, j) { // matas de un cuadro de 6 × 6 m; se calcula una vez y se guarda
    const k = i + ',' + j; let v = celdas.get(k); if (v) return v; v = []; const n = 170;
    for (let q = 0; q < n; q++) { const x = (i + alea(i, j, q)) * PASO, z = (j + alea(i, j, q + .5)) * PASO, fuera = Math.max(Math.abs(x), Math.abs(z)) > 700 && F.en(x, z) < 0, o = fuera ? F2?.en(x, z) ?? -1 : F.en(x, z); if (o < 0) continue;
      const px1 = fuera ? F2.px : px; if (fuera && (g.COM.enLago(x, z) || g.COM.llano(x, z) < g.COM.agua + .4 && g.COM.enLago(x + 9, z + 9))) continue; const r = px1[o], ve = px1[o + 1], az = px1[o + 2], verde = (ve - Math.max(r, az)) / (ve + 9), seco = (r - az) / (r + 9); const p = verde > -.02 || (r < 62 && ve >= r) ? .95 : seco > .2 && seco < .42 && r < 150 ? .35 : 0; if (alea(j, i, q) > p) continue;
      if (g.roadHitEx(x, z, 2.7) || api.tapa?.(x, z) || (g.COM && enPiso(g.COM.expl, x, z))) continue; if ((casas.get(Math.floor(x / 24) + ',' + Math.floor(z / 24)) || []).some((h) => h.real ? dentro(h.real, x, z) : Math.abs((x - h.x) * h.c + (z - h.z) * h.s) < h.hw + .2 && Math.abs(-(x - h.x) * h.s + (z - h.z) * h.c) < h.hd + .2)) continue;
      const e = (verde > .03 ? .8 : .6) + alea(q, i, j) * .7, l = .75 + alea(q, j, i) * .5; const lu = Math.min(.62, .2 + (r + ve + az) / 765 * .7) * l, T3 = verde > .0 ? [.62, .74, .3] : [.86, .72, .42]; v.push([x, g.hgt(x, z) - .02, z, alea(i, q, j) * 6.28, e, T3[0] * lu, T3[1] * lu, T3[2] * lu]); }
    if (celdas.size > 700) celdas.delete(celdas.keys().next().value); celdas.set(k, v); return v;
  }
  const api = { /** Dónde no crece (patios y casas del jugador): lo pone finca.js. */ tapa: null, limpia() { celdas.clear(); cx = 1e9; }, get n() { return malla?.count || 0; },
    antes(dt, cam) {
      const max = op.hierba ? N[op.nivel] ?? 0 : 0; if (!max || !px || g.S.inside || !g.blds) { if (malla) malla.visible = false; return; }
      if (!malla) empieza(); u.tie.value += dt; u.yo.value.set(g.player.x, 0, g.player.z); const x = cam.position.x, z = cam.position.z; malla.visible = cam.position.y - g.hgt(x, z) < 25;
      if (!malla.visible || Math.hypot(x - cx, z - cz) < 3) return;
      let falta = 0, n = 0; const r = Math.ceil(R / PASO), i0 = Math.floor(x / PASO), j0 = Math.floor(z / PASO), t0 = performance.now(), den = max / N.ultra;
      for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { if (Math.hypot(i, j) * PASO > R + 3) continue; if (performance.now() - t0 > Math.max(4, dt * 150) && !celdas.has((i0 + i) + ',' + (j0 + j))) { falta++; continue; } const L2 = celda(i0 + i, j0 + j), c = Math.ceil(L2.length * den);
        for (let q = 0; q < c && n < max; q++) { const v = L2[q]; malla.setMatrixAt(n, M.compose(P.set(v[0], v[1], v[2]), Q.setFromAxisAngle(Y, v[3]), E.setScalar(v[4]))); malla.setColorAt(n++, C.setRGB(v[5], v[6], v[7], T.SRGBColorSpace)); } }
      malla.count = n; malla.instanceMatrix.needsUpdate = malla.instanceColor.needsUpdate = true; if (!falta) { cx = x; cz = z; }
    },
    apaga() { if (malla) malla.visible = false; } };
  return api;
}
