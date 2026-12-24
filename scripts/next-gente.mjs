// Prepara los vecinos de Next (next/gente/) a partir de Microsoft Rocketbox (licencia MIT).
// Uso: git clone --filter=blob:none https://github.com/microsoft/Microsoft-Rocketbox y después
//      node scripts/next-gente.mjs /ruta/a/Microsoft-Rocketbox
// Cada avatar sale con los huesos del juego (mismos nombres y mismos ejes), así usa las animaciones de gente/*.glb tal cual.
// Las expresiones de la cara se funden con la cabeza. Las texturas las hace scripts/next-texturas.py.
// Opcional: CHROMIUM=/ruta/al/chromium para usar otro navegador.
import { chromium } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { REPO, servir } from './servidor.mjs';

const origen = process.argv[2]; if (!origen) { console.error('Falta la carpeta de Microsoft-Rocketbox'); process.exit(1); }
const lista = Object.keys(JSON.parse(await readFile(join(REPO, 'next/gente/lista.json'), 'utf8')));
const fbx = (n) => [`Adults`, `Professions`].map((c) => join(origen, `Assets/Avatars/${c}/${n}/Export/${n}.fbx`)).find(existsSync);
const { server, base } = await servir(), browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined }), page = await browser.newPage();
page.on('pageerror', (e) => console.error('Error:', e.message));
await page.route('**/fbx/*', async (r) => r.fulfill({ body: await readFile(fbx(r.request().url().split('/').pop())) }));
await page.route('**/hoja.html', (r) => r.fulfill({ contentType: 'text/html', body: `<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>` }));
await page.goto(base + 'hoja.html');
await page.evaluate(async () => {
  const T = await import('three'), { FBXLoader } = await import('/node_modules/three/examples/jsm/loaders/FBXLoader.js'), { GLTFLoader } = await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js'), { GLTFExporter } = await import('/node_modules/three/examples/jsm/exporters/GLTFExporter.js'), { MeshoptDecoder } = await import('/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js');
  const juego = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/gente/hombre-sudadera.glb'), S = {}, padre = {}, orden = [];
  let sk = null; juego.scene.traverse((o) => { if (o.isSkinnedMesh) sk ??= o.skeleton; });
  sk.bones.forEach((b, i) => { // giro de cada hueso en reposo, sacado de la postura con la que se pegó la malla
    const q = new T.Quaternion(); sk.boneInverses[i].clone().invert().decompose(new T.Vector3(), q, new T.Vector3());
    S[b.name] = { q, hijo: b.position.clone() }; padre[b.name] = b.parent?.isBone ? b.parent.name : null; orden.push(b.name);
  });
  const L = { Pelvis: 'pelvis', Spine: 'spine_01', Spine1: 'spine_02', Spine2: 'spine_03', Neck: 'neck_01', Head: 'head' };
  for (const [a, b] of [['L', 'l'], ['R', 'r']]) {
    for (const [x, y] of Object.entries({ Clavicle: 'clavicle', UpperArm: 'upperarm', Forearm: 'lowerarm', Hand: 'hand', Thigh: 'thigh', Calf: 'calf', Foot: 'foot', Toe0: 'ball' })) L[`${a}_${x}`] = `${y}_${b}`;
    ['thumb', 'index', 'middle', 'ring', 'pinky'].forEach((d, i) => ['', '1', '2'].forEach((k, j) => { L[`${a}_Finger${i}${k}`] = `${d}_0${j + 1}_${b}`; }));
  }
  // hueso que marca hacia dónde apunta cada uno
  const punta = { pelvis: 'spine_01', spine_01: 'spine_02', spine_02: 'spine_03', spine_03: 'neck_01', neck_01: 'head' };
  for (const l of ['l', 'r']) { Object.assign(punta, { ['clavicle_' + l]: 'upperarm_' + l, ['upperarm_' + l]: 'lowerarm_' + l, ['lowerarm_' + l]: 'hand_' + l, ['hand_' + l]: 'middle_01_' + l, ['thigh_' + l]: 'calf_' + l, ['calf_' + l]: 'foot_' + l, ['foot_' + l]: 'ball_' + l }); for (const d of ['thumb', 'index', 'middle', 'ring', 'pinky']) for (const n of [1, 2]) punta[`${d}_0${n}_${l}`] = `${d}_0${n + 1}_${l}`; }
  window.convierte = async (n) => {
    const g = new FBXLoader().parse(await (await fetch('/fbx/' + n)).arrayBuffer(), ''); g.updateMatrixWorld(true);
    let m = null; g.traverse((o) => { if (o.isSkinnedMesh && (!m || o.geometry.attributes.position.count > m.geometry.attributes.position.count)) m = o; });
    const pos = {}, aJuego = m.skeleton.bones.map((b) => { let o = b; while (o && !L[o.name.replace(/^Bip\d+_/, '')]) o = o.parent; return o ? L[o.name.replace(/^Bip\d+_/, '')] : 'pelvis'; });
    m.skeleton.bones.forEach((b, i) => { const k = L[b.name.replace(/^Bip\d+_/, '')]; if (k) pos[k] = new T.Vector3().setFromMatrixPosition(m.skeleton.boneInverses[i].clone().invert()).multiplyScalar(.01); }); // ya vienen en coordenadas del mundo
    g.traverse((o) => { const k = L[o.name.replace(/^Bip\d+_/, '')]; if (k && !pos[k]) pos[k] = o.getWorldPosition(new T.Vector3()).multiplyScalar(.01); });
    pos.Root = new T.Vector3();
    const W = {}, bones = {}, usa = orden.filter((k) => pos[k]), falta = orden.filter((k) => !pos[k]);
    for (const k of usa) {
      const q = S[k].q.clone(), p = punta[k];
      if (p && pos[p] && !/^(pelvis|spine|neck)/.test(k)) q.premultiply(new T.Quaternion().setFromUnitVectors(S[p].hijo.clone().applyQuaternion(S[k].q).normalize(), pos[p].clone().sub(pos[k]).normalize()));
      else if (/^ball/.test(k)) q.premultiply(new T.Quaternion()); else if (/_03_/.test(k)) { const a = k.replace('_03_', '_02_'); q.premultiply(W[a].clone().multiply(S[a].q.clone().invert())); }
      W[k] = q;
      const b = bones[k] = new T.Bone(); b.name = k; const pa = padre[k] && bones[padre[k]];
      if (pa) { const inv = W[padre[k]].clone().invert(); b.position.copy(pos[k]).sub(pos[padre[k]]).applyQuaternion(inv); b.quaternion.copy(inv).multiply(q); pa.add(b); } else { b.position.copy(pos[k]); b.quaternion.copy(q); }
    }
    const src = m.geometry, geo = new T.BufferGeometry(), P = src.attributes.position, si = src.attributes.skinIndex, sw = src.attributes.skinWeight, cuenta = P.count;
    const pp = new Float32Array(cuenta * 3), nn = new Float32Array(cuenta * 3), I = new Uint16Array(cuenta * 4), Q = new Float32Array(cuenta * 4), v = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < cuenta; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld).multiplyScalar(.01).toArray(pp, i * 3); v.fromBufferAttribute(src.attributes.normal, i).applyMatrix3(nm).normalize().toArray(nn, i * 3);
      const s = new Map(); for (let j = 0; j < 4; j++) { const w = sw.getComponent(i, j); if (w > 0) { const k = usa.indexOf(aJuego[si.getComponent(i, j)]); s.set(k, (s.get(k) ?? 0) + w); } }
      let j = 0, t = 0; for (const w of s.values()) t += w; for (const [k, w] of s) { I[i * 4 + j] = k; Q[i * 4 + j++] = w / t; }
    }
    geo.setAttribute('position', new T.BufferAttribute(pp, 3)); geo.setAttribute('normal', new T.BufferAttribute(nn, 3)); geo.setAttribute('uv', src.attributes.uv.clone()); geo.setAttribute('skinIndex', new T.BufferAttribute(I, 4)); geo.setAttribute('skinWeight', new T.BufferAttribute(Q, 4));
    const root = new T.Group(), sk2 = new T.Skeleton(usa.map((k) => bones[k])), mats = [].concat(m.material); root.add(bones[usa[0]]); root.updateMatrixWorld(true); sk2.calculateInverses();
    mats.forEach((mt, k) => { // una malla por material (body, head, opacity: pelo y pestañas…); el nombre dice qué textura lleva
      const ids = []; for (const gr of src.groups.length ? src.groups : [{ start: 0, count: cuenta, materialIndex: 0 }]) if (gr.materialIndex === k) for (let i = 0; i < gr.count; i++) ids.push(gr.start + i); if (!ids.length) return;
      const h = new T.BufferGeometry(); for (const [a, at] of Object.entries(geo.attributes)) { const z = at.itemSize, o = new at.array.constructor(ids.length * z); ids.forEach((id, i) => { for (let c = 0; c < z; c++) o[i * z + c] = at.array[id * z + c]; }); h.setAttribute(a, new T.BufferAttribute(o, z)); }
      const s = new T.SkinnedMesh(h, new T.MeshStandardMaterial()); s.name = s.material.name = mt.name.split('_')[1].toLowerCase().replace('equpiment', 'equipment'); root.add(s); s.bind(sk2, new T.Matrix4());
    });
    const buf = new Uint8Array(await new GLTFExporter().parseAsync(root, { binary: true })); let t = ''; for (let i = 0; i < buf.length; i += 32768) t += String.fromCharCode(...buf.subarray(i, i + 32768));
    return { b64: btoa(t), info: `${usa.length} huesos, faltan ${falta.join(' ') || 'ninguno'}, materiales ${mats.map((x) => x.name)}, alto ${Math.max(...pp.filter((_, i) => i % 3 === 1)).toFixed(2)}` };
  };
});
for (const n of lista) { const r = await page.evaluate((x) => window.convierte(x), n); await writeFile(join(REPO, 'next/gente', n + '.glb'), Buffer.from(r.b64, 'base64')); console.log(n, r.info); }
await browser.close(); server.close();
