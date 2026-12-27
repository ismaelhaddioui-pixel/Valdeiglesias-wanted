// Árboles, viñas y piedras del campo. El juego los reparte en 500 mallas por parcelas de 400 m: una orden de dibujo cada una
// y, si asoma una punta, se pinta la parcela entera. Aquí cada especie va en dos mallas (cerca con todas sus caras, lejos con
// veinte) que se rellenan solo con los ejemplares que hay delante de la cámara.
import { canto, granito } from './granito.js';
const T = globalThis.window?.THREE;
const LEJOS = { minimo: 240, bajo: 420, medio: 900, alto: 1800, ultra: 2200 }, FINO = { minimo: 22, bajo: 50, medio: 120, alto: 240, ultra: 320 };

/** ¿Cae dentro de la cuña de vista? (dx, dz) desde la cámara, (fx, fz) hacia dónde mira, c = coseno del medio ángulo. */
export const enCuna = (dx, dz, fx, fz, c, margen = 30) => { const d = Math.hypot(dx, dz); return d < margen || dx * fx + dz * fz > d * c; };

export function creaBosque(g, op) {
  let especies = null, ux = 1e9, uz = 0, ufx = 0, ufz = 0, clave = '', ver = -1; const F = T && new T.Vector3();
  function simple(G, lados) { // misma pieza con menos caras; el tamaño sale de la original
    G.computeBoundingBox(); const b = G.boundingBox, a = b.getSize(new T.Vector3()), c = b.getCenter(new T.Vector3());
    const s = lados ? new T.CylinderGeometry(.5, .5, 1, lados, 1, true) : new T.IcosahedronGeometry(.56, 0); s.scale(a.x, a.y, a.z).translate(c.x, c.y, c.z); return s;
  }
  function empieza() {
    const grupos = new Map();
    for (const o of g.scene.children) if (o.isInstancedMesh && o.frustumCulled && o.boundingSphere && o.count > 0 && !o.geometry.attributes.color) { const k = o.material.uuid + o.geometry.id; if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(o); }
    especies = [];
    for (const L of grupos.values()) {
      if (L.length < 4) continue; const o = L[0], G = o.geometry, total = L.reduce((s, m) => s + m.count, 0), cap = Math.min(g.COM ? 9000 : total, op.directo ? 4000 : g.COM ? 9000 : 6000), t = G.type;
      const roca = t === 'DodecahedronGeometry', tela = roca ? granito(op) : o.material; // los berrocales eran dados de doce caras
      const malla = (geo, n) => { const m = new T.InstancedMesh(geo, tela, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); if (o.instanceColor) { m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); m.instanceColor.setUsage(T.DynamicDrawUsage); } m.count = 0; m.frustumCulled = false; m.visible = false; m.receiveShadow = o.receiveShadow; m.raycast = () => {}; g.scene.add(m); return m; };
      const e = { L, G, m: o.material, color: !!o.instanceColor, cerca: malla(roca ? canto(1, 1, 1, 3, op.directo ? 2 : 5, false) : G, Math.min(cap, 2500)), lejos: malla(t === 'CylinderGeometry' ? simple(G, 3) : roca ? canto(1, 1, 1, 3, 1, false) : simple(G, 0), cap) }; e.cerca.castShadow = o.castShadow; especies.push(e);
      for (const m of L) m.layers.disableAll();
    }
  }
  return {
    get especies() { return especies; },
    get n() { return especies && { especies: especies.length, copias: especies.reduce((s, e) => s + e.cerca.count + e.lejos.count, 0) }; },
    empieza,
    antes(cam) {
      if (!especies) return; const x = cam.position.x, z = cam.position.z; cam.getWorldDirection(F); const l = Math.hypot(F.x, F.z) || 1, fx = F.x / l, fz = F.z / l;
      let v = 0; for (const e of especies) for (const m of e.L) v += m.instanceMatrix.version;
      const alto = cam.position.y > g.hgt(g.POI.iglesia.x, g.POI.iglesia.z) + 16, k = op.nivel + op.vista + alto + !!g.S.inside, medio = Math.min(1.45, Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect) + .5), c = Math.cos(medio);
      if (k === clave && v === ver && ufx * fx + ufz * fz > .95 && Math.hypot(x - ux, z - uz) < 8) return;
      clave = k; ver = v; ux = x; uz = z; ufx = fx; ufz = fz; const R = LEJOS[op.nivel] * (.5 + .5 * op.vista) * (alto ? 2.2 : 1), fino = FINO[op.nivel] * op.vista;
      for (const e of especies) {
        let a = 0, b = 0; const A = e.cerca.instanceMatrix.array, B = e.lejos.instanceMatrix.array, ca = e.cerca.instanceColor?.array, cb = e.lejos.instanceColor?.array, na = A.length / 16, nb = B.length / 16;
        if (!g.S.inside) for (const m of e.L) {
          const s = m.boundingSphere, sx = s.center.x - x, sz = s.center.z - z, sd = Math.hypot(sx, sz); if (sd - s.radius > R) continue;
          const M = m.instanceMatrix.array, C = m.instanceColor?.array;
          for (let i = 0; i < m.count; i++) {
            const q = i * 16, dx = M[q + 12] - x, dz = M[q + 14] - z, d = dx * dx + dz * dz; if (d > R * R || M[q + 5] === 0 && M[q] === 0 || !enCuna(dx, dz, fx, fz, c)) continue; // los de escala cero son los que el juego ha cambiado por un árbol con ramas
            if (d < fino * fino && a < na) { for (let j = 0; j < 16; j++) A[a * 16 + j] = M[q + j]; if (C) for (let j = 0; j < 3; j++) ca[a * 3 + j] = C[i * 3 + j]; a++; }
            else if (b < nb) { for (let j = 0; j < 16; j++) B[b * 16 + j] = M[q + j]; if (C) for (let j = 0; j < 3; j++) cb[b * 3 + j] = C[i * 3 + j]; b++; }
          }
        }
        for (const [m, n] of [[e.cerca, a], [e.lejos, b]]) { m.count = n; m.visible = n > 0; if (!n) continue; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n * 16); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) { m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, n * 3); m.instanceColor.needsUpdate = true; } }
      }
    },
  };
}
