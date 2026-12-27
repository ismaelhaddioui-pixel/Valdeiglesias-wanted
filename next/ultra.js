// Calidad Ultra, solo para ordenadores con buena gráfica. Cuatro cosas que ya hacen los juegos grandes, escritas para este:
// luz que rebota de unas superficies a otras, sombra fina de contacto hacia el sol, aire con volumen que el sol atraviesa, y un
// antialias que junta varios fotogramas. Todo sale del color, la profundidad y el mapa de sombras que el juego ya pinta.
/** Punto n (desde 1) de la serie de Halton en la base b: reparte las muestras sin repetirlas. */
export function halton(n, b) { let f = 1, r = 0; while (n > 0) { f /= b; r += f * (n % b); n = Math.floor(n / b); } return r; }

export const PASES = (COMUN) => ({
  // rgb: luz que llega rebotada de lo que se ve alrededor; a: cuánto cielo se ve desde el punto
  rebote: `${COMUN} uniform float cua; void main(){ float d = texture2D(tPro, u).r; if (d >= 1.) { gl_FragColor = vec4(0., 0., 0., 1.); return; }
    vec3 p = vista(u, d), n = texture2D(tNor, u).xyz; p += n * (.012 - p.z * .0014); float g = ign(gl_FragCoord.xy + cua * 5.588238), a0 = g * 6.2832, oc = 0.; vec3 gi = vec3(0.);
    float R = 3.2, rp = min(R * P[1][1] * .5 / -p.z, .34);
    for (int i = 0; i < 20; i++) { float k = (float(i) + fract(g * 7.31)) / 20., a = a0 + float(i) * 2.39996; vec2 o = vec2(cos(a) * px.x / px.y, sin(a)) * rp * k * k; vec2 q = u + o; if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) continue;
      float dq = texture2D(tPro, q).r; if (dq >= 1.) continue; vec3 v = vista(q, dq) - p; float l = length(v) + 1e-4; v /= l; float co = max(0., dot(n, v) - .06), ce = smoothstep(R * 1.3, R * .15, l); oc += co * smoothstep(1.7, .2, l);
      float da = max(0., dot(texture2D(tNor, q).xyz, -v)); gi += min(texture2D(tCol, q).rgb, vec3(4.)) * co * (.15 + .85 * da) * ce; }
    gl_FragColor = vec4(gi / 20. * 3.4, clamp(1. - oc / 20. * 2.7, 0., 1.)); }`,
  reboteBlur: `${COMUN} uniform sampler2D tA; uniform vec2 dir; void main(){ vec4 s = texture2D(tA, u); float w = 1., z = vistaEn(u).z; vec3 n = texture2D(tNor, u).xyz;
    for (int i = -4; i <= 4; i++) { if (i == 0) continue; vec2 q = u + dir * float(i); float k = exp(-abs(vistaEn(q).z - z) / (.05 - z * .02)) * pow(max(0., dot(n, texture2D(tNor, q).xyz)), 8.) * (1. - abs(float(i)) * .16); s += texture2D(tA, q) * k; w += k; } gl_FragColor = s / w; }`,
  // r: sombra corta hacia el sol (rejas, macetas, bordillos: lo que el mapa de sombras no llega a dibujar); g: luz del aire
  sol: `${COMUN} uniform highp sampler2DShadow tSom; uniform mat4 mSom; uniform vec3 solVi, solV; uniform float cua, aireK, conSom, lejos;
    float som(vec3 w){ vec4 s = mSom * vec4(w, 1.); vec3 q = s.xyz / s.w; if (conSom < .5 || q.x < .002 || q.x > .998 || q.y < .002 || q.y > .998 || q.z > 1.) return 1.; return texture(tSom, vec3(q.xy, q.z - .0009)); }
    void main(){ float d = texture2D(tPro, u).r, g = ign(gl_FragCoord.xy + cua * 5.588238), so = 0.; bool ci = d >= 1.; vec3 p = vista(u, ci ? .9999 : d);
      if (!ci && -p.z < 60.) { vec3 n = texture2D(tNor, u).xyz; if (dot(n, solVi) > .02) { float L = .35 + -p.z * .02, t; vec3 b = p + n * (.012 - p.z * .0012); for (int i = 0; i < 14; i++) { t = L * (float(i) + g) / 14.; vec3 s = b + solVi * t; vec4 k = P * vec4(s, 1.); vec2 q = k.xy / k.w * .5 + .5; if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) break; float df = vistaEn(q).z - s.z; if (df > .012 - s.z * .0008 && df < .16 - s.z * .008) { so = 1. - t / L * .6; break; } } so *= smoothstep(60., 35., -p.z); } }
      float ai = 0.; if (aireK > 0.) { vec3 w = (iV * vec4(p, 1.)).xyz, o = iV[3].xyz, v = w - o; float D = min(ci ? 1e4 : length(v), lejos); v = normalize(v); float mu = dot(v, solV), G = .62, f = (1. - G * G) / pow(1. + G * G - 2. * G * mu, 1.5) * .08 + .02; for (int i = 0; i < 26; i++) { float t = (float(i) + g) / 26.; t *= t; ai += som(o + v * D * t) * 2. * (float(i) + g) / 26.; } ai = ai / 26. * f * (1. - exp(-D * .03)); }
      gl_FragColor = vec4(so, ai * aireK, -p.z, 1.); }`,
  solBlur: `${COMUN} uniform sampler2D tA; void main(){ vec4 c = texture2D(tA, u), s = c; float w = 1.; for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) { if (i == 0 && j == 0) continue; vec4 q = texture2D(tA, u + vec2(float(i), float(j)) * px * 1.5); float k = exp(-abs(q.b - c.b) / (.04 * c.b + .06)) * exp(-float(i * i + j * j) * .22); s += q * k; w += k; } gl_FragColor = vec4(mix(c.r, s.r / w, .7), s.g / w, c.b, 1.); }`,
  // junta este fotograma (movido una fracción de píxel) con los anteriores, siguiendo el movimiento de la cámara
  junta: `${COMUN} uniform sampler2D tA, tH; uniform mat4 ant; uniform float vale, cerca;
    vec3 a(vec3 c){ return vec3(dot(c, vec3(.25, .5, .25)), dot(c, vec3(.5, 0., -.5)), dot(c, vec3(-.25, .5, -.25))); } vec3 b(vec3 c){ return vec3(c.x + c.y - c.z, c.x + c.z, c.x - c.y - c.z); }
    vec3 T1(vec3 c){ return c / (1. + lum(c)); } vec3 T2(vec3 c){ return c / max(1e-3, 1. - lum(c)); }
    void main(){ vec3 c0 = T1(texture2D(tA, u).rgb); if (vale < .5) { gl_FragColor = vec4(T2(c0), 1.); return; } vec3 m = vec3(0.), m2 = vec3(0.); float dz = 1.; vec2 qz = u;
      for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 q = u + vec2(float(i), float(j)) * px; vec3 c = a(T1(texture2D(tA, q).rgb)); m += c; m2 += c * c; float z = texture2D(tPro, q).r; if (z < dz) { dz = z; qz = q; } }
      m /= 9.; vec3 si = sqrt(max(m2 / 9. - m * m, 0.)); vec3 vi = vista(qz, dz); vec4 k = ant * (iV * vec4(vi, 1.)); vec2 h = -vi.z < cerca ? u : u + (k.xy / k.w * .5 + .5) - qz; if (h.x < 0. || h.x > 1. || h.y < 0. || h.y > 1. || k.w <= 0.) { gl_FragColor = vec4(T2(c0), 1.); return; }
      // la historia se lee con cinco toques (Catmull-Rom): con uno solo la imagen se va quedando borrosa
      vec2 tm = 1. / px, sp = h * tm, t1 = floor(sp - .5) + .5, f = sp - t1, w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w12 = w1 + w2, t0 = (t1 - 1.) * px, t3 = (t1 + 2.) * px, t12 = (t1 + w2 / w12) * px;
      vec4 s = vec4(T1(texture2D(tH, vec2(t12.x, t0.y)).rgb), 1.) * w12.x * w0.y + vec4(T1(texture2D(tH, vec2(t0.x, t12.y)).rgb), 1.) * w0.x * w12.y + vec4(T1(texture2D(tH, t12).rgb), 1.) * w12.x * w12.y + vec4(T1(texture2D(tH, vec2(t3.x, t12.y)).rgb), 1.) * w3.x * w12.y + vec4(T1(texture2D(tH, vec2(t12.x, t3.y)).rgb), 1.) * w12.x * w3.y;
      vec3 y = a(max(s.rgb / s.a, 0.)), e = si * 1.15 + 1e-4, d = y - m, r = abs(d / e); float mx = max(r.x, max(r.y, r.z)); if (mx > 1.) y = m + d / mx; float mov = length((h - u) * tm), al = mix(.07, .2, clamp(mov * .04, 0., 1.)); vec3 q = max(b(y), 0.); gl_FragColor = vec4(T2(min(mix(q, c0, al), vec3(.995))), 1.); if (!(gl_FragColor.r + gl_FragColor.g + gl_FragColor.b < 1e5)) gl_FragColor = vec4(T2(c0), 1.); }`,
});
// ---- materiales: relieve de verdad y brillo según lo pulido que esté cada cosa ----
/** Rugosidad de cada tipo de superficie: 0 es un espejo y 1, tiza. */
export const RUGOSO = { adoquin: .42, asfalto: .58, losa: .5, teja: .68, silleria: .72, suelo: .92, arriba: .8, bajo: .8, tienda: .72 };
/** Profundidad del relieve, en metros. */
const HONDO = { adoquin: .035, silleria: .05, teja: .05 };
export const RELIEVE = `
// se avanza por la textura en la dirección de la mirada hasta chocar con el fondo de la junta (lo oscuro es lo hondo)
vec2 nxPom(sampler2D t, vec2 a, vec3 me, vec3 X, vec3 Y, vec3 N, float metros, float hondo){
  vec3 V = normalize(vNx - cameraPosition); float dist = distance(cameraPosition, vNx), k = smoothstep(16., 7., dist); if (k <= 0.) return a; vec3 d = vec3(dot(V, X), dot(V, Y), max(-dot(V, N), .12)); vec2 gx = dFdx(a), gy = dFdy(a), paso = d.xy / d.z * hondo * k / metros / 14.; float h = 0., l = nxL(me) * 1.35, p = 0., pa = 0.; vec2 q = a;
  for (int i = 0; i < 14; i++) { p = 1. - clamp(nxL(textureGrad(t, q, gx, gy).rgb) / l, 0., 1.); if (h >= p) break; pa = p - h; q += paso; h += 1. / 14.; } float so = max(h - p, 0.); return q - paso * so / max(so + pa, 1e-3); }`;
