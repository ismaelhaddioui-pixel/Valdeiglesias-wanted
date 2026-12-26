// El cielo: nubes calculadas en el sombreado y, al fondo, el horizonte real de San Martín (Guisando, Gredos y Guadarrama)
// sacado del modelo de elevaciones del IGN con scripts/next-horizonte.py. Sustituye a las nubes y los montes de cono del juego.
const T = window.THREE;
const FS = `
uniform vec3 top, mid, bot, solD, solC; uniform sampler2D tRu, tHo; uniform float tie, cubre, noche, bruma, kNx, kHo, kLej; varying vec3 vp;
float nube(vec2 p){ float a = texture2D(tRu, p * .021).r, b = texture2D(tRu, p * .083 + 7.3).g, c = texture2D(tRu, p * .29).b, e = texture2D(tRu, p * .93 + 3.1).r; return a * .6 + b * .23 + c * .11 + e * .06; }
void main(){ vec3 d = normalize(vp); float h = d.y; vec3 c = h > 0. ? mix(mid, top, smoothstep(0., .55, h)) : mix(mid, bot, smoothstep(0., -.15, h));
  if (kNx > .5) {
    float ms = max(dot(d, solD), 0.), dia = 1. - noche; vec3 gris = vec3(dot(mix(mid, top, .4), vec3(.33))); c = mix(c, gris * .85, smoothstep(.55, 1., cubre) * .8);
    c += solC * (pow(ms, 6.) * .07 + pow(ms, 40.) * .12) * (1. - smoothstep(.6, 1., cubre)) * (.25 + .75 * dia);
    if (h > .015) {
      // bóveda curva: hacia el horizonte se apilan sin estirarse
      float bo = sqrt(h * h * 25. + 11.) - h * 5.; vec2 p = d.xz * bo * 17. + vec2(tie * .035, tie * .011), s = solD.xz / (abs(solD.y) + .25) * .9; p += (texture2D(tRu, p * .034).ba - .5) * 3.; float u = mix(.6, .3, cubre), n = nube(p), k = smoothstep(u, u + .16, n);
      float luz = clamp((n - nube(p + s)) * 5. + .55, 0., 1.), gr = smoothstep(u, u + .34, n);
      vec3 cl = mix(mix(mid, top, .35) * .62 + solC * .05, vec3(.86) * dia + solC * .34 * (.3 + .7 * dia) + mid * .12, luz * (1. - gr * .55)); cl += solC * pow(ms, 5.) * (1. - gr) * .5; cl *= mix(1., .5, smoothstep(.7, 1., cubre)); cl = mix(cl, mix(mid, top, .3) * 1.25, noche * .85);
      c = mix(c, cl, k * smoothstep(.015, .13, h) * mix(.94, .6, noche));
      float ci = smoothstep(.5, .85, texture2D(tRu, d.xz / (h + .3) * vec2(.12, .4) + tie * .0004).a) * .3 * smoothstep(.1, .4, h); c = mix(c, mix(mid, vec3(1.) * dia, .5) + solC * .06, ci * (1. - k) * dia);
    }
    float el = degrees(asin(clamp(h, -1., 1.)));
    if (el < 8. && kHo > .5) { vec2 q = vec2(atan(d.x, -d.z) / 6.2831853, (max(el, -2.95) + 3.) / 11.); vec4 m = textureLod(tHo, q, 0.); float mon = smoothstep(.985, .94, m.r); if (mon > 0.) {
      float km = 1.5 * exp(min(m.r / .9216, 1.) * 4.1485); if (kLej > 0.) km = min(km, 1.5 * exp(min(min(textureLod(tHo, q - vec2(0., .012), 0.).r, textureLod(tHo, q - vec2(0., .03), 0.).r) / .9216, 1.) * 4.1485)); mon *= smoothstep(kLej, kLej * 1.5 + .01, km) * (1. - smoothstep(1.4, 3.2, kLej)); vec3 n = normalize(vec3((m.g * 255. - 128.) / 160., 1., -(m.b * 255. - 128.) / 160.)); float l = max(dot(n, solD), 0.), ta = texture2D(tRu, q * vec2(23., 1.7) + q.yx * 3.1).r, tb = texture2D(tRu, q * vec2(97., 7.3) + ta * .07).g;
      vec3 v = mix(vec3(.05, .068, .032), vec3(.2, .17, .105), smoothstep(.3, .9, ta * .5 + tb * .5 + (1. - n.y) * .35)); v *= solC * l * 1.5 + mix(mid, top, .5) * .55;
      float ai = max(1. - exp(-km * mix(.035, .3, bruma)), .75 * smoothstep(3., -1.2, el)); vec3 aire = mix(mid, bot, .15) * .93 + solC * pow(ms, 8.) * .1; c = mix(c, mix(v, aire, clamp(ai, 0., 1.)), mon); } }
  }
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// ruido que se repite sin costura: cuatro mezclas distintas, una por canal
function ruido(N = 256) {
  let s = 20261224; const az = () => (s = Math.imul(s ^ s >>> 15, s | 1), s ^= s + Math.imul(s ^ s >>> 7, s | 61), ((s ^ s >>> 14) >>> 0) / 4294967296), d = new Uint8Array(N * N * 4);
  for (let c = 0; c < 4; c++) {
    const v = new Float32Array(N * N); let a = 1, mn = 1e9, mx = -1e9;
    for (let f = 4; f <= 128; f *= 2, a *= .52) { const g = Float32Array.from({ length: f * f }, az), e = N / f;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x / e, Y = y / e, i = X | 0, j = Y | 0; let u = X - i, w = Y - j; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w); const i1 = (i + 1) % f, j1 = (j + 1) % f;
        v[y * N + x] += a * ((g[j * f + i] * (1 - u) + g[j * f + i1] * u) * (1 - w) + (g[j1 * f + i] * (1 - u) + g[j1 * f + i1] * u) * w); } }
    for (const q of v) { mn = Math.min(mn, q); mx = Math.max(mx, q); } for (let i = 0; i < v.length; i++) d[i * 4 + c] = (v[i] - mn) / (mx - mn) * 255;
  }
  return Object.assign(new T.DataTexture(d, N, N), { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, magFilter: T.LinearFilter, minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true });
}

export function creaCielo(g, op) {
  const m = g.scene.userData.sky.material, u = { solD: { value: new T.Vector3(0, 1, 0) }, solC: { value: new T.Color() }, tRu: { value: ruido() }, tHo: { value: null }, tie: { value: 0 }, cubre: { value: .35 }, noche: { value: 0 }, bruma: { value: 0 }, kNx: { value: 0 }, kHo: { value: 0 }, kLej: { value: 0 } };
  u.tHo.value = Object.assign(new T.TextureLoader().load('next/pueblo/horizonte.webp', () => { u.kHo.value = 1; }), { wrapS: T.RepeatWrapping, generateMipmaps: false, minFilter: T.LinearFilter });
  Object.assign(m.uniforms, u); m.fragmentShader = FS; m.vertexShader = 'varying vec3 vp; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vp = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z = gl_Position.w * .999999; }'; m.needsUpdate = true; // al fondo del todo: así el límite de visión no le hace un agujero
  let nubes = null, montes = null; const vis = new Map();
  return { u,
    // solo mientras pinta Next: el juego de siempre sigue teniendo sus nubes y sus montes
    antes(dt, noche) {
      const lx = g.camera.position.x, lz = g.camera.position.z; u.kLej.value = Math.max(0, Math.hypot(lx, lz) - 1700) / 1000 * 2.6; const on = op.cielo ? 1 : 0; u.kNx.value = on; if (!on) return;
      if (!nubes) { nubes = g.scene.children.filter((o) => o.isSprite && o.renderOrder === -.5); montes = g.scene.children.filter((o) => o.isMesh && o.material.isMeshLambertMaterial && o.material.fog === false && o.material.vertexColors); }
      for (const o of [...nubes, ...(u.kHo.value ? montes : [])]) { vis.set(o, o.visible); o.visible = false; }
      const S = g.S, niebla = g.scene.fog.far < 400 ? 1 : 0, meta = S.rain || window.__next?.tiempo?.on ? 1 : niebla ? .9 : .3 + .16 * Math.sin(performance.now() / 97000); u.cubre.value += (meta - u.cubre.value) * (1 - Math.exp(-dt * .35)); u.tie.value += dt;
      u.solD.value.copy(g.sun.position).sub(g.sun.target.position).normalize(); u.solC.value.copy(g.sun.color).multiplyScalar(1 - noche * .85); u.noche.value = noche; u.bruma.value += ((niebla ? 1 : S.rain ? .45 : 0) - u.bruma.value) * (1 - Math.exp(-dt * .5));
    },
    despues() { for (const [o, v] of vis) o.visible = v; vis.clear(); },
  };
}
