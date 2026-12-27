// El San Martín de verdad: la ortofoto oficial (PNOA, Instituto Geográfico Nacional, CC BY 4.0) da el color real a cada
// tejado, patio, huerto y calle, y los materiales escaneados (Poly Haven, CC0) ponen el relieve de cerca.
// Las ventanas tienen hueco, marco, visillo y una habitación detrás que se calcula en el sombreado (interior mapping).
import { CERCA } from './foto.js';
import { RELIEVE, brillo, conRelieve } from './ultra.js';
const T = window.THREE;
// trozo de pueblo que cubre cada foto: x, z de la esquina noroeste y lado, en metros
export const LEJOS = [-1800, -1800, 3600];
const f = (n) => n.toFixed(4);
const COMUN = `
uniform sampler2D tCom, tCerca, tLejos, tMc, tMn, tMc2, tMn2; uniform sampler2D tAz; uniform vec3 mMc, mMc2; uniform sampler2D tPis; uniform float kOrto, kLejos, kPis; uniform vec4 kCom; uniform vec3 cieloA, cieloB; varying vec3 vNx;
vec3 orto(vec2 p, float lod){ if (kCom.z > 0. && max(abs(p.x), abs(p.y)) > 1788.) return texture2D(tCom, (p - kCom.xy) / kCom.zw, max(lod - 2., 0.)).rgb;
  vec2 a = (p - vec2(${f(CERCA[0])}, ${f(CERCA[1])})) / ${f(CERCA[2])}, b = (p - vec2(${f(LEJOS[0])}, ${f(LEJOS[1])})) / ${f(LEJOS[2])};
  vec2 e = min(a, 1. - a); float k = smoothstep(0., .02, min(e.x, e.y)); vec3 l = texture2D(tLejos, clamp(b, 0., 1.), max(lod - 2., 0.)).rgb; return k > 0. ? mix(l, texture2D(tCerca, a, lod).rgb, k) : l; }
// la foto está tomada a pleno sol: se le quita esa luz (la pone el juego) y se le devuelve el color que lava la altura
vec3 nxT(vec3 c, float k, float s){ float l = dot(c, vec3(.2126, .7152, .0722)); return max(mix(vec3(l), c, s), 0.) * k; }
float nxL(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
float nxH(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float nxR(vec2 p){ vec2 i = floor(p), g = fract(p); return texture2D(tAz, (i + g * g * (3. - 2. * g) + .5) / 64.).r; } // ruido de una textura de azar: una lectura en vez de cuatro cuentas
vec3 nxM(sampler2D t, vec2 q, vec3 X, vec3 Y, vec3 N, float k){ vec2 m = (texture2D(t, q).rg * 2. - 1.) * k; return normalize(N + X * m.x + Y * m.y); }
vec3 nxCara(){
#ifdef FLAT_SHADED
vec3 n = normalize(cross(dFdx(vNx), dFdy(vNx)));
#else
vec3 n = normalize((vec4(vNormal, 0.) * viewMatrix).xyz);
#endif
 return dot(n, cameraPosition - vNx) < 0. ? -n : n; }
// zócalo de sillares de granito: m en metros a lo largo del muro y en altura
vec3 nxZoc(vec2 m, float az){ vec2 j = m / vec2(.82, .42); j.x += step(1., mod(j.y, 2.)) * .5; vec2 id = floor(j), e = min(fract(j), 1. - fract(j)) * vec2(.82, .42); float w = fwidth(m.x) + fwidth(m.y), ju = smoothstep(.014 + w, .004, min(e.x, e.y)) * min(1., .02 / (w + .012));
  return mix(vec3(.2, .185, .165), vec3(.3, .275, .24), nxH(id + az)) * (.72 + .5 * nxR(m * 5.) * nxR(m * 1.3 + 4.) + .22 * nxR(m * 17.)) * (1. - .5 * ju); }
float nxLit = 0.;
// habitación de 3 × 2,7 × 3,6 m vista por un punto q del cristal (metros desde el centro de la ventana) mirando hacia d (d.z entra)
vec3 nxCuarto(vec2 q, vec3 d, float s, float noche){
  vec3 o = vec3(q, 0.), a = vec3(1.5, 1.4, 3.6), t = (sign(d) * a - o) / (abs(d) + 1e-4) * sign(d) * sign(d); t = vec3((d.x > 0. ? 1.5 - q.x : 1.5 + q.x) / (abs(d.x) + 1e-4), (d.y > 0. ? 1.4 - q.y : 1.3 + q.y) / (abs(d.y) + 1e-4), 3.6 / d.z);
  float m = min(t.x, min(t.y, t.z)); vec3 p = o + d * m; vec3 pared = mix(vec3(.62, .56, .46), mix(vec3(.45, .52, .5), vec3(.66, .5, .38), nxH(vec2(s, 3.))), nxH(vec2(s, 9.))), c = pared;
  if (m == t.y) c = d.y > 0. ? vec3(.7) : mix(vec3(.26, .15, .08), vec3(.4, .3, .2), step(.5, fract(p.x * 3.)));
  else if (m == t.z) { vec2 k = abs(p.xy - vec2(nxH(vec2(s, 1.)) * 1.4 - .7, .35)); if (k.x < .42 && k.y < .3) c = k.x > .38 || k.y > .26 ? vec3(.12, .08, .05) : vec3(.3, .36, .4) * (.5 + nxR(p.xy * 9. + s)); if (p.y < -.45) c = mix(vec3(.2, .13, .09), vec3(.32, .22, .2), step(.5, nxH(vec2(s, 5.)))); }
  else if (p.y < -.1 && p.z > 1.2 && p.z < 2.4) c = vec3(.24, .15, .09) * (.7 + .5 * step(.06, abs(p.y + .55)));
  nxLit = step(.52, nxH(vec2(s, 7.))) * noche; vec3 bom = mix(vec3(1., .66, .34), vec3(.95, .9, .8), step(.72, nxH(vec2(s, 8.))));
  return c * (vec3(.34, .37, .42) * exp(-p.z * .75) * (1. - noche * .97) + bom * nxLit * (.55 + 1. / (1. + 1.6 * dot(p - vec3(0, 1.2, 1.8), p - vec3(0, 1.2, 1.8)))) * 1.25); }
// cielo reflejado en el cristal: arriba el cielo, abajo la casa de enfrente
vec3 nxEspejo(vec3 r){ return mix(cieloA * .28, mix(cieloA, cieloB, clamp(r.y * 1.3, 0., 1.)), smoothstep(.12, .34, r.y + .1 * nxR(r.xz * 9.))); }
`;
// huecos de cada tipo de pared en su textura: x0, y0, x1, y1 (de 0 a 1, y hacia arriba) y clase (0 ventana, 1 puerta, 2 escaparate)
const HUECOS = {
  arriba: { ancho: '1.', lista: [[92 / 256, 78 / 256, 164 / 256, 204 / 256, 0]], borde: [15 / 256, 10 / 256] },
  bajo: { ancho: '1.', lista: [[330 / 512, 76 / 256, 422 / 512, 192 / 256, 0], [92 / 512, 0, 168 / 512, 214 / 256, 1]], borde: [15 / 512, 10 / 256] },
  tienda: { ancho: '1.', lista: [24, 536, 1048, 1560].slice(0, 4).flatMap((x) => [[x / 2048, 42 / 256, (x + 278) / 2048, 186 / 256, 2], [(x + 298) / 2048, 0, (x + 380) / 2048, 186 / 256, 2]]), borde: [0, 0] },
};
const muro = (h) => `
vec3 nxN = nxCara(), nxW = nxN, nxG = vec3(0.); float nxV = 0.; bool nxOn = kOrto > .5 && abs(nxN.y) < .5;
if (nxOn) {
  vec3 V = vNx - cameraPosition; float dist = length(V); V /= dist; vec3 X = normalize(vec3(nxN.z, 0., -nxN.x)), Y = vec3(0, 1, 0); float H = dot(vNx, X);
  vec2 dh = vec2(dFdx(H), dFdy(H)), du = vec2(dFdx(vMapUv.x), dFdy(vMapUv.x)), gx = dFdx(vMapUv), gy = dFdy(vMapUv); float r = dot(dh, du) / max(dot(dh, dh), 1e-9), s = r < 0. ? -1. : 1., mW = 1. / clamp(abs(r), .03, 2.);
  vec2 id = floor(vMapUv), t = vMapUv - id; bool pared = true; vec3 base = diffuseColor.rgb; vec2 q0 = vec2(H, vNx.y) / MED;
  // pared: material escaneado con su relieve; el color de cada casa (Catastro) se respeta
  vec3 esc = texture2D(tMc, q0).rgb; float le = nxL(esc) / max(nxL(mMc), .01); vec3 cara;
  #if ESCANEO
    cara = nxT(esc, TONO, SATU) * vColor.rgb;
  #else
    cara = base * mix(1., clamp(le, .6, 1.4), .55);
  #endif
  float y = vNx.y, ch = nxR(vec2(H * 2.6, y * .22)) * .6 + nxR(vec2(H * 7., y * .5)) * .4, ma = nxR(vec2(H * .35, y * .4));
  cara *= mix(vec3(1.), (1. - .2 * smoothstep(.5, .85, ch) - .13 * smoothstep(.45, .8, ma)) * vec3(.985, .965, .93), .9);
  float cerca = 1. - smoothstep(kLejos * .6, kLejos, dist); vec3 d = vec3(dot(V, X) * s, V.y, max(-dot(V, nxN), .03)), relieve = nxM(tMn, q0, X, Y, nxN, KREL);
  vec4 hu[NH]; float cl[NH]; ${h.lista.map((l, i) => `hu[${i}] = vec4(${l.slice(0, 4).map(f).join(', ')}); cl[${i}] = ${l[4]}.;`).join(' ')}
  for (int i = 0; i < NH; i++) { vec4 R = hu[i]; if (SOLOBAJO && id.y != 0.) break; if (t.x > R.x - ${f(h.borde[0])} && t.x < R.z + ${f(h.borde[0])} && t.y > R.y - ${f(h.borde[1])} && t.y < R.w + ${f(h.borde[1])}) pared = false;
    if (t.x < R.x || t.x > R.z || t.y < R.y || t.y > R.w) continue;
    vec2 esq = vec2(mW, 3.45), ce = (R.xy + R.zw) * .5, hs = (R.zw - R.xy) * .5 * esq, p = (t - ce) * esq; float D = cl[i] > .5 ? .2 : .17; vec2 q = p + d.xy / d.z * D;
    if (cerca > 0.) {
      if (abs(q.x) > hs.x || abs(q.y) > hs.y) { // se ve el canto del muro
        vec2 k = (sign(d.xy) * hs - p) / (d.xy + vec2(1e-5)); k = mix(k, vec2(1e3), lessThan(k, vec2(0.))); bool lado = k.x < k.y; nxW = lado ? -sign(d.x) * s * X : vec3(0., -sign(d.y), 0.); float hondo = min(k.x, k.y) * d.z / D;
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(cara, vec3(nxL(cara)), .3) * mix(1., .55, hondo), cerca); relieve = nxW;
      } else if (cl[i] > .5) { // puerta o escaparate: la misma pintura, metida hacia dentro
        vec3 m = textureGrad(map, id + ce + q / esq, gx, gy).rgb * vColor.rgb; float som = smoothstep(0., .22, hs.y - q.y) * .5 + .5; diffuseColor.rgb = mix(diffuseColor.rgb, m * som, cerca); relieve = nxN;
        if (cl[i] > 1.5 && nxL(m) < .75) { vec3 re = reflect(V, nxN); float F = .05 + .95 * pow(1. - d.z, 5.); nxG = nxEspejo(re); nxV = min(F * 1.3 + .05, .85) * cerca; }
      } else { // ventana: marco, visillo, habitación y reflejo
        vec2 b = hs - abs(q); float sem = floor(dot(nxN, vNx) * .5 + .25) * 3.7 + id.x * 7.3 + id.y * 13.1 + floor(nxN.x * 4.) * 5., marco = max(step(b.x, .055), max(step(b.y, .055), step(abs(q.x), .032))); relieve = nxN; float sb = smoothstep(0., .3, hs.y - q.y) * .55 + .45;
        if (marco > .5) diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.78, .76, .71), vec3(.2, .11, .06), step(.55, nxH(vec2(floor(sem / 13.), 2.)))) * sb, cerca);
        else { float noche = clamp(emissive.r / .85, 0., 1.); vec3 c = nxCuarto(q, d, sem, noche); float hv = nxH(vec2(sem, 4.)), pl = .5 + .5 * sin(q.x * 46. + 2. * sin(q.x * 9.)); vec2 qv = q + d.xy / d.z * .09;
          float vis = hv < .5 ? .8 : hv < .78 ? smoothstep(hs.x * .45, hs.x * .55, abs(qv.x)) * .95 : 0.; vec3 tela = mix(vec3(.62, .6, .55), hv < .5 ? vec3(.62) : vec3(.42, .3, .22), .7) * (.6 + .4 * pl);
          c = mix(c, tela * (vec3(.3, .32, .36) * (1. - noche * .97) + vec3(1., .7, .4) * nxLit * .7), vis);
          vec3 on = normalize(nxN + X * (nxR(q * 2.3 + sem) - .5) * .035 + Y * (nxR(q * 2.1 - sem) - .5) * .03), re = reflect(V, on); float F = .06 + .94 * pow(1. - d.z, 4.); nxG = mix(c, nxEspejo(re), clamp(F * 1.15 + .07, 0., .92)) * mix(.55, 1., sb); nxV = cerca; } } }
  }
  if (pared) { diffuseColor.rgb = cara; if (SOLOBAJO && id.y < 0.) diffuseColor.rgb = nxZoc(vec2(H, y), 0.); } nxW = pared ? relieve : relieve;
}`;
const suelo = (cuerpo) => `vec3 nxN = nxCara(), nxW = nxN, nxG = vec3(0.); float nxV = 0.; bool nxOn = kOrto > .5; if (nxOn) { float dist = distance(cameraPosition, vNx); vec3 X = vec3(1, 0, 0), Y = vec3(0, 0, -1); vec2 q = vec2(vNx.x, -vNx.z); ${cuerpo} }`;
// muros lisos del juego: manchas, chorretones y, donde era un zócalo gris, sillares
const LISO = `if (kOrto > .5) { vec3 n = nxCara(); vec3 b = diffuseColor.rgb; if (abs(n.y) < .5) { float h = dot(vNx, normalize(vec3(n.z, 0., -n.x))); vec2 q = vec2(h, vNx.y); float sa = max(b.r, max(b.g, b.b)) - min(b.r, min(b.g, b.b));
  if (abs(b.r - .254) < .03 && abs(b.g - .231) < .03 && abs(b.b - .19) < .03) diffuseColor.rgb = nxZoc(q, 3.);
  else if (nxL(b) > .16) { float ma = nxR(q * .23) * .55 + nxR(q * .9) * .3 + nxR(q * 4.) * .15, ch = nxR(vec2(h * 1.7, vNx.y * .12)) * .6 + nxR(vec2(h * 5., vNx.y * .3)) * .4, gr = nxR(q * 23.); diffuseColor.rgb = b * mix(.74, 1.06, ma) * (1. - .22 * smoothstep(.55, .85, ch)) * (.94 + .12 * gr) * mix(vec3(1.), vec3(1., .97, .91), smoothstep(.4, .8, ma) * step(sa, .3)); } }
  else diffuseColor.rgb = b * (.84 + .24 * nxR(vNx.xz * .8) + .1 * nxR(vNx.xz * 7.)); }`;