/** Brillo GGX del sol (con su sombra, que ya viene en la luz directa) y del cielo. */
export const brillo = (tipo) => `{ vec3 vN = normalize(normal), vV = normalize(vViewPosition), dif = max(diffuseColor.rgb, vec3(.004)); float rug = ${(RUGOSO[tipo] ?? .8).toFixed(2)}, al = rug * rug, nv = clamp(dot(vN, vV), .02, 1.); float cla = 1. + .5 * (.5 - clamp(nxL(dif) * 3., 0., 1.));
  #if NUM_DIR_LIGHTS > 0
  vec3 lD = directionalLights[0].direction, hH = normalize(lD + vV); float nl = max(dot(vN, lD), .02), nh = max(dot(vN, hH), 0.), a2 = al * al * cla, D = a2 / (3.14159 * pow(nh * nh * (a2 - 1.) + 1., 2.)), kk = al * .5, G = 1. / ((nl * (1. - kk) + kk) * (nv * (1. - kk) + kk)), Fh = .04 + .96 * pow(1. - max(dot(hH, vV), 0.), 5.);
  outgoingLight += min(reflectedLight.directDiffuse / dif * 3.14159 * D * G * Fh * .25, vec3(6.)) * (1. - nxV);
  #endif
  vec3 rW = inverseTransformDirection(reflect(-vV, vN), viewMatrix); float Fa = .04 + (max(1. - rug, .04) - .04) * pow(1. - nv, 5.); vec3 cR = mix(cieloA, cieloB, clamp(rW.y * 1.5, 0., 1.)); cR = mix(vec3(nxL(cR)), cR, .45); outgoingLight += cR * smoothstep(-.1, .35, rW.y) * Fa * (1. - rug * .7) * .55 * (1. - nxV); }`;
