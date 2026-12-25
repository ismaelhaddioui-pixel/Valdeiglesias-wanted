// Quien habla sale dibujado: la cabeza del personaje, agrandada y pasada a ilustración (manchas planas, tinta negra). Sale del mismo muñeco que ves en la calle.
const T = globalThis.window?.THREE, D = globalThis.document;
/** «Fonsi: «…»» → 'Fonsi'. */
export const quien = (t) => /^([^:«»]{2,26}): «/.exec(t ?? '')?.[1] ?? null;
/** Foto (rgba lineal, de abajo arriba) → dibujo: se alisa, se queda en pocos tonos y se le repasan los bordes. */
export function dibuja(px, L, fondo) {
  const N = L * L, R = new Float32Array(N * 3), al = new Uint8Array(N), s = (v) => Math.pow(v / 255, 1 / 2.2); for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) { const i = ((L - 1 - y) * L + x) * 4, k = y * L + x; al[k] = px[i + 3] > 90 ? 1 : 0; for (let q = 0; q < 3; q++) R[k * 3 + q] = s(px[i + q]); }
  const lu = new Float32Array(N), o = new Uint8ClampedArray(N * 4), S = new Float32Array(N * 3), r = Math.max(1, L / 110 | 0); // alisado que respeta los bordes (el cuadrante más uniforme)
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) { const k = y * L + x; if (!al[k]) continue; let mv = 1e9, best = null; for (const [a, b] of [[-r, -r], [0, -r], [-r, 0], [0, 0]]) { let n = 0, m = [0, 0, 0], l1 = 0, l2 = 0; for (let j = 0; j <= r; j++) for (let i = 0; i <= r; i++) { const X = x + a + i, Y = y + b + j; if (X < 0 || Y < 0 || X >= L || Y >= L || !al[Y * L + X]) continue; const q = (Y * L + X) * 3, l = R[q] * .3 + R[q + 1] * .59 + R[q + 2] * .11; m[0] += R[q]; m[1] += R[q + 1]; m[2] += R[q + 2]; l1 += l; l2 += l * l; n++; } if (!n) continue; const v = l2 / n - (l1 / n) ** 2; if (v < mv) { mv = v; best = m.map((c) => c / n); } } if (!best) continue; S.set(best, k * 3); lu[k] = best[0] * .3 + best[1] * .59 + best[2] * .11; }
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
    const k = y * L + x, i = k * 4, X0 = Math.max(0, x - 1), X1 = Math.min(L - 1, x + 1), Y0 = Math.max(0, y - 1) * L, Y1 = Math.min(L - 1, y + 1) * L; const g1 = Math.hypot(lu[y * L + X1] - lu[y * L + X0], lu[Y1 + x] - lu[Y0 + x]); let bor = 0; for (const d of [2, 3]) for (const [a, b] of [[d, 0], [-d, 0], [0, d], [0, -d]]) { const u = x + a, v = y + b; if (u >= 0 && v >= 0 && u < L && v < L && al[v * L + u] !== al[k]) bor = 1; }
    if (!al[k]) { if (bor) { o[i + 3] = 255; } else if (fondo) { o[i] = fondo[0]; o[i + 1] = fondo[1]; o[i + 2] = fondo[2]; o[i + 3] = 255; } continue; }
    const l = Math.max(.02, lu[k]), t = l * 5, f = Math.floor(t), e = Math.min(1, Math.max(0, (t - f - .42) * 7)), q = (f + e + .35) / 5 * 1.12, tin = bor ? 0 : 1 - Math.min(1, Math.max(0, (g1 - .1) * 7)) * .85; for (let c = 0; c < 3; c++) { const v = S[k * 3 + c] / l, sat = 1 + (v - 1) * 1.45; o[i + c] = Math.max(0, sat) * q * tin * 255; } o[i + 3] = 255;
  } return o;
}
const PAL = ['#d8451f', '#1f6f7c', '#c8962a', '#6a2f73', '#2d6a43', '#a81f3f', '#2b4f8c', '#8a5a2a'], h0 = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };

