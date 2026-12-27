// Prepara los coches de Next a partir de los originales de DanielZhabotinsky (CC BY 4.0; ver CREDITOS.md).
// Cada coche sale como UN archivo con tres niveles de detalle, un solo atlas de texturas y cada vértice marcado:
//   _TIPO = clase (0 nada · 1 chapa que se pinta · 2 cristal · 3 faro · 4 piloto) + 8 × rueda (1 a 4) + 64 si es de la puerta del conductor, + 128 si es de la otra delantera
// Uso: node scripts/next-coches.mjs <carpeta con los .glb originales> [solo este]
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Document, Logger, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization } from '@gltf-transform/extensions';
import { reorder } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

const DE = process.argv[2], SOLO = process.argv[3], A = 'next/coches/';
// largo real aproximado en metros de cada tipo de coche
const LARGO = { zaeta: 4.52, ace: 4.0, asti: 3.9, compact: 2.7, conquer: 4.6, furgon: 4.6, kiri10: 4.45, kiri86: 4.35, lasley: 3.1, lct: 5.6, libeccio: 4.05, milano: 3.8, riverside: 4.7, roadster: 3.8, saba: 4.45, sigil: 4.4, urban: 4.3, gourami: 5.3, bav3: 4.75, bav2: 4.72, suvx: 4.9, titan: 4.85, eugene: 4.35, bokaroo: 4.3, lifted: 4.9, exter: 4.55, pleya: 4.46, padel: 4.22, horiz: 4.6 };
// Los de otros autores no traen piezas con nombre: aquí se dice qué es cada material, hacia dónde mira y si hay que cortarle las puertas.
const OTROS = {
  gourami: { frente: -1, corta: 1.12, quita: /^(Logo|NumberPlate|Background|Floor)/, m: [[/^Paint/, 'body', 'body'], [/^Glass$/, 'glass', 'window'], [/^LightGlass|IndicatorLED|^material$/, 'light glass', 'headlight'], [/^Rear/, 'light glass', 'taillight'], [/^(Tire|SilverWheel|BlackWheel)/, 'goma', 'wheel']] },
  bav3: { frente: -1, corta: 1.1, quita: /^FrontColor/, aletas: .075, m: [[/car_paint/, 'body', 'body'], [/^Main_Glass|^Glass_Black|^Glossy/, 'glass', 'window'], [/^Head|^Led/, 'light glass', 'headlight'], [/^Rear/, 'light glass', 'taillight'], [/^(Alloy|Tires)/, 'goma', 'wheel'], [/^Brakedisk/, 'metal', 'brakedisk']] },
  suvx: { frente: 1, corta: 1.08, quita: /^Shadow/, m: [[/^Body/, 'body', 'body'], [/^Glass/, 'glass', 'window'], [/^Interior/, 'interior', 'interior']] },
  exter: { frente: -1, corta: 1.25, m: [[/^body/, 'body', 'body'], [/^glass/, 'glass', 'window'], [/^(tire|material)$/, 'goma', 'wheel'], [/^brakes/, 'metal', 'brakedisk']] },
  pleya: { frente: 1, corta: 1.05, m: [[/^CarPaint/, 'body', 'body'], [/^(Glass|BlackGlass)/, 'glass', 'window'], [/^Headlight|^TurnSignal/, 'light glass', 'headlight'], [/^Taillight/, 'light glass', 'taillight'], [/^(Gold|Tire)/, 'goma', 'wheel']] },
  // de un solo material con paleta de colores: «lee» lo separa por color (nm = c + color)
  titan: { frente: 1, corta: 1.2, paleta: true, donde: (p, c) => { const k = p.nm; return p.n === 'wheel' ? ['goma', 'wheel'] : k === 'c8ec6e2' ? ['glass', 'window'] : k === 'cab3a1d' ? ['light glass', 'taillight'] : k === 'cf5f5f5' && c[2] > 1.6 && Math.abs(c[0]) > .45 ? ['light glass', 'headlight'] : k === 'c1f1f1f' ? ['body', 'body'] : null; }, m: [] },
  // vienen con las ruedas soldadas a otras piezas: se sacan por su sitio [z, y, radio, x de dentro], ya en metros
  padel: { frente: 1, corta: 1.2, quita: /^(golf_|vw_|edge_|material$)/, ruedas: [1.21, -1.364, .335, .6], medio: 8200, vuelve: true, donde: (p, c) => p.nm !== 'Charcoal' && Math.abs(c[0]) < .13 && c[2] > 1.9 && c[1] > .55 && c[1] < .86 ? ['negro', 'plastico'] /* el emblema, tapado */ : p.nm !== 'Charcoal' && Math.abs(c[0]) < .13 && c[2] < -1.7 && c[1] > .6 && c[1] < 1.02 ? ['body', 'body'] : /^Charcoal$/.test(p.nm) && c[1] > .84 && Math.abs(c[2]) < 1.9 ? ['glass', 'window'] : null, m: [[/^material_5$/, 'body', 'body'], [/^WhiteSmoke/, 'light glass', 'headlight'], [/^Red_Glass/, 'light glass', 'taillight']] },
  zaeta: { frente: 1, corta: 1.22, medio: 6000, ruedas: [1.219, -1.271, .335, .6], m: [[/^Paint$/, 'body', 'body'], [/^Glass$/, 'glass', 'window'], [/^(Lights|Indicator)$/, 'light glass', 'headlight'], [/^Taillights$/, 'light glass', 'taillight']] },
  horiz: { frente: 1, corta: 1.3, medio: 5200, quita: /^Material\.(008|032|015)$/, ruedas: [1.376, -1.282, .345, .55], empuja: true, m: [[/^Material\.009$/, 'light glass', 'taillight'], [/^Material\.001$/, 'body', 'body'], [/^Material\.006$/, 'glass', 'window'], [/^Material$/, 'light glass', 'headlight'], [/^Material\.01[012]$/, 'goma', 'wheel']] },
};
OTROS.bav2 = { ...OTROS.bav3, aletas: .1, encoge: .3 };
const GRIS = /^(eugene|lifted)$/; // la chapa viene pintada en la textura: se pasa a gris claro para poder darle cualquier color
const FUERA = /^number_?plate|decal/i, DENTRO = /interior|engine|suspension|exhaust|badge|sweeper|doorcard|steer|seat|brake_?disk|brakes?_|caliper|brakedisk|void|inner|dash/i;
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
MeshoptSimplifier.useExperimentalFeatures = true;
const io = new NodeIO().setLogger(new Logger(Logger.Verbosity.ERROR)).registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
await mkdir(A, { recursive: true });

