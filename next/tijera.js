// Menos geometría por fotograma: el juego junta el detalle de media villa en mallas de más de 100.000 triángulos que se
// pintan enteras aunque solo asome una esquina. Aquí se reparten en cuadros (mismos vértices, sin copiarlos) y se
// dibujan solo los que entran en cámara; en el móvil, el detalle menudo de las fachadas, solo de cerca.
const T = window.THREE;

/** Ordena los triángulos por cuadros de `lado` metros. Devuelve el índice nuevo y, por cuadro, inicio y número de vértices. */
export function reparte(pos, indice, lado) {
  const n = (indice ? indice.length : pos.length / 3) / 3, de = (k) => (indice ? indice[k] : k), cuadros = new Map(), cual = new Array(n);
  for (let t = 0; t < n; t++) {
    let x = 0, z = 0; for (let k = 0; k < 3; k++) { const i = de(t * 3 + k) * 3; x += pos[i]; z += pos[i + 2]; }
    const c = Math.floor(x / 3 / lado) + ',' + Math.floor(z / 3 / lado); let q = cuadros.get(c); if (!q) cuadros.set(c, q = { inicio: 0, n: 0, puesto: 0 }); q.n += 3; cual[t] = q;
  }
  let o = 0; for (const q of cuadros.values()) { q.inicio = q.puesto = o; o += q.n; }
  const sal = new Uint32Array(n * 3); for (let t = 0; t < n; t++) { const q = cual[t]; for (let k = 0; k < 3; k++) sal[q.puesto++] = de(t * 3 + k); }
  return { indice: sal, cuadros: [...cuadros.values()].map(({ inicio, n: num }) => ({ inicio, n: num })) };
}

export function creaTijera(g, op) {
  let ux = 1e9, uz = 0, ta = 0, uv = '';
  const detalle = [], lejos = [], quitados = []; let hecho = false;
  function corta(o, lado, fino) {
    const G = o.geometry, p = G.attributes.position; if (p.isInterleavedBufferAttribute || G.groups.length > 1 || G.drawRange.count !== Infinity) return;
    const { indice, cuadros } = reparte(p.array, G.index?.array, lado), ix = new T.BufferAttribute(indice, 1), v = new T.Vector3();
    for (const { inicio, n } of cuadros) {
      const c = new T.BufferGeometry(), b = new T.Box3(); for (const k in G.attributes) c.setAttribute(k, G.attributes[k]); c.setIndex(ix); c.setDrawRange(inicio, n);
      for (let i = inicio; i < inicio + n; i++) b.expandByPoint(v.fromBufferAttribute(p, indice[i])); c.boundingBox = b; c.boundingSphere = b.getBoundingSphere(new T.Sphere());
      const m = new T.Mesh(c, o.material); m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.renderOrder = o.renderOrder; m.matrixAutoUpdate = false; m.matrixWorldNeedsUpdate = true; m.raycast = () => {}; o.add(m); (fino ? detalle : lejos).push(m);
    }
    o.layers.disableAll(); // la malla grande sigue ahí (el juego la enciende y la apaga), pero ya no se pinta
  }
  return {
    get n() { return { trozos: detalle.length }; },
    empieza() {
      if (hecho) return; hecho = true; const L = [];
      g.scene.traverse((o) => {
        if (!o.isMesh || o.userData.nxP || Array.isArray(o.material) || !o.geometry.attributes.position) return; const G = o.geometry;
        if (o.isInstancedMesh || o.name === 'parche') return; // el parche se mueve
        const n = (G.index ? G.index.count : G.attributes.position.count) / 3; if (o.parent === g.scene && n < 5000 && o.material.isMeshLambertMaterial && o.material.map) { G.boundingSphere || G.computeBoundingSphere(); if (G.boundingSphere.radius > 60 && G.boundingSphere.radius < 220) lejos.push(o); } if (n < 5000 || o.isSkinnedMesh || o.children.length || !(o.material.isMeshLambertMaterial || o.material.isMeshBasicMaterial)) return;
        G.boundingSphere || G.computeBoundingSphere(); const r = G.boundingSphere.radius; if (r > 90) L.push([o, r < 220]);
      });
      for (const [o, fino] of L) corta(o, fino ? (op.directo ? 44 : op.nivel === 'bajo' ? 64 : 80) : 240, fino);
    },
    antes(cam) {
      if (!hecho) return; const x = cam.position.x, z = cam.position.z, min = op.directo, bajo = min || op.nivel === 'bajo', k = op.vista ?? 1, lim = (min ? 34 : bajo ? 95 : op.nivel === 'medio' ? 170 : 320) * k;
      // a pie de calle, lo que hay a más de unas manzanas lo tapan las casas; desde un alto se ve todo el pueblo
      const alto = cam.position.y > g.hgt(g.POI.iglesia.x, g.POI.iglesia.z) + 16, lf = (min ? 190 : bajo ? 300 : op.nivel === 'medio' ? 480 : 1e9) * k * (alto ? 3 : 1);
      const nv = op.nivel + op.vista + alto; if (Math.hypot(x - ux, z - uz) > 3 || nv !== uv || ++ta > 20) { ux = x; uz = z; uv = nv; ta = 0;
      for (const m of detalle) { const s = m.geometry.boundingSphere; m.visible = Math.hypot(s.center.x - x, s.center.z - z) - s.radius < lim; }
      for (const m of lejos) { const s = m.geometry.boundingSphere; m.layers.mask = Math.hypot(s.center.x - x, s.center.z - z) - s.radius < lf ? 1 : 0; } }
      const lc = (min ? 95 : bajo ? 150 : op.nivel === 'medio' ? 230 : 420) * k; for (const c of g.cars) if (c.mesh.visible && c !== g.player.car && !c.aire && Math.hypot(c.mesh.position.x - x, c.mesh.position.z - z) > lc) { c.mesh.visible = false; quitados.push(c.mesh); }
    },
    despues() { for (const m of quitados) m.visible = true; quitados.length = 0; },
  };
}