const TROZO = {
  arriba: muro(HUECOS.arriba), bajo: muro(HUECOS.bajo), tienda: muro(HUECOS.tienda),
  // campo, patios y solares: la foto manda en el color; de cerca, hierba o arena escaneadas según lo verde que sea
  suelo: suelo(`vec3 o = orto(vNx.xz, 0.), c = nxT(o, .74, 1.25), ob = orto(vNx.xz, 2.5) ; float urb = smoothstep(820., 560., length(vNx.xz - vec2(OLDX, OLDZ))), tej = smoothstep(1.22, 1.5, ob.r / max(ob.b, .01)) * urb, lo = nxL(c), som = smoothstep(.1, .02, nxL(ob)) * urb; c = mix(c, vec3(.2, .185, .16) * (.75 + .5 * nxR(vNx.xz * .37)) , max(tej, som * .8)); ob = mix(ob, vec3(.25, .235, .205), max(tej, som * .8)); float ve = smoothstep(-.02, .05, (ob.g - max(ob.r, ob.b)) / (nxL(ob) + .03) + .02 + (nxR(vNx.xz * 2.) - .5) * .06);
    vec2 a = q / 2., b = q / 2.6; vec3 h = texture2D(tMc, a).rgb, r = texture2D(tMc2, b).rgb; vec3 hr = h / max(mMc, vec3(.02)), rr = r / max(mMc2, vec3(.02)); float k = smoothstep(85., 10., dist);
    vec3 de = mix(rr, hr, ve); c = mix(c, nxT(ob, .74, 1.3), k * .55); c *= mix(vec3(1.), clamp(de, .3, 2.2) * (.82 + .36 * nxR(vNx.xz * .8)), k); { float mo = 1. - urb, dm = dist; c = mix(c, vec3(.105, .1, .055) * (.75 + .5 * nxR(vNx.xz * .21)), smoothstep(.075, .012, nxL(c)) * .75 * mo); vec3 g2 = texture2D(tMc2, vNx.xz / 19.).rgb / max(mMc2, vec3(.02)); float ma = nxR(vNx.xz * .13) * .6 + nxR(vNx.xz * .47) * .4; c *= mix(1., clamp(nxL(g2) / .9, .55, 1.6) * (.72 + .56 * ma), mo * smoothstep(12., 45., dm) * smoothstep(900., 250., dm)); } float pd = kPis > .5 && max(abs(vNx.x), abs(vNx.z)) < 1799. ? (texture2D(tPis, (vNx.xz + 1800.) / 3600.).r * 255. - 128.) / 16. : 9., pk = smoothstep(.7, -.35, pd + (nxR(vNx.xz * 1.7) - .5) * .7); if (pk > 0.) { vec3 pt = rr; float hu = smoothstep(.5, .15, abs(pd + .95)); c = mix(c, vec3(.34, .275, .195) * clamp(pt, .45, 1.8) * (.8 + .35 * nxR(vNx.xz * .6)) * (1. - .16 * hu), pk * (pd < -1.45 ? .72 : .9)); } diffuseColor.rgb = c;
    nxW = normalize(mix(nxM(tMn2, b, X, Y, nxN, 1.1), nxM(tMn, a, X, Y, nxN, 1.3), ve)); nxW = normalize(mix(nxN, nxW, k));`),
  // calles: material escaneado y la foto le da el tono (parches, zonas claras, manchas)
  adoquin: suelo(`vec3 o = orto(vNx.xz, 3.); vec2 a = q / 2.; vec3 m = texture2D(tMc, a).rgb; float g = nxR(vNx.xz * .5); diffuseColor.rgb = nxT(m, .62, .75) * vColor.rgb * mix(.8, 1.12, g) * clamp(nxL(o) / .17, .75, 1.3); nxW = nxM(tMn, a, X, Y, nxN, 1.5);`),
  asfalto: suelo(`vec3 o = orto(vNx.xz, 3.); vec2 a = q / 2.6; vec3 m = texture2D(tMc, a).rgb; float l = nxL(m) / max(nxL(mMc), .02), p = smoothstep(.62, .66, nxR(vNx.xz * .16)), g = nxR(vNx.xz * 1.3) * .5 + nxR(vNx.xz * .31) * .5, gr = nxR(vec2(nxR(vNx.xz * .9) * 3. + vNx.x, vNx.z) * 1.4);
    diffuseColor.rgb = vec3(.098, .1, .104) * vColor.rgb * l * mix(.78, 1.25, g) * mix(1., .72, p) * clamp(nxL(o) / .16, .75, 1.35) * (1. - .55 * smoothstep(.02, .0, abs(gr - .5)) * smoothstep(.5, .7, g)); nxW = nxM(tMn, a, X, Y, nxN, .8);`),
  losa: suelo(`vec2 a = q / 2.6, j = q / vec2(.6, .4); j.x += step(1., mod(j.y, 2.)) * .5; vec2 id = floor(j), e = min(fract(j), 1. - fract(j)) * vec2(.6, .4); float an = length(fwidth(q)); float ju = smoothstep(.012 + an, .004, min(e.x, e.y)) * min(1., .016 / (an + .008)) * smoothstep(38., 14., dist); vec3 m = texture2D(tMc, a).rgb, o = orto(vNx.xz, 3.);
    float l = nxL(m) / max(nxL(mMc), .02), g = nxR(vNx.xz * .7) * .6 + nxR(vNx.xz * 3.) * .4; diffuseColor.rgb = mix(vec3(.33, .315, .29), vec3(.4, .375, .335), nxH(id)) * vColor.rgb * clamp(l, .6, 1.4) * mix(.74, 1.06, g) * mix(.9, 1.08, nxH(id + 9.)) * clamp(nxL(o) / .2, .8, 1.15) * (1. - .55 * ju);
    nxW = nxM(tMn, a, X, Y, nxN, .7);`),
  // tejados: teja árabe con el color real de cada uno; los planos que en la foto no son de teja quedan de solera
  teja: `vec3 nxN = nxCara(), nxW = nxN, nxG = vec3(0.); float nxV = 0.; bool nxOn = kOrto > .5; if (nxOn) { vec3 o = orto(vNx.xz, 2.2); bool plano = nxN.y > .985; vec3 X = plano ? vec3(1, 0, 0) : normalize(vec3(nxN.z, 0., -nxN.x)), Y = cross(nxN, X); vec2 a = vec2(dot(vNx, X), dot(vNx, Y)) / 2.5;
    float rojo = smoothstep(1.15, 1.45, o.r / max(o.b, .01)); vec3 m = texture2D(tMc, a).rgb, me = mMc, tj = mix(nxT(o, .74, 1.15) * mix(vec3(1.), m / me, .8), nxT(m, .7, .62), .4) * (.86 + .28 * nxR(vNx.xz * .7)), so = nxT(o, .72, 1.1) * (.85 + .3 * nxR(vNx.xz * 1.7)) ; float k = plano ? rojo : 1.;
    diffuseColor.rgb = mix(so, tj, k); nxW = normalize(mix(nxN, nxM(tMn, a, X, Y, nxN, 1.4), k)); }`,
  // copas lejanas: hojas con luces y sombras en vez de bolas lisas, y el verde apagado de encinas y pinos
  copa: `if (kOrto > .5) { float bo = abs(dot(normalize(vNormal), normalize(vViewPosition))); if (bo < .12 + .75 * nxR(vNx.xz * 2.3 + vNx.y * 1.9) * nxR(vNx.xz * 5.1 - vNx.y * 4.3 + 7.)) discard; }
    { vec2 q = vec2(vNx.x + vNx.z * .6, vNx.y + vNx.z * .8); float n = nxR(q * 1.7) * .45 + nxR(q * 4.3) * .35 + nxR(q * 11.) * .2; diffuseColor.rgb = mix(diffuseColor.rgb, nxT(diffuseColor.rgb, .35 + 1.05 * n, .72), kOrto); }`,
  // la iglesia de San Martín de Tours tiene tejado de pizarra, no de teja (se ve en la ortofoto)
  piedra: `{ vec2 d = abs(vNx.xz - vec2(IGX, IGZ)); vec3 c = diffuseColor.rgb; if (d.x < 28. && d.y < 10. && c.r > c.b * 2.2) diffuseColor.rgb = mix(c, vec3(.075, .083, .1) * (.8 + .4 * nxR(vNx.xz * vec2(1.2, 5.))), kOrto); ${LISO} }`,
  // castillo, iglesia y muros de piedra
  silleria: `vec3 nxN = nxCara(), nxW = nxN, nxG = vec3(0.); float nxV = 0.; bool nxOn = kOrto > .5; if (nxOn) { bool pl = nxN.y > .7; vec3 X = pl ? vec3(1, 0, 0) : normalize(vec3(nxN.z, 0., -nxN.x)), Y = pl ? vec3(0, 0, -1) : vec3(0, 1, 0); vec2 a = vec2(dot(vNx, X), dot(vNx, Y)) / 2.2; vec3 m = texture2D(tMc, a).rgb;
    float s = nxR(vec2(a.x * 2.3, vNx.y * .2)) * .45 + nxR(a * .6) * .55; diffuseColor.rgb = nxT(m, 2.1, .6) * vColor.rgb * mix(1.06, .8, smoothstep(.45, .8, s)); nxW = nxM(tMn, a, X, Y, nxN, 1.5); }`,
};
// material escaneado de cada tipo, metros que mide y ajustes
const MAT = { suelo: ['hierba', 'arena'], adoquin: ['adoquin'], asfalto: ['asfalto'], losa: ['asfalto'], teja: ['teja'], silleria: ['piedra'] };
const FACHADA = { cal: { m: 'revoco', d: { ESCANEO: 0, TONO: '1.', SATU: '1.', KREL: '.55', MED: '1.6' } }, granito: { m: 'piedra', d: { ESCANEO: 1, TONO: '1.75', SATU: '.6', KREL: '1.5', MED: '2.' } }, ladrillo: { m: 'ladrillo', d: { ESCANEO: 1, TONO: '.8', SATU: '.9', KREL: '1.2', MED: '3.' } } };
FACHADA.ocre = FACHADA.cal;
const C = new T.Color();
const verde = (o) => { if (!o.instanceColor) return o.material.color.g > o.material.color.r * 1.1; o.getColorAt(0, C); return C.g > C.r * 1.1 && C.g > C.b * 1.1; };

