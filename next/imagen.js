// La imagen: el juego se pinta en una textura con luz real (HDR) y profundidad, y con eso se calculan
// oclusión, calle mojada con reflejos, luces de la noche, bruma, rayos de sol, desenfoque, brillo y exposición.
// Todo está escrito para este proyecto; las ideas vienen de lo que hace la comunidad con GTA IV (ver docs/next.md).
import { MAX_L, MAX_F } from './luces.js';
import { PASES, compone, halton } from './ultra.js';

const T = window.THREE;
const VS = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const COMUN = `
precision highp float; varying vec2 u;
uniform sampler2D tCol, tPro, tNor; uniform mat4 iP, P, iV; uniform vec2 px; uniform float tie, mojado, lluvia;
vec3 vista(vec2 q, float d){ vec4 p = iP * vec4(vec3(q, d) * 2. - 1., 1.); return p.xyz / p.w; }
vec3 vistaEn(vec2 q){ return vista(q, texture2D(tPro, q).r); }
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float lum(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
// cuánta agua hay en este punto: solo en lo que mira hacia arriba, con charcos, y menos en lo verde
float agua(vec3 w, vec3 n, vec3 c){
  float arriba = smoothstep(.8, .97, n.y); if (mojado < .01 || arriba < .01) return 0.;
  float charco = smoothstep(.46, .6, ruido(w.xz * .27) * .7 + ruido(w.xz * .9) * .3);
  float verde = smoothstep(.02, .2, (c.g - max(c.r, c.b)) / (lum(c) + .02));
  return mojado * arriba * mix(.38, 1., charco) * (1. - .85 * verde);
}`;

