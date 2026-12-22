// Comprime modelos 3D (.glb) para el juego con glTF-Transform y meshoptimizer: quita lo que no se usa, simplifica la malla
// sin que se note, guarda los vértices en enteros, comprime todo (EXT_meshopt_compression) y pasa las texturas a WebP.
// El juego los lee con GLTFLoader + MeshoptDecoder (van dentro de lib/three-*.min.js).
// Uso: npm run modelos -- gente/nuevo.glb [--simplificar=0.5] [--textura=1024] [--animaciones=Idle,Walk]
// --simplificar quita triángulos: no lo uses con personas (la ropa y el cuerpo dejan de encajar y se ve la piel por los huecos).
// Escribe encima del archivo. Si ya está comprimido lo deja igual (volver a comprimir pierde calidad): parte siempre del original.
import { readFile, stat, writeFile } from 'node:fs/promises';
import { Logger, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, resample, simplify, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

const args = process.argv.slice(2), archivos = args.filter((a) => !a.startsWith('--'));
const opcion = (n) => args.find((a) => a.startsWith(`--${n}=`))?.split('=')[1];
const ratio = Number(opcion('simplificar') ?? 1), textura = Number(opcion('textura') ?? 1024), clips = opcion('animaciones')?.split(',');
if (!archivos.length) { console.error('Dime qué modelos: npm run modelos -- gente/nuevo.glb'); process.exit(1); }

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().setLogger(new Logger(Logger.Verbosity.ERROR)).registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

for (const archivo of archivos) {
  const antes = (await stat(archivo)).size;
  const doc = await io.readBinary(new Uint8Array(await readFile(archivo))), raiz = doc.getRoot();
  if (raiz.listExtensionsUsed().some((e) => e.extensionName === 'EXT_meshopt_compression')) { console.log(`${archivo}: ya está comprimido`); continue; }
  for (const a of raiz.listAnimations()) {
    if (!clips || clips.includes(a.getName())) continue;
    for (const s of a.listSamplers()) s.dispose();
    a.dispose();
  }
  // _PART (qué parte del cuerpo es cada vértice) son números enteros pequeños: con un byte sobra
  for (const m of raiz.listMeshes()) for (const p of m.listPrimitives()) {
    const parte = p.getAttribute('_PART');
    if (!parte) continue;
    parte.setArray(Uint8Array.from(parte.getArray(), Math.round));
    // la piel del cuerpo la pone el juego según el tono de cada vecino (gente/piel/): la que trae el modelo no se usa
    if (parte.getArray().every((v) => v === 1)) p.getMaterial()?.setBaseColorTexture(null);
  }
  await doc.transform(
    dedup(), weld(),
    ...(ratio < 1 ? [simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.001 })] : []),
    resample(), prune({ keepAttributes: true }),
  );
  for (const t of raiz.listTextures()) {
    const webp = sharp(t.getImage()).resize(textura, textura, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 88, alphaQuality: 70, effort: 6 });
    t.setImage(new Uint8Array(await webp.toBuffer())).setMimeType('image/webp');
  }
  doc.createExtension(EXTTextureWebP).setRequired(true);
  await doc.transform(
    meshopt({ encoder: MeshoptEncoder, level: 'high' }),
  );
  const bytes = await io.writeBinary(doc);
  await writeFile(archivo, bytes);
  const caras = raiz.listMeshes().flatMap((m) => m.listPrimitives()).reduce((t, p) => t + (p.getIndices() ?? p.getAttribute('POSITION')).getCount() / 3, 0);
  console.log(`${archivo}: ${Math.round(antes / 1024)} KB → ${Math.round(bytes.length / 1024)} KB, ${Math.round(caras)} triángulos`);
}