const por = (m, x, y, z, w) => [m[0] * x + m[4] * y + m[8] * z + m[12] * w, m[1] * x + m[5] * y + m[9] * z + m[13] * w, m[2] * x + m[6] * y + m[10] * z + m[14] * w];
const a8 = (l) => Math.round(255 * Math.min(1, Math.max(0, l)));

async function lee(n) {
  const doc = await io.readBinary(new Uint8Array(await readFile(join(DE, n + '.glb')))), P = [];
  for (const nodo of doc.getRoot().listNodes()) {
    const malla = nodo.getMesh(); if (!malla || FUERA.test(nodo.getName())) continue; const M = nodo.getWorldMatrix();
    for (const p of malla.listPrimitives()) {
      if (p.getMode() !== 4) continue; // solo triángulos: hay modelos con las aristas dibujadas
      const mat = p.getMaterial(), nm = mat.getName(); if (/numberplate/i.test(nm)) continue;
      const pos = p.getAttribute('POSITION'), nor = p.getAttribute('NORMAL'), uv = p.getAttribute('TEXCOORD_0'), ix = p.getIndices(), v = [], t = [];
      for (let i = 0; i < (ix ? ix.getCount() : pos.getCount()); i++) {
        const k = ix ? ix.getScalar(i) : i, q = pos.getElement(k, []), r = nor.getElement(k, []), a = por(M, ...q, 1), b = por(M, ...r, 0), l = Math.hypot(...b) || 1;
        v.push({ p: a, n: b.map((x) => x / l), u: uv ? uv.getElement(k, []) : [.5, .5] });
      }
      for (let i = 0; i < v.length; i += 3) t.push([v[i], v[i + 1], v[i + 2]]);
      P.push({ n: nodo.getName(), nm, f: mat.getBaseColorFactor(), im: mat.getBaseColorTexture()?.getImage() ?? null, mezcla: mat.getAlphaMode() === 'BLEND', t });
    }
  }
  return OTROS[n]?.paleta ? porColor(P) : P;
}
/** Separa por color los modelos pintados con una paleta: una pieza por color, ya sin textura. */
async function porColor(P) {
  const Q = []; for (const p of P) { const { data, info } = await sharp(p.im).removeAlpha().raw().toBuffer({ resolveWithObject: true }), m = new Map(), f = (v, n) => Math.min(n - 1, Math.floor((((v % 1) + 1) % 1) * n)); for (const t of p.t) { const o = (f(t[0].u[1], info.height) * info.width + f(t[0].u[0], info.width)) * info.channels, c = [data[o], data[o + 1], data[o + 2]], id = 'c' + c.map((v) => v.toString(16).padStart(2, '0')).join(''); if (!m.has(id)) m.set(id, { ...p, n: /wheel/i.test(p.n) ? 'wheel_f' : p.n, nm: id, im: null, f: [...c.map((v) => (v / 255) ** 2.2), 1], t: [] }); m.get(id).t.push(t); } Q.push(...m.values()); } return Q;
}
const caja = (V) => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const v of V) for (let i = 0; i < 3; i++) { a[i] = Math.min(a[i], v.p[i]); b[i] = Math.max(b[i], v.p[i]); } return [a, b]; };
const verts = (L) => L.flatMap((p) => p.t.flat());
const nuevo = (v) => ({ p: [...v.p], n: [...v.n], u: [...v.u] });
/** Parte los triángulos por el plano eje = d: los que lo cruzan se cortan, para que el canto de la puerta salga recto. */
function parte(T, eje, d) {
  const out = []; for (const t of T) {
    const s = t.map((v) => v.p[eje] - d); if (s.every((x) => x >= 0) || s.every((x) => x <= 0)) { out.push(t); continue; }
    const A = [], B = []; for (let i = 0; i < 3; i++) { const a = t[i], b = t[(i + 1) % 3], x = s[i], y = s[(i + 1) % 3]; (x >= 0 ? A : B).push(a); if (x * y < 0) { const k = x / (x - y), m = (p, q) => p.map((e, j) => e + (q[j] - e) * k), c = { p: m(a.p, b.p), n: m(a.n, b.n), u: m(a.u, b.u) }; A.push(c); B.push(nuevo(c)); } }
    for (const G of [A, B]) for (let i = 1; i + 1 < G.length; i++) out.push([nuevo(G[0]), nuevo(G[i]), nuevo(G[i + 1])]);
  } return out;
}
/** Asientos, volante y salpicadero del Bokaroo, ya en metros y mirando a +Z: el interior de los que vienen vacíos. */
let dentroB = null; async function interior() {
  if (dentroB) return dentroB; const P = (await lee('bokaroo')).filter((p) => /^(seats|dashboard|steering)/i.test(p.n)), [lo, hi] = [[-80.7, -67.4, -35.8], [91.8, 9.2, 38]], k = LARGO.bokaroo / (hi[0] - lo[0]);
  for (const v of new Set(verts(P))) { v.p = [(v.p[2] - (lo[2] + hi[2]) / 2) * k, (v.p[1] - lo[1]) * k, -(v.p[0] - (lo[0] + hi[0]) / 2) * k]; v.n = [v.n[2], v.n[1], -v.n[0]]; }
  return dentroB = P;
}