const F = {
  normal: `${COMUN} void main(){ float d = texture2D(tPro, u).r; if (d >= 1.) { gl_FragColor = vec4(0., 0., 1., 0.); return; }
    vec3 p = vista(u, d), l = p - vistaEn(u - vec2(px.x, 0)), r = vistaEn(u + vec2(px.x, 0)) - p, a = p - vistaEn(u - vec2(0, px.y)), b = vistaEn(u + vec2(0, px.y)) - p;
    vec3 x = abs(l.z) < abs(r.z) ? l : r, y = abs(a.z) < abs(b.z) ? a : b; gl_FragColor = vec4(normalize(cross(x, y)), 1.); }`,
  ao: `${COMUN} void main(){ float d = texture2D(tPro, u).r; if (d >= 1.) { gl_FragColor = vec4(1., 1e4, 0., 1.); return; }
    vec3 p = vista(u, d), n = texture2D(tNor, u).xyz; p += n * (.01 - p.z * .0012); float s = 0., g = ign(gl_FragCoord.xy) * 6.283, R = 1.1, rp = R * P[1][1] * .5 / -p.z;
    rp = min(rp, .22); for (int i = 0; i < 14; i++) { float k = (float(i) + .5) / 14., a = g + float(i) * 2.39996; vec2 o = vec2(cos(a) * px.y / px.x, sin(a)) * rp * k * k; o.x = cos(a) * rp * k * k * px.x / px.y;
      vec3 v = vistaEn(u + o) - p; float l = length(v); s += max(0., dot(n, v) / (l + 1e-4) - .08) * smoothstep(R * 1.6, R * .2, l); }
    gl_FragColor = vec4(clamp(1. - s / 14. * 2.6, 0., 1.), -p.z, 0., 1.); }`,
  aoBlur: `${COMUN} uniform sampler2D tA; uniform vec2 dir; void main(){ vec2 c = texture2D(tA, u).rg; float s = c.r, w = 1.;
    for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 q = texture2D(tA, u + dir * float(i)).rg; float k = exp(-abs(q.g - c.g) / (.04 * c.g + .05)) * (1. - abs(float(i)) * .2); s += q.r * k; w += k; } gl_FragColor = vec4(s / w, c.g, 0., 1.); }`,
  reflejo: `${COMUN} uniform vec3 cieloA, cieloB; uniform int pasos;
  void main(){ gl_FragColor = vec4(0.); float d = texture2D(tPro, u).r; if (d >= 1.) return; vec3 p = vista(u, d), n = texture2D(tNor, u).xyz, w = (iV * vec4(p, 1.)).xyz, nw = mat3(iV) * n;
    float a = agua(w, nw, texture2D(tCol, u).rgb); if (a < .02 || -p.z > 140.) return;
    // el agua alisa el suelo; la rugosidad del asfalto y las gotas lo mueven un poco
    vec2 rz = vec2(ruido(w.xz * 9.), ruido(w.xz * 9. + 40.)) - .5, on = vec2(sin(ruido(w.xz * 7. + tie) * 18. + tie * 9.), cos(ruido(w.xz * 7. - tie + 9.) * 18. - tie * 8.)) * lluvia * .02;
    vec3 m = normalize(mix(nw, vec3(0, 1, 0), .8) + vec3(rz.x, 0, rz.y) * mix(.07, .012, a) + vec3(on.x, 0, on.y)); n = normalize((vec4(m, 0.) * iV).xyz);
    vec3 r = reflect(normalize(p), n), rw = mat3(iV) * r; float t = .15, pt = 0., paso = .22, j = ign(gl_FragCoord.xy); t += paso * j; vec3 c = vec3(0.); float si = 0.; vec2 q = u;
    for (int i = 0; i < 48; i++) { if (i >= pasos) break; vec3 s = p + r * t; if (s.z > -.3) break; vec4 k = P * vec4(s, 1.); q = k.xy / k.w * .5 + .5; if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) break;
      float z = vistaEn(q).z, df = z - s.z; if (df > .02 && df < .5 + paso * 1.6) { float A = pt, B = t; for (int e = 0; e < 5; e++) { float M = (A + B) * .5; vec3 v = p + r * M; vec4 y = P * vec4(v, 1.); q = y.xy / y.w * .5 + .5; if (vistaEn(q).z > v.z) B = M; else A = M; }
        c = min(texture2D(tCol, q).rgb, vec3(12.)); si = smoothstep(0., .08, q.x) * smoothstep(1., .92, q.x) * smoothstep(1., .9, q.y); break; } pt = t; t += paso; paso *= 1.13; }
    vec3 ci = mix(cieloA, cieloB, clamp(rw.y * 1.6, 0., 1.)) * .75; c = mix(ci, c, si);
    float fr = .05 + .95 * pow(1. - clamp(dot(-normalize(p), n), 0., 1.), 4.); float f = clamp(fr * 1.25 + .06, 0., .94) * a * smoothstep(140., 90., -p.z); gl_FragColor = vec4(c, f); }`,
  refBlur: `${COMUN} uniform sampler2D tA; void main(){ vec4 s = vec4(0.); float w = 0., z = vistaEn(u).z; for (int i = -4; i <= 4; i++) for (int j = -1; j <= 1; j++) { vec2 q = u + vec2(float(j) * 1.2, float(i) * 1.5) * px * 2.; vec4 c = texture2D(tA, q); float k = exp(-abs(float(i)) * .28 - abs(float(j)) * .5) * step(.001, c.a); k *= exp(-abs(vistaEn(q).z - z) / (1. - z * .12)); s += c * k; w += k; }
    vec4 c0 = texture2D(tA, u); gl_FragColor = w > 0. && c0.a > .001 ? vec4(s.rgb / w, c0.a) : vec4(0.); }`,
  rayos: `${COMUN} uniform vec2 sol; void main(){ vec2 d = (sol - u) / 28. * .9; vec2 q = u + d * ign(gl_FragCoord.xy); float s = 0., k = 1.; for (int i = 0; i < 28; i++) { if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) s += step(1., texture2D(tPro, q).r) * k * smoothstep(.75, .0, distance(q * vec2(px.y / px.x, 1.), sol * vec2(px.y / px.x, 1.))); k *= .955; q += d; } gl_FragColor = vec4(s / 15., 0., 0., 1.); }`,
  compone: `${COMUN} uniform sampler2D tAO, tRef, tRay; uniform vec3 solV, solC, brumaC; uniform float kAO, kRay, bruma, suelo, noche; uniform int nL, nF; uniform vec4 lP[${MAX_L}], lC[${MAX_L}], fP[${MAX_F}]; uniform vec3 fD[${MAX_F}];
  void main(){ vec3 c = texture2D(tCol, u).rgb; float d = texture2D(tPro, u).r; bool ci = d >= 1.; vec3 p = vista(u, ci ? .9999 : d), w = (iV * vec4(p, 1.)).xyz, o = iV[3].xyz, v = w - o; float dist = ci ? 1400. : length(v); v = normalize(v); vec3 luz = vec3(0.), aire = vec3(0.);
    if (!ci) { vec3 n = mat3(iV) * texture2D(tNor, u).xyz; float a = agua(w, n, c); vec4 r = texture2D(tRef, u);
      vec3 alb = min(c * 2.2, vec3(.85)); c *= mix(1., texture2D(tAO, u).r, kAO * smoothstep(160., 60., dist));
      #if LUCES
      if (dist < 110.) { for (int i = 0; i < ${MAX_L}; i++) { if (i >= nL) break; vec3 l = lP[i].xyz - w; float e = length(l); if (e > lP[i].w) continue; l /= e; float k = 1. - e / lP[i].w; float cono = mix(1., smoothstep(-.05, .6, l.y), lC[i].w); luz += lC[i].rgb * (max(dot(n, l), 0.) * .9 + .1) * k * k * cono / (1. + e * e * .035); }
        for (int i = 0; i < ${MAX_F}; i++) { if (i >= nF) break; vec3 l = fP[i].xyz - w; float e = length(l); if (e > 26.) continue; l /= e; float k = 1. - e / 26.; luz += vec3(3.2, 2.9, 2.3) * fP[i].w * smoothstep(.86, .97, dot(-l, normalize(fD[i]))) * (max(dot(n, l), 0.) * .8 + .2) * k * k; }
        c += alb * luz * .5; }
      #endif
      c *= 1. - .42 * a; c = mix(c, r.rgb, r.a); }
    #if LUCES
    // halo de cada luz en el aire húmedo: integral exacta de 1/d² a lo largo de la mirada
    for (int i = 0; i < ${MAX_L}; i++) { if (i >= nL) break; vec3 q = lP[i].xyz - o; float b = dot(q, v), h = sqrt(max(dot(q, q) - b * b, .02)); aire += lC[i].rgb * (atan((dist - b) / h) + atan(b / h)) / h * smoothstep(lP[i].w * .7, 0., h); }
    c += aire * (.004 + .016 * bruma);
    #endif
    float alt = max(v.y, -.35), hf = 1. - exp(-dist * .0035 * bruma * exp(-max(0., mix(o.y, w.y, .5) - suelo) * .06)); if (!ci) hf = .74 * (1. - exp(-hf / .74)); // el valle se vela, no se borra
    float s = pow(max(dot(v, solV), 0.), 10.);
    c = mix(c, brumaC + solC * s * .5, ci ? hf * smoothstep(.3, 0., alt) * .7 : hf); c += solC * texture2D(tRay, u).r * kRay * (.25 + .75 * pow(max(dot(v, solV), 0.), 3.)); float sano = c.r + c.g + c.b; if (!(sano > -1e3 && sano < 1e5)) c = brumaC; gl_FragColor = vec4(max(c, 0.), 1.); }`, // un píxel no válido se quedaría para siempre en la exposición
  baja: `${COMUN} uniform sampler2D tA; uniform vec2 pa; uniform float umbral; void main(){ vec3 c = (texture2D(tA, u + pa * vec2(-1, -1)).rgb + texture2D(tA, u + pa * vec2(1, -1)).rgb + texture2D(tA, u + pa * vec2(-1, 1)).rgb + texture2D(tA, u + pa).rgb) * .25; c = min(c, vec3(20.)); if (umbral > 0.) { float l = lum(c); c *= max(l - umbral, 0.) / (l + 1e-4); } gl_FragColor = vec4(c, 1.); }`,
  sube: `${COMUN} uniform sampler2D tA; uniform vec2 pa; void main(){ vec3 c = texture2D(tA, u).rgb * 4.; c += (texture2D(tA, u + vec2(pa.x, 0)).rgb + texture2D(tA, u - vec2(pa.x, 0)).rgb + texture2D(tA, u + vec2(0, pa.y)).rgb + texture2D(tA, u - vec2(0, pa.y)).rgb) * 2.; c += texture2D(tA, u + pa).rgb + texture2D(tA, u - pa).rgb + texture2D(tA, u + pa * vec2(1, -1)).rgb + texture2D(tA, u + pa * vec2(-1, 1)).rgb; gl_FragColor = vec4(c / 16., 1.); }`,
  ojo: `${COMUN} uniform sampler2D tA, tB; uniform float k, clave; void main(){ float s = 0.; for (int i = 0; i < 6; i++) for (int j = 0; j < 6; j++) s += log(lum(texture2D(tA, (vec2(i, j) + .5) / 6.).rgb) + .004); if (!(s > -1e3 && s < 1e3)) s = 36. * log(clave); float e = clamp(pow(clave / exp(s / 36.), .4), .72, 1.45), a = texture2D(tB, vec2(.5)).r; gl_FragColor = vec4(a > .5 && a < 2. ? mix(a, e, k) : e, 0., 0., 1.); }`,
  final: `${COMUN} uniform sampler2D tA, tBri, tOjo; uniform mat4 ant; uniform vec3 yo; uniform float kMov, kBri, kExp, kCine, corte, mudo, kUl;
  void main(){ if (u.x < corte) { gl_FragColor = vec4(texture2D(tCol, u).rgb, 1.); } else {
      vec3 c = texture2D(tA, u).rgb; vec3 bl = (texture2D(tA, u + vec2(px.x, 0)).rgb + texture2D(tA, u - vec2(px.x, 0)).rgb + texture2D(tA, u + vec2(0, px.y)).rgb + texture2D(tA, u - vec2(0, px.y)).rgb) * .25; c = max(c + clamp((c - bl) * .3, -.1, .1), 0.);
      if (kMov > 0.) { vec3 w = (iV * vec4(vistaEn(u), 1.)).xyz; vec4 q = ant * vec4(w, 1.); vec2 ve = q.w > 0. ? (u - (q.xy / q.w * .5 + .5)) * kMov : vec2(0.); ve *= smoothstep(2.2, 4., distance(w, yo)); float l = length(ve); if (l > .035) ve *= .035 / l;
        if (l > .0012) { float j = ign(gl_FragCoord.xy) - .5; vec3 s = c; for (int i = 1; i < 9; i++) s += texture2D(tA, u + ve * ((float(i) + j) / 8. - .5)).rgb; c = s / 9.; } }
      c += texture2D(tBri, u).rgb * kBri; c *= mix(1., texture2D(tOjo, vec2(.5)).r, kExp); gl_FragColor = vec4(c, 1.); }
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    if (u.x >= corte) { vec3 c = gl_FragColor.rgb; float l = lum(c); vec3 g = mix(vec3(l), c, .95 + .13 * kUl); g = mix(g, g * g * (3. - 2. * g), .42 + .2 * kUl); g *= mix(vec3(.95, 1., 1.03), vec3(1.035, 1., .94), smoothstep(.15, .75, l)); vec2 e = u - .5; g *= 1. - dot(e, e) * .42; g += (h2(gl_FragCoord.xy + fract(tie) * 91.) - .5) * .014; gl_FragColor.rgb = mix(c, g, kCine); }
    if (corte > 0. && corte < 1. && abs(u.x - corte) < px.x * 1.5) gl_FragColor.rgb = vec3(1., .82, .25); }`,
};