export function creaRetratos(g, op, { gente, extra }) {
  const cache = new Map(), falta = new Map(), st = D.createElement('style'), A = D.createElement('img'), B = D.createElement('img'); let t = 0, ha = '', hb = ''; A.id = 'nxRd'; B.id = 'nxRh'; A.alt = B.alt = '';
  st.textContent = '#nxRd{position:absolute;bottom:100%;left:max(6px,calc(50vw - 480px));height:min(40vh,300px);aspect-ratio:1;margin-bottom:-52px;display:none;pointer-events:none;z-index:-1;-webkit-mask:linear-gradient(#000 78%,#0000);mask:linear-gradient(#000 78%,#0000)}#nxRd.on{display:block}#nxRh{position:fixed;z-index:8;width:78px;height:78px;object-fit:cover;border:3px solid #000;transform:skewX(-5deg);display:none;pointer-events:none}#nxRh.on{display:block}@media(max-width:560px){#nxRd{height:27vh}#nxRh{width:60px;height:60px}}body.cine #nxRh,body:has(.gta.on) #nxRh{display:none}'; D.head.append(st); D.getElementById('dlg').append(A); D.body.append(B);
  let esc = null, cam = null, rt = null; const LADO = op.directo ? 200 : 288;
  /** Dibuja a un avatar. Devuelve la imagen o null si el modelo aún se está descargando (se puede volver a pedir). */
  function pinta(av, color, limpio = false) {
    const k = av + color + limpio; if (cache.has(k)) return cache.get(k); const M = gente.modelo(av); if (!M) return null; let lista = true; M.root.traverse((o) => { if (o.isSkinnedMesh && o.material.map && !(o.material.map.image?.width > 0)) lista = false; }); if (!lista) return null;
    if (!esc) { esc = new T.Scene(); esc.add(new T.AmbientLight('#cfd8ff', .85)); const a = new T.DirectionalLight('#fff0d8', 3.4), b = new T.DirectionalLight('#7fa8ff', 1.5); a.position.set(2, 2.4, 3); b.position.set(-3, 1, -1.5); esc.add(a, b); cam = new T.PerspectiveCamera(24, 1, .05, 12); rt = new T.WebGLRenderTarget(LADO, LADO, { samples: 0 }); }
    const root = T.SkeletonUtils.clone(M.root), mx = new T.AnimationMixer(root); mx.clipAction(M.porNombre.Idle).play(); mx.update(.4); let ca = null, cu = null; const mats = []; root.traverse((o) => { if (o.isSkinnedMesh) { const m = o.material, n = new T.MeshLambertMaterial({ map: m.map, alphaTest: m.alphaTest, side: m.side }); mats.push(n); o.material = n; o.frustumCulled = false; } if (/^head$/i.test(o.name)) ca = o; if (/^neck/i.test(o.name) && !cu) cu = o; });
    if (ca) ca.scale.setScalar(1.24); root.rotation.y = -.42; esc.add(root); root.updateMatrixWorld(true); const v = new T.Vector3(); (ca ?? root).getWorldPosition(v); cam.position.set(v.x, v.y + .1, v.z + 1.62); cam.lookAt(v.x, v.y + .035, v.z); const r = g.renderer, tm = r.toneMapping, an = r.getRenderTarget(), cc = r.getClearColor(new T.Color()), ca2 = r.getClearAlpha(), sm = r.shadowMap.enabled, au = r.autoClear;
    const px = new Uint8Array(LADO * LADO * 4); try { r.toneMapping = 0; r.autoClear = true; r.setClearColor(0, 0); r.setRenderTarget(rt); r.clear(); r.render(esc, cam); r.readRenderTargetPixels(rt, 0, 0, LADO, LADO, px); } finally { r.setRenderTarget(an); r.toneMapping = tm; r.setClearColor(cc, ca2); r.shadowMap.enabled = sm; r.autoClear = au; } esc.remove(root); root.traverse((o) => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); for (const m of mats) m.dispose();
    const c = D.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = LADO; if (!limpio) { x.fillStyle = color; x.fillRect(0, 0, LADO, LADO); x.fillStyle = '#0003'; for (let i = -4; i < 12; i++) { x.save(); x.translate(i * LADO / 8, 0); x.transform(1, 0, -.35, 1, 0, 0); x.fillRect(0, 0, LADO / 18, LADO); x.restore(); } } const e = D.createElement('canvas'); e.width = e.height = LADO; e.getContext('2d').putImageData(new ImageData(dibuja(px, LADO), LADO, LADO), 0, 0); x.drawImage(e, 0, 0); const u = c.toDataURL('image/webp', .86); cache.set(k, u); return u;
  }
  /** De un nombre, su muñeco: el que esté en escena, el personaje del juego o, si no existe, uno siempre igual para ese nombre. */
  function avatar(n) {
    if (!n) return null; if (n === 'Tú' || n === g.S.name || n === extra.N.prota) return gente.prota; const con = window.__next?.charla?.con; if (/^Vecin[oa]$/.test(n) && con?.g) return gente.cual(con.g.userData);
    const q = g.CHARS.find((c) => c.name === n || c.name?.split(' ').includes(n) || n.includes(c.name)) ?? g.inNPC?.find((c) => c.name === n); if (q?.g?.userData?.look) return gente.cual(q.g.userData); if (!falta.has(n)) { const h = h0(n), ella = /^La |a$/.test(n.split(' ')[0]) || /^La /.test(n); const m = g.personMesh(g.SHIRTS[h % g.SHIRTS.length], g.SKINS[h % g.SKINS.length], g.PANTS[h % g.PANTS.length], ['#1d1613', '#4a3020', '#8a8a86', '#2a2a2c'][h % 4], { mujer: ella }); falta.set(n, m.userData); } return gente.cual(falta.get(n));
  }
  const de = (n, limpio) => { const a = avatar(n); return a ? pinta(a, PAL[h0(n) % PAL.length], limpio) : null; };
  return {
    pinta, de, avatar,
    antes(dt) {
      if (!(dt >= 0) || (t -= Math.max(dt, .016)) > 0) return; t = .12; const dlg = D.getElementById('dlg'), n = dlg.classList.contains('on') ? D.getElementById('dlgN').textContent.trim() : ''; if (n !== ha) { const u = n && de(n, true); if (u || !n) { ha = n; if (u) A.src = u; } A.classList.toggle('on', !!u); }
      const H = D.getElementById('hint'), vis = H.style.opacity > .3 && !n && !g.uiOpen(), w = vis ? quien(H.textContent) : null; if (w !== hb) { const u = w && de(w, false); if (u || !w) { hb = w; if (u) B.src = u; } B.classList.toggle('on', !!u); } if (w && w === hb) { const r = H.getBoundingClientRect(), l = innerWidth < 560 ? 60 : 78; B.style.left = Math.max(6, Math.min(innerWidth - l - 6, r.left + r.width / 2 - l / 2)) + 'px'; B.style.top = Math.max(6, r.top - l - 4) + 'px'; }
    },
  };
}