const esRueda = (p) => /^(wheels?|tires?|tier|rims?)(\b|_|\d)/i.test(p.n) && !/steer/i.test(p.n);
/** Puertas para los que las traen soldadas a la carrocería. */
function cortaPuertas(P, o, hi) {
  // puertas: se cortan entre la rueda delantera y el pilar, con bisagra delante
  const D = caja(verts(P.filter(esRueda)).filter((v) => v.p[2] > 0)), z1 = o.z1 ?? D[0][2] - .1, z0 = o.z0 ?? z1 - o.corta, y0 = o.y0 ?? .27, yt = o.yt ?? hi[1] * .945, xm = hi[0] * .52, nuevas = [];
  for (const p of P) { if (esRueda(p) || /interior|brake/.test(p.n)) continue; const T = parte(parte(parte(p.t, 2, z0), 2, z1), 1, y0), q = [[], [], []]; for (const t of T) { const c = [0, 1, 2].map((i) => (t[0].p[i] + t[1].p[i] + t[2].p[i]) / 3); q[c[2] > z0 && c[2] < z1 && c[1] > y0 && c[1] < yt && Math.abs(c[0]) > xm ? (c[0] > 0 ? 1 : 2) : 0].push(t); } p.t = q[0]; for (const i of [1, 2]) if (q[i].length) nuevas.push({ ...p, n: 'door_' + (i === 1 ? 'left' : 'right') + '_' + p.n, t: q[i] }, ...(/glass|light/i.test(p.nm) || p.mezcla ? [] : [{ ...p, n: 'door_' + (i === 1 ? 'left' : 'right') + '_forro', nm: 'forro', im: null, f: [.05, .05, .055], t: q[i].map((t) => [t[0], t[2], t[1]].map((v) => ({ p: [v.p[0] - Math.sign(v.p[0]) * .035, v.p[1], v.p[2]], n: v.n.map((x) => -x), u: [.5, .5] }))) }])); }
  P.push(...nuevas); return z1;
}
const SUELTAS = { kiri10: { corta: 1.2 }, urban: { corta: 1.02 }, furgon: { z0: .74, z1: 1.42, y0: .74, yt: 1.95 } };