// móvil: la composición y el acabado van en una sola pasada (cada pasada a pantalla completa cuesta mucho en un teléfono)
const GRADO = F.final.slice(F.final.indexOf('#include <tonemapping_fragment>')).replaceAll(' * kUl', ' * 0.');
F.ligero = F.compone.replace('uniform float kAO', 'uniform sampler2D tBri, tOjo; uniform float kBri, kExp, kCine, corte, kAO').replace('gl_FragColor = vec4(max(c, 0.), 1.); }', `c = max(c, 0.) + texture2D(tBri, u).rgb * kBri; c *= mix(1., texture2D(tOjo, vec2(.5)).r, kExp); gl_FragColor = vec4(u.x < corte ? texture2D(tCol, u).rgb : c, 1.);
    ${GRADO}`);

Object.assign(F, PASES(COMUN), { componeU: compone(F.compone) });

export function creaImagen(g, op, luces) {
  const r = g.renderer, pinta = r.render.bind(r), geo = new T.PlaneGeometry(2, 2), cam0 = new T.Camera(), esc = new T.Scene(), malla = new T.Mesh(geo); malla.frustumCulled = false; esc.add(malla);
  r.info.autoReset = false;
  const U = { tCol: { value: null }, tPro: { value: null }, tNor: { value: null }, iP: { value: new T.Matrix4() }, P: { value: new T.Matrix4() }, iV: { value: new T.Matrix4() }, px: { value: new T.Vector2() }, tie: { value: 0 }, mojado: { value: 0 }, lluvia: { value: 0 } };
  const v = (value) => ({ value });
  const mat = (k, mas = {}, extra = {}) => new T.ShaderMaterial({ name: 'next-' + k, vertexShader: VS, fragmentShader: F[k], uniforms: { ...U, ...mas }, depthTest: false, depthWrite: false, ...extra });
  const M = {
    normal: mat('normal'), ao: mat('ao'), aoBlur: mat('aoBlur', { tA: v(null), dir: v(new T.Vector2()) }),
    reflejo: mat('reflejo', { cieloA: v(new T.Color()), cieloB: v(new T.Color()), pasos: v(40) }), refBlur: mat('refBlur', { tA: v(null) }), rayos: mat('rayos', { sol: v(new T.Vector2()) }),
    compone: mat('compone', { tAO: v(null), tRef: v(null), tRay: v(null), solV: v(new T.Vector3()), solC: v(new T.Color()), brumaC: v(new T.Color()), kAO: v(1), kRay: v(0), bruma: v(0), suelo: v(0), noche: v(0), nL: v(0), nF: v(0), lP: v(luces.pos), lC: v(luces.col), fP: v(luces.fPos), fD: v(luces.fDir) }, { defines: { LUCES: 0 } }),
    baja: mat('baja', { tA: v(null), pa: v(new T.Vector2()), umbral: v(0) }), sube: mat('sube', { tA: v(null), pa: v(new T.Vector2()) }, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendEquation: T.AddEquation, transparent: true }),
    ojo: mat('ojo', { tA: v(null), tB: v(null), k: v(1), clave: v(.2) }),
    final: mat('final', { tA: v(null), tBri: v(null), tOjo: v(null), ant: v(new T.Matrix4()), yo: v(new T.Vector3()), kMov: v(0), kBri: v(0), kExp: v(0), kCine: v(0), kUl: v(0), corte: v(0) }),
  };
  M.ligero = mat('ligero', { ...M.compone.uniforms, tBri: M.final.uniforms.tBri, tOjo: M.final.uniforms.tOjo, kBri: M.final.uniforms.kBri, kExp: M.final.uniforms.kExp, kCine: M.final.uniforms.kCine, corte: M.final.uniforms.corte }, { defines: { LUCES: 1 } });
  // lo de Ultra no se crea (ni se compila) hasta que se usa
  let U4 = null; const ultra = () => U4 ??= {
    rebote: mat('rebote', { cua: v(0) }), reboteBlur: mat('reboteBlur', { tA: v(null), dir: v(new T.Vector2()) }), solBlur: mat('solBlur', { tA: v(null) }), junta: mat('junta', { tA: v(null), tH: v(null), ant: v(new T.Matrix4()), vale: v(0), cerca: v(0) }),
    sol: mat('sol', { tSom: v(null), mSom: v(new T.Matrix4()), solVi: v(new T.Vector3()), solV: M.compone.uniforms.solV, cua: v(0), aireK: v(0), conSom: v(0), lejos: v(80) }), componeU: mat('componeU', { ...M.compone.uniforms, tGI: v(null), tSol: v(null) }, { defines: { LUCES: 0 } }),
  };
  let cua = 0, H = null, hayH = false; const limpia4 = () => { if (H) for (const x of H) x.dispose(); H = null; hayH = false; }, Pj = new T.Matrix4(), PjI = new T.Matrix4();
  const HF = { type: T.HalfFloatType, depthBuffer: false, magFilter: T.LinearFilter, minFilter: T.LinearFilter };
  const rt = (w, h, o = {}) => new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { ...HF, ...o });
  let R = null, clave = '', mojado = 0, ojos = [rt(1, 1), rt(1, 1)];
  const neg = new T.DataTexture(new Uint8Array(4), 1, 1), bla = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); neg.needsUpdate = bla.needsUpdate = true;
  const antVP = new T.Matrix4(), tam = new T.Vector2(), a = new T.Vector3(); let hayAnt = false; const antPos = new T.Vector3();
  const pasa = (m, destino) => { malla.material = m; r.setRenderTarget(destino); pinta(esc, cam0); };

  function prepara() {
    r.getDrawingBufferSize(tam); const k = tam.x + 'x' + tam.y + '|' + op.msaa + (op.ligero ? 'L' : '') + (op.ultra ? 'U' : ''); if (k === clave) return; clave = k; limpia4();
    if (R) { R.pro.dispose(); for (const x of [R.esc, R.nor, R.ao, R.ao2, R.ref, R.ref2, R.ray, R.com, ...R.bri]) x.dispose(); }
    const w = tam.x, h = tam.y, L = op.ligero, x1 = (n) => L ? 1 : n, pro = new T.DepthTexture(w, h, T.UnsignedIntType);
    R = { pro, esc: rt(w, h, { depthBuffer: true, depthTexture: pro, samples: op.msaa }), nor: rt(w, h, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }), ao: rt(x1(w / 2), x1(h / 2)), ao2: rt(x1(w / 2), x1(h / 2)), ref: rt(w / 2, h / 2), ref2: rt(w / 2, h / 2), ray: rt(x1(w / 4), x1(h / 4)), com: rt(x1(w), x1(h)), bri: [] };
    for (let i = 0, x = w / (L ? 4 : 2), y = h / (L ? 4 : 2); i < (L ? 4 : 6) && y > 6; i++, x /= 2, y /= 2) R.bri.push(rt(x, y));
    if (op.ultra) H = [rt(w, h), rt(w, h), rt(w / 2, h / 2), rt(w / 2, h / 2), rt(w, h), rt(w, h)];
    U.px.value.set(1 / w, 1 / h); hayAnt = false;
  }

  return {
    pinta, M,
    // compila lo que se va a ver con el mismo destino con el que se pintará: así no se compila dos veces ni da tirones al empezar
    calienta(obj, cam) { if (op.directo) return r.compileAsync(obj, cam, g.scene); prepara(); const de = r.getRenderTarget(); r.setRenderTarget(R.esc); const p = r.compileAsync(obj, cam, g.scene); r.setRenderTarget(de); return p; },
    get mojado() { return mojado; },
    dibuja(scene, cam, dt) {
      // equipo justo: directo a la pantalla, sin pasadas intermedias
      if (op.directo) { limpia4(); if (R) { R.pro.dispose(); for (const x of [R.esc, R.nor, R.ao, R.ao2, R.ref, R.ref2, R.ray, R.com, ...R.bri]) x.dispose(); R = null; clave = ''; } r.info.reset(); r.setRenderTarget(null); const e = r.toneMappingExposure; r.toneMappingExposure = e * (1.12 + .25 * luces.noche); pinta(scene, cam); r.toneMappingExposure = e; return; }
      prepara(); r.info.reset(); const S = g.S, dentro = !!S.inside, noche = luces.noche;
      const meta = dentro ? 0 : S.rain || op.mojado === 2 ? 1 : 0; mojado += (meta - mojado) * (1 - Math.exp(-dt * (meta ? .45 : .02))); if (op.mojado === 2 && !dentro) mojado = 1; if (dentro) mojado = 0;
      const auto = r.autoClear; r.autoClear = true;
      const X4 = op.ultra ? ultra() : null; if (X4) { cua = (cua + 1) % 64; Pj.copy(cam.projectionMatrix); PjI.copy(cam.projectionMatrixInverse); cam.projectionMatrix.elements[8] += (halton(cua % 16 + 1, 2) - .5) * 2 / tam.x; cam.projectionMatrix.elements[9] += (halton(cua % 16 + 1, 3) - .5) * 2 / tam.y; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }
      const cielo = X4 && !dentro ? scene.children.find((o) => o.isHemisphereLight) : null, sI = g.sun.intensity, hI = cielo?.intensity; if (cielo) { g.sun.intensity *= 1 + .38 * (1 - noche); cielo.intensity *= 1 - .3 * (1 - noche); } // más sol y menos relleno: lo que falta en la sombra lo pone el rebote
      r.setRenderTarget(R.esc); try { pinta(scene, cam); } finally { if (cielo) { g.sun.intensity = sI; cielo.intensity = hI; } }
      r.autoClear = false;
      U.tCol.value = R.esc.texture; U.tPro.value = R.pro; U.tNor.value = R.nor.texture; U.P.value.copy(cam.projectionMatrix); U.iP.value.copy(cam.projectionMatrixInverse); U.iV.value.copy(cam.matrixWorld); U.tie.value = performance.now() / 1000 % 600; U.mojado.value = op.reflejos ? mojado : 0; U.lluvia.value = S.rain && !dentro ? 1 : 0;
      const L = op.ligero; if (!L || mojado > .01 || luces.n || luces.nf) pasa(M.normal, R.nor);
      if (op.oclusion && !X4) { pasa(M.ao, R.ao); for (const [de, ha, x, y] of [[R.ao, R.ao2, 1, 0], [R.ao2, R.ao, 0, 1]]) { M.aoBlur.uniforms.tA.value = de.texture; M.aoBlur.uniforms.dir.value.set(x * 2 / tam.x, y * 2 / tam.y); pasa(M.aoBlur, ha); } }
      const sk = scene.userData.sky.material.uniforms, conRef = op.reflejos && mojado > .02;
      if (conRef) { const m = M.reflejo.uniforms; m.cieloA.value.copy(sk.mid.value); m.cieloB.value.copy(sk.top.value); m.pasos.value = op.pasos; pasa(M.reflejo, R.ref); M.refBlur.uniforms.tA.value = R.ref.texture; pasa(M.refBlur, R.ref2); }
      const sol = a.copy(g.sun.position).sub(g.sun.target.position).normalize(), C = M.compone.uniforms; C.solV.value.copy(sol);
      const mira = sol.dot(cam.getWorldDirection(new T.Vector3())), sp = sol.clone().multiplyScalar(1000).add(cam.position).project(cam); let kRay = 0;
      if (op.rayos && !dentro && noche < .7 && mira > .1) { kRay = Math.min(1, (mira - .1) * 2.5) * (1 - noche) * (S.rain ? .15 : 1); M.rayos.uniforms.sol.value.set(sp.x * .5 + .5, sp.y * .5 + .5); pasa(M.rayos, R.ray); }
      const def = op.luces && !dentro ? 1 : 0; if (M.compone.defines.LUCES !== def) { M.compone.defines.LUCES = def; M.compone.needsUpdate = true; }
      C.tAO.value = op.oclusion ? R.ao.texture : bla; C.tRef.value = conRef ? R.ref2.texture : neg; C.tRay.value = kRay ? R.ray.texture : neg; C.kAO.value = op.oclusion ? .85 : 0; C.kRay.value = kRay * .5; C.solC.value.copy(g.sun.color).multiplyScalar(.55 * (1 - noche * .92) * (S.rain ? .3 : 1)); C.nL.value = luces.n; C.nF.value = luces.nf; C.noche.value = noche;
      const alba = Math.max(0, 1 - Math.abs(noche - .5) * 2); C.bruma.value = dentro || !op.bruma ? 0 : .22 + .5 * alba + .12 * noche + (S.rain ? .4 : 0) + .25 * mojado; if (g.vistaClara) C.bruma.value *= .12; C.brumaC.value.copy(scene.fog.color).multiplyScalar(.9); C.suelo.value = g.hgt(g.player.x, g.player.z);
      if (!L && !X4) pasa(M.compone, R.com);
      if (X4) { // rebote y sol, juntarlo todo y sumar los fotogramas anteriores
        X4.rebote.uniforms.cua.value = X4.sol.uniforms.cua.value = cua; pasa(X4.rebote, H[2]); for (const [de, ha, x, y] of [[H[2], H[3], 1, 0], [H[3], H[2], 0, 1]]) { X4.reboteBlur.uniforms.tA.value = de.texture; X4.reboteBlur.uniforms.dir.value.set(x * 2 / tam.x, y * 2 / tam.y); pasa(X4.reboteBlur, ha); }
        const s = X4.sol.uniforms, sm = g.sun.shadow, mapa = r.shadowMap.enabled && !dentro ? sm.map?.depthTexture : null, dia = dentro ? 0 : (1 - noche) * (S.rain ? .25 : 1); s.tSom.value = mapa?.compareFunction ? mapa : null; s.conSom.value = s.tSom.value ? 1 : 0; s.mSom.value.copy(sm.matrix); s.solVi.value.copy(sol).transformDirection(cam.matrixWorldInverse); s.aireK.value = op.bruma && s.conSom.value ? dia * (.55 + C.bruma.value * 1.2) : 0; pasa(X4.sol, H[4]); X4.solBlur.uniforms.tA.value = H[4].texture; pasa(X4.solBlur, H[5]);
        const m = X4.componeU; if (m.defines.LUCES !== def) { m.defines.LUCES = def; m.needsUpdate = true; } m.uniforms.tGI.value = H[2].texture; m.uniforms.tSol.value = H[5].texture; C.kRay.value *= .5; pasa(m, R.com);
        const j = X4.junta.uniforms; j.tA.value = R.com.texture; j.tH.value = H[0].texture; j.ant.value.copy(antVP); j.vale.value = hayH && hayAnt && cam.position.distanceTo(antPos) < 6 ? 1 : 0; j.cerca.value = window.__next?.vista?.modo === 'primera' ? 1.15 : 0; pasa(X4.junta, H[1]); [H[0], H[1]] = [H[1], H[0]]; hayH = true; cam.projectionMatrix.copy(Pj); cam.projectionMatrixInverse.copy(PjI);
      }
      const final4 = X4 ? H[0] : R.com;
      const B = R.bri; { let de = L ? R.esc : final4, tw = tam.x, th = tam.y; const m = M.baja.uniforms; for (let i = 0; i < B.length; i++) { m.tA.value = de.texture; m.pa.value.set((L && !i ? 1 : .5) / tw, (L && !i ? 1 : .5) / th); m.umbral.value = i ? 0 : .0001; pasa(M.baja, B[i]); de = B[i]; tw = B[i].width; th = B[i].height; } }
      { const m = M.ojo.uniforms; m.tA.value = B[B.length - 1].texture; m.tB.value = ojos[0].texture; m.k.value = 1 - Math.exp(-dt * 1.6); m.clave.value = dentro ? .16 : .26 * (1 - noche) + .055 * noche; pasa(M.ojo, ojos[1]); ojos.reverse(); }
      if (op.brillo) for (let i = B.length - 1; i > 0; i--) { M.sube.uniforms.tA.value = B[i].texture; M.sube.uniforms.pa.value.set(1 / B[i].width, 1 / B[i].height); pasa(M.sube, B[i - 1]); }
      const f = M.final.uniforms; f.tA.value = final4.texture; f.tBri.value = op.brillo ? B[0].texture : neg; f.tOjo.value = ojos[0].texture; f.ant.value.copy(antVP); f.yo.value.set(g.player.x, C.suelo.value + 1, g.player.z); if (g.player.car) f.yo.value.y += .2;
      if (cam.position.distanceTo(antPos) > 6) hayAnt = false; antPos.copy(cam.position);
      f.kMov.value = op.movimiento && hayAnt && dt > 0 ? Math.min(1, .011 / Math.max(dt, .004)) : 0; f.kUl.value = X4 ? 1 : 0; f.kBri.value = (.022 + .02 * noche) * (X4 ? 1.5 : 1); f.kExp.value = op.exposicion ? 1 : 0; f.kCine.value = op.cine ? 1 : 0; f.corte.value = op.corte;
      pasa(L ? M.ligero : M.final, null); antVP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); hayAnt = true; r.autoClear = auto;
    },
  };
}
