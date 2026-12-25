// Los coches de la calle: 16 modelos de DanielZhabotinsky (CC BY 4.0) con ruedas que giran, volante, luces, interior y puerta.
// El juego fabrica y mueve sus coches como siempre; aquí se les cambia la carrocería, y se anima el subir y el bajar.
import { ACABADOS } from './taller.js';
const T = window.THREE, DIR = 'next/coches/', ESC = 3.2, PI2 = Math.PI * 2;
// cuántas veces sale cada uno en el tráfico: más utilitarios que caprichos, como en cualquier pueblo
export const REPARTO = { hatch: { milano: 5, ace: 5, sigil: 3, compact: 2, lasley: 1, asti: 1 }, civil: { kiri86: 4, kiri10: 4, riverside: 2, ace: 3, libeccio: 1, milano: 2, roadster: .3, saba: .12 }, suv: { urban: 6, conquer: 3 }, van: { furgon: 2, lct: 2 } };
export const CHAPAS = ['#e6e6e1', '#e6e6e1', '#e6e6e1', '#a3a7ab', '#a3a7ab', '#6c7176', '#6c7176', '#1b1b1d', '#1b1b1d', '#8e1b17', '#8e1b17', '#1b3866', '#33538a', '#3a3d40', '#6f7c5c', '#c9b98f'];
export const NOMBRE = { ace: 'Ace 1.6', asti: 'Asti Stradale', compact: 'Compact', conquer: 'Conquer 4x4', furgon: 'Furgón clásico', kiri10: 'Kiri GT', kiri86: 'Kiri 86', lasley: 'Lasley Sport', lct: 'LCT 3000', libeccio: 'Libeccio V6', milano: 'Milano 1.2', riverside: 'Riverside', roadster: 'Roadster 2.2', saba: 'Saba V12', sigil: 'Sigil 2.0', urban: 'Urban' };
const NOMBRES = [...new Set(Object.values(REPARTO).flatMap((x) => Object.keys(x)))];

/** Modelo que toca para un tipo de coche y un número entre 0 y 1. */
export function elige(tipo, azar) {
  const R = REPARTO[tipo] ?? REPARTO.civil, total = Object.values(R).reduce((a, b) => a + b, 0); let k = Math.min(.999999, Math.max(0, azar)) * total;
  for (const n in R) { k -= R[n]; if (k < 0) return n; } return Object.keys(R)[0];
}

const VERT = `attribute float _tipo; varying float nxT; uniform vec4 nxEje[4]; uniform vec4 nxMov; uniform vec2 nxBis; uniform vec4 nxRu; varying vec3 nxP; varying float nxR; mat3 nxM; vec3 nxC;
void nxPieza(){ float k=_tipo, d=step(63.5,k); k-=64.*d; int r=int(floor(k/8.+.01)); nxT=k-8.*float(r); nxR=float(r); nxP=position; nxM=mat3(1.); nxC=vec3(0.);
 if(r>0){ nxC=nxEje[r-1].xyz; float c=cos(nxMov.x),s=sin(nxMov.x); nxM=mat3(1.,0.,0., 0.,c,s, 0.,-s,c); if(r<3){ c=cos(nxMov.y); s=sin(nxMov.y); nxM=mat3(c,0.,-s, 0.,1.,0., s,0.,c)*nxM; } float q=nxRu.z*sign(nxC.x); c=cos(q); s=sin(q); nxM=mat3(c,s,0., -s,c,0., 0.,0.,1.)*nxM; }
 else if(d>.5){ nxC=vec3(nxBis.x,0.,nxBis.y); float c=cos(-nxMov.z),s=sin(-nxMov.z); nxM=mat3(c,0.,-s, 0.,1.,0., s,0.,c); } }
`;

