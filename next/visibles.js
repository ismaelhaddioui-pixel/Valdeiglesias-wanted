// Conjunto visible: la escena del juego tiene más de 3.000 objetos sueltos y Three.js los repasa todos dos veces por fotograma
// (colocarlos y ver si entran en cámara), aunque estén apagados o apartados. Mientras se pinta se le da solo una lista corta
// con lo que puede verse; al terminar, la escena vuelve a estar entera, así que el juego no se entera.
export function creaVisibles(g, op) {
  let corta = [], entera = null, n = -1, i = 0, sig = [], coches = new Set();
  function entra(o, x, z) {
    if (!o.visible) return o.isGroup && !o.userData.sk ? false : !!(o.userData.sk || coches.has(o)) && Math.hypot(o.position.x - x, o.position.z - z) < 60; // lo que se mueve y está cerca puede encenderse en cualquier momento
    if (o.userData.sk) return o === g.player.g || !!g.cine || Math.hypot(o.position.x - x, o.position.z - z) < (op.directo ? 46 : op.nivel === 'bajo' ? 90 : 240) * (op.vista ?? 1);
    return o.layers.mask !== 0 || o.children.length > 0;
  }
  return {
    get n() { return { corta: corta.length, entera: g.scene.children.length }; },
    antes(cam) {
      const L = g.scene.children, x = cam.position.x, z = cam.position.z;
      if (L.length !== n || !corta.length) { n = L.length; coches = new Set(g.cars.map((c) => c.mesh)); corta = L.filter((o) => entra(o, x, z)); sig = []; i = 0; } // ha entrado o salido algo: lista nueva
      else { const h = Math.min(L.length, i + Math.ceil(L.length / 6)); for (; i < h; i++) if (entra(L[i], x, z)) sig.push(L[i]); if (i >= L.length) { corta = sig; sig = []; i = 0; coches = new Set(g.cars.map((c) => c.mesh)); } }
      entera = L; g.scene.children = corta;
    },
    despues() { if (entera) { g.scene.children = entera; entera = null; } },
  };
}
