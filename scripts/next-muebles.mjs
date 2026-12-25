// Muebles de la casa y la finca: baja modelos de Poly Haven (CC0), los aligera y los junta en un solo archivo con una sola textura,
// para que una casa entera sea una única orden de dibujo.   node scripts/next-muebles.mjs <carpeta de descargas>
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { reorder } from '@gltf-transform/functions';
import sharp from 'sharp';
// nombre en el juego: [modelo de Poly Haven, triángulos, tolerancia]
export const LISTA = {
  sofa: ['sofa_03', 1700], sofa2: ['sofa_02', 1500], sillon: ['modern_arm_chair_01', 1300], butaca: ['mid_century_lounge_chair', 1300], cama: ['GothicBed_01', 2600], tele: ['Television_01', 900], mesita: ['modern_coffee_table_01', 700], mesa: ['dining_table', 700], silla: ['dining_chair_02', 1200],
  armario: ['modern_wooden_cabinet', 1100], estanteria: ['wooden_bookshelf_worn', 1500], cocina: ['electric_stove', 1500], maceta: ['potted_plant_04', 1700], macetero: ['planter_box_01', 1900], picnic: ['wooden_picnic_table', 1200], terraza: ['outdoor_table_chair_set_01', 2400], plastico: ['plastic_monobloc_chair_01', 1000],
  hoguera: ['stone_fire_pit', 1500], barril: ['wine_barrel_01', 900], radiocasete: ['boombox', 1300], herramientas: ['metal_tool_chest', 1100], gnomo: ['garden_gnome', 1300], estatua: ['horse_statue_01', 1900], farola: ['street_lamp_01', 1300], hierba: ['weed_plant_02', 900], taburete: ['bar_chair_round_01', 900],
};
const DE = process.argv[2], CA = { 'User-Agent': 'recursos-cc0/1.0' };
if (DE) {
  await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
  const baja = async (u, f) => { if (existsSync(f)) return; const r = await fetch(u, { headers: CA }); if (!r.ok) throw new Error(u + ' ' + r.status); await mkdir(dirname(f), { recursive: true }); await writeFile(f, new Uint8Array(await r.arrayBuffer())); };
  const celdas = [], piezas = [];
  for (const [k, [id, tri]] of Object.entries(LISTA)) {
    const f = await (await fetch('https://api.polyhaven.com/files/' + id, { headers: CA })).json(), q = f.gltf['1k'].gltf, dir = join(DE, id), main = join(dir, id + '.gltf'); await baja(q.url, main);
    for (const [p, x] of Object.entries(q.include)) { if (p.includes('..')) throw new Error('ruta rara: ' + p); await baja(x.url, join(dir, p)); }
    const doc = await io.read(main), V = [], I = [];
    for (const nd of doc.getRoot().listNodes()) {
      const me = nd.getMesh(); if (!me) continue; const M = nd.getWorldMatrix();
      for (const pr of me.listPrimitives()) {
        const mt = pr.getMaterial(), tx = mt?.getBaseColorTexture(), im = tx?.getImage(), id2 = tx ? id + '/' + tx.getName() + tx.getURI() : id + '/' + mt?.getName(); let c = celdas.findIndex((x) => x.id === id2); if (c < 0) { c = celdas.length; celdas.push({ id: id2, im, col: mt?.getBaseColorFactor() ?? [1, 1, 1, 1], hoja: mt?.getAlphaMode() !== 'OPAQUE' }); }
        const P = pr.getAttribute('POSITION'), N = pr.getAttribute('NORMAL'), U = pr.getAttribute('TEXCOORD_0'), base = V.length, ix = pr.getIndices();
        for (let i = 0; i < P.getCount(); i++) { const p = P.getElement(i, []), n = N.getElement(i, []), u = U ? U.getElement(i, []) : [.5, .5], t = (a, w) => [0, 1, 2].map((r) => M[r] * a[0] + M[4 + r] * a[1] + M[8 + r] * a[2] + M[12 + r] * w), nn = t(n, 0), l = Math.hypot(...nn) || 1; V.push({ p: t(p, 1), n: nn.map((x) => x / l), u: u.map((x) => (x > 1 || x < 0) ? x - Math.floor(x) : x), c }); }
        for (let i = 0; i < ix.getCount(); i++) I.push(base + ix.getScalar(i));
      }
    }
    const lo = [0, 1, 2].map((i) => V.reduce((a, v) => Math.min(a, v.p[i]), 1e9)), hi = [0, 1, 2].map((i) => V.reduce((a, v) => Math.max(a, v.p[i]), -1e9)); for (const v of V) { v.p[0] -= (lo[0] + hi[0]) / 2; v.p[1] -= lo[1]; v.p[2] -= (lo[2] + hi[2]) / 2; }
    const pos = new Float32Array(V.flatMap((v) => v.p)), at = new Float32Array(V.flatMap((v) => [...v.n, ...v.u, v.c])), dim = Math.max(...hi.map((x, i) => x - lo[i]));
    const [J] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(I), pos, 3, at, 6, [.4, .4, .4, .8, .8, 9], null, tri * 3, .09, ['Permissive']), m = new Map(), W = [], X = []; for (const i of J) { let j = m.get(i); if (j === undefined) { m.set(i, j = W.length); W.push(V[i]); } X.push(j); }
    piezas.push({ k, W, X, t: hi.map((x, i) => +(x - lo[i]).toFixed(3)) }); console.log(k.padEnd(13), id.padEnd(28), I.length / 3, '→', X.length / 3, 'm', piezas.at(-1).t.join(' × '), dim > 6 ? '¡GRANDE!' : '');
  }
  const LADO = Math.ceil(Math.sqrt(celdas.length)), PX = 2048, l = Math.floor(PX / LADO); console.log('texturas', celdas.length, 'casillas de', l, 'px');
  const atlas = await sharp({ create: { width: PX, height: PX, channels: 4, background: '#888f' } }).composite(await Promise.all(celdas.map(async (c, i) => ({ left: (i % LADO) * l, top: Math.floor(i / LADO) * l, blend: 'over', input: c.im ? await sharp(c.im).ensureAlpha().resize(l, l, { fit: 'fill' }).png().toBuffer() : await sharp({ create: { width: l, height: l, channels: 4, background: { r: c.col[0] * 255 | 0, g: c.col[1] * 255 | 0, b: c.col[2] * 255 | 0, alpha: 1 } } }).png().toBuffer() })))).png().toBuffer();
  const d = new Document(), b = d.createBuffer(), esc = d.createScene(); d.createExtension(KHRMeshQuantization).setRequired(true); d.createExtension(EXTTextureWebP).setRequired(true); d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  const S = 4; for (const { k, W, X } of piezas) {
    const acc = (t, a, n = true) => d.createAccessor().setType(t).setNormalized(n).setArray(a).setBuffer(b), p = d.createPrimitive().setIndices(d.createAccessor().setType('SCALAR').setArray(Uint16Array.from(X)).setBuffer(b)).setAttribute('POSITION', acc('VEC3', Int16Array.from(W.flatMap((v) => v.p.map((x) => Math.round(x / S * 32767)))))).setAttribute('NORMAL', acc('VEC3', Int8Array.from(W.flatMap((v) => v.n.map((x) => Math.round(x * 127))))))
      .setAttribute('TEXCOORD_0', acc('VEC2', Uint16Array.from(W.flatMap((v) => { const q = [v.c % LADO, Math.floor(v.c / LADO)]; return v.u.map((x, i) => Math.round((q[i] * l + 1.5 + x * (l - 3)) / PX * 65535)); }))));
    esc.addChild(d.createNode(k).setScale([S, S, S]).setMesh(d.createMesh(k).addPrimitive(p)));
  }
  await d.transform(reorder({ encoder: MeshoptEncoder, target: 'size' })); await writeFile('next/muebles.glb', await io.writeBinary(d));
  await sharp(atlas).webp({ quality: 78, alphaQuality: 60 }).toFile('next/muebles.webp'); await sharp(atlas).resize(1024, 1024).webp({ quality: 74, alphaQuality: 60 }).toFile('next/muebles-m.webp');
  for (const f of ['next/muebles.glb', 'next/muebles.webp', 'next/muebles-m.webp']) console.log(f, (await readFile(f)).length / 1024 | 0, 'KB');
}
