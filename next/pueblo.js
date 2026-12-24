// El San Martín de verdad: la ortofoto oficial (PNOA, Instituto Geográfico Nacional, CC BY 4.0) da el color real
// a cada tejado, patio, huerto y calle. Usa las mismas coordenadas que game.js, así que cae en su sitio sin ajustes.
const T = window.THREE;
// trozo de pueblo que cubre cada foto: x, z de la esquina noroeste y lado, en metros
export const CERCA = [-820, -760, 1640], LEJOS = [-1800, -1800, 3600];
const f = (n) => n.toFixed(1);
const GLSL = `
uniform sampler2D tCerca, tLejos; uniform float kOrto; varying vec3 vNx;
vec3 orto(vec2 p, float lod){ vec2 a = (p - vec2(${f(CERCA[0])}, ${f(CERCA[1])})) / ${f(CERCA[2])}, b = (p - vec2(${f(LEJOS[0])}, ${f(LEJOS[1])})) / ${f(LEJOS[2])};
  vec2 e = min(a, 1. - a); float k = smoothstep(0., .02, min(e.x, e.y)); vec3 l = texture2D(tLejos, clamp(b, 0., 1.), max(lod - 2., 0.)).rgb; return k > 0. ? mix(l, texture2D(tCerca, a, lod).rgb, k) : l; }
// la foto está tomada a pleno sol: se le quita esa luz (la pone el juego) y se le devuelve el color que lava la altura
vec3 nxT(vec3 c, float k, float s){ float l = dot(c, vec3(.2126, .7152, .0722)); return max(mix(vec3(l), c, s), 0.) * k; }
float nxL(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
float nxH(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float nxR(vec2 p){ vec2 i = floor(p), g = fract(p); g = g * g * (3. - 2. * g); return mix(mix(nxH(i), nxH(i + vec2(1, 0)), g.x), mix(nxH(i + vec2(0, 1)), nxH(i + vec2(1, 1)), g.x), g.y); }`;
const TROZO = {
  // campo, patios y solares: la foto manda; de cerca, la textura de tierra pone el grano que a la foto le falta
  suelo: `{ vec3 o = orto(vNx.xz, 0.); vec3 m = texture2D(map, vMapUv * 3.).rgb, md = texture2D(map, vMapUv, 9.).rgb; float d = distance(cameraPosition, vNx), g = nxR(vNx.xz * 3.1) * .5 + nxR(vNx.xz * 11.) * .5;
    vec3 c = nxT(o, .74, 1.25); c *= mix(1., clamp(nxL(m) / nxL(md), .55, 1.6) * (.72 + .56 * g), smoothstep(70., 12., d)); diffuseColor.rgb = mix(diffuseColor.rgb, c, kOrto); }`,
  // tejados: color real de cada uno (difuminado, para no arrastrar lo que la foto ve torcido) sobre la teja
  teja: `{ vec3 o = orto(vNx.xz, 2.2), m = texture2D(map, vMapUv).rgb, md = texture2D(map, vMapUv, 9.).rgb; vec3 c = nxT(o, .7, 1.45) * clamp(m / md, .45, 1.9) * (.88 + .24 * nxR(vNx.xz * .7)); diffuseColor.rgb = mix(diffuseColor.rgb, c, kOrto); }`,
  // calles: se queda el material y la foto le da el tono (parches, zonas claras, manchas)
  calle: `{ vec3 o = orto(vNx.xz, 3.); float l = nxL(o); vec3 tono = o / max(l, .02); diffuseColor.rgb *= mix(vec3(1.), clamp(l / .16, .68, 1.5) * mix(vec3(1.), tono, .45), kOrto * .75); }`,
  // copas lejanas: hojas con luces y sombras en vez de bolas lisas, y el verde apagado de encinas y pinos
  copa: `{ vec2 q = vec2(vNx.x + vNx.z * .6, vNx.y + vNx.z * .8); float n = nxR(q * 1.7) * .45 + nxR(q * 4.3) * .35 + nxR(q * 11.) * .2; diffuseColor.rgb = mix(diffuseColor.rgb, nxT(diffuseColor.rgb, .35 + 1.05 * n, .72), kOrto); }`,
  // la iglesia de San Martín de Tours tiene tejado de pizarra, no de teja (se ve en la ortofoto)
  piedra: `{ vec2 d = abs(vNx.xz - vec2(IGX, IGZ)); vec3 c = diffuseColor.rgb; if (d.x < 28. && d.y < 10. && c.r > c.b * 2.2) diffuseColor.rgb = mix(c, vec3(.075, .083, .1) * (.8 + .4 * nxR(vNx.xz * vec2(1.2, 5.))), kOrto); }`,
  // fachadas: la cal y el granito envejecen (humedad abajo, churretes y manchas)
  muro: `{ float y = vNx.y, h = vNx.x * .7 + vNx.z * .72; float s = nxR(vec2(h * 2.6, y * .22)) * .6 + nxR(vec2(h * 7., y * .5)) * .4, m = nxR(vec2(h * .35, y * .4)), g = nxR(vec2(h, y) * 24.);
    float v = 1. - .2 * smoothstep(.5, .85, s) - .12 * smoothstep(.45, .8, m) - .07 * g; diffuseColor.rgb *= mix(vec3(1.), v * mix(vec3(1.), vec3(.97, .93, .85), smoothstep(.4, .8, s)), kOrto); }`,
};
const C = new T.Color();
const verde = (o) => { if (!o.instanceColor) return o.material.color.g > o.material.color.r * 1.1; o.getColorAt(0, C); return C.g > C.r * 1.1 && C.g > C.b * 1.1; };
export function creaPueblo(g, op) {
  const tactil = document.body.classList.contains('touch'), u = { tCerca: { value: null }, tLejos: { value: null }, kOrto: { value: 0 } }; let hecho = false, listas = 0;
  for (const [k, n] of [['tCerca', 'cerca'], ['tLejos', 'lejos']]) u[k].value = new T.TextureLoader().load(`next/pueblo/${n}${tactil ? '-m' : ''}.webp`, () => { listas++; }, undefined, () => console.warn('Next: falta la ortofoto', n));
  for (const k of ['tCerca', 'tLejos']) Object.assign(u[k].value, { flipY: false, colorSpace: T.SRGBColorSpace, anisotropy: 8 });
  function pon(m, tipo) {
    const antes = m.onBeforeCompile, clave = m.customProgramCacheKey();
    m.onBeforeCompile = (sh, r) => {
      antes.call(m, sh, r); Object.assign(sh.uniforms, u);
      sh.vertexShader = 'varying vec3 vNx;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 nxP = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nnxP = instanceMatrix * nxP;\n#endif\nvNx = (modelMatrix * nxP).xyz;');
      sh.fragmentShader = GLSL + '\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + TROZO[tipo].replace('IGX', f(g.POI.iglesia.x)).replace('IGZ', f(g.POI.iglesia.z)));
    };
    m.customProgramCacheKey = () => clave + '|next-' + tipo; m.needsUpdate = true;
  }
  return {
    u, tipos: {},
    busca() {
      const m = {}; // los materiales del juego no tienen nombre: se reconocen por cómo están hechos
      for (const o of g.scene.children) {
        const a = o.material, w = o.geometry?.parameters?.width; if (!a || Array.isArray(a)) continue;
        const tipo = !a.map ? (a.isMeshLambertMaterial && o.isInstancedMesh && /Sphere|Icosa|Dodeca|Buffer/.test(o.geometry.type) && o.count > 0 && verde(o) ? 'copa' : a.isMeshLambertMaterial && a.vertexColors && !o.isInstancedMesh ? 'piedra' : null) : a.polygonOffsetFactor === -1 && a.isMeshLambertMaterial && a.bumpScale === 1 && !a.emissiveMap ? 'suelo' : o.geometry.type === 'PlaneGeometry' && (w === 600 || w === 1200) ? 'suelo' : !a.isMeshLambertMaterial ? null : a.emissiveMap ? 'muro' : Math.abs(a.bumpScale - 1.6) < .01 ? 'teja' : [.48, 1.4].some((b) => Math.abs(a.bumpScale - b) < .01) ? 'calle' : null;
        if (tipo && !(m[tipo] ??= new Set()).has(a)) { m[tipo].add(a); pon(a, tipo); }
      }
      this.tipos = Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v.size])); hecho = !!(m.suelo && m.teja && m.muro && m.calle); return hecho;
    },
    antes() { if (!hecho) this.busca(); u.kOrto.value = op.pueblo && listas === 2 ? 1 : 0; },
  };
}
