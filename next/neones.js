// Neones de los comercios: el marco del rótulo, dos tiras a los lados y su mancha en la acera. Todo el pueblo son dos mallas (dos órdenes de dibujo).
const T = globalThis.window?.THREE;
export const TONOS = ['#ff2f7d', '#08b8ff', '#ffa31a', '#8b4dff', '#18e08a', '#ff4b2b'];
/** De cada cartel colgado en una fachada: su centro, su ancho, su alto y hacia dónde mira. */
export function rotulos(carteles) {
  return carteles.filter((m) => m.parent && m.geometry.parameters.width > .8).map((m) => { const { width: w, height: h } = m.geometry.parameters, p = m.position, r = m.rotation.y; return { x: p.x, z: p.z, y0: p.y - h / 2, y1: p.y + h / 2, w, tx: Math.cos(r), tz: -Math.sin(r), nx: Math.sin(r), nz: Math.cos(r) }; });
}
export function creaNeones(g, op, { obrador }) {
  let hecho = false, m = null, h = null, L = []; const c = new T.Color();
  function monta() {
    const sp = g.ATTACH39?.signs; if (!sp?.length) return; hecho = true; L = rotulos(sp); const p = [], q = [], hp = [], hq = []; const { NEON, HALO } = obrador;
    L.forEach((r, i) => {
      c.set(TONOS[(i * 5 + (i / 6 | 0)) % TONOS.length]); r.c = c.clone(); const { nx, nz } = r;
      const P = (u, y, e) => [r.x + r.tx * u + nx * e, y, r.z + r.tz * u + nz * e], tira = (u0, y0, u1, y1) => { const e = .07, A = P(u0, y0, e), B = P(u1, y0, e), C = P(u1, y1, e), D = P(u0, y1, e); for (const v of [A, B, C, A, C, D]) { p.push(...v); q.push(c.r, c.g, c.b); } };
      const a = r.w / 2 + .05, t = .055, y0 = r.y0 - .06, y1 = r.y1 + .06, su = g.hgt(r.x + nx * .5, r.z + nz * .5); tira(-a, y1, a, y1 + t); tira(-a, y0 - t, a, y0); tira(-a - t, y0 - t, -a, y1 + t); tira(a, y0 - t, a + t, y1 + t); if (i % 3 !== 1) { tira(-a - t, su + .25, -a, y0 - t); tira(a, su + .25, a + t, y0 - t); }
      const N = 9, R = r.w * .62, cy = (k) => { const an = k / N * Math.PI, u = Math.cos(an) * R, d = Math.sin(an) * 2.4 + .1, X = r.x + r.tx * u + nx * d, Z = r.z + r.tz * u + nz * d; return [X, g.hgt(X, Z) + (g.firme?.(X, Z) || 0) + .05, Z]; }, O = [r.x + nx * .3, su + (g.firme?.(r.x + nx * .3, r.z + nz * .3) || 0) + .05, r.z + nz * .3]; for (let k = 0; k < N; k++) { hp.push(...O, ...cy(k), ...cy(k + 1)); hq.push(c.r, c.g, c.b, 0, 0, 0, 0, 0, 0); }
      if (!op.directo) obrador.focos.push({ s: { g: { visible: true } }, x: r.x + nx * 1.1, y: r.y0 - .4, z: r.z + nz * 1.1, r: 9, c: [c.r * 1.5, c.g * 1.5, c.b * 1.5] });
    });
    const hace = (P0, C0, M, n) => { const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P0, 3)); G.setAttribute('color', new T.Float32BufferAttribute(C0, 3)); const o = new T.Mesh(G, M.clone()); o.material.side = 2; o.name = n; o.userData.nxP = true; g.scene.add(o); return o; }; m = hace(p, q, NEON, 'neones'); h = hace(hp, hq, HALO, 'neones-halo');
  }
  return {
    get L() { return L; }, get malla() { return m; },
    antes(noche) { if (!hecho) return monta(); const ve = !g.S.inside && noche > .04; m.visible = h.visible = ve; if (!ve) return; m.material.color.setScalar(noche * (op.directo ? 1.05 : 2.3)); h.material.color.setScalar(noche * (op.directo ? .34 : .16)); },
  };
}
