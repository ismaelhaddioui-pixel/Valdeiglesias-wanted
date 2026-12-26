// Granito de berrocal: cantos redondeados y su material (grano, liquen y la base más oscura), para los sitios y para todo el monte.
const T = globalThis.window?.THREE;
export const ruido = (x, y, z) => Math.sin(x * 1.7 + y * .9) * .5 + Math.sin(y * 2.3 + z * 1.3 + 1.7) * .3 + Math.sin(z * 3.1 + x * 2.2) * .2;
/** Normales suaves aunque la malla no comparta vértices. */
export function suaviza(G) {
  G.computeVertexNormals(); const p = G.attributes.position, n = G.attributes.normal, M = new Map(), k = (i) => `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`;
  for (let i = 0; i < p.count; i++) { const q = k(i), s = M.get(q) ?? [0, 0, 0]; s[0] += n.getX(i); s[1] += n.getY(i); s[2] += n.getZ(i); M.set(q, s); }
  for (let i = 0; i < p.count; i++) { const s = M.get(k(i)), l = Math.hypot(...s) || 1; n.setXYZ(i, s[0] / l, s[1] / l, s[2] / l); } return G;
}
/** Un canto de semiejes rx, ry, rz. `apoya`: con la base plana en y = 0; si no, centrado. */
export function canto(rx, ry, rz, s, detalle, apoya = true) {
  const G = new T.IcosahedronGeometry(1, detalle), p = G.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .13 * ruido(x * 1.6 + s, y * 1.6, z * 1.6 + s * 2) + .02 * ruido(x * 6 + s, y * 6, z * 6); p.setXYZ(i, x * rx * k, (apoya ? Math.max(y, -.55) + .5 : y) * ry * k, z * rz * k); }
  return suaviza(G);
}
let mat = null;
export function granito(op) {
  if (mat) return mat; const t = new T.TextureLoader().load(`next/materiales/asfalto-c${op.recorta ? '-m' : ''}.webp`); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; mat = new T.MeshLambertMaterial({ color: '#ffffff' }); mat.name = 'granito';
  mat.onBeforeCompile = (s) => {
    s.uniforms.tG = { value: t };
    s.vertexShader = 'varying vec3 vP; varying vec3 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nmat4 gM = modelMatrix;\n#ifdef USE_INSTANCING\ngM = gM * instanceMatrix;\n#endif\nvP = (gM * vec4(transformed, 1.)).xyz; vQ = normalize(mat3(gM) * normal);');
    s.fragmentShader = 'uniform sampler2D tG; varying vec3 vP; varying vec3 vQ;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 w = abs(vQ); w /= w.x + w.y + w.z; float gr = dot(texture2D(tG, vP.xz * .4).rgb * w.y + texture2D(tG, vP.zy * .4).rgb * w.x + texture2D(tG, vP.xy * .4).rgb * w.z, vec3(.333));
        float ma = sin(vP.x * 1.3 + sin(vP.z * 1.9 + vP.y) * 1.4) * .5 + .5, li = smoothstep(.55, .85, sin(vP.x * 2.9 + sin(vP.z * 3.7 + vP.y * 2.) * 1.6) * .5 + .5) * smoothstep(-.1, .7, vQ.y);
        vec3 c = vec3(.27, .255, .23) * (.8 + .3 * ma) * clamp(.45 + gr * 6., .55, 1.45); c = mix(c, vec3(.16, .17, .09), li * .45); diffuseColor.rgb *= c * mix(.55, 1., smoothstep(-.7, .4, vQ.y)); }`);
  };
  return mat;
}
