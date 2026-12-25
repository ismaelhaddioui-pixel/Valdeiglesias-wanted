// Animaciones de más para la gente de Next: «Universal Animation Library» 1 y 2 (versión Standard) de Quaternius, CC0.
// Pasa cada una al esqueleto del juego: se iguala una postura que está en los dos sitios (Idle) y se copian los giros del mundo.
// Las patadas no vienen en la biblioteca: se montan aquí sobre la guardia.
// Uso: node scripts/next-clips.mjs <UAL1.glb> <UAL2_Standard.glb>
import { readFile, writeFile } from 'node:fs/promises';
import { Document, Logger, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { resample } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { Quaternion as Q, Vector3 as V } from 'three';

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().setLogger(new Logger(Logger.Verbosity.ERROR)).registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const lee = async (f) => io.readBinary(new Uint8Array(await readFile(f)));
const FPS = 30;

// nombre en el juego: [biblioteca, animación, desde s, hasta s, (otra que va pegada detrás)]
const LISTA = {
  Jab: [1, 'Punch_Jab'], Cross: [1, 'Punch_Cross'], Guardia: [1, 'Punch_Enter'], Gancho: [2, 'Melee_Hook', 0, 9, 'Melee_Hook_Rec'], GolpePecho: [1, 'Hit_Chest'], GolpeCara: [1, 'Hit_Head'], Empujon: [2, 'Hit_Knockback'],
  Hablar: [1, 'Idle_Talking_Loop'], Interactuar: [1, 'Interact'], Sprint: [1, 'Sprint_Loop'], Rodar: [1, 'Roll'], Agachado: [1, 'Crouch_Idle_Loop'], AgachadoAnda: [1, 'Crouch_Fwd_Loop'], Muere: [1, 'Death01'], Levanta: [2, 'LayToIdle'],
  Sentarse: [1, 'Sitting_Enter'], Levantarse: [1, 'Sitting_Exit'], SentadoHabla: [1, 'Sitting_Talking_Loop'], Si: [2, 'Yes'], No: [2, 'Idle_No_Loop'], Brazos: [2, 'Idle_FoldArms_Loop'], Telefono: [2, 'Idle_TalkingPhone_Loop'],
  Apunta: [1, 'Pistol_Idle_Loop', 0, .1], Dispara: [1, 'Pistol_Shoot'], SaltoSale: [1, 'Jump_Start'],
  Baile: [1, 'Dance_Loop'], Paseo: [1, 'Walk_Formal_Loop'], SaltoAire: [1, 'Jump_Loop'], SaltoCae: [1, 'Jump_Land'], Bebe: [2, 'Consume'], Nada: [1, 'Swim_Fwd_Loop'], NadaQuieto: [1, 'Swim_Idle_Loop'],
};
// UAL1 trae los huesos con nombres de Blender
const VIEJO = { pelvis: 'DEF-hips', spine_01: 'DEF-spine.001', spine_02: 'DEF-spine.002', spine_03: 'DEF-spine.003', neck_01: 'DEF-neck', head: 'DEF-head', ball: 'DEF-toe', foot: 'DEF-foot', calf: 'DEF-shin', thigh: 'DEF-thigh', clavicle: 'DEF-shoulder', upperarm: 'DEF-upper_arm', lowerarm: 'DEF-forearm', hand: 'DEF-hand' };
const alViejo = (n) => { if (VIEJO[n]) return VIEJO[n]; const m = n.match(/^(.+)_([lr])$/); if (!m) return n; const s = '.' + m[2].toUpperCase(); if (VIEJO[m[1]]) return VIEJO[m[1]] + s; const d = m[1].match(/^(thumb|index|middle|ring|pinky)_(\d\d)$/); return d ? `DEF-${d[1] === 'thumb' ? '' : 'f_'}${d[1]}.${d[2]}${s}` : n; };

function esqueleto(doc) {
  const nodos = new Map(), padre = new Map(); for (const n of doc.getRoot().listNodes()) { nodos.set(n.getName(), n); for (const h of n.listChildren()) padre.set(h, n); }
  const animaciones = new Map(doc.getRoot().listAnimations().map((a) => [a.getName(), a]));
  const canales = (a) => { a.pistas ??= new Map(); if (!a.pistas.size) for (const c of a.listChannels()) { const s = c.getSampler(); a.pistas.set(c.getTargetNode().getName() + '|' + c.getTargetPath(), { t: s.getInput().getArray(), s, o: s.getOutput(), paso: s.getInterpolation() === 'STEP' }); } return a.pistas; };
  function valor(p, t) { let i = 0; while (i < p.t.length - 1 && p.t[i + 1] <= t) i++; const a = p.o.getElement(i, []); if (p.paso || i === p.t.length - 1 || t <= p.t[0]) return [a, a, 0]; return [a, p.o.getElement(i + 1, []), (t - p.t[i]) / (p.t[i + 1] - p.t[i])]; }
  const dura = (a) => Math.max(...[...canales(a).values()].map((p) => p.t[p.t.length - 1]));
  // giro local, giro del mundo y sitio del mundo de cada hueso en el momento t
  function pose(nombre, t) {
    const a = nombre && canales(animaciones.get(nombre)), hecho = new Map();
    const saca = (n) => {
      if (hecho.has(n)) return hecho.get(n); const id = n.getName(), r = a?.get(id + '|rotation'), p = a?.get(id + '|translation');
      let q = new Q(...n.getRotation()), v = new V(...n.getTranslation()); if (r) { const [x, y, k] = valor(r, t); q = new Q(...x).slerp(new Q(...y), k); } if (p) { const [x, y, k] = valor(p, t); v = new V(...x).lerp(new V(...y), k); }
      const d = padre.get(n), P = d ? saca(d) : { W: new Q(), P: new V(), e: 1 }, e = P.e * n.getScale()[0], o = { l: q, v, W: P.W.clone().multiply(q), P: v.clone().multiplyScalar(P.e).applyQuaternion(P.W).add(P.P), e }; hecho.set(n, o); return o;
    };
    const R = {}; for (const [id, n] of nodos) R[id] = saca(n); return R;
  }
  return { nodos, padre, animaciones, pose, dura };
}
const E1 = esqueleto(await lee(process.argv[2])), E2 = esqueleto(await lee(process.argv[3])), docJ = await lee('gente/hombre-sudadera.glb'), J = esqueleto(docJ);
const HUESOS = []; (function baja(n) { HUESOS.push(n.getName()); n.listChildren().forEach(baja); })(J.nodos.get('pelvis'));
const nombre2 = (h) => h === 'head' ? 'Head' : h;
// calibrado: la misma postura vista en los tres esqueletos
const jI = J.pose('Idle', 0), s1 = E1.pose('Idle_Loop', 0), t1 = E1.pose('A_TPose', 0), t2 = E2.pose('A_TPose', 0), C1 = {}, C2 = {};
for (const h of HUESOS) { const a = s1[alViejo(h)], b = t2[nombre2(h)]; if (!a || !b) { console.log('sin pareja', h, !!a, !!b); continue; } C1[h] = a.W.clone().invert().multiply(jI[h].W); C2[h] = b.W.clone().invert().multiply(t1[alViejo(h)].W).multiply(C1[h]); }
const k1 = jI.pelvis.P.y / s1['DEF-hips'].P.y, k2 = jI.pelvis.P.y / s1['DEF-hips'].P.y * t1['DEF-hips'].P.y / t2.pelvis.P.y, qRaiz = jI.Root.W.clone().invert(), piv2 = E2.pose('Idle_No_Loop', 0).pelvis.P;

/** Postura del juego (giros del mundo y cadera) para un momento de la biblioteca. */
function pasa(bib, clip, t) {
  const p = (bib === 1 ? E1 : E2).pose(clip, t), W = {}; for (const h of HUESOS) { const o = p[bib === 1 ? alViejo(h) : nombre2(h)], C = (bib === 1 ? C1 : C2)[h]; if (o && C) W[h] = o.W.clone().multiply(C); }
  const s = p[bib === 1 ? 'DEF-hips' : 'pelvis'].P, base = bib === 1 ? s1['DEF-hips'].P : piv2, P = jI.pelvis.P.clone().add(s.clone().sub(base).multiplyScalar(bib === 1 ? k1 : k2)); return { W, P };
}
const locales = ({ W, P }) => { const L = {}; for (const h of HUESOS) { if (!W[h]) continue; const d = J.padre.get(J.nodos.get(h)).getName(); L[h] = (W[d] ?? jI[d].W).clone().invert().multiply(W[h]).normalize(); } return { L, pos: P.clone().sub(jI.Root.P).applyQuaternion(qRaiz) }; };
// comprobación: animaciones que ya estaban en el juego tienen que salir iguales
for (const [suyo, mio] of [['Jog_Fwd_Loop', 'Jog'], ['Walk_Loop', 'Walk'], ['Sitting_Idle_Loop', 'Sit']]) { let peor = 0; for (const t of [.2, .5]) { const a = pasa(1, suyo, t), b = J.pose(mio, t); for (const h of HUESOS) if (a.W[h] && !/thumb|index|middle|ring|pinky/.test(h)) peor = Math.max(peor, a.W[h].angleTo(b[h].W) * 57.3); } console.log('igual que', mio, '· peor hueso', peor.toFixed(1), 'grados'); }

const salida = {}; const DEDOS = /thumb|index|middle|ring|pinky/;
for (const [n, [bib, clip, de = 0, a = 99, detras]] of Object.entries(LISTA)) {
  const F = [], E = bib === 1 ? E1 : E2; for (const c of [clip, detras]) if (c) { const fin = Math.min(a, E.dura(E.animaciones.get(c))); for (let t = c === clip ? de : 1 / FPS; t <= fin + 1e-4; t += 1 / FPS) F.push(locales(pasa(bib, c, Math.min(t, fin)))); } salida[n] = F;
}
// patadas: guardia + giros del mundo en cada momento (x = lateral, y = vertical, z = hacia delante)
const guardia = () => pasa(1, 'Punch_Enter', E1.dura(E1.animaciones.get('Punch_Enter'))), hijos = (h) => { const L = [h]; for (const n of J.nodos.get(h).listChildren()) L.push(...hijos(n.getName())); return L; };
function patada(dur, claves) {
  const F = []; for (let i = 0; i <= dur * FPS; i++) { const t = i / FPS, p = guardia(); let j = 0; while (j < claves.length - 2 && claves[j + 1].t <= t) j++; const A = claves[j], B = claves[j + 1], u = Math.min(1, Math.max(0, (t - A.t) / (B.t - A.t))), e = u * u * (3 - 2 * u);
    for (const h of ['pelvis', 'spine_01', 'spine_03', 'thigh_r', 'calf_r', 'foot_r', 'thigh_l', 'calf_l', 'foot_l']) { const x = A[h] ?? [0, 0, 0], y = B[h] ?? [0, 0, 0], r = x.map((v, k) => (v + (y[k] - v) * e) / 57.3); if (!r.some(Boolean)) continue; const q = new Q().setFromAxisAngle(new V(0, 1, 0), r[1]).multiply(new Q().setFromAxisAngle(new V(0, 0, 1), r[2])).multiply(new Q().setFromAxisAngle(new V(1, 0, 0), r[0])); for (const k of hijos(h)) if (p.W[k]) p.W[k].premultiply(q); }
    F.push(locales(p)); } return F;
}
salida.PatadaFrontal = patada(.95, [{ t: 0 }, { t: .22, thigh_r: [-95, 0, 0], calf_r: [70, 0, 0], spine_01: [6, 0, 0] }, { t: .38, thigh_r: [-88, 0, 0], calf_r: [-22, 0, 0], foot_r: [18, 0, 0], pelvis: [-10, 0, 0], thigh_l: [10, 0, 0], spine_01: [-8, 0, 0] }, { t: .48, thigh_r: [-86, 0, 0], calf_r: [-16, 0, 0], foot_r: [16, 0, 0], pelvis: [-9, 0, 0], thigh_l: [9, 0, 0], spine_01: [-6, 0, 0] }, { t: .68, thigh_r: [-60, 0, 0], calf_r: [60, 0, 0] }, { t: .95 }]);
salida.PatadaCircular = patada(1.1, [{ t: 0 }, { t: .24, pelvis: [0, 35, 0], thigh_l: [0, -20, 0], thigh_r: [-70, 0, 35], calf_r: [80, 0, 0] }, { t: .42, pelvis: [0, 85, 18], thigh_l: [0, -45, -18], thigh_r: [-30, 0, 72], calf_r: [0, 0, 6], foot_r: [20, 0, 0], spine_01: [0, -45, -12] }, { t: .52, pelvis: [0, 95, 18], thigh_l: [0, -50, -18], thigh_r: [-26, 0, 70], calf_r: [0, 0, 4], foot_r: [20, 0, 0], spine_01: [0, -52, -12] }, { t: .78, pelvis: [0, 40, 0], thigh_l: [0, -20, 0], thigh_r: [-50, 0, 20], calf_r: [70, 0, 0], spine_01: [0, -20, 0] }, { t: 1.1 }]);

// momento en que cada golpe llega más lejos (lo usa next/pelea.js)
for (const [n, h] of [['Jab', 'hand_l'], ['Cross', 'hand_r'], ['Gancho', 'hand_r'], ['Gancho', 'hand_l'], ['PatadaFrontal', 'foot_r'], ['PatadaCircular', 'foot_r']]) { let m = [-9, 0]; salida[n].forEach((f, i) => { const W = {}, P = {}; const rec = (x) => { const d = J.padre.get(J.nodos.get(x))?.getName(), w0 = W[d] ?? jI[d]?.W ?? new Q(), p0 = P[d] ?? jI[d]?.P ?? new V(); W[x] = w0.clone().multiply(f.L[x] ?? jI[x].l); P[x] = (x === 'pelvis' ? f.pos.clone() : jI[x].v.clone()).applyQuaternion(w0).add(p0); }; HUESOS.forEach(rec); const r = Math.hypot(P[h].z, P[h].x); if (r > m[0]) m = [r, i / FPS, P[h].toArray().map((v) => +v.toFixed(2))]; }); console.log(n, h, 'llega a', m[0].toFixed(2), 'm en', m[1].toFixed(2), 's', m[2].join()); }
const d = new Document(), b = d.createBuffer(), esc = d.createScene(), N = {}; d.createExtension(KHRMeshQuantization).setRequired(true); d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
for (const h of HUESOS) esc.addChild(N[h] = d.createNode(h));
for (const [n, F] of Object.entries(salida)) {
  const an = d.createAnimation(n), T = d.createAccessor().setType('SCALAR').setArray(Float32Array.from(F, (_, i) => i / FPS)).setBuffer(b);
  const pon = (h, ruta, tipo, arr, norm) => { const s = d.createAnimationSampler().setInput(T).setOutput(d.createAccessor().setType(tipo).setNormalized(norm).setArray(arr).setBuffer(b)); an.addSampler(s).addChannel(d.createAnimationChannel().setTargetNode(N[h]).setTargetPath(ruta).setSampler(s)); };
  for (const h of HUESOS) { if (!F[0].L[h]) continue; if (DEDOS.test(h) && /_03_/.test(h) && !/Jab|Cross|Gancho|Guardia|Patada/.test(n)) continue; let ant = null; const arr = []; for (const f of F) { const q = f.L[h]; if (ant && ant.dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w); ant = q; arr.push(...[q.x, q.y, q.z, q.w].map((x) => Math.round(x * 32767))); } pon(h, 'rotation', 'VEC4', Int16Array.from(arr), true); }
  pon('pelvis', 'translation', 'VEC3', Float32Array.from(F.flatMap((f) => f.pos.toArray())), false);
}
await d.transform(resample({ tolerance: 6e-4 }));
const by = await io.writeBinary(d); await writeFile('next/gente/clips.glb', by); console.log(Object.keys(salida).length, 'animaciones ·', (by.length / 1024) | 0, 'KB');