for (const n of SOLO ? [SOLO] : (await readdir(DE)).filter((f) => f.endsWith('.glb')).map((f) => f.slice(0, -4))) {
  let P = await lee(n), tapa = null; const O = OTROS[n];
  if (O) { P = P.filter((p) => !O.quita?.test(p.nm)); for (const p of P) { p.nm0 = p.nm; const r = O.m.find(([re]) => re.test(p.nm)); if (/^wheel_f|^wheel_r/i.test(p.n)) p.n = 'wheel'; else if (r) { [, p.nm, p.n] = r; } else { p.n = 'plastico'; if (/light/i.test(p.nm)) p.nm = 'plastico'; } if (p.nm === 'body' || p.nm === 'glass') p.im = null; } }
    // tamaño real, centrado y mirando a +Z (los faros delante)
  let [lo, hi] = caja(verts(P)); if (hi[0] - lo[0] > hi[2] - lo[2]) { for (const v of new Set(verts(P))) { v.p = [-v.p[2], v.p[1], v.p[0]]; v.n = [-v.n[2], v.n[1], v.n[0]]; } [lo, hi] = caja(verts(P)); }
  const luz = (re) => { const V = verts(P.filter((p) => re.test(p.n))); if (!V.length) return null; const [a, b] = caja(V); return (a[2] + b[2]) / 2; };
  const zc = (lo[2] + hi[2]) / 2, fr = luz(/headl|healight|hood|bumper_?front|front_?bumper/i), gira = O ? O.frente : (fr !== null && fr < zc ? -1 : 1) * (/^(compact|furgon)$/.test(n) ? -1 : 1) /* sin piezas de delante con nombre */, k = LARGO[n] / (hi[2] - lo[2]);
  for (const v of new Set(verts(P))) { v.p = [(v.p[0] - (lo[0] + hi[0]) / 2) * k * gira, (v.p[1] - lo[1]) * k, (v.p[2] - zc) * k * gira]; v.n = [v.n[0] * gira, v.n[1], v.n[2] * gira]; }
  [lo, hi] = caja(verts(P));
  if (O?.ruedas || O?.donde) { // piezas que solo se distinguen por el sitio que ocupan
    const Q = []; for (const p of P) { const m = new Map(); for (const t of p.t) { const c = [0, 1, 2].map((i) => (t[0].p[i] + t[1].p[i] + t[2].p[i]) / 3), [a, b, r, x] = O.ruedas ?? [9, 9, 0, 9], ru = p.nm !== 'body' && Math.abs(c[0]) > x && Math.min(Math.hypot(c[2] - a, c[1] - r), Math.hypot(c[2] - b, c[1] - r)) < r + .01, e = ru ? ['goma', 'wheel'] : O.donde?.({ ...p, nm: p.nm0 ?? p.nm }, c) ?? [p.nm, p.n], id = e.join('|'); if (e[0] === 'no') continue; if (!m.has(id)) m.set(id, { ...p, nm: e[0], n: e[1], im: e[0] === 'glass' ? null : p.im, ...(e[0] === 'negro' ? { f: [.02, .02, .02] } : {}), t: [] }); m.get(id).t.push(t); } Q.push(...m.values()); } P = Q;
    // caras del revés (el modelo venía con anverso y reverso) y pilotos a ras de la chapa
    if (O.vuelve) for (const p of P) if (/^(body|glass)$/.test(p.nm)) p.t = p.t.map((t) => { const c = [0, 1, 2].map((i) => (t[0].p[i] + t[1].p[i] + t[2].p[i]) / 3), n = [0, 1, 2].map((i) => t[0].n[i] + t[1].n[i] + t[2].n[i]); return n[0] * c[0] + n[1] * (c[1] - .7) + n[2] * c[2] * .45 < 0 ? [t[0], t[2], t[1]].map((v) => ({ ...nuevo(v), n: v.n.map((x) => -x) })) : t; });
    if (O.empuja) for (const v of new Set(verts(P.filter((p) => p.n === 'taillight')))) v.p[2] -= .014;
  }
  if (O) {
    if (O.encoge) { const W = verts(P.filter(esRueda)), a = caja(W.filter((v) => v.p[2] > 0))[0][2], b = caja(W.filter((v) => v.p[2] < 0))[1][2]; for (const v of new Set(verts(P))) { const f = Math.min(1, Math.max(0, (v.p[2] - b) / (a - b))); v.p[2] -= O.encoge * (f - .5); } } // batalla más corta: se recoge entre ejes
    if (O.aletas) { const W = P.filter(esRueda), z = [1, -1].map((q) => { const [a, b] = caja(verts(W).filter((v) => v.p[2] * q > 0)); return (a[2] + b[2]) / 2; }), an = (hi[0] - lo[0]) / 2; for (const v of new Set(verts(P))) { const e = Math.min(...z.map((c) => Math.abs(v.p[2] - c))), k = Math.exp(-((e / .48) ** 2)) * Math.min(1, Math.max(0, (Math.abs(v.p[0]) / an - .55) / .3)) * Math.min(1, Math.max(0, 1.15 - v.p[1])); v.p[0] += Math.sign(v.p[0]) * O.aletas * k; } }
    [lo, hi] = caja(verts(P));
    const z1 = cortaPuertas(P, { corta: O.corta }, hi);
    if (!P.some((p) => p.n === 'interior')) { const an = (hi[0] - lo[0]), alto = hi[1]; for (const p of await interior()) P.push({ ...p, n: 'interior_' + p.n, t: p.t.map((t) => t.map((v) => ({ ...nuevo(v), p: [v.p[0] * an / 1.95, (v.p[1] - .62) * .8 * alto / 1.45 + .3, v.p[2] - .32 + z1 - .1] }))) }); } // el salpicadero queda a la altura del canto delantero de la puerta
    P = P.filter((p) => p.t.length);
  }
  if (SUELTAS[n]) cortaPuertas(P, SUELTAS[n], hi);
  for (const p of P) { if (n === 'suvx' && p.im) p.im = tapa ??= new Uint8Array(await sharp(p.im).composite([{ input: { create: { width: 172, height: 52, channels: 3, background: '#111' } }, left: 852, top: 658 }]).png().toBuffer()); } // sin la matrícula pintada
  // ruedas: cada triángulo a su esquina, y el eje en el centro de esa esquina
  const esq = (t) => 1 + (t[0].p[2] + t[1].p[2] + t[2].p[2] > 0 ? 0 : 2) + (t[0].p[0] + t[1].p[0] + t[2].p[0] > 0 ? 0 : 1), ejes = [];
  const R = P.filter(esRueda).flatMap((p) => p.t);
  for (let i = 1; i <= 4; i++) { const V = R.filter((t) => esq(t) === i).flat(); if (!V.length) { ejes.push(null); continue; } const [a, b] = caja(V.map((v) => v)); ejes.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, (b[1] - a[1]) / 2]); }
  // puerta del conductor: delantera izquierda (+X mirando a +Z), con la bisagra en su canto de delante
  const esPuerta = (p) => /door/i.test(p.n) && !/trunk|rear|cargo|_r[lr]|shut|badge.*_r/i.test(p.n), izq = (t) => t.every((v) => v.p[0] > .1), der = (t) => t.every((v) => v.p[0] < -.1);
  const PV = P.filter(esPuerta).flatMap((p) => p.t.filter(izq)).flat(); let puerta = null; if (PV.length) { const [a, b] = caja(PV); if (b[2] - a[2] < 2.4) puerta = [b[0] - .06, b[2]]; }
  // suelo y mamparos oscuros: al abrir la puerta se ve un interior, no la calle a través del coche
  if (puerta) {
    const z1 = puerta[1], an = (hi[0] - lo[0]) / 2 - .16, C = [[-an, .25, z1 - 2.1], [an, hi[1] * .62, z1 + .12]], cara = (a, b, c, d, nn) => [[a, b, c], [a, c, d]].map((t) => t.map((x) => ({ p: [...x], n: nn, u: [.5, .5] }))), [a, b] = C;
    P.push({ n: 'interior_hueco', nm: 'hueco', f: [.025, .025, .028], im: null, mezcla: false, t: [...cara([a[0], a[1], a[2]], [a[0], a[1], b[2]], [b[0], a[1], b[2]], [b[0], a[1], a[2]], [0, 1, 0]), ...cara([a[0], a[1], b[2]], [a[0], b[1], b[2]], [b[0], b[1], b[2]], [b[0], a[1], b[2]], [0, 0, -1]), ...cara([a[0], a[1], a[2]], [b[0], a[1], a[2]], [b[0], b[1], a[2]], [a[0], b[1], a[2]], [0, 0, 1])] });
  }
  // atlas: las texturas que más triángulos cubren van grandes; una casilla blanca para lo que solo lleva color
  const usos = new Map(); for (const p of P) if (p.im) { const id = Buffer.from(p.im.subarray(0, 4000)).toString('base64') + p.im.length; p.id = id; const u = usos.get(id) ?? { im: p.im, n: 0, nm: p.nm }; u.n += p.t.length; usos.set(id, u); }
  const lista = [...usos.entries()].sort((a, b) => b[1].n - a[1].n), N = 1024, casillas = new Map(), trozos = [{ input: { create: { width: 32, height: 32, channels: 3, background: '#fff' } }, left: 0, top: 0 }];
  const grandes = lista.length <= 3 ? lista.length : lista.length <= 6 ? 3 : 2, peque = N === 1024 ? 256 : 128, sitios = [];
  for (let i = 0; i < 4; i++) sitios.push([(i % 2) * 512, (i >> 1) * 512]);
  let h = []; for (const [x, y] of sitios.slice(grandes)) for (let j = 0; j < 4; j++) h.push([x + (j % 2) * peque, y + (j >> 1) * peque, peque]); const blanca = h.shift();
  for (let i = 0; i < lista.length; i++) { const [x, y, l] = i < grandes ? [...sitios[i], 512] : h.shift(); casillas.set(lista[i][0], [x, y, l]); trozos.push({ input: await sharp(lista[i][1].im)[GRIS.test(n) && /^Body$|body/i.test(lista[i][1].nm) ? 'greyscale' : 'clone']().flatten({ background: '#777' }).linear(GRIS.test(n) && /^Body$|body/i.test(lista[i][1].nm) ? (n === 'lifted' ? 4 : 1.7) : 1, 0).resize(l, l, { fit: 'fill' }).toBuffer(), left: x, top: y }); }
  trozos[0] = { input: await sharp({ create: { width: 256, height: 256, channels: 3, background: '#fff' } }).png().toBuffer(), left: blanca[0], top: blanca[1] };
  const atlas = await sharp({ create: { width: N, height: N, channels: 3, background: '#fff' } }).composite(trozos).png().toBuffer();

  // vértices definitivos de una lista de piezas
  function monta(piezas) {
    const V = []; for (const p of piezas) {
      const cr = /glass|coil/i.test(p.nm) && !/rim/i.test(p.nm) || p.mezcla, rojo = /tail|brake|stop|rear/i.test(p.n), foco = /light|turn|signal|reverse|lamp/i.test(p.n + p.nm);
      const chapa = !p.im && !cr && /body|paint|colou?r/i.test(p.nm) && !/chrome|glass|shut|void|plastic|bottom/i.test(p.nm) || (n === 'ace' && /_body$/.test(p.nm) && !esRueda(p)) || (n === 'furgon' && p.nm === 'body') || (GRIS.test(n) && /^Body$|_body$/.test(p.nm)) || (n === 'roadster' && /^WX220(_ucb_doorshut)?$/.test(p.nm));
      const luzTipo = foco && (cr || /light/i.test(p.nm)) ? (rojo ? 4 : 3) : 0, tipo = luzTipo || (chapa ? 1 : cr ? 2 : 0);
      const c = p.id ? casillas.get(p.id) : [...blanca], m = 2, col = chapa ? [1, 1, 1] : cr && !luzTipo ? [.03, .035, .04] : cr ? [Math.max(.6, p.f[0]), Math.max(.6, p.f[1]), Math.max(.6, p.f[2])] : p.f.slice(0, 3).map((x) => p.id ? Math.max(x, .12) : x);
      for (const t of p.t) {
        const r = esRueda(p) ? esq(t) : 0, d = puerta && esPuerta(p) ? izq(t) ? 64 : der(t) ? 128 : 0 : 0, bu = Math.floor(Math.min(...t.map((v) => v.u[0])) + 1e-4), bv = Math.floor(Math.min(...t.map((v) => v.u[1])) + 1e-4);
        const tt = tipo === 4 || tipo === 3 ? (t[0].p[2] > 0 ? 3 : 4) : tipo; const co = tt === 4 && !p.id ? [.5, .02, .02] : esRueda(p) ? col.map((x) => Math.min(x, .5)) : col; // pilotos rojos y llantas de metal, no blancas
        for (const v of t) { const u = Math.min(1, Math.max(0, v.u[0] - bu)), w = Math.min(1, Math.max(0, v.u[1] - bv)); V.push({ p: v.p, n: v.n, u: p.id ? [(c[0] + m + u * (c[2] - 2 * m)) / N, (c[1] + m + w * (c[2] - 2 * m)) / N] : [(c[0] + 128) / N, (c[1] + 128) / N], c: co, k: tt + 8 * r + d }); }
      }
    }
    const mapa = new Map(), U = [], I = []; for (const v of V) { const id = [...v.p.map((x) => x.toFixed(4)), ...v.n.map((x) => x.toFixed(2)), ...v.u.map((x) => x.toFixed(4)), ...v.c.map((x) => x.toFixed(2)), v.k].join(); let i = mapa.get(id); if (i === undefined) { mapa.set(id, i = U.length); U.push(v); } I.push(i); }
    return { U, I };
  }
  function simple({ U, I }, tri, tol, op = []) {
    const pos = new Float32Array(U.flatMap((v) => v.p)), at = new Float32Array(U.flatMap((v) => [...v.n, ...v.u.map((x) => x * 2), v.k]));
    const [J, e] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(I), pos, 3, at, 6, [.5, .5, .5, .6, .6, .4], null, Math.min(I.length, tri * 3), tol, op);
    return { U, I: [...J], e };
  }
  const limpia = ({ U, I }) => { const m = new Map(), V = [], J = I.map((i) => { let j = m.get(i); if (j === undefined) { m.set(i, j = V.length); V.push(U[i]); } return j; }); return { U: V, I: J }; };
  const opaco = P.filter((p) => !(/glass/i.test(p.nm) && !/light|headl/i.test(p.nm + p.n) && !/rim/i.test(p.nm))), cristal = P.filter((p) => !opaco.includes(p)), fuera = P.filter((p) => !DENTRO.test(p.n) && !/interior|void|badge/i.test(p.nm) || esRueda(p) || /hueco|seats/i.test(p.n));
  const total = monta(fuera), L = { cerca: limpia(simple(monta(opaco), 16000, .004)), cristal: limpia(monta(cristal)), medio: limpia(simple(total, O?.medio ?? 4200, O ? .08 : .02, O ? ['Permissive'] : [])), lejos: limpia(simple(total, 1100, .08, ['Permissive'])) };

  async function escribe(que, lado, fin) {
    const d = new Document(), b = d.createBuffer(), esc = d.createScene(); d.createExtension(KHRMeshQuantization).setRequired(true); d.createExtension(EXTTextureWebP).setRequired(true); d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
    const tex = d.createTexture('atlas').setMimeType('image/webp').setImage(new Uint8Array(await sharp(atlas).resize(lado, lado).webp({ quality: 80 }).toBuffer())), mat = d.createMaterial('coche').setBaseColorTexture(tex).setRoughnessFactor(.5).setMetallicFactor(0);
    for (const q of que) {
      const { U, I } = L[q]; if (!I.length) continue; const m = d.createMesh(q), S = 3.2; // posiciones en enteros: ±3,2 m con 0,1 mm de paso
      const p = d.createPrimitive().setMaterial(mat).setIndices(d.createAccessor().setType('SCALAR').setArray(U.length < 65536 ? Uint16Array.from(I) : Uint32Array.from(I)).setBuffer(b))
        .setAttribute('POSITION', d.createAccessor().setType('VEC3').setNormalized(true).setArray(Int16Array.from(U.flatMap((v) => v.p.map((x) => Math.round(x / S * 32767))))).setBuffer(b))
        .setAttribute('NORMAL', d.createAccessor().setType('VEC3').setNormalized(true).setArray(Int8Array.from(U.flatMap((v) => v.n.map((x) => Math.round(x * 127))))).setBuffer(b))
        .setAttribute('TEXCOORD_0', d.createAccessor().setType('VEC2').setNormalized(true).setArray(Uint16Array.from(U.flatMap((v) => v.u.map((x) => Math.round(x * 65535))))).setBuffer(b))
        .setAttribute('COLOR_0', d.createAccessor().setType('VEC4').setNormalized(true).setArray(Uint8Array.from(U.flatMap((v) => [...v.c.map(a8), 255]))).setBuffer(b))
        .setAttribute('_TIPO', d.createAccessor().setType('SCALAR').setArray(Uint8Array.from(U.map((v) => v.k))).setBuffer(b));
      esc.addChild(d.createNode(q).setMesh(m.addPrimitive(p)).setScale([S, S, S]));
    }
    esc.setExtras({ ejes, puerta, ancho: hi[0] - lo[0], alto: hi[1], largo: hi[2] - lo[2] });
    await d.transform(reorder({ encoder: MeshoptEncoder, target: 'performance' }));
    const by = await io.writeBinary(d); await writeFile(A + n + fin + '.glb', by); return by.length;
  }
  const g = await escribe(['cerca', 'cristal', 'medio', 'lejos'], 1024, ''), m = await escribe(['medio', 'lejos'], 512, '-m');
  console.log(n.padEnd(10), 'triángulos', Object.values(L).map((l) => l.I.length / 3).join(' '), '·', (g / 1024) | 0, 'KB · móvil', (m / 1024) | 0, 'KB · ruedas', ejes.filter(Boolean).map((e) => e.map((x) => +x.toFixed(2)).join('/')).join(' '), '· puerta', puerta?.map((x) => +x.toFixed(2)), '· caja', [hi[0] - lo[0], hi[1], hi[2] - lo[2]].map((x) => +x.toFixed(2)), gira, 'piezas pintadas', [...new Set(P.filter((p) => monta([p]).U[0]?.k % 8 === 1).map((p) => p.nm))].join());
}
