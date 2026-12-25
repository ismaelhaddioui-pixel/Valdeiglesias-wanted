// La scooter del juego eran ocho cajas: esta tiene escudo curvo, cachas redondas, faro, espejos y ruedas de verdad (sin marca).
const T = globalThis.window?.THREE;
export function vespa(color) {
  const P = [], N = [], C = [], c = new T.Color(), M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), nm = new T.Matrix3();
  const pon = (G, x, y, z, rx, ry, rz, sx, sy, sz, tono) => {
    const g = G.index ? G.toNonIndexed() : G; M.compose(new T.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), new T.Vector3(sx, sy, sz)); nm.getNormalMatrix(M); c.set(tono); const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); }
  };
  const bola = new T.SphereGeometry(1, 16, 10), tubo = new T.CylinderGeometry(1, 1, 1, 12), toro = new T.TorusGeometry(1, .3, 8, 20), casco = new T.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), escudo = new T.CylinderGeometry(1, .82, 1, 16, 4, true, -.95, 1.9), negro = '#141414', cromo = '#c3c9cd', gris = '#3a3d42';
  for (const z of [.62, -.6]) { pon(toro, 0, .22, z, 0, Math.PI / 2, 0, .165, .165, .19, negro); pon(tubo, 0, .22, z, 0, 0, Math.PI / 2, .125, .07, .125, cromo); pon(tubo, 0, .22, z, 0, 0, Math.PI / 2, .045, .11, .045, gris); }
  pon(casco, 0, .27, .62, 0, 0, 0, .105, .2, .27, color); // guardabarros
  pon(tubo, 0, .66, .53, -.24, 0, 0, .035, .78, .035, gris); // columna
  pon(escudo, 0, .64, .24, -.16, 0, 0, .27, .66, .25, color); pon(escudo, 0, .64, .232, -.16, 0, 0, -.265, .65, .245, '#22262a');
  pon(new T.BoxGeometry(1, 1, 1), 0, .315, .08, 0, 0, 0, .36, .05, .62, gris); for (const x of [-.1, 0, .1]) pon(new T.BoxGeometry(1, 1, 1), x, .345, .08, 0, 0, 0, .025, .015, .56, negro);
  pon(bola, 0, .5, -.42, 0, 0, 0, .17, .25, .45, color); for (const x of [-.12, .12]) pon(bola, x, .44, -.5, 0, 0, 0, .115, .18, .33, color); // cachas
  pon(bola, 0, .77, -.22, .04, 0, 0, .14, .065, .27, negro); pon(bola, 0, .79, -.55, -.06, 0, 0, .135, .065, .24, negro); // asiento
  pon(bola, 0, 1.0, .46, .1, 0, 0, .115, .085, .14, color); pon(tubo, 0, 1.0, .59, Math.PI / 2, 0, 0, .068, .03, .068, cromo); pon(tubo, 0, 1.0, .6, Math.PI / 2, 0, 0, .056, .03, .056, '#fff6c8'); // manillar y faro
  for (const x of [-1, 1]) { pon(tubo, x * .2, 1.03, .45, 0, 0, Math.PI / 2, .017, .24, .017, cromo); pon(tubo, x * .33, 1.03, .45, 0, 0, Math.PI / 2, .025, .12, .025, negro); pon(tubo, x * .24, 1.11, .47, 0, 0, x * -.35, .007, .18, .007, cromo); pon(bola, x * .275, 1.21, .47, 0, 0, 0, .058, .045, .014, gris); }
  pon(bola, 0, .62, -.85, 0, 0, 0, .055, .04, .025, '#d01010'); pon(new T.BoxGeometry(1, 1, 1), 0, .46, -.87, .25, 0, 0, .17, .11, .01, '#e8e8e2'); pon(tubo, .15, .2, -.6, Math.PI / 2 - .08, 0, 0, .045, .4, .045, cromo);
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); G.setAttribute('color', new T.Float32BufferAttribute(C, 3)); G.computeBoundingBox(); G.computeBoundingSphere(); G.userData.nxVespa = true; return G;
}
