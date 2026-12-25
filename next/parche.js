// Suelo fino alrededor del jugador. El terreno del juego es una malla de 24 m por cuadro (15 en ordenador) y las ruedas van por la
// curva suave: en el monte los coches y las motos flotaban. Aquí hay un cuadro de 240 m con puntos cada 5 m que sigue al
// jugador; la malla basta se hunde debajo desde el sombreado de vértices, sin descartar píxeles (eso sale caro en móviles).
const T = globalThis.window?.THREE;
export const LADO = 48, PASO = 5, MEDIO = LADO * PASO / 2;
/** Altura del triángulo de la malla basta (celdas de `s` m desde -1800) en un punto. */
export function basta(hgt, x, z, s) {
  const u = (x + 1800) / s, v = (z + 1800) / s, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, X = i * s - 1800, Z = j * s - 1800;
  const h10 = hgt(X + s, Z), h01 = hgt(X, Z + s); if (a + b <= 1) { const h = hgt(X, Z); return h + (h10 - h) * a + (h01 - h) * b; }
  const h = hgt(X + s, Z + s); return h + (h01 - h) * (1 - a) + (h10 - h) * (1 - b);
}
export function creaParche(g, u) {
  const N = LADO + 1, W = 64, H = new Float32Array(W * W), KX = new Int32Array(W * W).fill(1e9), KZ = new Int32Array(W * W).fill(1e9); let malla = null, cx = 1e9, cz = 1e9, s = 0;
  u.kPar = { value: new T.Vector3(0, 0, -1) };
  const alto = (i, j) => { const k = (j & 63) * W + (i & 63); if (KX[k] !== i || KZ[k] !== j) { KX[k] = i; KZ[k] = j; H[k] = g.COM ? g.COM.llano(i * PASO, j * PASO) : g.hgt(i * PASO, j * PASO); } return H[k]; }; // solo se calculan las filas nuevas
  function empieza() {
    const o = g.scene.children.find((q) => q.geometry?.parameters?.width === 600 && q.geometry.type === 'PlaneGeometry' && q.geometry.attributes.color); if (!o) return false; s = 600 / o.geometry.parameters.widthSegments;
    const G = new T.PlaneGeometry(LADO * PASO, LADO * PASO, LADO, LADO); G.setAttribute('color', new T.BufferAttribute(new Float32Array(N * N * 3), 3)); // color cero: así el sombreado sabe que este no se hunde
    G.attributes.position.setUsage(T.DynamicDrawUsage); G.attributes.normal.setUsage(T.DynamicDrawUsage); malla = new T.Mesh(G, o.material); malla.name = 'parche'; malla.frustumCulled = false; malla.receiveShadow = true; g.scene.add(malla); return true;
  }
  return {
    get malla() { return malla; }, basta: (x, z) => basta(g.hgt, x, z, s),
    antes(x, z, vale) {
      if (!malla && (!vale || !empieza())) return; const ok = vale && !g.S.inside && (g.COM ? x > -1800 + MEDIO && x < 8900 - MEDIO && z > -6500 + MEDIO && z < (x > 1800 + MEDIO ? 2900 : 1800) - MEDIO : Math.max(Math.abs(x), Math.abs(z)) < 1800 - MEDIO); malla.visible = ok; u.kPar.value.z = ok ? MEDIO - s - 1 : -1; if (!ok) return;
      const X = Math.round(x / 10) * 10, Z = Math.round(z / 10) * 10; if (X === cx && Z === cz) return; cx = X; cz = Z; u.kPar.value.x = X; u.kPar.value.y = Z;
      const P = malla.geometry.attributes.position, Q = malla.geometry.attributes.normal, A = P.array, B = Q.array, i0 = Math.round(X / PASO) - LADO / 2, j0 = Math.round(Z / PASO) - LADO / 2; let k = 0;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const a = i0 + i, b = j0 + j, nx = alto(a - 1, b) - alto(a + 1, b), nz = alto(a, b - 1) - alto(a, b + 1), l = Math.hypot(nx, 2 * PASO, nz), d = Math.max(Math.abs(i - LADO / 2), Math.abs(j - LADO / 2)) * PASO; let y = alto(a, b);
        if (d > MEDIO - 2 * s - 2) { const c = basta(g.COM?.llano ?? g.hgt, a * PASO, b * PASO, s) + .04; y = d >= MEDIO ? c : Math.max(y, c); } // el borde casa con la malla basta
        A[k] = a * PASO; A[k + 1] = y; A[k + 2] = b * PASO; B[k++] = nx / l; B[k++] = 2 * PASO / l; B[k++] = nz / l;
      }
      P.needsUpdate = Q.needsUpdate = true;
    },
  };
}