// azar de 64 × 64 para el ruido, y color medio de una imagen
function azar() { let s = 20261225; const d = Uint8Array.from({ length: 4096 }, () => (s = (s * 16807) % 2147483647) & 255); return Object.assign(new T.DataTexture(d, 64, 64, T.RedFormat), { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, magFilter: T.LinearFilter, minFilter: T.LinearFilter, needsUpdate: true }); }
function medio(im, v) { const c = document.createElement('canvas'), n = c.width = c.height = 32, x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, n, n); const d = x.getImageData(0, 0, n, n).data, l = (k) => { k /= 255; return k < .04045 ? k / 12.92 : ((k + .055) / 1.055) ** 2.4; }; v.set(0, 0, 0); for (let i = 0; i < d.length; i += 4) { v.x += l(d[i]); v.y += l(d[i + 1]); v.z += l(d[i + 2]); } v.multiplyScalar(4 / d.length); }

// en el móvil, las mismas texturas con la mitad de lecturas: sin relieve donde no se nota ni manchas dobles
const LIGERO = [['ob = orto(vNx.xz, 2.5) ;', 'ob = o;'], ['ob = orto(vNx.xz, 2.5);', 'ob = o;'], ['relieve = nxM(tMn, q0, X, Y, nxN, KREL)', 'relieve = nxN'], [/nxW = normalize\(mix\(nxM\(tMn2, b.*?nxW = normalize\(mix\(nxN, nxW, k\)\);/s, ''], ['nxW = nxM(tMn, a, X, Y, nxN, .8);', ''], ['nxW = nxM(tMn, a, X, Y, nxN, .7);', ''],
  ["gr = nxR(vec2(nxR(vNx.xz * .9) * 3. + vNx.x, vNx.z) * 1.4)", 'gr = 0.'], ['float ch = nxR(vec2(H * 2.6, y * .22)) * .6 + nxR(vec2(H * 7., y * .5)) * .4', 'float ch = nxR(vec2(H * 2.6, y * .22))'], ['nxR(vNx.xz * 1.3) * .5 + nxR(vNx.xz * .31) * .5', 'nxR(vNx.xz * .5)'], ['nxR(q * .23) * .55 + nxR(q * .9) * .3 + nxR(q * 4.) * .15', 'nxR(q * .5)'], ['nxR(vec2(h * 1.7, vNx.y * .12)) * .6 + nxR(vec2(h * 5., vNx.y * .3)) * .4', 'nxR(vec2(h * 1.7, vNx.y * .12))']];
// equipo justo: se quedan la foto aérea y los materiales escaneados, sin habitaciones tras las ventanas, relieve ni recortes de hoja
const PARED = `if (kOrto > .5) { float sa = nxR(vec2(vNx.x + vNx.z, vNx.y) * .45); diffuseColor.rgb *= .84 + .24 * sa; }`;
const TROZO_MIN = {
  arriba: PARED, bajo: PARED, tienda: PARED,
  suelo: `if (kOrto > .5) { vec3 o = orto(vNx.xz, 0.), c = nxT(o, .74, 1.25); float k = smoothstep(60., 8., distance(cameraPosition, vNx)), ve = smoothstep(-.02, .05, (o.g - max(o.r, o.b)) / (nxL(o) + .03)), urb = smoothstep(820., 560., length(vNx.xz - vec2(OLDX, OLDZ))), tej = smoothstep(1.22, 1.5, o.r / max(o.b, .01)) * urb; c = mix(c, vec3(.2, .185, .16), max(tej, smoothstep(.11, .02, nxL(o)) * urb * .85)); vec3 d = mix(texture2D(tMc2, vNx.xz / 2.6).rgb / max(mMc2, vec3(.02)), texture2D(tMc, vNx.xz / 2.).rgb / max(mMc, vec3(.02)), ve); c *= mix(vec3(1.), clamp(d, .3, 2.2), k); { float mo = 1. - urb, dm = distance(cameraPosition, vNx); c = mix(c, vec3(.105, .1, .055) * (.75 + .5 * nxR(vNx.xz * .21)), smoothstep(.075, .012, nxL(c)) * .75 * mo); vec3 g2 = texture2D(tMc2, vNx.xz / 19.).rgb / max(mMc2, vec3(.02)); float ma = nxR(vNx.xz * .13) * .6 + nxR(vNx.xz * .47) * .4; c *= mix(1., clamp(nxL(g2) / .9, .55, 1.6) * (.72 + .56 * ma), mo * smoothstep(12., 45., dm) * smoothstep(900., 250., dm)); } float pd = kPis > .5 && max(abs(vNx.x), abs(vNx.z)) < 1799. ? (texture2D(tPis, (vNx.xz + 1800.) / 3600.).r * 255. - 128.) / 16. : 9., pk = smoothstep(.7, -.35, pd + (nxR(vNx.xz * 1.7) - .5) * .7); if (pk > 0.) { vec3 pt = texture2D(tMc2, vNx.xz / 2.6).rgb / max(mMc2, vec3(.02)); float hu = smoothstep(.5, .15, abs(pd + .95)); c = mix(c, vec3(.34, .275, .195) * clamp(pt, .45, 1.8) * (.8 + .35 * nxR(vNx.xz * .6)) * (1. - .16 * hu), pk * (pd < -1.45 ? .72 : .9)); } diffuseColor.rgb = c; }`,
  adoquin: `if (kOrto > .5) diffuseColor.rgb = nxT(texture2D(tMc, vec2(vNx.x, -vNx.z) / 2.).rgb, .62, .75) * vColor.rgb * (.82 + .3 * nxR(vNx.xz * .5));`,
  asfalto: `if (kOrto > .5) diffuseColor.rgb = vec3(.098, .1, .104) * vColor.rgb * nxL(texture2D(tMc, vNx.xz / 2.6).rgb) / max(nxL(mMc), .02) * (.78 + .45 * nxR(vNx.xz * .5));`,
  losa: `if (kOrto > .5) { vec2 j = vec2(vNx.x, -vNx.z) / vec2(.6, .4); j.x += step(1., mod(j.y, 2.)) * .5; vec2 e = min(fract(j), 1. - fract(j)); float w = fwidth(vNx.x) + fwidth(vNx.z); diffuseColor.rgb = mix(vec3(.33, .315, .29), vec3(.4, .375, .335), nxH(floor(j))) * vColor.rgb * clamp(nxL(texture2D(tMc, vNx.xz / 2.6).rgb) / max(nxL(mMc), .02), .6, 1.4) * (1. - .4 * step(min(e.x, e.y), .03) * smoothstep(.06, .01, w)); }`,
  teja: `if (kOrto > .5) { vec3 n = nxCara(), o = orto(vNx.xz, 1.5); bool pl = n.y > .985; vec3 X = pl ? vec3(1, 0, 0) : normalize(vec3(n.z, 0., -n.x)); vec3 m = texture2D(tMc, vec2(dot(vNx, X), dot(vNx, cross(n, X))) / 2.5).rgb; diffuseColor.rgb = pl && o.r < o.b * 1.3 ? nxT(o, .72, 1.1) : mix(nxT(o, .74, 1.15) * m / max(mMc, vec3(.02)), nxT(m, .7, .62), .4); }`,
  copa: `if (kOrto > .5) { float n = nxR(vec2(vNx.x + vNx.z * .6, vNx.y + vNx.z * .8) * 2.6); diffuseColor.rgb = nxT(diffuseColor.rgb, .3 + 1.1 * n, .72); }`,
  piedra: `{ vec2 d = abs(vNx.xz - vec2(IGX, IGZ)); vec3 c = diffuseColor.rgb; if (d.x < 28. && d.y < 10. && c.r > c.b * 2.2) diffuseColor.rgb = mix(c, vec3(.09, .1, .12), kOrto); diffuseColor.rgb *= mix(1., .8 + .3 * nxR((vNx.xz + vNx.y) * .6), kOrto); }`,
  silleria: `if (kOrto > .5) { vec3 n = nxCara(); bool pl = n.y > .7; vec3 X = pl ? vec3(1, 0, 0) : normalize(vec3(n.z, 0., -n.x)); diffuseColor.rgb = nxT(texture2D(tMc, vec2(dot(vNx, X), pl ? -vNx.z : vNx.y) / 2.2).rgb, 2., .6) * vColor.rgb; }`,
};
const aligera = (s) => LIGERO.reduce((a, [de, por]) => a.replace(de, por), s);

export function creaPueblo(g, op) {
  const tactil = op.recorta, puestos = new Set(), ca = new T.TextureLoader(), sk = g.scene.userData.sky.material.uniforms;
  const media = {}, u = { tAz: { value: azar() }, tCerca: { value: null }, tLejos: { value: null }, tCom: { value: null }, kCom: { value: new T.Vector4(...(g.COM?.foto ?? [0, 0, 0, 1])) }, kOrto: { value: 0 }, kLejos: { value: 120 }, cieloA: { value: sk.mid.value }, cieloB: { value: sk.top.value } }; let hecho = false, listas = 0, pedidas = 2;
  for (const [k, n] of [['tCerca', 'cerca'], ['tLejos', 'lejos']]) u[k].value = Object.assign(ca.load(`next/pueblo/${n}${tactil ? '-m' : ''}.webp`, () => { listas++; }, undefined, () => console.warn('Next: falta la ortofoto', n)), { flipY: false, colorSpace: T.SRGBColorSpace, anisotropy: 8 });
  if (g.COM) { pedidas++; u.tCom.value = Object.assign(ca.load(`next/comarca/orto${tactil ? '-m' : ''}.webp`, () => { listas++; }, undefined, () => { listas++; console.warn('Next: falta la foto de la comarca'); }), { flipY: false, colorSpace: T.SRGBColorSpace, anisotropy: 4 }); }
  const tx = {}, escaneo = (n, s) => (media[n] ??= new T.Vector3(.2, .2, .2), tx[n + s] ??= (pedidas++, Object.assign(ca.load(`next/materiales/${n}-${s}${tactil ? '-m' : ''}.webp`, (t) => { listas++; if (s === 'c') medio(t.image, media[n]); }), { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, anisotropy: tactil ? 2 : 8, colorSpace: s === 'c' ? T.SRGBColorSpace : T.NoColorSpace })));
  function pon(m, tipo, nombres = MAT[tipo], defs = null) {
    const antes = m.onBeforeCompile, clave = m.customProgramCacheKey(), mio = { ...u }; puestos.add(m); const conRel = !['copa', 'piedra'].includes(tipo);
    (nombres || []).forEach((n, i) => { escaneo(n, 'c'); mio['mMc' + (i ? '2' : '')] = { value: media[n] }; mio['tMc' + (i ? '2' : '')] = { value: escaneo(n, 'c') }; mio['tMn' + (i ? '2' : '')] = { value: escaneo(n, 'n') }; });
    const D = defs ? Object.entries({ ...defs, NH: HUECOS[tipo].lista.length, SOLOBAJO: String(tipo !== 'arriba') }).map(([k, v]) => `#define ${k} ${v}\n`).join('') : '';
    m.onBeforeCompile = (sh, r) => {
      const min = op.directo, relieve = conRel && !min; antes.call(m, sh, r); Object.assign(sh.uniforms, mio);
      sh.vertexShader = 'varying vec3 vNx; uniform vec3 kPar;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (tipo === 'suelo' ? '#ifdef USE_COLOR\nif (color.r > .01 && max(abs(position.x - kPar.x), abs(position.z - kPar.y)) < kPar.z) transformed.y -= 4.;\n#endif\n' : '') + 'vec4 nxP = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nnxP = instanceMatrix * nxP;\n#endif\nvNx = (modelMatrix * nxP).xyz;');
      let s = D + sh.fragmentShader.replace('#include <normal_pars_fragment>', '#include <normal_pars_fragment>\n' + COMUN + (op.ultra && conRel ? RELIEVE : '')).replace('#include <color_fragment>', '#include <color_fragment>\n' + (min ? TROZO_MIN[tipo] : tactil ? aligera(TROZO[tipo]) : op.ultra ? conRelieve(tipo, TROZO[tipo]) : TROZO[tipo]).replace('IGX', f(g.POI.iglesia.x)).replace('IGZ', f(g.POI.iglesia.z)).replace('OLDX', f((g.POI.castillo.x + g.POI.iglesia.x) / 2)).replace('OLDZ', f((g.POI.castillo.z + g.POI.iglesia.z) / 2)));
      if (relieve) s = s.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (nxOn) normal = normalize((viewMatrix * vec4(nxW, 0.)).xyz);').replace('#include <opaque_fragment>', (op.ultra ? 'if (nxOn) ' + brillo(tipo) + '\n' : '') + 'outgoingLight = mix(outgoingLight, nxG, nxV);\n#include <opaque_fragment>');
      sh.fragmentShader = s;
    };
    m.customProgramCacheKey = () => clave + '|next-' + tipo + (nombres || '') + (op.directo ? '-min' : op.ultra ? '-ul' : ''); m.needsUpdate = true;
  }
  return {
    u, tipos: {}, mTeja: null, get listo() { return hecho && listas === pedidas; },
    busca() {
      const m = {}; // los materiales del juego no tienen nombre: se reconocen por cómo están hechos
      const suma = (t, a) => (m[t] ??= new Set()).add(a);
      for (const o of g.scene.children) {
        const a = o.material, w = o.geometry?.parameters?.width; if (!a || Array.isArray(a)) continue;
        if (!a.map) { if (a.isMeshLambertMaterial && o.isInstancedMesh && o.count > 0 && verde(o)) suma('copa', a); else if (a.isMeshLambertMaterial && a.vertexColors && a.fog && !o.isInstancedMesh) suma('piedra', a); continue; }
        if (o.geometry.type === 'PlaneGeometry' && (w === 600 || w === 1200)) { suma('suelo', a); continue; } if (!a.isMeshLambertMaterial) continue;
        const b = a.bumpScale, es = (n) => Math.abs(b - n) < .01;
        if (a.emissiveMap) suma(a.emissiveMap.image.width > 600 ? 'tienda' : a.emissiveMap.image.width > 300 ? 'bajo' : 'arriba', a);
        else if (es(1.6)) suma('teja', a); else if (es(1.4)) suma('adoquin', a); else if (es(.48)) suma('asfalto', a); else if (es(.6)) suma('losa', a); else if (es(2)) suma('silleria', a); else if (a.polygonOffsetFactor === -1 && b === 1) suma('suelo', a);
      }
      this.tipos = Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v.size])); hecho = !!(m.suelo && m.teja && m.arriba && m.asfalto); if (!hecho) return false;
      for (const [t, L] of Object.entries(m)) {
        const orden = [...L].sort((p, q) => p.id - q.id); // se crean en este orden: cal, ocre, granito y ladrillo
        orden.forEach((a, i) => { if (HUECOS[t]) { const F = FACHADA[t === 'tienda' ? 'cal' : ['cal', 'ocre', 'granito', 'ladrillo'][i]] || FACHADA.cal; pon(a, t, [F.m], F.d); } else pon(a, t); });
      }
      this.mTeja = [...m.teja][0]; return true;
    },
    rehace() { for (const m of puestos) m.needsUpdate = true; },
    liso() { const m = new T.MeshLambertMaterial({ vertexColors: true }); pon(m, 'piedra'); return m; },
    antes() { if (!hecho) this.busca(); u.kLejos.value = op.nivel === 'bajo' ? 26 : op.nivel === 'medio' ? 80 : 120; // hasta dónde tienen fondo las ventanas
      u.kOrto.value = op.pueblo && listas === pedidas ? 1 : 0; },
  };
}