/** Mete el relieve en el código de un tipo de superficie. */
export function conRelieve(tipo, s) {
  const h = HONDO[tipo]; if (!h) return s; const m = { adoquin: ['vec2 a = q / 2.;', 2], silleria: ['/ 2.2; vec3 m', 2.2], teja: ['/ 2.5;\n', 2.5] }[tipo], pom = `a = nxPom(tMc, a, mMc, X, Y, nxN, ${m[1].toFixed(1)}, ${h});`;
  return tipo === 'silleria' ? s.replace(m[0], '/ 2.2; ' + pom + ' vec3 m') : s.replace(m[0], m[0] + ' ' + pom + '\n');
}
/** Lo que Ultra añade al juntar la imagen. */
export const compone = (F) => F
  .replace('uniform sampler2D tAO,', 'uniform sampler2D tSol, tGI, tAO,')
  .replace('c *= mix(1., texture2D(tAO, u).r, kAO * smoothstep(160., 60., dist));', 'vec4 gi = texture2D(tGI, u); vec2 so = texture2D(tSol, u).rg; float le = smoothstep(160., 60., dist); c *= mix(1., gi.a, .9 * le) * (1. - .5 * so.r * smoothstep(.05, .4, lum(c)) * (1. - noche)); c += alb * gi.rgb * le;')
  .replace('float sano =', 'c += solC * texture2D(tSol, u).g; float sano =');