export function creaFlota(g, op) {
  const M = {}, vivos = new Map(), expo = new Map(), cola = [...NOMBRES], L = new T.Vector3(), tactil = document.body.classList.contains('touch'), cargador = new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder);
  let pidiendo = 0, lento = 0, sub = null, yo = null, otros = [], bajando = null;

  function llega(n, glb) {
    const e = { ...glb.scene.userData, geos: {}, mapa: null }; let mat = null;
    glb.scene.traverse((o) => {
      if (!o.isMesh) return; const geo = o.geometry, p = geo.attributes.position, f = new Float32Array(p.count * 3), s = o.scale.x || ESC;
      for (let i = 0; i < p.count; i++) { f[i * 3] = p.getX(i) * s; f[i * 3 + 1] = p.getY(i) * s; f[i * 3 + 2] = p.getZ(i) * s; }
      geo.setAttribute('position', new T.BufferAttribute(f, 3)); geo.computeBoundingBox(); geo.computeBoundingSphere(); geo.userData.nx = n; e.geos[o.name] = geo; mat = o.material;
    });
    e.mapa = mat.map; e.mapa.anisotropy = 4; const ej = e.ejes.map((x) => x ?? [0, 0, 0, .3]); e.uEje = { value: ej.map((x) => new T.Vector4(...x)) }; e.uDi = { value: new T.Vector3(e.ancho, e.alto, e.largo) }; e.uBis = { value: new T.Vector2(...(e.puerta ?? [0, 0])) };
    // dónde va la matrícula: lo que más sobresale en el centro, por delante y por detrás
    const p = (e.geos.medio).attributes.position; e.placa = [.5, .42].map((y, k) => { let z = 0; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < .3 && Math.abs(p.getY(i) - y) < .16) z = k ? Math.max(z, p.getZ(i)) : Math.min(z, p.getZ(i)); return z + (k ? .012 : -.012); });
    // altura del maletero, para saber dónde se atornilla el alerón
    let cola2 = 0; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (z < -e.largo / 2 + .42 && z > -e.largo / 2 + .12 && Math.abs(p.getX(i)) < .5) cola2 = Math.max(cola2, p.getY(i)); } e.cola = cola2 || e.alto * .7; M[n] = e;
  }
  function pide() { while (pidiendo < 3 && cola.length) { const n = cola.shift(); pidiendo++; cargador.load(`${DIR}${n}${tactil ? '-m' : ''}.glb`, (x) => { pidiendo--; llega(n, x); }, undefined, (e) => { pidiendo--; console.warn('Next, coche no disponible', n, e); }); } }

  function material(e, color, vidrio) {
    const mc = g.matCar, m = new T.MeshStandardMaterial({ map: e.mapa, vertexColors: true, roughness: vidrio ? .06 : .7, metalness: 0, envMap: mc.envMap, envMapIntensity: mc.envMapIntensity, transparent: vidrio, opacity: vidrio ? .5 : 1, depthWrite: !vidrio, side: vidrio ? T.DoubleSide : T.FrontSide });
    const u = m.userData.u = { nxEje: e.uEje, nxBis: e.uBis, nxMov: { value: new T.Vector4() }, nxPint: { value: new T.Color(color) }, nxLuz: { value: new T.Vector3(0, 0, 1) }, nxRu: { value: new T.Vector4(1, 0, 0, 0) }, nxLl: { value: new T.Vector4() }, nxAc: { value: new T.Vector3(.24, .18, 0) }, nxVi: { value: new T.Vector4() }, nxDi: e.uDi };
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nnxPieza(); objectNormal=nxM*objectNormal;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed-=nxC; if(nxR>.5) transformed.yz*=nxRu.x; transformed=nxM*transformed+nxC; if(nxR>.5){ transformed.x+=nxRu.y*sign(nxC.x); transformed.y+=nxC.y*(nxRu.x-1.); } else transformed.y+=nxRu.w;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying float nxT; varying float nxR; varying vec3 nxP; uniform vec3 nxPint; uniform vec3 nxLuz; uniform vec4 nxLl; uniform vec3 nxAc; uniform vec4 nxVi; uniform vec3 nxDi;
float nxB(float a){ return clamp(a/max(fwidth(a),1e-4)+.5,0.,1.); }
float nxVinilo(vec3 p,float t){ float x=abs(p.x),z=p.z/nxDi.z,y=p.y/nxDi.y;
 if(t<1.5) return nxB(x-.09)*nxB(.27-x);
 if(t<2.5) return x<nxDi.x*.3?0.:max(nxB(y-.43)*nxB(.5-y),nxB(y-.385)*nxB(.405-y));
 if(t<3.5) return nxB(.44+.05*sin(z*3.)-y);
 if(t<4.5){ float f=.16+.34*abs(sin(y*15.+z*2.5))*(.55+.45*sin(y*31.+1.)); return nxB(z-(.5-f)); }
 if(t<5.5){ vec2 c=floor(vec2(p.z,x<nxDi.x*.38?p.x:p.y)/.13); float m=mod(c.x+c.y,2.); return m*nxB(-.08-z+.16*fract(sin(dot(c,vec2(12.9,78.2)))*43758.5)); }
 float d=z+y*.55; float s=0.; for(int i=0;i<4;i++){ float c=-.02+float(i)*.085; s=max(s,nxB((.026-.005*float(i))*(1.-abs(y-.45)*1.3)-abs(d-.12-c))); } return x<nxDi.x*.3?0.:s; }`)
        .replace('#include <color_fragment>', `#include <color_fragment>\nbool nxCh=abs(nxT-1.)<.5; if(nxCh){ vec3 q=nxPint; if(nxVi.w>.5) q=mix(q,nxVi.rgb,nxVinilo(nxP,nxVi.w)); diffuseColor.rgb*=q; }
 if(nxR>.5&&nxLl.w>.5){ float l=dot(diffuseColor.rgb,vec3(.333)); diffuseColor.rgb=mix(diffuseColor.rgb,nxLl.rgb*min(1.25,.35+l*1.4),smoothstep(.09,.2,l)); } diffuseColor.rgb*=nxLuz.z;`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=nxLuz.z<.5?.95:nxCh?nxAc.x:nxR>.5&&nxLl.w>.5?.35:nxT>2.5?.12:nxT>1.5?.05:.72;')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif(nxCh) metalnessFactor=nxAc.y;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(nxCh&&nxAc.z>.5){ float f=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),1.6); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.brg*1.2+vec3(.04),f*.6); }')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(nxT>3.5) totalEmissiveRadiance+=vec3(1.,.035,.02)*nxLuz.y; else if(nxT>2.5) totalEmissiveRadiance+=vec3(1.,.9,.72)*nxLuz.x*(.35+diffuseColor.rgb);');
    };
    m.customProgramCacheKey = () => 'nxCoche' + (vidrio ? 'V' : ''); window.STREET.mats.push(m); return m;
  }
  // ---- piezas del taller ----
  const negro = new T.MeshStandardMaterial({ color: '#111216', roughness: .38, metalness: .25 }), caja = (G, w, h, d, x, y, z, m = negro, rx = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = true; G.add(o); return o; };
  /** Monta en el coche lo elegido en el taller (se puede llamar las veces que haga falta). */
  function monta(c, m) {
    const F = c.nxF; if (!F || !m) return; const e = F.e, u = F.mat.userData.u, q = JSON.stringify(m); if (F.montado === q) return; F.montado = q;
    if (m.pint) { F.look[1] = m.pint; u.nxPint.value.set(m.pint); } u.nxAc.value.set(...(ACABADOS[m.acab] ?? ACABADOS.brillo)); const co = new T.Color(m.vcol || '#ffffff'); u.nxVi.value.set(co.r, co.g, co.b, m.vin || 0);
    if (m.llanta) { co.set(m.llanta); u.nxLl.value.set(co.r, co.g, co.b, 1); } else u.nxLl.value.set(0, 0, 0, 0);
    const baja = [.12, 0, -.055, -.095][(m.alto ?? 0) + 1]; u.nxRu.value.set(1 + .06 * (m.talla || 0), .035 * (m.via || 0), .06 * (m.caida || 0), baja); F.tinte = [.5, .74, .94][m.cris || 0]; if (F.vid) F.vid.material.opacity = F.tinte;
    if (F.kit) { c.mesh.remove(F.kit); F.kit.traverse((o) => o.geometry?.dispose()); } const G = F.kit = new T.Group(), L = e.largo, W = e.ancho; G.position.y = baja; G.userData.nx = 1;
    if (m.aler) { const y = e.cola, z = -L / 2 + .2, w = Math.min(W * .84, 1.6), chapa = new T.MeshStandardMaterial({ color: m.pint || F.look[1], roughness: .3, metalness: .2 });
      if (m.aler === 1) caja(G, w, .035, .2, 0, y + .03, z + .02, chapa, .28); else { const h = [0, 0, .16, .3, .3][m.aler]; for (const x of [-1, 1]) caja(G, .035, h + .06, .16, x * w * .34, y + h / 2, z + .06); caja(G, w, .03, .28, 0, y + h + .03, z, m.aler === 2 ? chapa : negro, .16); if (m.aler > 2) for (const x of [-1, 1]) caja(G, .025, .2, .34, x * w / 2, y + h + .02, z); if (m.aler === 4) caja(G, w, .025, .14, 0, y + h + .15, z - .1, chapa, .42); } }
    if (m.kit) { const a = e.ejes[0], b = e.ejes[2], z0 = (a?.[2] ?? 1.2) - (a?.[3] ?? .3) - .08, z1 = (b?.[2] ?? -1.2) + (b?.[3] ?? .3) + .08; for (const x of [-1, 1]) caja(G, .1, .09, z0 - z1, x * W * .425, .2, (z0 + z1) / 2); if (m.kit > 1) { caja(G, W * .6, .025, .3, 0, .18, L / 2 - .16); caja(G, W * .78, .025, .3, 0, .18, L / 2 - .32); caja(G, W * .6, .1, .2, 0, .22, -L / 2 + .12); for (let i = -2; i < 3; i++) caja(G, .02, .13, .24, i * .16, .2, -L / 2 + .1); } }
    if (m.neon) { F.neonT ??= brillo(); const n = new T.Mesh(new T.PlaneGeometry(W + 1.5, L + 1.4).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: F.neonT, color: m.neon, transparent: true, opacity: .95, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); n.position.y = .035 - baja; G.add(n); }
    c.mesh.add(G); c.nxNeon = m.neon || null;
    const pl = c.mesh.children.filter((o) => o.geometry?.parameters?.width === .52); for (const o of pl) { o.userData.y0 ??= o.position.y; o.position.y = o.userData.y0 + baja; if (m.placa) { o.userData.m0 ??= o.material; o.material = placa(m.placa); } else if (o.userData.m0) o.material = o.userData.m0; }
  }
  let nt = null; const placas = {}, brillo = () => { if (nt) return nt; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), im = x.createImageData(64, 64); for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const u = Math.max(0, Math.abs(i / 31.5 - 1) - .5) / .5, v = Math.max(0, Math.abs(j / 31.5 - 1) - .72) / .28, a = Math.max(0, 1 - Math.hypot(u, v)), k = (j * 64 + i) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 255 * a * a; im.data[k + 3] = 255; } x.putImageData(im, 0, 0); return nt = new T.CanvasTexture(cv); };
  function placa(t) { if (placas[t]) return placas[t]; const cv = document.createElement('canvas'); cv.width = 256; cv.height = 56; const x = cv.getContext('2d'); x.fillStyle = '#f6f6f2'; x.fillRect(0, 0, 256, 56); x.fillStyle = '#1a3fa0'; x.fillRect(3, 3, 28, 50); x.fillStyle = '#fff'; x.font = 'bold 15px sans-serif'; x.textAlign = 'center'; x.fillText('E', 17, 46); x.fillStyle = '#111'; x.font = 'bold 38px "Arial Narrow",Arial,sans-serif'; x.textBaseline = 'middle'; x.fillText(t, 144, 30, 206); return placas[t] = new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv) }); }
  const quitaMat = (m) => { const i = window.STREET.mats.indexOf(m); if (i >= 0) window.STREET.mats.splice(i, 1); m.dispose(); };

  /** Le pone carrocería a un coche del juego (o a uno de exposición). */
  function viste(c) {
    const me = c.mesh, geo = me.geometry, cg = geo?.userData.cg, S = window.STREET; if (!S?.ready || c.real || c.burnt || c.bike || c.isTruck || c.police) return;
    let color, tipo, az; const is = S.list.findIndex((m) => m.geo === geo);
    if (is >= 0) { tipo = c.vk ?? 'civil'; az = c.hueco ? Math.abs(Math.sin(c.x * 12.9 + c.z * 78.2) * 437.5) % 1 : Math.random(); color = CHAPAS[Math.floor((az * 97.31 % 1) * CHAPAS.length)]; }
    else if (cg && /^#[0-9a-f]{3,6}$/i.test(cg[0]) && REPARTO[cg[1]]) { color = c.col && c.mine ? c.col : cg[0]; if (!c.nxQ) { const v = g.CARSHOP.find((q) => q.color === cg[0] && q.v === cg[1]); if (v?.nx) c.nxQ = [v.nx, color]; } tipo = cg[1]; az = Math.abs(Math.sin(parseInt(cg[0].slice(1), 16) * .37 + tipo.length)) * 97 % 1; }
    else return;
    let n = c.nxQ?.[0] ?? elige(tipo, az); if (c.nxQ) color = c.nxQ[1]; if (!M[n]) { if (cola.length || pidiendo) return; n = Object.keys(M)[0]; if (!n) return; }
    const e = M[n], mat = material(e, color, false), F = c.nxF = { n, e, geo0: geo, mat0: me.material, mat, vid: null, look: [n, color], col: c.col, giro: 0, luz: 0, pue: 0, nivel: '' };
    me.material = mat; me.geometry = e.geos.lejos; vivos.set(c, F);
    for (const o of me.children) if (o.geometry?.parameters?.width === .52) { const k = o.position.z > 0 ? 1 : 0; o.position.z = e.placa[k]; }
    const m = c.mods?.nx ?? (c.ownId && g.S.cars[c.ownId]?.mods?.nx); if (m) monta(c, m);
  }
  function suelta(c) { const F = c.nxF; if (!F) return; if (F.kit) c.mesh.remove(F.kit); if (F.vid) { c.mesh.remove(F.vid); quitaMat(F.vid.material); } quitaMat(F.mat); vivos.delete(c); c.nxF = null; }

  function anima(c, F, cam, dt, noche, bollo) {
    const me = c.mesh, u = F.mat.userData.u, d = me.visible ? L.copy(me.position).distanceTo(cam.position) : 1e9; if (d > 260) return;
    const q = tactil ? (d < 32 ? 'medio' : 'lejos') : op.nivel === 'alto' ? (d < 26 ? 'cerca' : d < 75 ? 'medio' : 'lejos') : d < 13 ? 'cerca' : d < 45 ? 'medio' : 'lejos';
    if (!bollo && F.nivel !== q) { F.nivel = q; me.geometry = F.e.geos[q]; }
    const cerca = me.geometry === F.e.geos.cerca || (bollo && F.nivel === 'cerca');
    if (cerca && !F.vid) { F.vid = new T.Mesh(F.e.geos.cristal, material(F.e, F.look[1], true)); F.vid.material.userData.u.nxMov = u.nxMov; F.vid.material.userData.u.nxLuz = u.nxLuz; F.vid.material.userData.u.nxRu = u.nxRu; F.vid.material.opacity = F.tinte ?? .5; F.vid.renderOrder = 2; me.add(F.vid); }
    if (F.vid) F.vid.visible = cerca;
    if (c.col !== F.col) { F.col = c.col; if (/^#/.test(c.col || '')) { F.look[1] = c.col; u.nxPint.value.set(c.col); } }
    const fw = c.vx === undefined ? 0 : c.vx * Math.sin(c.yaw) + c.vz * Math.cos(c.yaw), mio = c === g.player.car;
    F.giro = (F.giro + fw * dt / .3) % PI2; let vol = c.steer || 0; if (c.mode === 'road' && dt) { const w = Math.atan2(Math.sin(c.yaw - (F.yaw ?? c.yaw)), Math.cos(c.yaw - (F.yaw ?? c.yaw))) / dt; F.yaw = c.yaw; F.vol = (F.vol ?? 0) + (Math.max(-.5, Math.min(.5, Math.atan(w * 2.6 / Math.max(2, Math.abs(fw))))) - (F.vol ?? 0)) * Math.min(1, dt * 6); vol = F.vol; }
    F.freno = Math.max(0, (F.freno ?? 0) - dt * 4); if (dt && (F.fw ?? 0) - Math.abs(fw) > 3 * dt) F.freno = 1; F.fw = Math.abs(fw); if (mio && (g.inp.y < 0 && fw > .5 || g.inp.hand)) F.freno = 1;
    const anda = c.mode && c.mode !== 'parked' && c.hp > 0, f = anda ? noche : 0; u.nxMov.value.set(F.giro, vol, F.pue, 0); u.nxLuz.value.set(anda ? .12 + 2.6 * f : 0, (anda ? .5 * f : 0) + (anda ? 1.6 * Math.min(1, F.freno * 1.5) : 0), 1);
  }

  // ---- gente dentro: el protagonista en su coche y los conductores que se ven de cerca ----
  const RES = { ace: [.36, .27, -.18], furgon: [.45, .75, .95], lct: [.5, .98, 1.75] };
  function sienta(p, c) {
    const e = c.nxF.e, z = RES[c.nxF.n]?.[2] ?? (e.puerta ? e.puerta[1] - .95 : -.25), x = RES[c.nxF.n]?.[0] ?? e.ancho * .205, y = RES[c.nxF.n]?.[1] ?? Math.max(-.02, e.alto - 1.27);
    if (p.parent !== c.mesh) c.mesh.add(p); c.mesh.userData.conGente = true; p.position.set(x, y, z); p.rotation.set(0, 0, 0); p.scale.setScalar(.94); p.userData.seatHip = .34; p.userData.pose = 'Drive'; p.visible = true;
  }
  const persona = (l) => { const p = g.personMesh(l[0], l[1], l[2], l[3], { ...(l[4] || {}) }); p.userData.pose = 'Drive'; return p; };
  function dentro(cam) {
    const pc = g.player.car, hay = pc?.nxF && !tactil && pc.nxF.vid?.visible;
    if (hay && op.vecinos) { if (!yo) { yo = persona(g.player.g.userData.look); yo.userData.heroe = true; } sienta(yo, pc); } else if (yo) yo.visible = false;
    if (tactil) return;
    const L2 = []; for (const [c, F] of vivos) if (c !== pc && c.driver && c.mode !== 'parked' && F.vid?.visible && F.nivel === 'cerca') L2.push(c); L2.sort((a, b) => Math.hypot(a.x - cam.position.x, a.z - cam.position.z) - Math.hypot(b.x - cam.position.x, b.z - cam.position.z)); L2.length = Math.min(3, L2.length);
    for (const o of otros) if (!L2.includes(o.c)) { o.c = null; o.p.visible = false; }
    for (const c of L2) { let o = otros.find((x) => x.c === c); if (!o) { o = otros.find((x) => !x.c); if (!o) { const i = otros.length; otros.push(o = { p: persona([['#3a4a63', '#e0ac83', '#26303f', '#2b1d14'], ['#7a2f2a', '#c68a5e', '#2c3e50', '#111111'], ['#c9c4b4', '#f1c9a5', '#3b3f45', '#8a6a4a', { mujer: true }]][i % 3]) }); } o.c = c; } sienta(o.p, c); }
  }

  // ---- subir y bajar ----
  const alMundo = (c, x, z) => { const s = Math.sin(c.yaw), k = Math.cos(c.yaw); return [c.x + x * k + z * s, c.z - x * s + z * k]; };
  function sube(c, fin) {
    if (!op.flota || sub || !c.nxF || !g.player.g.visible || c.bike || c.isTruck) return false;
    const p = g.player, F = c.nxF, e = F.e, sit = F.n === 'lct' || F.n === 'furgon' ? 1 : e.puerta ? e.puerta[1] - .75 : -.1, s = Math.sin(c.yaw), k = Math.cos(c.yaw), dx = p.x - c.x, dz = p.z - c.z, lx = dx * k - dz * s, lz = dx * s + dz * k, ax = e.ancho / 2 + .5, R = [];
    if (lx < ax * .75) { const fz = (lz > 0 ? 1 : -1) * (e.largo / 2 + .55); if (lx < 0 && Math.abs(lz) < e.largo / 2) R.push([-ax, fz]); R.push([ax, fz]); } // está al otro lado: rodea el coche
    R.push([ax, sit]);
    sub = { c, fin, R, i: 0, t: 0, fase: 'va', sit, robado: false, ax, tope: 0 }; c.vx = c.vz = 0; if (c.mode !== 'parked') c.mode = 'parked'; p.ocupado = true; p.vx = p.vz = 0; return true;
  }
  function corta(hecho) { const p = g.player; p.ocupado = false; p.dz = 0; p.g.userData.accion = null; if (sub && !hecho) sub.c.nxF && (sub.cerrar = 0); sub = null; }
  function pasoSubir(dt) {
    const p = g.player, a = sub, c = a.c, F = c.nxF; a.t += dt; a.tope += dt;
    if (!F || !g.cars.includes(c) || g.S.over > 0 || g.S.hp <= 0 || p.car || a.tope > 7) return corta(false);
    const mira = (yaw, v) => { p.yaw += Math.atan2(Math.sin(yaw - p.yaw), Math.cos(yaw - p.yaw)) * Math.min(1, dt * v); }, acc = (n, v, x) => { const u = p.g.userData; if (u.accion?.n !== n) u.accion = { n, v, t: 0, queda: true, ...x }; };
    if (a.fase === 'va') {
      const [tx, tz] = alMundo(c, ...a.R[a.i]), dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), v = 4.4 * dt;
      if (d > v) { p.x += dx / d * v; p.z += dz / d * v; mira(Math.atan2(dx, dz), 14); acc('Jog', 1.45, { bucle: true }); } else { p.x = tx; p.z = tz; if (++a.i >= a.R.length) { a.fase = 'abre'; a.t = 0; } }
    } else if (a.fase === 'abre') {
      mira(c.yaw - Math.PI / 2, 14); acc('Interactuar', 2.2, { t: .35 }); F.pue = Math.min(1, Math.max(0, (a.t - .16) / .3)) * 1.1; if (a.t > .3 && !a.son) { a.son = 1; g.uiSnd('door'); }
      if (a.t > .5) { if (c.driver && !a.robado) { a.robado = true; const q = g.echar(c), [x, z] = alMundo(c, a.ax + 1.1, a.sit - .5); q.x = x; q.z = z; const s = Math.cos(c.yaw), k = -Math.sin(c.yaw); g.knock(q, { vx: s * 5, vz: k * 5 }, 5); c.driver = false; g.hint(['«¡Eh, eh! ¡Mi coche!»', '«¡Pero tío, que lo estoy pagando!»', '«¡Socorro! ¡Que me roban!»'][Math.random() * 3 | 0], 2); a.espera = .45; } if (a.t > .5 + (a.espera ?? 0)) { a.fase = 'entra'; a.t = 0; a.de = [p.x, p.z]; } }
    } else if (a.fase === 'entra') {
      const k = Math.min(1, a.t / .55), e = k * k * (3 - 2 * k), [x, z] = alMundo(c, F.e.ancho * .21, a.sit - .15); p.x = a.de[0] + (x - a.de[0]) * e; p.z = a.de[1] + (z - a.de[1]) * e; p.dz = -.12 * e; mira(c.yaw, 12); acc('Sentarse', 2.3); if (k === 1) { a.fase = 'cierra'; a.t = 0; }
    } else { F.pue = Math.max(0, 1.1 - a.t / .2 * 1.1); p.yaw = c.yaw; if (a.t > .2) { F.pue = 0; g.uiSnd('door'); const { fin, robado } = a; corta(true); fin(robado); } }
  }
  return {
    M, sube, monta, NOMBRE,
    /** Saca un coche concreto al lado del jugador y lo sube. */
    saca(n, color) { if (!M[n]) return null; const p = g.player, r = g.nearSeg(p.x, p.z, 60), c = g.makeCar('civil', color); c.nxQ = [n, color]; const sp = g.CARSHOP.find((q) => q.nx === n); if (sp) { c.acc = sp.acc; c.max = sp.max; } if (r) { c.x = r.s.ax + r.s.dx * r.t; c.z = r.s.az + r.s.dz * r.t; c.yaw = Math.atan2(r.s.dx, r.s.dz); } else { c.x = p.x + 3; c.z = p.z; } c.mode = 'parked'; c.secOk = true; g.placeCar(c); viste(c); if (p.car) { p.car.mode = 'parked'; p.car.driver = false; p.car = null; } g.montar(c); return c; }, get subiendo() { return !!sub; }, get n() { return { modelos: Object.keys(M).length, vestidos: vivos.size, expo: expo.size }; },
    sale(c) { if (c.nxF && op.flota) { bajando = { c, t: 0 }; g.player.g.userData.accion = { n: 'Levantarse', v: 2, t: .35 }; } },
    antes(dt, cam, noche, coches) {
      if (!op.flota) { if (vivos.size) for (const [c, F] of [...vivos]) { c.mesh.geometry = F.geo0; c.mesh.material = F.mat0; suelta(c); } return; }
      if (cola.length && pidiendo < 3) pide();
      if (sub) pasoSubir(dt);
      if (bajando) { const F = bajando.c.nxF; bajando.t += dt; const t = bajando.t; if (F) F.pue = t < .15 ? t / .15 * 1.1 : t < .5 ? 1.1 : Math.max(0, 1.1 - (t - .5) / .25 * 1.1); if (!F || t > .8) { if (F) F.pue = 0; bajando = null; } }
      for (const c of g.cars) {
        const F = c.nxF; if (!F) { viste(c); continue; }
        const bollo = coches.est.get(c)?.geo === c.mesh.geometry, mia = bollo || c.mesh.geometry.userData.nx === F.n;
        if (c.burnt) { if (!F.quemado) { F.quemado = 1; if (F.vid) F.vid.visible = false; c.mesh.geometry = F.e.geos.medio; c.mesh.material = F.mat; F.mat.userData.u.nxLuz.value.set(0, 0, .07); F.pue = 0; } continue; } // calcinado: la misma carrocería, negra
        if (!mia || c.mesh.material !== F.mat) { suelta(c); viste(c); continue; }
        anima(c, F, cam, dt, noche, bollo);
      }
      if ((lento -= dt) <= 0) {
        lento = 1.2; const S = new Set(g.cars), meshes = new Set(g.cars.map((c) => c.mesh)); for (const c of [...vivos.keys()]) if (!S.has(c) && !expo.has(c.mesh)) suelta(c);
        // los del concesionario y el garaje no son coches del juego, solo mallas
        const vistos = new Set(); for (const o of g.scene.children) if (o.isMesh && !meshes.has(o) && (expo.has(o) || o.geometry?.userData.cg || window.STREET.list.some((m) => m.geo === o.geometry))) { vistos.add(o); if (!expo.has(o)) { const c = { mesh: o, yaw: 0, hp: 100 }; viste(c); if (c.nxF) expo.set(o, c); } }
        for (const [o, c] of expo) if (!vistos.has(o)) { suelta(c); expo.delete(o); }
      }
      for (const c of expo.values()) if (c.nxF) anima(c, c.nxF, cam, dt, 0, false);
      dentro(cam);
    },
  };
}
