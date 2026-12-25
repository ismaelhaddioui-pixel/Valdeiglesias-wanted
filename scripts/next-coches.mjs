// Prepara los coches de Next a partir de los originales de DanielZhabotinsky (CC BY 4.0; ver CREDITOS.md).
// Cada coche sale como UN archivo con tres niveles de detalle, un solo atlas de texturas y cada vértice marcado:
//   _TIPO = clase (0 nada · 1 chapa que se pinta · 2 cristal · 3 faro · 4 piloto) + 8 × rueda (1 a 4) + 64 si es de la puerta del conductor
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
const LARGO = { ace: 4.0, asti: 3.9, compact: 2.7, conquer: 4.6, furgon: 4.6, kiri10: 4.45, kiri86: 4.35, lasley: 3.1, lct: 5.6, libeccio: 4.05, milano: 3.8, riverside: 4.7, roadster: 3.8, saba: 4.45, sigil: 4.4, urban: 4.3 };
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
  return P;
}
const caja = (V) => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const v of V) for (let i = 0; i < 3; i++) { a[i] = Math.min(a[i], v.p[i]); b[i] = Math.max(b[i], v.p[i]); } return [a, b]; };
const verts = (L) => L.flatMap((p) => p.t.flat());

for (const n of SOLO ? [SOLO] : (await readdir(DE)).filter((f) => f.endsWith('.glb')).map((f) => f.slice(0, -4))) {
  const P = await lee(n), esRueda = (p) => /^(wheels?|tires?|tier|rims?)(\b|_|\d)/i.test(p.n) && !/steer/i.test(p.n);
  // tamaño real, centrado y mirando a +Z (los faros delante)
  let [lo, hi] = caja(verts(P)); if (hi[0] - lo[0] > hi[2] - lo[2]) { for (const v of new Set(verts(P))) { v.p = [-v.p[2], v.p[1], v.p[0]]; v.n = [-v.n[2], v.n[1], v.n[0]]; } [lo, hi] = caja(verts(P)); }
  const luz = (re) => { const V = verts(P.filter((p) => re.test(p.n))); if (!V.length) return null; const [a, b] = caja(V); return (a[2] + b[2]) / 2; };
  const zc = (lo[2] + hi[2]) / 2, fr = luz(/headl|healight|hood|bumper_?front|front_?bumper/i), gira = (fr !== null && fr < zc ? -1 : 1) * (/^(compact|furgon)$/.test(n) ? -1 : 1) /* sin piezas de delante con nombre */, k = LARGO[n] / (hi[2] - lo[2]);
  for (const v of new Set(verts(P))) { v.p = [(v.p[0] - (lo[0] + hi[0]) / 2) * k * gira, (v.p[1] - lo[1]) * k, (v.p[2] - zc) * k * gira]; v.n = [v.n[0] * gira, v.n[1], v.n[2] * gira]; }
  [lo, hi] = caja(verts(P));
  // ruedas: cada triángulo a su esquina, y el eje en el centro de esa esquina
  const esq = (t) => 1 + (t[0].p[2] + t[1].p[2] + t[2].p[2] > 0 ? 0 : 2) + (t[0].p[0] + t[1].p[0] + t[2].p[0] > 0 ? 0 : 1), ejes = [];
  const R = P.filter(esRueda).flatMap((p) => p.t);
  for (let i = 1; i <= 4; i++) { const V = R.filter((t) => esq(t) === i).flat(); if (!V.length) { ejes.push(null); continue; } const [a, b] = caja(V.map((v) => v)); ejes.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, (b[1] - a[1]) / 2]); }
  // puerta del conductor: delantera izquierda (+X mirando a +Z), con la bisagra en su canto de delante
  const esPuerta = (p) => /door/i.test(p.n) && !/trunk|rear|cargo|_r[lr]|shut|badge.*_r/i.test(p.n), izq = (t) => t.every((v) => v.p[0] > .1);
  const PV = P.filter(esPuerta).flatMap((p) => p.t.filter(izq)).flat(); let puerta = null; if (PV.length) { const [a, b] = caja(PV); if (b[2] - a[2] < 1.7) puerta = [b[0] - .06, b[2]]; }
  // atlas: las texturas que más triángulos cubren van grandes; una casilla blanca para lo que solo lleva color
  const usos = new Map(); for (const p of P) if (p.im) { const id = Buffer.from(p.im.subarray(0, 4000)).toString('base64') + p.im.length; p.id = id; const u = usos.get(id) ?? { im: p.im, n: 0 }; u.n += p.t.length; usos.set(id, u); }
  const lista = [...usos.entries()].sort((a, b) => b[1].n - a[1].n), N = 1024, casillas = new Map(), trozos = [{ input: { create: { width: 32, height: 32, channels: 3, background: '#fff' } }, left: 0, top: 0 }];
  const grandes = lista.length <= 3 ? lista.length : lista.length <= 6 ? 3 : 2, peque = N === 1024 ? 256 : 128, sitios = [];
  for (let i = 0; i < 4; i++) sitios.push([(i % 2) * 512, (i >> 1) * 512]);
  let h = []; for (const [x, y] of sitios.slice(grandes)) for (let j = 0; j < 4; j++) h.push([x + (j % 2) * peque, y + (j >> 1) * peque, peque]); const blanca = h.shift();
  for (let i = 0; i < lista.length; i++) { const [x, y, l] = i < grandes ? [...sitios[i], 512] : h.shift(); casillas.set(lista[i][0], [x, y, l]); trozos.push({ input: await sharp(lista[i][1].im).flatten({ background: '#777' }).resize(l, l, { fit: 'fill' }).toBuffer(), left: x, top: y }); }
  trozos[0] = { input: await sharp({ create: { width: 256, height: 256, channels: 3, background: '#fff' } }).png().toBuffer(), left: blanca[0], top: blanca[1] };
  const atlas = await sharp({ create: { width: N, height: N, channels: 3, background: '#fff' } }).composite(trozos).png().toBuffer();

  // vértices definitivos de una lista de piezas
  function monta(piezas) {
    const V = []; for (const p of piezas) {
      const cr = /glass|coil/i.test(p.nm) && !/rim/i.test(p.nm) || p.mezcla, rojo = /tail|brake|stop|rear/i.test(p.n), foco = /light|turn|signal|reverse|lamp/i.test(p.n + p.nm);
      const chapa = !p.im && !cr && /body|paint|colou?r/i.test(p.nm) && !/chrome|glass|shut|void|plastic|bottom/i.test(p.nm) || (n === 'ace' && /_body$/.test(p.nm) && !esRueda(p)) || (n === 'furgon' && p.nm === 'body') || (n === 'roadster' && /^WX220(_ucb_doorshut)?$/.test(p.nm));
      const luzTipo = foco && (cr || /light/i.test(p.nm)) ? (rojo ? 4 : 3) : 0, tipo = luzTipo || (chapa ? 1 : cr ? 2 : 0);
      const c = p.id ? casillas.get(p.id) : [...blanca], m = 2, col = chapa ? [1, 1, 1] : cr && !luzTipo ? [.03, .035, .04] : cr ? [Math.max(.6, p.f[0]), Math.max(.6, p.f[1]), Math.max(.6, p.f[2])] : p.f.slice(0, 3).map((x) => p.id ? Math.max(x, .12) : x);
      for (const t of p.t) {
        const r = esRueda(p) ? esq(t) : 0, d = puerta && esPuerta(p) && izq(t) ? 64 : 0, bu = Math.floor(Math.min(...t.map((v) => v.u[0])) + 1e-4), bv = Math.floor(Math.min(...t.map((v) => v.u[1])) + 1e-4);
        const tt = tipo === 4 || tipo === 3 ? (t[0].p[2] > 0 ? 3 : 4) : tipo;
        for (const v of t) { const u = Math.min(1, Math.max(0, v.u[0] - bu)), w = Math.min(1, Math.max(0, v.u[1] - bv)); V.push({ p: v.p, n: v.n, u: p.id ? [(c[0] + m + u * (c[2] - 2 * m)) / N, (c[1] + m + w * (c[2] - 2 * m)) / N] : [(c[0] + 128) / N, (c[1] + 128) / N], c: col, k: tt + 8 * r + d }); }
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
  const opaco = P.filter((p) => !(/glass/i.test(p.nm) && !/light|headl/i.test(p.nm + p.n) && !/rim/i.test(p.nm))), cristal = P.filter((p) => !opaco.includes(p)), fuera = P.filter((p) => !DENTRO.test(p.n) && !/interior|void|badge/i.test(p.nm) || esRueda(p));
  const total = monta(fuera), L = { cerca: limpia(simple(monta(opaco), 16000, .004)), cristal: limpia(monta(cristal)), medio: limpia(simple(total, 4200, .02)), lejos: limpia(simple(total, 1100, .08, ['Permissive'])) };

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
