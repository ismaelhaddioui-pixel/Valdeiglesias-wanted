// Lo que no se distingue no se pinta: cada malla pequeña cuesta una orden de dibujo aunque en pantalla ocupe cuatro
// píxeles, y en la calle hay unas mil así. Se apartan por tamaño aparente (radio entre distancia) y vuelven al acercarse.
// Se usa la capa de dibujo, no `visible`, porque `visible` es del juego. De paso, los objetos menudos y lejanos no dan sombra.
const T = globalThis.window?.THREE, C = T && new T.Vector3(); // sin navegador (pruebas) solo se usa seVe
const CORTE = { minimo: 55, bajo: 85, medio: 135, alto: 220, ultra: 300 };

/** ¿Se pinta? Con margen al volver, para que no parpadee en el límite. */
export const seVe = (dist, radio, corte, estaba) => dist < radio * corte * (estaba ? 1.06 : 1) + 4;

export function creaPoda(g, op) {
  let lista = [], hijos = 0, t = 0, i = 0, fuera = 0;
  const vale = (o) => o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.isBatchedMesh && o.layers.mask === 1 && o.frustumCulled && o.geometry?.attributes.position && !o.userData.nxP;
  function repasa() { // las que el juego haya añadido desde la última vez
    const viva = new Set(), coches = new Set(g.cars.map((c) => c.mesh)); for (const e of lista) { if (coches.has(e.o)) { e.o.layers.mask = 1; continue; } // los coches se mueven: no se podan nunca
      let o = e.o; while (o.parent) o = o.parent; if (o === g.scene) viva.add(e); }
    lista = [...viva]; const mira = (o) => { if (o.userData.sk || o.userData.nxFlota || coches.has(o)) return; if (vale(o)) { const G = o.geometry; if (!G.boundingSphere) { if (!(G.attributes.position.array || G.attributes.position.data?.array)) return; G.computeBoundingSphere(); } if (G.boundingSphere.radius < 40) { o.userData.nxP = true; lista.push({ o, ve: true, da: o.castShadow }); } } for (const c of o.children) mira(c); };
    for (const o of g.scene.children) mira(o); hijos = g.scene.children.length;
  }
  function todas() { for (const e of lista) { e.ve = true; e.o.layers.mask = 1; e.o.castShadow = e.da; } fuera = 0; }
  return {
    get n() { return { lista: lista.length, fuera }; }, todas,
    antes(dt, cam) {
      if ((t -= dt) <= 0 || !lista.length) { if (!lista.length || g.scene.children.length !== hijos) repasa(); t = 6; }
      const p = cam.position, corte = CORTE[op.nivel] * (op.vista ?? 1), n = Math.ceil(lista.length / 10);
      for (let k = 0; k < n; k++) {
        if (++i >= lista.length) i = 0; const e = lista[i], o = e.o, s = o.geometry.boundingSphere; if (!s) continue;
        C.copy(s.center).applyMatrix4(o.matrixWorld); const m = o.matrixWorld.elements, r = s.radius * Math.sqrt(Math.max(m[0] * m[0] + m[1] * m[1] + m[2] * m[2], m[4] * m[4] + m[5] * m[5] + m[6] * m[6], m[8] * m[8] + m[9] * m[9] + m[10] * m[10])), d = C.distanceTo(p), ve = seVe(d, r, corte, e.ve);
        if (ve !== e.ve) { e.ve = ve; o.layers.mask = ve ? 1 : 0; fuera += ve ? -1 : 1; }
        if (e.da) o.castShadow = d < r * 32 + 8;
      }
    },
  };
}
