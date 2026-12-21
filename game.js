'use strict';
{
// =====================================================================
//  VALDEIGLESIAS WANTED · San Martín de Valdeiglesias en 3D
//  Calles, lugares y relieve reales (OpenStreetMap + EU-DEM 25 m)
// =====================================================================
const LAT0 = 40.3625, LON0 = -4.39865, KX = 84849, KZ = 111030;
const toXZ = (lat, lon) => [(lon - LON0) * KX, -(lat - LAT0) * KZ];
const $ = i => document.getElementById(i);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const wrapA = a => { while (a > Math.PI) a -= 6.283185307; while (a < -Math.PI) a += 6.283185307; return a; };
let seed = 20261219;
const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + R() * (b - a);
const mr = (a, b) => a + Math.random() * (b - a);
const pickR = a => a[Math.floor(R() * a.length)];
const pickM = a => a[Math.floor(Math.random() * a.length)];
const TOUCH = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
if (TOUCH) document.body.classList.add('touch');
// ayuda de controles (portada y pausa)
const KEYS_HELP = TOUCH
  ? [['Joystick izquierdo', 'andar'], ['Arrastrar a la derecha', 'mirar'], ['ENTRAR / COCHE', 'robar un coche'], ['PEGAR', 'pelear'], ['ACELERAR / FRENO', 'conducir'], ['MENÚ', 'pausa y ajustes']]
  : [['WASD', 'moverse y conducir'], ['Ratón', 'mirar (haz clic en el juego)'], ['Shift', 'correr'], ['E', 'entrar / salir del coche'], ['Clic · Espacio', 'pegar'], ['Espacio', 'freno de mano'], ['Q · Tab', 'rueda de armas'], ['1-4 · R', 'cambiar de arma'], ['H · N', 'claxon · radio'], ['M · J', 'mapa · misiones'], ['I · P', 'inventario · móvil'], ['C', 'cámara'], ['Esc', 'pausa y menú']];
function keysHelpHTML() { return KEYS_HELP.map(([k, v]) => `<span class="kh"><kbd>${k}</kbd>${v}</span>`).join(''); }
$('keys').innerHTML = keysHelpHTML();

let STAMP = 1;
class Grid {
  constructor(cs) { this.cs = cs; this.m = new Map(); }
  add(x0, z0, x1, z1, v) {
    const c = this.cs;
    for (let i = Math.floor(x0 / c); i <= Math.floor(x1 / c); i++)
      for (let j = Math.floor(z0 / c); j <= Math.floor(z1 / c); j++) {
        const k = i * 65536 + j; let a = this.m.get(k); if (!a) this.m.set(k, a = []); a.push(v);
      }
  }
  each(x0, z0, x1, z1, cb) {
    const c = this.cs, s = ++STAMP;
    for (let i = Math.floor(x0 / c); i <= Math.floor(x1 / c); i++)
      for (let j = Math.floor(z0 / c); j <= Math.floor(z1 / c); j++) {
        const a = this.m.get(i * 65536 + j); if (!a) continue;
        for (const v of a) if (v._s !== s) { v._s = s; cb(v); }
      }
  }
}

// ---------- geometría con color por vértice y UV ----------
class GB {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.ch = []; }
  // uvs: array, 'auto' (proyección en mundo) o null
  face(vs, col, uvs, ref, us = 3) {
    let [a, b, c] = vs;
    let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
    let ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    let nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (ref) {
      let mx = 0, my = 0, mz = 0;
      for (const v of vs) { mx += v[0]; my += v[1]; mz += v[2]; }
      mx /= vs.length; my /= vs.length; mz /= vs.length;
      if (nx * (mx - ref[0]) + ny * (my - ref[1]) + nz * (mz - ref[2]) < 0) {
        vs = vs.slice().reverse(); if (Array.isArray(uvs)) uvs = uvs.slice().reverse(); nx = -nx; ny = -ny; nz = -nz;
      }
    }
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const idx = vs.length === 4 ? [0, 1, 2, 0, 2, 3] : vs.length === 3 ? [0, 1, 2] : null;
    const ids = idx || (() => { const r = []; for (let i = 1; i < vs.length - 1; i++) r.push(0, i, i + 1); return r; })();
    const hl = Math.hypot(nx, nz) || 1; if (this.us) us = this.us;
    for (const i of ids) {
      const v = vs[i]; this.p.push(v[0], v[1], v[2]); this.n.push(nx, ny, nz);
      this.c.push(col.r, col.g, col.b);
      if (uvs === 'auto') {
        if (Math.abs(ny) > .7) this.u.push(v[0] / us, v[2] / us);
        else this.u.push((v[0] * -nz / hl + v[2] * nx / hl) / us, v[1] / us);
      } else { const uv = uvs ? uvs[i] : [0.02, 0.02]; this.u.push(uv[0], uv[1]); }
    }
    if (this.p.length > 9000) this.chunk();
  }
  box(cx, y0, cz, hw, h, hd, c, s, col, top = col, uv = null) {
    const P = (lx, y, lz) => [cx + lx * c - lz * s, y, cz + lx * s + lz * c];
    const ref = [cx, y0 + h / 2, cz], y1 = y0 + h;
    const cs = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
    for (let i = 0; i < 4; i++) {
      const [ax, az] = cs[i], [bx, bz] = cs[(i + 1) % 4];
      this.face([P(ax, y0, az), P(bx, y0, bz), P(bx, y1, bz), P(ax, y1, az)], col, uv, ref);
    }
    this.face(cs.map(([x, z]) => P(x, y1, z)), top, uv, [cx, y0, cz]);
  }
  get empty() { return this.p.length === 0 && !this.ch.length; }
  // con material (el pueblo, los interiores) sale comprimido y vacía el GB; sin material, en bruto, para poder seguir juntando piezas
  mesh(mat) {
    if (this.ch.length || (mat && this.p.length > 900)) return new THREE.Mesh(this.pack(), mat);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.computeBoundingSphere();
    return new THREE.Mesh(g, mat);
  }
  // Misma malla en la mitad de memoria (en el iPhone, Safari cierra la página si se pasa): los vértices repetidos de cada cara
  // se comparten con un índice, las normales van en 8 bits y los colores en 16 (los que pasan de 1 no caben y se quedan como estaban).
  // Se comprime por trozos según se construye: las listas normales de todo el pueblo a la vez pasaban de 1 GB al cargar.
  chunk() {
    const { p, n, c, u } = this, N = p.length / 3, idx = new Uint16Array(N), src = new Uint16Array(N); let k = 0;
    for (let i = 0; i < N; i++) {
      let j = k - 1; const end = Math.max(0, k - 8), i3 = i * 3, i2 = i * 2;
      for (; j >= end; j--) { const s = src[j], s3 = s * 3; if (p[s3] === p[i3] && p[s3 + 1] === p[i3 + 1] && p[s3 + 2] === p[i3 + 2] && u[s * 2] === u[i2] && u[s * 2 + 1] === u[i2 + 1] && n[s3] === n[i3] && n[s3 + 1] === n[i3 + 1] && n[s3 + 2] === n[i3 + 2] && c[s3] === c[i3] && c[s3 + 1] === c[i3 + 1] && c[s3 + 2] === c[i3 + 2]) break; }
      if (j < end) { j = k++; src[j] = i; }
      idx[i] = j;
    }
    const P = new Float32Array(k * 3), U = new Float32Array(k * 2), Q = new Int8Array(k * 4);
    let cm = 0; for (let j = 0; j < k; j++) { const s = src[j] * 3; cm = Math.max(cm, c[s], c[s + 1], c[s + 2]); }
    const c16 = cm <= 1, C = c16 ? new Uint16Array(k * 4) : new Float32Array(k * 3), cs = c16 ? 4 : 3, ck = c16 ? 65535 : 1;
    for (let j = 0; j < k; j++) {
      const s = src[j];
      for (let a = 0; a < 3; a++) { P[j * 3 + a] = p[s * 3 + a]; Q[j * 4 + a] = Math.round(n[s * 3 + a] * 127); C[j * cs + a] = c[s * 3 + a] * ck; }
      U[j * 2] = u[s * 2]; U[j * 2 + 1] = u[s * 2 + 1];
    }
    this.ch.push({ k, c16, idx, P, U, Q, C }); this.p = []; this.n = []; this.c = []; this.u = [];
  }
  pack() {
    if (this.p.length) this.chunk();
    const L = this.ch; this.ch = []; let k = 0, N = 0, c16 = true; for (const b of L) { k += b.k; N += b.idx.length; c16 = c16 && b.c16; }
    const P = new Float32Array(k * 3), U = new Float32Array(k * 2), Q = new Int8Array(k * 4), cs = c16 ? 4 : 3, C = c16 ? new Uint16Array(k * 4) : new Float32Array(k * 3), I = k < 65535 ? new Uint16Array(N) : new Uint32Array(N);
    let v = 0, w = 0;
    for (const b of L) {
      P.set(b.P, v * 3); U.set(b.U, v * 2); Q.set(b.Q, v * 4);
      if (c16 || !b.c16) C.set(b.C, v * cs); else for (let j = 0; j < b.k; j++) for (let a = 0; a < 3; a++) C[(v + j) * 3 + a] = b.C[j * 4 + a] / 65535;
      for (let i = 0; i < b.idx.length; i++) I[w + i] = b.idx[i] + v;
      v += b.k; w += b.idx.length;
    }
    const g = new THREE.BufferGeometry(), nb = new THREE.InterleavedBuffer(Q, 4), cb = new THREE.InterleavedBuffer(C, cs);
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    // van de 4 en 4 bytes (lo pide la gráfica) pero se leen 3 valores
    g.setAttribute('normal', new THREE.InterleavedBufferAttribute(nb, 3, 0, true)); g.setAttribute('color', new THREE.InterleavedBufferAttribute(cb, 3, 0, c16));
    g.setIndex(new THREE.BufferAttribute(I, 1));
    g.computeBoundingSphere();
    // en el móvil, cuando ya está en la gráfica no hace falta otra copia (si se pierde la gráfica se recarga: ver webglcontextrestored)
    if (TOUCH) for (const a of [g.attributes.position, g.attributes.uv, nb, cb, g.index]) a.onUpload(soltar);
    return g;
  }
}
function soltar() { this.array = null; }
const col = h => new THREE.Color(h);
const tint = (c, k) => new THREE.Color(c.r * k, c.g * k, c.b * k);
const WHITE = col('#ffffff');
function merge(parts) {
  const gb = new GB();
  for (const [geo, m, color] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(m);
    const p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) { gb.p.push(p[i], p[i + 1], p[i + 2]); gb.n.push(n[i], n[i + 1], n[i + 2]); gb.c.push(color.r, color.g, color.b); gb.u.push(0, 0); }
  }
  return gb.mesh(null).geometry;
}
const M4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

// ---------- relieve real ----------
let ELEV = null;
function hgtRaw(x, z) {
  if (!ELEV) return 0;
  const { x0, z0, dx, dz, nx, nz, h, base = 0 } = ELEV;
  const fx = clamp((x - x0) / dx, 0, nx - 1.0001), fz = clamp((z - z0) / dz, 0, nz - 1.0001);
  const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
  const H = (i, j) => h[clamp(j, 0, nz - 1) * nx + clamp(i, 0, nx - 1)];
  const cr = (p0, p1, p2, p3, t) => p1 + .5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
  const row = j => cr(H(ix - 1, j), H(ix, j), H(ix + 1, j), H(ix + 2, j), tx);
  return cr(row(iz - 1), row(iz), row(iz + 1), row(iz + 2), tz) - base;
}
const hgt = (x, z) => { const b = hgtRaw(x, z); if (x < 950) return b; let t = clamp((x - 950) / 750, 0, 1); t = t * t * (3 - 2 * t); return lerp(b, extH(x, z), t); };

// ---------- lugares reales (OpenStreetMap) ----------
const POI = {
  castillo: ['Castillo de la Coracera', 40.3627772, -4.4014541, 'castle'],
  iglesia: ['Iglesia de San Martín de Tours', 40.3614441, -4.3970256, 'church'],
  ayto: ['Ayuntamiento · Plaza Real', 40.3617524, -4.3975684, 'townhall'],
  toros: ['Plaza de Toros', 40.3605194, -4.4022223, 'bullring'],
  cristo: ['Ermita del Cristo', 40.3667338, -4.3963456, 'chapel'],
  sangre: ['Ermita de la Sangre', 40.3567633, -4.3977720, 'chapel'],
  ecce: ['Ermita del Ecce Homo', 40.3605481, -4.4047071, 'chapel'],
  burger: ['Burguer El Castillo', 40.3626285, -4.4029311, 'bar'],
  piscina: ['Piscina Municipal', 40.3655403, -4.4004542, 'pool'],
  conchas: ['Hotel Rural Las Conchas', 40.3633469, -4.3950408, 'hotel'],
  supeco: ['Carrefour Market', 40.3587, -4.3922, 'super'],
  salud: ['Centro de Salud', 40.3646634, -4.4010628, 'health'],
  gc: ['Cuartel de la Guardia Civil', 40.3608404, -4.4036134, 'gc'],
  hogar: ['Hogar del Pensionista', 40.3638957, -4.4009939, 'civic'],
  bola: ['Parque de la Bola', 40.3639668, -4.4032250, 'park'],
  bola2: ['Parque de la Bola', 40.3640146, -4.4014144, 'park'],
  chopera: ['Parque Chopera', 40.3639944, -4.4069885, 'park'],
  estacion: ['Parque de La Estación', 40.3654726, -4.3969594, 'park'],
  costaneras: ['Parque de las Costaneras', 40.3608876, -4.3969884, 'park'],
  penon: ['Parque Peñón', 40.3654915, -4.3994220, 'park'],
  deportes: ['Campo de fútbol municipal', 40.3657611, -4.4014602, 'sports'],
  pabellon: ['Polideportivo · Pabellón', 40.3661751, -4.4019352, 'pabellon'],
  ies: ['IES Pedro de Tolosa', 40.3625776, -4.4050617, 'school'],
  nueva: ['CEIP Virgen de la Nueva', 40.3643109, -4.4000186, 'school'],
  tours: ['CEIP San Martín de Tours', 40.3669354, -4.4057243, 'school'],
  corredera: ['La Marquesina', 40.3611828, -4.4005860, 'plaza'],
  duena: ['Fuente de la Dueña', 40.3623973, -4.4031740, 'fountain'],
  concordia: ['Monumento a la Concordia', 40.3612838, -4.3970506, 'monument'],
  valder: ['Estatua de Andrés de Valderrábano', 40.3616714, -4.4035917, 'monument'],
  anfi: ['Anfiteatro', 40.3650025, -4.3981461, 'theatre'],
  jp2: ['Residencia Juan Pablo II', 40.3588323, -4.3877358, 'civic'],
  restours: ['Residencia San Martín de Tours', 40.3606408, -4.4055253, 'civic'],
  biblio: ['Biblioteca Municipal', 40.3637778, -4.3981231, 'small'],
  tejar: ['El Tejar', 40.3611590, -4.4033266, 'small'],
  gayola: ['A Porta Gayola', 40.3610460, -4.4027439, 'small'],
  pijama: ['El Pijama', 40.3616836, -4.4034301, 'small'],
  hacienda: ['Hacienda La Coracera', 40.3625973, -4.3991475, 'small'],
  augusto: ['Augusto', 40.3615950, -4.3982411, 'small'],
  marcus: ['Marcus Pizza', 40.3617212, -4.3962096, 'small'],
  valley: ['Pub Valleyglesias', 40.3609516, -4.4021594, 'small'],
  casapaco: ['Casa Paco', 40.3611828, -4.4005860, 'small'],
};
for (const k in POI) { const [n, la, lo, kind] = POI[k]; const [x, z] = toXZ(la, lo); POI[k] = { id: k, name: n, x, z, kind }; }
const EXCL = { castle: 32, church: 24, townhall: 15, bullring: 34, chapel: 10, super: 40, health: 19, gc: 16, pool: 24, park: 34, sports: 58, pabellon: 20, school: 30, plaza: 16, theatre: 22, civic: 18, hotel: 12, fountain: 5, monument: 4, bar: 0, small: 0 };
// centro histórico (entre el castillo y la iglesia)
const OLD = { x: (POI.castillo.x + POI.iglesia.x) / 2, z: (POI.castillo.z + POI.iglesia.z) / 2 };

// ============ escena ============
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !TOUCH, powerPreference: 'high-performance' });
const S = { inv: {}, weap: {}, ammo: 0, eq: 'puno', str: 1, sta: 1, fame: 0, quests: {}, known: {}, chap: 0, gang: 0, props: {}, cars: {}, biz: {}, name: '', job: null, jobLv: {}, jobSt: {}, endings: {}, friends: {}, tox: 0, inside: null, danceT: 0, clampP: null, money: 0, done: {}, wanted: 0, lost: 0, hp: 100, cam: 0, snd: true, mission: null, step: 0, tLeft: 0, bust: 0, over: 0, armed: false, hq: !TOUCH, wave: 0 };
try { const sv = JSON.parse(localStorage.getItem('valdeiglesias') || '{}'); S.money = sv.money || 0; S.done = sv.done || {}; if (sv.hq !== undefined) S.hq = sv.hq; for (const k of ['inv', 'weap', 'ammo', 'eq', 'str', 'sta', 'fame', 'quests', 'known', 'hair', 'chap', 'gang', 'props', 'cars', 'biz', 'name', 'job', 'jobLv', 'jobSt', 'endings', 'friends', 'ctl', 'shirt', 'pant', 'dayN', 'drive', 'stash', 'party']) if (sv[k] !== undefined) S[k] = sv[k]; } catch (e) { }
function save() { try { localStorage.setItem('valdeiglesias', JSON.stringify({ money: S.money, done: S.done, hq: S.hq, inv: S.inv, weap: S.weap, ammo: S.ammo, eq: S.eq, str: S.str, sta: S.sta, fame: S.fame, quests: S.quests, known: S.known, hair: S.hair, chap: S.chap, gang: S.gang, props: S.props, cars: S.cars, biz: S.biz, name: S.name, job: S.job, jobLv: S.jobLv, jobSt: S.jobSt, endings: S.endings, friends: S.friends, ctl: S.ctl, shirt: S.shirt, pant: S.pant, dayN: S.dayN, drive: S.drive, stash: S.stash, party: S.party })); } catch (e) { } }
window.claude?.hot?.snapshot?.(() => ({ money: S.money, done: S.done, inv: S.inv, weap: S.weap, ammo: S.ammo, quests: S.quests }));
const hotData = window.claude?.hot?.data;
if (hotData && hotData.money !== undefined) { S.money = hotData.money; S.done = hotData.done || {}; for (const k of ['inv', 'weap', 'ammo', 'quests']) if (hotData[k] !== undefined) S[k] = hotData[k]; }

// color real (sRGB) y tono de cine: los colores del juego se escriben como siempre (#hex) y Three.js los pasa a luz lineal
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .7;
// las texturas pintadas en canvas son colores sRGB (fachadas, rótulos, suelos, letreros)
{ const CT = THREE.CanvasTexture; THREE.CanvasTexture = class extends CT { constructor(...a) { super(...a); this.colorSpace = THREE.SRGBColorSpace; } }; }
renderer.shadowMap.type = THREE.PCFShadowMap; // en Three.js moderno ya sale suavizada
const scene = new THREE.Scene();
const SKY = col('#a9cbe8');
scene.background = SKY;
scene.fog = new THREE.Fog(col('#c7d9e6'), 180, 1300);
const camera = new THREE.PerspectiveCamera(62, 1, 0.3, 6000);
// Three.js moderno mide la luz en unidades físicas: ×π (LI) da la misma luz que tenía el juego con r128,
// y las luces de punto/foco usan decay 0 (caída suave hasta su alcance, como antes).
const LI = Math.PI;
const hemi = new THREE.HemisphereLight(0xdfeaff, 0x7d6a4c, 0.72 * LI); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d8, 0.85 * LI);
const SUNDIR = new THREE.Vector3(-0.55, 0.75, 0.38).normalize();
sun.shadow.camera.left = -90; sun.shadow.camera.right = 90; sun.shadow.camera.top = 90; sun.shadow.camera.bottom = -90;
sun.shadow.camera.near = 10; sun.shadow.camera.far = 500; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.4;
scene.add(sun, sun.target);
function applyQuality() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, S.hq ? (TOUCH ? 1.5 : 1.75) : 1));
  renderer.shadowMap.enabled = S.hq; sun.castShadow = S.hq;
  sun.shadow.mapSize.set(TOUCH ? 1024 : 2048, TOUCH ? 1024 : 2048);
  if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  scene.traverse(o => { if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true); } });
  scene.fog.far = S.hq ? 1500 : 950;
  if (typeof applyBump === 'function') applyBump(S.hq);
  $('mGfx').textContent = S.hq ? 'Gráficos: alto' : 'Gráficos: bajo';
  resize();
}
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = baseFov(); camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
// cielo con degradado
{
  const g = new THREE.SphereGeometry(4500, 24, 12);
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: col('#5f97d1') }, mid: { value: col('#a9cbe8') }, bot: { value: col('#e8e2cf') } },
    vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vp; void main(){ float h = vp.y; vec3 c = h > 0.0 ? mix(mid, top, smoothstep(0.0, 0.55, h)) : mix(mid, bot, smoothstep(0.0, -0.15, h)); gl_FragColor = vec4(c, 1.0); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
  });
  const sky = new THREE.Mesh(g, m); sky.renderOrder = -1; scene.add(sky); scene.userData.sky = sky;
}

// ---------- texturas ----------
function canvasTex(w, h, draw, rep = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8; t.vw = { draw, w, h }; return t; // r128: las texturas no tienen userData
}
// vuelve a dibujar una textura a más resolución (k veces) con su misma función de dibujo
function redrawTex(t, k) {
  const c = t.image, { draw, w, h } = t.vw; c.width = w * k; c.height = h * k;
  const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); draw(g, w, h); t.needsUpdate = true;
}
const noise = (g, w, h, n, a, sz = 3) => { for (let i = 0; i < n; i++) { const k = Math.random(); g.fillStyle = `rgba(${k < .5 ? '0,0,0' : '255,255,255'},${Math.random() * a})`; g.fillRect(Math.random() * w, Math.random() * h, sz, sz); } };
function stoneWall(g, w, h, base) {
  g.fillStyle = '#8b8478'; g.fillRect(0, 0, w, h);
  let y = 0;
  while (y < h) {
    const rh = 10 + Math.random() * 12; let x = -Math.random() * 20;
    while (x < w) {
      const rw = 16 + Math.random() * 26, v = Math.random() * 40 - 20;
      const c = base.map(q => clamp(q + v, 0, 255));
      g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; g.fillRect(x + 1, y + 1, rw - 2, rh - 2); x += rw;
    }
    y += rh;
  }
  noise(g, w, h, 400, .12, 2);
}
// ventana (y, alto) con contraventanas
function windowDraw(g, x, y, w, h, opt) {
  if (opt.surround) { g.fillStyle = opt.surround; g.fillRect(x - 5, y - 5, w + 10, h + 9); }
  if (opt.shutter) { g.fillStyle = opt.shutter; g.fillRect(x - 13, y, 12, h); g.fillRect(x + w + 1, y, 12, h); g.fillStyle = 'rgba(0,0,0,.25)'; for (let k = 4; k < h; k += 6) { g.fillRect(x - 13, y + k, 12, 1); g.fillRect(x + w + 1, y + k, 12, 1); } }
  g.fillStyle = opt.frame || '#efefea'; g.fillRect(x, y, w, h);
  g.fillStyle = '#26303a'; g.fillRect(x + 3, y + 3, w - 6, h - 6);
  g.fillStyle = 'rgba(160,190,215,.35)'; g.fillRect(x + 3, y + 3, (w - 6) / 2 - 1, h - 6);
  g.fillStyle = opt.frame || '#efefea'; g.fillRect(x + w / 2 - 1, y + 3, 2, h - 6);
  if (opt.reja) { g.fillStyle = '#1d1d1d'; for (let k = x + 4; k < x + w - 2; k += 6) g.fillRect(k, y, 2, h); g.fillRect(x, y + h * .3, w, 2); g.fillRect(x, y + h * .7, w, 2); }
  g.fillStyle = opt.sill || 'rgba(0,0,0,.18)'; g.fillRect(x - 4, y + h, w + 8, 4);
}
const FAC = {
  cal: { bg: g => { g.fillStyle = '#f5f2ea'; g.fillRect(0, 0, 256, 256); noise(g, 256, 256, 900, .05, 4); }, zoc: '#9e978c', shutter: ['#2f5233', '#5b3a22', '#6b6f73'], frame: '#f2f2ee' },
  ocre: { bg: g => { g.fillStyle = '#e4c591'; g.fillRect(0, 0, 256, 256); noise(g, 256, 256, 900, .06, 4); }, zoc: '#8d7a62', shutter: ['#5b3a22', '#3a2a1c'], frame: '#f4eee0', surround: '#f2ead8' },
  granito: { bg: g => stoneWall(g, 256, 256, [178, 170, 156]), zoc: null, shutter: ['#4b3322', '#2f2a26'], frame: '#d8d1c3', surround: '#cfc6b4' },
  ladrillo: { bg: g => { g.fillStyle = '#d8cbb5'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 8) for (let x = (y / 8 % 2) * 10; x < 256; x += 20) { const v = Math.random() * 30 - 15; g.fillStyle = `rgb(${165 + v},${88 + v * .6},${60 + v * .4})`; g.fillRect(x, y, 18, 6); } noise(g, 256, 256, 400, .08, 2); }, zoc: '#6f6a62', shutter: null, frame: '#cfd3d6' },
};
const facTex = {};
for (const k in FAC) {
  const F = FAC[k];
  facTex[k] = {
    up: canvasTex(256, 256, g => { F.bg(g); windowDraw(g, 92, 52, 72, 126, { shutter: F.shutter && F.shutter[0], frame: F.frame, surround: F.surround }); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 248, 256, 8); }),
    gr: canvasTex(512, 256, g => {
      F.bg(g); g.save(); g.scale(1, 1); F.bg(g); g.translate(256, 0); F.bg(g); g.restore();
      if (F.zoc) { g.fillStyle = F.zoc; g.fillRect(0, 214, 512, 42); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(0, 214, 512, 3); }
      // puerta de madera
      g.fillStyle = F.surround || '#d9d2c4'; g.fillRect(84, 34, 92, 222);
      g.fillStyle = '#5a3a22'; g.fillRect(92, 42, 76, 214);
      g.fillStyle = '#4a2f1b'; g.fillRect(96, 50, 32, 90); g.fillRect(132, 50, 32, 90); g.fillRect(96, 148, 32, 100); g.fillRect(132, 148, 32, 100);
      g.fillStyle = '#c9a54a'; g.fillRect(150, 150, 6, 6);
      // ventana con reja
      windowDraw(g, 330, 64, 92, 116, { reja: true, shutter: F.shutter && F.shutter[1 % F.shutter.length], frame: F.frame, surround: F.surround });
    }),
  };
}
// ---------- locales a pie de calle (fase 3) ----------
// Locales seguidos en una tira (cada uno 6,4 m de pared, 512 px): bar, panadería, frutería y uno cerrado «se alquila».
// Las paredes de planta baja que dan a las calles con comercio usan esta tira en vez de la puerta con reja.
const SHOPV = [
  { txt: 'BAR', sign: '#7a1f1f', ink: '#f4e3c0', awn: ['#b32222', '#f1ece0'], show: (g, x, y, w, h) => { g.fillStyle = '#6b4a2e'; g.fillRect(x, y + h * .62, w, h * .38); for (let i = 0; i < 7; i++) { g.fillStyle = ['#2e6b3a', '#8a5a20', '#d9d0b0'][i % 3]; g.fillRect(x + 14 + i * 34, y + h * .62 - 26, 9, 26); } g.fillStyle = 'rgba(255,214,140,.35)'; g.fillRect(x, y, w, h * .3); } },
  { txt: 'PANADERÍA', sign: '#c9a25a', ink: '#3a2412', show: (g, x, y, w, h) => { for (let r = 0; r < 3; r++) { g.fillStyle = '#e8e2d4'; g.fillRect(x + 6, y + 22 + r * 38, w - 12, 4); for (let i = 0; i < 9; i++) { g.fillStyle = ['#c58a3e', '#a86a2a', '#deb06a'][(i + r) % 3]; g.beginPath(); g.ellipse(x + 22 + i * 28, y + 14 + r * 38, 11, 7, 0, 0, 7); g.fill(); } } } },
  { txt: 'FRUTERÍA', sign: '#3f7a32', ink: '#f4f1e6', awn: ['#2f6b2c', '#f1ece0'], show: (g, x, y, w, h) => { for (let i = 0; i < 6; i++) { g.fillStyle = '#8a6a40'; g.fillRect(x + 6 + i * 44, y + h - 40, 38, 30); g.fillStyle = ['#d23a2a', '#f0a020', '#6aa83a', '#f2d23a', '#a8322a', '#7ab84a'][i]; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x + 14 + i * 44 + (k % 3) * 11, y + h - 40 - (k < 3 ? 0 : 7), 6, 0, 7); g.fill(); } } } },
  { txt: 'SE ALQUILA', sign: null, closed: true },
];
function shopDraw(g, x0, v) {
  g.fillStyle = '#8a8378'; g.fillRect(x0, 214, 512, 42); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(x0, 214, 512, 3); // zócalo de granito
  const wx = x0 + 24, wy = 70, ww = 278, wh = 144, dx = x0 + 322, dw = 82;
  g.fillStyle = '#2a2b2d'; g.fillRect(wx - 6, wy - 6, ww + 12, wh + 6); g.fillRect(dx - 6, wy - 6, dw + 12, wh + 6 + 42);
  if (v.closed) { // persiana metálica bajada y cartel de papel
    for (const [x, w] of [[wx, ww], [dx, dw]]) { g.fillStyle = '#9a9c9e'; g.fillRect(x, wy, w, x === dx ? wh + 42 : wh); g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = wy + 4; y < wy + wh + (x === dx ? 42 : 0); y += 7) g.fillRect(x, y, w, 2); }
    g.fillStyle = '#f2efe6'; g.fillRect(wx + 70, wy + 40, 140, 54); g.fillStyle = '#c0261e'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.fillText(v.txt, wx + 140, wy + 74);
    g.fillStyle = 'rgba(40,40,40,.5)'; g.font = 'bold 30px sans-serif'; g.fillText('~', wx + 40, wy + 120);
    return;
  }
  g.fillStyle = '#1f2830'; g.fillRect(wx, wy, ww, wh); v.show(g, wx, wy, ww, wh);
  const rf = g.createLinearGradient(wx, wy, wx + ww, wy + wh); rf.addColorStop(0, 'rgba(200,220,235,.28)'); rf.addColorStop(.45, 'rgba(200,220,235,.04)'); rf.addColorStop(1, 'rgba(200,220,235,.18)'); g.fillStyle = rf; g.fillRect(wx, wy, ww, wh);
  g.fillStyle = '#2a2b2d'; g.fillRect(wx + ww / 2 - 2, wy, 4, wh);
  g.fillStyle = '#1f2830'; g.fillRect(dx, wy, dw, wh + 42); g.fillStyle = 'rgba(200,220,235,.2)'; g.fillRect(dx, wy, dw, wh + 42); g.fillStyle = '#c9c9c9'; g.fillRect(dx + dw - 14, wy + 80, 4, 30);
  g.fillStyle = '#8d9093'; g.fillRect(wx - 6, wy - 16, ww + 12, 10); g.fillRect(dx - 6, wy - 16, dw + 12, 10); // cajón de la persiana
  if (v.awn) { for (let i = 0; i < 12; i++) { g.fillStyle = v.awn[i % 2]; g.fillRect(wx - 6 + i * (ww + 12) / 12, wy - 6, (ww + 12) / 12 + .5, 22); } g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(wx - 6, wy + 16, ww + 12, 3); }
  g.fillStyle = v.sign; g.fillRect(x0 + 18, 16, 400, 34); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x0 + 18, 47, 400, 3);
  g.fillStyle = v.ink; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.fillText(v.txt, x0 + 218, 42);
}
const SHOPN = SHOPV.length, shopTex = canvasTex(512 * SHOPN, 256, g => { for (let i = 0; i < 2 * SHOPN; i++) { g.save(); g.translate(i * 256, 0); FAC.cal.bg(g); g.restore(); } SHOPV.forEach((v, i) => shopDraw(g, i * 512, v)); });
const maskSh = canvasTex(512 * SHOPN, 256, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 512 * SHOPN, 256); SHOPV.forEach((v, i) => { if (v.closed) return; g.fillStyle = '#fff'; g.fillRect(i * 512 + 24, 70, 278, 144); g.fillStyle = '#999'; g.fillRect(i * 512 + 322, 70, 82, 186); g.fillStyle = '#3a3a3a'; g.fillRect(i * 512 + 18, 16, 400, 34); }); });
const roofTex = canvasTex(128, 128, g => {
  g.fillStyle = '#a8543a'; g.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 16) for (let y = 0; y < 128; y += 16) {
    const v = Math.random() * 40 - 20; g.fillStyle = `rgb(${172 + v},${88 + v * .6},${60 + v * .4})`; g.fillRect(x + 1, y, 14, 15);
    g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, y, 2, 16); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y + 13, 16, 3);
    if (Math.random() < .12) { g.fillStyle = 'rgba(60,70,40,.35)'; g.fillRect(x + 2, y + 2, 10, 10); }
  }
});
const asphaltTex = canvasTex(256, 256, g => { g.fillStyle = '#55565a'; g.fillRect(0, 0, 256, 256); noise(g, 256, 256, 5000, .12, 2); for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(20,20,20,.25)'; g.lineWidth = 1; g.beginPath(); let x = Math.random() * 256, y = Math.random() * 256; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += mr(-20, 20); y += mr(-20, 20); g.lineTo(x, y); } g.stroke(); } });
const walkTex = canvasTex(128, 128, g => { g.fillStyle = '#bab4a8'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(70,65,55,.35)'; g.lineWidth = 2; for (let i = 0; i <= 128; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(128, i); g.stroke(); } noise(g, 128, 128, 800, .08, 2); });
const settsTex = canvasTex(128, 128, g => { g.fillStyle = '#6e685f'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 16) for (let x = (y / 16 % 2) * 8; x < 136; x += 16) { const v = Math.random() * 40 - 20; g.fillStyle = `rgb(${150 + v},${144 + v},${134 + v})`; g.beginPath(); g.ellipse(x, y + 8, 7, 7, 0, 0, 7); g.fill(); } });
const stoneTex = canvasTex(256, 256, g => stoneWall(g, 256, 256, [186, 176, 158]));
const groundTex = canvasTex(256, 256, g => {
  g.fillStyle = '#a99b65'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3000; i++) { const k = Math.random(); g.fillStyle = k < .4 ? 'rgba(110,100,55,.3)' : k < .75 ? 'rgba(135,140,70,.28)' : 'rgba(205,185,135,.3)'; g.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 5, 2 + Math.random() * 5); }
});
groundTex.repeat.set(1, 1);
const grassTex = canvasTex(128, 128, g => { g.fillStyle = '#5f8a3a'; g.fillRect(0, 0, 128, 128); noise(g, 128, 128, 2000, .15, 2); });


// ---------- fotos de verdad (Poly Haven, CC0; ver CREDITOS.md) ----------
// Se dibujan dentro de las mismas texturas de antes: las fachadas siguen con sus ventanas, puertas y rejas.
// ---------- árboles de verdad (EZ-Tree, MIT; ver CREDITOS.md) ----------
// Cerca del jugador se ve el modelo con ramas y hojas; lejos se queda la copa sencilla de siempre.
const TSP = [];
const ARB = { ready: false, kinds: {}, low: null, cap: 700 };
const ARB_OF = ['roble', 'roble', 'pino', 'roble', 'fresno']; // encina, parque alto, pino piñonero, parque, avenida
function arbLoad(crowns, pines, trunks) {
  if (!THREE.GLTFLoader) return;
  const L = new THREE.GLTFLoader(), names = ['roble', 'fresno', 'pino'];
  Promise.all(names.map(n => new Promise(ok => L.load('arboles/' + n + '.glb', g => ok([n, g]), undefined, () => ok([n, null]))))).then(rs => {
    for (const [n, g] of rs) {
      if (!g) continue;
      const box = new THREE.Box3().setFromObject(g.scene), parts = [];
      g.scene.updateMatrixWorld(true);
      g.scene.traverse(o => {
        if (!o.isMesh) return;
        const m0 = o.material; if (m0.map) m0.map.colorSpace = THREE.SRGBColorSpace;
        const leaf = m0.alphaTest > 0 || m0.transparent;
        const mt = new THREE.MeshLambertMaterial({ map: m0.map, alphaTest: leaf ? .5 : 0, side: leaf ? THREE.DoubleSide : THREE.FrontSide, color: leaf ? 0xd8e6c0 : 0xffffff });
        const geo = o.geometry.clone(); geo.applyMatrix4(o.matrixWorld);
        const im = new THREE.InstancedMesh(geo, mt, ARB.cap); im.count = 0; im.castShadow = true; im.frustumCulled = false; scene.add(im); parts.push(im);
      });
      ARB.kinds[n] = { parts, h: box.max.y - box.min.y, y0: box.min.y, n: 0 };
    }
    ARB.low = { crowns, pines, trunks }; ARB.ready = Object.keys(ARB.kinds).length > 0;
    if (ARB.ready) { arbUpd(); setInterval(arbUpd, 400); }
  });
}
const ARB_ZERO = new THREE.Matrix4().makeScale(0, 0, 0), arbM = new THREE.Matrix4(), arbQ = new THREE.Quaternion(), arbV = new THREE.Vector3(), arbS = new THREE.Vector3(), arbE = new THREE.Euler();
function arbUpd() {
  if (!ARB.ready || !running) return;
  const R2 = (S.hq ? (TOUCH ? 70 : 90) : (TOUCH ? 45 : 60)) ** 2, px = player.x, pz = player.z, L = ARB.low; let lowDirty = false;
  for (const n in ARB.kinds) ARB.kinds[n].n = 0;
  for (const t of TSP) {
    const K = ARB.kinds[ARB_OF[t.k]];
    const near = !!K && !S.inside && (t.x - px) ** 2 + (t.z - pz) ** 2 < R2 && K.n < ARB.cap;
    if (near !== !!t.near) { // cambiar entre copa sencilla y árbol de verdad
      if (near) { t.mt = t.mt || new THREE.Matrix4(); L.trunks.getMatrixAt(t.ti, t.mt); L.trunks.setMatrixAt(t.ti, ARB_ZERO); const C = t.ci >= 0 ? L.crowns : L.pines, j = t.ci >= 0 ? t.ci : t.pi; t.mc = t.mc || new THREE.Matrix4(); C.getMatrixAt(j, t.mc); C.setMatrixAt(j, ARB_ZERO); }
      else { L.trunks.setMatrixAt(t.ti, t.mt); if (t.ci >= 0) L.crowns.setMatrixAt(t.ci, t.mc); else L.pines.setMatrixAt(t.pi, t.mc); }
      t.near = near; lowDirty = true;
    }
    if (!near) continue;
    const k = t.h / K.h;
    arbM.compose(arbV.set(t.x, t.y - K.y0 * k - .15, t.z), arbQ.setFromEuler(arbE.set(0, t.r, 0)), arbS.set(k, k, k));
    for (const im of K.parts) im.setMatrixAt(K.n, arbM);
    K.n++;
  }
  for (const n in ARB.kinds) { const K = ARB.kinds[n]; for (const im of K.parts) { im.count = K.n; im.instanceMatrix.needsUpdate = true; } }
  if (lowDirty) for (const o of [L.trunks, L.crowns, L.pines]) o.instanceMatrix.needsUpdate = true;
}
function photoTextures() {
  const names = ['empedrado', 'revoco', 'granito', 'ladrillo', 'tejado', 'asfalto', 'acera', 'tierra', 'hierba'];
  Promise.all(names.map(n => new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = 'tex/' + n + '.webp'; }))).then(ims => {
    const P = {}; names.forEach((n, i) => { if (ims[i]) P[n] = ims[i]; });
    const tile = (g, im, w, h, n) => { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) g.drawImage(im, i * w / n, j * h / n, w / n + .5, h / n + .5); };
    // fondo de fachada: la foto tiñe el color de siempre (cal, ocre) o lo sustituye (granito, ladrillo)
    const plaster = (base, k) => g => { g.fillStyle = base; g.fillRect(0, 0, 256, 256); g.globalCompositeOperation = 'overlay'; g.globalAlpha = k; g.drawImage(P.revoco, 0, 0, 256, 256); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
    if (P.revoco) { FAC.cal.bg = plaster('#f5f2ea', .75); FAC.ocre.bg = plaster('#e4c591', .8); }
    // mampostería de granito (piedras con su junta), como las casas viejas del casco
    if (P.granito) FAC.granito.bg = g => { tile(g, P.granito, 256, 256, 2); g.globalCompositeOperation = 'screen'; g.fillStyle = 'rgba(40,38,34,1)'; g.fillRect(0, 0, 256, 256); g.globalCompositeOperation = 'source-over'; };
    if (P.ladrillo) FAC.ladrillo.bg = g => tile(g, P.ladrillo, 256, 256, 2);
    for (const k in facTex) { redrawTex(facTex[k].up, 2); redrawTex(facTex[k].gr, 2); }
    redrawTex(shopTex, SHOPN > 4 ? 1 : 2); // que la tira no pase de 4096 px (móviles)
    // suelos y tejados: la foto repetida según lo que mide cada textura en el mundo
    const photo = (t, im, n, size, after) => { if (!im) return; const c = t.image; c.width = c.height = size; const g = c.getContext('2d'); tile(g, im, size, size, n); if (after) after(g, size); t.needsUpdate = true; };
    const lift = (rgba) => (g, sz) => { g.globalCompositeOperation = 'screen'; g.fillStyle = rgba; g.fillRect(0, 0, sz, sz); g.globalCompositeOperation = 'source-over'; };
    photo(asphaltTex, P.asfalto, 3, 1024);
    photo(settsTex, P.empedrado, 1, 1024);
    photo(walkTex, P.acera, 2, 1024, lift('rgba(40,38,34,1)'));
    photo(roofTex, P.tejado, 2, 1024);
    photo(grassTex, P.hierba, 2, 512);
    if (P.tierra) { const c = groundTex.image; c.width = c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#c4b68a'; g.fillRect(0, 0, 1024, 1024); g.globalAlpha = .4; tile(g, P.tierra, 1024, 1024, 4); g.globalAlpha = 1; groundTex.needsUpdate = true; } // campo: foto suave, sin manchas
  });
}
const mat = (o = {}) => new THREE.MeshLambertMaterial(Object.assign({ vertexColors: true }, o));
const matV = mat();
const matRoof = mat({ map: roofTex });
const matStone = mat({ map: stoneTex });
const matGround = mat({ map: asphaltTex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const matWalk = mat({ map: walkTex, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
const matSetts = mat({ map: settsTex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const matGrass = mat({ map: grassTex, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
const matPaint = mat({ polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
const maskUp = canvasTex(256, 256, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#fff'; g.fillRect(95, 55, 66, 120); });
const maskGr = canvasTex(512, 256, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#fff'; g.fillRect(333, 67, 86, 110); g.fillStyle = '#555'; g.fillRect(92, 42, 76, 30); });
const matFac = {}; for (const k in facTex) matFac[k] = { up: mat({ map: facTex[k].up, emissiveMap: maskUp, emissive: 0x000000 }), gr: mat({ map: facTex[k].gr, emissiveMap: maskGr, emissive: 0x000000 }) };
const matShop = mat({ map: shopTex, emissiveMap: maskSh, emissive: 0x000000 });
const matLamp = new THREE.MeshBasicMaterial({ vertexColors: true });
// relieve: cada textura se usa también como mapa de relieve (lo oscuro se hunde: juntas de piedra, adoquines, ventanas)
// solo en calidad alta; en baja se quita en applyQuality (ver BUMP)
const BUMP = [[matSetts, .035], [matWalk, .015], [matGround, .012], [matStone, .05], [matRoof, .04]];
for (const k in matFac) BUMP.push([matFac[k].up, .03], [matFac[k].gr, .03]);
BUMP.push([matShop, .015]);
function applyBump(on) { for (const [m, k] of BUMP) { m.bumpMap = on ? m.map : null; m.bumpScale = k * 40; m.needsUpdate = true; } }
// chapa de coche: brillo del sol y reflejo suave del cielo
const carEnv = canvasTex(256, 128, g => {
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#5f8fd0'); gr.addColorStop(.45, '#cfe2f4'); gr.addColorStop(.5, '#f4ead8'); gr.addColorStop(.56, '#8a7a62'); gr.addColorStop(1, '#3d3428');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 9; i++) { const x = Math.random() * 256, w = 20 + Math.random() * 50; g.fillRect(x, 52 + Math.random() * 8, w, 4 + Math.random() * 6); } // edificios y nubes en el horizonte
});
carEnv.mapping = THREE.EquirectangularReflectionMapping;
// chapa de coche con reflejos de verdad (el cielo del momento, ver BLOQUE 29): cada vértice decide qué es por su color.
// Pintura: brillante y algo metálica · cristales (gris azulado): espejo · gomas y plásticos (gris oscuro): mates.
const matCar = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .12, envMap: carEnv, envMapIntensity: 1 });
matCar.onBeforeCompile = sh => {
  sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
    vec3 cc = vColor.rgb; float mx = max(cc.r, max(cc.g, cc.b)), mn = min(cc.r, min(cc.g, cc.b)), sat = mx > 0.001 ? (mx - mn) / mx : 0.0;
    float glass = step(0.06, cc.b - cc.r) * step(sat, 0.35) * step(0.08, mx) * step(mx, 0.65);
    float rubber = (1.0 - glass) * step(sat, 0.12) * step(mx, 0.3);
    roughnessFactor = mix(mix(roughnessFactor, 0.75, rubber), 0.04, glass);`).replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
    metalnessFactor = mix(metalnessFactor, 0.0, max(glass, rubber));`);
};


function addMesh(gb, m, cast = true, recv = true) { if (gb.empty) return null; const me = gb.mesh(m); me.castShadow = cast; me.receiveShadow = recv; scene.add(me); return me; }

function textSprite(txt, size = 1, fg = '#fff', bg = 'rgba(0,0,0,.55)') {
  const fs = 44, c = document.createElement('canvas'), g = c.getContext('2d');
  g.font = `700 ${fs}px "Barlow Condensed", Arial Narrow, sans-serif`;
  const w = Math.ceil(g.measureText(txt).width) + 30; c.width = w; c.height = fs + 22;
  g.font = `700 ${fs}px "Barlow Condensed", Arial Narrow, sans-serif`;
  g.fillStyle = bg; g.fillRect(0, 0, w, c.height);
  g.fillStyle = fg; g.textBaseline = 'middle'; g.fillText(txt, 15, c.height / 2 + 2);
  const t = new THREE.CanvasTexture(c);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, fog: false }));
  s.scale.set(w / c.height * 2.2 * size, 2.2 * size, 1); return s;
}

// ============ mundo ============
const ROAD_W = { trunk: 10, primary: 9, secondary: 8, tertiary: 7.5, unclassified: 6.5, residential: 6, living_street: 5, pedestrian: 5.5, service: 4.5 };
const ROAD_V = { trunk: 17, primary: 14, secondary: 11, tertiary: 10, unclassified: 9, residential: 7.5, living_street: 5, pedestrian: 0, service: 6 };
const segs = [], segGrid = new Grid(30), nodes = [], nodeMap = new Map();
const blds = [], bGrid = new Grid(24), circs = [], cGrid = new Grid(24);
const zones = [], chunkList = [];
let mapImg, bounds = { x0: -1500, x1: 1500, z0: -1500, z1: 1500 };

function nodeId(x, z) {
  const k = Math.round(x * 2) + ',' + Math.round(z * 2);
  let id = nodeMap.get(k);
  if (id === undefined) { id = nodes.length; nodes.push({ x, z, e: [], id }); nodeMap.set(k, id); }
  return id;
}
function nearSeg(x, z, rad, filter) {
  let best = null, bd = rad, bt = 0;
  segGrid.each(x - rad, z - rad, x + rad, z + rad, s => {
    if (filter && !filter(s)) return;
    const px = x - s.ax, pz = z - s.az, t = clamp(px * s.dx + pz * s.dz, 0, s.len);
    const d = Math.hypot(px - s.dx * t, pz - s.dz * t);
    if (d < bd) { bd = d; best = s; bt = t; }
  });
  return best ? { s: best, d: bd, t: bt } : null;
}
function addBld(b) { blds.push(b); const r = Math.hypot(b.hw, b.hd); bGrid.add(b.x - r, b.z - r, b.x + r, b.z + r, b); }
function addCirc(x, z, r, top = 1e9) { const c = { x, z, r, top }; circs.push(c); cGrid.add(x - r, z - r, x + r, z + r, c); }
const projB = (b, ux, uz) => b.hw * Math.abs(b.c * ux + b.s * uz) + b.hd * Math.abs(-b.s * ux + b.c * uz);
function overlap(a, b) {
  for (const [ux, uz] of [[a.c, a.s], [-a.s, a.c], [b.c, b.s], [-b.s, b.c]])
    if (Math.abs((a.x - b.x) * ux + (a.z - b.z) * uz) > projB(a, ux, uz) + projB(b, ux, uz) - 0.15) return false;
  return true;
}
function footMinMax(x, z, hw, hd, c, s) {
  let mn = 1e9, mx = -1e9;
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) { const h = hgt(x + a * hw * c - b * hd * s, z + a * hw * s + b * hd * c); mn = Math.min(mn, h); mx = Math.max(mx, h); }
  return [mn, mx];
}

function buildWorld(data) {
  ELEV = data.elev || null;
  extRoads(data);
  // --- calles ---
  for (const [type, name, pts] of data.roads) {
    const w = ROAD_W[type] || 6;
    for (let i = 0; i + 3 < pts.length; i += 2) {
      const ax = pts[i], az = pts[i + 1], bx = pts[i + 2], bz = pts[i + 3], len = Math.hypot(bx - ax, bz - az);
      if (len < 0.3) continue;
      const s = { ax, az, bx, bz, dx: (bx - ax) / len, dz: (bz - az) / len, len, w, type, name, drive: ROAD_V[type] > 0, v: ROAD_V[type] || 8, na: nodeId(ax, az), nb: nodeId(bx, bz) };
      segs.push(s); nodes[s.na].e.push(s); nodes[s.nb].e.push(s);
      const m = w / 2 + 3;
      segGrid.add(Math.min(ax, bx) - m, Math.min(az, bz) - m, Math.max(ax, bx) + m, Math.max(az, bz) + m, s);
    }
  }
  for (const n of nodes) n.de = n.e.filter(s => s.drive);
  bounds = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 };
  for (const n of nodes) { bounds.x0 = Math.min(bounds.x0, n.x); bounds.x1 = Math.max(bounds.x1, n.x); bounds.z0 = Math.min(bounds.z0, n.z); bounds.z1 = Math.max(bounds.z1, n.z); }

  // --- terreno ---
  {
    // terreno troceado en parcelas: solo se dibuja lo que entra en cámara
    const size = 3600, segN = TOUCH ? 150 : 240, NT = 6, segT = segN / NT, tw = size / NT;
    const cA = col('#a99b65'), cB = col('#8d9455'), cC = col('#b9a476'), gMat = mat({ map: groundTex });
    const yF = (x, z) => { let y = hgt(x, z); const d = Math.hypot(x, z); if (d > 1500 && x < 1450) y = lerp(y, -120, clamp((d - 1500) / 300, 0, 1)); return y; };
    for (let ti = 0; ti < NT; ti++) for (let tj = 0; tj < NT; tj++) {
      const cx = -size / 2 + (ti + .5) * tw, cz = -size / 2 + (tj + .5) * tw;
      const g = new THREE.PlaneGeometry(tw, tw, segT, segT); g.rotateX(-Math.PI / 2); g.translate(cx, 0, cz);
      const p = g.attributes.position, uv = g.attributes.uv, cl = [], nr = g.attributes.normal, e = 2;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), y = yF(x, z); p.setY(i, y); uv.setXY(i, x / 9, z / 9);
        const nx = yF(x - e, z) - yF(x + e, z), nz = yF(x, z - e) - yF(x, z + e), nl = Math.hypot(nx, 2 * e, nz); nr.setXYZ(i, nx / nl, 2 * e / nl, nz / nl);
        const n = Math.sin(x * .013) * Math.cos(z * .011) + Math.sin(x * .031 + z * .02) * .5;
        const c = n > .4 ? cB : n < -.6 ? cC : cA; cl.push(c.r, c.g, c.b);
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.computeBoundingSphere();
      const ground = new THREE.Mesh(g, gMat); ground.receiveShadow = true; scene.add(ground); TERR.push(ground);
    }
    // terreno hacia Pelayos y el pantano
    { const eMat = new THREE.MeshLambertMaterial({ map: groundTex, color: 0xd8d0b0 }), NX = 3, NZ = 4, sx = (TOUCH ? 90 : 150) / NX, sz = (TOUCH ? 110 : 180) / NZ;
      for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const eg = new THREE.PlaneGeometry(3600 / NX, 4400 / NZ, sx, sz); eg.rotateX(-Math.PI / 2); eg.translate(1700 + (i + .5) * 3600 / NX, 0, -2200 + (j + .5) * 4400 / NZ);
        const ep = eg.attributes.position, eu = eg.attributes.uv; for (let k = 0; k < ep.count; k++) { const x = ep.getX(k), z = ep.getZ(k); ep.setY(k, hgt(x, z) - (x < 1720 ? .3 : 0)); eu.setXY(k, x / 9, z / 9); }
        eg.computeVertexNormals(); eg.computeBoundingSphere(); const em = new THREE.Mesh(eg, eMat); em.receiveShadow = true; scene.add(em); } }
    const far = new THREE.Mesh(new THREE.RingGeometry(1700, 9000, 40, 1), new THREE.MeshLambertMaterial({ color: 0x8f8a60 }));
    far.rotation.x = -Math.PI / 2; far.position.y = -125; scene.add(far);
  }
  // sierras de alrededor (Gredos al oeste, más alta)
  {
    const MG = new GB();
    for (let i = 0; i < 54; i++) {
      const a = i / 54 * 6.2832 + rr(-.05, .05), d = rr(2800, 4000), x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (Math.cos(a) > .25) continue;
      const west = Math.cos(a) < -.3, r = rr(400, 850), h = rr(180, 420) * (west ? 2.1 : 1);
      const cc = tint(col(R() < .5 ? '#6b7a5e' : '#7b8467'), rr(.85, 1.08));
      const n = 8;
      for (let j = 0; j < n; j++) {
        const a0 = j / n * 6.2832, a1 = (j + 1) / n * 6.2832;
        MG.face([[x, h, z], [x + Math.cos(a0) * r, -60, z + Math.sin(a0) * r], [x + Math.cos(a1) * r, -60, z + Math.sin(a1) * r]], cc, null, [x, -200, z]);
      }
      if (west) { const sc = col('#eef2f4'); for (let j = 0; j < n; j++) { const a0 = j / n * 6.2832, a1 = (j + 1) / n * 6.2832, k = .22; MG.face([[x, h + 2, z], [x + Math.cos(a0) * r * k, h - (h + 60) * k + 2, z + Math.sin(a0) * r * k], [x + Math.cos(a1) * r * k, h - (h + 60) * k + 2, z + Math.sin(a1) * r * k]], sc, null, [x, -200, z]); } }
    }
    const m = MG.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, fog: false })); scene.add(m);
  }

  // --- calles siguiendo el terreno ---
  const GA = new GB(), GW = new GB(), GP = new GB(), GL = new GB(); GA.us = 7; GW.us = 2.4; GP.us = 1.8;
  const C_LINE = col('#f4f4ea'), C_Y = col('#e9c43b');
  const strip = (g, s, hw, off, cl, t0 = 0, t1 = s.len, step = 5, lat = 0) => {
    const nx = -s.dz, nz = s.dx, n = Math.max(1, Math.ceil((t1 - t0) / step));
    for (let i = 0; i < n; i++) {
      const ta = t0 + (t1 - t0) * i / n, tb = t0 + (t1 - t0) * (i + 1) / n;
      const P = (t, l) => { const x = s.ax + s.dx * t + nx * l, z = s.az + s.dz * t + nz * l; return [x, hgt(x, z) + off, z]; };
      const q = [P(ta, lat + hw), P(tb, lat + hw), P(tb, lat - hw), P(ta, lat - hw)];
      g.face(q, cl, 'auto', [q[0][0], q[0][1] - 50, q[0][2]], 4);
    }
  };
  const fan = (g, x, z, r, off, cl, n = 12) => {
    for (let i = 0; i < n; i++) {
      const a0 = i / n * 6.2832, a1 = (i + 1) / n * 6.2832;
      const P = (rr2, a) => { const px = x + Math.cos(a) * rr2, pz = z + Math.sin(a) * rr2; return [px, hgt(px, pz) + off, pz]; };
      g.face([P(0, 0), P(r, a0), P(r, a1)], cl, 'auto', [x, hgt(x, z) - 50, z], 4);
    }
  };
  for (const s of segs) {
    const ped = s.type === 'pedestrian' || s.type === 'living_street';
    const nearOld = Math.hypot(s.ax - OLD.x, s.az - OLD.z) < 330;
    if (!ped) strip(GW, s, s.w / 2 + 1.8, .22, WHITE);
    strip(ped || (nearOld && s.type === 'residential' && s.w <= 6) ? GP : GA, s, s.w / 2, .3, WHITE);
    if (/trunk|primary|secondary/.test(s.type)) for (let t = 3; t < s.len - 3; t += 8) strip(GL, s, .09, .34, s.type === 'primary' ? C_LINE : C_LINE, t, Math.min(t + 4, s.len), 4);
    if (/trunk|primary/.test(s.type)) { strip(GL, s, .08, .34, C_LINE, 0, s.len, 6, s.w / 2 - .4); strip(GL, s, .08, .34, C_LINE, 0, s.len, 6, -s.w / 2 + .4); }
  }
  for (const n of nodes) {
    let w = 0, ped = true; for (const s of n.e) { w = Math.max(w, s.w); if (s.type !== 'pedestrian' && s.type !== 'living_street') ped = false; }
    const nearOld = Math.hypot(n.x - OLD.x, n.z - OLD.z) < 330;
    if (!ped) fan(GW, n.x, n.z, w / 2 + 1.8, .22, WHITE);
    fan(ped || (nearOld && w <= 6) ? GP : GA, n.x, n.z, w / 2, .3, WHITE);
  }
  // pasos de cebra en el centro
  for (const n of nodes) {
    if (n.de.length < 3 || Math.hypot(n.x - OLD.x, n.z - OLD.z) > 600) continue;
    for (const s of n.de) {
      if (s.len < 20 || s.w < 6) continue;
      const fromA = s.na === n.id, t0 = fromA ? s.w / 2 + 2 : s.len - s.w / 2 - 4;
      for (let l = -s.w / 2 + .6; l < s.w / 2 - .4; l += 1) strip(GL, s, .25, .35, C_LINE, t0, t0 + 2, 2, l);
    }
  }
  addMesh(GW, matWalk, false); addMesh(GA, matGround, false); addMesh(GP, matSetts, false); addMesh(GL, matPaint, false);

  // --- zonas especiales ---
  const GG = new GB(), GZ = new GB(), GSa = new GB(); GZ.us = 1.8; GG.us = 3;
  const patch = (g, x, z, r, off, cl, n = 18) => { for (let k = 0; k < 3; k++) { const r0 = r * k / 3, r1 = r * (k + 1) / 3; for (let i = 0; i < n; i++) { const a0 = i / n * 6.2832, a1 = (i + 1) / n * 6.2832; const P = (q, a) => { const px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q; return [px, hgt(px, pz) + off, pz]; }; const v = k === 0 ? [P(0, 0), P(r1, a0), P(r1, a1)] : [P(r0, a0), P(r1, a0), P(r1, a1), P(r0, a1)]; g.face(v, cl, 'auto', [x, hgt(x, z) - 60, z], 4); } } };
  const rectP = (g, x, z, hw, hd, ang, off, cl, n = 6) => { const c = Math.cos(ang), s = Math.sin(ang); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const P = (a, b) => { const lx = -hw + 2 * hw * a / n, lz = -hd + 2 * hd * b / n, px = x + lx * c - lz * s, pz = z + lx * s + lz * c; return [px, hgt(px, pz) + off, pz]; }; g.face([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], cl, 'auto', [x, hgt(x, z) - 60, z], 4); } };
  for (const k in POI) {
    const p = POI[k], r = EXCL[p.kind] || 0;
    if (r) zones.push({ x: p.x, z: p.z, r });
    if (p.kind === 'park') patch(GG, p.x, p.z, 30, .12, WHITE);
    if (p.kind === 'plaza') patch(GZ, p.x, p.z, 16, .33, WHITE);
    if (p.kind === 'school') rectP(GSa, p.x, p.z, 26, 18, 0, .12, col('#d9b77d'));
    if (p.kind === 'pool') { rectP(GZ, p.x, p.z, 22, 14, 0, .2, WHITE); rectP(GSa, p.x, p.z, 12.5, 6, 0, .28, col('#2f9fd8'), 3); }
  }
  const plazaReal = { x: (POI.ayto.x + POI.iglesia.x) / 2, z: (POI.ayto.z + POI.iglesia.z) / 2 };
  patch(GZ, plazaReal.x, plazaReal.z, 24, .34, WHITE, 24);
  zones.push({ x: plazaReal.x, z: plazaReal.z, r: 21 });
  addMesh(GG, matGrass, false); addMesh(GZ, matSetts, false); addMesh(GSa, matPaint, false);

  // --- monumentos ---
  buildLandmarks(); buildBolaPark(); buildLake(); buildSports(); buildChurchExtras(); buildParks2();
  zones.push({ x: POI.monasterio.x, z: POI.monasterio.z, r: 30 }, { x: POI.pantano.x, z: POI.pantano.z, r: 50 });

  // --- edificios reales de OpenStreetMap (si hay) ---
  const real = [];
  if (data.buildings && !data.cat) for (const ring of data.buildings) { // con el Catastro ya no hacen falta
    const pts = []; for (let i = 0; i < ring.length; i += 2) pts.push([ring[i], ring[i + 1]]);
    if (pts.length < 3) continue;
    let cx = 0, cz = 0; for (const [x, z] of pts) { cx += x; cz += z; } cx /= pts.length; cz /= pts.length;
    let skip = false; for (const k of ['castillo', 'iglesia', 'toros', 'ayto']) if (Math.hypot(cx - POI[k].x, cz - POI[k].z) < 14) skip = true;
    if (skip) continue;
    // rectángulo orientado para choques
    let best = null;
    for (let i = 0; i < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length], l = Math.hypot(bx - ax, bz - az); if (l < .5) continue;
      const c = (bx - ax) / l, s = (bz - az) / l; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (const [x, z] of pts) { const lx = (x - cx) * c + (z - cz) * s, lz = -(x - cx) * s + (z - cz) * c; x0 = Math.min(x0, lx); x1 = Math.max(x1, lx); z0 = Math.min(z0, lz); z1 = Math.max(z1, lz); }
      const area = (x1 - x0) * (z1 - z0); if (!best || area < best.area) best = { area, c, s, x0, x1, z0, z1 };
    }
    if (!best) continue;
    const b = { x: cx + ((best.x0 + best.x1) / 2) * best.c - ((best.z0 + best.z1) / 2) * best.s, z: cz + ((best.x0 + best.x1) / 2) * best.s + ((best.z0 + best.z1) / 2) * best.c, hw: (best.x1 - best.x0) / 2, hd: (best.z1 - best.z0) / 2, c: best.c, s: best.s, real: pts };
    if (b.hw < 1 || b.hd < 1) continue;
    real.push(b);
  }

  // --- edificios generados a lo largo de las calles ---
  const okRoad = (x, z) => {
    let ok = true;
    segGrid.each(x - 8, z - 8, x + 8, z + 8, s => {
      if (!ok) return;
      const px = x - s.ax, pz = z - s.az, t = clamp(px * s.dx + pz * s.dz, 0, s.len);
      if (Math.hypot(px - s.dx * t, pz - s.dz * t) < s.w / 2 + 1.6) ok = false;
    });
    return ok;
  };
  const tryPlace = (b, checkZones = true) => {
    if (NOBUILD.some(pg => inPoly(b.x, b.z, pg))) return false;
    if (barrioKeep(b.x, b.z, Math.max(b.hw, b.hd))) return false; // El Barrio: solo las casas de verdad (las pone buildBarrio)
    if (checkZones) for (const z of zones) if (Math.hypot(b.x - z.x, b.z - z.z) < z.r + Math.max(b.hw, b.hd)) return false;
    const P = (lx, lz) => [b.x + lx * b.c - lz * b.s, b.z + lx * b.s + lz * b.c];
    for (const [lx, lz] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [-1, 0], [1, 0], [0, 0], [-.5, -1], [.5, -1], [-.5, 1], [.5, 1]]) {
      const [x, z] = P(lx * b.hw, lz * b.hd); if (!okRoad(x, z)) return false;
    }
    let ok = true; const r = Math.hypot(b.hw, b.hd);
    bGrid.each(b.x - r, b.z - r, b.x + r, b.z + r, o => { if (ok && overlap(o, b)) ok = false; });
    return ok;
  };
  const chunks = new Map();
  const getB = (x, z) => { const k = Math.floor(x / 220) + ',' + Math.floor(z / 220); let B = chunks.get(k); if (!B) { B = { wall: {}, roof: new GB(), det: new GB(), kit: new GB(), cx: (Math.floor(x / 220) + .5) * 220, cz: (Math.floor(z / 220) + .5) * 220 }; for (const f in FAC) B.wall[f] = { up: new GB(), gr: new GB() }; B.shop = new GB(); chunks.set(k, B); } return B; };
  for (const b of real) {
    if (!tryPlace(b, false)) continue;
    const d = Math.hypot(b.x - OLD.x, b.z - OLD.z);
    b.fl = d < 350 ? (R() < .6 ? 2 : 3) : R() < .6 ? 1 : 2;
    b.type = pickFac(d); addBld(b); bldGeom(b, getB(b.x, b.z));
  }
  // --- edificios del Catastro: planta y número de plantas de verdad (data.cat, en decímetros) ---
  // Lo que cae en la calzada o la acera se recorta en tiras; plazas, monumentos y El Barrio se respetan.
  const catCells = new Set(), cellK = (x, z) => Math.floor(x / 60) + ',' + Math.floor(z / 60);
  if (data.cat) {
    const clear = (x, z, m) => { let ok = true; segGrid.each(x - 9, z - 9, x + 9, z + 9, s => { if (!ok) return; const px = x - s.ax, pz = z - s.az, t = clamp(px * s.dx + pz * s.dz, 0, s.len); if (Math.hypot(px - s.dx * t, pz - s.dz * t) < s.w / 2 + m) ok = false; }); return ok; };
    const boxFree = (b) => { const P = (lx, lz) => [b.x + lx * b.c - lz * b.s, b.z + lx * b.s + lz * b.c]; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [-1, 0], [1, 0], [0, 0]]) { const [x, z] = P(u * b.hw * .97, v * b.hd * .97); if (!clear(x, z, 1.15)) return false; } return true; };
    const minRect = (pts, cx, cz) => { let best = null; for (let i = 0; i < pts.length; i++) { const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length], l = Math.hypot(bx - ax, bz - az); if (l < .5) continue; const c = (bx - ax) / l, s = (bz - az) / l; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of pts) { const lx = (x - cx) * c + (z - cz) * s, lz = -(x - cx) * s + (z - cz) * c; x0 = Math.min(x0, lx); x1 = Math.max(x1, lx); z0 = Math.min(z0, lz); z1 = Math.max(z1, lz); } const a = (x1 - x0) * (z1 - z0); if (!best || a < best.a) best = { a, c, s, x0, x1, z0, z1 }; } if (!best) return null; const mx = (best.x0 + best.x1) / 2, mz = (best.z0 + best.z1) / 2; return { x: cx + mx * best.c - mz * best.s, z: cz + mx * best.s + mz * best.c, hw: (best.x1 - best.x0) / 2, hd: (best.z1 - best.z0) / 2, c: best.c, s: best.s }; };
    // tiras de ~4 m a lo largo del lado largo: en cada una, lo que ocupa la planta de verdad
    const strips = (pts, o) => { const L = pts.map(([x, z]) => [(x - o.x) * o.c + (z - o.z) * o.s, -(x - o.x) * o.s + (z - o.z) * o.c]); const alongX = o.hw >= o.hd, half = alongX ? o.hw : o.hd, n = Math.max(1, Math.round(half * 2 / 4)), out = [];
      for (let k = 0; k < n; k++) { const a0 = -half + 2 * half * k / n, a1 = -half + 2 * half * (k + 1) / n; let lo = 1e9, hi = -1e9;
        for (const a of [a0 + .05, (a0 + a1) / 2, a1 - .05]) for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length], pa = alongX ? p[0] : p[1], qa = alongX ? q[0] : q[1]; if ((pa - a) * (qa - a) > 0 || pa === qa) continue; const t = (a - pa) / (qa - pa), b = alongX ? p[1] + (q[1] - p[1]) * t : p[0] + (q[0] - p[0]) * t; lo = Math.min(lo, b); hi = Math.max(hi, b); }
        if (hi - lo < .8) continue; const ma = (a0 + a1) / 2, mb = (lo + hi) / 2, lx = alongX ? ma : mb, lz = alongX ? mb : ma;
        out.push({ x: o.x + lx * o.c - lz * o.s, z: o.z + lx * o.s + lz * o.c, hw: alongX ? (a1 - a0) / 2 : (hi - lo) / 2, hd: alongX ? (hi - lo) / 2 : (a1 - a0) / 2, c: o.c, s: o.s }); }
      return out; };
    const corners = (b) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [b.x + u * b.hw * b.c - v * b.hd * b.s, b.z + u * b.hw * b.s + v * b.hd * b.c]);
    let nCat = 0;
    for (let ri = 0; ri < data.cat.length; ri++) {
      const row = data.cat[ri];
      const pts = []; for (let i = 1; i + 1 < row.length; i += 2) pts.push([row[i] / 10, row[i + 1] / 10]);
      if (pts.length < 3) continue;
      let area = 0, cx = 0, cz = 0; for (let i = 0; i < pts.length; i++) { const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length]; area += ax * bz - bx * az; cx += ax; cz += az; }
      area = Math.abs(area) / 2; cx /= pts.length; cz /= pts.length; if (area < 9) continue;
      catCells.add(cellK(cx, cz));
      if (NOBUILD.some(pg => inPoly(cx, cz, pg)) || barrioKeep(cx, cz, 0) || zones.some(zn => Math.hypot(cx - zn.x, cz - zn.z) < zn.r)) continue;
      const o = minRect(pts, cx, cz); if (!o || o.hw < .8 || o.hd < .8) continue;
      const d = Math.hypot(o.x - OLD.x, o.z - OLD.z), fl = clamp(row[0] || 1, 1, 6), fc = catColor(data.catCol && data.catCol[ri]), type = fc ? fc.type : pickFac(d);
      const parts = strips(pts, o), keep = parts.filter(boxFree); if (!keep.length) continue;
      const whole = keep.length === parts.length;
      if (whole && area / (4 * o.hw * o.hd) > .9) { const b = Object.assign(o, { fl, type, chalet: d > 650, tint: fc && fc.tint }); addBld(b); bldGeom(b, getB(b.x, b.z)); nCat++; continue; } // casi rectangular: tejado a dos aguas
      if (whole) { // planta irregular: paredes por el contorno real y azotea; choques con las tiras
        const b = Object.assign({}, o, { real: pts, fl, type, tint: fc && fc.tint }); bldGeom(b, getB(b.x, b.z));
        for (const st of keep) { st.fl = fl; st.type = type; st.top = b.top; st.base = b.base; st.part = true; addBld(st); } nCat++; continue;
      }
      for (const st of keep) { const b = Object.assign(st, { real: corners(st), fl, type, tint: fc && fc.tint }); addBld(b); bldGeom(b, getB(b.x, b.z)); } nCat++; // recortado por la calle
    }
    console.log('Catastro:', nCat, 'edificios');
  }
  const BTYPES = new Set(['residential', 'tertiary', 'secondary', 'primary', 'unclassified', 'living_street', 'pedestrian', 'trunk']);
  const order = segs.filter(s => BTYPES.has(s.type)).sort((a, b) => Math.hypot(a.ax - OLD.x, a.az - OLD.z) - Math.hypot(b.ax - OLD.x, b.az - OLD.z));
  for (const s of order) {
    const dc = Math.hypot((s.ax + s.bx) / 2 - OLD.x, (s.az + s.bz) / 2 - OLD.z);
    const dp = Math.hypot((s.ax + s.bx) / 2 - PEL.x, (s.az + s.bz) / 2 - PEL.z);
    const dens = Math.max(dc < 700 ? 1 : dc > 1400 ? 0 : 1 - (dc - 700) / 700, dp < 320 ? 1 - dp / 320 * .5 : 0);
    if (dens <= 0) continue;
    const core = dc < 380, mid = dc < 650 || dp < 200;
    for (const side of [1, -1]) {
      let t = rr(0, 2); const nx = -s.dz * side, nz = s.dx * side;
      while (t < s.len - 3 && blds.length < 5200) {
        const fw = core ? rr(5.5, 9.5) : mid ? rr(7, 12) : rr(9, 14);
        if (R() > dens * (core ? 1 : mid ? .92 : .7)) { t += fw + rr(2, 8); continue; }
        const dep = core ? rr(9, 15) : rr(8, 12.5);
        const set = s.w / 2 + 1.9 + (core ? 0 : mid ? rr(0, 2.5) : rr(2, 6));
        const cx = s.ax + s.dx * (t + fw / 2) + nx * (set + dep / 2), cz = s.az + s.dz * (t + fw / 2) + nz * (set + dep / 2);
        const b = { x: cx, z: cz, hw: fw / 2, hd: dep / 2, c: s.dx, s: s.dz, front: -side };
        if (catCells.has(cellK(cx, cz))) { t += fw; continue; } // ahí ya están las casas de verdad
        if (tryPlace(b)) {
          b.fl = core ? (R() < .5 ? 2 : R() < .75 ? 3 : 1) : mid ? (R() < .55 ? 2 : 1) : (R() < .75 ? 1 : 2);
          b.type = pickFac(dc); b.chalet = !mid;
          addBld(b); bldGeom(b, getB(b.x, b.z));
          t += fw + (core ? 0 : mid ? rr(0, 2) : rr(3, 10));
        } else t += 1.5;
      }
    }
  }
  buildKit(); // balcones, persianas, rejas… cuando ya están todos los edificios
  urbanGround();
  for (const B of chunks.values()) {
    const ms = [];
    for (const k in B.wall) { ms.push(addMesh(B.wall[k].up, matFac[k].up), addMesh(B.wall[k].gr, matFac[k].gr)); }
    ms.push(addMesh(B.shop, matShop));
    ms.push(addMesh(B.roof, matRoof), addMesh(B.det, matV));
    chunkList.push({ x: B.cx, z: B.cz, ms: ms.filter(Boolean), kit: addMesh(B.kit, matV) });
  }

  // --- farolas y mobiliario ---
  {
    const G = new GB(), GLm = new GB(), iron = col('#262626'), glass = col('#fff2c4');
    for (const s of segs) {
      const dc = Math.hypot(s.ax - OLD.x, s.az - OLD.z); if (dc > 750 || s.type === 'pedestrian') continue;
      for (let t = 10; t < s.len; t += 28) {
        const side = (Math.floor(t / 28) % 2) ? 1 : -1, nx = -s.dz * side, nz = s.dx * side, off = s.w / 2 + 1.2;
        const x = s.ax + s.dx * t + nx * off, z = s.az + s.dz * t + nz * off, y = hgt(x, z);
        let inB = false; bGrid.each(x - 1, z - 1, x + 1, z + 1, b => { const lx = (x - b.x) * b.c + (z - b.z) * b.s, lz = -(x - b.x) * b.s + (z - b.z) * b.c; if (Math.abs(lx) < b.hw + .3 && Math.abs(lz) < b.hd + .3) inB = true; });
        if (inB || roadHitEx(x, z, .5, s)) continue;
        G.box(x, y, z, .07, 4.2, .07, 1, 0, iron);
        G.box(x - nx * .45, y + 4.1, z - nz * .45, .05, .05, .5, -nz, nx, iron);
        GLm.box(x - nx * .85, y + 3.75, z - nz * .85, .17, .35, .17, 1, 0, glass, iron); lampPos.push([x - nx * .85, y + 3.85, z - nz * .85]);
        addCirc(x, z, .15, y + 4);
      }
    }
    addMesh(G, matV, true, false); addMesh(GLm, matLamp, false, false);
  }

  // --- vegetación y berrocales ---
  const spots = [], rocks = [], vines = [];
  const realTrees = !!(data.trees && data.trees.length);
  // el campo de fútbol (ver «polideportivo») va limpio: ni árboles ni piedras dentro ni en la banda
  const campo = (x, z) => Math.abs(x - POI.deportes.x) < 46 + 4 && Math.abs(z - POI.deportes.z) < 29 + 4;
  if (realTrees) for (let i = 0; i + 2 < data.trees.length; i += 3) { // árboles de verdad, sacados de la ortofoto
    const x = data.trees[i] / 10, z = data.trees[i + 1] / 10, r = data.trees[i + 2] / 10, d = Math.hypot(x - OLD.x, z - OLD.z);
    if (!okRoad(x, z) || campo(x, z)) continue;
    let inB = false; bGrid.each(x - .5, z - .5, x + .5, z + .5, b => { if (!inB && bInside(b, x, z)) inB = true; }); if (inB) continue;
    const n = Math.sin(x * .004 + 1) * Math.cos(z * .005) + Math.sin(x * .011 - z * .007) * .4;
    spots.push([x, z, d < 650 ? (((x * 7 + z * 3) | 0) % 3 === 0 ? 4 : 3) : n > .45 ? 2 : 0, r]);
  }
  if (!realTrees) for (const k in POI) {
    const p = POI[k]; if (p.kind !== 'park') continue;
    const n = k === 'bola2' ? 12 : 20;
    for (let i = 0; i < n; i++) { const a = rr(0, 6.28), d = k === 'bola2' ? rr(16, 29) : Math.sqrt(R()) * 28; spots.push([p.x + Math.cos(a) * d, p.z + Math.sin(a) * d, R() < .4 ? 1 : 3]); }
  }
  // árboles en avenidas
  if (!realTrees) for (const s of segs) if (/Avenida/.test(s.name || '') && s.type !== 'primary') for (let t = 6; t < s.len; t += 12) for (const side of [1, -1]) {
    const off = s.w / 2 + 1.1, x = s.ax + s.dx * t - s.dz * off * side, z = s.az + s.dz * t + s.dx * off * side;
    let inB = false; bGrid.each(x - 2, z - 2, x + 2, z + 2, () => inB = true); if (!inB) spots.push([x, z, 4]);
  }
  for (let i = 0; i < 4200; i++) {
    const a = rr(0, 6.28), d = rr(200, 1650), x = OLD.x + Math.cos(a) * d, z = OLD.z + Math.sin(a) * d;
    if (!okRoad(x, z) || campo(x, z)) continue;
    let inB = false; bGrid.each(x - 3, z - 3, x + 3, z + 3, () => inB = true); if (inB) continue;
    const n = Math.sin(x * .004 + 1) * Math.cos(z * .005) + Math.sin(x * .011 - z * .007) * .4;
    if (n > .55) { if (!realTrees) spots.push([x, z, 2]); }          // pinar
    else if (n > -.2) { if (!realTrees && R() < .35) spots.push([x, z, R() < .7 ? 0 : 2]); if (R() < .35) rocks.push([x, z]); } // encinar con berrocal
    else if (n < -.55 && d > 450) { if (R() < .5) vines.push([x, z]); }    // viñedo
    else if (R() < .25) rocks.push([x, z]);
  }
  for (let i = 0; i < 2600; i++) {
    const x = rr(1250, 4900), z = rr(-1500, 1500), dl = Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
    if (dl < 1.08 || Math.hypot(x - PEL.x, z - PEL.z) < 330 || !okRoad(x, z)) continue;
    let inB = false; bGrid.each(x - 3, z - 3, x + 3, z + 3, () => inB = true); if (inB) continue;
    spots.push([x, z, R() < .8 ? 2 : 0]); if (R() < .15) rocks.push([x, z]);
  }
  { const keep = spots.filter(([x, z, k]) => !roadHitEx(x, z, k === 2 ? 1.6 : 1.1, null)); spots.length = 0; for (const q of keep) spots.push(q); const kr = rocks.filter(([x, z]) => !roadHitEx(x, z, 1.2, null)); rocks.length = 0; for (const q of kr) rocks.push(q); }
  const N = spots.length;
  const crownG = new THREE.IcosahedronGeometry(1, 1), pineG = new THREE.SphereGeometry(1, 9, 5), trunkG = new THREE.CylinderGeometry(.16, .26, 1, 6);
  pineG.scale(1, .42, 1);
  const crowns = new THREE.InstancedMesh(crownG, new THREE.MeshLambertMaterial({ color: 0xffffff }), N);
  const pines = new THREE.InstancedMesh(pineG, new THREE.MeshLambertMaterial({ color: 0xffffff }), N);
  const trunks = new THREE.InstancedMesh(trunkG, new THREE.MeshLambertMaterial({ color: 0x5a4330 }), N);
  const m = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = (a, b, c) => new THREE.Vector3(a, b, c), E = new THREE.Euler();
  let nc = 0, np = 0;
  spots.forEach(([x, z, k, rc], i) => {
    const y = hgt(x, z);
    if (k === 2) { // pino piñonero: copa ancha y plana
      const s = rc ? clamp(rc, 2, 6) : rr(2.6, 4.2), th = rc ? clamp(rc * 1.5, 3, 8) : rr(4, 7);
      m.compose(V(x, y + th / 2, z), Q, V(1.2, th, 1.2)); trunks.setMatrixAt(i, m);
      const ry = rr(0, 3); m.compose(V(x, y + th + .5, z), Q.setFromEuler(E.set(0, ry, 0)), V(s, s, s)); pines.setMatrixAt(np, m); pines.setColorAt(np++, col('#4e6b35').multiplyScalar(rr(.8, 1.1)));
      TSP.push({ x, y, z, k, h: (th + s * .9) * 1.05, r: ry, ti: i, ci: -1, pi: np - 1 }); return;
    }
    const s = rc ? clamp(rc, 1.6, 6.5) : k === 4 ? rr(1.6, 2.2) : k === 3 ? rr(1.7, 2.5) : k === 1 ? rr(2.2, 3.2) : rr(1.8, 2.8);
    const th = k === 1 ? 3 : k === 3 || k === 4 ? 2.5 : 1.4;
    m.compose(V(x, y + th / 2, z), Q.set(0, 0, 0, 1), V(1, th, 1)); trunks.setMatrixAt(i, m);
    const ry = rr(0, 3); m.compose(V(x, y + th + s * .7, z), Q.setFromEuler(E.set(0, ry, 0)), V(s, s * (k === 1 ? 1.3 : .82), s));
    TSP.push({ x, y, z, k, h: (th + s * (k === 1 ? 2.6 : 1.7)) * 1.05, r: ry, ti: i, ci: nc, pi: -1 });
    crowns.setMatrixAt(nc, m); crowns.setColorAt(nc++, col(k === 0 ? '#5b6b3c' : k === 1 ? '#3e5b2e' : '#55753a').multiplyScalar(rr(.85, 1.1)));
    if (Math.hypot(x, z) < 1700) addCirc(x, z, .45, y + th + 2);
  });
  crowns.count = nc; pines.count = np;
  if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true; if (pines.instanceColor) pines.instanceColor.needsUpdate = true;
  for (const o of [crowns, pines, trunks]) { o.castShadow = true; scene.add(o); }
  arbLoad(crowns, pines, trunks);
  // berrocales de granito
  const rockG = new THREE.DodecahedronGeometry(1, 0);
  const rk = new THREE.InstancedMesh(rockG, new THREE.MeshLambertMaterial({ color: 0xffffff, map: stoneTex }), rocks.length * 2);
  let nr = 0;
  for (const [x, z] of rocks) {
    const y = hgt(x, z), s = rr(.8, 2.8);
    m.compose(V(x, y + s * .3, z), Q.setFromEuler(E.set(rr(0, 3), rr(0, 3), rr(0, 3))), V(s * rr(1, 1.6), s * rr(.6, 1), s)); rk.setMatrixAt(nr, m); rk.setColorAt(nr++, col('#b8b0a2').multiplyScalar(rr(.75, 1.05)));
    if (s > 1.8) { const s2 = s * .6; m.compose(V(x + s * .9, y + s2 * .3, z + rr(-1, 1)), Q.setFromEuler(E.set(rr(0, 3), rr(0, 3), 0)), V(s2, s2 * .8, s2)); rk.setMatrixAt(nr, m); rk.setColorAt(nr++, col('#aaa294')); }
    if (s > 1.5 && Math.hypot(x, z) < 1700) addCirc(x, z, s * .9, y + s);
  }
  rk.count = nr; if (rk.instanceColor) rk.instanceColor.needsUpdate = true; rk.castShadow = true; rk.receiveShadow = true; scene.add(rk);
  // viñas en hileras
  const vineG = new THREE.SphereGeometry(.55, 6, 4);
  const vn = new THREE.InstancedMesh(vineG, new THREE.MeshLambertMaterial({ color: 0x5f7b2e }), vines.length * 10);
  let nv = 0;
  for (const [x, z] of vines) for (let k = 0; k < 10; k++) { const px = x + (k - 5) * 1.6, py = hgt(px, z); m.compose(V(px, py + .5, z), Q.set(0, 0, 0, 1), V(1, .9, 1)); vn.setMatrixAt(nv++, m); }
  vn.count = nv; scene.add(vn);
  buildStreetDetails(); buildInteriors(); setupDoors(); buildChars();
  drawMapImage();
}
// color de la foto de fachada del Catastro (data.catCol, 0xRRGGBB): decide ladrillo, granito o enlucido y su tono
const FAC_BASE = { cal: '#f5f2ea', granito: '#b2aa9c', ladrillo: '#b06244' };
function catColor(v) {
  if (!v) return null;
  const c = new THREE.Color(v), hsl = {}; c.getHSL(hsl);
  const type = hsl.h < .07 && hsl.s > .35 && hsl.l < .5 ? 'ladrillo' : hsl.s < .12 && hsl.l < .55 ? 'granito' : 'cal';
  const base = new THREE.Color(FAC_BASE[type]);
  const t = type === 'cal' ? new THREE.Color(Math.min(1.1, c.r / base.r), Math.min(1.1, c.g / base.g), Math.min(1.1, c.b / base.b)) : new THREE.Color(1, 1, 1).lerp(new THREE.Color(c.r / base.r, c.g / base.g, c.b / base.b), .5);
  return { type, tint: t };
}
function pickFac(d) {
  const r = R();
  if (d < 300) return r < .35 ? 'granito' : r < .8 ? 'cal' : 'ocre';
  if (d < 650) return r < .15 ? 'granito' : r < .55 ? 'cal' : r < .8 ? 'ocre' : 'ladrillo';
  return r < .5 ? 'cal' : r < .75 ? 'ocre' : 'ladrillo';
}
// ---------- kit de fachada: lo que hace que una casa parezca de verdad ----------
// Alféizares, persianas, balcones con barandilla, aires acondicionados, rejas, cornisa y zócalo.
// Van encima de las ventanas pintadas (arriba una cada ~3,2 m por planta; abajo puerta y ventana con reja cada ~6,4 m).
const KITQ = [];
function bInside(b, x, z) {
  if (b.real) { let c = false; const P = b.real; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; }
  const lx = (x - b.x) * b.c + (z - b.z) * b.s, lz = -(x - b.x) * b.s + (z - b.z) * b.c; return Math.abs(lx) < b.hw && Math.abs(lz) < b.hd;
}
function buildKit() {
  const SILLAR = col('#aea796'), IRON = col('#26282b'), SILL = col('#ddd6c8'), ZOC = col('#8f887d'), AC = col('#e4e4df'), CAJ = col('#d8d3c8');
  const PERS = ['#d9d3c3', '#ece9e1', '#6e4c33', '#b9b2a2', '#8a6a4a'].map(col);
  const hsh = (x, z, k) => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
  let nW = 0;
  for (const [b, B, A, Bp, ground, gTop, top, uu, ug, y0] of KITQ) {
    const ex = Bp[0] - A[0], ez = Bp[2] - A[2], L = Math.hypot(ex, ez); if (L < 2.4) continue;
    const c = ex / L, s = ez / L; let nx = s, nz = -c; // normal hacia fuera
    const mx = (A[0] + Bp[0]) / 2, mz = (A[2] + Bp[2]) / 2;
    if (bInside(b, mx + nx * .3, mz + nz * .3)) { nx = -nx; nz = -nz; }
    // medianera: si justo delante hay otra casa, esta pared no se ve
    let hid = false; const qx = mx + nx * 1.6, qz = mz + nz * 1.6;
    bGrid.each(qx - .5, qz - .5, qx + .5, qz + .5, o => { if (o !== b && !hid && bInside(o, qx, qz)) hid = true; });
    if (hid) continue;
    const K = B.kit, at = (t, off) => [A[0] + ex * t + nx * off, A[2] + ez * t + nz * off];
    const box = (t, off, y, hw, h, hd, cc, ss, colr) => { const [x, z] = at(t, off); K.box(x, y, z, hw, h, hd, cc, ss, colr); };
    const along = (t, off, y, hw, h, hd, colr) => box(t, off, y, hw, h, hd, c, s, colr);   // pieza a lo largo de la pared
    const across = (t, off, y, hw, h, hd, colr) => box(t, off, y, hd, h, hw, c, s, colr);  // pieza perpendicular
    const hb = hsh(b.x, b.z, 1), gran = b.type === 'granito';
    const balc = b.fl >= 2 && hb < (b.type === 'cal' || b.type === 'ocre' ? .5 : .3);
    const pers = PERS[Math.floor(hsh(b.x, b.z, 2) * PERS.length)], persOn = !balc && hsh(b.x, b.z, 3) < .65;
    // cornisa y zócalo a lo largo de toda la pared
    along(.5, .14, top - .24, L / 2 + .12, .24, .16, gran ? col('#a9a193') : col('#ebe5d8'));
    if (!gran) along(.5, .035, y0, L / 2, ground + .85 - y0, .035, ZOC);
    // esquinas de sillería: piedras de granito alternas en las esquinas de las casas encaladas del casco
    if ((b.type === 'cal' || b.type === 'ocre') && Math.hypot(mx - OLD.x, mz - OLD.z) < 380 && hb > .55) {
      const QC = tint(SILLAR, .92 + hsh(b.x, b.z, 6) * .12);
      for (let y = ground + .85, k = 0; y < top - .4; y += .5, k++) { const w = k % 2 ? .3 : .19; along(w / L, .03, y, w, .46, .04, QC); along(1 - w / L, .03, y, w, .46, .04, QC); }
    }
    // pisos de arriba
    const nUp = Math.round((top - gTop) / 3.1);
    for (let f = 0; f < nUp; f++) for (let i = 0; i < uu; i++) {
      const t = (i + .5) / uu, yb = gTop + f * 3.1, h1 = hsh(b.x + i, b.z + f, 4); nW++;
      along(t, .1, yb + .86, .56, .07, .12, SILL);                                    // alféizar
      if (balc) {
        along(t, .34, yb + .78, .78, .12, .34, SILL);                                 // losa del balcón
        K.face([at(t - .78 / L, .68), at(t + .78 / L, .68), at(t + .78 / L, 0), at(t - .78 / L, 0)].map(([x, z]) => [x, yb + .78, z]), SILL, null, [mx, yb, mz]); // por debajo
        along(t, .66, yb + 1.78, .78, .05, .02, IRON);                                // pasamanos
        along(t, .66, yb + 1.0, .78, .04, .015, IRON);                                // barra baja
        for (const k of [-.74, -.37, 0, .37, .74]) along(t + k / L, .66, yb + .9, .014, .9, .014, IRON); // barrotes
        for (const k of [-.76, .76]) across(t + k / L, .34, yb + 1.76, .34, .04, .015, IRON);           // laterales
      } else if (persOn) {
        const dn = .25 + h1 * .9;                                                     // persiana medio bajada
        along(t, .045, yb + 2.48 - dn, .47, dn, .03, pers);
        along(t, .07, yb + 2.48, .52, .22, .07, CAJ);                                 // cajón
      }
      if (h1 > .93 && b.fl >= 2) across(t + .95 / L, .2, yb + 1.25, .17, .5, .38, AC); // aire acondicionado
    }
    // planta baja: reja 3D en la ventana pintada
    const nG = Math.floor(ug);
    for (let i = 0; i < nG; i++) {
      const t = (i + .73) / ug; if (t * L < .8 || (1 - t) * L < .8) continue;
      along(t, .1, ground + .88, .64, .07, .13, SILL);
      for (const k of [-.5, -.25, 0, .25, .5]) along(t + k / L, .09, ground + .93, .012, 1.42, .012, IRON);
      along(t, .09, ground + 1.3, .55, .03, .012, IRON); along(t, .09, ground + 1.98, .55, .03, .012, IRON);
    }
  }
  KITQ.length = 0; window.__kitWin = nW;
}
// ¿esta pared de planta baja da a una calle con comercio? (calles del centro con tiendas y alguna suelta en el casco)
const SHOP_ST = /Corredera|Plaza|Avenida de Madrid|Marquesina|Félix Rodríguez|Lorenzo Santillán|Calle Ancha|Calle Nueva|Calle de la Dueña|Calle Fuente|Calle Real/;
const SHOP_ZOC = col('#8a8378');
const shopHash = (x, z) => { const v = Math.sin(x * 91.37 + z * 47.11) * 24634.6345; return v - Math.floor(v); };
function shopWall(b, A, Bp) {
  if (b.chalet || b.fl < 2) return 0;
  const mx = (A[0] + Bp[0]) / 2, mz = (A[2] + Bp[2]) / 2, dc = Math.hypot(mx - OLD.x, mz - OLD.z); if (dc > 560) return 0;
  const ex = Bp[0] - A[0], ez = Bp[2] - A[2], L = Math.hypot(ex, ez); let nx = ez / L, nz = -ex / L;
  if (bInside(b, mx + nx * .4, mz + nz * .4)) { nx = -nx; nz = -nz; }
  const qx = mx + nx * 2.5, qz = mz + nz * 2.5; let best = null;
  segGrid.each(qx - 2, qz - 2, qx + 2, qz + 2, sg => { if (!sg.drive && sg.type !== 'pedestrian') return; if (Math.abs(sg.dx * nx + sg.dz * nz) > .45) return; const px = mx - sg.ax, pz = mz - sg.az, t = clamp(px * sg.dx + pz * sg.dz, 0, sg.len), d = Math.hypot(px - sg.dx * t, pz - sg.dz * t) - sg.w / 2; if (d < 5 && (!best || d < best.d)) best = { d, sg }; });
  if (!best) return 0;
  const h = shopHash(b.x, b.z), com = SHOP_ST.test(best.sg.name || '') || best.sg.type === 'secondary' || best.sg.type === 'tertiary' || best.sg.type === 'primary';
  if (!(com ? h < .7 : dc < 230 && h < .22)) return 0;
  return ex * nz - ez * nx > 0 ? 1 : -1; // -1: la pared va de derecha a izquierda vista desde la calle (letreros al revés)
}
// suelo entre casas: donde hay casas cerca, la tierra amarilla del campo pasa a patio de grava y huerto
const TERR = [];
function urbanGround() {
  const GRAVA = col('#9a9584'), HUERTO = col('#7c8650');
  for (const m of TERR) {
    const p = m.geometry.attributes.position, cl = m.geometry.attributes.color;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i); let dmin = 30;
      bGrid.each(x - 22, z - 22, x + 22, z + 22, b => { const d = Math.hypot(x - b.x, z - b.z) - Math.max(b.hw, b.hd); if (d < dmin) dmin = d; });
      if (dmin >= 22) continue;
      const w = clamp((22 - dmin) / 16, 0, 1) * .8, n = Math.sin(x * .05 + 2) * Math.cos(z * .043) + Math.sin(x * .11 - z * .07) * .5;
      const u = n > .35 ? HUERTO : GRAVA;
      cl.setXYZ(i, lerp(cl.getX(i), u.r, w), lerp(cl.getY(i), u.g, w), lerp(cl.getZ(i), u.b, w));
    }
    cl.needsUpdate = true;
  }
}
function bldGeom(b, B) {
  const { x, z, hw, hd, c, s } = b;
  const [mn, mx] = footMinMax(x, z, hw, hd, c, s);
  const y0 = mn - 1.2, ground = mx, h = b.fl * 3.1 + .3, top = ground + h;
  b.top = top; b.base = mn;
  const P = (lx, y, lz) => [x + lx * c - lz * s, y, z + lx * s + lz * c];
  const ref = [x, ground + h / 2, z];
  const W = B.wall[b.type], tcol = b.tint ? tint(b.tint, rr(.97, 1.03)) : tint(WHITE, rr(.9, 1.02));
  const wall = (ax, az, bx, bz) => {
    const L = Math.hypot(bx - ax, bz - az), uu = Math.max(1, Math.round(L / 3.2)), ug = Math.max(.5, Math.round(L / 6.4 * 2) / 2);
    const gTop = ground + 3.1, v0 = (y0 - ground) / 3.1, shop = L > 4.5 ? shopWall(b, P(ax, 0, az), P(bx, 0, bz)) : 0;
    if (shop) { const n = Math.max(1, Math.round(L / 6.4)), k = Math.floor(shopHash(b.x + ax, b.z + az) * SHOPN) / SHOPN, ua = shop > 0 ? k : k + n / SHOPN, ub = shop > 0 ? k + n / SHOPN : k; B.shop.face([P(ax, ground, az), P(bx, ground, bz), P(bx, gTop, bz), P(ax, gTop, az)], tcol, [[ua, 0], [ub, 0], [ub, 1], [ua, 1]], ref); if (ground - y0 > .02) B.det.face([P(ax, y0, az), P(bx, y0, bz), P(bx, ground, bz), P(ax, ground, az)], SHOP_ZOC, null, ref); }
    else W.gr.face([P(ax, y0, az), P(bx, y0, bz), P(bx, gTop, bz), P(ax, gTop, az)], tcol, [[0, v0], [ug, v0], [ug, 1], [0, 1]], ref);
    if (top > gTop + .05) W.up.face([P(ax, gTop, az), P(bx, gTop, bz), P(bx, top, bz), P(ax, top, az)], tcol, [[0, 0], [uu, 0], [uu, (top - gTop) / 3.1], [0, (top - gTop) / 3.1]], ref);
    KITQ.push([b, B, P(ax, 0, az), P(bx, 0, bz), ground, gTop, top, uu, shop ? 0 : ug, y0]);
  };
  if (b.real) {
    const pts = b.real;
    for (let i = 0; i < pts.length; i++) { const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length]; const lA = [(ax - x) * c + (az - z) * s, -(ax - x) * s + (az - z) * c], lB = [(bx - x) * c + (bz - z) * s, -(bx - x) * s + (bz - z) * c]; wall(lA[0], lA[1], lB[0], lB[1]); }
    const tri = THREE.ShapeUtils.triangulateShape(pts.map(([px, pz]) => new THREE.Vector2(px, pz)), []);
    for (const [i0, i1, i2] of tri) B.roof.face([i0, i1, i2].map(i => [pts[i][0], top + .02, pts[i][1]]), WHITE, 'auto', [x, top - 5, z]);
    return;
  }
  const cs = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
  for (let i = 0; i < 4; i++) { const [ax, az] = cs[i], [bx, bz] = cs[(i + 1) % 4]; wall(ax, az, bx, bz); }
  const wc = { cal: '#f3efe6', ocre: '#e2c38e', granito: '#b3ab9d', ladrillo: '#b06244' }[b.type];
  const gcol = b.tint ? b.tint.clone().multiply(col(wc)) : col(wc);
  if (R() < (b.chalet ? .95 : .82)) {
    const alongX = hw >= hd, rh = Math.min(hw, hd) * rr(.42, .55), o = .4;
    const rt = (a, bb, cc, dd, L, Dd) => B.roof.face([a, bb, cc, dd], tint(WHITE, rr(.9, 1.05)), [[0, 0], [L / 1.6, 0], [L / 1.6, Dd / 1.6], [0, Dd / 1.6]], [x, top - 3, z]);
    if (alongX) {
      const D = Math.hypot(hd + o, rh + .2);
      rt(P(-hw - o, top - .2, -hd - o), P(hw + o, top - .2, -hd - o), P(hw + o, top + rh, 0), P(-hw - o, top + rh, 0), 2 * hw + 2 * o, D);
      rt(P(-hw - o, top - .2, hd + o), P(hw + o, top - .2, hd + o), P(hw + o, top + rh, 0), P(-hw - o, top + rh, 0), 2 * hw + 2 * o, D);
      B.det.face([P(-hw, top, -hd), P(-hw, top, hd), P(-hw, top + rh, 0)], gcol, null, [x, top, z]);
      B.det.face([P(hw, top, -hd), P(hw, top, hd), P(hw, top + rh, 0)], gcol, null, [x, top, z]);
    } else {
      const D = Math.hypot(hw + o, rh + .2);
      rt(P(-hw - o, top - .2, -hd - o), P(-hw - o, top - .2, hd + o), P(0, top + rh, hd + o), P(0, top + rh, -hd - o), 2 * hd + 2 * o, D);
      rt(P(hw + o, top - .2, -hd - o), P(hw + o, top - .2, hd + o), P(0, top + rh, hd + o), P(0, top + rh, -hd - o), 2 * hd + 2 * o, D);
      B.det.face([P(-hw, top, -hd), P(hw, top, -hd), P(0, top + rh, -hd)], gcol, null, [x, top, z]);
      B.det.face([P(-hw, top, hd), P(hw, top, hd), P(0, top + rh, hd)], gcol, null, [x, top, z]);
    }
    if (R() < .4) { const cx2 = rr(-hw * .6, hw * .6), cz2 = rr(-hd * .4, hd * .4), [px, , pz] = P(cx2, 0, cz2); B.det.box(px, top, pz, .35, rh + 1.2, .35, c, s, gcol, col('#7a4a35')); }
    b.top = top + rh;
  } else {
    B.det.face(cs.map(([a, bb]) => P(a, top, bb)), col('#cfc5b2'), null, [x, top - 2, z]);
    B.det.box(x, top, z + 0, hw, .7, .1, c, s, gcol); // pretil
    const [fx, , fz] = P(0, 0, hd); B.det.box(fx, top, fz, hw, .7, .1, c, s, gcol);
    const [bx2, , bz2] = P(0, 0, -hd); B.det.box(bx2, top, bz2, hw, .7, .1, c, s, gcol);
  }
  // balcones de forja en la fachada principal
  if (b.fl >= 2 && b.front && R() < .75) {
    const lz = b.front * (hd + .45), iron = col('#1f1f1f'), slab = col('#9a948a');
    const nb = Math.max(1, Math.round(2 * hw / 3.2));
    for (let f = 1; f < b.fl; f++) for (let i = 0; i < nb; i++) {
      if (R() < .4) continue;
      const lx = -hw + (i + .5) * (2 * hw / nb), yb = ground + f * 3.1 + .02;
      const [px, , pz] = P(lx, 0, lz);
      B.det.box(px, yb, pz, .7, .1, .45, c, s, slab);
      const [rx, , rz] = P(lx, 0, lz + b.front * .43); B.det.box(rx, yb + .1, rz, .7, .9, .025, c, s, iron);
      for (const e of [-.68, .68]) { const [ex, , ez] = P(lx + e, 0, lz); B.det.box(ex, yb + .1, ez, .025, .9, .45, c, s, iron); }
    }
  }
}

// ============ monumentos ============
const labels = [];
function label(p, txt, y, size = 1) { const sp = textSprite(txt, size); sp.position.set(p.x, hgt(p.x, p.z) + y, p.z); scene.add(sp); labels.push(sp); }
function buildLandmarks() {
  const L = new GB(), LS = new GB();   // L: colores lisos, LS: piedra con textura
  const TILE = col('#a9523a'), DARK = col('#2f2a27'), CREAM = col('#ecdcb8'), WH = col('#f3efe6');
  const ob = (x, z, hw, hd, top, ang = 0) => { addBld({ x, z, hw, hd, c: Math.cos(ang), s: Math.sin(ang), top }); };
  const cyl = (g, x, z, r, y0, h, color, seg = 14, uv = null) => {
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * 6.2832, a1 = (i + 1) / seg * 6.2832;
      const p0 = [x + Math.cos(a0) * r, z + Math.sin(a0) * r], p1 = [x + Math.cos(a1) * r, z + Math.sin(a1) * r];
      g.face([[p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [p1[0], y0 + h, p1[1]], [p0[0], y0 + h, p0[1]]], color, uv, [x, y0 + h / 2, z]);
      g.face([[x, y0 + h, z], [p0[0], y0 + h, p0[1]], [p1[0], y0 + h, p1[1]]], color, uv, [x, y0, z]);
    }
  };
  const merlons = (g, x0, z0, x1, z1, y, color) => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(len / 1.6), dx = (x1 - x0) / len, dz = (z1 - z0) / len;
    for (let i = 0; i <= n; i += 2) { const t = i * len / n; g.box(x0 + dx * t, y, z0 + dz * t, .45, 1.1, .5, dx, dz, color, color, 'auto'); }
  };
  const ST = WHITE, ST2 = col('#d9d2c4');
  // ---- Castillo de la Coracera (s. XV): recinto, torres circulares y torre del homenaje ----
  { const p = POI.castillo, x = p.x, z = p.z, W = 20, D = 15, H = 10, y = Math.min(hgt(x - W, z - D), hgt(x + W, z - D), hgt(x + W, z + D), hgt(x - W, z + D)) - 2, Y = hgt(x, z);
    const wallH = H + (Y - y);
    LS.box(x, y, z - D, W, wallH, 1.4, 1, 0, ST, ST, 'auto'); LS.box(x, y, z + D, W, wallH, 1.4, 1, 0, ST, ST, 'auto');
    LS.box(x - W, y, z, 1.4, wallH, D, 1, 0, ST, ST, 'auto'); LS.box(x + W, y, z, 1.4, wallH, D, 1, 0, ST, ST, 'auto');
    const yt = y + wallH;
    merlons(LS, x - W, z - D - 1.2, x + W, z - D - 1.2, yt, ST); merlons(LS, x - W, z + D + 1.2, x + W, z + D + 1.2, yt, ST);
    merlons(LS, x - W - 1.2, z - D, x - W - 1.2, z + D, yt, ST); merlons(LS, x + W + 1.2, z - D, x + W + 1.2, z + D, yt, ST);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { cyl(LS, x + a * W, z + b * D, 3.6, y, wallH + 3, ST2, 16, 'auto'); for (let i = 0; i < 8; i++) { const an = i / 8 * 6.28; LS.box(x + a * W + Math.cos(an) * 3.4, yt + 3, z + b * D + Math.sin(an) * 3.4, .5, 1, .5, Math.cos(an), Math.sin(an), ST2, ST2, 'auto'); } addCirc(x + a * W, z + b * D, 3.6, yt + 4); }
    // torre del homenaje con garitas
    const kx = x + 7, kz = z - 3, kH = 26 + (Y - y);
    LS.box(kx, y, kz, 7.5, kH, 7.5, 1, 0, ST2, ST2, 'auto');
    merlons(LS, kx - 7.5, kz - 7.9, kx + 7.5, kz - 7.9, y + kH, ST2); merlons(LS, kx - 7.5, kz + 7.9, kx + 7.5, kz + 7.9, y + kH, ST2);
    merlons(LS, kx - 7.9, kz - 7.5, kx - 7.9, kz + 7.5, y + kH, ST2); merlons(LS, kx + 7.9, kz - 7.5, kx + 7.9, kz + 7.5, y + kH, ST2);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) cyl(LS, kx + a * 7.5, kz + b * 7.5, 1.1, y + kH - 4, 5, ST2, 8, 'auto');
    for (const [dx, dz, w, d] of [[0, -7.55, 1.2, .05], [0, 7.55, 1.2, .05], [-7.55, 0, .05, 1.2], [7.55, 0, .05, 1.2]]) { L.box(kx + dx, Y + 14, kz + dz, w * .4, 1.8, d, 1, 0, DARK); L.box(kx + dx, Y + 20, kz + dz, w * .4, 1.8, d, 1, 0, DARK); }
    // puerta con arco
    L.box(x - 8, Y - 1, z + D + 1.45, 1.8, 5, .08, 1, 0, DARK);
    ob(x, z, W + 1.4, D + 1.4, yt); label(p, 'Castillo de la Coracera', 34, 1.4);
  }
  // ---- Iglesia de San Martín de Tours (granito, s. XVI) ----
  { const p = POI.iglesia, x = p.x, z = p.z, y = Math.min(hgt(x - 22, z), hgt(x + 22, z), hgt(x, z - 8), hgt(x, z + 8)) - 2, Y = hgt(x, z), H = 16 + (Y - y);
    LS.box(x, y, z, 17, H, 8, 1, 0, ST, ST, 'auto');
    const P = (lx, yy, lz) => [x + lx, yy, z + lz], yt = y + H;
    L.face([P(-17.4, yt - .2, -8.6), P(17.4, yt - .2, -8.6), P(17.4, yt + 5.5, 0), P(-17.4, yt + 5.5, 0)], TILE, null, [x, yt - 5, z]);
    L.face([P(-17.4, yt - .2, 8.6), P(17.4, yt - .2, 8.6), P(17.4, yt + 5.5, 0), P(-17.4, yt + 5.5, 0)], TILE, null, [x, yt - 5, z]);
    LS.face([P(17, yt, -8), P(17, yt, 8), P(17, yt + 5.5, 0)], ST, 'auto', [x, yt, z]);
    cyl(LS, x + 17, z, 7, y, H - 2, ST, 12, 'auto');
    // contrafuertes
    for (let i = -12; i <= 12; i += 8) for (const sd of [-1, 1]) LS.box(x + i, y, z + sd * 8.8, .9, H - 3, .9, 1, 0, ST2, ST2, 'auto');
    // campanario
    const tH = 32 + (Y - y);
    LS.box(x - 21, y, z, 5, tH, 5, 1, 0, ST2, ST2, 'auto');
    for (const [dx, dz] of [[0, -5.05], [0, 5.05], [-5.05, 0], [5.05, 0]]) { L.box(x - 21 + dx, y + tH - 7, z + dz, dz ? 1.3 : .06, 4, dz ? .06 : 1.3, 1, 0, DARK); }
    for (const [a, b, c2, d] of [[-26, -5, -16, -5], [-16, -5, -16, 5], [-16, 5, -26, 5], [-26, 5, -26, -5]]) L.face([P(a, y + tH, b), P(c2, y + tH, d), P(-21, y + tH + 6, 0)], TILE, null, [x - 21, y + tH, z]);
    L.box(x - 21, y + tH + 6, z, .05, 2, .05, 1, 0, DARK); // cruz
    L.box(x - 21, y + tH + 7.2, z, .5, .07, .05, 1, 0, DARK);
    // portada
    L.box(x - 4, Y - 1, z + 8.05, 1.8, 6, .08, 1, 0, DARK); LS.box(x - 4, Y - 1, z + 8.1, 2.6, 8, .15, 1, 0, ST2, ST2, 'auto');
    ob(x, z, 17, 8, yt + 5); ob(x - 21, z, 5, 5, y + tH); addCirc(x + 17, z, 7, yt);
    label(p, 'Iglesia de San Martín', 44, 1.2);
  }
  // ---- Ayuntamiento con soportales de granito ----
  { const p = POI.ayto, x = p.x, z = p.z, y = hgt(x, z) - 2, Y = hgt(x, z);
    L.box(x, y, z, 12, 11.5, 7, 1, 0, CREAM, col('#cfc5b2'));
    for (let i = -10; i <= 10; i += 4) { LS.box(x + i, y, z + 7.6, .45, 5.4, .45, 1, 0, ST2, ST2, 'auto'); }
    LS.box(x, Y + 3.4, z + 7.6, 12, 1, .5, 1, 0, ST2, ST2, 'auto');
    for (let i = -8; i <= 8; i += 4) { L.box(x + i, Y + 5, z + 7.05, .8, 1.8, .06, 1, 0, DARK); L.box(x + i, Y + 4.9, z + 7.35, 1, .08, .35, 1, 0, DARK); }
    L.box(x, Y + 9.5, z, 2.2, 3.2, 2.2, 1, 0, CREAM); L.box(x, Y + 11.2, z + 2.25, .9, .9, .05, 1, 0, WH);
    ob(x, z, 12, 7.8, Y + 9.5); label(p, 'Ayuntamiento', 19);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshBasicMaterial({ map: canvasTex(60, 40, g => { g.fillStyle = '#c60b1e'; g.fillRect(0, 0, 60, 40); g.fillStyle = '#ffc400'; g.fillRect(0, 10, 60, 20); }, false), side: 2 }));
    fl.position.set(x + 9, Y + 11, z + 7.3); scene.add(fl);
  }
  // ---- Plaza de Toros ----
  { const p = POI.toros, x = p.x, z = p.z, R1 = 26, n = 36, y = hgt(x, z) - 1.5, Y = hgt(x, z);
    for (let i = 0; i < n; i++) {
      const a0 = i / n * 6.2832, a1 = (i + 1) / n * 6.2832, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      L.face([[x + c0 * R1, y - 3, z + s0 * R1], [x + c1 * R1, y - 3, z + s1 * R1], [x + c1 * R1, Y + 10, z + s1 * R1], [x + c0 * R1, Y + 10, z + s0 * R1]], WH, null, [x, Y, z]);
      L.face([[x + c0 * (R1 + .05), Y + 6.4, z + s0 * (R1 + .05)], [x + c1 * (R1 + .05), Y + 6.4, z + s1 * (R1 + .05)], [x + c1 * (R1 + .06), Y + 7.6, z + s1 * (R1 + .06)], [x + c0 * (R1 + .06), Y + 7.6, z + s0 * (R1 + .06)]], col('#b5683c'), null, [x, Y, z]);
      if (i % 3 === 1) L.face([[x + c0 * (R1 + .07), Y + 2.6, z + s0 * (R1 + .07)], [x + c1 * (R1 + .07), Y + 2.6, z + s1 * (R1 + .07)], [x + c1 * (R1 + .07), Y + 5, z + s1 * (R1 + .07)], [x + c0 * (R1 + .07), Y + 5, z + s0 * (R1 + .07)]], DARK, null, [x, Y, z]);
      L.face([[x + c0 * R1, Y + 10, z + s0 * R1], [x + c1 * R1, Y + 10, z + s1 * R1], [x + c1 * 18, Y + 1.5, z + s1 * 18], [x + c0 * 18, Y + 1.5, z + s0 * 18]], col('#9e9a92'), null, [x, Y - 40, z]);
      L.face([[x, Y + .35, z], [x + c0 * 18, Y + .35, z + s0 * 18], [x + c1 * 18, Y + .35, z + s1 * 18]], col('#dcb67a'), null, [x, Y - 5, z]);
      L.face([[x + c0 * 18, Y, z + s0 * 18], [x + c1 * 18, Y, z + s1 * 18], [x + c1 * 18, Y + 1.5, z + s1 * 18], [x + c0 * 18, Y + 1.5, z + s0 * 18]], col('#8a2a1e'), null, [x, Y + 1, z]);
    }
    addCirc(x, z, R1, Y + 10); label(p, 'Plaza de Toros', 15);
  }
  // ---- Ermitas ----
  for (const k of ['cristo', 'sangre', 'ecce']) {
    const p = POI[k], x = p.x, z = p.z, Y = hgt(x, z), y = Y - 2;
    L.box(x, y, z, 6, 8, 3.6, 1, 0, WH);
    L.face([[x - 6.3, Y + 5.9, z - 4], [x + 6.3, Y + 5.9, z - 4], [x + 6.3, Y + 8.6, z], [x - 6.3, Y + 8.6, z]], TILE, null, [x, Y + 5, z]);
    L.face([[x - 6.3, Y + 5.9, z + 4], [x + 6.3, Y + 5.9, z + 4], [x + 6.3, Y + 8.6, z], [x - 6.3, Y + 8.6, z]], TILE, null, [x, Y + 5, z]);
    L.face([[x - 6, Y + 6, z - 3.6], [x - 6, Y + 6, z + 3.6], [x - 6, Y + 8.6, z]], WH, null, [x, Y + 6, z]);
    L.face([[x + 6, Y + 6, z - 3.6], [x + 6, Y + 6, z + 3.6], [x + 6, Y + 8.6, z]], WH, null, [x, Y + 6, z]);
    L.box(x - 6.2, Y + 6, z, .25, 4.2, 1, 1, 0, WH); L.box(x - 6.35, Y + 8, z, .02, 1.2, .5, 1, 0, DARK);
    LS.box(x - 6.05, Y - 1, z, .08, 4, 1.3, 1, 0, ST2, ST2, 'auto'); L.box(x - 6.15, Y - 1, z, .05, 3.6, .9, 1, 0, DARK);
    ob(x, z, 6, 3.6, Y + 6); label(p, p.name, 13, .9);
  }
  const simple = (p, hw, hd, h, wc, extra) => { const Y = hgt(p.x, p.z), [mn] = footMinMax(p.x, p.z, hw, hd, 1, 0); L.box(p.x, mn - 1, p.z, hw, h + (Y - mn) + 1, hd, 1, 0, col(wc), col('#cfc5b2')); ob(p.x, p.z, hw, hd, Y + h); extra && extra(Y); };
  simple(POI.supeco, 25, 17, 7, '#e9e7e2', Y => { L.box(POI.supeco.x, Y + 4.6, POI.supeco.z + 17.05, 12, 1.8, .1, 1, 0, col('#1e4d9e')); L.box(POI.supeco.x, Y - .5, POI.supeco.z + 17.05, 6, 3.5, .1, 1, 0, col('#2a3a48')); label(POI.supeco, 'CARREFOUR', 12, 1.3); });
  simple(POI.salud, 15, 9, 8, '#f3efe6', Y => { L.box(POI.salud.x, Y + 5.5, POI.salud.z + 9.05, 1.6, .5, .1, 1, 0, col('#1fa34a')); L.box(POI.salud.x, Y + 4.9, POI.salud.z + 9.05, .5, 1.6, .1, 1, 0, col('#1fa34a')); label(POI.salud, 'Centro de Salud', 13); });
  simple(POI.gc, 11, 7.5, 9, '#efe3c8', Y => { L.box(POI.gc.x, Y + 6.6, POI.gc.z + 7.55, 7, 1, .1, 1, 0, col('#1c5e33')); label(POI.gc, 'Guardia Civil', 15); });
  for (const k of ['ies', 'nueva', 'tours', 'hogar', 'jp2', 'restours', 'conchas']) {
    const p = POI[k], big = p.kind === 'school', q = { x: p.x - (big ? 8 : 0), z: p.z - (big ? 8 : 0) };
    simple(q, big ? 16 : 11, big ? 6 : 8, big ? 8 : 7, big ? '#d8a27a' : '#efe3c8'); label(p, p.name, 12, .8);
  }
  for (const k of ['piscina', 'anfi', 'chopera', 'estacion', 'costaneras', 'corredera', 'burger']) label(POI[k], POI[k].name, 7, .8);
  { const p = POI.anfi, Y = hgt(p.x, p.z); for (let i = 0; i < 5; i++) { const r = 8 + i * 2.2; for (let j = 0; j < 10; j++) { const a0 = Math.PI * j / 10, a1 = Math.PI * (j + 1) / 10;
    LS.face([[p.x + Math.cos(a0) * r, Y + .4 + i * .5, p.z - Math.sin(a0) * r], [p.x + Math.cos(a1) * r, Y + .4 + i * .5, p.z - Math.sin(a1) * r], [p.x + Math.cos(a1) * (r + 2.2), Y + .4 + i * .5, p.z - Math.sin(a1) * (r + 2.2)], [p.x + Math.cos(a0) * (r + 2.2), Y + .4 + i * .5, p.z - Math.sin(a0) * (r + 2.2)]], ST2, 'auto', [p.x, Y - 5, p.z]); } } }
  { const p = POI.duena, Y = hgt(p.x, p.z); cyl(LS, p.x, p.z, 1.6, Y - .5, 1.3, ST2, 14, 'auto'); cyl(LS, p.x, p.z, .35, Y + .8, 2.2, ST2, 8, 'auto'); addCirc(p.x, p.z, 1.6, Y + 1); }
  for (const k of ['valder', 'concordia']) { const p = POI[k], Y = hgt(p.x, p.z); LS.box(p.x, Y - .5, p.z, .8, 2.1, .8, 1, 0, ST2, ST2, 'auto'); L.box(p.x, Y + 1.6, p.z, .3, 1.8, .25, 1, 0, col('#5c5a55')); addCirc(p.x, p.z, 1.1, Y + 3); }
  addMesh(L, matV); addMesh(LS, matStone);
}

// ============ radar ============
const MS = 0.5;
function drawMapImage() {
  const pad = 200, w = Math.ceil((bounds.x1 - bounds.x0 + pad * 2) * MS), h = Math.ceil((bounds.z1 - bounds.z0 + pad * 2) * MS);
  bounds.ox = bounds.x0 - pad; bounds.oz = bounds.z0 - pad;
  const c = document.createElement('canvas'); c.width = Math.min(w, 4096); c.height = Math.min(h, 4096);
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  const X = x => (x - bounds.ox) * MS, Z = z => (z - bounds.oz) * MS;
  g.fillStyle = '#2d5d9c'; g.beginPath(); g.ellipse(X(LAKE.x), Z(LAKE.z), LAKE.rx * MS * 1.08, LAKE.rz * MS * 1.08, 0, 0, 7); g.fill();
  g.fillStyle = '#2b2740';
  for (const b of blds) { g.save(); g.translate(X(b.x), Z(b.z)); g.rotate(Math.atan2(b.s, b.c)); g.fillRect(-b.hw * MS, -b.hd * MS, b.hw * 2 * MS, b.hd * 2 * MS); g.restore(); }
  g.lineCap = 'round';
  for (const pass of [0, 1]) for (const s of segs) {
    g.strokeStyle = pass ? (s.type === 'pedestrian' ? '#7e76a8' : /trunk|primary|secondary/.test(s.type) ? '#f1eeff' : '#b8b1d9') : '#110f1c';
    g.lineWidth = (s.w + (pass ? 0 : 3)) * MS * 1.6;
    g.beginPath(); g.moveTo(X(s.ax), Z(s.az)); g.lineTo(X(s.bx), Z(s.bz)); g.stroke();
  }
  for (const k in POI) { const p = POI[k]; if (p.kind === 'park') { g.fillStyle = '#1f4a3c'; g.beginPath(); g.arc(X(p.x), Z(p.z), 28 * MS, 0, 7); g.fill(); } }
  mapImg = c;
}

// ============ coches ============
const CAR_COLORS = ['#b8231d', '#244f8f', '#e3e3de', '#1d1d1f', '#8b8f93', '#c9c9c4', '#5a1f1f', '#2f5d4a', '#a6a39a', '#13284d', '#d8d6cf', '#6a6f75'];
const geoCache = {};
const BOX = new THREE.BoxGeometry(1, 1, 1), WHEEL = new THREE.CylinderGeometry(.34, .34, .24, 12);
function carGeo(color, kind) {
  const key = color + kind; if (geoCache[key]) return geoCache[key];
  const b = col(color), glass = col('#1a222b'), blk = col('#121212'), gr = col('#3a3a3a'), rim = col('#b9bcc0');
  const P = [], van = kind === 'van';
  P.push([BOX, M4(0, .55, 0, 0, 0, 0, 1.8, .5, 4.25), b]);
  P.push([BOX, M4(0, .82, 1.45, -.12, 0, 0, 1.74, .16, 1.25), b]); // capó
  if (van) { P.push([BOX, M4(0, 1.4, -.35, 0, 0, 0, 1.78, 1.1, 3.4), b]); P.push([BOX, M4(0, 1.45, 1.37, -.25, 0, 0, 1.66, .7, .08), glass]); P.push([BOX, M4(.9, 1.5, -.3, 0, 0, 0, .02, .5, 2.6), glass]); P.push([BOX, M4(-.9, 1.5, -.3, 0, 0, 0, .02, .5, 2.6), glass]); }
  else {
    P.push([BOX, M4(0, 1.1, -.3, 0, 0, 0, 1.6, .5, 1.95), glass]);
    P.push([BOX, M4(0, 1.38, -.35, 0, 0, 0, 1.62, .07, 1.7), b]);
    P.push([BOX, M4(0, 1.08, .78, -.75, 0, 0, 1.6, .06, .62), glass]);
    P.push([BOX, M4(0, 1.08, -1.38, .8, 0, 0, 1.6, .06, .55), glass]);
  }
  P.push([BOX, M4(0, .4, 2.13, 0, 0, 0, 1.84, .26, .14), gr]); P.push([BOX, M4(0, .4, -2.13, 0, 0, 0, 1.84, .26, .14), gr]);
  for (const sx of [-.86, .86]) for (const sz of [-1.32, 1.36]) { P.push([WHEEL, M4(sx, .34, sz, 0, 0, Math.PI / 2), blk]); P.push([BOX, M4(sx * 1.08, .34, sz, 0, 0, 0, .04, .3, .3), rim]); }
  for (const sx of [-.62, .62]) { P.push([BOX, M4(sx, .66, 2.15, 0, 0, 0, .42, .15, .05), col('#fff7d6')]); P.push([BOX, M4(sx, .7, -2.15, 0, 0, 0, .4, .16, .05), col('#c41414')]); }
  P.push([BOX, M4(0, .5, -2.2, 0, 0, 0, .5, .12, .02), col('#f2f2f2')]); // matrícula
  if (kind === 'gc') { P.push([BOX, M4(0, .63, 0, 0, 0, 0, 1.83, .22, 4.27), col('#1d6b3a')]); }
  if (kind === 'pl') { P.push([BOX, M4(0, .63, 0, 0, 0, 0, 1.83, .22, 4.27), col('#1f4fbf')]); P.push([BOX, M4(0, .9, 0, 0, 0, 0, 1.83, .06, 4.27), col('#f1c40f')]); }
  return geoCache[key] = merge(P);
}
const LB_ON = [new THREE.MeshBasicMaterial({ color: 0x2255ff }), new THREE.MeshBasicMaterial({ color: 0xff2222 })], LB_OFF = new THREE.MeshBasicMaterial({ color: 0x333344 });
const cars = [];
function makeCar(kind = 'civil', color) {
  const c = color || (kind === 'gc' || kind === 'pl' ? '#f4f4f0' : pickM(CAR_COLORS));
  const vk = kind === 'civil' ? (Math.random() < .14 ? 'van' : pickM(['civil', 'civil', 'hatch', 'hatch', 'suv'])) : kind;
  const mesh = new THREE.Mesh(carGeo2(c, vk), matCar); mesh.castShadow = true; mesh.rotation.order = 'YXZ'; scene.add(mesh);
  const car = { mesh, kind, police: kind === 'gc' || kind === 'pl', x: 0, z: 0, yaw: 0, vx: 0, vz: 0, fw: 0, steer: 0, hp: 100, mode: 'parked', driver: false, acc: vk === 'van' ? 6.5 : 9, max: vk === 'van' ? 26 : 34, stuck: 0, rev: 0, idle: 0, py: 0 };
  if (car.police) {
    const lb = new THREE.Group(); lb.position.y = 1.5;
    car.lA = new THREE.Mesh(BOX, LB_OFF); car.lA.scale.set(.5, .14, .26); car.lA.position.x = -.3;
    car.lB = new THREE.Mesh(BOX, LB_OFF); car.lB.scale.set(.5, .14, .26); car.lB.position.x = .3;
    lb.add(car.lA, car.lB); mesh.add(lb); car.acc = 11; car.max = 36;
    if (REAL.ready) realPolice(car); // patrulla de Said (la de Kenney ya no se usa)
  }
  addPlates(car); cars.push(car);
  if (kind === 'civil' && !color) streetApply(car); // tráfico normal: coche de calle de verdad
  return car;
}
function removeCar(car) { scene.remove(car.mesh); cars.splice(cars.indexOf(car), 1); }
function placeCar(car, dt = .016) {
  const f0 = Math.sin(car.yaw), f1 = Math.cos(car.yaw);
  const hf = hgt(car.x + f0 * 1.4, car.z + f1 * 1.4), hb = hgt(car.x - f0 * 1.4, car.z - f1 * 1.4);
  const hl = hgt(car.x + f1 * .85, car.z - f0 * .85), hr = hgt(car.x - f1 * .85, car.z + f0 * .85);
  const y = (hf + hb + hl + hr) / 4 + .3;
  car.mesh.position.set(car.x, y, car.z);
  car.mesh.rotation.set(-Math.atan2(hf - hb, 2.8), car.yaw, Math.atan2(hl - hr, 1.7));
  car.slope = (hf - hb) / 2.8;
}
function carPhys(car, thr, steer, hand, dt) {
  let f0 = Math.sin(car.yaw), f1 = Math.cos(car.yaw), r0 = -f1, r1 = f0;
  let fw = car.vx * f0 + car.vz * f1, lat = car.vx * r0 + car.vz * r1;
  if (car.hp <= 0) thr = Math.min(thr, 0) * .3;
  if (thr > 0) { if (fw < -0.5) fw += thr * 20 * dt; else fw += thr * car.acc * (1 - Math.max(0, fw) / car.max) * dt; }
  else if (thr < 0) { if (fw > 0.5) fw += thr * 22 * dt; else fw = Math.max(fw + thr * 6 * dt, -8); }
  fw -= (car.slope || 0) * 9.8 * .7 * dt;               // cuestas
  fw *= Math.exp(-(0.05 + (thr === 0 ? 0.28 : 0)) * dt);
  if (hand) fw *= Math.exp(-1.3 * dt);
  lat *= Math.exp(-(hand ? 1.3 : (S.rain ? 5.2 : 9)) * dt);
  const sp = Math.abs(fw), sMax = lerp(.6, .16, clamp(sp / 32, 0, 1));
  car.steer = lerp(car.steer, steer * sMax, 1 - Math.exp(-7 * dt));
  car.yaw = wrapA(car.yaw + fw / 2.6 * Math.tan(car.steer) * dt * (hand ? 1.45 : 1));
  f0 = Math.sin(car.yaw); f1 = Math.cos(car.yaw); r0 = -f1; r1 = f0;
  car.vx = f0 * fw + r0 * lat; car.vz = f1 * fw + r1 * lat; car.fw = fw;
  car.x += car.vx * dt; car.z += car.vz * dt;
}
function collideCircle(o, r, bounce, yTop = null) {
  let hit = 0;
  bGrid.each(o.x - r - 30, o.z - r - 30, o.x + r + 30, o.z + r + 30, b => {
    if (yTop !== null && b.top !== undefined && yTop > b.top) return;
    const dx = o.x - b.x, dz = o.z - b.z;
    if (Math.abs(dx) > b.hw + b.hd + r && Math.abs(dz) > b.hw + b.hd + r) return;
    const lx = dx * b.c + dz * b.s, lz = -dx * b.s + dz * b.c;
    const cx = clamp(lx, -b.hw, b.hw), cz = clamp(lz, -b.hd, b.hd);
    let nx = lx - cx, nz = lz - cz, d = Math.hypot(nx, nz);
    if (d >= r) return;
    if (d < 1e-4) { const px = b.hw - Math.abs(lx), pz = b.hd - Math.abs(lz); if (px < pz) { nx = Math.sign(lx) || 1; nz = 0; d = -px; } else { nx = 0; nz = Math.sign(lz) || 1; d = -pz; } }
    else { nx /= d; nz /= d; }
    const wx = nx * b.c - nz * b.s, wz = nx * b.s + nz * b.c, pen = r - d;
    o.x += wx * pen; o.z += wz * pen; hit = Math.max(hit, bounceV(o, wx, wz, bounce));
  });
  cGrid.each(o.x - r - 10, o.z - r - 10, o.x + r + 10, o.z + r + 10, c => {
    const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz), m = r + c.r;
    if (d >= m || d < 1e-5) return;
    const nx = dx / d, nz = dz / d; o.x += nx * (m - d); o.z += nz * (m - d); hit = Math.max(hit, bounceV(o, nx, nz, bounce));
  });
  return hit;
}
function bounceV(o, nx, nz, k) {
  if (o.vx === undefined) return 0;
  const vn = o.vx * nx + o.vz * nz; if (vn >= 0) return 0;
  o.vx -= (1 + k) * vn * nx; o.vz -= (1 + k) * vn * nz; return -vn;
}
const tmpC = { x: 0, z: 0, vx: 0, vz: 0 };
function collideCar(car) {
  let hit = 0; const f0 = Math.sin(car.yaw), f1 = Math.cos(car.yaw);
  for (const off of [1.25, -1.25]) {
    tmpC.x = car.x + f0 * off; tmpC.z = car.z + f1 * off; tmpC.vx = car.vx; tmpC.vz = car.vz;
    const h = collideCircle(tmpC, 1.0, .25);
    car.x = tmpC.x - f0 * off; car.z = tmpC.z - f1 * off; car.vx = tmpC.vx; car.vz = tmpC.vz;
    hit = Math.max(hit, h);
  }
  return hit;
}
function carCircles(c) { const f0 = Math.sin(c.yaw), f1 = Math.cos(c.yaw); return [[c.x + f0 * 1.25, c.z + f1 * 1.25], [c.x - f0 * 1.25, c.z - f1 * 1.25]]; }

// ============ tráfico ============
function startOnEdge(car, s, fromA, t) { car.seg = s; car.fromA = fromA; car.t = t; car.mode = 'road'; car.driver = true; car.next = null; car.speed = s.v * .7; }
function edgePos(car) {
  const s = car.seg, d = car.fromA ? 1 : -1, dx = s.dx * d, dz = s.dz * d;
  const sx = car.fromA ? s.ax : s.bx, sz = car.fromA ? s.az : s.bz, lane = Math.min(1.6, s.w / 4 + .15);
  return [sx + dx * car.t - dz * lane, sz + dz * car.t + dx * lane, Math.atan2(dx, dz)];
}
function chooseNext(car) {
  const s = car.seg, endN = nodes[car.fromA ? s.nb : s.na];
  const opts = endN.de.filter(e => e !== s); const e = opts.length ? pickM(opts) : s;
  return { s: e, fromA: e.na === endN.id };
}
function updRoadCar(car, dt) {
  const s = car.seg;
  if (!car.next) car.next = chooseNext(car);
  const f0 = Math.sin(car.yaw), f1 = Math.cos(car.yaw);
  let gap = 99;
  const chk = (x, z) => { const dx = x - car.x, dz = z - car.z, a = dx * f0 + dz * f1; if (a > 0 && a < 16) { const l = Math.abs(dx * f1 - dz * f0); if (l < 2.2) gap = Math.min(gap, a); } };
  for (const o of cars) if (o !== car) chk(o.x, o.z);
  chk(player.x, player.z);
  for (const p of peds) if (p.st !== 'down') chk(p.x, p.z);
  let target = s.v * (car.speedMul || 1);
  if (car.hold > 0) { car.hold -= dt; target = 0; }
  const n = car.next.s, nd = car.next.fromA ? 1 : -1, cd = car.fromA ? 1 : -1;
  const turn = Math.abs(wrapA(Math.atan2(n.dx * nd, n.dz * nd) - Math.atan2(s.dx * cd, s.dz * cd)));
  if (s.len - car.t < 12 && turn > .5) target = Math.min(target, 4.5);
  { const endN = car.fromA ? s.nb : s.na, rem = s.len - car.t; if (rem < 16 && rem > 3.5 && tlRed(s, endN)) target = Math.min(target, Math.max(0, (rem - 6.5) * 1.1)); }
  if (gap < 15) target = Math.min(target, Math.max(0, (gap - 5.5) * 1.2));
  car.speed = lerp(car.speed, target, 1 - Math.exp(-(target < car.speed ? 4 : 1.2) * dt));
  car.t += car.speed * dt;
  if (gap < 7 && car.speed < .5) { car.idle += dt; } else car.idle = 0;
  if (car.t >= s.len) { car.t -= s.len; car.seg = car.next.s; car.fromA = car.next.fromA; car.next = null; }
  const [x, z, yaw] = edgePos(car);
  { const jump = Math.hypot(x - car.x, z - car.z), step = car.speed * dt + .05;
    let nx = x, nz = z; if (jump > step + .4 && jump < 30) { const k = Math.min(1, (step + 6 * dt) / jump); nx = car.x + (x - car.x) * k; nz = car.z + (z - car.z) * k; }
    let vx = (nx - car.x) / Math.max(dt, 1e-3), vz = (nz - car.z) / Math.max(dt, 1e-3); const m = Math.hypot(vx, vz), cap = car.speed + .5; if (m > cap) { vx *= cap / m; vz *= cap / m; }
    car.vx = vx; car.vz = vz; car.x = nx; car.z = nz; } car.yaw = car.yaw + wrapA(yaw - car.yaw) * (1 - Math.exp(-8 * dt));
}
function snapToRoad(car) {
  const r = nearSeg(car.x, car.z, 25, s => s.drive); if (!r) return false;
  const fromA = r.s.dx * Math.sin(car.yaw) + r.s.dz * Math.cos(car.yaw) >= 0;
  startOnEdge(car, r.s, fromA, fromA ? r.t : r.s.len - r.t); car.speed = 3; return true;
}
function spawnPoint(dmin, dmax, needDrive = true) {
  for (let k = 0; k < 40; k++) {
    const a = Math.random() * 6.283, d = mr(dmin, dmax), x = player.x + Math.cos(a) * d, z = player.z + Math.sin(a) * d;
    const r = nearSeg(x, z, 40, s => !needDrive || s.drive); if (r) return r;
  }
  return null;
}

// ============ personas ============
const SHIRTS = ['#c0392b', '#2980b9', '#27ae60', '#d68910', '#ecf0f1', '#34495e', '#b03a6b', '#6c5ce7', '#e1c16e', '#2d3436', '#16a085', '#95a5a6'];
const SKINS = ['#f1c9a5', '#e0ac83', '#c68a5e', '#8d5a3b', '#f5d6bc'];
const PANTS = ['#2c3e50', '#34495e', '#7f6a55', '#1e272e', '#576574', '#3d5a80'];
const PEOPLE = [];
const personGeoCache = {};
const CYL = (rt, rb, h, seg = 8) => new THREE.CylinderGeometry(rt, rb, h, seg);
const G_TORSO = CYL(.2, .165, .5, 10), G_HIP = CYL(.165, .16, .16, 10), G_NECK = CYL(.055, .06, .1, 8), G_HEAD = new THREE.SphereGeometry(.13, 12, 10), G_HAIR = new THREE.SphereGeometry(.138, 12, 8, 0, Math.PI * 2, 0, Math.PI * .52), G_SPH = new THREE.SphereGeometry(1, 8, 6);
const G_UARM = CYL(.058, .05, .32), G_FARM = CYL(.048, .042, .28), G_THIGH = CYL(.088, .07, .44), G_SHIN = CYL(.066, .052, .4), G_CAP = new THREE.SphereGeometry(.142, 12, 8, 0, Math.PI * 2, 0, Math.PI * .5);
function personMesh(shirt, skin, pant, hair, opt = {}) {
  const g = new THREE.Group();
  const key = [shirt, skin, pant, hair, opt.cap || '', opt.belt || '', opt.mouth ? 1 : 0].join('|');
  let pg = personGeoCache[key];
  if (!pg) {
    const S_ = col(shirt), K = col(skin), Pn = col(pant), Hc = col(hair), dark = col('#1a1414'), wht = col('#f4f4f4'), lip = col(skin).multiplyScalar(.78), shoe = col('#1d1d1d');
    const body = [
      [G_TORSO, M4(0, 1.2, 0, 0, 0, 0, 1, 1, .62), S_],
      [G_SPH, M4(-.2, 1.42, 0, 0, 0, 0, .1, .08, .1), S_], [G_SPH, M4(.2, 1.42, 0, 0, 0, 0, .1, .08, .1), S_],
      [G_HIP, M4(0, .9, 0, 0, 0, 0, 1, 1, .68), Pn],
      [G_NECK, M4(0, 1.5, 0, 0, 0, 0, 1, 1, 1), K],
      [G_HEAD, M4(0, 1.645, 0, 0, 0, 0, .9, 1.06, .98), K],
      [BOX, M4(0, 1.628, .125, -.15, 0, 0, .034, .055, .05), K],                                     // nariz
      [BOX, M4(-.046, 1.672, .113, 0, 0, 0, .042, .024, .012), wht], [BOX, M4(.046, 1.672, .113, 0, 0, 0, .042, .024, .012), wht],
      [BOX, M4(-.046, 1.672, .119, 0, 0, 0, .02, .022, .006), dark], [BOX, M4(.046, 1.672, .119, 0, 0, 0, .02, .022, .006), dark],
      [BOX, M4(-.048, 1.703, .116, 0, 0, .08, .05, .012, .012), Hc], [BOX, M4(.048, 1.703, .116, 0, 0, -.08, .05, .012, .012), Hc],
      [BOX, M4(0, 1.585, .118, 0, 0, 0, opt.mouth ? .07 : .055, opt.mouth ? .03 : .014, .01), opt.mouth ? col('#140808') : lip],
      [G_SPH, M4(-.118, 1.64, 0, 0, 0, 0, .025, .04, .03), K], [G_SPH, M4(.118, 1.64, 0, 0, 0, 0, .025, .04, .03), K],
    ];
    if (hair !== skin) body.push([G_HAIR, M4(0, 1.66, -.012, -.12, 0, 0, .96, 1.02, 1.02), Hc]);
    if (opt.cap) body.push([G_CAP, M4(0, 1.7, -.005, -.08, 0, 0, 1, .82, 1), col(opt.cap)], [BOX, M4(0, 1.725, .15, -.12, 0, 0, .24, .025, .12), col(opt.cap)]);
    if (opt.belt) body.push([BOX, M4(0, .97, 0, 0, 0, 0, .34, .06, .24), col(opt.belt)]);
    const arm = merge([[G_UARM, M4(0, -.16, 0, 0, 0, 0, 1, 1, 1), S_], [G_FARM, M4(0, -.44, .015, .08, 0, 0, 1, 1, 1), K], [G_SPH, M4(0, -.61, .025, 0, 0, 0, .048, .06, .042), K]]);
    const thigh = merge([[G_THIGH, M4(0, -.22, 0, 0, 0, 0, 1, 1, 1), Pn]]);
    const shin = merge([[G_SHIN, M4(0, -.2, 0, 0, 0, 0, 1, 1, 1), Pn], [BOX, M4(0, -.42, .05, 0, 0, 0, .11, .08, .27), shoe], [BOX, M4(0, -.455, .05, 0, 0, 0, .115, .02, .28), col('#e9e9e9')]]);
    pg = personGeoCache[key] = { body: merge(body), arm, thigh, shin };
  }
  const bodyM = new THREE.Mesh(pg.body, matV); bodyM.castShadow = true; g.add(bodyM);
  const a1 = new THREE.Mesh(pg.arm, matV), a2 = new THREE.Mesh(pg.arm, matV); a1.castShadow = a2.castShadow = !TOUCH;
  a1.position.set(-.25, 1.44, 0); a2.position.set(.25, 1.44, 0); a1.rotation.z = .06; a2.rotation.z = -.06; g.add(a1, a2); g.userData.arms = [a1, a2];
  const legs = [], knees = [];
  for (const sx of [-.095, .095]) { const l = new THREE.Mesh(pg.thigh, matV); l.position.set(sx, .88, 0); l.castShadow = !TOUCH; const k = new THREE.Mesh(pg.shin, matV); k.position.y = -.44; k.castShadow = !TOUCH; l.add(k); g.add(l); legs.push(l); knees.push(k); }
  g.userData.legs = legs; g.userData.knees = knees;
  g.userData.look = [shirt, skin, pant, hair, opt];
  scene.add(g); PEOPLE.push(g); skinUpgrade(g); return g;
}
function updKnees() {
  if (typeof offBike === 'function' && player && player.g) offBike();
  SKIN.frame++; const now = performance.now(); SKIN.dt = Math.min(.1, (now - (SKIN.t || now)) / 1000); SKIN.t = now;
  for (let i = PEOPLE.length - 1; i >= 0; i--) {
    const g = PEOPLE[i]; if (!g.parent) { skinFree(g); PEOPLE.splice(i, 1); continue; }
    const sk = g.userData.sk;
    if (sk) { const near = skinNear(g); if (near !== sk.on) skinSet(g, near); if (sk.on) { skinPose(g, SKIN.dt); continue; } }
    if (!g.visible) continue;
    const [l1, l2] = g.userData.legs, [k1, k2] = g.userData.knees, [a1, a2] = g.userData.arms;
    const far = g.position.distanceToSquared(camera.position) > (TOUCH ? 7225 : 12100) && g.parent === scene; if (far !== g.userData.far) { g.userData.far = far; a1.visible = a2.visible = l1.visible = l2.visible = !far; }
    if (far) continue;
    for (const [l, k] of [[l1, k1], [l2, k2]]) { const t = l.rotation.x; k.rotation.x = t < -.8 ? Math.min(1.6, -t * 1.05) : Math.max(0, t) * 1.25 + Math.max(0, -t) * .25; }
  }
}

function animWalk(g, ph, amp, punchT = 0) {
  if (g.userData.sk && g.userData.sk.on) { const w = g.userData.walk || (g.userData.walk = {}); w.ph = ph; w.amp = amp; w.punch = punchT; w.f = SKIN.frame; }
  const [l1, l2] = g.userData.legs, [a1, a2] = g.userData.arms;
  l1.rotation.x = Math.sin(ph) * amp; l2.rotation.x = -Math.sin(ph) * amp;
  a1.rotation.x = -Math.sin(ph) * amp * .8;
  a2.rotation.x = punchT > 0 ? -Math.sin((1 - punchT / .3) * Math.PI) * 1.7 : Math.sin(ph) * amp * .8;
}

// ============ personas con modelo animado (Quaternius, CC0; ver CREDITOS.md) ============
// personMesh() sigue devolviendo el mismo grupo con brazos y piernas: el resto del juego no cambia.
// Cuando llegan los modelos, a cada persona se le pone un cuerpo animado teñido con sus colores
// (piel, camiseta, pantalón, pelo) y las piezas viejas se ocultan pero siguen moviéndose:
// si el juego las coloca a mano (sentado, en moto…), el cuerpo copia esa postura.
var SKIN = { ready: false, models: {}, loading: {}, geo: {}, mats: {}, tex: {}, frame: 0 };
var SKIN_H = ['hombre-sudadera', 'hombre-campo', 'hombre-playa', 'hombre-traje', 'hombre-obrero', 'hombre-punk'];
var SKIN_M = ['mujer-casual', 'mujer-punk', 'mujer-traje', 'mujer-obrera', 'mujer-formal'];
var SKIN_ALL = SKIN_H.concat(SKIN_M, ['policia']);
// edad de la piel de cada tipo (las texturas de piel de MakeHuman cambian con la edad)
var SKIN_AGE = { 'hombre-campo': 'old', 'hombre-traje': 'middleage', 'hombre-obrero': 'middleage', 'mujer-traje': 'middleage', 'mujer-formal': 'old' };
// ============ vecinos realistas (MakeHuman CC0 + animaciones de Quaternius CC0; ver CREDITOS.md) ============
// Cada tipo es un GLB con cuerpo, ropa, pelo, esqueleto y sus animaciones. La ropa y el pelo vienen en gris
// y se tiñen con los colores de cada vecino (_part: 1 piel, 2 pelo, 3 parte de arriba, 4 parte de abajo;
// _k corrige lo clara que es cada parte en la textura). La piel se elige por el tono del vecino.
// Los modelos se bajan solo cuando hace falta uno de ese tipo cerca: no se cargan los 40 MB de golpe.
// mujeres del juego (el resto de personajes con nombre son hombres; la gente de la calle va al azar)
function esMujer(name) { return /^La /.test(name || '') || ['María Lastras', 'Rocío'].includes(name); }
function skinLoad() { SKIN.ready = !!(THREE.GLTFLoader && THREE.SkeletonUtils); if (!SKIN.ready) return; skinModel('hombre-sudadera'); for (const g of PEOPLE) skinUpgrade(g); }
// En el móvil, ropa y piel a 512: con los 12 tipos de vecino a 1024 se iban unos 250 MB en la gráfica y otro tanto en imágenes sueltas,
// y Safari acababa cerrando el juego al rato de dar vueltas por el pueblo.
function texMovil(t) {
  const im = t && t.image; if (!TOUCH || !im || !(im.width > 512)) return;
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.max(1, Math.round(im.height * 512 / im.width));
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
  t.image = c; t.needsUpdate = true; if (im.close) im.close();
}
function skinModel(n) {
  if (SKIN.models[n]) return SKIN.models[n];
  if (SKIN.loading[n] || !SKIN.ready) return null; SKIN.loading[n] = true;
  new THREE.GLTFLoader().load('gente/' + n + '.glb', g => {
    const root = g.scene, meshes = []; root.traverse(o => { if (o.isSkinnedMesh) meshes.push(o); });
    const box = new THREE.Box3().setFromObject(root), h = box.max.y - box.min.y;
    for (const m of meshes) texMovil(m.material.map);
    const clips = {}; for (const c of g.animations) clips[c.name] = c;
    if (!clips.Idle || !clips.Walk) { console.warn('vecino sin animaciones', n); return; } // copia vieja en caché
    SKIN.models[n] = { root, meshes, clips, k: h > 1.3 && h < 2.1 ? 1 : 1.76 / h, fem: n.startsWith('mujer'), age: SKIN_AGE[n] || 'young' };
  }, undefined, e => { console.warn('vecino no disponible', n, e); });
  return null;
}
function skinHash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
function skinName(L) {
  const o = L[4] || {}, h = skinHash(L.slice(0, 4).join('') + (o.cap || ''));
  const fem = o.mujer !== undefined ? o.mujer : (o.cap || o.belt ? false : h % 3 === 0); // de uniforme o con gorra: hombre
  return o.modelo || (o.belt ? 'policia' : fem ? SKIN_M[h % SKIN_M.length] : SKIN_H[h % SKIN_H.length]);
}
function skinGeo(name, i, L) {
  const key = name + '|' + i + '|' + L.slice(0, 4).join('|'); if (SKIN.geo[key]) return SKIN.geo[key];
  const src = SKIN.models[name].meshes[i].geometry, g = new THREE.BufferGeometry();
  for (const k in src.attributes) if (k !== 'color') g.setAttribute(k, src.attributes[k]);
  g.setIndex(src.index); g.boundingSphere = src.boundingSphere; g.boundingBox = src.boundingBox;
  const part = src.attributes._part, kk = src.attributes._k, n = src.attributes.position.count, c = new Float32Array(n * 3);
  const pal = [null, null, col(L[3]), col(L[0]), col(L[2])];
  for (let v = 0; v < n; v++) {
    const p = part ? pal[Math.round(part.getX(v))] : null, k = kk ? kk.getX(v) : 1;
    if (p) { c[v * 3] = p.r * k; c[v * 3 + 1] = p.g * k; c[v * 3 + 2] = p.b * k; } else c[v * 3] = c[v * 3 + 1] = c[v * 3 + 2] = 1;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return SKIN.geo[key] = g;
}
function skinTone(L) { const c = col(L[1]), l = c.r * .3 + c.g * .59 + c.b * .11; return l > .6 ? 'clara' : l > .4 ? 'media' : 'oscura'; }
function skinTex(file) {
  if (SKIN.tex[file]) return SKIN.tex[file];
  const t = new THREE.TextureLoader().load('gente/piel/' + file, texMovil); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return SKIN.tex[file] = t;
}
function skinMat(name, i, skinFile) {
  const key = name + '|' + i + '|' + (skinFile || ''); if (SKIN.mats[key]) return SKIN.mats[key];
  const m0 = SKIN.models[name].meshes[i].material, alpha = m0.alphaTest > 0 || m0.transparent;
  if (m0.map) m0.map.colorSpace = THREE.SRGBColorSpace;
  return SKIN.mats[key] = new THREE.MeshLambertMaterial({ map: skinFile ? skinTex(skinFile) : m0.map, vertexColors: true, alphaTest: alpha ? .5 : 0, side: alpha ? THREE.DoubleSide : THREE.FrontSide });
}
function skinUpgrade(g) { if (SKIN.ready && g.userData.look && !g.userData.sk) g.userData.sk = { on: false }; }
// el cuerpo animado solo existe mientras la persona está cerca y se ve: los huesos cuestan aunque no se dibujen
function skinBuild(g) {
  const L = g.userData.look, name = skinName(L), M = SKIN.models[name];
  const root = THREE.SkeletonUtils.clone(M.root), meshes = []; root.traverse(q => { if (q.isSkinnedMesh) meshes.push(q); });
  const bald = L[3] === L[1], skinFile = skinTone(L) + '-' + (M.fem ? 'm' : 'h') + '-' + M.age + '.jpg';
  meshes.forEach((mesh, i) => {
    const src = M.meshes[i], part = src.geometry.attributes._part, p0 = part ? Math.round(part.getX(0)) : 0;
    mesh.geometry = skinGeo(name, i, L); mesh.material = skinMat(name, i, p0 === 1 ? skinFile : null);
    mesh.castShadow = true; mesh.frustumCulled = false; if (p0 === 2 && bald && !/brow/.test(src.name)) mesh.visible = false;
  });
  root.scale.multiplyScalar(M.k);
  const bones = {}; root.traverse(q => { if (q.isBone) bones[q.name] = q; });
  const mixer = new THREE.AnimationMixer(root), act = {};
  for (const k in M.clips) { act[k] = mixer.clipAction(M.clips[k]); act[k].play(); act[k].weight = 0; }
  // las piernas y brazos viejos: [0] es el lado derecho del personaje, [1] el izquierdo
  Object.assign(g.userData.sk, { root, mixer, act, bones, name, idle: Math.random() * 2, map: [
    [g.userData.legs[0], bones.thigh_r], [g.userData.legs[1], bones.thigh_l],
    [g.userData.knees[0], bones.calf_r], [g.userData.knees[1], bones.calf_l],
    [g.userData.arms[0], bones.upperarm_r], [g.userData.arms[1], bones.upperarm_l]] });
}
// cada esqueleto guarda una textura en la gráfica: se suelta al alejarse (three la vuelve a crear sola si hace falta)
function skinFree(g) { const k = g.userData.sk; if (k && k.root) k.root.traverse(q => { if (q.isSkinnedMesh) q.skeleton.dispose(); }); }
function skinSet(g, on) {
  const k = g.userData.sk;
  if (on && !k.root) { if (!skinModel(skinName(g.userData.look))) return; skinBuild(g); }
  k.on = on;
  if (on) g.add(k.root); else if (k.root) { g.remove(k.root); skinFree(g); }
  for (const ch of g.children) if (ch !== k.root && ch.isMesh) ch.visible = !on;
  for (const l of g.userData.legs.concat(g.userData.arms)) l.visible = !on;
  g.userData.far = undefined; // que updKnees vuelva a decidir qué piezas viejas se ven
}
var _skV = new THREE.Vector3();
function skinNear(g) {
  if (!g.visible) return false;
  const p = g.parent === scene ? g.position : g.getWorldPosition(_skV);
  return p.distanceToSquared(camera.position) < (TOUCH ? 4900 : 10000);
}
var _skQ = new THREE.Quaternion(), _skP = new THREE.Quaternion(), _skR = new THREE.Quaternion(), _skA = new THREE.Vector3();
// la cadera de las piezas viejas está a 0,88 m: al sentarse, el modelo nuevo se sube o baja para que el asiento cuadre
function skinHips(k, target) {
  const pel = k.bones.pelvis; if (!pel) return;
  k.root.position.y = 0; k.root.updateMatrixWorld(true);
  const gy = k.root.parent ? k.root.parent.getWorldPosition(_skV).y : 0, py = pel.getWorldPosition(new THREE.Vector3()).y - gy;
  k.root.position.y = (target - py) / (k.root.parent ? k.root.parent.getWorldScale(_skV).y : 1);
}
function skinPose(g, dt) {
  const k = g.userData.sk, w = g.userData.walk, A = k.act;
  const set = (name, t) => { for (const n in A) A[n].weight = n === name ? 1 : 0; if (A[name]) A[name].time = t; };
  const loop = (name, sp = 1) => { k.t = (k.t || 0) + dt * sp; const c = A[name].getClip(); set(name, k.t % c.duration); };
  const pose = g.userData.pose;
  if (pose && (A[pose] || pose === 'Scooter')) { // postura pedida por el juego: conducir, en moto, en patinete, sentado...
    if (pose === 'Scooter') { set('Idle', 1); k.mixer.update(0); k.root.position.y = 0; armsTo(k, -.95, .5); return; }
    if (pose === 'Death') { k.t = Math.min((k.t || 0) + dt, A.Death.getClip().duration - .01); set('Death', k.t); } else loop(pose, pose === 'Drive' ? .4 : 1);
    k.mixer.update(0); if (pose === 'Sit' || pose === 'SitTalk') skinHips(k, g.userData.seatHip || .88); else if (pose === 'Drive' && g.userData.seatHip !== undefined) skinHips(k, g.userData.seatHip); else k.root.position.y = 0;
    return;
  }
  k.root.position.y = 0;
  if (w && SKIN.frame - w.f <= 1) { // el juego llamó a animWalk: andar, correr o estar quieto con su animación
    const _ph = k.lastPh; k.lastPh = w.ph; k.lastPh0 = _ph;
    if (w.punch > 0 && A.Punch_Right) set('Punch_Right', (1 - w.punch / .3) * A.Punch_Right.getClip().duration * .7);
    else if (w.amp > .05) {
      const rate = dt > 0 && k.lastPh0 !== undefined ? (w.ph - k.lastPh0) / dt : 0; k.rate = lerp(k.rate || rate, rate, .2);
      const run = k.rate > 15 && A.Jog, c = run ? A.Jog : A.Walk; set(run ? 'Jog' : 'Walk', ((w.ph / 6.2832 * (run ? 1.6 : 1)) % 1 + 1) % 1 * c.getClip().duration);
    }
    else { k.idle += dt; set('Idle', k.idle % A.Idle.getClip().duration); }
    k.mixer.update(0); return;
  }
  const [l1, l2] = g.userData.legs, [a1, a2] = g.userData.arms;
  if (A.Drive && l1.rotation.x < -.9 && l2.rotation.x < -.9 && a1.rotation.x < -1 && a2.rotation.x < -1) { loop('Drive', .4); k.mixer.update(0); skinHips(k, .88); return; }
  if (A.Sit && l1.rotation.x < -1.15 && l2.rotation.x < -1.15) { loop('Sit', 1); k.mixer.update(0); skinHips(k, .88 - .06); return; } // sentado en un banco, en el bar...
  // otra postura puesta a mano: la de reposo más los giros de las piezas viejas
  k.idle += dt; set('Idle', k.idle % A.Idle.getClip().duration); k.mixer.update(0);
  k.root.updateMatrixWorld(true); k.root.getWorldQuaternion(_skR);
  for (const [o, b] of k.map) {
    const t = o.rotation.x; if (!b || Math.abs(t) < .02) continue;
    b.parent.getWorldQuaternion(_skP); _skA.set(1, 0, 0).applyQuaternion(_skR).applyQuaternion(_skP.invert());
    b.quaternion.premultiply(_skQ.setFromAxisAngle(_skA, t)); b.updateMatrixWorld(true);
  }
}
// brazos hacia delante (manillar del patinete): giro alrededor del eje lateral del cuerpo
function armsTo(k, fwd, bend) {
  k.root.updateMatrixWorld(true); k.root.getWorldQuaternion(_skR);
  for (const s of ['l', 'r']) for (const [bn, a] of [['upperarm_' + s, fwd], ['lowerarm_' + s, -bend]]) {
    const b = k.bones[bn]; if (!b) continue;
    b.parent.getWorldQuaternion(_skP); _skA.set(1, 0, 0).applyQuaternion(_skR).applyQuaternion(_skP.invert());
    b.quaternion.premultiply(_skQ.setFromAxisAngle(_skA, a)); b.updateMatrixWorld(true);
  }
}
const peds = [];
function newPed() {
  const g = personMesh(pickM(SHIRTS), pickM(SKINS), pickM(PANTS), pickM(['#2b1d14', '#5a3a22', '#111', '#a67c52', '#ccc']));
  return { g, x: 0, z: 0, ox: 0, oz: 0, yaw: 0, st: 'walk', t: 0, seg: null, fromA: true, side: 1, sp: mr(1.1, 1.5), ph: Math.random() * 6, vx: 0, vz: 0, y: 0, vy: 0, tm: 0, hp: 30 };
}
function pedOnSeg(p, r) { p.hp = 30; p.down0 = 0; p.seg = r.s; p.fromA = Math.random() < .5; p.t = p.fromA ? r.t : r.s.len - r.t; p.side = Math.random() < .5 ? 1 : -1; p.st = 'walk'; p.ox = p.oz = 0; p.y = 0; p.g.rotation.set(0, 0, 0); p.g.visible = true; }
function pedPos(p) {
  const s = p.seg, d = p.fromA ? 1 : -1, dx = s.dx * d, dz = s.dz * d, sx = p.fromA ? s.ax : s.bx, sz = p.fromA ? s.az : s.bz;
  const off = (s.type === 'pedestrian' ? s.w / 2 - 1 : s.w / 2 + .9) * p.side;
  return [sx + dx * p.t - dz * off, sz + dz * p.t + dx * off, Math.atan2(dx, dz)];
}
function pedNormal(p) { const s = p.seg, d = p.fromA ? 1 : -1; return [-s.dz * d * p.side, s.dx * d * p.side]; }
function updPed(p, dt) {
  if (p.st === 'down') {
    p.tm -= dt; p.vy -= 20 * dt; p.y += p.vy * dt; if (p.y < 0) { p.y = 0; p.vy = 0; p.vx *= .4; p.vz *= .4; }
    p.x += p.vx * dt; p.z += p.vz * dt; p.vx *= Math.exp(-3 * dt); p.vz *= Math.exp(-3 * dt);
    if (collideCircle(p, .3, 0)) { p.vx *= .3; p.vz *= .3; }
    p.g.rotation.x = lerp(p.g.rotation.x, -Math.PI / 2, 1 - Math.exp(-6 * dt));
    p.g.position.set(p.x, hgt(p.x, p.z) + p.y + .15, p.z);
    if (p.tm < 0) { const r = spawnPoint(80, 160, false); if (r) pedOnSeg(p, r); }
    return;
  }
  // solo se apartan si un coche viene de verdad hacia ellos
  let threat = false;
  for (const c of cars) {
    if (c.mode === 'parked') continue; const sp = Math.hypot(c.vx, c.vz); if (sp < 4) continue;
    const dx = p.x - c.x, dz = p.z - c.z; if (Math.abs(dx) > 16 || Math.abs(dz) > 16) continue;
    const ux = c.vx / sp, uz = c.vz / sp, a = dx * ux + dz * uz; if (a < -1 || a > Math.max(6, sp * 1.2)) continue;
    if (Math.abs(dx * uz - dz * ux) < 2.3) { threat = true; break; }
  }
  if (threat && p.st !== 'flee') { p.st = 'flee'; p.tm = 1.4; }
  const [nx, nz] = pedNormal(p);
  if (p.st === 'flee') { p.tm -= dt; if (p.ox * nx + p.oz * nz < .7) { p.ox += nx * 4 * dt; p.oz += nz * 4 * dt; } if (p.tm < 0 && !threat) p.st = 'walk'; }
  else { p.ox *= Math.exp(-1.2 * dt); p.oz *= Math.exp(-1.2 * dt); }
  const sp = p.st === 'flee' ? 0 : p.sp;
  p.t += sp * dt;
  if (p.t >= p.seg.len) {
    const s = p.seg, endN = nodes[p.fromA ? s.nb : s.na];
    const opts = endN.e.filter(e => e !== s); const e = opts.length ? pickM(opts) : s;
    p.t -= s.len; if (e === s) { p.fromA = !p.fromA; p.t = 0; p.side = -p.side; }
    else {
      const px = p.x, pz = p.z; p.seg = e; p.fromA = e.na === endN.id; p.t = Math.min(p.t, e.len * .5);
      let best = 1, bd = 1e9; for (const sd of [1, -1]) { p.side = sd; const [x, z] = pedPos(p); const d = Math.hypot(x - px, z - pz); if (d < bd) { bd = d; best = sd; } } p.side = best;
    }
  }
  const [x, z, yaw] = pedPos(p);
  const tx = x + p.ox, tz = z + p.oz, jump = Math.hypot(tx - p.x, tz - p.z);
  if (jump > .6 && jump < 25) { const k = Math.min(1, 2.2 * dt / jump); p.x += (tx - p.x) * k; p.z += (tz - p.z) * k; } else { p.x = tx; p.z = tz; }
  const mvYaw = jump > .6 && jump < 25 ? Math.atan2(tx - p.x, tz - p.z) : yaw;
  p.yaw = p.yaw + wrapA((p.st === 'flee' ? Math.atan2(nx, nz) : mvYaw) - p.yaw) * (1 - Math.exp(-8 * dt));
  p.ph += Math.max(sp, jump > .6 ? 2.2 : 0) * dt * 3.2;
  animWalk(p.g, p.ph, sp > 0 || jump > .6 ? .55 : 0);
  p.g.position.set(p.x, hgt(p.x, p.z) + .08, p.z); p.g.rotation.y = p.yaw;
}
function knock(p, c, sp) {
  const ux = c.vx / (sp || 1), uz = c.vz / (sp || 1), hv = Math.min(sp * .45, 7);
  p.st = 'down'; p.tm = 7; p.vx = ux * hv + mr(-1, 1); p.vz = uz * hv + mr(-1, 1); p.vy = Math.min(3.2, 1 + sp * .12); p.y = .1;
  p.g.rotation.y = Math.atan2(c.vx, c.vz) + Math.PI; sfxHit();
}

// ============ jugador ============
const player = { x: 0, z: 0, yaw: 0, vx: 0, vz: 0, car: null, g: null, ph: 0, hitCd: 0, punchT: 0, punchCd: 0 };
player.g = personMesh(S.shirt || '#f2f2f2', '#e0ac83', S.pant || '#1e3a5f', S.hair || '#2b1d14', { modelo: 'hombre-sudadera' });
const camS = { x: 0, y: 30, z: 30, yaw: 0, pitch: .32, drag: false, lastLook: 0, dist: 6 };

// ============ peleas ============
const brawlers = [];
let camShake = 0;
const BACK_MAT = {};
function backLabel(g, gc) {
  const k = gc ? 'gc' : 'pol';
  if (!BACK_MAT[k]) { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const x = cv.getContext('2d');
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (gc) { x.font = 'bold 40px Arial'; x.fillText('GUARDIA', 128, 28); x.fillText('CIVIL', 128, 70); } else { x.fillStyle = '#ffd400'; x.font = 'bold 56px Arial'; x.fillText('POLICÍA', 128, 50); }
    const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; BACK_MAT[k] = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.3, .115), BACK_MAT[k]); m.position.set(0, 1.27, -.128); m.rotation.y = Math.PI; m.rotation.x = -.06; g.add(m);
}
function newCop(x, z, gc) {
  const g = personMesh(gc ? '#2f5d3a' : '#1f3a78', pickM(SKINS), gc ? '#2a4a30' : '#16264d', '#1b130d', { cap: gc ? '#22452b' : '#132a5c', belt: '#111' });
  const b = { g, x, z, yaw: 0, hp: 100, st: 'fight', cd: mr(.5, 1.5), ph: Math.random() * 6, punchT: 0, vx: 0, vz: 0, y: 0, vy: 0, tm: 0, cop: true, gc, hx: x, hz: z };
  backLabel(g, gc);
  g.position.set(x, hgt(x, z), z); brawlers.push(b); return b;
}
function clearBrawlers() { for (const b of [...brawlers]) if (b.mission) { scene.remove(b.g); brawlers.splice(brawlers.indexOf(b), 1); } }
function hitPerson(o, fromX, fromZ, dmg) {
  const dx = o.x - fromX, dz = o.z - fromZ, d = Math.hypot(dx, dz) || 1;
  if (o.st === 'patrol') { o.st = 'fight'; crime(1, 1); } if (o.st === 'idle') o.st = 'fight';
  o.hp = (o.hp ?? 30) - dmg; o.vx = dx / d * 4; o.vz = dz / d * 4;
  uiSnd('punch');
  if (o.hp <= 0) { if (!o.down0) { o.down0 = 1; gangAdd(o.cop ? 7 : o.gang ? 2 : 4); } o.st = 'down'; o.tm = o.cop ? 1e9 : 8; o.vy = 3; o.y = .1; o.g.rotation.y = Math.atan2(-dx, -dz); }
  else if (!o.cop) { o.st = 'flee'; o.tm = 1.2; }
}
function playerPunch() {
  if (player.car || player.punchCd > 0 || S.over > 0) return;
  if (fireOn && fires.some(f => Math.hypot(f.x - player.x, f.z - player.z) < 10)) { player.punchCd = .25; return sprayWater(); }
  if ((WEAP[S.eq] || {}).gun) return shoot();
  if (S.eq === 'taser') return useTaser();
  player.punchCd = .38; player.punchT = .3;
  if (ball.F && Math.hypot(ball.x - player.x, ball.z - player.z) < 1.6) { const a = Math.atan2(ball.x - player.x, ball.z - player.z); ball.vx = Math.sin(a) * 17 * fxS.str; ball.vz = Math.cos(a) * 17 * fxS.str; ball.vy = 4; beep(120, .08, 'sine', .25); return; }
  const f0 = Math.sin(player.yaw), f1 = Math.cos(player.yaw);
  let best = null, bd = 9;
  for (const o of [...brawlers, ...peds, ...charList()]) {
    if (o.st === 'down' || o.knock > 0 || (o.room || null) !== (S.inside || null)) continue;
    const dx = o.x - player.x, dz = o.z - player.z, d = Math.hypot(dx, dz);
    const sc = d - ((dx * f0 + dz * f1) / (d || 1)) * .6;
    if (d < ((WEAP[S.eq] || {}).reach || 2.3) && sc < bd) { bd = sc; best = o; }
  }
  if (!best) { beep(70, .06, 'sine', .15); return; }
  player.yaw = Math.atan2(best.x - player.x, best.z - player.z);
  if (best.isChar) { best.knock = 4; hint(best.name + ': ' + pickM(['¡Eh, tranquilo, que soy yo!', '¿Pero tú estás tonto o qué?', '¡Que se lo digo a tu madre!']), 2.2); camShake = .2; return; }
  hitPerson(best, player.x, player.z, (best.cop ? mr(22, 30) : best.gang ? mr(20, 28) : 40) * fxS.str * ((WEAP[S.eq] || {}).mult || 1));
  camShake = .25;
  if (!best.cop && Math.random() < .35) crime(1);
}
function doBust() { S.bust = 0; S.money = Math.max(0, Math.round(S.money * .9)); updMoney(); save(); for (const b of [...brawlers]) if (b.temp) { scene.remove(b.g); brawlers.splice(brawlers.indexOf(b), 1); } respawn('gc', 'DETENIDO', 'Te han dado una paliza y te han detenido. Pierdes el 10 %'); }
function updBrawlers(dt) {
  for (const b of [...brawlers]) if (b.temp && (Math.hypot(player.x - b.x, player.z - b.z) > 120 || (S.wanted === 0 && b.st !== 'fight'))) { scene.remove(b.g); brawlers.splice(brawlers.indexOf(b), 1); }
  for (const b of brawlers) {
    const dP = Math.hypot(player.x - b.x, player.z - b.z);
    b.g.visible = dP < 260 && (b.room || null) === (S.inside || null);
    if (!b.mission && dP > 320) continue;
    if (b.st === 'down' || b.st === 'stun') {
      b.vy -= 20 * dt; b.y = Math.max(0, b.y + b.vy * dt); b.x += b.vx * dt; b.z += b.vz * dt; b.vx *= Math.exp(-3 * dt); b.vz *= Math.exp(-3 * dt);
      b.g.rotation.x = lerp(b.g.rotation.x, -Math.PI / 2, 1 - Math.exp(-8 * dt)); b.g.position.set(b.x, bY(b) + b.y + .15, b.z);
      if (b.st === 'stun') { b.tm -= dt; if (b.tm <= 0) { b.st = 'fight'; b.g.rotation.x = 0; } continue; }
      if (!b.dropped) { b.dropped = true; const r = Math.random(); if (b.cop) dropPickup(b.x + .6, b.z, b.gc ? (r < .6 ? 'pistola' : 'porra') : (r < .5 ? 'taser' : 'porra')); else if (b.gang) dropPickup(b.x + .6, b.z, 'money'); }
      if (b.temp) continue;
      if (!b.mission && !b.evt) { b.respawnT = (b.respawnT ?? 100) - dt; if (b.respawnT <= 0 && dP > 60) { b.respawnT = 100; b.hp = b.cop ? 100 : 70; b.st = b.cop ? 'patrol' : 'idle'; b.x = b.hx; b.z = b.hz; b.g.rotation.x = 0; b.dropped = false; } }
      continue;
    }
    if ((b.room || null) !== (S.inside || null)) continue;
    if (b.st === 'flee2') continue;
    const dx = player.x - b.x, dz = player.z - b.z, d = Math.hypot(dx, dz);
    if (b.st === 'check') { if (S.wanted > 0 && d < 25) b.st = 'fight'; else { animWalk(b.g, 0, 0); b.g.position.set(b.x, bY(b) + .08, b.z); b.g.rotation.y = b.yaw; continue; } }
    if (b.st === 'patrol' || b.st === 'idle') {
      if (b.st === 'patrol' && S.wanted > 0 && d < 22) { b.st = 'fight'; hint('¡Alto, policía!', 1.5); }
      else if (b.st === 'idle' && d < 20 && !player.car) { b.st = 'fight'; hint('Pelayero: «' + pickM(PEL_TAUNT) + '»', 2.5); }
      else {
        if (!b.wp || Math.hypot(b.wp.x - b.x, b.wp.z - b.z) < .5) b.wp = { x: b.hx + mr(-14, 14), z: b.hz + mr(-14, 14) };
        const a = Math.atan2(b.wp.x - b.x, b.wp.z - b.z); b.yaw = b.yaw + wrapA(a - b.yaw) * (1 - Math.exp(-5 * dt));
        b.x += Math.sin(b.yaw) * 1.2 * dt; b.z += Math.cos(b.yaw) * 1.2 * dt; collideCircle(b, .4, 0);
        b.ph += dt * 3.5; animWalk(b.g, b.ph, .5); b.g.position.set(b.x, bY(b) + .08, b.z); b.g.rotation.y = b.yaw; continue;
      }
    }
    b.yaw = b.yaw + wrapA(Math.atan2(dx, dz) - b.yaw) * (1 - Math.exp(-10 * dt));
    b.cd -= dt; b.punchT -= dt;
    let sp = 0;
    if (player.car) sp = d > 3 ? 4 : 0;
    else if (d > 1.15) sp = d > 6 ? 4.2 : 2.6;
    else if (b.cd <= 0 && S.over <= 0) { b.cd = mr(.9, 1.5); b.punchT = .3; S.hp -= b.armed ? mr(10, 14) : mr(5, 9);
      if (b.cop && !b.mission && S.wanted > 0 && S.hp < 30) { doBust(); } player.x += dx / (d || 1) * .35; player.z += dz / (d || 1) * .35; camShake = .3; uiSnd('hurt'); }
    b.x += (Math.sin(b.yaw) * sp + b.vx) * dt; b.z += (Math.cos(b.yaw) * sp + b.vz) * dt; b.vx *= Math.exp(-6 * dt); b.vz *= Math.exp(-6 * dt);
    for (const o of brawlers) if (o !== b && o.st !== 'down') { const ex = b.x - o.x, ez = b.z - o.z, e = Math.hypot(ex, ez); if (e < .9 && e > 1e-3) { b.x += ex / e * (.9 - e) * .5; b.z += ez / e * (.9 - e) * .5; } }
    collideCircle(b, .4, 0);
    b.ph += sp * dt * 3;
    animWalk(b.g, b.ph, sp > 0 ? .6 : 0, b.punchT);
    b.g.position.set(b.x, bY(b) + .08, b.z); b.g.rotation.y = b.yaw;
    for (const c of cars) { const s2 = Math.hypot(c.vx, c.vz); if (s2 < 5) continue; for (const [cx, cz] of carCircles(c)) if (Math.hypot(b.x - cx, b.z - cz) < 1.5) { b.hp = 0; b.st = 'down'; b.vx = c.vx * .6; b.vz = c.vz * .6; b.vy = 5; sfxHit(); break; } }
  }
}
// Parque de la Bola: bola de granito, bancos, farolas y los colegas
let parkBenches = [];
function buildBolaPark() {
  const p = POI.bola2, G = new GB(), GS = new GB(), wood = col('#7a5232'), iron = col('#2b2b2b'), Y = hgt(p.x, p.z);
  GS.box(p.x, Y - 1, p.z, 1.6, 1.9, 1.6, 1, 0, WHITE, WHITE, 'auto');
  const sph = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 3), new THREE.MeshLambertMaterial({ color: 0xd2c9b9, map: stoneTex }));
  sph.position.set(p.x, Y + 2.4, p.z); sph.castShadow = true; scene.add(sph); addCirc(p.x, p.z, 1.8, Y + 4);
  const benches = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * 6.283 + .3, x = p.x + Math.cos(a) * 9, z = p.z + Math.sin(a) * 9, c = -Math.sin(a), s = Math.cos(a), y = hgt(x, z);
    G.box(x, y + .42, z, 1, .07, .25, c, s, wood); G.box(x + Math.cos(a) * .22, y + .5, z + Math.sin(a) * .22, 1, .4, .04, c, s, wood);
    G.box(x + c * .85, y - .2, z + s * .85, .05, .62, .22, c, s, iron); G.box(x - c * .85, y - .2, z - s * .85, .05, .62, .22, c, s, iron);
    benches.push({ x, z, a, y });
  }
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + 1, x = p.x + Math.cos(a) * 14, z = p.z + Math.sin(a) * 14, y = hgt(x, z); G.box(x, y - .2, z, .08, 3.8, .08, 1, 0, iron); G.box(x, y + 3.6, z, .25, .3, .25, 1, 0, col('#f6e7b0')); addCirc(x, z, .15, y + 3.6); lampPos.push([x, y + 3.75, z]); }
  const path = new GB();
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + .8, c = Math.cos(a), s = Math.sin(a); for (let t = 2.2; t < 29; t += 3) { const t2 = Math.min(t + 3, 29); const P = (q, l) => { const x = p.x + c * q - s * l, z = p.z + s * q + c * l; return [x, hgt(x, z) + .18, z]; }; path.face([P(t, -1.2), P(t2, -1.2), P(t2, 1.2), P(t, 1.2)], col('#cdb184'), null, [p.x, Y - 50, p.z]); } }
  addMesh(G, matV); addMesh(GS, matStone); addMesh(path, matPaint, false);
  parkBenches = benches;
  const lb = textSprite('Parque de la Bola', 1); lb.position.set(p.x, Y + 7, p.z); scene.add(lb); labels.push(lb);
}

// =====================================================================
//  EXTRAS · plataformas, interiores, tiendas, inventario, armas, efectos,
//  gente del pueblo, polideportivo, iglesia y detalles de calle
// =====================================================================
const plats = [], pGrid = new Grid(30);
function addPlat(p) { if (p.y1 === undefined) p.y1 = p.y0; if (p.c === undefined) { p.c = 1; p.s = 0; } plats.push(p); const r = Math.hypot(p.hw, p.hd); pGrid.add(p.x - r, p.z - r, p.x + r, p.z + r, p); return p; }
let lastPlat = null;
function groundAt(x, z, curY) {
  let best = hgt(x, z), bp = null;
  pGrid.each(x - 1, z - 1, x + 1, z + 1, p => {
    const lx = (x - p.x) * p.c + (z - p.z) * p.s, lz = -(x - p.x) * p.s + (z - p.z) * p.c;
    if (Math.abs(lx) <= p.hw && Math.abs(lz) <= p.hd) { const y = lerp(p.y0, p.y1, (lx + p.hw) / (2 * p.hw)); if (y <= curY + .8 && y > best) { best = y; bp = p; } }
  });
  lastPlat = bp; return best;
}
function clampToPlat(p) {
  const lx = (player.x - p.x) * p.c + (player.z - p.z) * p.s, lz = -(player.x - p.x) * p.s + (player.z - p.z) * p.c;
  const cx = clamp(lx, -p.hw + .35, p.hw - .35), cz = clamp(lz, -p.hd + .35, p.hd - .35);
  if (cx !== lx || cz !== lz) { player.x = p.x + cx * p.c - cz * p.s; player.z = p.z + cx * p.s + cz * p.c; }
}

// ---------- objetos, drogas y efectos ----------
const ITEMS = {
  maria: { n: 'Marihuana', p: 20, k: 'droga', fx: 'maria' },
  polen: { n: 'Polen sucio', p: 15, k: 'droga', fx: 'polen' },
  dry: { n: 'Dry', p: 30, k: 'droga', fx: 'dry' },
  coca: { n: 'Cocaína', p: 60, k: 'droga', fx: 'coca' },
  globos: { n: 'Bombona de globos', p: 40, k: 'droga', fx: 'globos' },
  popper: { n: 'Popper', p: 15, k: 'droga', fx: 'popper' },
  pastis: { n: 'Pastillas', p: 25, k: 'droga', fx: 'pastis' },
  cristal: { n: 'Cristal', p: 80, k: 'droga', fx: 'cristal' },
  cana: { n: 'Caña', p: 2, k: 'bebida', fx: 'alcohol' },
  cerveza: { n: 'Tercio', p: 3, k: 'bebida', fx: 'alcohol' },
  cubata: { n: 'Cubata', p: 7, k: 'bebida', fx: 'cubata' },
  chupito: { n: 'Chupito', p: 3, k: 'bebida', fx: 'alcohol' },
  cafe: { n: 'Café', p: 1.5, k: 'bebida', hp: 5, tox: -.08 },
  agua: { n: 'Agua', p: 1, k: 'bebida', hp: 3, tox: -.12 },
  bebidaE: { n: 'Bebida energética', p: 2, k: 'bebida', hp: 5, fx: 'energia' },
  tapa: { n: 'Tapa de oreja', p: 3, k: 'comida', hp: 15 },
  bocata: { n: 'Bocata de calamares', p: 5, k: 'comida', hp: 30 },
  burger: { n: 'Hamburguesa', p: 6, k: 'comida', hp: 40 },
  patatas: { n: 'Patatas bravas', p: 4, k: 'comida', hp: 20 },
  refresco: { n: 'Refresco', p: 2, k: 'bebida', hp: 5 },
  botiquin: { n: 'Botiquín', p: 25, k: 'comida', hp: 100 },
  rasca: { n: 'Rasca', p: 2, k: 'otro' },
  litrona: { n: 'Litrona', p: 2, k: 'bebida', fx: 'cubata' },
  municion: { n: 'Munición (12 balas)', p: 30, k: 'otro' },
};
const FX = {
  maria: { dur: 45, time: .85, spd: .9, sat: 1.5, wob: .3, col: 'rgba(60,200,80,.10)', hp: 5, tox: .18, msg: 'Todo va más despacio… y te ha entrado un hambre…' },
  polen: { dur: 50, time: .8, spd: .85, sat: 1.2, sep: .5, wob: .4, col: 'rgba(150,110,40,.14)', tox: .22, msg: 'El polen pega sucio: te pesan los párpados' },
  dry: { dur: 40, time: .75, spd: .8, sat: 1.8, blur: 1.2, wob: .6, col: 'rgba(40,220,120,.14)', tox: .3, msg: 'El dry pega fuerte: todo da vueltas' },
  coca: { dur: 35, time: 1.12, spd: 1.35, str: 1.5, con: 1.3, shake: .12, col: 'rgba(255,255,255,.06)', tox: .35, crash: 15, msg: 'Te sientes invencible (no lo eres)' },
  globos: { dur: 10, time: .7, wob: 1.4, blur: 2, fovp: 12, col: 'rgba(120,120,255,.15)', tox: .1, wah: 1, msg: 'Wa-wa-wa-wa…' },
  popper: { dur: 7, blur: 1.5, con: 1.4, col: 'rgba(255,40,40,.18)', hp: -5, tox: .12, pulse: 1, msg: '¡Subidón a la cabeza!' },
  pastis: { dur: 60, hueSpin: 1, sat: 2, spd: 1.1, col: 'rgba(255,0,200,.08)', tox: .3, dance: 1, msg: 'La música suena increíble' },
  cristal: { dur: 45, time: 1.22, spd: 1.5, str: 2, con: 1.5, shake: .22, hueSpin: .3, tox: .5, crash: 35, msg: 'Velocidad absoluta… esto va a pasar factura' },
  alcohol: { dur: 40, wob: .35, blur: .4, col: 'rgba(255,200,80,.05)', tox: .08, msg: 'Fresquita…' },
  cubata: { dur: 60, wob: .6, blur: .7, col: 'rgba(255,170,60,.07)', tox: .15, str: 1.15, msg: 'El cubata entra solo' },
  energia: { dur: 30, spd: 1.15, tox: .03, msg: '¡Alas!' },
};
const fxS = { list: [], time: 1, spd: 1, str: 1, wob: 0, shake: 0, fovp: 0, dance: 0, filter: '' };
function addFx(id) {
  const d = FX[id]; const ex = fxS.list.find(f => f.id === id);
  if (ex) ex.t = Math.min(ex.t, 2); else fxS.list.push({ id, t: 0 });
  S.tox += d.tox || 0; if (d.hp) S.hp = clamp(S.hp + d.hp, 0, 100);
  hint(d.msg, 3);
  if (S.tox > .7) setTimeout(() => hint('Vas muy pasado. Mejor para ya.', 3), 3200);
}
function updFx(rdt) {
  let time = 1, spd = 1, str = 1, sat = 1, hue = 0, blur = 0, con = 1, sep = 0, wob = 0, shake = 0, fovp = 0, colr = null, dance = 0, wah = 0;
  const T = performance.now() / 1000;
  for (const f of [...fxS.list]) {
    const d = FX[f.id]; f.t += rdt;
    if (f.t >= d.dur) { fxS.list.splice(fxS.list.indexOf(f), 1); if (d.crash) { S.hp -= d.crash; hint('Bajón: te encuentras fatal', 2.5); } continue; }
    const k = Math.min(1, f.t / 2, (d.dur - f.t) / 3);
    time *= lerp(1, d.time ?? 1, k); spd *= lerp(1, d.spd ?? 1, k); str *= lerp(1, d.str ?? 1, k);
    sat *= lerp(1, d.sat ?? 1, k); con *= lerp(1, d.con ?? 1, k); sep += (d.sep || 0) * k;
    blur += (d.blur || 0) * k * (d.pulse ? .5 + .5 * Math.sin(T * 6) : 1);
    if (d.hueSpin) hue += ((T * 120 * d.hueSpin) % 360) * k;
    wob += (d.wob || 0) * k; shake += (d.shake || 0) * k; fovp += (d.fovp || 0) * k; dance += (d.dance || 0) * k; if (d.wah) wah = Math.max(wah, k);
    if (d.col) colr = d.col;
  }
  fxS.time = time; fxS.spd = spd * (1 + (S.sta - 1) * .5); fxS.str = str * S.str; fxS.wob = wob; fxS.shake = shake; fxS.fovp = fovp; fxS.dance = dance;
  const filt = fxS.list.length ? `saturate(${sat.toFixed(2)}) hue-rotate(${hue.toFixed(0)}deg) contrast(${con.toFixed(2)}) sepia(${sep.toFixed(2)}) blur(${blur.toFixed(1)}px)` : '';
  if (filt !== fxS.filter) { canvas.style.filter = filt; fxS.filter = filt; }
  $('fx').style.background = colr || 'transparent';
  if (AC && fxFilter) fxFilter.frequency.setTargetAtTime(wah > 0 ? 350 + 1500 * (.5 + .5 * Math.sin(T * 12)) : 20000, AC.currentTime, .03);
  if (shake > 0) camShake = Math.max(camShake, shake);
  S.tox = Math.max(0, S.tox - rdt * .012);
  if (S.tox > 1 && S.over <= 0) {
    S.tox = 0; fxS.list.length = 0; S.money = Math.max(0, S.money - 150); updMoney(); save();
    if (S.inside) exitRoom(true);
    respawn('salud', 'SOBREDOSIS', 'Te despiertas en el Centro de Salud. Factura: 150 €');
  }
}

// ---------- inventario y armas ----------
const WEAP = { puno: { n: 'Puños' }, porra: { n: 'Porra', mult: 1.9 }, taser: { n: 'Táser' }, pistola: { n: 'Pistola' } };
function addItem(id, n = 1) { if (id === 'municion') { S.ammo += 12 * n; S.weap.pistola = true; return; } S.inv[id] = (S.inv[id] || 0) + n; save(); }
function useItem(id) {
  if (!S.inv[id]) return; const it = ITEMS[id];
  if (id === 'rasca') { S.inv[id]--; const w = Math.random(); const prize = w < .02 ? 500 : w < .12 ? 20 : w < .3 ? 2 : 0; S.money += prize; updMoney(); hint(prize ? `¡Rasca premiado! +${prize} €` : 'Nada. Otra vez será.', 2.5); save(); renderInv(); return; }
  S.inv[id]--; if (!S.inv[id]) delete S.inv[id];
  if (it.hp) S.hp = clamp(S.hp + it.hp, 0, 100);
  if (it.tox) S.tox = Math.max(0, S.tox + it.tox);
  if (it.fx) addFx(it.fx); else hint('Has usado: ' + it.n, 2);
  beep(600, .06, 'triangle', .15); save(); renderInv();
}
function equip(w) { if (w !== 'puno' && !S.weap[w]) return; S.eq = w; updWeapHUD(); updHandMesh(); save(); }
function cycleWeap() { const order = ['puno', 'porra', 'taser', 'pistola'].filter(w => w === 'puno' || S.weap[w]); equip(order[(order.indexOf(S.eq) + 1) % order.length]); }
function updWeapHUD() {
  const w = $('weap'); w.innerHTML = ico(WEAP[S.eq].ic) + '<span>' + WEAP[S.eq].n + '</span>' + (S.eq === 'pistola' ? '<small>' + S.ammo + '</small>' : '');
  $('bPunch').textContent = S.eq === 'pistola' ? 'DISPARAR' : S.eq === 'taser' ? 'TÁSER' : 'PEGAR';
}
let handMesh = null;
function updHandMesh() {
  if (handMesh) { handMesh.parent && handMesh.parent.remove(handMesh); handMesh = null; }
  const arm = player.g.userData.arms[1]; if (S.eq === 'puno') return;
  const g = S.eq === 'porra' ? merge([[BOX, M4(0, 0, .25, 0, 0, 0, .06, .06, .6), col('#111')]]) : S.eq === 'taser' ? merge([[BOX, M4(0, 0, .12, 0, 0, 0, .08, .12, .22), col('#f1c40f')]]) : merge([[BOX, M4(0, 0, .12, 0, 0, 0, .06, .1, .24), col('#1a1a1a')], [BOX, M4(0, -.08, .02, 0, 0, 0, .05, .14, .06), col('#1a1a1a')]]);
  handMesh = new THREE.Mesh(g, matV); handMesh.position.set(0, -.62, .02); arm.add(handMesh);
}
function renderInv() {
  const L = $('invL'); if (!L) return;
  const rows = [];
  rows.push(`<li class="hd">Armas</li>`);
  for (const w of ['puno', 'porra', 'taser', 'pistola']) { if (w !== 'puno' && !S.weap[w]) continue; rows.push(`<li><b>${WEAP[w].n}</b>${w === 'pistola' ? ' · ' + S.ammo + ' balas' : ''} <button data-eq="${w}" class="sb">${S.eq === w ? 'En mano' : 'Equipar'}</button></li>`); }
  const ids = Object.keys(S.inv);
  rows.push(`<li class="hd">Objetos</li>`);
  if (!ids.length) rows.push('<li>No llevas nada. Compra en bares, tiendas… o en La Oficina de la Subida del Castillo.</li>');
  for (const id of ids) rows.push(`<li><b>${ITEMS[id].n}</b> × ${S.inv[id]} <button data-use="${id}" class="sb">Usar</button></li>`);
  L.innerHTML = rows.join('');
  $('invStats').textContent = `Fuerza ${S.str.toFixed(1)} · Aguante ${S.sta.toFixed(1)} · Salud ${Math.round(S.hp)} · Colocón ${Math.round(S.tox * 100)} % · Seguidores de Daperez ${S.fame}`;
  L.querySelectorAll('[data-use]').forEach(b => b.onclick = () => useItem(b.dataset.use));
  L.querySelectorAll('[data-eq]').forEach(b => b.onclick = () => { equip(b.dataset.eq); renderInv(); });
}
function openInv() { if (document.pointerLockElement) document.exitPointerLock(); renderInv(); $('ovInv').classList.add('on'); }

// ---------- tiendas ----------
const SHOPS = {
  camello: { t: 'El Camello', sub: 'Piso de la Subida del Castillo', items: ['maria', 'polen', 'dry', 'coca', 'globos', 'popper', 'pastis', 'cristal', 'municion'] },
  lillos: { t: "Barra del Lillo's", sub: 'La disco del pueblo', items: ['cerveza', 'cubata', 'chupito', 'agua', 'bebidaE'] },
  ortiz: { t: 'Bar Las Vegas', sub: 'Cañas y tapas', items: ['cana', 'cerveza', 'tapa', 'bocata', 'cafe', 'rasca'] },
  burger: { t: 'Burguer El Castillo', sub: '', items: ['burger', 'patatas', 'refresco'] },
  supeco: { t: 'Carrefour', sub: 'Supermercado', items: ['agua', 'bebidaE', 'bocata', 'botiquin', 'rasca'] },
};
function openShop(id) {
  if (document.pointerLockElement) document.exitPointerLock();
  const sh = SHOPS[id]; $('shopT').textContent = sh.t; $('shopS').textContent = sh.sub;
  $('shopL').innerHTML = sh.items.map(i => `<li><b>${ITEMS[i].n}</b> · ${ITEMS[i].p.toLocaleString('es-ES')} € <button class="sb" data-buy="${i}">Comprar</button></li>`).join('');
  $('shopL').querySelectorAll('[data-buy]').forEach(b => b.onclick = () => {
    const it = ITEMS[b.dataset.buy]; if (S.money < it.p) { $('shopM').textContent = 'No te llega el dinero.'; beep(120, .2, 'square', .15); return; }
    S.money = Math.round((S.money - it.p) * 100) / 100; updMoney(); addItem(b.dataset.buy); save();
    $('shopM').textContent = 'Comprado: ' + it.n + ' (va al inventario)'; uiSnd('cash');
  });
  $('shopM').textContent = 'Tienes ' + S.money.toLocaleString('es-ES') + ' €';
  $('ovShop').classList.add('on');
}

// ---------- disparos y táser ----------
const tracers = [];
function shoot() {
  if (S.ammo <= 0) { hint('Sin balas', 1.2); beep(200, .05, 'square', .1); return; }
  S.ammo--; updWeapHUD(); player.punchCd = .28; player.punchT = .2;
  const yaw = camS.yaw; player.yaw = yaw;
  let best = null, bs = 1e9;
  for (const o of [...brawlers, ...peds, ...charList()]) {
    if (o.st === 'down' || (o.room || null) !== S.inside) continue;
    const dx = o.x - player.x, dz = o.z - player.z, d = Math.hypot(dx, dz); if (d > 40 || d < .3) continue;
    const da = Math.abs(wrapA(Math.atan2(dx, dz) - yaw)); if (da > .25) continue;
    const sc = da * 30 + d; if (sc < bs) { bs = sc; best = o; }
  }
  const y0 = player.y + 1.4, ex = best ? best.x : player.x + Math.sin(yaw) * 40, ez = best ? best.z : player.z + Math.cos(yaw) * 40, ey = best ? (best.y0 ?? groundAt(best.x, best.z, 1e9)) + 1.2 : y0;
  const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(player.x + Math.sin(yaw) * .5, y0, player.z + Math.cos(yaw) * .5), new THREE.Vector3(ex, ey, ez)]);
  const ln = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xfff2a0 })); scene.add(ln); tracers.push({ o: ln, t: .07 });
  sfxShot(); camShake = .25;
  if (best) {
    if (best.isChar) { best.knock = 6; hint(best.name + ': ¡Ay! ¿Pero qué haces?', 2); }
    else { hitPerson(best, player.x, player.z, 60); if (best.cop) crime(2, 1); }
  }
  if (!S.inside) crime(1);
}
function useTaser() {
  player.punchCd = .8; player.punchT = .3;
  let best = null, bd = 8;
  for (const o of [...brawlers, ...peds]) { if (o.st === 'down' || o.st === 'stun') continue; const d = Math.hypot(o.x - player.x, o.z - player.z); if (d < bd) { bd = d; best = o; } }
  beep(1400, .25, 'sawtooth', .12);
  if (!best) return;
  player.yaw = Math.atan2(best.x - player.x, best.z - player.z);
  const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(player.x, player.y + 1.3, player.z), new THREE.Vector3(best.x, hgt(best.x, best.z) + 1.1, best.z)]);
  const ln = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x66ccff })); scene.add(ln); tracers.push({ o: ln, t: .25 });
  if (best.cop) { best.st = 'stun'; best.tm = 4; best.vy = 0; crime(best.patrol ? 1 : 0, 1); } else { best.st = 'down'; best.tm = 6; best.vy = 1; best.vx = best.vz = 0; }
}
function sfxShot() { if (!AC || !S.snd) return; const b = AC.createBuffer(1, AC.sampleRate * .3, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (AC.sampleRate * .03)); const s = AC.createBufferSource(); s.buffer = b; const g = AC.createGain(); g.gain.value = .8; s.connect(g); g.connect(master); s.start(); beep(70, .15, 'sine', .4); }

// ---------- objetos que sueltan los polis ----------
const pickups = [];
function dropPickup(x, z, kind) {
  const g = new THREE.Group();
  const m = kind === 'money' ? merge([[BOX, M4(0, 0, 0, 0, 0, 0, .4, .05, .2), col('#3aa35a')]]) : kind === 'pistola' ? merge([[BOX, M4(0, 0, 0, 0, 0, 0, .12, .2, .45), col('#151515')]]) : kind === 'taser' ? merge([[BOX, M4(0, 0, 0, 0, 0, 0, .16, .24, .4), col('#f1c40f')]]) : merge([[BOX, M4(0, 0, 0, 0, 0, 0, .1, .1, .8), col('#111')]]);
  g.add(new THREE.Mesh(m, matV));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.5, .05, 6, 16), new THREE.MeshBasicMaterial({ color: 0x7fe0ff })); ring.rotation.x = Math.PI / 2; ring.position.y = -.35; g.add(ring);
  scene.add(g); pickups.push({ g, x, z, kind, t: 0 });
}
function updPickups(dt) {
  for (const p of [...pickups]) {
    p.t += dt; p.g.position.set(p.x, groundAt(p.x, p.z, 1e9) + .6 + Math.sin(p.t * 3) * .1, p.z); p.g.rotation.y += dt * 2;
    if (!player.car && Math.hypot(player.x - p.x, player.z - p.z) < 1.4) {
      if (p.kind === 'money') { const a = Math.round(mr(10, 45)); S.money += a; updMoney(); save(); hint('+' + a + ' € del pelayero', 2); beep(990, .1, 'triangle', .2); scene.remove(p.g); pickups.splice(pickups.indexOf(p), 1); continue; }
      if (p.kind === 'pistola') { S.weap.pistola = true; S.ammo += 12; } else S.weap[p.kind] = true;
      hint('Has cogido: ' + WEAP[p.kind].n + (p.kind === 'pistola' ? ' (+12 balas)' : '') + '. Mira el inventario', 2.5);
      if (S.eq === 'puno') equip(p.kind); else updWeapHUD();
      beep(990, .1, 'triangle', .2); save();
      scene.remove(p.g); pickups.splice(pickups.indexOf(p), 1);
    }
    if (p.t > 120) { scene.remove(p.g); pickups.splice(pickups.indexOf(p), 1); }
  }
}

// ---------- Daperez lo sube todo a redes ----------
let feedT = 0;
const FEED = ['Daperez: «Última hora: tiroteo en {c}. Os dejo el vídeo»', 'Daperez: «Movida en {c}. Compartid»', 'Daperez: «Atropello en {c}, la gente flipando»', 'Daperez: «Pelea con la poli en {c}. EN DIRECTO»', 'Daperez: «Persecución por {c}, vaya tela»'];
function daperezPost(kind) {
  if (feedT > 0) return; feedT = 20;
  const r = nearSeg(player.x, player.z, 40, s => !!s.name), c = r ? r.s.name : 'el pueblo';
  S.fame += Math.floor(mr(15, 120)); save();
  const t = $('feed'); t.textContent = FEED[kind % FEED.length].replace('{c}', c) + ' · ' + S.fame + ' seguidores'; t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 4500);
}

// ---------- interiores ----------
const IY = 900, ROOMS = {}, DOORS = [];
const neonMats = [];
function roomShell(id, i, w, d, wallC, floorC, ceilC, floorMat) {
  const ox = 3300 + i * 60, oz = 3300, G = new GB(), y = IY;
  const F = floorMat ? new GB() : G;
  F.face([[ox - w / 2, y, oz - d / 2], [ox + w / 2, y, oz - d / 2], [ox + w / 2, y, oz + d / 2], [ox - w / 2, y, oz + d / 2]], col(floorC), 'auto', [ox, y - 5, oz], 1.5);
  G.face([[ox - w / 2, y + 3.4, oz - d / 2], [ox + w / 2, y + 3.4, oz - d / 2], [ox + w / 2, y + 3.4, oz + d / 2], [ox - w / 2, y + 3.4, oz + d / 2]], col(ceilC), null, [ox, y + 20, oz]);
  const wc = col(wallC);
  G.face([[ox - w / 2, y, oz - d / 2], [ox + w / 2, y, oz - d / 2], [ox + w / 2, y + 3.4, oz - d / 2], [ox - w / 2, y + 3.4, oz - d / 2]], wc, null, [ox, y, oz - d]);
  G.face([[ox - w / 2, y, oz + d / 2], [ox + w / 2, y, oz + d / 2], [ox + w / 2, y + 3.4, oz + d / 2], [ox - w / 2, y + 3.4, oz + d / 2]], wc, null, [ox, y, oz + d]);
  G.face([[ox - w / 2, y, oz - d / 2], [ox - w / 2, y, oz + d / 2], [ox - w / 2, y + 3.4, oz + d / 2], [ox - w / 2, y + 3.4, oz - d / 2]], wc, null, [ox - w, y, oz]);
  G.face([[ox + w / 2, y, oz - d / 2], [ox + w / 2, y, oz + d / 2], [ox + w / 2, y + 3.4, oz + d / 2], [ox + w / 2, y + 3.4, oz - d / 2]], wc, null, [ox + w, y, oz]);
  for (const [x, z, hw, hd] of [[ox, oz - d / 2 - .2, w / 2, .2], [ox, oz + d / 2 + .2, w / 2, .2], [ox - w / 2 - .2, oz, .2, d / 2], [ox + w / 2 + .2, oz, .2, d / 2]]) addBld({ x, z, hw, hd, c: 1, s: 0, top: y + 3.4 });
  // puerta de salida
  G.face([[ox - .7, y, oz + d / 2 - .03], [ox + .7, y, oz + d / 2 - .03], [ox + .7, y + 2.2, oz + d / 2 - .03], [ox - .7, y + 2.2, oz + d / 2 - .03]], col('#5a3a22'), null, [ox, y, oz + d]);
  const plat = addPlat({ x: ox, z: oz, hw: w / 2, hd: d / 2, y0: y, clamp: true });
  const R2 = { id, ox, oz, w, d, G, F, plat, spawn: { x: ox, z: oz + d / 2 - 3 } };
  ROOMS[id] = R2;
  DOORS.push({ room: id, x: ox, z: oz + d / 2 - .8, r: 1.6, label: 'Salir a la calle', short: 'SALIR', act: () => exitRoom() });
  return R2;
}
function finishRoom(R2, floorMat) {
  const m = R2.G.mesh(matV); m.receiveShadow = false; scene.add(m);
  if (R2.F !== R2.G) scene.add(R2.F.mesh(floorMat));
}
const inNPC = [];
function roomNPC(room, x, z, yaw, look, name, opt = {}) {
  const g = personMesh(look[0], look[1], look[2], look[3], Object.assign({ mujer: esMujer(name) }, opt.look));
  const o = { g, x, z, yaw, room, name, y0: IY, isNPC: true, dance: !!opt.dance, ph: Math.random() * 6 };
  g.position.set(x, IY + .08, z); g.rotation.y = yaw; inNPC.push(o); return o;
}
function buildInteriors() {
  buildOficina();
  // ---- Pub Lillo's ----
  { const R2 = roomShell('lillos', 1, 20, 14, '#1b1428', '#141018', '#0c0a10'); const G = R2.G, ox = R2.ox, oz = R2.oz, y = IY;
    G.box(ox - 7, y, oz - 4, 2.6, 1.1, .5, 1, 0, col('#2d1d14'), col('#4a2f1f')); // barra
    for (let i = 0; i < 14; i++) G.box(ox - 9 + i * .36, y + 1.6 + (i % 2) * .35, oz - 6.75, .06, .22, .06, 1, 0, col(['#2e7d32', '#c0392b', '#f1c40f', '#ddd', '#5d4037'][i % 5]));
    G.box(ox - 7, y + 1.5, oz - 6.85, 2.7, .04, .15, 1, 0, col('#3b2a1f')); G.box(ox - 7, y + 1.85, oz - 6.85, 2.7, .04, .15, 1, 0, col('#3b2a1f'));
    G.box(ox + 7, y, oz - 5.5, 1.8, 1.05, .8, 1, 0, col('#151515'), col('#252525')); // cabina DJ
    G.box(ox + 6.4, y + 1.05, oz - 5.5, .35, .06, .35, 1, 0, col('#444')); G.box(ox + 7.6, y + 1.05, oz - 5.5, .35, .06, .35, 1, 0, col('#444'));
    for (const sx of [-1, 1]) G.box(ox + 7 + sx * 2.6, y, oz - 5.8, .45, 1.6, .45, 1, 0, col('#0d0d0d'));
    for (let i = 0; i < 4; i++) { G.box(ox - 8.5 + i * 2, y, oz + 4.8, .45, .75, .45, 1, 0, col('#3a1f3f')); }
    finishRoom(R2);
    // pista de baile con luces
    const tiles = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const m = new THREE.MeshBasicMaterial({ color: 0x220022 }); const t = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), m); t.rotation.x = -Math.PI / 2; t.position.set(ox + 1 + (i - 2) * 2, y + .02, oz - .5 + (j - 1.5) * 2); scene.add(t); tiles.push(m); }
    neonMats.push({ tiles, k: 'floor' });
    for (const [zz, c1] of [[-6.95, 0xff2fb4], [6.95, 0x2fe7ff]]) { const nm = new THREE.MeshBasicMaterial({ color: c1 }); const n = new THREE.Mesh(new THREE.PlaneGeometry(19, .08), nm); n.position.set(ox, y + 3, oz + zz); n.rotation.y = zz > 0 ? Math.PI : 0; scene.add(n); }
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(.4, 1), new THREE.MeshBasicMaterial({ color: 0xdddddd, wireframe: true })); ball.position.set(ox + 1, y + 3, oz - .5); scene.add(ball); neonMats.push({ o: ball, k: 'spin' });
    const sign = textSprite("LILLO'S", .8, '#ff6ad5', 'rgba(20,0,30,.85)'); sign.position.set(ox - 7, y + 2.7, oz - 6.7); scene.add(sign);
    const bart = roomNPC('lillos', ox - 7, oz - 5.1, 0, ['#111', '#e0ac83', '#111', '#2b1d14'], 'David');
    bart.talk = () => { closeDlg(); openShop('lillos'); };
    for (let i = 0; i < 7; i++) roomNPC('lillos', ox + 1 + mr(-4, 4), oz - .5 + mr(-3, 3), mr(0, 6), [pickM(SHIRTS), pickM(SKINS), pickM(PANTS), pickM(['#2b1d14', '#111', '#a67c52'])], null, { dance: true });
  }
  // ---- Gimnasio C.A.R. ----
  { const R2 = roomShell('gym', 2, 16, 11, '#e8e8e6', '#3b3f45', '#f2f2f2'); const G = R2.G, ox = R2.ox, oz = R2.oz, y = IY, iron = col('#2b2b2b');
    for (let i = 0; i < 3; i++) { const x = ox - 5 + i * 3.2; G.box(x, y, oz - 2, .35, .5, 1, 1, 0, col('#1b1b1b')); G.box(x, y, oz - 3, .05, 1.6, .05, 1, 0, iron); G.box(x + .7, y, oz - 3, .05, 1.6, .05, 1, 0, iron); G.box(x + .35, y + 1.5, oz - 3, .9, .03, .03, 1, 0, col('#999')); }
    for (let i = 0; i < 3; i++) G.box(ox + 5.5, y, oz - 3 + i * 1.6, .9, .35, .45, 1, 0, col('#222'), col('#333'));
    G.box(ox + 2, y + .3, oz - 5.4, 2.5, .6, .1, 1, 0, iron); for (let i = 0; i < 8; i++) G.box(ox + .2 + i * .5, y + .55, oz - 5.3, .07, .07, .12, 1, 0, col('#555'));
    const mir = new THREE.Mesh(new THREE.PlaneGeometry(10, 2), new THREE.MeshBasicMaterial({ color: 0x9bb7c9 })); mir.position.set(ox - 1, y + 1.4, oz - 5.45); scene.add(mir);
    finishRoom(R2);
    const sg = textSprite('C.A.R. · GIMNASIO', 1, '#fff', 'rgba(200,30,30,.9)'); sg.position.set(ox, y + 2.9, oz - 5.3); scene.add(sg);
  }
  // ---- Bar Ortiz ----
  { const R2 = roomShell('ortiz', 3, 11, 8, '#e8d9b8', '#a0522d', '#efe6d2'); const G = R2.G, ox = R2.ox, oz = R2.oz, y = IY;
    G.box(ox, y, oz - 3.95, 5.4, 1.1, .05, 1, 0, col('#6b4423')); // zócalo
    G.box(ox - 2, y, oz - 2.6, 3, 1.05, .45, 1, 0, col('#5a3a22'), col('#8b5a2b'));
    for (let i = 0; i < 5; i++) G.box(ox - 4.4 + i * 1.2, y, oz - 1.8, .2, .75, .2, 1, 0, col('#3b2a1f'));
    for (const [tx, tz] of [[2.5, 0], [2.5, 2.5], [-1, 2]]) { G.box(ox + tx, y, oz + tz, .5, .76, .5, 1, 0, col('#c9b38a')); for (const [a, b] of [[.8, 0], [-.8, 0], [0, .8]]) G.box(ox + tx + a, y, oz + tz + b, .2, .45, .2, 1, 0, col('#7b5534')); }
    const tv = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .9), new THREE.MeshBasicMaterial({ color: 0x2e8b3a })); tv.position.set(ox + 3.5, y + 2.3, oz - 3.93); scene.add(tv);
    finishRoom(R2);
    const bart = roomNPC('ortiz', ox - 2, oz - 3.3, 0, ['#ffffff', '#c68a5e', '#222', '#555'], 'Camarero de Las Vegas');
    bart.talk = () => openDlg({ name: 'Camarero de Las Vegas', text: pickM(['¿Qué va a ser? La caña está fresquita.', 'Hoy hay oreja, recién hecha.', 'Aquí se viene a ver el fútbol y a arreglar el mundo.']), opts: [['Pedir', () => { closeDlg(); openShop('ortiz'); }], ['Nada, gracias', closeDlg]] });
  }
  upgradeLillos(); upgradeOrtiz(); buildShops2();
}
function enterRoom(id) {
  if (S.wanted > 0) { hint('Con la poli detrás no te puedes meter ahí', 2.5); return; }
  const R2 = ROOMS[id]; S.ret = { x: player.x, z: player.z }; S.inside = id;
  player.x = R2.spawn.x; player.z = R2.spawn.z; player.y = IY; S.clampP = R2.plat; player.vx = player.vz = 0; camS.yaw = Math.PI; camS.dist = 2;
  fade(); if (id === 'lillos' || id === 'cueva') startMusic();
  scene.fog.near = 400; scene.fog.far = 2000;
}
function exitRoom(silent) {
  if (!S.inside) return; const back = S.ret || { x: 0, z: 0 };
  stopMusic(); S.inside = null; S.clampP = null; player.x = back.x; player.z = back.z; player.y = hgt(back.x, back.z); fade();
  scene.fog.near = 180; scene.fog.far = S.hq ? 1500 : 950;
}
function fade() { const f = $('fade'); f.classList.add('on'); setTimeout(() => f.classList.remove('on'), 350); }
// música del Lillo's
let musicT = null;
function startMusic(fast) {
  if (!AC || musicT) return; let step = 0; const bass = fast ? [73.4, 73.4, 82.4, 65.4] : [55, 55, 65.4, 49];
  musicT = setInterval(() => {
    if (!S.snd) return; const t = AC.currentTime;
    if (step % 2 === 0) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(40, t + .15); g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.001, t + .2); o.connect(g); g.connect(master); o.start(t); o.stop(t + .21); }
    else beep(8000, .04, 'square', .03);
    if (step % 4 === 0) beep(bass[(step / 4 | 0) % 4], .4, 'sawtooth', .07);
    if (step % 8 === 6) beep(440 * (1 + (step / 8 | 0) % 3 * .25), .12, 'triangle', .05);
    step++;
  }, fast || S.song ? 190 : 235);
}
function songMueve() { stopMusic(); S.song = 1; banner('Suena «Mueve ese mmmm»', 'María Lastras lo da todo', 3); for (const o of inNPC) o.dance = true; startMusic(true); }
function stopMusic() { if (musicT) { clearInterval(musicT); musicT = null; } }
function updInterior(dt) {
  const T = performance.now() / 1000;
  for (const n of neonMats) {
    if (n.k === 'floor') n.tiles.forEach((m, i) => m.color.setHSL(((T * .3 + i * .13) % 1), 1, ((Math.floor(T * 4.25) + i) % 3 === 0) ? .55 : .12));
    if (n.k === 'spin') n.o.rotation.y += dt;
    if (n.k === 'tv') n.m.color.setHSL(.6 + Math.sin(T * 3) * .05, .6, .35 + Math.random() * .08);
  }
  for (const o of inNPC) {
    if (o.room !== S.inside) continue;
    o.ph += dt * (o.dance ? 8.5 : 1);
    const [a1, a2] = o.g.userData.arms, [l1, l2] = o.g.userData.legs;
    if (o.dance) { a1.rotation.x = -1.5 - Math.sin(o.ph) * .8; a2.rotation.x = -1.5 + Math.sin(o.ph) * .8; l1.rotation.x = Math.sin(o.ph) * .3; l2.rotation.x = -l1.rotation.x; o.g.position.y = IY + .08 + Math.abs(Math.sin(o.ph)) * .12; o.g.rotation.y += dt * .5; }
    else { a1.rotation.x = Math.sin(o.ph) * .05; }
  }
}

// ---------- gente del pueblo ----------
const CHARS = [];
function charList() { return CHARS.filter(c => c.g && !c.moto); }
function npcAt(lat, lon) { const [x, z] = toXZ(lat, lon); const p = roadPointNear({ x, z }); return p; }
function addChar(o) {
  const L = o.look || [pickM(SHIRTS), pickM(SKINS), pickM(PANTS), '#2b1d14'];
  if (!o.moto) {
    o.g = personMesh(L[0], L[1], L[2], L[3], Object.assign({ mujer: esMujer(o.name) }, o.opt));
    if (o.tall) o.g.scale.set(.92, 1.16, .92);
    const nm = textSprite(o.name, .3, '#ffe08a', 'rgba(0,0,0,.6)'); nm.position.y = o.tall ? 1.85 : 2.1; o.g.add(nm); o.label = nm;
    o.isChar = true; o.ph = Math.random() * 6; o.knock = 0; o.yaw = o.yaw ?? 0; o.hx = o.x; o.hz = o.z;
  }
  CHARS.push(o); return o;
}
function sayLine(c) { const l = c.lines[c.li = ((c.li ?? -1) + 1) % c.lines.length]; return l; }
function buildChars() {
  const P = POI, at = (p, dx = 0, dz = 0) => ({ x: p.x + dx, z: p.z + dz });
  const plazaReal = { x: (P.ayto.x + P.iglesia.x) / 2, z: (P.ayto.z + P.iglesia.z) / 2 };
  const near = p => roadPointNear(p);
  addChar({ id: 'gorito', name: 'Paco Gorito', ...near({ x: P.corredera.x + 16, z: P.corredera.z - 12 }), look: ['#d35400', '#e0ac83', '#34495e', '#2b1d14'], opt: { cap: '#c0392b' },
    lines: ['Oye, ¿tú sabes dónde hay mujeres hoy? Que me han dicho que en el Lillo\'s se pone bueno.', '¿Cómo lo haces tú para ligar? Dame un consejo, que yo no me como un colín.', 'Las calles del pueblo me las sé todas. Pregúntame por cualquiera.', '¿Tú crees que si me apunto al gimnasio ligo más?'],
    extra: c => [['¿Dónde está el Pub Lillo\'s?', () => { const p = DOORS.find(d => d.id === 'lillos'); routeTo(p); dlgText('Paco Gorito', 'Al Lillo\'s se va por la Corredera Alta. Te lo marco en el GPS. ¡Y si ves mujeres, me llamas!'); }],
      ['Dime una calle', () => { const s = pickM(segs.filter(q => q.name && Math.hypot(q.ax - player.x, q.az - player.z) < 600)); dlgText('Paco Gorito', `${s.name}, claro que me la sé. Te la marco en el GPS.`); routeTo({ x: s.ax, z: s.az }); }]] });
  addChar({ id: 'lola', name: 'La Lola', ...at(plazaReal, 6, 4), look: ['#8e44ad', '#f1c9a5', '#5d4037', '#9e9e9e'],
    lines: ['Hijo, ¿no tendrás algo pa\'l café? Que vengo de buscar en la basura y no he encontrado ni un euro.', 'Me falta un eurillo pa\' los rascas. ¡Hoy me toca, que lo sé yo!', 'Yo estoy loca, hijo, loca perdía.', '¿Tú conoces a los Wisimis? Son mis hijos. ¿Los has visto?'],
    extra: c => {
      const o = [['Darle 2 € para un café', () => { if (S.money < 2) return dlgText('La Lola', '¡Si no tienes ni tú, hijo!'); S.money -= 2; updMoney(); save(); dlgText('La Lola', '¡Ay, qué rico eres! Dios te lo pague. Toma, un rasca de los míos.'); addItem('rasca'); }]];
      if (!S.quests.wisimis) o.push(['Te ayudo a buscar a los Wisimis', () => { S.quests.wisimis = 1; S.wis = 0; save(); spawnWisimis(); dlgText('La Lola', '¡Ay, gracias! Son dos, andan por el pueblo haciendo de las suyas. Si los ves, diles que su madre los busca. Te los marco en el mapa con una W.'); }]);
      else if (S.quests.wisimis === 2) o.push(['Ya he encontrado a los Wisimis', () => { S.quests.wisimis = 3; S.money += 300; updMoney(); save(); dlgText('La Lola', '¡Mis niños! Toma, 300 € que tenía ahorrados de los rascas. ¡No se lo digas a nadie!'); banner('MISIÓN SECUNDARIA', 'Los Wisimis · +300 €', 3); }]);
      return o;
    } });
  addChar({ id: 'alexis', name: 'Paco Alexis', bench: 1, side: 0, look: ['#2c3e50', '#c68a5e', '#7f6a55', '#111'],
    lines: ['Oye, ¿no tendrás una china pequeña? Pequeñita, que no se entera nadie.', '¿Me pasas unos tiros de la chusta del porro?', 'Una chinita y te debo una, de verdad.', 'Aquí en la Bola se está de lujo… si hubiera algo que fumar.'],
    extra: () => {
      const has = ['maria', 'polen', 'dry'].find(k => S.inv[k]);
      const o = []; if (has) o.push(['Darle una china (' + ITEMS[has].n + ')', () => { S.inv[has]--; if (!S.inv[has]) delete S.inv[has]; S.money += 10; updMoney(); save(); dlgText('Paco Alexis', '¡Eres el mejor! Toma 10 pavos por las molestias.'); }]);
      o.push(['Pasarle la chusta', () => dlgText('Paco Alexis', fxS.list.some(f => f.id === 'maria' || f.id === 'polen' || f.id === 'dry') ? '¡Gracias, tío! Unos tiritos y como nuevo.' : '¿Qué chusta? Si no llevas nada, mentiroso.')]);
      return o;
    } });
  addChar({ id: 'otmane', name: 'Otmane', ...near({ x: P.supeco.x - 30, z: P.supeco.z + 10 }), look: ['#27ae60', '#c68a5e', '#1e272e', '#111'],
    lines: ['¿Qué pasa, hermano? Todo bien por aquí.', 'Si necesitas algo del Carrefour, yo te digo dónde está todo.', 'Esta tarde hay partido en el polideportivo, vente.'],
    extra: () => [['Pásame algo de comer', () => { if (S.quests.otmane) return dlgText('Otmane', 'Ya te di, hermano, ¡que me dejas sin merienda!'); S.quests.otmane = 1; addItem('bocata'); save(); dlgText('Otmane', 'Toma un bocata de calamares, que tienes cara de hambre.'); }]] });
  addChar({ id: 'arevalillo', name: 'Arevalillo', ...near({ x: P.toros.x + 16, z: P.toros.z + 12 }), look: ['#7f8c8d', '#f1c9a5', '#2c3e50', '#5a3a22'],
    lines: ['Aquí en la plaza de toros he visto de todo, chaval.', '¿Tú te atreves a dar la vuelta al pueblo en coche contrarreloj?', 'En fiestas esto se pone hasta arriba.'],
    extra: () => [['Acepto la carrera', () => { closeDlg(); startMission(MISSIONS.find(m => m.id === 'carrera')); }]] });
  addChar({ id: 'cacharra', name: 'Cacharra', ...at(P.deportes, -20, 33), look: ['#c0392b', '#e0ac83', '#ecf0f1', '#111'],
    lines: ['¿Echamos un partido? Bueno, un penalti por lo menos.', 'En este campo he metido más goles que nadie, pregunta.', 'Mete un gol en el campo y te doy 50 pavos.'],
    extra: () => S.quests.gol === 1 ? [['¡Ya he metido el gol!', () => { if (!S.goals) return dlgText('Cacharra', '¿Gol? Yo no he visto nada. ¡Mete uno de verdad!'); S.quests.gol = 2; S.money += 50; updMoney(); save(); dlgText('Cacharra', '¡Golazo! Toma tus 50, crack.'); }]] : S.quests.gol ? [] : [['Acepto el reto', () => { S.quests.gol = 1; S.goals = 0; save(); dlgText('Cacharra', 'El balón está en el centro del campo. Empuja el balón andando o dale con PEGAR para chutar.'); }]] });
  addChar({ id: 'barrilete', name: 'El Barrilete', ...near({ x: DOORS_POS.ortiz.x + 2, z: DOORS_POS.ortiz.z }), look: ['#f39c12', '#e0ac83', '#34495e', '#2b1d14'],
    lines: ['¡Una caña no se le niega a nadie!', 'Aquí en Las Vegas me conocen hasta las moscas.', 'Yo de fútbol sé más que el seleccionador.'],
    extra: () => [['Invítame a una caña', () => { addItem('cana'); save(); dlgText('El Barrilete', '¡Venga, una caña pa\' ti! Está en el inventario. ¡Salud!'); }]] });
  addChar({ id: 'joni', name: 'Joni Porroncho', ...at(P.estacion, 3, 2), look: ['#16a085', '#f1c9a5', '#3d5a80', '#a67c52'],
    lines: ['¿Has visto a mi hermano el Buca? Siempre se pierde.', 'Aquí en el parque de la Estación se está de lujo.', '¿Tú sabes dónde se pilla buen material? Dicen que en la Subida del Castillo…'],
    extra: () => [['¿Dónde está La Oficina?', () => { routeTo(DOORS.find(d => d.id === 'piso')); dlgText('Joni Porroncho', 'En la Calle Subida del Castillo, subiendo hacia el castillo. Pregunta por El Oficinista. Te lo marco. ¡Que no te vea la poli!'); }]] });
  addChar({ id: 'buca', name: 'El Buca', ...at(P.estacion, 5, 3.5), look: ['#16a085', '#e0ac83', '#2c3e50', '#5a3a22'],
    lines: ['Mi hermano Joni siempre dice que me pierdo, pero el que se pierde es él.', '¿Mi hermano? Estará en La Marquesina con Daperez y el otro Joni, como siempre.', 'El Joni y yo somos como uña y carne. Bueno, él más uña.'] });
  addChar({ id: 'calover', name: 'Calover', ...near({ x: P.castillo.x - 10, z: P.castillo.z + 25 }), look: ['#2980b9', '#f5d6bc', '#1e272e', '#111'],
    lines: ['Este castillo lo mandó construir Álvaro de Luna en el siglo XV, que lo sepas.', 'Desde la torre del homenaje se ve media sierra.', 'Yo aquí vengo a pensar. Y a no pensar.'] });
  addChar({ id: 'daperez', name: 'Daperez', ...at(plazaReal, -5, -4), tall: true, look: ['#34495e', '#f1c9a5', '#2c3e50', '#2b1d14'],
    lines: ['Lo que pasa en el pueblo, lo subo yo antes que nadie.', 'Ayer subí un vídeo y lo vio medio San Martín.', 'Si haces alguna locura, avísame que lo grabo.', 'Tengo exclusivas que ni te imaginas.'],
    extra: () => [['¿Qué se cuenta en el pueblo?', () => dlgText('Daperez', pickM(['Dicen que en el Lillo\'s este finde hay fiesta gorda.', 'Me han chivado que la Guardia Civil anda patrullando por La Marquesina.', 'Que si a Furti lo han visto otra vez con la moto por el monte.', 'La Lola sigue buscando a los Wisimis, la pobre.', `Tienes ${S.fame} seguidores gracias a mis vídeos. De nada.`]))]] });
  addChar({ id: 'papi', name: 'Papi', bench: 0, side: -1, dayOnly: true, look: ['#3a7d44', '#8d5a3b', '#2c3e50', '#111'],
    lines: ['Aquí en la Bola, de tranquis con el Fonsi', 'Como venga la poli otra vez a tocar los huevos, se lía', 'Este banco es nuestro, que lo sepas', 'Jajajaja, ¿has oído al Fonsi?'] });
  addChar({ id: 'fonsi', name: 'Fonsi', bench: 0, side: 1, dayOnly: true, look: ['#c0392b', '#f1c9a5', '#2c3e50', '#5a3a22'],
    lines: ['¡TÚ, Papi está to\' quedao!', '¿Qué pasa? ¿Te sientas un rato?', '¡TÚ, Papi está to\' quedao!', 'El Papi y yo llevamos aquí desde las cinco.', '¡TÚ, Papi está to\' quedao!', 'Si viene la poli, tú nos cubres, ¿eh?'] });
  addChar({ id: 'mori', name: 'Mori', room: 'gym', x: ROOMS.gym.ox + 2, z: ROOMS.gym.oz, look: ['#111', '#c68a5e', '#333', '#111'],
    lines: ['¡Venga, que hoy toca pierna!', 'Sin dolor no hay ganancia.', 'Con esos brazos no le ganas ni a un poli de los de oficina.'],
    extra: () => [['Entrenar fuerza (15 €)', () => train('str')], ['Entrenar aguante (15 €)', () => train('sta')]] });
  addChar({ id: 'fabiola', name: 'La Fabiola', room: 'lillos', x: ROOMS.lillos.ox + 1, z: ROOMS.lillos.oz - .5, dance: true, look: ['#e84393', '#f5d6bc', '#111', '#5a3a22'],
    lines: ['¡Esta canción es la mía!', 'El Lillo\'s es lo mejor del pueblo y de la comarca.', '¿Bailas o qué?'],
    extra: () => [['Bailar con ella', () => { closeDlg(); S.danceT = 8; hint('¡A bailar!', 2); }]] });
  addChar({ id: 'maria', name: 'María Lastras', room: 'lillos', x: ROOMS.lillos.ox + 6, z: ROOMS.lillos.oz - 3.6, look: ['#ff6ad5', '#f5d6bc', '#111', '#3a2215'],
    lines: ['¡Que pongan «Mueve ese mmmm»! ¡Que la pongan ya!', 'DJ, ¿me pones «Mueve ese mmmm»? Porfa porfa.', 'Si no ponen «Mueve ese mmmm» me voy, eh.'],
    extra: () => [['Pedirle al DJ «Mueve ese mmmm»', () => { closeDlg(); songMueve(); }]] });
  addChar({ id: 'jonif', name: 'Joni', room: 'lillos', x: ROOMS.lillos.ox - 4.5, z: ROOMS.lillos.oz - 2.5, look: ['#1abc9c', '#e0ac83', '#2c3e50', '#111'],
    lines: ['Estoy en directo en Pinchegram, ¡saluda a la peña!', 'Mi hermana la Fabiola no para de bailar, mírala.', 'Esta noche el Lillo\'s está a reventar.'] });
  // Furti en su moto de campo
  addFurti();
  for (const c of CHARS) {
    if (c.bench !== undefined) { const b = parkBenches[c.bench]; const cc = -Math.sin(b.a), ss = Math.cos(b.a); c.x = b.x + cc * c.side * .45; c.z = b.z + ss * c.side * .45; c.yaw = Math.atan2(-Math.cos(b.a), -Math.sin(b.a)); c.sit = b.y - .4; c.hx = c.x; c.hz = c.z; }
    if (c.room) { c.y0 = IY; c.hx = c.x; c.hz = c.z; }
    if (c.g) c.g.position.set(c.x, (c.room ? IY : c.sit !== undefined ? c.sit : hgt(c.x, c.z)) + .08, c.z);
  }
  buildChars2(); buildPiolin(); buildBlock6();
}
function train(k) {
  if (S.money < 15) return dlgText('Mori', 'Sin pasta no hay entreno, chaval.');
  if (S[k] >= 2) return dlgText('Mori', 'Ya estás a tope, máquina. Más no se puede.');
  S.money -= 15; updMoney(); S[k] = Math.min(2, S[k] + .1); save(); closeDlg(); fade(); beep(300, .2, 'triangle', .2);
  hint(k === 'str' ? `Fuerza ${S.str.toFixed(1)} · pegas más fuerte` : `Aguante ${S.sta.toFixed(1)} · corres más`, 2.5);
}
// Los Wisimis (misión secundaria de La Lola)
const wisimis = [];
function spawnWisimis() {
  if (wisimis.length || S.quests.wisimis !== 1) return;
  const spots = [[POI.chopera.x, POI.chopera.z], [POI.sangre.x + 12, POI.sangre.z + 8]];
  spots.forEach(([x, z], i) => {
    const p = roadPointNear({ x, z }); const c = addChar({ id: 'wisimi' + i, name: 'Wisimi', x: p.x, z: p.z, look: ['#f1c40f', '#e0ac83', '#2c3e50', '#5a3a22'], lines: ['¿Mi madre? ¿La Lola? Ay, que me mata…', 'Dile que ahora voy, que estoy liado.'] });
    c.extra = () => c.found ? [] : [['Tu madre te está buscando', () => { c.found = true; S.wis = (S.wis || 0) + 1; save(); dlgText('Wisimi', '¡Vale, vale! Ya voy pa\' casa, no le digas nada.'); if (S.wis >= 2) { S.quests.wisimis = 2; save(); hint('Has encontrado a los dos Wisimis. Vuelve con La Lola', 3); } }]];
    wisimis.push(c);
  });
}
// moto de campo
function motoMesh(rider) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(merge([[WHEEL, M4(0, .42, .78, 0, 0, Math.PI / 2, 1.25, 1, 1.25), col('#111')], [WHEEL, M4(0, .42, -.72, 0, 0, Math.PI / 2, 1.25, 1.1, 1.25), col('#111')],
    [BOX, M4(0, .82, 0, 0, 0, 0, .24, .3, 1.05), col('#e67e22')], [BOX, M4(0, 1.02, -.25, 0, 0, 0, .26, .1, .7), col('#222')], [BOX, M4(0, .98, .52, 0, 0, 0, .3, .24, .32), col('#e67e22')],
    [BOX, M4(0, 1.22, .66, 0, 0, 0, .72, .05, .05), col('#333')], [BOX, M4(0, .78, .74, -.35, 0, 0, .06, .72, .06), col('#bbb')], [BOX, M4(0, .7, -.5, .45, 0, 0, .06, .6, .06), col('#bbb')],
    [BOX, M4(0, .62, -.95, 0, 0, 0, .22, .06, .3), col('#e67e22')], [BOX, M4(.15, .55, -.3, 0, 0, 0, .08, .08, .7), col('#777')]]), matV));
  g.children[0].castShadow = true;
  rider.position.set(0, .22, -.15); const [l1, l2] = rider.userData.legs, [a1, a2] = rider.userData.arms; l1.rotation.x = l2.rotation.x = -1.1; a1.rotation.x = a2.rotation.x = -1.25; g.add(rider);
  return g;
}
let furti = null;
function addFurti() {
  const rider = personMesh('#e74c3c', '#f1c9a5', '#2c3e50', '#2b1d14', { cap: '#ecf0f1' }); scene.remove(rider);
  const mesh = motoMesh(rider); mesh.rotation.order = 'YXZ'; scene.add(mesh);
  const nm = textSprite('Furti', .35, '#ffe08a', 'rgba(0,0,0,.6)'); nm.position.y = 2.5; mesh.add(nm);
  furti = { mesh, kind: 'moto', keep: true, noSteal: true, police: false, x: 0, z: 0, yaw: 0, vx: 0, vz: 0, fw: 0, steer: 0, hp: 1e9, mode: 'parked', driver: true, acc: 10, max: 30, stuck: 0, rev: 0, idle: 0, hold: 0, moto: true, speedMul: 1.35 };
  cars.push(furti);
  const c = addChar({ id: 'furti', name: 'Furti', moto: true, x: 0, z: 0,
    lines: ['Voy a fumarme un porrete al monte, ¿te vienes?', 'Ahora no puedo, que he quedado con la novia.', 'Mañana me voy de caza, a ver si pillo algún conejo.', 'Brrrum brrrum. La motillo va que vuela.', '¿Eh? ¿Qué? Perdona, que no me enteraba.'],
    extra: () => [['¡Te echo una carrera!', () => { closeDlg(); startMission(MISSIONS.find(m => m.id === 'furti')); }]] });
  c.car = furti;
}
function updChars(dt) {
  const T = performance.now() / 1000;
  for (const c of CHARS) {
    if (c.moto) { c.x = c.car.x; c.z = c.car.z; continue; }
    if ((c.room || null) !== S.inside && c.room) continue;
    if (c.hidden) continue;
    const d = Math.hypot(player.x - c.x, player.z - c.z);
    if (c.knock > 0) { c.knock -= dt; c.g.rotation.x = lerp(c.g.rotation.x, -Math.PI / 2, 1 - Math.exp(-8 * dt)); c.g.position.set(c.x, (c.room ? IY : hgt(c.x, c.z)) + .2, c.z); continue; }
    c.g.rotation.x = 0;
    c.ph += dt;
    if (c.sit !== undefined) { c.g.position.set(c.x, c.sit, c.z); const [l1, l2] = c.g.userData.legs; l1.rotation.x = l2.rotation.x = -1.45; c.g.rotation.y = c.yaw; c.g.userData.arms[0].rotation.x = Math.sin(c.ph * 1.3) * .2 - .3; continue; }
    if (c.dance) { const [a1, a2] = c.g.userData.arms; c.ph += dt * 7; a1.rotation.x = -1.6 - Math.sin(c.ph) * .8; a2.rotation.x = -1.6 + Math.sin(c.ph) * .8; c.g.position.set(c.x, IY + .08 + Math.abs(Math.sin(c.ph)) * .12, c.z); c.g.rotation.y += dt; continue; }
    // pasea cerca de su sitio y mira al jugador si está cerca
    let tyaw = c.yaw;
    if (d < 6) tyaw = Math.atan2(player.x - c.x, player.z - c.z);
    else { if (!c.wp || Math.hypot(c.wp.x - c.x, c.wp.z - c.z) < .4) c.wp = c.nextWp ? c.nextWp(c) : { x: c.hx + mr(-3, 3), z: c.hz + mr(-3, 3) }; const sp = .9; const a = Math.atan2(c.wp.x - c.x, c.wp.z - c.z); c.x += Math.sin(a) * sp * dt; c.z += Math.cos(a) * sp * dt; tyaw = a; collideCircle(c, .35, 0); }
    c.yaw = c.yaw + wrapA(tyaw - c.yaw) * (1 - Math.exp(-6 * dt));
    const moving = d >= 6;
    animWalk(c.g, c.ph * 5, moving ? .45 : 0);
    if (!moving) c.g.userData.arms[1].rotation.x = Math.sin(T * 3) * .15 - .2;
    c.g.position.set(c.x, (c.room ? IY : hgt(c.x, c.z)) + .08, c.z); c.g.rotation.y = c.yaw;
    c.label.visible = d < 40;
  }
  // Furti siempre cerca del jugador
  if (furti && !S.inside) {
    if (Math.hypot(furti.x - player.x, furti.z - player.z) > 480) { const r = spawnPoint(150, 260); if (r) { startOnEdge(furti, r.s, Math.random() < .5, Math.min(r.t, r.s.len - .1)); const [x, z, y] = edgePos(furti); furti.x = x; furti.z = z; furti.yaw = y; } }
    if (furti.mode === 'parked' && furti.hold <= 0) snapToRoad(furti);
  }
}
// diálogos
let dlgChar = null;
function openDlg(o) {
  if (document.pointerLockElement) document.exitPointerLock();
  const box = $('dlg'); box.classList.add('on');
  if (o.isChar || o.lines) { dlgChar = o; if (o.car) o.car.hold = 12; dlgText(o.name, sayLine(o)); }
  else { dlgChar = null; $('dlgN').textContent = o.name; $('dlgT').textContent = o.text; setOpts(o.opts); }
}
function dlgText(name, text) {
  $('dlgN').textContent = name; $('dlgT').textContent = String(text).replace(/\{n\}/g, NM());
  const c = dlgChar; if (!c) return setOpts([['Vale', closeDlg]]);
  const opts = [['Seguir hablando', () => dlgText(c.name, sayLine(c))], ...(c.extra ? c.extra(c) : []), ['Adiós', closeDlg]];
  setOpts(opts);
}
function setOpts(opts) { const O = $('dlgO'); O.innerHTML = ''; for (const [t, f] of opts) { const b = document.createElement('button'); b.className = 'sb'; b.textContent = t; b.onclick = f; O.append(b); } }
function closeDlg() { $('dlg').classList.remove('on'); if (dlgChar && dlgChar.car) dlgChar.car.hold = 1.5; dlgChar = null; }
function uiOpen() { return !!cine || !!mini || !!mg || $('phone').classList.contains('on') || $('dlg').classList.contains('on') || $('ovShop').classList.contains('on') || $('ovInv').classList.contains('on') || $('ovMis').classList.contains('on') || $('ovMap').classList.contains('on'); }
let customRoute = null;
function routeTo(p) { if (!p) return; customRoute = { x: p.x, z: p.z, t: 60 }; routeTimer = 0; }

// ---------- puertas del pueblo ----------
const DOORS_POS = {};
function setupDoors() {
  const mk = (id, lat, lon, label, short, act, txt) => {
    const [x0, z0] = toXZ(lat, lon), p = roadPointNear({ x: x0, z: z0 }); DOORS_POS[id] = p;
    const d = { id, x: p.x, z: p.z, r: 2.2, label, short, act }; DOORS.push(d);
    const g = new THREE.Group(), y = hgt(p.x, p.z);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.9, .07, 6, 24), new THREE.MeshBasicMaterial({ color: 0x5ec8ff })); ring.rotation.x = Math.PI / 2; ring.position.y = .1; g.add(ring);
    const sp = textSprite(txt, .75, '#fff', 'rgba(20,90,160,.85)'); sp.position.y = 2.6; g.add(sp);
    g.position.set(p.x, y, p.z); scene.add(g); d.g = g;
  };
  mk('piso', 40.3623873, -4.4005111, 'Llamar a La Oficina', 'LLAMAR', () => enterRoom('piso'), 'LA OFICINA');
  mk('lillos', 40.36221, -4.39955, "Entrar al Pub Lillo's (10 €)", 'ENTRAR', () => {
    if (S.lillosPaid) return enterRoom('lillos');
    openDlg({ name: 'Pancho', text: 'Soy Pancho, el de la puerta. La entrada son 10 €, con consumición. ¿Pasas?', opts: [['Pagar 10 €', () => { if (S.money < 10) { $('dlgT').textContent = 'Sin dinero no entras, chaval.'; return; } S.money -= 10; updMoney(); S.lillosPaid = true; addItem('cerveza'); save(); closeDlg(); enterRoom('lillos'); }], ['Otro día', closeDlg]] });
  }, "PUB LILLO'S");
  mk('gym', 40.3627893, -4.4025009, 'Entrar al gimnasio C.A.R.', 'ENTRAR', () => enterRoom('gym'), 'GIMNASIO');
  mk('ortiz', 40.3610883, -4.4014094, 'Entrar al Bar Las Vegas', 'ENTRAR', () => enterRoom('ortiz'), 'BAR LAS VEGAS');
  mk('burger', 40.3626285, -4.4029311, 'Pedir en Burguer El Castillo', 'PEDIR', () => openShop('burger'), 'BURGUER');
  mk('supeco', 40.3587, -4.3922, 'Comprar en el Carrefour', 'COMPRAR', () => openShop('supeco'), 'CARREFOUR');
  // neón del Lillo's en la calle
  const lp = DOORS_POS.lillos, nn = textSprite("LILLO'S", 1.6, '#ff6ad5', 'rgba(25,0,35,.9)'); nn.position.set(lp.x, hgt(lp.x, lp.z) + 5, lp.z); scene.add(nn);
  setupDoors2();
}
function findInteract() {
  if (player.car) return null;
  let best = null, bd = 1e9;
  for (const d of DOORS) { if ((d.room || null) !== (S.inside || null)) continue; const dd = Math.hypot(player.x - d.x, player.z - d.z); if (dd < d.r && dd < bd && (d.y === undefined || Math.abs(player.y - d.y) < 3)) { bd = dd; best = d; } }
  if (nightK > .6 && !S.inside && nightCrew.length && Math.hypot(player.x - nightCrew[0].x, player.z - nightCrew[0].z) < 4 && 1 < bd) { bd = 1; best = { label: 'Hablar con los chavales de las litronas', short: 'HABLAR', act: () => openDlg({ name: 'Los chavales', text: pickM(['¿Qué pasa, tío? ¿Un trago de litrona?', 'Aquí de botellón en la Bola, ¿te apuntas?', 'Ojo, que a veces pasa la Policía Local por aquí.']), opts: [['Coger una litrona', () => { addItem('litrona'); dlgPlain('Los chavales', 'Toma, que está fresquita. La tienes en el inventario.'); }], ['Me piro', closeDlg]] }) }; }
  for (const c of CHARS) {
    if ((c.room || null) !== (S.inside || null) || c.hidden) continue;
    const dd = Math.hypot(player.x - c.x, player.z - c.z); if (dd < (c.moto ? 5 : 2.6) && dd - .5 < bd) { bd = dd - .5; best = { label: 'Hablar con ' + c.name, short: 'HABLAR', act: () => openDlg(c) }; }
  }
  for (const o of inNPC) { if (o.room !== S.inside || !o.talk) continue; const dd = Math.hypot(player.x - o.x, player.z - o.z); if (dd < 2.6 && dd < bd) { bd = dd; best = { label: 'Hablar con ' + o.name, short: 'HABLAR', act: o.talk }; } }
  return best;
}

// ---------- polideportivo: campo de fútbol ----------
const ball = { x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, mesh: null, F: null, reset: 0 };
function buildSports() {
  const P0 = POI.deportes, F = { x: P0.x, z: P0.z, hw: 46, hd: 29, c: 1, s: 0 }; ball.F = F;
  const fieldTex = canvasTex(128, 128, g => { g.fillStyle = '#3f8a3a'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#4a9a42'; g.fillRect(0, 0, 64, 128); noise(g, 128, 128, 1500, .08, 2); });
  const GF = new GB(); GF.us = 12; const GLn = new GB(), GS2 = new GB(), GT = new GB();
  const rp = (g, lx, lz, hw, hd, off, cl, ang = 0, n = 1) => { const cx = F.x + lx, cz = F.z + lz, c = Math.cos(ang), s = Math.sin(ang); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const Q = (a, b) => { const px = cx + (-hw + 2 * hw * a / n) * c - (-hd + 2 * hd * b / n) * s, pz = cz + (-hw + 2 * hw * a / n) * s + (-hd + 2 * hd * b / n) * c; return [px, hgt(px, pz) + off, pz]; }; g.face([Q(i, j), Q(i + 1, j), Q(i + 1, j + 1), Q(i, j + 1)], WHITE, 'auto', [cx, hgt(cx, cz) - 50, cz]); } };
  rp(GF, 0, 0, F.hw + 3.5, F.hd + 3, .14, null, 0, 14);
  const W2 = col('#f4f4f0');
  const line = (lx, lz, hw, hd) => { const n = Math.max(1, Math.round(Math.max(hw, hd) / 4)); for (let i = 0; i < n; i++) { const a = -1 + (2 * i + 1) / n; rp(GLn, lx + (hw > hd ? a * hw : 0), lz + (hd >= hw ? a * hd : 0), hw > hd ? hw / n : hw, hd >= hw ? hd / n : hd, .2, W2); } };
  line(0, -F.hd, F.hw, .06); line(0, F.hd, F.hw, .06); line(-F.hw, 0, .06, F.hd); line(F.hw, 0, .06, F.hd); line(0, 0, .06, F.hd);
  for (let i = 0; i < 36; i++) { const a = i / 36 * 6.283, r = 9.15; rp(GLn, Math.cos(a) * r, Math.sin(a) * r, .82, .06, .2, W2, a + Math.PI / 2); }
  for (const sd of [-1, 1]) {
    line(sd * (F.hw - 16.5), 0, .06, 20.15); line(sd * (F.hw - 8.25), -20.15, 8.25, .06); line(sd * (F.hw - 8.25), 20.15, 8.25, .06);
    line(sd * (F.hw - 5.5), 0, .06, 9.16); line(sd * (F.hw - 2.75), -9.16, 2.75, .06); line(sd * (F.hw - 2.75), 9.16, 2.75, .06);
    rp(GLn, sd * (F.hw - 11), 0, .15, .15, .2, W2);
    // porterías
    const gx = F.x + sd * F.hw, gy = hgt(gx, F.z) + .14;
    GS2.box(gx, gy, F.z - 3.66, .07, 2.44, .07, 1, 0, W2); GS2.box(gx, gy, F.z + 3.66, .07, 2.44, .07, 1, 0, W2); GS2.box(gx, gy + 2.4, F.z, .07, .07, 3.72, 1, 0, W2);
    GS2.box(gx + sd * 1.8, gy, F.z - 3.66, .03, 1.6, .03, 1, 0, W2); GS2.box(gx + sd * 1.8, gy, F.z + 3.66, .03, 1.6, .03, 1, 0, W2);
    const netTex = canvasTex(64, 64, g => { g.clearRect(0, 0, 64, 64); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; for (let i = 0; i <= 64; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); } });
    netTex.repeat.set(6, 3);
    const nm = new THREE.MeshBasicMaterial({ map: netTex, transparent: true, side: 2, depthWrite: false });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(7.32, 2.44), nm); back.position.set(gx + sd * 1.8, gy + 1.22, F.z); back.rotation.y = Math.PI / 2; scene.add(back);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 7.32), nm); top.position.set(gx + sd * .9, gy + 2.3, F.z); top.rotation.x = -Math.PI / 2; top.rotation.z = 0; scene.add(top);
    for (const zz of [-3.66, 3.66]) { const sdn = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.44), nm); sdn.position.set(gx + sd * .9, gy + 1.22, F.z + zz); scene.add(sdn); }
    // banquillos
    const bx = F.x + sd * 9, bz = F.z - F.hd - 2, by = hgt(bx, bz);
    GS2.box(bx, by, bz - .6, 3, 2.1, .05, 1, 0, col('#26507a')); GS2.box(bx, by + 2.1, bz, 3, .05, .7, 1, 0, col('#26507a')); GS2.box(bx, by, bz - .3, 2.8, .45, .25, 1, 0, col('#c0392b'));
  }
  // valla metálica
  const fenceTex = canvasTex(64, 64, g => { g.clearRect(0, 0, 64, 64); g.strokeStyle = 'rgba(40,90,50,.9)'; g.lineWidth = 2; for (let i = -64; i < 128; i += 10) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.stroke(); g.beginPath(); g.moveTo(i + 64, 0); g.lineTo(i, 64); g.stroke(); } });
  const FW = F.hw + 4, FD = F.hd + 3.5, fm = new THREE.MeshLambertMaterial({ map: fenceTex, transparent: true, side: 2, depthWrite: false, alphaTest: .1 });
  const fenceSide = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 4), dx = (x1 - x0) / n, dz = (z1 - z0) / n;
    for (let i = 0; i < n; i++) {
      const ax = x0 + dx * i, az = z0 + dz * i, bx = ax + dx, bz = az + dz, ya = hgt(ax, az), yb = hgt(bx, bz);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([ax, ya, az, bx, yb, bz, bx, yb + 3, bz, ax, ya, az, bx, yb + 3, bz, ax, ya + 3, az], 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, Math.hypot(dx, dz) / 1.5, 0, Math.hypot(dx, dz) / 1.5, 2, 0, 0, Math.hypot(dx, dz) / 1.5, 2, 0, 2], 2)); geo.computeVertexNormals();
      scene.add(new THREE.Mesh(geo, fm)); GS2.box(ax, ya - .2, az, .05, 3.3, .05, 1, 0, col('#2f5d3a'));
    }
  };
  fenceSide(F.x - FW, F.z - FD, F.x + FW, F.z - FD); fenceSide(F.x - FW, F.z - FD, F.x - FW, F.z + FD); fenceSide(F.x + FW, F.z - FD, F.x + FW, F.z + FD);
  fenceSide(F.x - FW, F.z + FD, F.x - 3, F.z + FD); fenceSide(F.x + 3, F.z + FD, F.x + FW, F.z + FD);
  const fy = hgt(F.x, F.z) + 3.2;
  addBld({ x: F.x, z: F.z - FD, hw: FW, hd: .15, c: 1, s: 0, top: fy }); addBld({ x: F.x - FW, z: F.z, hw: .15, hd: FD, c: 1, s: 0, top: fy }); addBld({ x: F.x + FW, z: F.z, hw: .15, hd: FD, c: 1, s: 0, top: fy });
  addBld({ x: F.x - (FW + 3) / 2, z: F.z + FD, hw: (FW - 3) / 2, hd: .15, c: 1, s: 0, top: fy }); addBld({ x: F.x + (FW + 3) / 2, z: F.z + FD, hw: (FW - 3) / 2, hd: .15, c: 1, s: 0, top: fy });
  // gradas con techo al sur
  const gz = F.z + FD + 4.2, gxs = [-22, 22];
  for (let k = 0; k < 4; k++) { const z = gz + k * .9, y = Math.min(hgt(F.x - 22, z), hgt(F.x + 22, z)); GS2.box(F.x, y - .5, z, 22, .5 + .45 * (k + 1), .45, 1, 0, col('#9a948a'), col(k % 2 ? '#c0392b' : '#eeeeee')); }
  for (const gx2 of gxs.concat([0])) { const y = hgt(F.x + gx2, gz + 3.6); GS2.box(F.x + gx2, y, gz + 3.6, .12, 4.6, .12, 1, 0, col('#555')); }
  GS2.box(F.x, hgt(F.x, gz + 1.5) + 4.5, gz + 1.5, 22.5, .12, 2.6, 1, 0, col('#c9ccd0'));
  addBld({ x: F.x, z: gz + 1.6, hw: 22, hd: 2, c: 1, s: 0, top: hgt(F.x, gz) + 2.3 });
  // torres de focos
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = F.x + a * (FW + 2), z = F.z + b * (FD + 1.5), y = hgt(x, z); GS2.box(x, y, z, .2, 17, .2, 1, 0, col('#777')); GS2.box(x, y + 17, z, 1.4, .9, .3, 1, 0, col('#333')); const lm = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), new THREE.MeshBasicMaterial({ color: 0xfffbe0 })); lm.position.set(x - a * .35, y + 17.45, z - b * .35); lm.lookAt(F.x, y, F.z); scene.add(lm); addCirc(x, z, .3, y + 17); }
  // pabellón cubierto (Patronato Municipal de Deportes)
  { const p = POI.pabellon, hw = 17, hd = 11, [mn, mx] = footMinMax(p.x, p.z, hw, hd, 1, 0), top = mx + 9;
    GT.box(p.x, mn - 1, p.z, hw, top - mn + 1, hd, 1, 0, col('#e6e1d6'), col('#b9bcc0'));
    for (let i = 0; i < 6; i++) { const a0 = i / 6 * Math.PI, a1 = (i + 1) / 6 * Math.PI; const P1 = (a, sz) => [p.x - hw - .3, top + Math.sin(a) * 3, p.z + Math.cos(a) * (hd + .3)], P2 = (a) => [p.x + hw + .3, top + Math.sin(a) * 3, p.z + Math.cos(a) * (hd + .3)]; GT.face([P1(a0), P2(a0), P2(a1), P1(a1)], col('#a7acb2'), null, [p.x, top - 5, p.z]); }
    GT.box(p.x, mx + 4, p.z + hd + .05, 9, 1.2, .05, 1, 0, col('#1f4fbf')); GT.box(p.x - 6, mn, p.z + hd + .05, 2.5, mx - mn + 3, .06, 1, 0, col('#2a3a48'));
    addBld({ x: p.x, z: p.z, hw, hd, c: 1, s: 0, top: top + 3 });
    label(p, 'Polideportivo Municipal', 16);
  }
  const sg = textSprite('CAMPO MUNICIPAL DE FÚTBOL', 1); sg.position.set(F.x, hgt(F.x, F.z + FD) + 5, F.z + FD + .5); scene.add(sg); labels.push(sg);
  const fm2 = mat({ map: fieldTex, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); const mf = GF.mesh(fm2); mf.receiveShadow = true; scene.add(mf);
  addMesh(GLn, matPaint, false); addMesh(GS2, matV); addMesh(GT, matV);
  // balón
  const bt = canvasTex(64, 32, g => { g.fillStyle = '#fafafa'; g.fillRect(0, 0, 64, 32); g.fillStyle = '#111'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(5 + i * 11, i % 2 ? 9 : 22, 4, 0, 7); g.fill(); } }, false);
  ball.mesh = new THREE.Mesh(new THREE.SphereGeometry(.34, 14, 10), new THREE.MeshLambertMaterial({ map: bt })); ball.mesh.castShadow = true; scene.add(ball.mesh);
  ball.x = F.x; ball.z = F.z;
}
function updBall(dt) {
  const F = ball.F; if (!F || S.inside) return;
  if (!player.car) { const dx = ball.x - player.x, dz = ball.z - player.z, d = Math.hypot(dx, dz); if (d < .75 && d > 1e-3) { const sp = Math.hypot(player.vx, player.vz), k = Math.max(2.5, sp * 1.6); ball.vx = dx / d * k + player.vx * .4; ball.vz = dz / d * k + player.vz * .4; ball.vy = sp > 5 ? 2 : .6; beep(150, .05, 'sine', .12); } }
  for (const c of cars) { if (Math.abs(c.x - ball.x) > 4 || Math.abs(c.z - ball.z) > 4) continue; for (const [cx, cz] of carCircles(c)) { const dx = ball.x - cx, dz = ball.z - cz, d = Math.hypot(dx, dz); if (d < 1.4 && d > 1e-3) { const v = Math.max(4, Math.hypot(c.vx, c.vz) * 1.3); ball.vx = dx / d * v; ball.vz = dz / d * v; ball.vy = 3; } } }
  ball.vy -= 15 * dt; ball.y += ball.vy * dt; if (ball.y < 0) { ball.y = 0; ball.vy = -ball.vy * .5; if (Math.abs(ball.vy) < .8) ball.vy = 0; }
  const fr = ball.y > .05 ? .25 : 1.1; ball.vx *= Math.exp(-fr * dt); ball.vz *= Math.exp(-fr * dt);
  ball.x += ball.vx * dt; ball.z += ball.vz * dt;
  let lx = ball.x - F.x, lz = ball.z - F.z;
  if (ball.reset <= 0 && Math.abs(lx) > F.hw && Math.abs(lx) < F.hw + 2 && Math.abs(lz) < 3.5 && ball.y < 2.35 && Math.abs(ball.plx ?? 0) <= F.hw && Math.abs(ball.plz ?? 0) < 3.66) {
    ball.reset = 2.5; if (!evGoal(Math.sign(lx))) { S.goals = (S.goals || 0) + 1; S.money += 10; updMoney(); save(); banner('¡GOOOOL!', '+10 €' + (S.quests.gol === 1 ? ' · Ve a contárselo a Mesut' : ''), 2.5); beep(523, .2, 'triangle', .3); setTimeout(() => beep(659, .2, 'triangle', .3), 200); setTimeout(() => beep(784, .4, 'triangle', .3), 400); }
  }
  if (ball.reset > 0) { ball.reset -= dt; if (ball.reset <= 0) { ball.x = F.x; ball.z = F.z; ball.vx = ball.vz = 0; lx = 0; lz = 0; } }
  const inGoal = Math.abs(lz) < 3.66 && Math.abs(lx) > F.hw;
  if (inGoal && Math.abs(lx) > F.hw + 1.7) { lx = Math.sign(lx) * (F.hw + 1.7); ball.vx *= -.2; ball.vz *= .3; }
  if (!inGoal) { const W = F.hw + 3.8, D = F.hd + 3.3; if (Math.abs(lx) > W) { lx = Math.sign(lx) * W; ball.vx = -ball.vx * .6; } if (Math.abs(lz) > D && !(lz > 0 && Math.abs(lx) < 3)) { lz = Math.sign(lz) * D; ball.vz = -ball.vz * .6; } }
  ball.x = F.x + lx; ball.z = F.z + lz; ball.plx = lx; ball.plz = lz;
  ball.mesh.position.set(ball.x, hgt(ball.x, ball.z) + .48 + ball.y, ball.z); ball.mesh.rotation.x += ball.vz * dt * 3; ball.mesh.rotation.z -= ball.vx * dt * 3;
}

// ---------- iglesia: atrio, escaleras y campanario ----------
function buildChurchExtras() {
  const p = POI.iglesia, x = p.x, z = p.z, y = Math.min(hgt(x - 22, z), hgt(x + 22, z), hgt(x, z - 8), hgt(x, z + 8)) - 2, Y = hgt(x, z), tH = 32 + (Y - y);
  const G = new GB(), GS = new GB(), stone = WHITE;
  // atrio al norte, mirando a la Plaza Real
  const cx = x - 2, cz = z - 13.2, hw = 11, hd = 5;
  const [mn, mx] = footMinMax(cx, cz, hw, hd, 1, 0), A = mx + .6;
  GS.box(cx, mn - 1, cz, hw, A - mn + 1, hd, 1, 0, stone, stone, 'auto');
  for (const sd of [-1, 1]) GS.box(cx + sd * (hw - .2), A, cz, .25, .85, hd, 1, 0, stone, stone, 'auto');
  GS.box(cx - 6, A, cz - hd + .2, 3, .85, .25, 1, 0, stone, stone, 'auto'); GS.box(cx + 6, A, cz - hd + .2, 3, .85, .25, 1, 0, stone, stone, 'auto');
  addPlat({ x: cx, z: cz, hw: hw - .1, hd: hd - .1, y0: A });
  addBld({ x: cx, z: cz, hw, hd, c: 1, s: 0, top: A, walk: true });
  // escalinata hacia la plaza
  const sz0 = cz - hd, low = Math.min(hgt(cx, sz0 - 5), hgt(cx - 3, sz0 - 5), hgt(cx + 3, sz0 - 5)), steps = Math.max(3, Math.ceil((A - low) / .18)), run = Math.max(4, steps * .3);
  for (let i = 0; i < steps; i++) { const t = (i + .5) / steps, zz = sz0 - t * run, yy = A - (A - low) * (i + 1) / steps; GS.box(cx, low - 1, zz, 3, yy - low + 1, run / steps / 2 + .01, 1, 0, stone, stone, 'auto'); }
  addPlat({ x: cx, z: sz0 - run / 2, hw: run / 2, hd: 3, c: 0, s: -1, y0: A, y1: low });
  // campanario: parapeto, chapitel y terraza transitable
  const tx = x - 21, top = y + tH;
  for (const [a, b, w, d] of [[0, -4.85, 5, .15], [0, 4.85, 5, .15], [-4.85, 0, .15, 5], [4.85, 0, .15, 5]]) GS.box(tx + a, top, z + b, w, 1.1, d, 1, 0, stone, stone, 'auto');
  const TILE = col('#a9523a'), Pp = (a, yy, b) => [tx + a, yy, z + b];
  for (const [a, b, c2, d] of [[-1.8, -1.8, 1.8, -1.8], [1.8, -1.8, 1.8, 1.8], [1.8, 1.8, -1.8, 1.8], [-1.8, 1.8, -1.8, -1.8]]) G.face([Pp(a, top, b), Pp(c2, top, d), Pp(0, top + 5, 0)], TILE, null, [tx, top, z]);
  G.box(tx, top + 5, z, .05, 1.6, .05, 1, 0, col('#2f2a27')); G.box(tx, top + 6.1, z, .45, .06, .05, 1, 0, col('#2f2a27'));
  for (const [a, b] of [[-3, 0], [3, 0]]) { const bell = new THREE.Mesh(new THREE.CylinderGeometry(.35, .7, 1, 10, 1, true), new THREE.MeshLambertMaterial({ color: 0x8a6a2a, side: 2 })); bell.position.set(tx + a, top - 4.8, z + b); scene.add(bell); }
  addCirc(tx, z, 2.1, top + 5);
  const terr = addPlat({ x: tx, z, hw: 4.5, hd: 4.5, y0: top, clamp: true }); terr.tower = true;
  DOORS.push({ x: tx, z: z - 6.4, r: 1.8, label: 'Subir al campanario de la iglesia', short: 'SUBIR', act: () => { S.ret = { x: player.x, z: player.z }; player.x = tx + 2.5; player.z = z + 2.5; player.y = top; S.onTower = true; S.clampP = terr; fade(); hint('Vistas de todo San Martín desde el campanario', 3); } });
  DOORS.push({ x: tx + 3, z: z + 3, y: top, r: 1.6, label: 'Bajar del campanario', short: 'BAJAR', act: () => { player.x = tx; player.z = z - 6.8; player.y = hgt(tx, z - 6.8); S.onTower = false; S.clampP = null; fade(); } });
  G.box(tx, hgt(tx, z - 5.05) - .5, z - 5.05, .9, 2.6, .06, 1, 0, col('#3a2a1f'));
  addMesh(G, matV); addMesh(GS, matStone);
}

// ---------- detalles de las calles ----------
function buildStreetDetails() {
  const G = new GB(), iron = col('#2b2b2b');
  const freeAt = (x, z, r) => { let ok = true; bGrid.each(x - r, z - r, x + r, z + r, b => { if (!ok) return; const lx = (x - b.x) * b.c + (z - b.z) * b.s, lz = -(x - b.x) * b.s + (z - b.z) * b.c; if (Math.abs(lx) < b.hw + r && Math.abs(lz) < b.hd + r) ok = false; }); return ok; };
  let nb = 0;
  for (const s of segs) {
    const dc = Math.hypot(s.ax - OLD.x, s.az - OLD.z);
    if (dc > 800 || !s.drive || s.len < 25 || s.type === 'primary') continue;
    // contenedores de basura y reciclaje
    if (R() < .35 && nb < 160) {
      const t = rr(8, s.len - 8), side = R() < .5 ? 1 : -1, off = s.w / 2 - .7, x0 = s.ax + s.dx * t - s.dz * off * side, z0 = s.az + s.dz * t + s.dx * off * side;
      if (roadHitEx(x0, z0, .5, s) || roadHitEx(x0 + s.dx * 4.5, z0 + s.dz * 4.5, .5, s)) continue;
      const cols = ['#2e6b34', '#e0b31c', '#1f5fa8', '#7a7a7a']; let k = 0;
      for (const c of cols) { if (R() < .3 && k > 0) continue; const x = x0 + s.dx * k * 1.5, z = z0 + s.dz * k * 1.5, y = hgt(x, z); G.box(x, y, z, .65, 1.25, .5, s.dx, s.dz, col(c), tint(col(c), .8)); addBld({ x, z, hw: .65, hd: .5, c: s.dx, s: s.dz, top: y + 1.3 }); k++; }
      nb++;
    }
    // señal de stop en cruces
    const n = nodes[s.nb]; if (n.de.length >= 3 && (s.type === 'residential' || s.type === 'unclassified') && R() < .5) {
      const off = s.w / 2 + .5, x = s.bx - s.dx * (s.w / 2 + 2) - s.dz * off, z = s.bz - s.dz * (s.w / 2 + 2) + s.dx * off, y = hgt(x, z);
      if (freeAt(x, z, .3) && !roadHitEx(x, z, .3, s)) { G.box(x, y, z, .04, 2.3, .04, 1, 0, col('#888')); const sg = new THREE.Mesh(new THREE.CylinderGeometry(.33, .33, .04, 8), new THREE.MeshLambertMaterial({ color: 0xc81e1e })); sg.rotation.x = Math.PI / 2; sg.rotation.y = Math.atan2(-s.dx, -s.dz); sg.position.set(x, y + 2.35, z); scene.add(sg); }
      // línea de detención
      const lx0 = s.bx - s.dx * (s.w / 2 + 1.2), lz0 = s.bz - s.dz * (s.w / 2 + 1.2);
      for (let l = 0; l < s.w / 2 - .2; l += .5) { const px = lx0 - s.dz * (l + .25), pz = lz0 + s.dx * (l + .25); G.face([[px - s.dx * .2 - s.dz * .25, hgt(px, pz) + .33, pz - s.dz * .2 + s.dx * .25], [px + s.dx * .2 - s.dz * .25, hgt(px, pz) + .33, pz + s.dz * .2 + s.dx * .25], [px + s.dx * .2 + s.dz * .25, hgt(px, pz) + .33, pz + s.dz * .2 - s.dx * .25], [px - s.dx * .2 + s.dz * .25, hgt(px, pz) + .33, pz - s.dz * .2 - s.dx * .25]], col('#f0f0ea'), null, [px, hgt(px, pz) - 5, pz]); }
    }
  }
  // bolardos en calles peatonales del casco
  for (const s of segs) {
    if (s.type !== 'pedestrian' || Math.hypot(s.ax - OLD.x, s.az - OLD.z) > 500) continue;
    for (const side of [1, -1]) { const x = s.ax - s.dz * (s.w / 2 - .3) * side, z = s.az + s.dx * (s.w / 2 - .3) * side, y = hgt(x, z); if (roadHitEx(x, z, .2, s)) continue; G.box(x, y, z, .09, .9, .09, 1, 0, col('#3b3b3b')); }
  }
  // Plaza Real: fuente, bancos y árboles
  { const pr = { x: (POI.ayto.x + POI.iglesia.x) / 2, z: (POI.ayto.z + POI.iglesia.z) / 2 }, y = hgt(pr.x, pr.z), Gs = new GB();
    for (let i = 0; i < 12; i++) { const a0 = i / 12 * 6.283, a1 = (i + 1) / 12 * 6.283; Gs.face([[pr.x + Math.cos(a0) * 2.6, y - .3, pr.z + Math.sin(a0) * 2.6], [pr.x + Math.cos(a1) * 2.6, y - .3, pr.z + Math.sin(a1) * 2.6], [pr.x + Math.cos(a1) * 2.6, y + .7, pr.z + Math.sin(a1) * 2.6], [pr.x + Math.cos(a0) * 2.6, y + .7, pr.z + Math.sin(a0) * 2.6]], WHITE, 'auto', [pr.x, y, pr.z]); }
    Gs.box(pr.x, y, pr.z, .35, 2.2, .35, 1, 0, WHITE, WHITE, 'auto'); addMesh(Gs, matStone); addCirc(pr.x, pr.z, 2.6, y + .7);
    const water = new THREE.Mesh(new THREE.CircleGeometry(2.4, 20), new THREE.MeshLambertMaterial({ color: 0x4f8fb0 })); water.rotation.x = -Math.PI / 2; water.position.set(pr.x, y + .55, pr.z); scene.add(water);
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + .4, x = pr.x + Math.cos(a) * 8, z = pr.z + Math.sin(a) * 8, yy = hgt(x, z), c = -Math.sin(a), s2 = Math.cos(a); G.box(x, yy + .42, z, 1, .07, .25, c, s2, col('#7a5232')); G.box(x + Math.cos(a) * .22, yy + .5, z + Math.sin(a) * .22, 1, .4, .04, c, s2, col('#7a5232')); G.box(x, yy - .2, z, .9, .62, .1, c, s2, iron); }
  }
  addMesh(G, matV, true, true);
}

// ---------- Pelayos de la Presa y Pantano de San Juan (distancias acortadas) ----------
const PEL = { x: 2350, z: 760 };              // Pelayos de la Presa
const LAKE = { x: 3700, z: -250, rx: 900, rz: 520, y: -100 }; // Pantano de San Juan (cota 580 m)
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function extH(x, z) {
  const dl = Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
  const hills = -55 + 30 * Math.sin(x * .0023 + 1) * Math.cos(z * .003) + 12 * Math.sin(x * .011 + z * .007);
  const basin = lerp(LAKE.y - 6, hills, smooth(.92, 1.45, dl));
  const pel = Math.hypot(x - PEL.x, z - PEL.z);
  return lerp(-88, basin, smooth(120, 380, pel));
}
function extRoads(data) {
  // empalme con el último punto de la M-501 hacia el este
  let ex = -1e9, ez = 0;
  for (const [t, n, p] of data.roads) if (t === 'primary') for (let i = 0; i < p.length; i += 2) if (p[i] > ex) { ex = p[i]; ez = p[i + 1]; }
  const pts = [ex, ez], add = (x, z) => pts.push(x, z);
  for (let t = 1; t <= 12; t++) { const k = t / 12; add(lerp(ex, PEL.x - 120, k), lerp(ez, PEL.z + 40, k) + Math.sin(k * 6) * 30); }
  data.roads.push(['primary', 'Carretera de los Pantanos (M-501)', pts]);
  const p2 = [PEL.x - 120, PEL.z + 40]; for (let t = 1; t <= 14; t++) { const k = t / 14; p2.push(lerp(PEL.x - 120, LAKE.x - LAKE.rx * .82, k) + Math.sin(k * 5) * 40, lerp(PEL.z + 40, LAKE.z + 260, k)); }
  data.roads.push(['secondary', 'Carretera del Pantano de San Juan', p2]);
  // calles de Pelayos
  const st = ['Calle Real', 'Calle del Monasterio', 'Calle de la Presa', 'Calle de San Juan', 'Calle del Alberche', 'Calle Mayor'];
  for (let i = -2; i <= 2; i++) data.roads.push(['residential', st[(i + 2) % st.length] + ' (Pelayos)', [PEL.x - 220, PEL.z + i * 55, PEL.x + 220, PEL.z + i * 55 + 15]]);
  for (let i = -3; i <= 3; i++) data.roads.push(['residential', st[(i + 9) % st.length] + ' (Pelayos)', [PEL.x + i * 70, PEL.z - 130, PEL.x + i * 70 + 10, PEL.z + 140]]);
  // carretera de la orilla
  const p3 = []; for (let a = 2.2; a <= 3.9; a += .1) p3.push(LAKE.x + Math.cos(a) * LAKE.rx * 1.12, LAKE.z + Math.sin(a) * LAKE.rz * 1.15);
  data.roads.push(['tertiary', 'Camino del Pantano', p3]);
}
function buildLake() {
  const geo = new THREE.CircleGeometry(1, 64); geo.rotateX(-Math.PI / 2);
  const w = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({ color: 0x2f6f8f, shininess: 90, specular: 0x88aacc, transparent: true, opacity: .93 }));
  w.scale.set(LAKE.rx * 1.08, 1, LAKE.rz * 1.08); w.position.set(LAKE.x, LAKE.y, LAKE.z); scene.add(w); lakeMesh = w;
  // presa al sur
  const G = new GB(), dx = LAKE.x + 300, dz = LAKE.z + LAKE.rz * 1.02;
  G.box(dx, LAKE.y - 40, dz, 160, 44, 6, Math.cos(-.2), Math.sin(-.2), col('#c9c4b8'), col('#9e9a92'), 'auto');
  // playa de El Muro con sombrillas y chiringuito
  const bx = LAKE.x - LAKE.rx * 1.08, bz = LAKE.z + LAKE.rz * .5;
  for (let i = 0; i < 14; i++) { const x = bx + mr(-40, 40), z = bz + mr(-20, 20), y = hgt(x, z); G.box(x, y, z, .04, 2.2, .04, 1, 0, col('#ddd')); const um = new THREE.Mesh(new THREE.ConeGeometry(1.4, .6, 8), new THREE.MeshLambertMaterial({ color: pickM([0xe74c3c, 0xf1c40f, 0x3498db, 0x2ecc71]) })); um.position.set(x, y + 2.3, z); scene.add(um); }
  const cy = hgt(bx + 50, bz - 25); G.box(bx + 50, cy - 1, bz - 25, 6, 4.2, 4, 1, 0, col('#d9c39a'), col('#8b5a2b'));
  const ch = textSprite('Chiringuito El Muro', .9); ch.position.set(bx + 50, cy + 6, bz - 25); scene.add(ch);
  addBld({ x: bx + 50, z: bz - 25, hw: 6, hd: 4, c: 1, s: 0, top: cy + 3.2 });
  addMesh(G, matStone);
  const lb = textSprite('Pantano de San Juan', 2.2, '#fff', 'rgba(20,70,110,.8)'); lb.position.set(LAKE.x, LAKE.y + 40, LAKE.z); scene.add(lb);
  const pl = textSprite('Pelayos de la Presa', 1.6, '#fff', 'rgba(110,40,120,.8)'); pl.position.set(PEL.x, hgt(PEL.x, PEL.z) + 30, PEL.z); scene.add(pl);
  // ruinas del Monasterio de Santa María la Real de Valdeiglesias (Pelayos)
  { const mx2 = PEL.x + 260, mz2 = PEL.z - 160, y = hgt(mx2, mz2), M = new GB();
    M.box(mx2, y - 1, mz2 - 12, 20, 13, 1.2, 1, 0, WHITE, WHITE, 'auto'); M.box(mx2 - 20, y - 1, mz2, 1.2, 15, 12, 1, 0, WHITE, WHITE, 'auto'); M.box(mx2 + 20, y - 1, mz2, 1.2, 9, 12, 1, 0, WHITE, WHITE, 'auto');
    for (let i = -16; i <= 16; i += 8) M.box(mx2 + i, y - 1, mz2 + 4, .9, 11, .9, 1, 0, WHITE, WHITE, 'auto');
    addMesh(M, matStone); addBld({ x: mx2, z: mz2 - 12, hw: 20, hd: 1.2, c: 1, s: 0, top: y + 12 }); addBld({ x: mx2 - 20, z: mz2, hw: 1.2, hd: 12, c: 1, s: 0, top: y + 14 }); addBld({ x: mx2 + 20, z: mz2, hw: 1.2, hd: 12, c: 1, s: 0, top: y + 8 });
    const s2 = textSprite('Monasterio de Pelayos', 1); s2.position.set(mx2, y + 18, mz2); scene.add(s2);
    POI.monasterio = { id: 'monasterio', name: 'Monasterio de Pelayos', x: mx2, z: mz2, kind: 'ruin' };
  }
  POI.pantano = { id: 'pantano', name: 'Pantano de San Juan · El Muro', x: bx + 30, z: bz - 30, kind: 'beach' };
  POI.pelayos = { id: 'pelayos', name: 'Pelayos de la Presa', x: PEL.x, z: PEL.z, kind: 'town' };
}
let lakeMesh = null;

// ---------- Los Pelayeros (banda rival) ----------
function newPelayero(x, z, armed) {
  const g = personMesh(pickM(['#6c3483', '#f4d03f', '#7d3c98']), pickM(SKINS), pickM(['#1b2631', '#4a235a']), pickM(['#111', '#2b1d14']), { cap: Math.random() < .5 ? '#f4d03f' : null });
  const nm = textSprite('Pelayero', .3, '#f4d03f', 'rgba(60,0,70,.75)'); nm.position.y = 2.2; g.add(nm);
  const b = { g, x, z, yaw: 0, hp: 70, st: 'idle', cd: mr(.5, 1.5), ph: Math.random() * 6, punchT: 0, vx: 0, vz: 0, y: 0, vy: 0, tm: 0, gang: true, armed, hx: x, hz: z };
  g.position.set(x, hgt(x, z), z); brawlers.push(b); return b;
}
const PEL_TAUNT = ['¡Los de San Martín sois unos paletos!', '¡Esto es Pelayos, aquí mandamos nosotros!', '¡Vete a tu pueblo, sanmartineño!', '¡El pantano es nuestro!'];
function spawnPelayosGang() {
  for (let i = 0; i < 5; i++) { const r = nearSeg(PEL.x + mr(-150, 150), PEL.z + mr(-100, 100), 60); if (r) { const x = r.s.ax + r.s.dx * r.t, z = r.s.az + r.s.dz * r.t; newPelayero(x, z, Math.random() < .4); } }
}

// ---------- Incendio forestal en el Pantano ----------
const fires = []; let fireOn = false, fireSpawnT = 0, truck = null;
const flameMat = new THREE.SpriteMaterial({ color: 0xff7a1a, transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending, map: canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 40, 2, 32, 36, 30); gr.addColorStop(0, 'rgba(255,255,200,1)'); gr.addColorStop(.4, 'rgba(255,150,30,.9)'); gr.addColorStop(1, 'rgba(255,40,0,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(32, 2); g.quadraticCurveTo(60, 40, 32, 62); g.quadraticCurveTo(4, 40, 32, 2); g.fill(); }, false) });
const smokeMat = new THREE.SpriteMaterial({ color: 0x444444, transparent: true, opacity: .45, depthWrite: false, map: canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }, false) });
function addFire(x, z) {
  for (const f of fires) if (Math.hypot(f.x - x, f.z - z) < 14) return;
  if (fires.length > 46) return;
  const g = new THREE.Group(); const fl = []; for (let i = 0; i < 4; i++) { const s = new THREE.Sprite(flameMat); s.position.set(mr(-3, 3), 0, mr(-3, 3)); g.add(s); fl.push(s); }
  const sm = new THREE.Sprite(smokeMat); sm.scale.set(18, 18, 1); sm.position.y = 14; g.add(sm);
  g.position.set(x, hgt(x, z), z); scene.add(g); fires.push({ x, z, g, fl, hp: 1, age: 0 });
}
function startFire() {
  fireOn = true; fireSpawnT = 70;
  for (let i = 0; i < 6; i++) addFire(LAKE.x - LAKE.rx * .95 + mr(-60, 20), LAKE.z + mr(-150, 150));
  // camión de bomberos
  const p = roadPointNear({ x: PEL.x - 200, z: PEL.z + 30 });
  truck = makeCar('civil', '#c0392b'); truck.mesh.geometry = truckGeo(); truck.isTruck = true; truck.x = p.x; truck.z = p.z; truck.yaw = -Math.PI / 2; truck.mode = 'parked'; truck.driver = false; truck.acc = 7; truck.max = 26; truck.keep = true; placeCar(truck);
  hint('Coge el camión de bomberos (rojo) y apaga el fuego con PEGAR / clic', 5);
}
function truckGeo() {
  return merge([[BOX, M4(0, .9, 0, 0, 0, 0, 2.3, 1.3, 6.4), col('#c0392b')], [BOX, M4(0, 1.9, 2.1, 0, 0, 0, 2.2, 1, 1.9), col('#c0392b')], [BOX, M4(0, 1.95, 3.07, 0, 0, 0, 2, .7, .05), col('#1a222b')],
    [BOX, M4(0, 1.75, -.9, 0, 0, 0, .5, .3, 4.2), col('#d0d0d0')], [BOX, M4(0, 2.45, 2.1, 0, 0, 0, 1.4, .14, .3), col('#2255ff')], [BOX, M4(0, 1, 0, 0, 0, 0, 2.32, .15, 6.42), col('#f1c40f')],
    ...[-1.15, 1.15].flatMap(sx => [-2.2, 0, 2.2].map(sz => [WHEEL, M4(sx, .45, sz, 0, 0, Math.PI / 2, 1.35, 1, 1.35), col('#111')]))]);
}
const sprays = [];
function sprayWater() {
  const src = player.car || player; const yaw = player.car ? player.car.yaw : camS.yaw;
  const range = player.car && player.car.isTruck ? 22 : 6;
  for (let i = 0; i < 8; i++) { const s = new THREE.Sprite(smokeMat.clone()); s.material.color.set(0x9fd8ff); s.material.opacity = .7; s.scale.set(1.2, 1.2, 1); s.position.set(src.x + Math.sin(yaw) * 2, hgt(src.x, src.z) + 2.5, src.z + Math.cos(yaw) * 2); scene.add(s); sprays.push({ s, vx: Math.sin(yaw + mr(-.12, .12)) * range * 1.6, vz: Math.cos(yaw + mr(-.12, .12)) * range * 1.6, vy: 3, t: .6 }); }
  for (const f of fires) { const dx = f.x - src.x, dz = f.z - src.z, d = Math.hypot(dx, dz); if (d < range + 4 && Math.abs(wrapA(Math.atan2(dx, dz) - yaw)) < .5) f.hp -= .35; }
  beep(200, .15, 'sawtooth', .04);
}
function updFire(dt) {
  for (const sp of [...sprays]) { sp.t -= dt; sp.vy -= 9 * dt; sp.s.position.x += sp.vx * dt; sp.s.position.z += sp.vz * dt; sp.s.position.y += sp.vy * dt; sp.s.material.opacity = sp.t; if (sp.t <= 0) { scene.remove(sp.s); sprays.splice(sprays.indexOf(sp), 1); } }
  if (!fireOn) return;
  const T = performance.now() / 1000;
  fireSpawnT -= dt;
  for (const f of [...fires]) {
    f.age += dt;
    for (const [i, s] of f.fl.entries()) { const k = (2.5 + Math.sin(T * 9 + i * 2) * .6) * f.hp * 2.4; s.scale.set(k, k * 1.6, 1); s.position.y = k * .7; }
    if (f.hp <= 0) { scene.remove(f.g); fires.splice(fires.indexOf(f), 1); continue; }
    // el viento empuja el fuego hacia el oeste (hacia San Martín)
    if (fireSpawnT > -200 && Math.random() < dt * .045) addFire(f.x - mr(18, 40), f.z + mr(-30, 30));
    if (f.x < 1150) { endFireMission(false); return; }
  }
  const front = fires.reduce((m, f) => Math.min(m, f.x), 1e9);
  S.fireFront = front;
  if (fires.length === 0) endFireMission(true);
}
function endFireMission(ok) {
  fireOn = false; for (const f of fires) scene.remove(f.g); fires.length = 0;
  if (S.mission && S.mission.id === 'incendio') { if (ok) nextStep(); else endMission(false, '¡El fuego ha llegado a San Martín!'); }
}

// =====================================================================
//  BLOQUE 3 · día y noche, móvil (Pinchegram, Goricar),
//  controles de policía, mapa interactivo, gente nueva
// =====================================================================
// ---------- ciclo de día y noche (10 minutos) ----------
const DAY_LEN = 600;
let clockT = DAY_LEN * .36, nightK = 0;
const lampPos = [];
let lampGlow = null, stars = null, headLight = null;
const glowTex = canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(.25, 'rgba(255,210,140,.6)'); gr.addColorStop(1, 'rgba(255,180,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }, false);
function buildNight() {
  const pts = []; for (const p of lampPos) pts.push(p[0], p[1], p[2]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  lampGlow = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex, size: 7, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  scene.add(lampGlow);
  const sp = []; for (let i = 0; i < 900; i++) { const a = Math.random() * 6.283, e = Math.random() * 1.4 + .05, r = 4200; sp.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); scene.add(stars);
  headLight = new THREE.SpotLight(0xfff1c8, 0, 60, .5, .6, 0); scene.add(headLight, headLight.target);
}
const C_DAY = { top: col('#5f97d1'), mid: col('#a9cbe8'), bot: col('#e8e2cf') }, C_NIGHT = { top: col('#0d1838'), mid: col('#2b3d6b'), bot: col('#1d2744') }, C_DUSK = col('#f0985a');
const tmpCol = new THREE.Color();
function updDayNight(dt) {
  clockT = (clockT + dt) % DAY_LEN;
  const t = clockT / DAY_LEN, ang = t * 6.2832, el = -Math.cos(ang);
  const day = clamp((el + .12) / .4, 0, 1); nightK = 1 - day;
  const dusk = clamp(1 - Math.abs(el) / .25, 0, 1);
  SUNDIR.set(Math.sin(ang) * .8, clamp(el, .18, .62), .38).normalize(); // sol nunca muy alto: sombras largas todo el día
  // con color real: más sol y menos luz de relleno = sombras con cuerpo
  sun.intensity = (1.36 * day + .1 * nightK) * LI; sun.color.copy(tmpCol.set('#9fb4e8').lerp(col('#ffe4bd'), day).lerp(col('#ffb070'), dusk * .5)); hemi.intensity = (.5 + .12 * day) * LI * (.12 + .18 * day);
  hemi.color.copy(tmpCol.set('#8fa6dd').lerp(col('#c6dcff'), day)); hemi.groundColor.copy(tmpCol.set('#4a4a5a').lerp(col('#6e5a3e'), day));
  const U = scene.userData.sky.material.uniforms;
  U.top.value.copy(C_NIGHT.top).lerp(C_DAY.top, day); U.mid.value.copy(C_NIGHT.mid).lerp(C_DAY.mid, day).lerp(C_DUSK, dusk * .55); U.bot.value.copy(C_NIGHT.bot).lerp(C_DAY.bot, day).lerp(C_DUSK, dusk * .35);
  if (!S.inside) scene.fog.color.copy(U.mid.value).lerp(tmpCol.set('#f0dcc0'), .3 * day); // bruma cálida
  if (lampGlow) lampGlow.material.opacity = nightK;
  if (stars) stars.material.opacity = nightK * .9;
  const em = nightK * .85; for (const k in matFac) { matFac[k].up.emissive.setRGB(em, em * .82, em * .5); matFac[k].gr.emissive.setRGB(em, em * .82, em * .5); }
  matShop.emissive.setRGB(em * .62, em * .5, em * .3);
  matLamp.color.setRGB(.6 + nightK * .4, .55 + nightK * .4, .4 + nightK * .3);
  if (jaki && jaki.label) jaki.label.visible = player.car !== jaki;
  // faros del coche del jugador
  const pc = player.car;
  if (pc && nightK > .2) { const f0 = Math.sin(pc.yaw), f1 = Math.cos(pc.yaw), y = hgt(pc.x, pc.z); headLight.intensity = nightK * 2.4 * LI; headLight.position.set(pc.x + f0 * 2.2, y + .9, pc.z + f1 * 2.2); headLight.target.position.set(pc.x + f0 * 20, y, pc.z + f1 * 20); }
  else headLight.intensity = 0;
  const h = Math.floor(t * 24), m = Math.floor((t * 24 - h) * 60);
  const ck = (typeof dayShort === 'function' ? dayShort() + ' ' : '') + String(h).padStart(2, '0') + ':' + String(m - m % 5).padStart(2, '0'); const ce = $('clock'); if (ce.dataset.t !== ck) { ce.dataset.t = ck; ce.innerHTML = ico('clock') + '<span>' + ck + '</span>'; }
  // cambio de gente en el Parque de la Bola
  const night = nightK > .6;
  if (night !== S.wasNight) { S.wasNight = night; for (const c of CHARS) if (c.dayOnly) { c.g.visible = !night; c.hidden = night; } for (const o of nightCrew) o.g.visible = night; if (night) hint('Se hace de noche en San Martín', 2.5); }
}
// ---------- chavales de las litronas (de noche en la Bola) ----------
const nightCrew = [];
function buildNightCrew() {
  const p = POI.bola2;
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * 6.283, x = p.x - 6 + Math.cos(a) * 1.6, z = p.z + 6 + Math.sin(a) * 1.6;
    const g = personMesh(pickM(['#2c3e50', '#7f8c8d', '#c0392b', '#16a085', '#111']), pickM(SKINS), pickM(PANTS), '#111');
    const bottle = new THREE.Mesh(merge([[BOX, M4(0, 0, 0, 0, 0, 0, .09, .34, .09), col('#5a3d12')], [BOX, M4(0, .21, 0, 0, 0, 0, .05, .08, .05), col('#e0b31c')]]), matV);
    bottle.position.set(0, -.6, .06); g.userData.arms[1].add(bottle); g.userData.arms[1].rotation.x = -.8;
    g.position.set(x, hgt(x, z) + .08, z); g.rotation.y = Math.atan2(p.x - 6 - x, p.z + 6 - z); g.visible = false;
    nightCrew.push({ g, x, z, ph: Math.random() * 6 });
  }
  const lb = textSprite('Los chavales de las litronas', .32, '#ffe08a', 'rgba(0,0,0,.6)'); lb.position.y = 2.3; nightCrew[0].g.add(lb);
}
function updNightCrew(dt) { if (nightK < .6) return; const T = performance.now() / 1000; for (const o of nightCrew) { o.g.userData.arms[1].rotation.x = -.8 - Math.max(0, Math.sin(T * .7 + o.ph)) * 1.2; } }

// ---------- móvil ----------
const phone = { app: 'home', live: null };
const cam2 = new THREE.PerspectiveCamera(58, .75, .2, 3000);
const STREAMERS = [['daperez', 'Daperez', 'Exclusiva en directo desde La Marquesina'], ['joni', 'Joni Porroncho', 'De tranquis en La Marquesina con los colegas'], ['jonif', 'Joni', 'En La Marquesina con Daperez y el Porroncho'], ['papi', 'Papi', 'Desde el banco de la Bola'], ['furti', 'Furti', 'Con la motillo por el pueblo']];
const NICKS = ['sanmartineño_92', 'lacorredera', 'pantano_lover', 'castillo_coracera', 'gredosboy', 'fiestas_sm', 'zambombo_fan', 'pelayero_infiltrado', 'la_bola_crew', 'valdeiglesias_tv'];
const CHAT = ['JAJAJAJA', '¡Saludos desde el pantano!', 'qué pasa {n}!!', 'esto es mejor que la tele', 'sube el volumen', 'el finde fiesta en el Lillo\'s', 'acaba de pasar Furti con la moto jajaja', 'dónde estás exactamente?', 'que se vea la cara!!', 'saludos a la Lola', '¿hay control de la Guardia Civil en La Marquesina?', 'menudo personaje', 'los pelayeros no tienen nada que hacer', 'grande {n}'];
function openPhone() { if (document.pointerLockElement) document.exitPointerLock(); $('phone').classList.add('on'); document.body.classList.add('phoneon'); phoneApp('home'); }
function closePhone() { $('phone').classList.remove('on', 'live'); document.body.classList.remove('phoneon'); phone.live = null; }
function phoneApp(a) {
  phone.app = a; phone.live = a === 'live' ? phone.live : null; $('phone').classList.toggle('live', a === 'live');
  for (const id of ['phHome', 'phZamb', 'phLive', 'phJaki', 'phCurro', 'phCole', 'phRadio']) $(id).style.display = 'none';
  $({ home: 'phHome', zamb: 'phZamb', live: 'phLive', jaki: 'phJaki', curro: 'phCurro', cole: 'phCole', radio: 'phRadio' }[a]).style.display = 'flex';
  if (a === 'radio') renderRadioApp();
  if (a === 'curro') renderCurro(); if (a === 'cole') renderCole();
  if (a === 'zamb') {
    $('zList').innerHTML = STREAMERS.map(([id, n, d], i) => `<button class="zItem" data-i="${i}"><b></b><span></span><em>EN DIRECTO · ${Math.floor(mr(40, 900))}</em></button>`).join('');
    $('zList').querySelectorAll('.zItem').forEach(b => { const s = STREAMERS[+b.dataset.i]; b.querySelector('b').textContent = s[1]; b.querySelector('span').textContent = s[2]; b.onclick = () => { phone.live = s; phone.viewers = Math.floor(mr(80, 1500)); $('liveN').textContent = s[1]; $('liveChat').innerHTML = ''; phoneApp('live'); }; });
  }
  if (a === 'jaki') $('jakiS').textContent = jaki ? 'Tu C15 está aparcada. La tienes marcada en verde en el radar.' : 'Tu C15 está en el garaje.';
}
let chatT = 0;
function updPhone(dt) {
  if (!phone.live) return;
  chatT -= dt; if (chatT <= 0) {
    chatT = mr(.6, 2.2); const L = $('liveChat'), d = document.createElement('div');
    const n = phone.live[1].split(' ')[0], b = document.createElement('b'); b.textContent = pickM(NICKS) + ': '; d.append(b, pickM(CHAT).replace('{n}', n));
    L.append(d); while (L.children.length > 7) L.firstChild.remove();
    phone.viewers += Math.round(mr(-8, 14)); $('liveV').textContent = '● ' + phone.viewers + ' viendo';
  }
}
function streamerObj(id) { if (id === 'furti') return { x: furti.x, z: furti.z, yaw: furti.yaw, y: hgt(furti.x, furti.z) + .5 }; const c = CHARS.find(c => c.id === id); if (!c) return null; return { x: c.x, z: c.z, yaw: c.yaw, y: c.room ? IY : (c.sit !== undefined ? c.sit + .5 : hgt(c.x, c.z)) }; }
function renderStream() {
  if (!phone.live || !$('phone').classList.contains('on')) return;
  const o = streamerObj(phone.live[0]); if (!o) return;
  const el = $('phScr'), r = el.getBoundingClientRect(); if (r.width < 10) return;
  const T = performance.now() / 1000, f0 = Math.sin(o.yaw), f1 = Math.cos(o.yaw);
  cam2.position.set(o.x + f0 * 2.1 + Math.sin(T * .8) * .15, o.y + 1.85 + Math.sin(T * 1.3) * .05, o.z + f1 * 2.1);
  cam2.lookAt(o.x - f0 * 2, o.y + 1.45, o.z - f1 * 2); cam2.aspect = r.width / r.height; cam2.updateProjectionMatrix();
  const H = renderer.domElement.clientHeight;
  renderer.setScissorTest(true); renderer.setViewport(r.left, H - r.bottom, r.width, r.height); renderer.setScissor(r.left, H - r.bottom, r.width, r.height);
  const fogC = scene.fog.color.clone(); if (o.y >= IY - 1) scene.fog.color.set('#000');
  renderer.render(scene, cam2); scene.fog.color.copy(fogC);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, renderer.domElement.clientWidth, H);
}
// ---------- Goricar: tu C15 ----------
let jaki = null;
function c15Geo() {
  const w = col('#f1f0ea'), gl = col('#1a222b'), bk = col('#151515'), gr = col('#3a3a3a');
  return merge([[BOX, M4(0, .55, .1, 0, 0, 0, 1.66, .5, 4.05), w], [BOX, M4(0, .78, 1.55, -.15, 0, 0, 1.6, .2, 1), w],
    [BOX, M4(0, 1.1, .45, 0, 0, 0, 1.58, .5, 1.1), gl], [BOX, M4(0, 1.38, .4, 0, 0, 0, 1.6, .06, 1.1), w], [BOX, M4(0, 1.1, 1.05, -.6, 0, 0, 1.56, .05, .55), gl],
    [BOX, M4(0, 1.32, -1.05, 0, 0, 0, 1.7, 1.12, 2.1), w], [BOX, M4(0, 1.35, -2.11, 0, 0, 0, 1.4, .7, .02), col('#d9d8d2')],
    [BOX, M4(0, .38, 2.12, 0, 0, 0, 1.7, .22, .12), bk], [BOX, M4(0, .38, -2.12, 0, 0, 0, 1.7, .22, .12), bk],
    ...[-.8, .8].flatMap(sx => [-1.3, 1.35].map(sz => [WHEEL, M4(sx, .32, sz, 0, 0, Math.PI / 2, .95, 1, .95), bk])),
    [BOX, M4(-.55, .7, 2.13, 0, 0, 0, .35, .18, .04), col('#fff7d6')], [BOX, M4(.55, .7, 2.13, 0, 0, 0, .35, .18, .04), col('#fff7d6')],
    [BOX, M4(0, .7, 2.14, 0, 0, 0, .55, .14, .03), gr], [BOX, M4(.6, .7, -2.13, 0, 0, 0, .2, .3, .03), col('#c41414')], [BOX, M4(-.6, .7, -2.13, 0, 0, 0, .2, .3, .03), col('#c41414')]]);
}
function callJaki() {
  const r = spawnPoint(12, 30); if (!r) { $('jakiS').textContent = 'No hay sitio para aparcar aquí cerca.'; return; }
  if (!jaki) { jaki = makeCar('civil', '#f1f0ea'); jaki.mesh.geometry = c15Geo(); jaki.keep = true; jaki.mine = true; jaki.acc = 7.5; jaki.max = 28; const lb = textSprite('Goricar', .4, '#9eff9e', 'rgba(0,0,0,.6)'); lb.position.y = 2.6; jaki.mesh.add(lb); jaki.label = lb; }
  if (player.car === jaki) return;
  if (jaki.burnt) { jaki.burnt = false; jaki.noSteal = false; jaki.mesh.geometry = c15Geo(); }
  jaki.boomT = 0;
  const s = r.s, t = r.t, off = s.w / 2 - .95; jaki.x = s.ax + s.dx * t - s.dz * off; jaki.z = s.az + s.dz * t + s.dx * off; jaki.yaw = Math.atan2(s.dx, s.dz); jaki.vx = jaki.vz = 0; jaki.mode = 'parked'; jaki.driver = false; jaki.hp = 100; jaki.dead = false; placeCar(jaki);
  $('jakiS').textContent = 'Tu C15 te espera a ' + Math.round(Math.hypot(jaki.x - player.x, jaki.z - player.z)) + ' m. ¡Brum!'; hint('Tu Goricar (C15) está aparcada cerca. Mírala en el radar', 3); beep(660, .1, 'triangle', .2);
}

// ---------- controles de policía ----------
const CHECKS = [];
function buildChecks() {
  const want = ['Carretera de Ávila', 'Avenida del Ferrocarril'];
  const cone = new GB();
  for (const nm of want) {
    const cands = segs.filter(s => s.name === nm && s.len > 28 && Math.hypot(s.ax - OLD.x, s.az - OLD.z) < 700); if (!cands.length) continue;
    const s = cands[Math.floor(cands.length / 2)], t = s.len / 2, x = s.ax + s.dx * t, z = s.az + s.dz * t;
    const ck = { x, z, s, cd: 0, name: nm, cops: [] };
    for (const [lt, ll] of [[-6, -.5], [-3, 0], [0, .5], [3, 0], [6, -.5]]) { const cx = x + s.dx * lt - s.dz * ll, cz = z + s.dz * lt + s.dx * ll, cy = hgt(cx, cz); cone.box(cx, cy + .3, cz, .18, .55, .18, 1, 0, col('#ff6a00'), col('#ff6a00')); cone.box(cx, cy + .3, cz, .26, .04, .26, 1, 0, col('#222')); cone.box(cx, cy + .55, cz, .17, .1, .17, 1, 0, col('#f4f4f4')); }
    for (const sd of [1, -1]) { const c = makeCar('gc'); const off = s.w / 2 + 1.2; c.x = x + s.dx * sd * 9 - s.dz * off * sd; c.z = z + s.dz * sd * 9 + s.dx * off * sd; c.yaw = Math.atan2(s.dx, s.dz) + sd * .5; c.mode = 'parked'; c.driver = true; c.keep = true; c.checkCar = true; placeCar(c); }
    for (const sd of [1, -1]) { const off = s.w / 2 + .4, b = newCop(x - s.dz * off * sd + s.dx * sd * 1.5, z + s.dx * off * sd + s.dz * sd * 1.5, true); b.patrol = true; b.st = 'check'; b.yaw = Math.atan2(s.dz * sd, -s.dx * sd); ck.cops.push(b); }
    const sg = textSprite('CONTROL · GUARDIA CIVIL', .7, '#fff', 'rgba(20,90,50,.9)'); sg.position.set(x, hgt(x, z) + 4, z); scene.add(sg); labels.push(sg);
    CHECKS.push(ck);
  }
  addMesh(cone, matV);
}
function updChecks(dt) {
  const pc = player.car;
  for (const ck of CHECKS) {
    ck.cd -= dt;
    if (!pc || S.wanted > 0 || ck.cd > 0 || uiOpen()) continue;
    if (Math.hypot(pc.x - ck.x, pc.z - ck.z) < 14 && ck.cops.some(b => b.st === 'check')) {
      if (Math.random() > .35 + (S.gang || 0) * .006) { ck.cd = 90; hint('Los guardias te hacen señas para que sigas', 2.5); continue; }
      ck.cd = 150; pc.vx *= .1; pc.vz *= .1;
      openDlg({ name: 'Guardia Civil', text: 'Buenas. Control de la Guardia Civil. Pare el motor y baje la ventanilla: vamos a registrar el vehículo.', opts: [
        ['Dejar que registren el coche', () => searchCar(ck)],
        ['Mandarlos a tomar por culo', () => { closeDlg(); hint('Tú: «¡Iros a tomar por culo!»', 2.5); for (const b of ck.cops) b.st = 'fight'; setWanted(Math.max(S.wanted, 3)); daperezPost(4); banner('¡PERSECUCIÓN!', 'Has mandado a la Guardia Civil a tomar por culo', 2.5); }],
        ['Pisar el acelerador', () => { closeDlg(); setWanted(Math.max(S.wanted, 2)); hint('Te saltas el control…', 2); }]] });
    }
  }
}
function searchCar(ck) {
  const drugs = Object.keys(S.inv).filter(k => ITEMS[k].k === 'droga'), arms = Object.keys(S.weap).filter(k => S.weap[k]);
  fade();
  if (!drugs.length && !arms.length) { dlgPlain('Guardia Civil', 'Todo en orden. Puede continuar. Buen día.'); return; }
  const fine = 300, list = [...drugs.map(k => ITEMS[k].n), ...arms.map(k => WEAP[k].n)].join(', ');
  for (const k of drugs) delete S.inv[k]; S.weap = {}; S.ammo = 0; S.eq = 'puno'; updWeapHUD(); updHandMesh();
  if (S.money >= fine) { S.money -= fine; updMoney(); save(); dlgPlain('Guardia Civil', `Vaya, vaya… Le encontramos: ${list}. Queda todo requisado y una multa de ${fine} €.`); }
  else { save(); openDlg({ name: 'Guardia Civil', text: `Le encontramos: ${list}. Y encima no tiene para la multa. Salga del vehículo.`, opts: [['Salir del coche', () => { closeDlg(); pullOut(); setWanted(Math.max(S.wanted, 1)); }]] }); }
}
function dlgPlain(n, t) { openDlg({ name: n, text: t, opts: [['Vale', closeDlg]] }); }
// sacarte del coche y darte una paliza
let pullT = 0;
function pullOut() {
  const c = player.car; if (!c) return;
  const r0 = -Math.cos(c.yaw), r1 = Math.sin(c.yaw);
  player.x = c.x - r0 * 2; player.z = c.z - r1 * 2; player.y = hgt(player.x, player.z); player.yaw = c.yaw;
  c.mode = 'parked'; c.driver = false; c.vx = c.vz = 0; player.car = null; player.g.visible = true;
  document.body.classList.remove('incar');
  for (let i = 0; i < 2; i++) { const b = newCop(player.x + mr(-3, 3) - r0 * 2, player.z + mr(-3, 3) - r1 * 2, Math.random() < .5); b.temp = true; b.cd = .6; }
  hint('¡Te sacan del coche a la fuerza!', 2.5); camShake = .6; sfxHit();
}
// ---------- mapa interactivo ----------
let mapK = 1;
function mapClick(e) {
  e.stopPropagation(); const c = $('bigmap'), r = c.getBoundingClientRect();
  const px = (e.clientX - r.left) * (c.width / r.width), pz = (e.clientY - r.top) * (c.height / r.height);
  const x = px / (MS * mapK) + bounds.ox, z = pz / (MS * mapK) + bounds.oz;
  const sn = nearSeg(x, z, 80, s => s.drive);
  const p = sn ? { x: sn.s.ax + sn.s.dx * sn.t, z: sn.s.az + sn.s.dz * sn.t } : { x, z };
  customRoute = { x: p.x, z: p.z, t: 1e9, user: true }; routeTimer = 0; beep(880, .08, 'triangle', .2);
  const st = sn && sn.s.name ? sn.s.name : 'el punto marcado'; $('mapInfo').textContent = 'Destino: ' + st + ' · ' + Math.round(Math.hypot(p.x - player.x, p.z - player.z)) + ' m'; selectPlace({ n: st, t: 'Punto del mapa', x: p.x, z: p.z });
  drawBigMap();
}

// ============ entrada ============
const keys = {};
const inp = { x: 0, y: 0, hand: false, run: false };
let actQ = false, hornQ = false, punchQ = false;
// no hacer caso al teclado mientras se escribe (nombre, buscador del mapa…) ni antes de empezar
const typing = e => !!(e.target && e.target.closest && e.target.closest('input,textarea,select,[contenteditable]'));
addEventListener('keydown', e => {
  if (typing(e) || !running) return;
  keys[e.code] = true; if (e.repeat) return;
  if (e.code === 'KeyE' || e.code === 'KeyF' || e.code === 'Enter') actQ = true;
  if (e.code === 'KeyH') hornQ = true;
  if (e.code === 'KeyN' && player.car) setRadio((radioI + 1) % RADIO.length);
  if (e.code === 'Space' && !player.car) punchQ = true; // Q abre la rueda de armas
  if (e.code === 'KeyM') toggleMap();
  if (e.code === 'KeyC') S.cam = (S.cam + 1) % 3;
  if (e.code === 'KeyI') { if ($('ovInv').classList.contains('on')) $('ovInv').classList.remove('on'); else openInv(); }
  if (e.code === 'KeyR') cycleWeap();
  if (e.code === 'KeyX' && !uiOpen()) cycleCons(1);
  if (e.code === 'KeyZ' && !uiOpen()) useCons();
  if (e.code === 'KeyJ') { if ($('ovMis').classList.contains('on')) $('ovMis').classList.remove('on'); else { if (document.pointerLockElement) document.exitPointerLock(); renderMisList2(); $('ovMis').classList.add('on'); } }
  if (e.code === 'KeyP') { if ($('phone').classList.contains('on')) closePhone(); else openPhone(); }
  if (/Digit[1-4]/.test(e.code)) equip(['puno', 'porra', 'taser', 'pistola'][+e.code.slice(5) - 1]);
  if (e.code === 'Escape') { for (const id of ['ovMap', 'ovMis', 'ovShop', 'ovInv']) $(id).classList.remove('on'); closeDlg(); closePhone(); }
  if (/Arrow|Space/.test(e.code)) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
// joystick
const joy = { id: null, x0: 0, y0: 0, x: 0, y: 0 };
const knob = $('knob');
$('joy').addEventListener('pointerdown', e => {
  joy.id = e.pointerId; joy.x0 = e.clientX; joy.y0 = e.clientY; joy.x = joy.y = 0;
  const r = $('joy').getBoundingClientRect(); knob.style.display = 'block'; knob.style.left = (e.clientX - r.left - 60) + 'px'; knob.style.top = (e.clientY - r.top - 60) + 'px';
  $('joy').setPointerCapture(e.pointerId);
});
$('joy').addEventListener('pointermove', e => {
  if (e.pointerId !== joy.id) return;
  let dx = e.clientX - joy.x0, dy = e.clientY - joy.y0; const inCar = player.car && S.drive !== 'joystick'; if (inCar) dy = 0; const d = Math.hypot(dx, dy), m = inCar ? 62 : 50;
  if (d > m) { dx *= m / d; dy *= m / d; }
  joy.x = dx / m; joy.y = -dy / m; knob.firstChild.style.transform = `translate(${dx}px,${dy}px)`;
});
const joyEnd = e => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; knob.style.display = 'none'; knob.firstChild.style.transform = ''; };
$('joy').addEventListener('pointerup', joyEnd); $('joy').addEventListener('pointercancel', joyEnd);
const hold = (id, on, off) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('on'); on(); }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => { b.classList.remove('on'); off && off(); }); };
let tHand = false, tRun = false;
hold('bAct', () => actQ = true); hold('bHorn', () => hornQ = true); hold('bPunch', () => punchQ = true);
hold('bHand', () => tHand = true, () => tHand = false); hold('bRun', () => tRun = true, () => tRun = false);
// mirar: arrastrar (táctil) o ratón con puntero bloqueado
let drag = null;
const look = (dx, dy, k) => { camS.yaw = wrapA(camS.yaw - dx * k); camS.pitch = clamp(camS.pitch + dy * k * .8, -.15, 1.1); camS.lastLook = performance.now(); };
canvas.addEventListener('pointerdown', e => {
  if (!TOUCH && running && document.pointerLockElement !== canvas) { try { const r = canvas.requestPointerLock(); r && r.catch && r.catch(() => { }); } catch (er) { } }
  if (!TOUCH && document.pointerLockElement === canvas) { if (e.button === 0 && !uiOpen()) punchQ = true; return; }
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; camS.drag = true;
});
addEventListener('pointermove', e => {
  if (document.pointerLockElement === canvas) { look(e.movementX, e.movementY, .0024); return; }
  if (drag && e.pointerId === drag.id) { look(e.clientX - drag.x, e.clientY - drag.y, .006); drag.x = e.clientX; drag.y = e.clientY; }
});
addEventListener('pointerup', e => { if (drag && e.pointerId === drag.id) { drag = null; camS.drag = false; } });
$('mMap').onclick = () => toggleMap(); $('bigmap').onclick = mapClick; $('mapClose').onclick = () => $('ovMap').classList.remove('on'); $('mapClear').onclick = () => { customRoute = null; route = null; $('mapInfo').textContent = 'Destino borrado.'; drawBigMap(); };
$('mPhone').onclick = () => openPhone(); $('phClose').onclick = closePhone;
for (const b of document.querySelectorAll('[data-app]')) b.onclick = () => phoneApp(b.dataset.app);
$('jakiCall').onclick = callJaki; $('liveBack').onclick = () => phoneApp('zamb');
$('mMis').onclick = () => { if (document.pointerLockElement) document.exitPointerLock(); renderMisList2(); $('ovMis').classList.add('on'); }; $('mClose').onclick = () => $('ovMis').classList.remove('on');
$('mCam').onclick = () => S.cam = (S.cam + 1) % 3;
addEventListener('wheel', e => { if (!running || uiOpen() || cine || mg || e.target.closest('.ov,#phone,#dlg,#menu')) return; cycleWeapDir(e.deltaY > 0 ? 1 : -1); }, { passive: true });
$('consN').onclick = () => cycleCons(1); $('consK').onclick = () => useCons();
$('bRadio').addEventListener('click', () => setRadio((radioI + 1) % RADIO.length));
addEventListener('keydown', e => { if (mini && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); djHit(); } }, true);
$('mini').addEventListener('pointerdown', e => { e.preventDefault(); djHit(); });
$('cine').onclick = e => { if (e.target.id === 'cineSkip') { endCine(); return; } nextShot(); };
$('mTog').onclick = e => { e.stopPropagation(); document.body.classList.toggle('menuopen'); };
document.querySelectorAll('#menu button:not(#mTog)').forEach(b => b.addEventListener('click', () => document.body.classList.remove('menuopen')));
$('mFull').onclick = () => { try { const el = document.documentElement; if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else { const rq = el.requestFullscreen || el.webkitRequestFullscreen; const pr = rq && rq.call(el); pr && pr.then && pr.then(() => { try { screen.orientation.lock('landscape').catch(() => { }); } catch (e) { } }).catch(() => hint('Tu navegador no deja poner pantalla completa', 2.5)); } } catch (e) { } };
if (!(document.fullscreenEnabled || document.webkitFullscreenEnabled)) $('mFull').style.display = 'none';
addEventListener('contextmenu', e => { if (TOUCH) e.preventDefault(); });
$('mSnd').onclick = () => { S.snd = !S.snd; $('mSnd').textContent = S.snd ? 'Sonido' : 'Silencio'; if (AC) master.gain.value = S.snd ? .6 : 0; };
$('mGfx').onclick = () => { S.hq = !S.hq; save(); applyQuality(); };
$('mInv').onclick = () => openInv(); $('invClose').onclick = () => $('ovInv').classList.remove('on'); $('shopClose').onclick = () => $('ovShop').classList.remove('on'); $('weap').onclick = () => cycleWeap();
function readInput() {
  const k = c => keys[c] ? 1 : 0;
  inp.x = clamp(k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft') + touchX(), -1, 1);
  inp.y = clamp(k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown') + touchY(), -1, 1);
  inp.hand = (keys.Space && !!player.car) || tHand; inp.run = keys.ShiftLeft || keys.ShiftRight || tRun;
  if (uiOpen()) { inp.x = inp.y = 0; inp.hand = !!player.car; }
}

// ============ sonido ============
let AC = null, master, eng, engG, sir, sirG, fxFilter = null;
function initAudio() {
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = .6; fxFilter = AC.createBiquadFilter(); fxFilter.type = 'lowpass'; fxFilter.frequency.value = 20000; fxFilter.Q.value = 6; master.connect(fxFilter); fxFilter.connect(AC.destination);
    eng = AC.createOscillator(); eng.type = 'sawtooth'; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 480;
    engG = AC.createGain(); engG.gain.value = 0; eng.connect(lp); lp.connect(engG); engG.connect(master); eng.start();
    sir = AC.createOscillator(); sir.type = 'square'; sirG = AC.createGain(); sirG.gain.value = 0; const lp2 = AC.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 1800;
    sir.connect(lp2); lp2.connect(sirG); sirG.connect(master); sir.start();
  } catch (e) { AC = null; }
}
function beep(f, d, type = 'square', v = .2) {
  if (!AC || !S.snd) return;
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.value = v;
  g.gain.exponentialRampToValueAtTime(.001, AC.currentTime + d); o.connect(g); g.connect(master); o.start(); o.stop(AC.currentTime + d);
}
let honkCd = 0;
function honk(car, v = .6) { if (!AC) return; const nowH = performance.now(); if (nowH < honkCd) return; honkCd = nowH + 6000; const d = Math.hypot(car.x - player.x, car.z - player.z); if (d < 60) { beep(392, .35, 'square', .12 * v * (1 - d / 60)); beep(494, .35, 'square', .1 * v * (1 - d / 60)); } }
function sfxHit() { if (!AC || !S.snd) return; const b = AC.createBuffer(1, AC.sampleRate * .25, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2; const s = AC.createBufferSource(); s.buffer = b; const g = AC.createGain(); g.gain.value = .5; s.connect(g); g.connect(master); s.start(); }

// ============ HUD ============
const hud = { banner: $('banner'), hint: $('hint') };
let bannerT = 0, hintT = 0;
function banner(t, sub = '', time = 2.6) { hud.banner.innerHTML = ''; hud.banner.append(t); if (sub) { const s = document.createElement('small'); s.textContent = sub; hud.banner.append(s); } hud.banner.style.opacity = 1; bannerT = time; }
function hint(t, time = 2) { hud.hint.textContent = t; hud.hint.style.opacity = 1; hintT = time; }
function setWanted(w) {
  w = clamp(w, 0, 5); if (w > S.wanted) { const st = $('stars'); st.classList.add('flash'); setTimeout(() => st.classList.remove('flash'), 2500); }
  S.wanted = w; S.lost = 0; $('stars').innerHTML = '<b>' + STAR_SVG.repeat(w) + '</b>' + STAR_SVG.repeat(5 - w);
}
function crime(n, severe) { if (S.inside) return; if (n > 0 && !severe && S.wanted === 0 && !policeSeen(player.x, player.z) && Math.random() > .22 + (S.gang || 0) * .004) return; setWanted(Math.max(S.wanted, Math.min(5, S.wanted + n))); if (n > 0 && Math.random() < .6) daperezPost(Math.floor(Math.random() * 5)); }
const STAR_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.85 6.05 6.65.8-4.9 4.55 1.28 6.55L12 17.3l-5.88 3.25 1.28-6.55-4.9-4.55 6.65-.8z"/></svg>';
function updMoney() { $('money').textContent = S.money.toLocaleString('es-ES') + ' €'; }

// ============ misiones ============
const MISSIONS = [
  { id: 'burger', name: 'Pedido caliente', from: 'burger', pay: 250, steps: [{ to: 'piscina', txt: 'Lleva las hamburguesas a la Piscina Municipal antes de que se enfríen' }] },
  { id: 'turistas', name: 'Turistas al castillo', from: 'conchas', pay: 300, steps: [{ to: 'castillo', txt: 'Lleva a los turistas del hotel al Castillo de la Coracera' }] },
  { id: 'cristo', name: 'Procesión exprés', from: 'cristo', pay: 300, steps: [{ to: 'iglesia', txt: 'El cura llega tarde: llévalo a la Iglesia de San Martín' }] },
  { id: 'compra', name: 'La compra', from: 'ayto', pay: 450, steps: [{ to: 'supeco', txt: 'Ve al Carrefour a por la compra' }, { to: 'hogar', txt: 'Lleva la compra al Hogar del Pensionista' }] },
  { id: 'urgencia', name: 'Urgencia', from: 'ecce', pay: 500, steps: [{ to: 'salud', txt: '¡Rápido! Lleva al herido al Centro de Salud', k: .75 }] },
  { id: 'toros', name: 'Toro suelto', from: 'corredera', pay: 600, steps: [{ to: 'toros', txt: 'Avisa en la Plaza de Toros: ¡se ha escapado un toro!', k: .8 }, { to: 'sangre', txt: 'Lo han visto en la Ermita de la Sangre. ¡Corre!', k: .8 }] },
  { id: 'carrera', name: 'Vuelta al pueblo', from: 'toros', pay: 900, race: 1, steps: [{ to: 'cristo', txt: 'Carrera: Ermita del Cristo' }, { to: 'conchas', txt: 'Carrera: Hotel Rural Las Conchas' }, { to: 'sangre', txt: 'Carrera: Ermita de la Sangre' }, { to: 'supeco', txt: 'Carrera: Carrefour' }, { to: 'castillo', txt: 'Carrera: Castillo de la Coracera' }, { to: 'toros', txt: 'Carrera: meta en la Plaza de Toros' }] },
  { id: 'porros', name: 'Que no nos los quiten', from: 'bola2', pay: 700, steps: [{ fight: 1, txt: 'Los polis vienen a por los porros de tus colegas. ¡Defiéndelos a puñetazos!' }, { wanted: 2, txt: 'Llega una patrulla de refuerzo. ¡Despístala!' }] },
  { id: 'pelayeros', name: 'Los Pelayeros', from: 'chopera', pay: 800, steps: [{ gang: 1, txt: 'Los Pelayeros han venido al Parque Chopera buscando bronca. ¡Échalos del pueblo!' }] },
  { id: 'incendio', name: 'Fuego en el Pantano', from: 'pantano', pay: 1500, steps: [{ fire: 1, txt: '¡Arde el pinar del Pantano de San Juan! Apágalo antes de que llegue a San Martín' }] },
  { id: 'furti', name: 'Pique con Furti', from: 'cristo', hidden: 1, pay: 300, steps: [{ to: 'cristo', txt: '¡Llega a la Ermita del Cristo antes que Furti!', k: .65 }] },
  { id: 'huida', name: 'Se busca', from: 'gc', pay: 1000, steps: [{ wanted: 3, txt: 'Has tocado el claxon a la Guardia Civil. ¡Despístalos!' }] },
];
const markers = {};
function roadPointNear(p) {
  const r = nearSeg(p.x, p.z, 140, s => s.drive) || nearSeg(p.x, p.z, 140);
  if (!r) return { x: p.x, z: p.z };
  const qx = r.s.ax + r.s.dx * r.t, qz = r.s.az + r.s.dz * r.t, dx = p.x - qx, dz = p.z - qz, d = Math.hypot(dx, dz) || 1;
  const o = Math.min(d, r.s.w / 2 + 1.2); return { x: qx + dx / d * o, z: qz + dz / d * o };
}
const beamMat = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: .35, depthWrite: false, side: 2 });
const startMat = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: .55, depthWrite: false, side: 2 });
const beam = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 60, 20, 1, true), beamMat); beam.visible = false; scene.add(beam);
function setupMissions() {
  for (const m of MISSIONS) {
    if (m.hidden) continue;
    const p = m.from === 'bola2' ? { x: POI.bola2.x + 6, z: POI.bola2.z + 6 } : roadPointNear(POI[m.from]);
    const g = new THREE.Group(); g.position.set(p.x, hgt(p.x, p.z), p.z);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 3, 16, 1, true), startMat));
    const sp = textSprite('M', 1.1, '#000', '#ffd23f'); sp.position.y = 4.5; g.add(sp);
    scene.add(g); markers[m.id] = { g, x: p.x, z: p.z };
  }
}
function target() {
  const m = S.mission; if (!m) return null; const st = m.steps[S.step]; if (!st || !st.to) return null;
  const p = POI[st.to]; if (!p.rp) p.rp = roadPointNear(p); return p.rp;
}
function startMission(m) {
  S.mission = m; S.step = 0; S.armed = false; for (const id in markers) markers[id].g.visible = false;
  banner(m.name, m.race ? '¡Pasa por todos los puntos!' : '', 2.5);
  if (m.race) { let d = 0, a = markers[m.id]; for (const st of m.steps) { const p = POI[st.to]; p.rp = p.rp || roadPointNear(p); d += Math.hypot(p.rp.x - a.x, p.rp.z - a.z); a = p.rp; } S.tLeft = Math.round(d * 1.45 / 11 + 25); }
  beginStep();
}
function beginStep() {
  const m = S.mission, st = m.steps[S.step];
  if (st.heat && Math.random() < st.heat) { setWanted(Math.max(S.wanted, st.heat >= 1 ? 2 : 1)); hint('¡La Guardia Civil sospecha algo!', 2.5); }
  if (st.custom) { S.tLeft = 0; st.custom.begin && st.custom.begin(st); }
  else if (st.wanted) { setWanted(st.wanted); S.tLeft = 0; }
  else if (st.fight) { S.wave = 0; spawnWave(); S.tLeft = 0; }
  else if (st.fire) { startFire(); S.tLeft = 0; }
  else if (st.gang) { S.tLeft = 0; const p = POI[st.at || 'chopera']; for (let i = 0; i < (st.n || 5); i++) { const b = newPelayero(p.x + mr(-12, 12), p.z + mr(-12, 12), i < 2 && !st.foe); b.mission = true; b.st = 'fight'; if (st.foe) foeLabel(b, st.foe); } banner(st.foe ? '¡SE LÍA!' : '¡LOS PELAYEROS!', st.foe ? st.foe + 's a la vista' : 'Vienen a por los de San Martín', 2); }
  else if (!m.race) { const t = target(); S.tLeft = Math.round((Math.hypot(t.x - player.x, t.z - player.z) * 1.5 / 10 + 22) * (st.k || 1)); }
  routeTimer = 0;
}
function spawnWave() {
  const p = POI.bola2, n = S.wave === 0 ? 3 : 2;
  for (let i = 0; i < n; i++) { const a = mr(0, 6.28); newCop(p.x + Math.cos(a) * 15, p.z + Math.sin(a) * 15, Math.random() < .5).mission = true; }
  S.wave++; banner(S.wave === 1 ? '¡LA POLI!' : '¡MÁS POLIS!', '', 1.6);
}
function endMission(ok, why) {
  clearBrawlers(); if (fireOn) { fireOn = false; for (const f of fires) scene.remove(f.g); fires.length = 0; }
  const m = S.mission; S.mission = null; beam.visible = false; route = null;
  if (ok) { const pay = m.fragile ? Math.round(m.pay * Math.max(0, S.frag) / m.fragile) : m.pay; S.money += pay; S.done[m.id] = true; save(); updMoney(); banner(m.side ? 'MISIÓN SECUNDARIA SUPERADA' : '¡MISIÓN SUPERADA!', m.name + ' · +' + pay + ' €', 3); if (m.side) sideDone(m); if (m.story) storyDone(m); if (m.shift || m.jobStory) jobDone(m); uiSnd('success'); }
  else { banner('MISIÓN FALLIDA', why || '', 3); uiSnd('fail'); }
  for (const id in markers) markers[id].g.visible = true;
}
function nextStep() { const m = S.mission; { const st0 = m.steps[S.step]; if (st0 && st0.done) hint(st0.done, 3); } beep(880, .12, 'triangle', .25); S.step++; if (S.step >= m.steps.length) endMission(true); else beginStep(); }
function updMission(dt) {
  const box = $('mis');
  if (!S.mission) {
    let nearM = 1e9;
    for (const m of MISSIONS) { const mk = markers[m.id]; if (!mk) continue; const d = Math.hypot(player.x - mk.x, player.z - mk.z); nearM = Math.min(nearM, d); if (d < 3.2 && S.over <= 0 && S.armed) { startMission(m); break; } }
    if (nearM > 6) S.armed = true;
    box.innerHTML = ''; return;
  }
  const m = S.mission, st = m.steps[S.step];
  if (st.custom) { const r = st.custom.upd(dt, st); if (r === true) nextStep(); else if (r === 'fail') { endMission(false, st.failTxt || ''); return; } }
  else if (st.wanted) { if (S.wanted === 0) nextStep(); }
  else if (st.fight) { if (brawlers.filter(b => b.mission && b.st !== 'down').length === 0) { if (S.wave < 2) spawnWave(); else nextStep(); } }
  else if (st.gang) { if (brawlers.filter(b => b.mission && b.st !== 'down').length === 0) nextStep(); }
  else if (st.fire) { }
  else {
    S.tLeft -= dt; if (S.tLeft <= 0) { endMission(false, 'Se acabó el tiempo'); return; }
    const t = target(); beam.visible = true; beam.position.set(t.x, hgt(t.x, t.z) + 30, t.z);
    if (Math.hypot(player.x - t.x, player.z - t.z) < 6.5) nextStep();
  }
  if (!S.mission) return;
  const t = target(), stp = m.steps[S.step];
  const d = t ? Math.round(Math.hypot(player.x - t.x, player.z - t.z)) : 0, s = Math.max(0, Math.ceil(S.tLeft));
  box.innerHTML = `<div class="t"></div><div class="o"></div>${t ? `<div class="tm">${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</div><div>${d} m</div>` : ''}`;
  box.querySelector('.t').textContent = m.name + (m.steps.length > 1 ? ` (${S.step + 1}/${m.steps.length})` : '');
  box.querySelector('.o').textContent = stp.txt + (stp.fight ? ' · Polis en pie: ' + brawlers.filter(b => b.mission && b.st !== 'down').length : '') + (stp.gang ? ' · Pelayeros en pie: ' + brawlers.filter(b => b.mission && b.st !== 'down').length : '') + (stp.fire ? ` · Focos: ${fires.length} · el fuego está a ${Math.max(0, Math.round((S.fireFront || 2000) - 1150))} m del pueblo` : '');
}
function renderMisList() {
  const ML = MISSIONS.filter(m => !m.hidden);
  $('mList').innerHTML = ML.map(() => `<li><b></b> <span class="ok"></span><br><span></span></li>`).join('');
  [...$('mList').children].forEach((li, i) => { const m = ML[i], sp = li.querySelectorAll('span'); li.querySelector('b').textContent = m.name + ' · ' + m.pay + ' €'; sp[0].textContent = S.done[m.id] ? '✓ hecha' : ''; sp[1].textContent = 'Empieza en: ' + POI[m.from].name; });
}
let route = null, routeTimer = 0;
function nearestNode(x, z) { const r = nearSeg(x, z, 120, s => s.drive); if (!r) return null; return r.t < r.s.len / 2 ? r.s.na : r.s.nb; }
function findRoute(x0, z0, x1, z1) {
  const a = nearestNode(x0, z0), b = nearestNode(x1, z1); if (a == null || b == null) return null;
  const dist = new Float64Array(nodes.length).fill(Infinity), prev = new Int32Array(nodes.length).fill(-1);
  const heap = [[0, a]]; dist[a] = 0;
  const push = it => { heap.push(it); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  while (heap.length) {
    const [d, u] = pop(); if (d > dist[u]) continue; if (u === b) break;
    for (const s of nodes[u].de) { const v = s.na === u ? s.nb : s.na, nd = d + s.len; if (nd < dist[v]) { dist[v] = nd; prev[v] = u; push([nd, v]); } }
  }
  if (dist[b] === Infinity) return null;
  const path = []; for (let v = b; v !== -1; v = prev[v]) path.push(nodes[v]);
  return path.reverse();
}

// ============ radar y mapa ============
const rad = $('radar'), rg = rad.getContext('2d');
// bordes oscurecidos y la N en una chapa (lo usan las dos versiones de drawRadar)
function radarEdge(W, r, R2, H) {
  H = H || W; // el norte va pegado al borde del rectángulo
  const sx = Math.sin(r), sz = -Math.cos(r), k = Math.min((W / 2 - 16) / Math.max(1e-3, Math.abs(sx)), (H / 2 - 16) / Math.max(1e-3, Math.abs(sz)));
  const nx = W / 2 + sx * k, nz = H / 2 + sz * k;
  rg.fillStyle = '#0b0d12'; rg.strokeStyle = 'rgba(255,255,255,.55)'; rg.lineWidth = 2; rg.beginPath(); rg.arc(nx, nz, 15, 0, 7); rg.fill(); rg.stroke();
  rg.fillStyle = '#ffd23f'; rg.fillText('N', nx, nz + 1);
}
function drawRadar() {
  const W = rg.canvas.width, H = rg.canvas.height, sc = 1.2;
  rg.save(); rg.clearRect(0, 0, W, H);
  rg.fillStyle = '#1d1a2e'; rg.fillRect(0, 0, W, H);
  rg.translate(W / 2, H / 2); rg.rotate(camS.yaw - Math.PI); rg.scale(sc, sc);
  const px = (player.x - bounds.ox) * MS, pz = (player.z - bounds.oz) * MS;
  if (mapImg) rg.drawImage(mapImg, -px, -pz);
  const B = (x, z, c, r = 5) => { rg.fillStyle = c; rg.beginPath(); rg.arc((x - bounds.ox) * MS - px, (z - bounds.oz) * MS - pz, r, 0, 7); rg.fill(); rg.strokeStyle = '#000'; rg.lineWidth = 1; rg.stroke(); };
  if (route && route.length > 1) { rg.strokeStyle = '#ffaccb'; rg.lineWidth = 4; rg.lineJoin = 'round'; rg.beginPath(); route.forEach((n, i) => { const x = (n.x - bounds.ox) * MS - px, z = (n.z - bounds.oz) * MS - pz; i ? rg.lineTo(x, z) : rg.moveTo(x, z); }); rg.stroke(); }
  if (!S.mission) for (const id in markers) B(markers[id].x, markers[id].z, '#ffd23f', 6);
  const t = target() || customRoute; if (t) B(t.x, t.z, '#ffd23f', 8);
  if (S.quests.wisimis === 1) for (const w of wisimis) if (!w.found) B(w.x, w.z, '#ff9f1a', 6);
  if (storyMk && storyMk.g.visible) B(storyMk.x, storyMk.z, '#ff7b00', 7);
  for (const pr of PROPS) if (S.props[pr.id] && pr.x !== undefined) B(pr.x, pr.z, '#2ecc71', 4);
  for (const f of fires) B(f.x, f.z, '#ff5a00', 5);
  if (jaki && player.car !== jaki) B(jaki.x, jaki.z, '#3cff6a', 6);
  for (const c of cars) if (c.police && Math.hypot(c.x - player.x, c.z - player.z) < 260) B(c.x, c.z, (performance.now() / 250 | 0) % 2 ? '#2b6bff' : '#ff3030', 5);
  for (const b of brawlers) if (b.st !== 'down') B(b.x, b.z, '#ff3030', 3);
  rg.restore();
  rg.save(); rg.translate(W / 2, H / 2); rg.rotate(camS.yaw - (player.car ? player.car.yaw : player.yaw));
  rg.fillStyle = '#fff'; rg.strokeStyle = '#000'; rg.lineWidth = 2; rg.beginPath(); rg.moveTo(0, -12); rg.lineTo(8, 9); rg.lineTo(0, 4); rg.lineTo(-8, 9); rg.closePath(); rg.fill(); rg.stroke();
  rg.restore();
  const r = camS.yaw - Math.PI, R2 = W / 2 - 18; rg.font = '700 24px Barlow Condensed, Arial Narrow, sans-serif'; rg.textAlign = 'center'; rg.textBaseline = 'middle';
  radarEdge(W, r, R2, H);
}
function toggleMap() {
  const o = $('ovMap'); o.classList.toggle('on'); if (o.classList.contains('on')) { if (document.pointerLockElement) document.exitPointerLock(); renderMapSearch(); } if (!o.classList.contains('on') || !mapImg) return;
  if (document.pointerLockElement) document.exitPointerLock();
  $('mapInfo').textContent = customRoute && customRoute.user ? 'Tienes un destino marcado. Toca otro punto para cambiarlo.' : 'Toca o haz clic en el mapa para marcar un destino.';
  drawBigMap();
}
function drawBigMap() {
  const c = $('bigmap'), g = c.getContext('2d'); mapK = Math.min(1600 / mapImg.width, 1200 / mapImg.height);
  c.width = mapImg.width * mapK; c.height = mapImg.height * mapK; g.drawImage(mapImg, 0, 0, c.width, c.height);
  const k = mapK, X = x => (x - bounds.ox) * MS * k, Z = z => (z - bounds.oz) * MS * k;
  g.font = '700 15px Barlow Condensed, Arial Narrow, sans-serif'; g.textAlign = 'center';
  for (const key of ['castillo', 'iglesia', 'toros', 'cristo', 'sangre', 'ecce', 'supeco', 'salud', 'gc', 'piscina', 'deportes', 'chopera', 'conchas', 'corredera', 'bola2', 'pantano', 'pelayos', 'monasterio']) {
    const p = POI[key]; if (!p) continue; g.fillStyle = '#000'; g.fillText(p.name, X(p.x) + 1, Z(p.z) - 7); g.fillStyle = '#fff'; g.fillText(p.name, X(p.x), Z(p.z) - 8); g.fillRect(X(p.x) - 2, Z(p.z) - 2, 4, 4);
  }
  for (const d of DOORS) if (!d.room && d.g) { g.fillStyle = '#5ec8ff'; g.beginPath(); g.arc(X(d.x), Z(d.z), 5, 0, 7); g.fill(); }
  for (const ck of CHECKS) { g.fillStyle = '#2ecc71'; g.fillRect(X(ck.x) - 4, Z(ck.z) - 4, 8, 8); }
  if (!S.mission) for (const id in markers) { g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(X(markers[id].x), Z(markers[id].z), 7, 0, 7); g.fill(); g.fillStyle = '#000'; g.font = '700 11px Barlow Condensed, Arial Narrow, sans-serif'; g.fillText('M', X(markers[id].x), Z(markers[id].z) + 4); }
  const t = target() || customRoute; if (t) { g.fillStyle = '#ffd23f'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.arc(X(t.x), Z(t.z), 10, 0, 7); g.fill(); g.stroke(); }
  if (jaki) { g.fillStyle = '#3cff6a'; g.beginPath(); g.arc(X(jaki.x), Z(jaki.z), 6, 0, 7); g.fill(); }
  g.fillStyle = '#ff4040'; g.beginPath(); g.arc(X(player.x), Z(player.z), 7, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
}

// ============ población ============
function populate() {
  if (S.inside) return;
  const civ = cars.filter(c => !c.police && !c.keep && c.mode !== 'parked' && c !== player.car);
  for (const c of civ) if (Math.hypot(c.x - player.x, c.z - player.z) > 330) removeCar(c);
  if (civ.length < (TOUCH ? 12 : 18)) {
    const r = spawnPoint(130, 300); if (r) { const c = makeCar('civil'); startOnEdge(c, r.s, Math.random() < .5, 0); c.t = Math.min(r.t, r.s.len - .1); const [x, z, y] = edgePos(c); c.x = x; c.z = z; c.yaw = y; }
  }
  const pol = cars.filter(c => c.police && c !== player.car && c.mode !== 'parked');
  for (const c of pol) if (Math.hypot(c.x - player.x, c.z - player.z) > (S.wanted ? 420 : 330)) removeCar(c);
  const want = S.wanted ? [0, 1, 2, 3, 4, 5][S.wanted] : ((S.gang || 0) < 20 ? 0 : (S.gang || 0) < 45 ? 1 : (S.gang || 0) < 70 ? 2 : 3) + (!S.wanted && (clockT / DAY_LEN * 24 >= 21.5 || clockT / DAY_LEN * 24 < 6) ? 2 : 0);
  if (pol.length < want) {
    const r = spawnPoint(S.wanted ? 120 : 150, S.wanted ? 200 : 300);
    if (r) { const c = makeCar(Math.random() < .5 ? 'gc' : 'pl'); startOnEdge(c, r.s, Math.random() < .5, Math.min(r.t, r.s.len - .1)); const [x, z, y] = edgePos(c); c.x = x; c.z = z; c.yaw = y; }
  }
  const maxP = TOUCH ? 20 : 32;
  for (const p of peds) if (p.st !== 'down' && Math.hypot(p.x - player.x, p.z - player.z) > 200) { const r = spawnPoint(70, 170, false); if (r) pedOnSeg(p, r); }
  if (peds.length < maxP) { const r = spawnPoint(15, 150, false); if (r) { const p = newPed(); pedOnSeg(p, r); peds.push(p); } }
  for (const c of cars) c.mesh.visible = Math.hypot(c.x - player.x, c.z - player.z) < 420;
  const vd = S.hq ? 1100 : 700;
  for (const ch of chunkList) { const d = Math.hypot(ch.x - player.x, ch.z - player.z), v = d < vd; for (const m of ch.ms) m.visible = v; if (ch.kit) ch.kit.visible = d < (TOUCH ? 300 : 420); }
}
function parkCars() {
  let n = 0;
  for (let k = 0; k < 5000 && n < 80; k++) {
    const s = pickR(segs); if (!s.drive || s.type === 'trunk' || s.type === 'primary') continue;
    const mx = s.ax + s.dx * s.len / 2, mz = s.az + s.dz * s.len / 2; if (Math.hypot(mx - OLD.x, mz - OLD.z) > 900 || s.len < 12) continue;
    const t = rr(5, s.len - 5), side = R() < .5 ? 1 : -1, off = s.w / 2 - .95;
    const c = makeCar('civil'); c.x = s.ax + s.dx * t - s.dz * off * side; c.z = s.az + s.dz * t + s.dx * off * side; c.yaw = Math.atan2(s.dx * side, s.dz * side);
    c.mode = 'parked'; placeCar(c); n++;
  }
}

// ============ bucle ============
let last = 0, running = false, popT = 0, hudT = 0;
function enterExit() {
  if (player.car) {
    const c = player.car;
    if (Math.hypot(c.vx, c.vz) > 6) { hint('Frena para salir'); return; }
    const r0 = -Math.cos(c.yaw), r1 = Math.sin(c.yaw);
    player.x = c.x - r0 * 2; player.z = c.z - r1 * 2; player.yaw = c.yaw;
    collideCircle(player, .45, 0);
    c.mode = 'parked'; c.driver = false; c.vx *= .3; c.vz *= .3; player.car = null; player.g.visible = true;
    document.body.classList.remove('incar'); $('bAct').textContent = 'ENTRAR'; return;
  }
  let best = null, bd = 3.3;
  for (const c of cars) { if (c.noSteal) continue; for (const [cx, cz] of carCircles(c)) { const d = Math.hypot(cx - player.x, cz - player.z); if (d < bd) { bd = d; best = c; } } }
  if (!best) { hint('No hay ningún coche cerca'); return; }
  if (best.isTruck) hint('Camión de bomberos: PEGAR / clic para echar agua', 3);
  if (best.mine) { best.mode = 'player'; best.driver = true; player.car = best; player.g.visible = false; camS.yaw = best.yaw; document.body.classList.add('incar'); hint(best === jaki ? 'Tu Goricar. ¡Brum brum!' : 'Tu coche. ¡A rodar!', 2); return; }
  if (best.driver) {
    const p = newPed(); peds.push(p); const r = nearSeg(best.x, best.z, 30); if (r) pedOnSeg(p, r);
    p.x = best.x + 2; p.z = best.z; p.st = 'flee'; p.vx = mr(-5, 5); p.vz = mr(-5, 5); p.tm = 2;
    if (best.police) { crime(2, 1); banner('¡COCHE PATRULLA ROBADO!', '', 1.8); }
    else { let seen = false; for (const c of cars) if (c.police && c !== best && Math.hypot(c.x - best.x, c.z - best.z) < 90) seen = true; if (seen || Math.random() < .3) crime(1); }
    hint('Has robado el coche');
  }
  best.mode = 'player'; best.driver = true; player.car = best; player.g.visible = false;
  camS.yaw = best.yaw; camS.pitch = .25;
  document.body.classList.add('incar'); $('bAct').textContent = 'SALIR';
}
function respawn(where, txt, sub) {
  S.over = 3.2; banner(txt, sub, 3.2);
  if (S.mission) endMission(false, sub);
  setTimeout(() => {
    if (S.inside) exitRoom(true);
    if (player.car) { player.car.mode = 'parked'; player.car.driver = false; player.car = null; }
    const p = roadPointNear(POI[where]); player.x = p.x; player.z = p.z; player.y = hgt(p.x, p.z); player.vx = player.vz = 0; player.g.visible = true; S.hp = 100; S.onTower = false; S.clampP = null;
    document.body.classList.remove('incar'); $('bAct').textContent = 'ENTRAR';
    setWanted(0); for (const c of [...cars]) if (c.police && c.mode === 'chase') removeCar(c);
  }, 2600);
}

function update(dt) {
  readInput();
  if (actQ) { actQ = false; if (S.over <= 0 && !uiOpen()) { const it = findInteract(); if (it) it.act(); else if (!S.inside && !S.onTower) enterExit(); } }
  if (punchQ) { punchQ = false; if (!uiOpen()) { if (player.car && player.car.isTruck) sprayWater(); else playerPunch(); } }
  if (feedT > 0) feedT -= dt; if (S.danceT > 0) S.danceT -= dt;
  player.punchCd -= dt; player.punchT -= dt;
  if (hornQ) { hornQ = false; playerHorn(); }
  S.over -= dt;
  const pc = player.car, frozen = S.over > 0;
  if (pc) {
    const ox0 = pc.x, oz0 = pc.z;
    carPhys(pc, frozen ? 0 : inp.y, frozen ? 0 : -inp.x, inp.hand || frozen, dt);
    if (hgt(pc.x, pc.z) < LAKE.y - .6) { pc.x = ox0; pc.z = oz0; pc.vx *= -.2; pc.vz *= -.2; }
    const hit = collideCar(pc);
    if (hit > 7) { pc.hp -= (hit - 7) * 2.2; sfxHit(); camShake = Math.min(1, hit / 25); }
    player.x = pc.x; player.z = pc.z; player.y = hgt(pc.x, pc.z);
  } else if (!frozen) {
    // movimiento relativo a la cámara (arriba = hacia donde mira la cámara)
    const fx = Math.sin(camS.yaw), fz = Math.cos(camS.yaw), rx = -fz, rz = fx;
    let mx = fx * inp.y + rx * inp.x, mz = fz * inp.y + rz * inp.x; const ml = Math.min(1, Math.hypot(mx, mz));
    const sp = (inp.run ? 7.2 : ml > .6 ? 4.6 : 2.4) * fxS.spd;
    if (ml > .08) { const l = Math.hypot(mx, mz); mx /= l; mz /= l; player.yaw = player.yaw + wrapA(Math.atan2(mx, mz) - player.yaw) * (1 - Math.exp(-14 * dt)); }
    const tvx = ml > .08 ? mx * sp : 0, tvz = ml > .08 ? mz * sp : 0;
    player.vx = lerp(player.vx, tvx, 1 - Math.exp(-12 * dt)); player.vz = lerp(player.vz, tvz, 1 - Math.exp(-12 * dt));
    const px0 = player.x, pz0 = player.z;
    player.x += player.vx * dt; player.z += player.vz * dt;
    if (S.clampP) clampToPlat(S.clampP);
    collideCircle(player, .4, 0, player.y + .6);
    if (!S.inside && hgt(player.x, player.z) < LAKE.y - 1.2) { player.x = px0; player.z = pz0; }
    for (const c of cars) for (const [cx, cz] of carCircles(c)) { const dx = player.x - cx, dz = player.z - cz, d = Math.hypot(dx, dz); if (d < 1.45 && d > 1e-4) { player.x += dx / d * (1.45 - d); player.z += dz / d * (1.45 - d); } }
    const spd = Math.hypot(player.vx, player.vz);
    player.ph += spd * dt * 2.6;
    animWalk(player.g, player.ph, clamp(spd / 5, 0, 1) * .75, player.punchT);
    if ((fxS.dance > .3 || S.danceT > 0 || S.inside === 'lillos') && spd < .5 && player.punchT <= 0) { const T = performance.now() / 120, [a1, a2] = player.g.userData.arms; a1.rotation.x = -1.5 - Math.sin(T) * .8; a2.rotation.x = -1.5 + Math.sin(T) * .8; player.dz = Math.abs(Math.sin(T)) * .12; } else player.dz = 0;
  }
  if (!pc) {
    const gnd = groundAt(player.x, player.z, player.y);
    if (gnd >= player.y - .45) { player.y = gnd > player.y ? lerp(player.y, gnd, 1 - Math.exp(-25 * dt)) : gnd; if (gnd - player.y > .5) player.y = gnd - .5; player.vy = 0; }
    else { player.vy = (player.vy || 0) - 25 * dt; player.y += player.vy * dt; if (player.y < gnd) { player.y = gnd; if (player.vy < -14) S.hp -= (-player.vy - 14) * 4; player.vy = 0; } }
    S.clampP = lastPlat && lastPlat.clamp ? lastPlat : (S.inside || S.onTower ? S.clampP : null);
    player.g.position.set(player.x, player.y + .08 + (player.dz || 0), player.z); player.g.rotation.y = player.yaw; if (player.punchT > 0) animWalk(player.g, player.ph, 0, player.punchT);
  }
  player.hitCd -= dt;

  const flash = (performance.now() / 220 | 0) % 2;
  for (const c of cars) {
    if (c === pc) { placeCar(c); continue; }
    const dP = Math.hypot(c.x - player.x, c.z - player.z);
    if (c.police && S.wanted > 0 && dP < 260 && c.mode !== 'parked') c.mode = 'chase';
    if (c.mode === 'chase' && S.wanted === 0) { if (!snapToRoad(c)) c.mode = 'free'; }
    if (c.mode === 'road') updRoadCar(c, dt);
    else if (c.mode === 'chase') {
      const [tx, tz] = chaseTarget30(c, dP, dt); // bloque 30: por las calles si está lejos o no te ve
      const want = Math.atan2(tx - c.x, tz - c.z), diff = wrapA(want - c.yaw);
      let thr = dP < 9 ? (Math.hypot(c.vx, c.vz) > 3 ? -1 : 0) : 1, st = clamp(diff * 2.2, -1, 1);
      if (Math.abs(diff) > 2.2 && dP > 9) thr = .6;
      else if (dP > 9 && Math.abs(diff) > .6 && Math.abs(c.fw || 0) > 11) thr = -.6; // frena antes de la curva
      if (c.rev > 0) { c.rev -= dt; thr = -1; st = -st; }
      else if (thr > 0 && Math.abs(c.fw) < 1.2) { c.stuck += dt; if (c.stuck > 1.4) { c.rev = 1.3; c.stuck = 0; } } else c.stuck = 0;
      carPhys(c, thr * (S.wanted > 2 ? 1 : .85), st, false, dt); collideCar(c);
    } else if (c.mode === 'free') {
      carPhys(c, 0, 0, true, dt); collideCar(c);
      if (Math.hypot(c.vx, c.vz) < .6) { c.idle += dt; if (c.idle > 2 && c.driver) { c.idle = 0; if (!snapToRoad(c)) c.mode = 'parked'; } }
    } else if (c.mode === 'parked') { if (Math.hypot(c.vx, c.vz) > .1) { carPhys(c, 0, 0, true, dt); collideCar(c); } }
    if (c.police) { const on = c.mode === 'chase'; c.lA.material = on ? LB_ON[flash] : LB_OFF; c.lB.material = on ? LB_ON[1 - flash] : LB_OFF; if (c.real) { c.lA.visible = on && flash === 0; c.lB.visible = on && flash === 1; } } // con la patrulla nueva, la barra vieja solo destella al perseguir
    if (c.mesh.visible) placeCar(c);
  }
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
    const a = cars[i], b = cars[j];
    if (Math.abs(a.x - b.x) > 6 || Math.abs(a.z - b.z) > 6) continue;
    for (const [ax, az] of carCircles(a)) for (const [bx, bz] of carCircles(b)) {
      const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz); if (d >= 2.05 || d < 1e-4) continue;
      const nx = dx / d, nz = dz / d, pen = 2.05 - d, rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
      if (rv < -2.5) {
        for (const c of [a, b]) if (c.mode === 'road') { c.mode = 'free'; c.idle = 0; }
        if (a === pc || b === pc) { const o = a === pc ? b : a; sfxHit(); pc.hp -= Math.max(0, -rv - 6) * 1.5; if (o.police && S.wanted < 2) crime(1, 1); gangAdd(Math.min(2, -rv / 12)); if (!o.police && Math.random() < .2) honk(o); camShake = Math.min(1, -rv / 20); }
      }
      const ka = a.mode === 'road' ? 0 : b.mode === 'road' ? 1 : .5, kb = 1 - ka;
      a.x -= nx * pen * ka; a.z -= nz * pen * ka; b.x += nx * pen * kb; b.z += nz * pen * kb;
      if (rv < 0) { const jv = Math.min(9, -1.3 * rv / 2); if (a.mode !== 'road') { a.vx -= jv * nx; a.vz -= jv * nz; } if (b.mode !== 'road') { b.vx += jv * nx; b.vz += jv * nz; } }
    }
  }
  for (const p of peds) {
    const vis = Math.hypot(p.x - player.x, p.z - player.z) < 220; p.g.visible = vis;
    updPed(p, dt);
    if (p.st === 'down') continue;
    for (const c of cars) {
      const sp = Math.hypot(c.vx, c.vz); if (sp < 2) continue;
      for (const [cx, cz] of carCircles(c)) { if (Math.hypot(p.x - cx, p.z - cz) < 1.5) { if (sp > 4.5) { knock(p, c, sp); if (c === pc) { crime(1); gangAdd(sp > 15 ? 6 : 3); } } else { const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz) || 1; p.ox += dx / d * .3; p.oz += dz / d * .3; } break; } }
      if (p.st === 'down') break;
    }
  }
  if (!pc && player.hitCd <= 0 && S.over <= 0) for (const c of cars) {
    const sp = Math.hypot(c.vx, c.vz); if (sp < 6) continue;
    for (const [cx, cz] of carCircles(c)) if (Math.hypot(player.x - cx, player.z - cz) < 1.6) { S.hp -= sp * 2.5; player.hitCd = 1; player.x += c.vx * .25; player.z += c.vz * .25; sfxHit(); camShake = .8; break; }
  }
  if (S.wanted > 0 && S.over <= 0) {
    let near = 1e9; for (const c of cars) if (c.police && c.mode === 'chase') near = Math.min(near, Math.hypot(c.x - player.x, c.z - player.z));
    const seen = seen30(); // bloque 30: detrás de las casas no te ven y los despistas antes
    if (near > 100 || !seen) { S.lost += near > 100 ? dt : dt * .5; if (S.lost > 8) { setWanted(S.wanted - 1); gangAdd(1.5); hint(S.wanted ? 'Les estás despistando…' : '¡Los has despistado!'); } }
    else S.lost = Math.max(0, S.lost - dt * .5);
    const mySp = pc ? Math.hypot(pc.vx, pc.vz) : Math.hypot(player.vx, player.vz);
    if (near < 7 && mySp < 1.8) { S.bust += dt; if (pc && S.bust > 1.5) { S.bust = 0; pullOut(); } else if (!pc && S.bust > 3.5) doBust(); }
    else S.bust = Math.max(0, S.bust - dt);
  }
  if (S.hp <= 0 && S.over <= 0) { S.money = Math.max(0, S.money - 100); updMoney(); save(); respawn('salud', 'HOSPITALIZADO', 'La factura: 100 €'); }
  if (pc && pc.hp <= 0 && !pc.dead) { pc.dead = true; hint('El coche ha quedado destrozado. Sal y busca otro', 3); }

  updBrawlers(dt); updChars(dt); updPickups(dt); updBall(dt); updFire(dt); updDayNight(dt); updNightCrew(dt); updPhone(dt); updChecks(dt);
  if (S.inside) updInterior(dt);
  for (const t2 of [...tracers]) { t2.t -= dt; if (t2.t <= 0) { scene.remove(t2.o); tracers.splice(tracers.indexOf(t2), 1); } }
  updMission(dt); updBlock4(dt); updBlock5(dt); updBlock6(dt); updBlock7(dt); updBlock8(dt); updKnees(); updBlock9(dt); updBlock10(); updBlock11(dt); updBlock12(dt); updBlock13(dt); updBlock14(dt); updPerf(dt); updBlock16(dt); updBlock17(dt); updBlock21(dt); updBlock22(dt); updBlock23(dt); updBlock25(dt); updBlock26(dt); updBlock27(dt); updBlock29(dt); updBlock30(dt); updBlock31(dt);
  routeTimer -= dt;
  if (customRoute) { customRoute.t -= dt; if (customRoute.t <= 0 || Math.hypot(player.x - customRoute.x, player.z - customRoute.z) < 10) { if (customRoute.user) hint('Has llegado a tu destino', 2); customRoute = null; } }
  const t = target() || customRoute;
  if (t && routeTimer <= 0) { routeTimer = 1.5; route = findRoute(player.x, player.z, t.x, t.z); if (route) { route.unshift({ x: player.x, z: player.z }); route.push(t); } }
  if (!t) route = null;
  popT -= dt; if (popT <= 0) { popT = .5; populate(); }
  updCamera(dt);
  for (const l of labels) l.visible = Math.hypot(l.position.x - player.x, l.position.z - player.z) < 230;
  // sombra que sigue al jugador
  const py = player.y;
  sun.position.set(player.x + SUNDIR.x * 220, py + SUNDIR.y * 220, player.z + SUNDIR.z * 220); sun.target.position.set(player.x, py, player.z);
  scene.userData.sky.position.set(camera.position.x, 0, camera.position.z);
  hudT -= dt; if (hudT <= 0) { hudT = .25; updHUDslow(); }
  if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) hud.banner.style.opacity = 0; }
  if (hintT > 0) { hintT -= dt; if (hintT <= 0) hud.hint.style.opacity = 0; }
  $('hp').firstChild.style.width = clamp(pc ? pc.hp : S.hp, 0, 100) + '%';
  const sd = $('speed'); sd.style.display = pc ? 'block' : 'none'; if (pc) sd.innerHTML = Math.round(Math.abs(pc.fw) * 3.6) + '<small>km/h</small>';
  if (AC) {
    engG.gain.setTargetAtTime(pc && S.snd ? .05 + Math.min(.05, Math.abs(pc.fw) / 600) : 0, AC.currentTime, .1);
    eng.frequency.setTargetAtTime(45 + Math.abs(pc ? pc.fw : 0) * 4.5 + (inp.y > 0 ? 15 : 0), AC.currentTime, .1);
    let near = 1e9; for (const c of cars) if (c.police && c.mode === 'chase') near = Math.min(near, Math.hypot(c.x - player.x, c.z - player.z));
    sirG.gain.setTargetAtTime(S.snd && near < 200 ? .05 * (1 - near / 200) : 0, AC.currentTime, .1);
    sir.frequency.setTargetAtTime((performance.now() / 600 | 0) % 2 ? 960 : 720, AC.currentTime, .02);
  }
}
function updHUDslow() {
  const it = uiOpen() ? null : findInteract(), pr = $('prompt');
  if (it) { pr.textContent = (TOUCH ? '' : 'E · ') + it.label; pr.style.opacity = 1; } else pr.style.opacity = 0;
  $('bAct').textContent = it ? it.short : player.car ? 'SALIR' : 'ENTRAR';
  if (S.inside) { $('street').textContent = ROOM_NAMES[S.inside]; $('place').textContent = 'San Martín de Valdeiglesias'; return; }
  if (S.onTower) { $('street').textContent = 'Campanario de la iglesia'; $('place').textContent = 'Vistas de San Martín'; return; }
  const r = nearSeg(player.x, player.z, 25, s => !!s.name);
  $('street').textContent = r ? r.s.name : '';
  if (Math.hypot(player.x - PEL.x, player.z - PEL.z) < 420) { $('place').textContent = 'Pelayos de la Presa · territorio pelayero'; return; }
  let best = null, bd = 70; for (const k in POI) { const p = POI[k]; if (p.kind === 'q') continue; const d = Math.hypot(p.x - player.x, p.z - player.z); if (d < bd) { bd = d; best = p; } }
  $('place').textContent = best ? best.name : 'San Martín de Valdeiglesias';
}
// cámara en tercera persona con choque contra edificios
const camOff = [[1, 1], [1.6, 1.25], [0, 0]];
function updCamera(dt) {
  if (cine) return updCine(dt);
  const pc = player.car, now = performance.now();
  const py = pc ? hgt(player.x, player.z) : player.y, ty = py + (pc ? 1.5 : 1.55);
  // objetivo suavizado; si el jugador salta lejos (puertas, teletransportes), la cámara corta en seco
  if (camS.tx === undefined || Math.hypot(player.x - camS.tx, player.z - camS.tz) > 25 || Math.abs(ty - camS.ty) > 12) { camS.tx = player.x; camS.tz = player.z; camS.ty = ty; camS.cut = true; if (pc) camS.yaw = pc.yaw; camS.dist = 3; }
  const kt = 1 - Math.exp(-(pc ? 16 : 22) * dt);
  camS.tx = lerp(camS.tx, player.x, kt); camS.tz = lerp(camS.tz, player.z, kt); camS.ty = lerp(camS.ty, ty, 1 - Math.exp(-10 * dt));
  let spd = 0;
  if (pc) {
    spd = Math.hypot(pc.vx, pc.vz);
    camS.revT = pc.fw < -2 ? (camS.revT || 0) + dt : 0;
    const heading = spd > 3 ? Math.atan2(pc.vx, pc.vz) : pc.yaw;
    const baseYaw = camS.revT > 1.6 ? pc.yaw + Math.PI : pc.fw >= 0 ? pc.yaw + wrapA(heading - pc.yaw) * .4 : pc.yaw;
    const idle = now - camS.lastLook;
    const idl0 = TOUCH ? 650 : 1500;
    if (idle > idl0 && (spd > 2.5 || camS.revT > 1.6)) {
      const ramp = clamp((idle - idl0) / 600, 0, 1), rate = (1.2 + clamp(spd / 18, 0, 1) * 1.8) * ramp;
      camS.yaw += wrapA(baseYaw - camS.yaw) * (1 - Math.exp(-rate * dt));
      camS.pitch = lerp(camS.pitch, .24, 1 - Math.exp(-1.4 * ramp * dt));
    }
  }
  camS.spdK = lerp(camS.spdK || 0, clamp(spd / 30, 0, 1), 1 - Math.exp(-1.5 * dt));
  let dist = (pc ? (pc.isTruck ? 12 : pc.bike ? 5.2 : 8) + camS.spdK * 2.5 : 4.2) * (S.cam === 1 ? 1.7 : 1), pitch = camS.pitch;
  if (S.cam === 2 && !S.inside) { dist = 38; pitch = 1.15; }
  if (S.inside) { pitch = .58; dist = 5.2; }
  const cx = Math.cos(pitch), dirx = -Math.sin(camS.yaw) * cx, dirz = -Math.cos(camS.yaw) * cx, diry = Math.sin(pitch);
  let free = dist;
  for (let t = .8; t < dist && !S.inside; t += .35) {
    const x = camS.tx + dirx * t, z = camS.tz + dirz * t, y = camS.ty + diry * t;
    let hitB = false;
    bGrid.each(x - .5, z - .5, x + .5, z + .5, b => { if (hitB) return; const lx = (x - b.x) * b.c + (z - b.z) * b.s, lz = -(x - b.x) * b.s + (z - b.z) * b.c; if (Math.abs(lx) < b.hw + .25 && Math.abs(lz) < b.hd + .25 && y < (b.top ?? 1e9) + .4) hitB = true; });
    if (hitB || y < hgt(x, z) + .35) { free = Math.max(1.1, t - .35); break; }
  }
  if (camS.cut) { camS.dist = free; camS.cut = false; }
  camS.dist = lerp(camS.dist, free, 1 - Math.exp(-(free < camS.dist ? 12 : 2.2) * dt));
  const d = camS.dist;
  let x = camS.tx + dirx * d, z = camS.tz + dirz * d, y = camS.ty + diry * d + .2;
  y = S.inside ? Math.min(y, IY + 3.25) : Math.max(y, hgt(x, z) + .45);
  camS.x = x; camS.y = y; camS.z = z;
  camShake *= Math.exp(-5 * dt);
  camera.position.set(x + mr(-1, 1) * camShake * .2, y + mr(-1, 1) * camShake * .1, z + mr(-1, 1) * camShake * .2);
  camera.lookAt(camS.tx, camS.ty + (pc ? .35 : .15), camS.tz);
  const T = performance.now() / 1000;
  if (fxS.wob > 0) camera.rotateZ(Math.sin(T * 1.1) * fxS.wob * .12);
  const f0 = baseFov() + fxS.fovp * Math.sin(T * 5) + camS.spdK * 6;
  if (Math.abs(camera.fov - f0) > .05) { camera.fov = f0; camera.updateProjectionMatrix(); }
}

// =====================================================================
//  BLOQUE 4 · La Oficina, tiendas nuevas con interiores detallados,
//  misiones secundarias, progreso, Cacharra de garitos, El Virao,
//  Parque de las Costaneras (campo y casas abandonadas) y columpios
// =====================================================================
const ROOM_NAMES = { piso: 'La Oficina · C/ Subida del Castillo', lillos: "Pub Lillo's", gym: 'Gimnasio C.A.R.', ortiz: 'Bar Las Vegas', estanco: 'Estanco de la Corredera', farmacia: 'Farmacia', churreria: 'Churrería Plaza Real', kebab: 'Kebab La Corredera', barberia: 'Barbería El Tijeras', cueva: 'Pub Valleyglesias' };
const GARITOS = ['lillos', 'ortiz', 'cueva'];
Object.assign(ITEMS, {
  tabaco: { n: 'Paquete de tabaco', p: 5.5, k: 'otro', hp: -2 },
  papel: { n: 'Papel de liar', p: 1, k: 'otro' },
  mechero: { n: 'Mechero', p: 1, k: 'otro' },
  loteria: { n: 'Décimo de lotería', p: 20, k: 'otro' },
  colonia: { n: 'Colonia «Brisa de la Sierra»', p: 8, k: 'otro' },
  ibuprofeno: { n: 'Ibuprofeno', p: 4, k: 'comida', hp: 25 },
  suero: { n: 'Suero oral', p: 6, k: 'bebida', hp: 10, tox: -.5 },
  vitaminas: { n: 'Vitaminas', p: 9, k: 'comida', hp: 15, tox: -.15 },
  churros: { n: 'Ración de churros', p: 3, k: 'comida', hp: 20 },
  porras: { n: 'Ración de porras', p: 3.5, k: 'comida', hp: 25 },
  chocolate: { n: 'Chocolate caliente', p: 2.5, k: 'bebida', hp: 12, tox: -.05 },
  kebab: { n: 'Kebab', p: 6, k: 'comida', hp: 45 },
  durum: { n: 'Dürüm', p: 6.5, k: 'comida', hp: 50 },
  falafel: { n: 'Falafel', p: 5, k: 'comida', hp: 35 },
});
Object.assign(SHOPS, {
  estanco: { t: 'Estanco de la Corredera', sub: 'Tabaco, lotería y rascas', items: ['tabaco', 'papel', 'mechero', 'rasca', 'loteria'] },
  farmacia: { t: 'Farmacia', sub: 'Abierta hasta las 22:00', items: ['ibuprofeno', 'suero', 'vitaminas', 'botiquin', 'colonia', 'agua'] },
  churreria: { t: 'Churrería Plaza Real', sub: 'Churros recién hechos', items: ['churros', 'porras', 'chocolate', 'cafe'] },
  kebab: { t: 'Kebab La Corredera', sub: 'Abierto hasta tarde', items: ['kebab', 'durum', 'falafel', 'patatas', 'refresco'] },
  cueva: { t: 'Barra del Valleyglesias', sub: 'El garito de los de siempre', items: ['cana', 'cerveza', 'cubata', 'chupito', 'agua'] },
  cacharra: { t: 'Lo que lleva Cacharra', sub: 'Sin preguntas', items: ['coca', 'cristal'] },
});
SHOPS.camello.t = 'La Oficina'; SHOPS.camello.sub = 'Atiende El Oficinista';

// ---------- utilidades de decorado ----------
function wallSign(txt, x, y, z, ry, w, h, fg = '#fff', bg = '#333', px = 46) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.max(32, Math.round(512 * h / w)); const g = cv.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  const lines = txt.split('\n'); g.font = `bold ${Math.min(px, cv.height / lines.length * .7)}px sans-serif`;
  lines.forEach((l, i) => g.fillText(l, 256, cv.height * (i + .5) / lines.length, 490));
  const t = new THREE.CanvasTexture(cv); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
  m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m;
}
function glow(x, y, z, w, d, color = 0xfff6e0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color })); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); scene.add(m); return m; }
function shelf(G, x, z, ang, w, h, d, rows, pcols, frame = '#6b4f35') {
  const c = Math.cos(ang), s = Math.sin(ang), P = (lx, lz) => [x + lx * c - lz * s, z + lx * s + lz * c], y = IY, fc = col(frame);
  for (const sx of [-1, 1]) { const [px, pz] = P(sx * w, 0); G.box(px, y, pz, .03, h, d, c, s, fc); }
  { const [bx, bz] = P(0, -d + .02); G.box(bx, y, bz, w, h, .02, c, s, fc); }
  for (let r = 0; r <= rows; r++) {
    const yy = y + .05 + r * (h - .1) / rows; { const [cx, cz] = P(0, 0); G.box(cx, yy, cz, w, .025, d, c, s, fc); }
    if (!pcols || r === rows) continue;
    let lx = -w + .07; const maxH = (h - .1) / rows - .06;
    while (lx < w - .1) { const pw = mr(.035, .085), ph = mr(maxH * .45, maxH); const [qx, qz] = P(lx + pw, mr(-d * .3, d * .3)); G.box(qx, yy + .025, qz, pw, ph, Math.min(d * .55, mr(.04, .1)), c, s, col(pickM(pcols))); lx += pw * 2 + mr(.008, .03); }
  }
}
function tableSet(G, x, z, top = '#c9b38a', leg = '#7b5534', n = 4, round = false) {
  const y = IY; G.box(x, y, z, .05, .72, .05, 1, 0, col(leg)); G.box(x, y + .72, z, round ? .4 : .45, .04, round ? .4 : .45, 1, 0, col(top));
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + .4, cx = x + Math.cos(a) * .75, cz = z + Math.sin(a) * .75; G.box(cx, y, cz, .2, .45, .2, Math.cos(a), Math.sin(a), col(leg)); G.box(cx + Math.cos(a) * .18, y + .45, cz + Math.sin(a) * .18, .03, .45, .2, Math.cos(a), Math.sin(a), col(leg)); }
}
function stool(G, x, z, seat = '#8b1e1e') { G.box(x, IY, z, .04, .7, .04, 1, 0, col('#333')); G.box(x, IY + .7, z, .18, .06, .18, 1, 0, col(seat)); G.box(x, IY + .3, z, .14, .02, .14, 1, 0, col('#555')); }
const blinkers = [];
function shopNPC(room, x, z, yaw, look, name, lines, shop, more) {
  const n = roomNPC(room, x, z, yaw, look, name);
  n.talk = () => openDlg({ name, text: pickM(lines), opts: [...(shop ? [['Ver lo que hay', () => { closeDlg(); openShop(shop); }]] : []), ...(more ? more() : []), ['Nada, gracias', closeDlg]] });
  return n;
}

// ---------- La Oficina (antes el piso) ----------
function buildOficina() {
  const R2 = roomShell('piso', 0, 9, 7, '#dfe3e6', '#8d8f8a', '#f4f4f2'); const G = R2.G, ox = R2.ox, oz = R2.oz, y = IY;
  G.box(ox, y, oz - 3.45, 4.5, .12, .05, 1, 0, col('#6f7a80'));                                   // zócalo
  G.box(ox, y, oz - 1.6, 1.1, .74, .45, 1, 0, col('#4b4f55'), col('#a98b62'));                     // mesa de despacho
  G.box(ox + .5, y + .74, oz - 1.75, .28, .02, .2, 1, 0, col('#ddd'));                              // papeles
  G.box(ox - .35, y + .74, oz - 1.8, .03, .32, .03, 1, 0, col('#222')); G.box(ox - .35, y + .82, oz - 1.8, .32, .22, .03, 1, 0, col('#151515')); // monitor
  G.box(ox - .35, y + .74, oz - 1.4, .22, .02, .07, 1, 0, col('#2a2a2a'));                          // teclado
  G.box(ox + .1, y + .74, oz - 1.4, .05, .02, .07, 1, 0, col('#333'));                              // ratón
  G.box(ox + .8, y + .74, oz - 1.5, .05, .1, .05, 1, 0, col('#c0392b'));                            // taza
  G.box(ox, y, oz - 2.35, .27, .45, .27, 1, 0, col('#222')); G.box(ox, y + .45, oz - 2.6, .27, .55, .04, 1, 0, col('#222')); // silla oficina
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.58, .38), new THREE.MeshBasicMaterial({ color: 0x2b78c4 })); scr.position.set(ox - .35, y + 1.04, oz - 1.765); scene.add(scr); neonMats.push({ m: scr.material, k: 'tv' });
  for (let i = 0; i < 3; i++) { G.box(ox - 4.2, y, oz - 2.6 + i * .8, .3, 1.3, .38, 1, 0, col('#9aa3a8')); for (let k = 0; k < 4; k++) G.box(ox - 3.89, y + .15 + k * .31, oz - 2.6 + i * .8, .01, .02, .12, 1, 0, col('#555')); } // archivadores
  G.box(ox + 4.1, y, oz - 3, .25, .9, .25, 1, 0, col('#eee')); G.box(ox + 4.1, y + .9, oz - 3, .14, .45, .14, 1, 0, col('#6fb7e6')); // dispensador de agua
  G.box(ox + 3.4, y, oz - 3.1, .45, .7, .3, 1, 0, col('#3b3b3b')); G.box(ox + 3.4, y + .7, oz - 3.1, .35, .2, .25, 1, 0, col('#d8d8d8')); // impresora
  G.box(ox - 4, y, oz + 2.8, .22, .4, .22, 1, 0, col('#8a5a35')); G.box(ox - 4, y + .4, oz + 2.8, .35, .9, .35, 1, 0, col('#2e7d32')); // planta
  G.box(ox + 4.1, y, oz + 1.4, .3, .8, .35, 1, 0, col('#5b5f63'), col('#4a4d50'));                // caja fuerte
  G.box(ox + 3.84, y + .35, oz + 1.4, .02, .12, .12, 1, 0, col('#c9a227'));
  for (let i = 0; i < 3; i++) G.box(ox + 2.6, y, oz + 1.8 - i * .65, .25, .45, .25, 1, 0, col('#1f4e79'), col('#2a6aa3')); // sillas de espera
  G.box(ox + 1.7, y, oz + 1.2, .35, .4, .5, 1, 0, col('#7b5534')); G.box(ox + 1.7, y + .4, oz + 1.2, .2, .02, .14, 1, 0, col('#e2c84b')); // revistas
  for (let i = 0; i < 6; i++) G.box(ox - .3 + i * .13, y + .74, oz - 1.95 + mr(-.05, .05), .04, .025, .06, 1, 0, col(i % 2 ? '#3a7d2a' : '#eee')); // "material de oficina"
  finishRoom(R2);
  for (const [xx, zz] of [[-2, -1.5], [2, -1.5], [-2, 1.5], [2, 1.5]]) glow(ox + xx, y + 3.38, oz + zz, 1.2, .3);
  wallSign('LA OFICINA\nHorario: cuando yo diga', ox - 1.9, y + 1.9, oz - 3.47, 0, 2.2, .9, '#1a1a1a', '#f7f7f2');
  wallSign('OBJETIVOS DEL MES\n✓ Facturar\n✓ No hacer ruido\n✗ Preguntas', ox + 1.9, y + 1.8, oz - 3.47, 0, 1.6, 1.1, '#1f3a93', '#ffffff');
  wallSign('Se ruega\nNO GRABAR', ox + 4.47, y + 1.7, oz - 1, -Math.PI / 2, 1, .6, '#fff', '#b03030');
  wallSign('12:00', ox - 4.47, y + 2.4, oz - .5, Math.PI / 2, .5, .3, '#111', '#eee');
}

// ---------- mejoras del Lillo's y el Bar Ortiz ----------
function upgradeLillos() {
  const R2 = ROOMS.lillos, ox = R2.ox, oz = R2.oz, y = IY, G = new GB();
  for (let i = 0; i < 3; i++) { const z = oz + 1 + i * 1.9; G.box(ox + 9.4, y, z, .45, .42, .8, 1, 0, col('#5a1d5e'), col('#7d2a82')); G.box(ox + 9.8, y + .42, z, .08, .5, .8, 1, 0, col('#5a1d5e')); G.box(ox + 8.6, y, z, .25, .45, .25, 1, 0, col('#222')); } // sofás
  for (let i = 0; i < 5; i++) stool(G, ox - 8.6 + i * .8, oz - 3.2, '#3a1f3f');
  for (const [xx, t] of [[-3, 'CHICOS'], [-1.2, 'CHICAS']]) { G.box(ox + xx, y, oz + 6.95, .45, 2.1, .03, 1, 0, col('#2a2a2a')); wallSign(t, ox + xx, y + 2.3, oz + 6.93, Math.PI, .9, .25, '#fff', '#222'); }
  for (let i = 0; i < 3; i++) wallSign(['FIESTA\nREMEMBER', 'NOCHE DE\nREGGAETÓN', 'SÁBADO\nDJ INVITADO'][i], ox - 9.95, y + 1.8, oz - 3 + i * 3, Math.PI / 2, 1.4, 1, ['#ffe066', '#ff6ad5', '#6af3ff'][i], '#160d22');
  G.box(ox + 3, y, oz + 3.3, .02, .9, 2, 1, 0, col('#c9a227')); // cordón VIP
  addMesh(G, matV, false);
  wallSign('VIP', ox + 9.95, y + 2.6, oz + 3, -Math.PI / 2, 1, .4, '#ffd23f', '#111');
  const lz = [0xff2fb4, 0x2fe7ff, 0xfff04a]; for (let i = 0; i < 3; i++) { const m = new THREE.MeshBasicMaterial({ color: lz[i] }); const b = new THREE.Mesh(new THREE.BoxGeometry(.18, .18, .18), m); b.position.set(ox - 3 + i * 4, y + 3.2, oz - 4); scene.add(b); blinkers.push({ m, k: 'party', i }); }
}
function upgradeOrtiz() {
  const R2 = ROOMS.ortiz, ox = R2.ox, oz = R2.oz, y = IY, G = new GB();
  shelf(G, ox - 2, oz - 3.75, 0, 2.2, 1.6, .2, 3, ['#2e7d32', '#6d4c41', '#c0392b', '#f1c40f', '#ddd', '#1b5e20'], '#4a2f1f');
  for (let i = 0; i < 4; i++) { G.box(ox - 3.6 + i * .9, y + 2.4, oz - 2.3, .015, .6, .015, 1, 0, col('#ddd')); G.box(ox - 3.6 + i * .9, y + 1.85, oz - 2.3, .12, .5, .1, 1, 0, col('#7b3f22'), col('#5a2d18')); } // jamones
  G.box(ox - .6, y + 1.05, oz - 2.6, .3, .4, .22, 1, 0, col('#b0b0b0')); G.box(ox - .6, y + 1.45, oz - 2.6, .3, .05, .22, 1, 0, col('#333')); // cafetera
  G.box(ox - 3.2, y + 1.05, oz - 2.3, .4, .18, .2, 1, 0, col('#dfe6e9')); G.box(ox - 3.2, y + 1.23, oz - 2.3, .38, .02, .18, 1, 0, col('#c0392b')); // vitrina tapas
  for (let i = 0; i < 3; i++) G.box(ox - 2.6 + i * .9, y + 1.05, oz - 2.3, .05, .07, .04, 1, 0, col('#eee')); // servilleteros
  G.box(ox + 5.2, y, oz - 2.6, .3, 1.7, .3, 1, 0, col('#2c2c54')); G.box(ox + 5.2, y + .9, oz - 2.3, .25, .05, .02, 1, 0, col('#111')); // tragaperras
  for (let i = 0; i < 2; i++) { G.box(ox + 1 - i * 3, y, oz + 3.2, .2, .45, .2, 1, 0, col('#7b5534')); }
  addMesh(G, matV, false);
  const sl = new THREE.MeshBasicMaterial({ color: 0xffcc00 }); const slot = new THREE.Mesh(new THREE.PlaneGeometry(.45, .55), sl); slot.position.set(ox + 5.2, y + 1.3, oz - 2.29); scene.add(slot); blinkers.push({ m: sl, k: 'slot' });
  wallSign('HOY\nOreja · Callos\nBravas · Torreznos', ox + 1.6, y + 1.9, oz - 3.97, 0, 1.4, 1.1, '#fff', '#1d2b1d');
  wallSign('PEÑA TAURINA\nSAN MARTÍN', ox - 5.47, y + 1.9, oz + 1, Math.PI / 2, 1.3, .7, '#c0392b', '#f5e6c8');
  wallSign('No se fía', ox - 2, y + 2.6, oz - 3.97, 0, 1.1, .3, '#111', '#fffbe6');
  const ort = roomNPC('ortiz', ox + 2.5, oz + .7, Math.PI, [pickM(SHIRTS), pickM(SKINS), pickM(PANTS), '#9e9e9e'], null);
  roomNPC('ortiz', ox - 4, oz - 1.5, Math.PI, ['#5d4037', '#e0ac83', '#2c3e50', '#bbb'], null);
}

// ---------- tiendas nuevas ----------
function buildShops2() {
  // Estanco
  { const R2 = roomShell('estanco', 4, 7, 6, '#f2e6cf', '#7a6a58', '#f6f1e6'); const G = R2.G, ox = R2.ox, oz = R2.oz, y = IY;
    G.box(ox, y, oz - 1.3, 2.4, 1.05, .35, 1, 0, col('#5b3a22'), col('#d9cbb0'));
    G.box(ox + 1.2, y + 1.05, oz - 1.3, .45, .02, .3, 1, 0, col('#cfe8f5')); // vitrina
    shelf(G, ox, oz - 2.75, 0, 3.2, 2.4, .22, 7, ['#c0392b', '#ffffff', '#d4af37', '#1f4e79', '#111', '#2e7d32', '#e67e22'], '#3b2a1f');
    G.box(ox - 3.2, y, oz + .3, .3, 1.8, .5, 1, 0, col('#1f2a44')); G.box(ox - 2.89, y + .8, oz + .3, .01, .7, .4, 1, 0, col('#8fa6dd')); // máquina de tabaco
    G.box(ox + 3.2, y, oz, .25, 1.3, .6, 1, 0, col('#3b2a1f')); for (let i = 0; i < 4; i++) G.box(ox + 2.94, y + .4 + i * .25, oz - .4 + (i % 2) * .5, .01, .2, .15, 1, 0, col(pickM(['#e74c3c', '#3498db', '#f1c40f', '#9b59b6'])));// revistero
    G.box(ox - 1.4, y + 1.05, oz - 1.3, .18, .14, .14, 1, 0, col('#333')); // caja registradora
    finishRoom(R2); glow(ox, y + 3.38, oz - .5, 2.4, .3);
    wallSign('ESTANCO', ox - 2.2, y + 2.85, oz - 2.97, 0, 1.6, .4, '#fff', '#8b0000');
    wallSign('LOTERÍA NACIONAL\nRASCAS · PRIMITIVA', ox + 2.5, y + 2.75, oz - 2.97, 0, 1.4, .6, '#1f3a93', '#ffd23f');
    wallSign('Prohibida la venta\na menores de 18', ox - 3.47, y + 2.3, oz - 1.6, Math.PI / 2, 1.1, .45, '#111', '#fff');
    shopNPC('estanco', ox, oz - 1.95, 0, ['#7f8c8d', '#f1c9a5', '#2c3e50', '#c9c9c9'], 'La estanquera', ['¿Tabaco, rascas o un décimo? Que este año toca aquí.', '¿Lo de siempre, guapo?', 'El décimo de Navidad lo tengo ya, que vuela.'], 'estanco');
  }
  // Farmacia
  { const R2 = roomShell('farmacia', 5, 8, 6, '#f5f7f6', '#d9dedb', '#ffffff'); const G = R2.G, ox = R2.ox, oz = R2.oz, y = IY;
    G.box(ox, y, oz - 1.3, 2.2, 1.05, .4, 1, 0, col('#ffffff'), col('#cfd8d3'));
    shelf(G, ox, oz - 2.75, 0, 3.6, 2.4, .22, 6, ['#ffffff', '#2f80ed', '#eb5757', '#27ae60', '#f2c94c', '#bb6bd9'], '#e3e7e5');
    shelf(G, ox - 3.75, oz + .6, Math.PI / 2, 1.6, 1.9, .22, 4, ['#ffffff', '#2f80ed', '#f2994a', '#56ccf2'], '#e3e7e5');
    shelf(G, ox + 3.75, oz + .6, -Math.PI / 2, 1.6, 1.9, .22, 4, ['#ff9ff3', '#ffffff', '#27ae60', '#f2c94c'], '#e3e7e5');
    G.box(ox + 2.6, y, oz + 2.4, .35, .08, .3, 1, 0, col('#ddd')); G.box(ox + 2.6, y, oz + 2.15, .05, 1.6, .05, 1, 0, col('#999')); G.box(ox + 2.6, y + 1.6, oz + 2.15, .25, .3, .05, 1, 0, col('#2f80ed')); // báscula
    G.box(ox + 1.3, y + 1.05, oz - 1.3, .18, .14, .14, 1, 0, col('#333'));
    finishRoom(R2); glow(ox - 1.5, y + 3.38, oz, 1.6, .3); glow(ox + 1.5, y + 3.38, oz, 1.6, .3);
    const cm = new THREE.MeshBasicMaterial({ color: 0x14d65a }); for (const [w, h] of [[.9, .3], [.3, .9]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), cm); m.position.set(ox - 2.7, y + 2.6, oz - 2.96); scene.add(m); } blinkers.push({ m: cm, k: 'cross' });
    wallSign('FARMACIA', ox + .6, y + 2.75, oz - 2.97, 0, 2, .45, '#fff', '#13a04a');
    wallSign('Cuida tu salud\nPregunta a tu farmacéutico', ox + 3.97, y + 2.3, oz - 1.8, -Math.PI / 2, 1.3, .5, '#13a04a', '#fff');
    shopNPC('farmacia', ox, oz - 1.95, 0, ['#ffffff', '#f5d6bc', '#2c3e50', '#6d4c41'], 'La farmacéutica', ['Buenas, ¿qué necesitas?', 'Si es para la resaca, suero y a la cama.', 'Esa cara no me gusta nada. ¿Te pongo algo?'], 'farmacia');
  }
  // Churrería
  { const R2 = roomShell('churreria', 6, 7, 6, '#e8f0f7', '#b55a3c', '#fffaf2'); const G = R2.G, ox = R2.ox, oz = R2.oz, y = IY;
    for (let i = 0; i < 14; i++) G.box(ox - 3.25 + i * .5, y + .2, oz - 2.97, .22, .9, .01, 1, 0, col(i % 2 ? '#2d5fa8' : '#ffffff')); // azulejos
    G.box(ox, y, oz - 1.3, 2.4, 1.05, .4, 1, 0, col('#8b5a2b'), col('#e8dcc4'));
    G.box(ox - 1.3, y + 1.05, oz - 1.3, .55, .2, .3, 1, 0, col('#e8eef2')); for (let i = 0; i < 8; i++) G.box(ox - 1.7 + i * .11, y + 1.12, oz - 1.3 + mr(-.12, .12), .03, .03, .2, 1, 0, col('#d9a44a')); // churros
    G.box(ox + .9, y, oz - 2.5, .8, 1, .4, 1, 0, col('#9aa3a8'), col('#2b2b2b')); G.box(ox + .9, y + 1, oz - 2.5, .7, .02, .3, 1, 0, col('#c8902e')); // freidora
    G.box(ox + 2.3, y + 1.05, oz - 1.3, .2, .45, .2, 1, 0, col('#5a3a22')); // chocolatera
    tableSet(G, ox - 1.8, oz + 1, '#ffffff', '#555', 3, true); tableSet(G, ox + 1.6, oz + 1.2, '#ffffff', '#555', 3, true);
    for (const [xx, zz] of [[-1.8, 1], [1.6, 1.2]]) G.box(ox + xx, y + .76, oz + zz, .06, .08, .06, 1, 0, col('#5a3a22'));
    finishRoom(R2); glow(ox, y + 3.38, oz, 2.2, .3);
    wallSign('CHURRERÍA\nPLAZA REAL', ox - 2, y + 2.6, oz - 2.97, 0, 1.8, .7, '#7a3b14', '#ffe9b3');
    wallSign('Churros 3 €\nPorras 3,50 €\nChocolate 2,50 €', ox + 2.2, y + 2.5, oz - 2.97, 0, 1.4, .9, '#fff', '#3a2a1a');
    shopNPC('churreria', ox, oz - 1.95, 0, ['#ffffff', '#e0ac83', '#2c3e50', '#111'], 'El churrero', ['Recién salidos de la sartén, ¡cuidado que queman!', '¿Churros o porras? Las porras hoy están de escándalo.', 'Con chocolate entra todo mejor.'], 'churreria');
  }
  // Kebab
  { const R2 = roomShell('kebab', 7, 8, 6, '#f4e1c1', '#5d4a3a', '#fffaf0'); const G = R2.G, ox = R2.ox, oz = R2.oz, y = IY;
    G.box(ox, y, oz - 1.2, 2.6, 1.05, .45, 1, 0, col('#c0392b'), col('#bdc3c7'));
    G.box(ox - 1.6, y + 1.05, oz - 1.2, .7, .15, .35, 1, 0, col('#dfe6e9')); for (let i = 0; i < 5; i++) G.box(ox - 2.1 + i * .25, y + 1.1, oz - 1.2, .1, .04, .1, 1, 0, col(['#2ecc71', '#e74c3c', '#f1c40f', '#ecf0f1', '#8e44ad'][i])); // ingredientes
    G.box(ox + .9, y, oz - 2.55, .6, 1.1, .3, 1, 0, col('#7f8c8d')); G.box(ox + .9, y + 1.1, oz - 2.55, .55, .85, .12, 1, 0, col('#c0392b')); // asador
    G.box(ox + 2.9, y, oz - 2.5, .5, 2, .4, 1, 0, col('#ecf0f1')); G.box(ox + 2.9, y + .2, oz - 2.09, .45, 1.7, .01, 1, 0, col('#9ad0ec')); for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) G.box(ox + 2.55 + i * .17, y + .35 + r * .42, oz - 2.25, .05, .12, .05, 1, 0, col(pickM(['#e74c3c', '#f39c12', '#2ecc71', '#3498db']))); // nevera bebidas
    for (const [xx, zz] of [[-2.6, 1.2], [0, 1.6], [2.4, 1.2]]) { G.box(ox + xx, y, oz + zz, .05, .72, .05, 1, 0, col('#333')); G.box(ox + xx, y + .72, oz + zz, .5, .04, .4, 1, 0, col('#f1c40f')); for (const sx of [-1, 1]) stool(G, ox + xx + sx * .7, oz + zz, '#c0392b'); }
    finishRoom(R2); glow(ox - 1.5, y + 3.38, oz, 1.4, .3); glow(ox + 1.5, y + 3.38, oz, 1.4, .3);
    const spit = new THREE.Mesh(new THREE.CylinderGeometry(.16, .24, .8, 10), new THREE.MeshLambertMaterial({ color: 0x9c5a2c })); spit.position.set(ox + .9, y + 1.55, oz - 2.25); scene.add(spit); neonMats.push({ o: spit, k: 'spin' });
    const mm = wallSign('KEBAB 6 € · DÜRÜM 6,50 €\nFALAFEL 5 € · BRAVAS 4 €\nMENÚ + BEBIDA +1,50 €', ox - 1.4, y + 2.6, oz - 2.97, 0, 3.4, .9, '#fff', '#b71c1c');
    wallSign('KEBAB LA CORREDERA', ox + 2.2, y + 3.05, oz - 2.97, 0, 2.6, .35, '#b71c1c', '#ffd23f');
    shopNPC('kebab', ox - .5, oz - 1.95, 0, ['#ffffff', '#c68a5e', '#2c3e50', '#111'], 'El del kebab', ['¿Todo con salsa? ¿Blanca, picante o mixta?', '¡Amigo! ¿Dürüm o kebab?', 'Abierto hasta las tres, para cuando sales del Lillo\'s.'], 'kebab');
  }
  // Barbería
  { const R2 = roomShell('barberia', 8, 7, 6, '#1f2a30', '#d8d2c8', '#e8e4dc'); const G = R2.G, ox = R2.ox, oz = R2.oz, y = IY;
    for (let i = 0; i < 2; i++) { const x = ox - 1.5 + i * 2.6; G.box(x, y, oz - 1.6, .32, .45, .35, 1, 0, col('#555')); G.box(x, y + .45, oz - 1.6, .3, .12, .32, 1, 0, col('#8b1e1e')); G.box(x, y + .57, oz - 1.9, .3, .7, .07, 1, 0, col('#8b1e1e')); G.box(x - .32, y + .45, oz - 1.6, .04, .25, .3, 1, 0, col('#aaa')); G.box(x + .32, y + .45, oz - 1.6, .04, .25, .3, 1, 0, col('#aaa'));
      G.box(x, y, oz - 2.75, .7, .85, .2, 1, 0, col('#ece7df')); for (let k = 0; k < 4; k++) G.box(x - .4 + k * .25, y + .85, oz - 2.75, .03, .14, .03, 1, 0, col(pickM(['#111', '#2980b9', '#c0392b', '#f1c40f'])));
      const mir = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.1), new THREE.MeshBasicMaterial({ color: 0xa9c4d4 })); mir.position.set(x, y + 1.65, oz - 2.97); scene.add(mir); }
    G.box(ox + 2.9, y, oz + 1.2, .35, .42, 1.2, 1, 0, col('#3a2a1f'), col('#5a3a22')); // banco de espera
    G.box(ox - 3, y + 1.5, oz + .5, .25, .5, .25, 1, 0, col('#5a3a22')); // estantería de productos
    for (let i = 0; i < 6; i++) G.box(ox - 3.3, y, oz - .5 + i * .25 + mr(-.05, .05), .02, .02, .02, 1, 0, col('#222')); // pelos en el suelo
    finishRoom(R2); glow(ox - 1.5, y + 3.38, oz - 1.5, 1.2, .3); glow(ox + 1.1, y + 3.38, oz - 1.5, 1.2, .3);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 1, 10), new THREE.MeshBasicMaterial({ map: canvasTex(32, 64, g => { for (let i = 0; i < 8; i++) { g.fillStyle = ['#e74c3c', '#ffffff', '#2c6fd6', '#ffffff'][i % 4]; g.beginPath(); g.moveTo(0, i * 8); g.lineTo(32, i * 8 - 12); g.lineTo(32, i * 8 - 4); g.lineTo(0, i * 8 + 8); g.fill(); } }) }));
    pole.position.set(ox - 3.2, y + 1.8, oz - 2.7); scene.add(pole); neonMats.push({ o: pole, k: 'spin' });
    wallSign('BARBERÍA\nEL TIJERAS', ox + 2.3, y + 2.5, oz - 2.97, 0, 1.6, .8, '#f5d76e', '#111');
    wallSign('Degradado 12 €\nRapado 8 €\nTintes 20 €', ox + 3.47, y + 1.9, oz - 1, -Math.PI / 2, 1.1, .8, '#fff', '#2c3e50');
    roomNPC('barberia', ox + 3, oz + .7, -Math.PI / 2, ['#34495e', '#e0ac83', '#2c3e50', '#111'], null);
    const b = roomNPC('barberia', ox - .2, oz - 1.4, 0, ['#111111', '#c68a5e', '#111', '#111'], 'El Tijeras');
    b.talk = () => openDlg({ name: 'El Tijeras', text: pickM(['Siéntate, ¿qué te hacemos hoy?', 'Con este degradado ligas hasta en Pelayos.', '¿Te quito esas greñas o qué?']), opts: [...HAIRS.map(([n, p, c]) => [n + ' (' + p + ' €)', () => { if (S.money < p) return dlgPlain('El Tijeras', 'Sin pasta no hay tijera, chaval.'); S.money -= p; updMoney(); setHair(c); closeDlg(); fade(); beep(500, .2, 'triangle', .2); hint('Nuevo look: ' + n.toLowerCase(), 2.5); }]), ['Solo miraba', closeDlg]] });
  }
  // Pub Valleyglesias
  { const R2 = roomShell('cueva', 9, 13, 10, '#6e5a46', '#2b221b', '#1e1813'); const G = R2.G, ox = R2.ox, oz = R2.oz, y = IY;
    for (let i = 0; i < 40; i++) G.box(ox - 6.4 + mr(0, 12.8), y + mr(.2, 3), oz - 4.97, mr(.2, .5), mr(.12, .25), .02, 1, 0, col(pickM(['#5d4a38', '#7a6550', '#4b3b2d']))); // piedra
    G.box(ox - 3.5, y, oz - 3.3, 2.8, 1.1, .45, 1, 0, col('#3b2a1f'), col('#6b4a2f'));
    shelf(G, ox - 3.5, oz - 4.75, 0, 2.8, 1.5, .18, 2, ['#2e7d32', '#c0392b', '#f1c40f', '#ddd', '#8e44ad', '#5d4037'], '#2a1d14');
    for (let i = 0; i < 6; i++) stool(G, ox - 5.6 + i * .85, oz - 2.5, '#5a1d1d');
    G.box(ox + 3, y, oz - .5, 1.3, .75, .7, 1, 0, col('#3b2a1f'), col('#1e7a3a')); // billar
    for (let i = 0; i < 9; i++) G.box(ox + 2.2 + mr(0, 1.6), y + .75, oz - .9 + mr(0, .8), .035, .07, .035, 1, 0, col(pickM(['#f1c40f', '#c0392b', '#2980b9', '#111', '#fff', '#8e44ad'])));
    G.box(ox + 3, y + .8, oz + .5, 1.1, .02, .015, 1, 0, col('#c8a26a')); // taco
    G.box(ox + 6.45, y + 1.5, oz - 2, .02, .45, .45, 1, 0, col('#222')); for (let r = 1; r <= 3; r++) G.box(ox + 6.43, y + 1.75 - .02, oz - 2, .01, .04, .12 * r, 1, 0, col(r % 2 ? '#c0392b' : '#27ae60')); // dardos
    tableSet(G, ox - 3.5, oz + 2.3, '#4a3424', '#2a1d14', 4); tableSet(G, ox + 3.2, oz + 3, '#4a3424', '#2a1d14', 4);
    G.box(ox + 5.5, y, oz + 4.6, .5, 1.8, .3, 1, 0, col('#151515')); // altavoz
    finishRoom(R2);
    const tv = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .8), new THREE.MeshBasicMaterial({ color: 0x2e8b3a })); tv.position.set(ox - 6.47, y + 2.3, oz); tv.rotation.y = Math.PI / 2; scene.add(tv); neonMats.push({ m: tv.material, k: 'tv' });
    const nm = new THREE.MeshBasicMaterial({ color: 0xff7a1a }); const n = new THREE.Mesh(new THREE.PlaneGeometry(12.5, .07), nm); n.position.set(ox, y + 3.1, oz - 4.96); scene.add(n); blinkers.push({ m: nm, k: 'cross' });
    wallSign('VALLEYGLESIAS', ox + 2.5, y + 2.5, oz - 4.97, 0, 2.4, .6, '#ff9d3a', '#1a120c');
    wallSign('Hoy partido\n+ caña 1,50 €', ox + 6.47, y + 2.4, oz + 1.5, -Math.PI / 2, 1.3, .6, '#fff', '#1d2b1d');
    for (const [xx, zz] of [[-3.5, 1.4], [-2.6, 2.4], [3.2, 2.1], [4, 3.1], [2.2, -1.6]]) roomNPC('cueva', ox + xx, oz + zz, mr(0, 6.28), [pickM(SHIRTS), pickM(SKINS), pickM(PANTS), pickM(['#2b1d14', '#111', '#a67c52'])], null);
    shopNPC('cueva', ox - 3.5, oz - 3.95, 0, ['#2c3e50', '#e0ac83', '#111', '#555'], 'Camarero del Valleyglesias', ['¿Qué te pongo?', 'Aquí la música la elijo yo.', 'Si vienes a liarla, a la calle.'], 'cueva');
  }
}
const HAIRS = [['Degradado clásico', 12, '#1d1510'], ['Rapado al cero', 8, '#7d5c46'], ['Tinte rubio platino', 20, '#efe2a8'], ['Tinte azul eléctrico', 20, '#2f6fd6'], ['Tinte rosa chicle', 20, '#ff6fae'], ['Volver a mi pelo de siempre', 10, '#2b1d14']];
function setHair(c) {
  S.hair = c; const old = player.g, ng = personMesh(S.shirt || '#f2f2f2', '#e0ac83', S.pant || '#1e3a5f', c, { modelo: 'hombre-sudadera' });
  ng.position.copy(old.position); ng.rotation.copy(old.rotation); ng.visible = old.visible; scene.remove(old); player.g = ng; updHandMesh(); save();
}

// ---------- puertas de las tiendas nuevas ----------
function setupDoors2() {
  const mk2 = (id, x0, z0, name, short, act, txt) => {
    const p = roadPointNear({ x: x0, z: z0 }); DOORS_POS[id] = p;
    const d = { id, x: p.x, z: p.z, r: 2.2, label: name, short, act }; DOORS.push(d);
    const g = new THREE.Group(), y = hgt(p.x, p.z);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.9, .07, 6, 24), new THREE.MeshBasicMaterial({ color: 0x5ec8ff })); ring.rotation.x = Math.PI / 2; ring.position.y = .1; g.add(ring);
    const sp = textSprite(txt, .75, '#fff', 'rgba(20,90,160,.85)'); sp.position.y = 2.6; g.add(sp);
    g.position.set(p.x, y, p.z); scene.add(g); d.g = g;
    POI['d_' + id] = { id: 'd_' + id, name: ROOM_NAMES[id] || txt, x: p.x, z: p.z, kind: 'shop', rp: { x: p.x, z: p.z } };
  };
  const E = id => () => enterRoom(id);
  mk2('estanco', -122, 96, 'Entrar al Estanco', 'ENTRAR', E('estanco'), 'ESTANCO');
  mk2('farmacia', -40, 112, 'Entrar a la Farmacia', 'ENTRAR', E('farmacia'), 'FARMACIA');
  mk2('churreria', 150, 92, 'Entrar a la Churrería', 'ENTRAR', E('churreria'), 'CHURRERÍA');
  mk2('kebab', -98, 64, 'Entrar al Kebab', 'ENTRAR', E('kebab'), 'KEBAB');
  mk2('barberia', -72, 140, 'Entrar a la Barbería', 'ENTRAR', E('barberia'), 'BARBERÍA');
  mk2('cueva', POI.valley.x, POI.valley.z, 'Entrar al Pub Valleyglesias', 'ENTRAR', E('cueva'), 'PUB VALLEYGLESIAS');
  for (const id of ['piso', 'lillos', 'gym', 'ortiz']) { const p = DOORS_POS[id]; if (p) POI['d_' + id] = { id: 'd_' + id, name: ROOM_NAMES[id], x: p.x, z: p.z, kind: 'shop', rp: { x: p.x, z: p.z } }; }
}

// ---------- parques: columpios, tobogán, balancín, muelles ----------
const swings = [];
function playground(x0, z0, ang) {
  const G = new GB(), c = Math.cos(ang), s = Math.sin(ang), P = (lx, lz) => [x0 + lx * c - lz * s, z0 + lx * s + lz * c], Y = hgt(x0, z0);
  const metal = col('#2f6fd6'), red = col('#d63031'), yel = col('#f1c40f'), grn = col('#27ae60');
  // suelo de caucho
  const F = new GB(); for (let i = -4; i < 4; i++) for (let j = -3; j < 3; j++) { const Q = (a, b) => { const [px, pz] = P(a * 1.5, b * 1.5); return [px, hgt(px, pz) + .1, pz]; }; F.face([Q(i, j), Q(i + 1, j), Q(i + 1, j + 1), Q(i, j + 1)], col((i + j) & 1 ? '#b24a3a' : '#a8423a'), null, [x0, Y - 50, z0]); }
  addMesh(F, matV, false);
  // columpios
  { const [sx, sz] = P(-3, -1.5), y = hgt(sx, sz);
    for (const e of [-1.6, 1.6]) for (const f of [-.6, .6]) { const [px, pz] = P(-3 + e, -1.5 + f); G.box(px, y, pz, .05, 2.3, .05, c, s, metal); addCirc(px, pz, .1, y + 2.3); }
    G.box(sx, y + 2.25, sz, 1.75, .06, .06, c, s, metal);
    for (const e of [-.75, .75]) { const [px, pz] = P(-3 + e, -1.5); const g = new THREE.Group(); g.position.set(px, y + 2.25, pz); g.rotation.y = -ang;
      g.add(new THREE.Mesh(merge([[BOX, M4(-.22, -.95, 0, 0, 0, 0, .015, 1.9, .015), col('#888')], [BOX, M4(.22, -.95, 0, 0, 0, 0, .015, 1.9, .015), col('#888')], [BOX, M4(0, -1.9, 0, 0, 0, 0, .5, .04, .2), col('#111')]]), matV));
      scene.add(g); swings.push({ g, ph: Math.random() * 6, amp: mr(.05, .35) }); } }
  // tobogán
  { const [bx, bz] = P(2.5, -1.5), y = hgt(bx, bz);
    for (const e of [-.35, .35]) for (const f of [-.35, .35]) { const [px, pz] = P(2.5 + e, -1.5 + f); G.box(px, y, pz, .05, 1.5, .05, c, s, yel); }
    G.box(bx, y + 1.45, bz, .45, .06, .45, c, s, red);
    for (let k = 0; k < 5; k++) { const [px, pz] = P(2.5, -1.95); G.box(px, y + .3 * k + .1, pz - 0, .3, .03, .03, c, s, yel); }
    const A = (lx, lz, yy) => { const [px, pz] = P(lx, lz); return [px, y + yy, pz]; };
    for (const sd of [1, -1]) G.face([A(2.2, -1.1, 1.5), A(2.8, -1.1, 1.5), A(2.8, 1.6, .25), A(2.2, 1.6, .25)].map(v => v), grn, null, [bx, y + (sd > 0 ? 5 : -5), bz]);
    addCirc(bx, bz, .6, y + 1.5); }
  // balancín
  { const [bx, bz] = P(-.2, 2), y = hgt(bx, bz); G.box(bx, y, bz, .12, .45, .12, c, s, metal);
    const g = new THREE.Group(); g.position.set(bx, y + .5, bz); g.rotation.y = -ang;
    g.add(new THREE.Mesh(merge([[BOX, M4(0, 0, 0, 0, 0, 0, 3.2, .07, .25), col('#d35400')], [BOX, M4(-1.4, .15, 0, 0, 0, 0, .05, .3, .3), yel], [BOX, M4(1.4, .15, 0, 0, 0, 0, .05, .3, .3), yel]]), matV));
    scene.add(g); swings.push({ g, ph: Math.random() * 6, amp: .25, see: 1 }); addCirc(bx, bz, .3, y + .6); }
  // muelles
  for (const [lx, lz, cc] of [[2.6, 2.2, '#e84393'], [3.9, 1.2, '#00b894']]) { const [px, pz] = P(lx, lz), y = hgt(px, pz); G.box(px, y, pz, .06, .45, .06, c, s, col('#555')); G.box(px, y + .45, pz, .18, .35, .45, c, s, col(cc)); G.box(px, y + .8, pz + 0, .12, .2, .12, c, s, col(cc)); addCirc(px, pz, .4, y + 1); }
  // valla baja, bancos y papelera
  for (let i = -6; i <= 6; i++) for (const sd of [-1, 1]) { const [px, pz] = P(i * 1, sd * 4.6); G.box(px, hgt(px, pz), pz, .03, .8, .03, c, s, grn); }
  for (const sd of [-1, 1]) { const [px, pz] = P(0, sd * 4.6); G.box(px, hgt(px, pz) + .75, pz, 6, .04, .02, c, s, grn); }
  for (const lx of [-5, 5]) { const [px, pz] = P(lx, 3.6), y = hgt(px, pz); G.box(px, y + .42, pz, .9, .06, .22, c, s, col('#7a5232')); G.box(px, y, pz, .8, .42, .05, c, s, col('#2b2b2b')); }
  { const [px, pz] = P(-5.5, -3.6); G.box(px, hgt(px, pz), pz, .18, .7, .18, c, s, col('#2e7d32')); }
  addMesh(G, matV);
  const lb = textSprite('Columpios', .5, '#fff', 'rgba(39,174,96,.8)'); lb.position.set(x0, Y + 3.6, z0); scene.add(lb); labels.push(lb);
}

// ---------- Costaneras: campo y dos casas abandonadas ----------
const NOBUILD = [[[12, 168], [101, 180], [87, 231], [80, 242], [66, 240], [55, 229]]];
function inPoly(x, z, pg) { let ins = false; for (let i = 0, j = pg.length - 1; i < pg.length; j = i++) { const [xi, zi] = pg[i], [xj, zj] = pg[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins; } return ins; }
function ruinHouse(x, z, ang, w, d) {
  const G = new GB(), c = Math.cos(ang), s = Math.sin(ang), P = (lx, lz) => [x + lx * c - lz * s, z + lx * s + lz * c], y = hgt(x, z) - .4;
  const wallC = col('#b9ab8e'), dirty = col('#8f846c'), stone = col('#7d7466');
  const wall = (lx0, lz0, lx1, lz1, h0, h1, gaps) => {
    const L = Math.hypot(lx1 - lx0, lz1 - lz0), ux = (lx1 - lx0) / L, uz = (lz1 - lz0) / L, wa = Math.atan2(uz, ux) + ang, wc = Math.cos(wa), ws = Math.sin(wa);
    let t = 0; const pieces = []; const cuts = (gaps || []).slice().sort((a, b) => a[0] - b[0]);
    for (const [g0, g1] of cuts) { if (g0 > t) pieces.push([t, g0]); t = g1; } if (t < L) pieces.push([t, L]);
    for (const [a, b] of pieces) {
      const n = Math.max(1, Math.round((b - a) / 1.2));
      for (let k = 0; k < n; k++) { const ta = a + (b - a) * k / n, tb = a + (b - a) * (k + 1) / n, tm = (ta + tb) / 2, hh = lerp(h0, h1, tm / L) * mr(.75, 1.05);
        const [px, pz] = P(lx0 + ux * tm, lz0 + uz * tm); G.box(px, y, pz, (tb - ta) / 2, hh, .14, wc, ws, k % 2 ? wallC : dirty, stone); addBld({ x: px, z: pz, hw: (tb - ta) / 2, hd: .16, c: wc, s: ws, top: y + hh }); }
      const [px, pz] = P(lx0 + ux * (a + b) / 2, lz0 + uz * (a + b) / 2); G.box(px, y, pz, (b - a) / 2 + .02, .55, .17, wc, ws, stone);
    }
  };
  wall(-w, -d, w, -d, 3.4, 2.2, [[1.2, 2.2]]); wall(w, -d, w, d, 2.2, 1.4, [[1.5, 2.6]]); wall(w, d, -w, d, 2.6, 3.2, [[w - .6, w + .5], [2 * w - 1.5, 2 * w - .5]]); wall(-w, d, -w, -d, 3.3, 2.4, []);
  // tejado hundido: una viga y un trozo de tejado caído
  { const [px, pz] = P(-.3, 0); G.box(px, y + 1.2, pz, w * .9, .12, .12, c, s, col('#4a3626')); }
  const A = (lx, lz, yy) => { const [px, pz] = P(lx, lz); return [px, y + yy, pz]; };
  G.face([A(-w, -d, 3.3), A(-.2, -d, 3.1), A(-.2, d * .2, .9), A(-w, d * .2, 1.1)], col('#9c5a3c'), null, [x, y + 20, z]);
  for (let i = 0; i < 14; i++) { const [px, pz] = P(mr(-w + .4, w - .4), mr(-d + .4, d - .4)); G.box(px, y + .38, pz, mr(.1, .35), mr(.08, .25), mr(.1, .3), mr(-1, 1), mr(-1, 1), col(pickM(['#8a7d66', '#9c5a3c', '#6e6455']))); } // escombros
  for (let i = 0; i < 6; i++) { const [px, pz] = P(mr(-w - 1.5, w + 1.5), d + mr(.5, 2)); G.box(px, hgt(px, pz) - .05, pz, mr(.3, .7), mr(.4, .9), mr(.3, .6), 1, 0, col(pickM(['#4f6b2a', '#5d7a32', '#3f5a24']))); } // zarzas
  { const [px, pz] = P(w - .55, d + .05); G.box(px, y + .4, pz, .5, 1.9, .03, c, s, col('#6b4a2f')); for (let k = 0; k < 3; k++) G.box(px, y + .7 + k * .55, pz + .02, .52, .1, .03, c, s, col('#5a3d26')); } // puerta tapiada
  addMesh(G, matV);
  const [gx, gz] = P(0, -d - .16); const gr = wallSign('SE VENDE\n(o no)', gx, y + 1.6, gz, Math.PI - ang, 1.4, .6, '#e84393', 'rgba(185,171,142,1)'); gr.material.transparent = true;
}
function buildCostaneras() {
  // campo seco con hierba alta y algún olivo
  const G = new GB(); const pg = NOBUILD[0];
  for (let x = 10; x < 104; x += 4) for (let z = 166; z < 244; z += 4) { if (!inPoly(x + 2, z + 2, pg)) continue; const Q = (a, b) => [a, hgt(a, b) + .09, b]; G.face([Q(x, z), Q(x + 4, z), Q(x + 4, z + 4), Q(x, z + 4)], col(((x + z) / 4) & 1 ? '#a99f7a' : '#a39a76'), 'auto', [x, -900, z], 3); }
  const dryTex = canvasTex(64, 64, q => { q.fillStyle = '#c2ab62'; q.fillRect(0, 0, 64, 64); noise(q, 64, 64, 900, .16, 2); q.strokeStyle = 'rgba(120,100,50,.5)'; for (let i = 0; i < 40; i++) { const x = Math.random() * 64, y = Math.random() * 64; q.beginPath(); q.moveTo(x, y); q.lineTo(x + Math.random() * 2 - 1, y - 4); q.stroke(); } });
  addMesh(G, mat({ map: dryTex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), false);
  const T = new GB();
  for (let i = 0; i < 60; i++) { const x = mr(14, 100), z = mr(170, 240); if (!inPoly(x, z, pg)) continue; const y = hgt(x, z); T.box(x, y, z, mr(.15, .4), mr(.25, .6), mr(.15, .4), mr(-1, 1), mr(-1, 1), col(pickM(['#8a8a4a', '#a39c55', '#6f7a3a']))); } // matojos
  for (const [x, z] of [[40, 190], [62, 205], [30, 178], [75, 230], [88, 195]]) { if (!inPoly(x, z, pg)) continue; const y = hgt(x, z); T.box(x, y, z, .14, 1.4, .14, 1, 0, col('#5a4632')); T.box(x, y + 1.3, z, 1.2, 1.1, 1.1, .8, .6, col('#6b7d4a')); addCirc(x, z, .25, y + 2.4); } // olivos
  for (let t = 0; t < 1; t += .04) { const x = lerp(99, 85, t), z = lerp(182, 236, t), y = hgt(x, z); T.box(x, y, z, .05, 1, .05, 1, 0, col('#6b4a2f')); if (t < .96 && Math.random() < .75) T.box(lerp(99, 85, t + .02), y + .7, lerp(182, 236, t + .02), .03, .03, 1.1, Math.cos(1.32), Math.sin(1.32), col('#7a5a3a')); } // valla rota junto a la calle
  addMesh(T, matV);
  ruinHouse(60, 196, .25, 3.6, 2.8); ruinHouse(76, 222, -.15, 3, 2.6);
  const lb = textSprite('Casas abandonadas', .45, '#ddd', 'rgba(0,0,0,.5)'); lb.position.set(68, hgt(68, 210) + 6, 210); scene.add(lb); labels.push(lb);
}
function buildParks2() {
  buildCostaneras();
  const C = POI.costaneras; playground(C.x + 8, C.z - 6, .3);
  playground(POI.chopera.x - 8, POI.chopera.z + 9, 1.2);
  playground(POI.bola2.x + 20, POI.bola2.z - 4, 1.57);
  playground(POI.estacion.x + 6, POI.estacion.z + 8, 0);
  playground(POI.penon.x - 6, POI.penon.z - 6, .7);
}

// ---------- misiones secundarias ----------
const SIDEQ = [
  { id: 'pollitos', giver: 'arevalillo', name: 'Los pollitos de cristal', pay: 400, fragile: 5, fragName: 'Pollitos enteros', offer: 'Tengo una caja con cinco pollitos de cristal para la tienda del Castillo. Son muy delicaos: cada golpe que des con el coche, uno roto. Te pago por cada uno que llegue entero.', steps: [{ to: 'castillo', txt: 'Lleva los pollitos de cristal de Arevalillo al Castillo. ¡Sin golpes!', k: 1.8 }] },
  { id: 'colonia', giver: 'gorito', name: 'Operación ligoteo', pay: 250, offer: 'Me han dicho que a las mujeres les gusta que huelas bien. ¿Me compras una colonia en la Farmacia y me la traes? Que yo me pierdo… bueno, no, que me sé todas las calles, pero me da vergüenza.', steps: [{ to: 'd_farmacia', txt: 'Compra una colonia en la Farmacia para Paco Gorito', k: 1.6, done: 'Has comprado la colonia «Brisa de la Sierra»' }, { to: 'q_gorito', txt: 'Llévale la colonia a Paco Gorito', k: 1.6 }], after: () => hint('Paco Gorito: «¡Ahora sí que ligo! Me voy derecho al Lillo\'s»', 3.5) },
  { id: 'virao', giver: 'virao', name: 'Al médico con El Virao', pay: 200, offer: 'Oye… ¿me acercas al Centro de Salud? Que quiero pedir cita pa\' los dientes. Y ya de paso que me miren, pero que yo lo controlo, ¿eh?', steps: [{ to: 'salud', txt: 'Lleva a El Virao al Centro de Salud. Dice que lo controla…', k: 1.5 }], after: () => hint('El Virao: «Gracias, tío. Esta vez va en serio. Bueno… casi»', 3.5) },
  { id: 'escopeta', giver: 'furti', name: 'Furti se va de caza', pay: 350, offer: '¿Eh? Ah, sí… Me dejé la mochila de caza en el Pantano y la novia no me deja ir otra vez. ¿Me la traes a la Ermita del Cristo?', steps: [{ to: 'pantano', txt: 'Furti se dejó la mochila de caza en el Pantano de San Juan. Ve a por ella', k: 1.6, done: 'Tienes la mochila de Furti' }, { to: 'cristo', txt: 'Llévale la mochila a Furti a la Ermita del Cristo', k: 1.6 }] },
  { id: 'exclusiva', giver: 'daperez', name: 'La exclusiva', pay: 300, offer: 'Necesito una exclusiva gorda para el directo. Lía una persecución con la Guardia Civil y despístalos, que yo lo grabo todo.', steps: [{ wanted: 2, txt: 'Daperez quiere una persecución para su directo. ¡Despista a la Guardia Civil!' }], after: () => { S.fame += 400; daperezPost(4); } },
  { id: 'recado', giver: 'otmane', name: 'Recado al Carrefour', pay: 200, offer: 'Hermano, hay partido en el campo y no tenemos ni agua. ¿Vas al Carrefour y lo llevas al campo de fútbol?', steps: [{ to: 'supeco', txt: 'Ve al Carrefour a por el pedido de Otmane', k: 1.6, done: 'Has cargado las botellas de agua' }, { to: 'deportes', txt: 'Lleva el pedido al campo de fútbol, que empieza el partido', k: 1.4 }] },
  { id: 'barril', giver: 'barrilete', name: 'Los barriles del Barrilete', pay: 300, fragile: 3, fragFrom: 1, fragName: 'Barriles sanos', offer: '¡Se ha acabado la cerveza en el Ortiz! Recoge tres barriles en el Carrefour y tráelos sin reventarlos, que cada golpe es un barril menos.', steps: [{ to: 'supeco', txt: 'Recoge los barriles en el Carrefour', k: 1.6, done: 'Barriles cargados. ¡Conduce con cuidado!' }, { to: 'd_ortiz', txt: 'Lleva los barriles al Bar Ortiz sin golpes', k: 1.6 }] },
  { id: 'reparto', giver: 'oficinista', name: 'Reparto de La Oficina', pay: 500, offer: 'Tengo un paquete para un cliente de Pelayos de la Presa. Llévalo sin abrirlo, sin preguntas, y cuidado con los controles de la Guardia Civil.', steps: [{ to: 'pelayos', txt: 'Lleva el paquete de La Oficina a Pelayos de la Presa. ¡Ojo con los controles!', k: 1.4 }] },
  { id: 'cena', giver: 'buca', name: 'La cena del Buca', pay: 150, offer: 'Tengo un hambre que me muero. ¿Me traes un dürüm del Kebab La Corredera? Te lo pago bien.', steps: [{ to: 'd_kebab', txt: 'Pásate por el Kebab a por un dürüm para El Buca', k: 1.6, done: 'Dürüm con salsa mixta, recién hecho' }, { to: 'q_buca', txt: 'Llévale la cena a El Buca antes de que se enfríe', k: 1.3 }] },
  { id: 'churros', giver: 'lola', name: 'Churros para la Lola', pay: 120, offer: '¡Ay, hijo! Me apetecen unos churritos de la Plaza Real. Tráemelos calentitos, que yo te lo agradezco con un rasca.', steps: [{ to: 'd_churreria', txt: 'Compra churros en la Churrería Plaza Real para La Lola', k: 1.6, done: 'Churros calentitos en la bolsa' }, { to: 'q_lola', txt: 'Llévale los churros a La Lola', k: 1.3 }], after: () => addItem('rasca') },
];
for (const m of SIDEQ) { m.side = true; m.hidden = 1; MISSIONS.push(m); }
{ const fm = MISSIONS.find(m => m.id === 'furti'); if (fm) { fm.side = true; fm.giver = 'furti'; fm.noOffer = true; } }
function startSide(m) {
  if (S.mission) { hint('Termina primero la misión que llevas', 2.5); return; }
  for (const st of m.steps) if (st.to && st.to.startsWith('q_')) { const c = CHARS.find(cc => cc.id === st.to.slice(2)); if (c) POI[st.to] = { id: st.to, name: c.name, x: c.hx, z: c.hz, kind: 'q' }; }
  S.frag = m.fragile || 0; S.prevSp = undefined; startMission(m);
}
function giverName(m) { if (m.giver === 'oficinista') return 'El Oficinista'; const c = CHARS.find(cc => cc.id === m.giver); return c ? c.name : m.giver; }
function hookSideQuests() {
  for (const m of MISSIONS.filter(q => q.side && !q.noOffer)) {
    const c = CHARS.find(cc => cc.id === m.giver); if (!c) continue;
    const old = c.extra;
    c.extra = cc => {
      const o = old ? old(cc) : []; if (!S.known[m.id]) { S.known[m.id] = 1; save(); }
      if (!S.done[m.id] && S.mission !== m && !m.malo) o.unshift(['★ Misión: ' + m.name, () => { dlgText(cc.name, m.offer); setOpts([['Acepto', () => { closeDlg(); startSide(m); }], ['Ahora no', () => dlgText(cc.name, sayLine(cc))]]); }]);
      return o;
    };
  }
  for (const id of ['furti']) { const c = CHARS.find(cc => cc.id === id); if (!c) continue; const old = c.extra; c.extra = cc => { if (!S.known.furti) { S.known.furti = 1; save(); } return old ? old(cc) : []; }; }
  const lola = CHARS.find(c => c.id === 'lola'), cach = CHARS.find(c => c.id === 'cacharra');
  if (lola) { const old = lola.extra; lola.extra = cc => { if (!S.known.wisimis) { S.known.wisimis = 1; save(); } return old(cc); }; }
  if (cach) { const old = cach.extra; cach.extra = cc => { if (!S.known.gol && !nightActive()) { S.known.gol = 1; save(); } return old(cc); }; }
}
function sideDone(m) { if (m.after) m.after(); const p = gameProgress(); setTimeout(() => hint(`Progreso del juego: ${p.pct} % · ${p.done}/${p.total} misiones`, 3.5), 3200); }
function gameProgress() {
  const main = MISSIONS.filter(m => !m.side && !m.hidden), side = MISSIONS.filter(m => m.side);
  let done = main.filter(m => S.done[m.id]).length + side.filter(m => S.done[m.id]).length;
  done += (S.quests.wisimis === 3 ? 1 : 0) + (S.quests.gol === 2 ? 1 : 0) + Math.min(S.chap || 0, STORY.length);
  const total = main.length + side.length + 2 + STORY.length;
  return { done, total, pct: Math.round(done / total * 100) };
}
function renderMisList2() {
  const p = gameProgress(), main = MISSIONS.filter(m => !m.side && !m.hidden), side = MISSIONS.filter(m => m.side);
  const L = $('mList'); L.innerHTML = '';
  const li = (cls, html) => { const e = document.createElement('li'); if (cls) e.className = cls; e.innerHTML = html; L.append(e); return e; };
  const esc = t => String(t).replace(/[&<>]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch]));
  li('prog', `<b>Progreso: ${p.pct} %</b> · ${p.done} de ${p.total} misiones<div class="bar"><i style="width:${p.pct}%"></i></div>`);
  li('hd', 'Historia · marca naranja H');
  STORY.forEach((ch, i) => { const dn = (S.chap || 0) > i, cur = (S.chap || 0) === i; li(dn ? 'done' : cur ? '' : 'unk', `<b>${dn ? '✓ ' : cur ? '○ ' : '? '}Capítulo ${i + 1}: ${dn || cur ? esc(ch.title) : '???'}</b><br><span>${dn ? 'Completado' : cur ? 'Siguiente: ve a la marca naranja H' : 'Bloqueado'}</span>`); });
  li('hd', 'Encargos · marcas amarillas M');
  for (const m of main) li(S.done[m.id] ? 'done' : '', `<b>${S.done[m.id] ? '✓ ' : '○ '}${esc(m.name)}</b> · ${m.pay} €<br><span>${S.done[m.id] ? 'Completada' : 'Empieza en: ' + esc(POI[m.from].name)}</span>`);
  li('hd', 'Secundarias · habla con la gente del pueblo');
  const row = (id, name, who, pay, st) => li(st === 'done' ? 'done' : st === 'unk' ? 'unk' : '', `<b>${st === 'done' ? '✓ ' : st === 'unk' ? '? ' : '○ '}${st === 'unk' ? '???' : esc(name)}</b>${st === 'unk' ? '' : ' · ' + pay + ' €'}<br><span>${st === 'done' ? 'Completada' : st === 'run' ? 'En curso' : st === 'unk' ? 'Habla con ' + esc(who) + ' para descubrirla' : 'Disponible: habla con ' + esc(who)}</span>`);
  for (const m of side) row(m.id, m.name, giverName(m), m.pay, S.done[m.id] ? 'done' : S.mission === m ? 'run' : S.known[m.id] ? 'ok' : 'unk');
  row('wisimis', 'Los Wisimis', 'La Lola', 300, S.quests.wisimis === 3 ? 'done' : S.quests.wisimis ? 'run' : S.known.wisimis ? 'ok' : 'unk');
  row('gol', 'La prueba de tiro de Mesut', 'Mesut (en el campo de El Valde)', 50, S.quests.gol === 2 ? 'done' : S.quests.gol ? 'run' : S.known.gol ? 'ok' : 'unk');
  li('hd', 'Trabajos y finales · ' + Object.keys(S.endings).length + ' de 6 caminos');
  for (const id in JOBS) { const lv = S.jobSt[id] || 0, en = S.endings[id]; li(en ? 'done' : S.job === id ? '' : 'unk', `<b>${en ? '✓ ' : S.job === id ? '○ ' : '· '}${esc(JOBS[id].n)}</b><br><span>${en ? esc(en) : 'Historia del curro ' + lv + '/3' + (S.job === id ? ' · tu trabajo actual' : ' · elígelo en la app Curro del móvil')}</span>`); }
  li(S.endings.main ? 'done' : 'unk', `<b>${S.endings.main ? '✓ ' + esc(S.endings.main) : '? Final de la historia principal'}</b><br><span>Cambia según tu nivel de gánster al acabar el capítulo 6</span>`);
}

// ---------- personajes nuevos: El Oficinista, El Virao, Cacharra de noche ----------
let cachDay = null;
function nightActive() { return nightK > .6; }
function buildChars2() {
  const R = ROOMS.piso;
  addChar({ id: 'oficinista', name: 'El Oficinista', room: 'piso', x: R.ox, z: R.oz - 2.3, yaw: 0, look: ['#dfe6e9', '#e0ac83', '#2d3436', '#2b1d14'],
    lines: ['Bienvenido a La Oficina. ¿Tiene cita? Da igual, pase.', 'Aquí se trabaja con discreción. Mucha discreción.', 'Facturas no damos, pero el servicio es excelente.', 'Si pregunta alguien, esto es una gestoría.'],
    extra: () => [['Ver el catálogo', () => { closeDlg(); openShop('camello'); }]] });
  const of = CHARS[CHARS.length - 1]; of.sit = IY - .39; of.hx = of.x; of.hz = of.z; of.g.position.set(of.x, of.sit, of.z);
  const dz = roadPointNear(POI.duena);
  const v = addChar({ id: 'virao', name: 'El Virao', x: dz.x + 3, z: dz.z + 2, look: ['#7f8c8d', '#d9b99b', '#5d6d7e', '#4a4a4a'], opt: { cap: '#2d3436', mouth: true },
    lines: ['Lo he dejao, ¿eh? Que lo he dejao. Lo controlo.', 'Hoy solo uno, y ya. Lo controlo, de verdad.', '¿Tienes un eurillo? Es pa\'l autobús, palabra.', 'Desde el martes no toco nada. Bueno… desde ayer. Bueno…', 'Jejeje. ¿Qué miras? ¿Los dientes? Me los quitaron los años, chaval.'],
    extra: () => [['Darle 1 €', () => { if (S.money < 1) return dlgText('El Virao', 'Si no tienes ni tú, ¿qué me vas a dar?'); S.money -= 1; updMoney(); save(); dlgText('El Virao', pickM(['Gracias, tío. Es pa\'l autobús, de verdad de la buena.', 'Eres un sol. Esto va pa\' un café, eh. Un café.'])); }],
      ['¿No lo habías dejado?', () => dlgText('El Virao', pickM(['¡Que sí! Lo controlo. Esto es… una recaída de na\'.', 'Lo dejo cuando quiera. Lo que pasa es que no quiero todavía.', 'Mira, yo lo controlo. El que no me controla es el cuerpo.']))]] });
  v.g.scale.set(.86, 1.04, .86);
  const cc = CHARS.find(c => c.id === 'cacharra');
  if (cc) {
    cachDay = { x: cc.hx, z: cc.hz, lines: cc.lines };
    cc.nightLines = ['¿Qué pasa, máquina? ¿Cómo va la noche? Yo aquí, saludando a la peña.', 'Psst… si necesitas algo para aguantar la noche, yo llevo. Coca y cristal, de lo bueno.', 'Ayer estuve en el Lillo\'s, luego en Las Vegas, luego en el Valleyglesias… y hoy igual.', '¡Ey, tú! ¿Qué te cuentas? Bueno, da igual, ¿quieres algo?'];
    const old = cc.extra;
    cc.extra = c => nightActive() ? [['¿Qué llevas encima?', () => { closeDlg(); openShop('cacharra'); }], ...(c.extra2 ? c.extra2(c) : [])] : (c.extra2 ? c.extra2(c) : old(c));
    cc.nextWp = c => {
      if (c.room) { const now = performance.now(); if (c.talkUntil && now < c.talkUntil) return { x: c.x + .01, z: c.z }; const list = inNPC.filter(n => n.room === c.room); if (!list.length) return { x: c.hx, z: c.hz }; const n = pickM(list); c.talkUntil = now + mr(2500, 5000); return { x: n.x + mr(-.9, .9), z: n.z + mr(.7, 1) }; }
      return { x: c.hx + mr(-3, 3), z: c.hz + mr(-3, 3) };
    };
  }
  hookSideQuests();
}
function updCacharra() {
  const c = CHARS.find(cc => cc.id === 'cacharra'); if (!c || !cachDay) return;
  const night = nightActive();
  if (night) {
    c.lines = c.nightLines;
    if (S.inside && GARITOS.includes(S.inside)) {
      if (c.room !== S.inside) { const R = ROOMS[S.inside]; c.room = S.inside; c.x = c.hx = R.ox + mr(-2, 2); c.z = c.hz = R.oz + mr(-1, 1); c.wp = null; c.y0 = IY; c.g.position.set(c.x, IY + .08, c.z); }
      c.hidden = false; c.g.visible = true;
    } else { c.hidden = true; c.g.visible = false; }
  } else {
    c.lines = cachDay.lines;
    if (c.room) { delete c.room; c.x = c.hx = cachDay.x; c.z = c.hz = cachDay.z; c.wp = null; c.g.position.set(c.x, hgt(c.x, c.z) + .08, c.z); }
    c.hidden = false; c.g.visible = true;
  }
}

// ---------- actualización ----------
function updBlock4(dt) {
  const T = performance.now() / 1000;
  for (const w of swings) { w.ph += dt * (w.see ? 1.6 : 2.2); if (w.see) w.g.rotation.z = Math.sin(w.ph) * w.amp; else w.g.rotation.x = Math.sin(w.ph) * w.amp; }
  if (S.inside) for (const b of blinkers) {
    if (b.k === 'slot') b.m.color.setHSL((T * .9) % 1, 1, (Math.floor(T * 6) % 2) ? .55 : .35);
    if (b.k === 'cross') b.m.color.setHSL(b.m.color.getHSL({}).h, 1, Math.floor(T * 2) % 2 ? .5 : .3);
    if (b.k === 'party') b.m.color.setHSL(((T * .5 + b.i * .33) % 1), 1, (Math.floor(T * 4.25 + b.i) % 2) ? .6 : .2);
  }
  updCacharra(); updPiolin();
  // carga frágil
  const m = S.mission;
  if (m && m.fragile && S.step >= (m.fragFrom || 0)) {
    if (player.car) { const sp = Math.hypot(player.car.vx, player.car.vz); if (S.prevSp !== undefined && S.prevSp - sp > 5.5 && S.frag > 0) { S.frag--; camShake = .35; beep(2200, .06, 'square', .2); beep(1500, .1, 'square', .15); hint(S.frag ? `¡CRACK! ${m.fragName}: ${S.frag}` : '¡Se ha roto todo!', 2.2); if (S.frag <= 0) { endMission(false, 'No ha llegado nada entero'); S.prevSp = undefined; return; } } S.prevSp = sp; } else S.prevSp = undefined;
    const o = $('mis').querySelector('.o'); if (o) o.textContent += ` · ${m.fragName}: ${S.frag}/${m.fragile}`;
  }
}

// ---------- El Piolín ----------
SHOPS.piolin = { t: 'El Piolín', sub: 'Polen sucio y nada más', items: ['polen'] };
let piolin = null;
function buildPiolin() {
  const q = roadPointNear({ x: -45, z: -66 });
  piolin = addChar({ id: 'piolin', name: 'El Piolín', x: q.x, z: q.z, look: ['#f1c40f', '#e0ac83', '#2c3e50', '#111'], opt: { cap: '#111' },
    lines: ['¿Qué dices, niño? ¿Qué tal andas?', 'Oye, que me van a traer… bueno, bueno, ¿eh, primo?'],
    extra: () => [['Pillarle polen sucio', () => { closeDlg(); openShop('piolin'); }], ['¿Qué te van a traer?', () => dlgText('El Piolín', 'Bueno, bueno, ¿eh, primo? Tú tranquilo. De momento polen sucio, nada más.')]] });
}
function updPiolin() {
  if (!piolin || S.inside) return; const d = Math.hypot(player.x - piolin.x, player.z - piolin.z);
  if (d < 7 && !piolin.greeted) { piolin.greeted = true; piolin.li = -1; hint('El Piolín: «¿Qué dices, niño? ¿Qué tal andas?»', 3); }
  if (d > 25) piolin.greeted = false;
}
// =====================================================================
//  BLOQUE 5 · Modo historia con cinemáticas, casas, garajes, coches y
//  negocios, nivel de gánster y policía más razonable
// =====================================================================
// ---------- cinemáticas ----------
let cine = null;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function playCine(shots, onEnd) {
  if (document.pointerLockElement) document.exitPointerLock();
  closeDlg(); closePhone(); for (const id of ['ovMap', 'ovMis', 'ovShop', 'ovInv']) $(id).classList.remove('on');
  cine = { shots: shots.filter(Boolean), i: -1, t: 0, onEnd }; document.body.classList.add('cine'); $('cine').classList.add('on');
  nextShot();
}
function nextShot() {
  if (!cine) return; cine.i++; cine.t = 0;
  if (cine.i >= cine.shots.length) return endCine();
  const s = cine.shots[cine.i]; if (s.fn) s.fn();
  $('cineWho').textContent = s.who === 'Tú' ? NM() : (s.who || ''); $('cineTxt').textContent = (s.txt || '').replace(/\{n\}/g, NM());
  $('cineWho').style.display = s.who ? 'block' : 'none';
  if (s.txt && !voPlay(s.txt)) beep(s.who ? 520 : 380, .05, 'triangle', .08);
}
function endCine() {
  if (!cine) return; const f = cine.onEnd; cine = null;
  document.body.classList.remove('cine'); $('cine').classList.remove('on'); fade();
  for (const c of CHARS) if (c.label) c.label.visible = true;
  camS.tx = undefined; if (f) f();
}
function updCine(dt) {
  const s = cine.shots[cine.i]; if (!s) return;
  for (const c of CHARS) if (c.label) c.label.visible = false;
  cine.t += dt; const k = clamp(cine.t / s.dur, 0, 1), e = k * k * (3 - 2 * k);
  const p = s.p0.clone().lerp(s.p1 || s.p0, e), l = s.l0.clone().lerp(s.l1 || s.l0, e);
  camera.position.copy(p); camera.lookAt(l);
  if (cine.t >= s.dur + (s.txt ? Math.min(2.5, s.txt.length * .03) : 0)) nextShot();
}
// tipos de plano
function orbitShot(p, r, h, a0, a1, dur, who, txt, fn) { const y = (p.y ?? hgt(p.x, p.z)); return { p0: V3(p.x + Math.sin(a0) * r, y + h, p.z + Math.cos(a0) * r), p1: V3(p.x + Math.sin(a1) * r, y + h * .8, p.z + Math.cos(a1) * r), l0: V3(p.x, y + 2, p.z), dur, who, txt, fn }; }
function headY(c) { return c.sit !== undefined ? c.sit + 1.72 : (c.room ? IY : hgt(c.x, c.z)) + 1.62; }
function faceShot(c, dur, who, txt, side = .5, dist = 2.6, fn) {
  if (!c) return null; const y = headY(c), a = (c.yaw || 0) + side;
  return { p0: V3(c.x + Math.sin(a) * dist, y + .15, c.z + Math.cos(a) * dist), p1: V3(c.x + Math.sin(a) * (dist - .5), y + .1, c.z + Math.cos(a) * (dist - .5)), l0: V3(c.x, y - .05, c.z), dur, who, txt, fn };
}
function twoShot(a, b, dur, who, txt, fn) {
  if (!a || !b) return null; const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, y = headY(a) - .25, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
  const yaw = a.yaw || 0, sg = Math.sign(nx * Math.sin(yaw) + nz * Math.cos(yaw)) || 1;
  return { p0: V3(mx + nx * sg * 3.6, y + .5, mz + nz * sg * 3.6), p1: V3(mx + nx * sg * 3, y + .4, mz + nz * sg * 3), l0: V3(mx, y, mz), dur, who, txt, fn };
}
function chr(id) { return CHARS.find(c => c.id === id); }

// ---------- historia ----------
const STORY = [
  { id: 'h1', title: 'De vuelta en San Martín', pay: 150, day: true, at: () => roadPointNear({ x: POI.ayto.x + 12, z: POI.ayto.z + 14 }),
    intro: () => [orbitShot(POI.castillo, 110, 60, .6, 1.4, 5, null, 'San Martín de Valdeiglesias. Ocho años fuera… y el castillo sigue ahí, mirando a todos por encima del hombro.'),
      orbitShot(POI.iglesia, 45, 20, 2.4, 3.1, 4, null, 'Vuelves sin coche, sin casa y sin un duro. Pero aquí todo el mundo se conoce.'),
      orbitShot({ x: player.x, z: player.z }, 7, 3, camS.yaw + Math.PI - .4, camS.yaw + Math.PI + .3, 3.5, 'Tú', 'A ver si Papi y Fonsi siguen en el banco de la Bola…')],
    m: { steps: [{ to: 'bola2', txt: 'Ve al Parque de la Bola a buscar a Papi y Fonsi', k: 2.5 }] },
    outro: () => { const p = chr('papi'), f = chr('fonsi'); return [twoShot(p, f, 3, 'Fonsi', '¡TÚ, Papi está to\' quedao! ¡Mira quién ha vuelto!'), faceShot(p, 3, 'Papi', 'Jajajaja, si es el hijo pródigo'), faceShot(f, 3.5, 'Fonsi', 'Aquí las cosas han cambiao, primo. Los de Pelayos se creen los dueños del pueblo.'), faceShot(p, 3.5, 'Papi', 'Pásate por la Plaza de Toros, que el Arevalillo tiene curro pa\' ti')]; } },
  { id: 'h2', title: 'Ruedas', pay: 300, day: true, at: () => { const c = chr('arevalillo'); return roadPointNear({ x: c.hx + 3, z: c.hz + 3 }); },
    intro: () => { const a = chr('arevalillo'); return [orbitShot(POI.toros, 40, 18, 0, .8, 4, null, 'Plaza de Toros. Arevalillo lleva media vida aquí y conoce a todo el que mueve algo en el pueblo.'), faceShot(a, 3.5, 'Arevalillo', '¿Tú eres el que ha vuelto? Aquí el respeto se gana al volante, chaval.'), faceShot(a, 4, 'Arevalillo', 'Pilla un coche y llévale este sobre al de la Ermita del Cristo. Rápido, que cierra.')]; },
    m: { steps: [{ to: 'cristo', txt: 'Coge un coche y lleva el sobre de Arevalillo a la Ermita del Cristo', k: 1.2 }] },
    outro: () => [orbitShot(POI.cristo, 18, 6, 1, 2, 3.5, 'Tú', 'Entregado. Arevalillo dice que conduzco bien «para ser de ciudad».'), orbitShot(POI.castillo, 60, 30, 3, 3.6, 3.5, 'Tú', 'Ahora me manda a ver a El Oficinista, en la Subida del Castillo. Dicen que allí no se hacen preguntas.')] },
  { id: 'h3', title: 'La Oficina', pay: 800, at: () => DOORS_POS.piso,
    intro: () => { const o = chr('oficinista'); return [faceShot(o, 3.5, 'El Oficinista', 'Así que te manda Arevalillo. Siéntate. O no, me da igual.', .3, 2.8), faceShot(o, 4, 'El Oficinista', 'Los de Pelayos nos han quitado un envío. Lo tienen en el Parque Chopera, con cinco de los suyos vigilando.', -.3, 2.5), faceShot(o, 3.5, 'El Oficinista', 'Recupéralo y tráemelo. Sin ruido. Bueno… con el ruido justo.', .3, 2.2)]; },
    m: { steps: [{ gang: 1, at: 'chopera', n: 5, txt: 'Recupera el envío: echa a los Pelayeros del Parque Chopera' }, { to: 'd_piso', txt: 'Lleva el envío de vuelta a La Oficina', k: 1.6 }] },
    outro: () => { const o = chr('oficinista'); return [faceShot(o, 4, 'El Oficinista', 'Buen trabajo. Esto es tuyo. En este pueblo con dinero se compra todo: casas, coches… y silencios.', .3, 2.6), { p0: V3(player.x + 20, hgt(player.x, player.z) + 25, player.z + 20), p1: V3(player.x + 14, hgt(player.x, player.z) + 18, player.z + 14), l0: V3(player.x, hgt(player.x, player.z), player.z), dur: 4, txt: 'Ya puedes comprar casas, garajes, coches y negocios. Busca los carteles verdes SE VENDE y el concesionario de la Avenida de Madrid.' }]; } },
  { id: 'h4', title: 'La exclusiva', pay: 1000, day: true, at: () => { const c = chr('daperez'); return roadPointNear({ x: c.hx + 2, z: c.hz + 2 }); },
    intro: () => { const d = chr('daperez'); return [faceShot(d, 3.5, 'Daperez', '¡Exclusiva, exclusiva! Los Pelayeros han pintado el castillo: «PELAYOS MANDA».', .4, 3), orbitShot(POI.castillo, 30, 10, 2, 2.6, 3.5, null, 'Media San Martín ya ha visto el vídeo. Y la otra media lo verá esta noche.'), faceShot(d, 4, 'Daperez', 'Si les das su merecido, lo subo en directo y te haces famoso. ¡Corre, que siguen allí!', -.3, 2.6)]; },
    m: { steps: [{ to: 'castillo', txt: 'Ve al Castillo de la Coracera, que siguen allí los Pelayeros', k: 1.6 }, { gang: 1, at: 'castillo', n: 5, txt: '¡Échalos del castillo!' }, { wanted: 2, txt: 'La Guardia Civil ha visto la pelea. ¡Despístalos!' }] },
    outro: () => [orbitShot(POI.castillo, 70, 35, 4, 4.8, 4, 'Daperez (en directo)', '¡Lo habéis visto todos! Los Pelayeros, fuera del castillo. ¡Compartid, compartid!', () => { S.fame += 500; save(); })] },
  { id: 'h5', title: 'Noche en el Lillo\'s', pay: 1500, night: true, at: () => DOORS_POS.lillos,
    intro: () => { const f = chr('fabiola'), m = chr('maria'), c = chr('cacharra'); return [orbitShot(DOORS_POS.lillos, 25, 8, 0, .9, 4, null, 'Sábado noche. El Lillo\'s está a reventar.'), faceShot(f, 3.5, 'La Fabiola', '¡Esta noche hay fiestón! Pero dicen que los de Pelayos vienen a reventarla.', .3, 2.6), faceShot(m, 3, 'María Lastras', '¡Como me quiten «Mueve ese mmmm» por culpa de esos, me muero!', .3, 2.4), orbitShot(DOORS_POS.lillos, 12, 3, 3, 3.6, 3.5, 'Cacharra', 'Yo que tú tendría el coche cerquita… por si acaso.')]; },
    m: { steps: [{ gang: 1, at: 'd_lillos', n: 6, txt: '¡Los Pelayeros han venido a reventar el Lillo\'s! Defiende la puerta' }, { wanted: 3, txt: 'Se ha liado gorda y viene la Guardia Civil. ¡Desaparece!' }] },
    outro: () => [orbitShot(DOORS_POS.lillos, 20, 7, 2, 2.8, 4, 'Fonsi (por teléfono)', '¡TÚ, que has salvado el Lillo\'s! Papi está to\' quedao'), orbitShot(POI.castillo, 90, 50, 5, 5.5, 3.5, null, 'Esa noche, en San Martín, ya nadie preguntaba quién eras. Preguntaban qué ibas a hacer después.')] },
  { id: 'h6', title: 'La recaudación de las fiestas', pay: 5000, day: true, at: () => roadPointNear({ x: POI.ayto.x - 16, z: POI.ayto.z + 16 }),
    intro: () => { const l = chr('lola'); return [orbitShot(POI.ayto, 30, 12, 1, 1.7, 3.5, null, 'Ayuntamiento. Mañana empiezan las fiestas… o deberían.'), faceShot(l, 4, 'La Lola', '¡Hijo! ¡Los de Pelayos se han llevado la recaudación de las fiestas del Ayuntamiento! ¡Y mis rascas!', .3, 2.6), faceShot(l, 3, 'La Lola', 'Yo estoy loca, pero no tonta. ¡Tráela, que sin fiestas este pueblo se muere!', -.3, 2.4)]; },
    m: { steps: [{ to: 'pelayos', txt: 'Ve a Pelayos de la Presa a por la recaudación', k: 1.4 }, { gang: 1, at: 'pelayos', n: 7, txt: 'Recupera la recaudación: tumba a los Pelayeros' }, { to: 'ayto', txt: 'Devuelve la recaudación al Ayuntamiento antes de que empiecen las fiestas', k: 1.3 }] },
    outro: () => { const p = chr('papi'), f = chr('fonsi'); return [orbitShot(POI.ayto, 26, 10, 3, 3.8, 3.5, null, 'La recaudación vuelve a su sitio. Las fiestas de San Martín se salvan.'), twoShot(p, f, 3.5, 'Fonsi', 'TÚ, que ahora el que manda en San Martín eres tú.'), faceShot(p, 3, 'Papi', 'To\' quedao me tienes'), orbitShot(POI.castillo, 160, 90, 0, 1.2, 6, null, 'VALDEIGLESIAS WANTED · FIN DE LA HISTORIA. El pueblo es tuyo: sigue jugando, compra, haz encargos y secundarias.')]; } },
];
for (const ch of STORY) { ch.m.id = ch.id; ch.m.name = 'Historia · ' + ch.title; ch.m.pay = ch.pay; ch.m.hidden = 1; ch.m.story = ch; MISSIONS.push(ch.m); }
let storyMk = null;
function buildStoryMarker() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 3.4, 18, 1, true), new THREE.MeshBasicMaterial({ color: 0xff7b00, transparent: true, opacity: .5, depthWrite: false, side: 2 })));
  const sp = textSprite('H', 1.2, '#fff', '#ff7b00'); sp.position.y = 4.8; g.add(sp);
  scene.add(g); storyMk = { g, x: 0, z: 0, armed: true };
  placeStoryMarker();
}
function curChap() { return STORY[S.chap || 0]; }
function placeStoryMarker() {
  const ch = curChap(); if (!storyMk) return;
  if (!ch) { storyMk.g.visible = false; return; }
  const p = ch.at(); storyMk.x = p.x; storyMk.z = p.z; storyMk.g.position.set(p.x, hgt(p.x, p.z), p.z); storyMk.g.visible = !S.mission;
}
function startChapter() {
  const ch = curChap(); if (!ch || S.mission) return;
  if (ch.night && nightK < .6) clockT = DAY_LEN * .9; if (ch.day && nightK > .3) clockT = DAY_LEN * .4;
  updDayNight(0);
  storyMk.g.visible = false;
  banner('CAPÍTULO ' + (STORY.indexOf(ch) + 1), ch.title, 2.5);
  setTimeout(() => playCine(ch.intro(), () => { startMission(ch.m); }), 900);
}
function storyDone(m) {
  const ch = m.story; gangAdd(6);
  setTimeout(() => playCine(ch.outro(), () => {
    S.chap = STORY.indexOf(ch) + 1; save(); placeStoryMarker();
    const nx = curChap(); if (nx) hint('Historia: siguiente capítulo «' + nx.title + '». Busca la marca naranja H', 4);
  }), 2600);
}

// ---------- nivel de gánster ----------
const GANG_T = [[0, 'Buen chaval'], [15, 'Chorizo de barrio'], [35, 'Malote'], [60, 'Gánster'], [85, 'Capo de San Martín']];
function gangTitle(v = S.gang) { let t = GANG_T[0][1]; for (const [m, n] of GANG_T) if (v >= m) t = n; return t; }
function gangAdd(n) {
  const before = gangTitle(); S.gang = clamp((S.gang || 0) + n, 0, 100); const after = gangTitle();
  if (after !== before) { banner('NIVEL GÁNSTER', after, 2.4); save(); }
}
function updGangHUD() { const e = $('gang'); if (!e) return; const v = S.gang || 0; e.innerHTML = ''; e.append('Gánster: ' + gangTitle()); const b = document.createElement('i'); b.innerHTML = '<b></b>'; b.firstChild.style.width = v + '%'; e.append(b); }
function policeSeen(x, z, r = 70) {
  for (const c of cars) if (c.police && Math.hypot(c.x - x, c.z - z) < r) return true;
  for (const b of brawlers) if (b.cop && b.st !== 'down' && Math.hypot(b.x - x, b.z - z) < r) return true;
  return false;
}

// ---------- casas, garajes, negocios y concesionario ----------
const PROPS = [
  { id: 'casa_corredera', name: 'Casa en la Corredera Alta', price: 3000, kind: 'casa', p: () => ({ x: -195, z: 150 }) },
  { id: 'piso_plaza', name: 'Piso en la Plaza Real', price: 5500, kind: 'casa', p: () => ({ x: 85, z: 122 }) },
  { id: 'chalet', name: 'Chalet junto al Pantano', price: 14000, kind: 'casa', p: () => ({ x: POI.pantano.x - 70, z: POI.pantano.z + 30 }) },
  { id: 'garaje_toros', name: 'Garaje de la Plaza de Toros', price: 2000, kind: 'garaje', p: () => ({ x: POI.toros.x + 30, z: POI.toros.z - 22 }) },
  { id: 'garaje_supeco', name: 'Garaje junto al Carrefour', price: 2500, kind: 'garaje', p: () => ({ x: POI.supeco.x - 30, z: POI.supeco.z - 18 }) },
  { id: 'neg_kebab', name: 'Negocio: Kebab La Corredera', price: 9000, kind: 'negocio', income: 160, p: () => ({ x: DOORS_POS.kebab.x + 5, z: DOORS_POS.kebab.z + 3 }) },
  { id: 'neg_cueva', name: 'Negocio: Pub Valleyglesias', price: 16000, kind: 'negocio', income: 300, p: () => ({ x: DOORS_POS.cueva.x + 5, z: DOORS_POS.cueva.z + 3 }) },
  { id: 'neg_churreria', name: 'Negocio: Churrería Plaza Real', price: 6000, kind: 'negocio', income: 100, p: () => ({ x: DOORS_POS.churreria.x - 5, z: DOORS_POS.churreria.z + 3 }) },
];
const CARSHOP = [
  { id: 'utilitario', n: 'Utilitario de segunda mano', price: 1500, color: '#7f8c8d', v: 'civil', acc: 9, max: 33 },
  { id: 'furgo', n: 'Furgoneta', price: 2500, color: '#ecf0f1', v: 'van', acc: 6.8, max: 27 },
  { id: 'rally', n: 'Coche de rally', price: 6500, color: '#2f6fd6', v: 'civil', acc: 12.5, max: 41 },
  { id: 'deportivo', n: 'Deportivo', price: 12000, color: '#f1c40f', v: 'civil', acc: 14.5, max: 47 },
  { id: 'capo', n: 'Berlina negra de capo', price: 20000, color: '#111111', v: 'civil', acc: 13, max: 45, gang: 60 },
];
const propMk = {}, ownedCars = {};
function propLabel(pr) { const own = S.props[pr.id]; return own ? (pr.kind === 'casa' ? 'TU CASA' : pr.kind === 'garaje' ? 'TU GARAJE' : 'TU NEGOCIO') : 'SE VENDE · ' + pr.price.toLocaleString('es-ES') + ' €'; }
function buildProps() {
  for (const pr of PROPS) {
    const p = roadPointNear(pr.p()); pr.x = p.x; pr.z = p.z;
    const g = new THREE.Group(), y = hgt(p.x, p.z);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(pr.kind === 'garaje' ? 2.2 : 1, .08, 6, 28), new THREE.MeshBasicMaterial({ color: 0x2ecc71 })); ring.rotation.x = Math.PI / 2; ring.position.y = .1; g.add(ring);
    g.add(new THREE.Mesh(merge([[BOX, M4(1.6, .9, 0, 0, 0, 0, .1, 1.8, .1), col('#555')]]), matV));
    g.position.set(p.x, y, p.z); scene.add(g);
    const mk = { g, sp: null }; propMk[pr.id] = mk; refreshProp(pr);
    DOORS.push({ id: 'prop_' + pr.id, x: p.x, z: p.z, r: pr.kind === 'garaje' ? 2.6 : 2, get label() { return S.props[pr.id] ? (pr.kind === 'casa' ? 'Entrar en tu casa' : pr.kind === 'garaje' ? 'Abrir tu garaje' : 'Ver tu negocio') : 'Ver: ' + pr.name; }, short: 'VER', act: () => propDlg(pr) });
  }
  // concesionario
  const d = roadPointNear({ x: 322, z: 281 }); DOORS_POS.dealer = d;
  const g = new THREE.Group(), y = hgt(d.x, d.z);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, .08, 6, 28), new THREE.MeshBasicMaterial({ color: 0xf1c40f })); ring.rotation.x = Math.PI / 2; ring.position.y = .1; g.add(ring);
  const sp = textSprite('AUTOS VALDEIGLESIAS', .7, '#111', 'rgba(241,196,15,.95)'); sp.position.y = 3.2; g.add(sp);
  g.position.set(d.x, y, d.z); scene.add(g);
  for (let i = 0; i < 3; i++) { const c = CARSHOP[i + 1], m = new THREE.Mesh(carGeo2(c.color, c.v), matV); const a = Math.atan2(d.x - 310, d.z - 262); m.position.set(d.x + Math.cos(a) * 6 + (i - 1) * 3.2 * Math.sin(a), y + .3, d.z - Math.sin(a) * 6 + (i - 1) * 3.2 * Math.cos(a)); m.rotation.y = a + Math.PI / 2; scene.add(m); addCirc(m.position.x, m.position.z, 1.4, y + 1.5); }
  DOORS.push({ id: 'dealer', x: d.x, z: d.z, r: 2.2, label: 'Talleres Pasa y Monta', short: 'VER', act: dealerDlg });
  POI.d_dealer = { id: 'd_dealer', name: 'Talleres Pasa y Monta', x: d.x, z: d.z, kind: 'shop', rp: d };
}
function refreshProp(pr) {
  const mk = propMk[pr.id]; if (!mk) return; if (mk.sp) mk.g.remove(mk.sp);
  const own = S.props[pr.id];
  mk.sp = textSprite(own ? propLabel(pr) : pr.name + ' · ' + propLabel(pr), .55, own ? '#fff' : '#0b3d1d', own ? 'rgba(39,174,96,.9)' : 'rgba(255,255,255,.92)');
  mk.sp.scale.multiplyScalar(.75); mk.sp.position.y = 3.4; mk.g.add(mk.sp);
}
function buy(price) { if (S.money < price) { $('dlgT').textContent = 'No te llega: te faltan ' + Math.ceil(price - S.money).toLocaleString('es-ES') + ' €.'; beep(120, .2, 'square', .15); return false; } S.money -= price; updMoney(); beep(880, .1, 'triangle', .2); setTimeout(() => beep(1320, .15, 'triangle', .2), 120); return true; }
function propDlg(pr) {
  const own = S.props[pr.id];
  if (!own) return openDlg({ name: pr.name, text: (pr.kind === 'casa' ? ((HOUSES.find(h => h.id === pr.id) || {}).desc || 'Casa con cama, ducha y sofá.') + ' También la puedes comprar en Hogares, junto a la La Marquesina.' : pr.kind === 'garaje' ? 'Garaje para guardar los coches que compres o robes. Aparca dentro del círculo verde para guardarlo.' : `Negocio que te deja unos ${pr.income} € por cada día del juego. Pásate a cobrar la caja.`) + `Precio: ${pr.price.toLocaleString('es-ES')} €.`,
    opts: [['Comprar (' + pr.price.toLocaleString('es-ES') + ' €)', () => { if (!buy(pr.price)) return; S.props[pr.id] = 1; if (pr.kind === 'negocio') S.biz[pr.id] = 0; save(); refreshProp(pr); closeDlg(); banner('¡COMPRADO!', pr.name, 2.6); gangAdd(pr.kind === 'negocio' ? 4 : 1); }], ['Ahora no', closeDlg]] });
  if (pr.kind === 'casa' && pr.room && ROOMS[pr.room]) return enterRoom(pr.room);
  if (pr.kind === 'casa') return openDlg({ name: pr.name, text: 'Tu casa. Huele a ti.', opts: [['Dormir hasta la mañana', () => sleepTo(.3)], ['Dormir hasta la noche', () => sleepTo(.86)], ['Guardar la partida', () => { save(); $('dlgT').textContent = 'Partida guardada.'; }], ['Salir', closeDlg]] });
  if (pr.kind === 'garaje') { const list = Object.keys(S.cars); return openDlg({ name: pr.name, text: list.length ? 'Tus coches. ¿Cuál sacas?' : 'El garaje está vacío. Compra coches en el concesionario o aparca aquí uno robado.', opts: [...list.map(id => [S.cars[id].n, () => { closeDlg(); spawnOwned(id, pr.x, pr.z); }]), ['Cerrar', closeDlg]] }); }
  const cash = Math.floor(S.biz[pr.id] || 0);
  openDlg({ name: pr.name, text: `En la caja hay ${cash} €.`, opts: [['Cobrar la caja', () => { S.money += cash; S.biz[pr.id] = 0; updMoney(); save(); $('dlgT').textContent = cash ? `Has cobrado ${cash} €.` : 'No hay nada. Vuelve mañana.'; beep(990, .1, 'triangle', .2); }], ['Salir', closeDlg]] });
}
function sleepTo(f) { closeDlg(); $('fade').classList.add('on'); setTimeout(() => { clockT = DAY_LEN * f; updDayNight(0); S.hp = 100; S.tox = 0; save(); $('fade').classList.remove('on'); hint('Has dormido como un tronco. Partida guardada', 2.5); }, 900); }
function dealerDlg() {
  openDlg({ name: 'Talleres Pasa y Monta', text: '¡Buenas! Coches con papeles y todo. Se entregan aquí mismo y quedan en tus garajes.', opts: [...CARSHOP.map(c => [`${c.n} · ${c.price.toLocaleString('es-ES')} €${S.cars[c.id] ? ' (ya es tuyo)' : ''}`, () => {
    if (S.cars[c.id]) { closeDlg(); spawnOwned(c.id, DOORS_POS.dealer.x, DOORS_POS.dealer.z); return; }
    if (c.gang && (S.gang || 0) < c.gang) { $('dlgT').textContent = 'Este coche solo se lo vendo a gente con respeto en el pueblo. Vuelve cuando seas un Gánster de verdad.'; return; }
    if (!buy(c.price)) return; S.cars[c.id] = { n: c.n }; save(); closeDlg(); banner('¡COCHE NUEVO!', c.n, 2.6); spawnOwned(c.id, DOORS_POS.dealer.x, DOORS_POS.dealer.z);
  }]), ['Solo miraba', closeDlg]] });
}
function spawnOwned(id, x0, z0) {
  const c = CARSHOP.find(q => q.id === id), st = S.cars[id];
  let car = ownedCars[id];
  if (!car || !cars.includes(car) || car.burnt) {
    if (c) { car = makeCar('civil', c.color); if (c.v === 'van') car.mesh.geometry = carGeo2(c.color, 'van'); car.acc = c.acc; car.max = c.max; }
    else { car = makeCar('civil', st.color || '#888'); if (st.v === 'van') car.mesh.geometry = carGeo2(st.color, 'van'); }
    car.keep = true; car.mine = true; car.ownId = id; ownedCars[id] = car;
    const lb = textSprite(st.n, .35, '#9eff9e', 'rgba(0,0,0,.6)'); lb.position.y = 2.4; car.mesh.add(lb); car.label = lb;
  }
  if (player.car === car) return;
  const r = nearSeg(x0, z0, 40, s => s.drive); const s = r ? r.s : null;
  if (s) { const off = s.w / 2 - .95; car.x = s.ax + s.dx * r.t - s.dz * off; car.z = s.az + s.dz * r.t + s.dx * off; car.yaw = Math.atan2(s.dx, s.dz); } else { car.x = x0 + 4; car.z = z0; }
  car.vx = car.vz = 0; car.mode = 'parked'; car.driver = false; car.hp = 100; car.dead = false; car.boomT = 0; placeCar(car);
  hint('Tu ' + st.n.toLowerCase() + ' te espera aquí al lado', 2.5);
}
function updGarages(dt) {
  const pc = player.car; if (!pc) return;
  for (const pr of PROPS) {
    if (pr.kind !== 'garaje' || !S.props[pr.id]) continue;
    const d = Math.hypot(pc.x - pr.x, pc.z - pr.z);
    if (d < 3.2 && Math.hypot(pc.vx, pc.vz) < 1) {
      pr.hold = (pr.hold || 0) + dt;
      if (pr.hold > 1.2 && !pc.police && pc !== jaki) {
        pr.hold = -99;
        let id = pc.ownId;
        if (!id) { id = 'robado' + Date.now(); S.cars[id] = { n: 'Coche robado ' + (Object.keys(S.cars).filter(k => k.startsWith('robado')).length + 1), color: pickM(CAR_COLORS), v: 'civil' }; }
        save(); enterExit(); if (cars.includes(pc)) removeCar(pc); delete ownedCars[id];
        banner('COCHE GUARDADO', pr.name, 2.2);
      }
    } else pr.hold = 0;
  }
}

// ---------- actualización ----------
let gangHudT = 0;
function updBlock5(dt) {
  if (!storyMk) return;
  // marca de historia
  const ch = curChap();
  if (ch && !S.mission && !cine && !S.inside) {
    storyMk.g.visible = true; storyMk.g.rotation.y += dt;
    const d = Math.hypot(player.x - storyMk.x, player.z - storyMk.z);
    if (d > 7) storyMk.armed = true;
    if (d < 3.2 && storyMk.armed && S.over <= 0) { storyMk.armed = false; startChapter(); }
    const box = $('mis'); if (!box.innerHTML) box.innerHTML = `<div class="st">Historia · Capítulo ${STORY.indexOf(ch) + 1}: ${ch.title}</div><div class="o">Ve a la marca naranja H (${Math.round(d)} m)</div>`;
  } else if (storyMk.g.visible && (S.mission || !ch)) storyMk.g.visible = false;
  // negocios
  for (const pr of PROPS) if (pr.kind === 'negocio' && S.props[pr.id]) S.biz[pr.id] = Math.min(pr.income * 3, (S.biz[pr.id] || 0) + pr.income * dt / DAY_LEN);
  updGarages(dt);
  // conducción: rápido y a lo loco sube; tranquilo baja
  const pc = player.car;
  if (pc) {
    const sp = Math.hypot(pc.vx, pc.vz), inTown = Math.hypot(pc.x - OLD.x, pc.z - OLD.z) < 650;
    if (sp > 24 && inTown) gangAdd(.22 * dt);
    else if (sp < 16 && S.wanted === 0 && (S.calmT = (S.calmT || 0) + dt) > 6) gangAdd(-.06 * dt);
    if (sp >= 16) S.calmT = 0;
  } else if (S.wanted === 0 && !S.mission) gangAdd(-.015 * dt);
  gangHudT -= dt; if (gangHudT <= 0) { gangHudT = .5; updGangHUD(); }
}
// =====================================================================
//  BLOQUE 6 · Eventos sorpresa, Pelayos (Marcos Durante y amigos en
//  secreto), colegas que pelean contigo, macropeleas y redadas en el
//  Lillo's, tu nombre y trabajos con historias y finales distintos
// =====================================================================
function NM() { return (S.name || '').trim() || 'Tú'; }
const bY = o => o.room ? IY : hgt(o.x, o.z);
function foeLabel(b, txt, colr = '#ffb3b3') { for (const ch of [...b.g.children]) if (ch.isSprite) b.g.remove(ch); const nm = textSprite(txt, .3, colr, 'rgba(0,0,0,.6)'); nm.position.y = 2.2; b.g.add(nm); }
function spawnFoes(x, z, n, label, room, r = 5) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const b = newPelayero(x + mr(-r, r), z + mr(-r, r), false); b.evt = true; b.st = 'fight'; b.hx = b.x; b.hz = b.z;
    if (room) { b.room = room; b.g.position.set(b.x, IY + .08, b.z); }
    if (label && label !== 'Pelayero') foeLabel(b, label);
    out.push(b);
  }
  return out;
}
function clearEvtFoes(list) { for (const b of list) { const i = brawlers.indexOf(b); if (i >= 0) { scene.remove(b.g); brawlers.splice(i, 1); } } list.length = 0; }

// ---------- minijuego de DJ ----------
let mini = null;
function startDJ(rounds = 8, speed = 1, onEnd) {
  if (document.pointerLockElement) document.exitPointerLock();
  mini = { rounds, left: rounds, hits: 0, t: 0, speed, zone: mr(.25, .7), onEnd, cd: 0 };
  $('mini').classList.add('on'); $('miniS').textContent = `Aciertos 0/${rounds}`; $('miniZ').style.left = mini.zone * 100 + '%';
  if (!musicT) startMusic(true);
}
function djHit() {
  if (!mini || mini.cd > 0) return; const pos = (Math.sin(mini.t * 2.4 * mini.speed) + 1) / 2;
  const ok = Math.abs(pos - (mini.zone + .06)) < .085; if (ok) { mini.hits++; beep(880, .08, 'square', .12); $('miniB').classList.add('ok'); } else { beep(110, .15, 'sawtooth', .1); $('miniB').classList.add('ko'); }
  setTimeout(() => $('miniB').classList.remove('ok', 'ko'), 180);
  mini.left--; mini.cd = .25; mini.zone = mr(.12, .78); $('miniZ').style.left = mini.zone * 100 + '%';
  $('miniS').textContent = `Aciertos ${mini.hits}/${mini.rounds}`;
  if (mini.left <= 0) { const m = mini; mini = null; setTimeout(() => { $('mini').classList.remove('on'); if (!S.inside) stopMusic(); m.onEnd && m.onEnd(m.hits, m.rounds); }, 400); }
}
function updMini(dt) { if (!mini) return; mini.t += dt; mini.cd -= dt; const pos = (Math.sin(mini.t * 2.4 * mini.speed) + 1) / 2; $('miniN').style.left = pos * 100 + '%'; }
function djStep(rounds, speed, need) {
  return { txt: '¡A pinchar! Pulsa cuando la aguja pase por la zona verde', custom: {
    begin(st) { st.res = null; startDJ(rounds, speed, (h, r) => { st.res = h; st.hits = h; if (h >= need) { banner('¡LA PISTA ARDE!', `${h}/${r} aciertos`, 2.2); S.djBonus = (h - need) * 15; } else banner('ABUCHEOS', `${h}/${r}: la gente se va a la barra`, 2.2); }); },
    upd(dt, st) { return st.res === null ? false : st.res >= need ? true : 'fail'; } }, failTxt: 'La gente te ha abucheado' };
}

// ---------- trabajos ----------
function randDest(x0, z0, dmin, dmax, key) {
  for (let k = 0; k < 60; k++) { const a = mr(0, 6.28), d = mr(dmin, dmax), r = nearSeg(x0 + Math.cos(a) * d, z0 + Math.sin(a) * d, 50, s => s.drive && !!s.name); if (r) { const x = r.s.ax + r.s.dx * r.t, z = r.s.az + r.s.dz * r.t; POI[key] = { id: key, name: r.s.name, x, z, kind: 'q', rp: roadPointNear({ x, z }) }; return POI[key]; } }
  POI[key] = { id: key, name: 'Plaza Real', x: POI.ayto.x, z: POI.ayto.z, kind: 'q' }; return POI[key];
}
const needCar = { txt: 'Súbete a un coche (o pide la Goricar desde el móvil)', custom: { upd: () => !!player.car } };
const JOBS = {
  dj: { n: 'DJ y montador de eventos', d: 'Pinchas en el Lillo\'s y montas escenarios para las verbenas.', shift() { return Math.random() < .55 ? { name: 'Turno: pinchar en el Lillo\'s', pay: 140, steps: [{ to: 'd_lillos', txt: 'Ve al Lillo\'s, que hoy pinchas tú', k: 1.6 }, djStep(8, 1, 4)] } : { name: 'Turno: montaje de escenario', pay: 160, fragile: 3, fragFrom: 1, fragName: 'Altavoces enteros', steps: [{ to: 'd_lillos', txt: 'Carga los altavoces en el Lillo\'s', k: 1.6, done: 'Altavoces cargados. ¡Que no se rompan!' }, { to: 'ayto', txt: 'Monta el escenario en la Plaza Real', k: 1.6 }] }; },
    story: [
      { t: 'La primera sesión', pay: 400, cine: () => [faceShot(chr('fabiola'), 3.5, 'La Fabiola', '¡{n}! El DJ se ha puesto malo y la pista está llena. ¡Pinchas tú o se nos va la gente!', .3, 2.4)], steps: [{ to: 'd_lillos', txt: 'Corre al Lillo\'s: te toca salvar la noche', k: 1.4 }, djStep(10, 1.15, 6)] },
      { t: 'La verbena', pay: 700, cine: () => [orbitShot(POI.ayto, 28, 10, 1, 1.8, 4, 'Arevalillo', 'El Ayuntamiento quiere verbena en la Plaza Real y nadie sabe montar un escenario. Bueno, tú sí.')], fragile: 4, fragFrom: 1, fragName: 'Equipos enteros', steps: [{ to: 'supeco', txt: 'Recoge los equipos de sonido en el Carrefour', k: 1.6, done: 'Equipos cargados' }, { to: 'ayto', txt: 'Monta el escenario en la Plaza Real sin romper nada', k: 1.6 }, djStep(10, 1.25, 6)] },
      { t: 'Las fiestas de San Martín', pay: 2000, night: true, cine: () => [orbitShot(POI.ayto, 40, 18, 0, 1, 4, 'Daperez', '¡Esta noche pincha {n} en las fiestas! Medio San Martín está en la plaza… y los de Pelayos también.')], steps: [{ to: 'ayto', txt: 'Sube al escenario de las fiestas', k: 1.6 }, djStep(12, 1.4, 8), { gang: 1, at: 'ayto', n: 5, txt: 'Los de Pelayos quieren reventar el concierto. ¡Defiende el escenario!' }],
        end: { t: 'FINAL · DJ DE LA SIERRA', txt: '«DJ {n}», el rey de las fiestas. Te contratan en todas las verbenas de la sierra y María Lastras te pide «Mueve ese mmmm» cada noche.' } },
    ] },
  reparto: { n: 'Repartidor del Kebab', d: 'Llevas pedidos por todo el pueblo antes de que se enfríen.', shift() { const p = randDest(DOORS_POS.kebab.x, DOORS_POS.kebab.z, 180, 520, 'q_dest'); return { name: 'Turno: reparto', pay: 90 + Math.round(Math.hypot(p.x - DOORS_POS.kebab.x, p.z - DOORS_POS.kebab.z) / 5), steps: [{ to: 'd_kebab', txt: 'Recoge el pedido en el Kebab', k: 1.6, done: 'Pedido en la mochila, ¡que se enfría!' }, { to: 'q_dest', txt: 'Entrega el pedido en ' + p.name, k: .95 }] }; },
    story: [
      { t: 'El pedido gordo', pay: 500, cine: () => [faceShot(chr('buca'), 3.5, 'El Buca', '{n}, que hay cumpleaños en tres casas a la vez y todos quieren dürüm. ¡Vuela!', .3, 2.4)], steps: [{ to: 'd_kebab', txt: 'Carga los pedidos en el Kebab', k: 1.6 }, { to: 'q_d1', txt: 'Primer pedido', k: 1 }, { to: 'q_d2', txt: 'Segundo pedido', k: 1 }, { to: 'q_d3', txt: 'Tercer pedido', k: 1 }], prep() { randDest(DOORS_POS.kebab.x, DOORS_POS.kebab.z, 150, 350, 'q_d1'); randDest(POI.q_d1.x, POI.q_d1.z, 150, 350, 'q_d2'); randDest(POI.q_d2.x, POI.q_d2.z, 150, 350, 'q_d3'); } },
      { t: 'La competencia', pay: 900, cine: () => [orbitShot({ x: PEL.x, z: PEL.z }, 40, 18, 0, .8, 4, null, 'En Pelayos han abierto otro kebab y dicen que el de San Martín es una porquería. Hay que llevarles una muestra… y defenderla.')], steps: [{ to: 'd_kebab', txt: 'Recoge el dürüm especial', k: 1.6 }, { to: 'pelayos', txt: 'Llévalo a Pelayos de la Presa', k: 1.4 }, { gang: 1, at: 'pelayos', n: 4, txt: '¡A los de Pelayos no les ha gustado! Defiéndete' }] },
      { t: 'Tu propio negocio', pay: 1500, cine: () => [faceShot(chr('otmane'), 4, 'Otmane', 'Hermano, el del kebab se jubila y dice que el local es para quien más pedidos haya llevado. O sea, tú.', .3, 2.4)], steps: [{ to: 'd_kebab', txt: 'Ve al Kebab a firmar los papeles', k: 1.8 }], after: () => { S.props.neg_kebab = 1; const pr = PROPS.find(p => p.id === 'neg_kebab'); if (pr) refreshProp(pr); },
        end: { t: 'FINAL · EMPRESARIO DEL KEBAB', txt: 'Kebab {n}: el local es tuyo y la cola llega hasta La Marquesina. Hasta en Pelayos piden a domicilio.' } },
    ] },
  taxi: { n: 'Taxista con la Goricar', d: 'Llevas a la gente del pueblo de un sitio a otro. Mejor con tu C15.', shift() { const c = randDest(player.x, player.z, 120, 320, 'q_cli'), d = randDest(c.x, c.z, 300, 750, 'q_dest'); return { name: 'Turno: taxi', pay: 60 + Math.round(Math.hypot(d.x - c.x, d.z - c.z) / 4), steps: [needCar, { to: 'q_cli', txt: 'Recoge al cliente en ' + c.name, k: 1.4, done: 'El cliente se sube: «¡Vamos, que llego tarde!»' }, { to: 'q_dest', txt: 'Lleva al cliente a ' + d.name, k: 1 }] }; },
    story: [
      { t: 'Cliente famoso', pay: 450, cine: () => [faceShot(chr('daperez'), 3.5, 'Daperez', '¡Taxi! Llévame al castillo, que hago un directo y no me da tiempo andando. Y no corras mucho, que grabo.', .3, 2.6)], steps: [needCar, { to: 'q_dape', txt: 'Recoge a Daperez en la Plaza Real', k: 1.5 }, { to: 'castillo', txt: 'Lleva a Daperez al castillo para su directo', k: 1.2 }], prep() { const c = chr('daperez'); POI.q_dape = { id: 'q_dape', name: 'Daperez', x: c.hx, z: c.hz, kind: 'q' }; } },
      { t: 'Huida en taxi', pay: 800, cine: () => [orbitShot(POI.corredera, 20, 8, 0, .7, 4, 'El Virao', '¡Arranca, arranca! Que no he hecho nada, pero me buscan igual. Lo controlo, tú arranca.')], steps: [needCar, { to: 'corredera', txt: 'Recoge a El Virao en La Marquesina', k: 1.5 }, { wanted: 2, txt: '¡La Guardia Civil os sigue! Despístalos' }, { to: 'sangre', txt: 'Deja a El Virao en la Ermita de la Sangre', k: 1.3 }] },
      { t: 'El taxi oficial', pay: 1500, cine: () => [orbitShot(POI.ayto, 30, 12, 2, 2.7, 4, 'La Lola', 'Hijo, que vienen unos turistas al Pantano y el Ayuntamiento quiere un taxi decente. Bueno… el tuyo.')], steps: [needCar, { to: 'conchas', txt: 'Recoge a los turistas en el Hotel Las Conchas', k: 1.4 }, { to: 'pantano', txt: 'Llévalos al Pantano de San Juan', k: 1.2 }, { to: 'ayto', txt: 'Vuelve a la Plaza Real a cobrar', k: 1.3 }],
        end: { t: 'FINAL · EL TAXI OFICIAL', txt: 'La Goricar de {n}, taxi oficial de San Martín. La C15 sale hasta en el folleto de turismo del Ayuntamiento.' } },
    ] },
  portero: { n: 'Portero del Lillo\'s', d: 'Controlas la puerta del Lillo\'s y echas a los que vienen a liarla.', shift() { return { name: 'Turno: puerta del Lillo\'s', pay: 150, steps: [{ to: 'd_lillos', txt: 'Ponte en la puerta del Lillo\'s', k: 1.6 }, { gang: 1, at: 'd_lillos', n: 3, foe: 'Borracho', txt: 'Unos borrachos se quieren colar. ¡Échalos!' }] }; },
    story: [
      { t: 'Noche movida', pay: 450, cine: () => [orbitShot(DOORS_POS.lillos, 14, 4, 0, .8, 3.5, 'Camarero', '{n}, hay una despedida de soltero en la puerta y vienen muy crecidos.')], steps: [{ to: 'd_lillos', txt: 'A la puerta del Lillo\'s', k: 1.6 }, { gang: 1, at: 'd_lillos', n: 5, foe: 'Despedida de soltero', txt: '¡La despedida se quiere colar a la fuerza!' }] },
      { t: 'Los de Pelayos en la puerta', pay: 800, night: true, cine: () => [orbitShot(DOORS_POS.lillos, 16, 5, 2, 2.8, 3.5, 'Cacharra', 'Ojo, que vienen los de Pelayos y dicen que Marcos Durante viene detrás… como siempre, detrás.')], steps: [{ to: 'd_lillos', txt: 'Defiende la puerta del Lillo\'s', k: 1.6 }, { gang: 1, at: 'd_lillos', n: 6, txt: '¡Que no entre ni un Pelayero!' }] },
      { t: 'Jefe de seguridad', pay: 1600, night: true, cine: () => [orbitShot(DOORS_POS.lillos, 18, 6, 4, 4.8, 4, 'La Fabiola', 'Dicen que esta noche viene todo Pelayos. Si aguantas, el dueño te nombra jefe de seguridad.')], steps: [{ to: 'd_lillos', txt: 'Última noche en la puerta', k: 1.6 }, { gang: 1, at: 'd_lillos', n: 8, txt: '¡Avalancha de Pelayeros!' }, { wanted: 1, txt: 'Llega la Guardia Civil por el jaleo. Despístalos' }],
        end: { t: 'FINAL · JEFE DE SEGURIDAD', txt: '{n}, jefe de seguridad de toda la comarca. En el Lillo\'s no entra nadie sin tu permiso, ni siquiera Marcos Durante (que tampoco lo intenta).' } },
    ] },
  oficina: { n: 'Socio de La Oficina', d: 'Repartos «discretos» para El Oficinista. Pagan bien, pero la Guardia Civil vigila.', shift() { const d = Math.random() < .4 ? POI.pelayos : randDest(DOORS_POS.piso.x, DOORS_POS.piso.z, 250, 700, 'q_dest'); return { name: 'Turno: reparto de La Oficina', pay: 260, steps: [{ to: 'd_piso', txt: 'Recoge el paquete en La Oficina', k: 1.6 }, { to: d.id, txt: 'Entrega el paquete en ' + d.name + ' sin que te pillen', k: 1.3, heat: .45 }] }; },
    story: [
      { t: 'El primer encargo serio', pay: 700, cine: () => [faceShot(chr('oficinista'), 4, 'El Oficinista', '{n}, este paquete va a Pelayos y la Guardia Civil está avisada. Si llegas, subes de categoría.', .3, 2.6)], steps: [{ to: 'd_piso', txt: 'Recoge el paquete', k: 1.6 }, { to: 'pelayos', txt: 'Llévalo a Pelayos de la Presa', k: 1.3, heat: 1 }] },
      { t: 'Ajuste de cuentas', pay: 1200, cine: () => [faceShot(chr('oficinista'), 4, 'El Oficinista', 'Alguien de la Chopera se ha ido de la lengua. Ve y deja claro quién manda.', -.3, 2.4)], steps: [{ to: 'chopera', txt: 'Ve al Parque Chopera', k: 1.5 }, { gang: 1, at: 'chopera', n: 6, foe: 'Chivato', txt: 'Arregla el asunto' }] },
      { t: 'El trono de La Oficina', pay: 3000, cine: () => [faceShot(chr('oficinista'), 4.5, 'El Oficinista', 'Marcos Durante dice que va a quedarse con La Oficina. Lleva diciéndolo tres años. Hoy toca callarle.', .3, 2.6)], steps: [{ to: 'pelayos', txt: 'Ve a Pelayos a por Marcos Durante', k: 1.4 }, bossStep()],
        end: { t: 'FINAL · ', dyn: true } },
    ] },
};
function jobEnding(id) { if (id !== 'oficina') return JOBS[id].story[2].end; return (S.gang || 0) >= 60 ? { t: 'FINAL · CAPO DE LA SIERRA', txt: '{n}, el nuevo jefe de La Oficina. El Oficinista te trae el café y Marcos Durante te saluda de lejos.' } : { t: 'FINAL · RETIRADA A TIEMPO', txt: '{n} lo deja con el dinero justo para una casa en el Pantano. Nadie sabe muy bien de dónde salió. Mejor así.' }; }
function startShift() {
  const j = JOBS[S.job]; if (!j) return; if (S.mission) return hint('Termina primero lo que tienes entre manos', 2.5);
  const m = j.shift(); m.id = 'shift_' + S.job; m.shift = S.job; m.hidden = 1; closePhone(); S.frag = m.fragile || 0; S.prevSp = undefined; startMission(m);
}
function startJobStory() {
  const j = JOBS[S.job], lv = S.jobSt[S.job] || 0, st = j.story[lv]; if (!st || S.mission) return;
  if (st.prep) st.prep();
  const m = { id: 'job_' + S.job + lv, name: j.n + ' · ' + st.t, pay: st.pay, steps: st.steps, hidden: 1, jobStory: S.job, jobLv: lv, fragile: st.fragile, fragFrom: st.fragFrom, fragName: st.fragName };
  closePhone(); if (st.night && nightK < .6) { clockT = DAY_LEN * .9; updDayNight(0); }
  S.frag = m.fragile || 0; S.prevSp = undefined;
  banner(j.n.toUpperCase(), st.t, 2.4); setTimeout(() => playCine(st.cine(), () => startMission(m)), 800);
}
function jobDone(m) {
  if (m.shift) {
    S.jobLv[m.shift] = (S.jobLv[m.shift] || 0) + 1; if (S.djBonus) { S.money += S.djBonus; updMoney(); S.djBonus = 0; } save();
    const lv = S.jobSt[m.shift] || 0, need = (lv + 1) * 2; if (lv < 3 && S.jobLv[m.shift] >= need) setTimeout(() => hint('Curro: nueva misión de tu trabajo desbloqueada. Mírala en el móvil (app Curro)', 4), 3200);
  }
  if (m.jobStory) {
    const j = JOBS[m.jobStory], st = j.story[m.jobLv]; S.jobSt[m.jobStory] = m.jobLv + 1; if (st.after) st.after(); save();
    if (st.end) { const e = jobEnding(m.jobStory); S.endings[m.jobStory] = e.t; save(); setTimeout(() => playCine([orbitShot(POI.castillo, 150, 80, 2, 3.2, 6, null, e.txt.replace(/\{n\}/g, NM()))], () => banner(e.t, 'Final desbloqueado · ' + Object.keys(S.endings).length + ' de 8', 4)), 2600); }
  }
}
function jobReady() { const j = JOBS[S.job]; if (!j) return null; const lv = S.jobSt[S.job] || 0; if (lv >= 3) return null; return (S.jobLv[S.job] || 0) >= (lv + 1) * 2 ? j.story[lv] : null; }
function renderCurro() {
  const L = $('curroL'); L.innerHTML = '';
  const add = (html, fn) => { const b = document.createElement(fn ? 'button' : 'div'); b.className = fn ? 'sb' : 'jrow'; b.innerHTML = html; if (fn) b.onclick = fn; L.append(b); return b; };
  if (S.job) {
    const j = JOBS[S.job], lv = S.jobSt[S.job] || 0;
    add(`<b>${j.n}</b><br><small>${j.d}</small><br><small>Turnos hechos: ${S.jobLv[S.job] || 0} · Historia del curro: ${lv}/3${S.endings[S.job] ? ' · ✓ final conseguido' : ''}</small>`);
    add('Empezar turno', startShift);
    const st = jobReady(); if (st) add('★ Misión: ' + st.t, startJobStory); else if (lv < 3) add(`<small>Siguiente misión del curro: haz ${(lv + 1) * 2 - (S.jobLv[S.job] || 0)} turnos más</small>`);
  }
  add('<b>Cambiar de trabajo</b>');
  for (const id in JOBS) if (id !== S.job) add(JOBS[id].n, () => { S.job = id; save(); renderCurro(); hint('Nuevo curro: ' + JOBS[id].n, 2.5); });
}

// ---------- jefe: Marcos Durante ----------
const MARCOS_TALK = ['¡Ahora verás lo que es bueno!', 'Espera, espera, que me estoy calentando…', 'En Pelayos me tienen miedo, que lo sepas.', '¡Te voy a dar una que…! Bueno, ahora.', 'Yo hago pesas, eh. Muchas.', '¡Sujetadme, que lo mato! … ¿Nadie me sujeta?'];
function bossStep() {
  return { txt: 'Tumba a Marcos Durante (habla mucho, pega poco)', custom: {
    begin(st) { const c = chr('marcos'); const x = c ? c.x : PEL.x, z = c ? c.z : PEL.z; if (c) { c.hidden = true; c.g.visible = false; }
      const b = newPelayero(x, z, false); b.evt = true; b.st = 'fight'; b.hp = 420; b.boss = true; b.g.scale.set(1.35, 1.05, 1.35); foeLabel(b, 'Marcos Durante', '#ffd23f'); st.boss = b; st.talkT = 0; banner('MARCOS DURANTE', '«El terror de Pelayos» (según él)', 2.5); },
    upd(dt, st) { const b = st.boss; if (!b) return true; st.talkT -= dt; if (st.talkT <= 0 && b.st !== 'down') { st.talkT = mr(2.5, 4); b.cd = Math.max(b.cd, 1.8); hint('Marcos Durante: «' + pickM(MARCOS_TALK) + '»', 2.2); }
      if (b.st === 'down') { st.boss = null; marcosKO(b); return true; } return false; } } };
}
function marcosKO(b) {
  banner('¡MARCOS DURANTE, K.O.!', 'Lo sabrá toda la comarca', 3); gangAdd(8); S.fame += 300; daperezPost(3);
  setTimeout(() => hint('Marcos Durante: «Me he resbalado. La próxima no te salvas… la próxima»', 4), 2500);
  setTimeout(() => { const i = brawlers.indexOf(b); if (i >= 0) { scene.remove(b.g); brawlers.splice(i, 1); } const c = chr('marcos'); if (c) { c.hidden = false; c.g.visible = true; } }, 9000);
  const feed = $('feed'); feed.textContent = `Daperez: «MARCOS DURANTE DICE QUE SE RESBALÓ ${NM()} le ha dejado KO» · ${S.fame} seguidores`; feed.classList.add('on'); setTimeout(() => feed.classList.remove('on'), 5000);
}
const DUEL = { id: 'duelo_marcos', name: 'Duelo con Marcos Durante', pay: 300, hidden: 1, steps: [bossStep()] };

// ---------- amistades y colegas ----------
const FRIENDS = ['papi', 'fonsi', 'joni', 'buca', 'otmane', 'barrilete', 'calover', 'cacharra', 'arevalillo', 'alexis', 'mori', 'piolin', 'virao', 'topo', 'rocio'];
const SECRET = ['topo', 'rocio'];
const GIFTS = ['litrona', 'cerveza', 'cana', 'cubata', 'kebab', 'durum', 'churros', 'bocata', 'tabaco', 'burger'];
const lastTalk = {};
function fr(id) { return S.friends[id] || 0; }
function frLevel(id) { const p = fr(id); return p >= 6 ? 'Amigo íntimo' : p >= 3 ? 'Colega' : p >= 1 ? 'Conocido' : 'Desconocido'; }
function frAdd(id, n) { const before = frLevel(id); S.friends[id] = clamp(fr(id) + n, 0, 10); save(); const after = frLevel(id); const c = chr(id); if (after !== before && n > 0 && c) banner('AMISTAD', `${c.name}: ${after}${SECRET.includes(id) ? ' (en secreto)' : ''}`, 2.4); }
const allies = [];
function addAlly(c) {
  if (allies.find(a => a.c === c)) return; if (allies.length >= 2) return hint('Ya vas con dos colegas. Manda a uno a casa desde el móvil', 3);
  const L = c.look || ['#888', '#e0ac83', '#333', '#222']; const g = personMesh(L[0], L[1], L[2], L[3], c.opt || {});
  const nm = textSprite(c.name + ' ♥', .3, '#9eff9e', 'rgba(0,0,0,.6)'); nm.position.y = 2.15; g.add(nm);
  const a = { c, g, x: player.x + mr(-2, 2), z: player.z - 2, yaw: 0, ph: 0, cd: 0, punchT: 0, room: S.inside || null };
  collideCircle(a, .4, 0); c.hidden = true; c.g.visible = false; allies.push(a);
  hint(c.name + ': «¡Voy contigo!»', 2.2);
}
function dropAlly(a) { scene.remove(a.g); allies.splice(allies.indexOf(a), 1); a.c.hidden = false; a.c.g.visible = true; a.c.x = a.c.hx; a.c.z = a.c.hz; }
const ALLY_SHOUT = { papi: '¡Dale, dale!', fonsi: '¡TÚ, que nos pegan!', joni: '¡Esto lo subo!', buca: '¡A por ellos!', otmane: '¡Hermano, yo te cubro!', barrilete: '¡Que corra la cerveza… y las tortas!', cacharra: '¡Uy, uy, uy!', topo: 'Por San Martín… digo, ¡por ti!', virao: '¡Lo controlo, lo controlo!', piolin: '¡Bueno, bueno, eh, primo!' };
function enemiesNear(x, z, r) { let best = null, bd = r; for (const b of brawlers) { if (b.st === 'down' || (b.room || null) !== (S.inside || null)) continue; if (b.cop && !(b.st === 'fight' && S.wanted > 0)) continue; if (!(b.st === 'fight' || b.evt || b.mission)) continue; const d = Math.hypot(b.x - x, b.z - z); if (d < bd) { bd = d; best = b; } } return best; }
function updAllies(dt) {
  for (const a of allies) {
    if (player.car) { a.g.visible = false; a.x = player.x; a.z = player.z; a.inCar = true; continue; }
    if (a.inCar || (a.room || null) !== (S.inside || null)) { a.inCar = false; a.room = S.inside || null; a.x = player.x + mr(-1.5, 1.5); a.z = player.z + mr(-1.5, 1.5); collideCircle(a, .4, 0); }
    a.g.visible = true; a.cd -= dt; a.punchT -= dt;
    const foe = enemiesNear(player.x, player.z, 20);
    let tx, tz, sp = 0;
    if (foe) { tx = foe.x; tz = foe.z; const d = Math.hypot(tx - a.x, tz - a.z); if (d > 1.1) sp = d > 5 ? 5 : 3; else if (a.cd <= 0) { a.cd = mr(.7, 1.1); a.punchT = .3; hitPerson(foe, a.x, a.z, 16 * (fr(a.c.id) >= 6 ? 1.4 : 1)); if (Math.random() < .25) hint(a.c.name + ': «' + (ALLY_SHOUT[a.c.id] || '¡Toma!') + '»', 1.6); } }
    else { const ang = player.yaw + Math.PI + (allies.indexOf(a) ? .7 : -.7); tx = player.x + Math.sin(ang) * 2.2; tz = player.z + Math.cos(ang) * 2.2; const d = Math.hypot(tx - a.x, tz - a.z); if (d > 18) { a.x = tx; a.z = tz; } else if (d > .6) sp = d > 5 ? 6.5 : d > 2 ? 4 : 1.6; }
    if (sp > 0) { const yy = Math.atan2(tx - a.x, tz - a.z); a.yaw = a.yaw + wrapA(yy - a.yaw) * (1 - Math.exp(-10 * dt)); a.x += Math.sin(a.yaw) * sp * dt; a.z += Math.cos(a.yaw) * sp * dt; collideCircle(a, .4, 0); }
    else if (foe) a.yaw = Math.atan2(foe.x - a.x, foe.z - a.z);
    a.ph += sp * dt * 3; animWalk(a.g, a.ph, sp > 0 ? .55 : 0, a.punchT);
    a.g.position.set(a.x, bY(a) + .08, a.z); a.g.rotation.y = a.yaw;
  }
  // El Topo ayuda en secreto cuando te pegas en Pelayos
  if (fr('topo') >= 3 && !S.inside && Math.hypot(player.x - PEL.x, player.z - PEL.z) < 300) { const foe = enemiesNear(player.x, player.z, 15); const t = chr('topo'); if (foe && t && !allies.find(a => a.c === t) && allies.length < 2) { addAlly(t); allies[allies.length - 1].auto = true; hint('El Topo: «Shh, que no se enteren en Pelayos… ¡vamos!»', 3); } }
  for (const a of [...allies]) if (a.auto && !enemiesNear(player.x, player.z, 25) && (a.autoT = (a.autoT || 0) + dt) > 8) dropAlly(a);
}
function hookFriends() {
  for (const id of FRIENDS) {
    const c = chr(id); if (!c) continue; const old = c.extra;
    c.extra = cc => {
      const o = old ? old(cc) : []; const now = performance.now();
      if (!lastTalk[id] || now - lastTalk[id] > 240000) { lastTalk[id] = now; if (fr(id) < 3) frAdd(id, 1); }
      const g = GIFTS.find(k => S.inv[k]); if (g) o.push(['Invitarle (' + ITEMS[g].n + ')', () => { S.inv[g]--; if (!S.inv[g]) delete S.inv[g]; frAdd(id, 2); dlgText(cc.name, pickM(['¡Hombre, gracias! Esta no se me olvida.', 'Así da gusto. Cuando necesites algo, me llamas.', 'Tú sí que sabes, ' + NM() + '.'])); }]);
      if (fr(id) >= 3 && !allies.find(a => a.c === cc) && !cc.room) o.push(['¿Te vienes conmigo?', () => { closeDlg(); addAlly(cc); }]);
      return o;
    };
  }
}
function renderCole() {
  const L = $('coleL'); L.innerHTML = '';
  for (const a of allies) { const b = document.createElement('button'); b.className = 'sb'; b.textContent = 'Mandar a casa a ' + a.c.name; b.onclick = () => { dropAlly(a); renderCole(); }; L.append(b); }
  const known = FRIENDS.filter(id => fr(id) > 0 && chr(id)).sort((a, b) => fr(b) - fr(a));
  if (!known.length) { const d = document.createElement('div'); d.className = 'jrow'; d.textContent = 'Aún no tienes colegas. Habla con la gente e invítales a algo.'; L.append(d); }
  for (const id of known) {
    const c = chr(id), d = document.createElement('div'); d.className = 'jrow';
    d.innerHTML = `<b></b><br><small></small>`; d.querySelector('b').textContent = c.name + (SECRET.includes(id) ? ' (secreto)' : ''); d.querySelector('small').textContent = frLevel(id) + ' · ' + '♥'.repeat(Math.min(5, Math.ceil(fr(id) / 2))) + (SECRET.includes(id) ? ' · en secreto, que no se entere Pelayos' : '');
    L.append(d);
    if (fr(id) >= 3 && !allies.find(a => a.c === c) && !c.room) { const b = document.createElement('button'); b.className = 'sb'; b.textContent = 'Llamar a ' + c.name; b.onclick = () => { closePhone(); addAlly(c); }; L.append(b); }
  }
}

// ---------- Pelayos: Marcos Durante, El Topo, Rocío y el Bar La Presa ----------
function buildPelayos2() {
  const q = roadPointNear({ x: PEL.x + 8, z: PEL.z + 6 });
  addChar({ id: 'marcos', name: 'Marcos Durante', x: q.x, z: q.z, look: ['#2d3436', '#d9a77f', '#1e272e', '#d9a77f'],
    lines: ['Yo a San Martín lo conquisto en una tarde. Mañana. O pasado, que hoy tengo cosas.', 'Si quisiera, os barría a todos. Pero hoy no me apetece.', '¿Sabes quién soy yo? Marcos Durante. El que manda en Pelayos.', 'El otro día levanté 200 kilos. Bueno, casi. Bueno, 60.', 'Vosotros los de San Martín habláis mucho. Yo hablo más, pero porque puedo.'],
    extra: () => [['Retarle a pelear', () => { closeDlg(); if (S.mission) return hint('Termina antes lo que llevas', 2); startMission(DUEL); }], ['¿Qué tal por Pelayos?', () => dlgText('Marcos Durante', 'Aquí todo bajo control. Mi control. Total. Bueno, casi todo.')]] });
  const m = chr('marcos'); m.g.scale.set(1.32, 1.04, 1.32); m.label.position.y = 2.25;
  const t = roadPointNear({ x: PEL.x - 30, z: PEL.z + 20 });
  addChar({ id: 'topo', name: 'El Topo', x: t.x, z: t.z, look: ['#7d3c98', '#e0ac83', '#1b2631', '#111'], opt: { cap: '#f4d03f' },
    lines: ['Shh… no digas que hablas conmigo, que soy de Pelayos.', 'Entre tú y yo: Marcos Durante no ha ganado una pelea en su vida.', 'Yo en el fondo soy de San Martín. Pero no se lo digas a nadie.', 'Si algún día te pegas aquí, a lo mejor aparezco. A lo mejor.'],
    extra: () => fr('topo') >= 3 ? [['¿Algún chivatazo?', () => dlgText('El Topo', pickM(['Marcos esconde el dinero de las fiestas en el bar de Rocío. O eso dice él.', 'Los Pelayeros van al Lillo\'s los sábados. Llévate colegas.', 'Si te persigue la Guardia Civil, métete en el Bar La Presa y dile a Rocío que vas de mi parte.']))]] : [] });
  // Bar La Presa
  const R2 = roomShell('presa', 10, 10, 8, '#c8b08a', '#6b4f35', '#efe2c8'); { const G = R2.G, ox = R2.ox, oz = R2.oz, y = IY;
    G.box(ox - 2, y, oz - 2.8, 2.6, 1.05, .4, 1, 0, col('#4a2f1f'), col('#7a5232'));
    shelf(G, ox - 2, oz - 3.75, 0, 2.6, 1.6, .2, 3, ['#2e7d32', '#c0392b', '#f1c40f', '#ddd', '#5d4037'], '#3b2a1f');
    for (let i = 0; i < 5; i++) stool(G, ox - 4 + i * 1, oz - 2, '#6c3483');
    tableSet(G, ox + 2.5, oz + 1, '#c9b38a', '#7b5534', 4); tableSet(G, ox - 2, oz + 2, '#c9b38a', '#7b5534', 4);
    G.box(ox + 4.6, y, oz - 2.6, .3, 1.7, .3, 1, 0, col('#2c2c54'));
    finishRoom(R2); glow(ox, y + 3.38, oz, 2.4, .3);
    wallSign('BAR LA PRESA\nPELAYOS', ox + 2.2, y + 2.4, oz - 3.97, 0, 1.8, .8, '#f4d03f', '#4a235a');
    wallSign('Aquí no se habla\nde San Martín', ox - 4.97, y + 1.9, oz + 1, Math.PI / 2, 1.5, .6, '#fff', '#6c3483');
  }
  ROOM_NAMES.presa = 'Bar La Presa · Pelayos';
  addChar({ id: 'rocio', name: 'Rocío', room: 'presa', x: R2.ox - 2, z: R2.oz - 3.3, look: ['#e84393', '#f5d6bc', '#2c3e50', '#5a3a22'],
    lines: ['Bienvenido al Bar La Presa. Tú no eres de aquí, ¿verdad? Tranquilo, no diré nada.', 'Marcos viene todas las tardes a contar sus batallas. Ninguna es verdad.', 'A mí los de San Martín me caéis mejor. Pero eso queda entre nosotros.'],
    extra: () => { const o = [['Tomar algo', () => { closeDlg(); openShop('cueva'); }]]; if (fr('rocio') >= 3 && S.wanted > 0 && S.wanted <= 3) o.push(['Escóndeme, que me buscan', () => { setWanted(0); dlgText('Rocío', 'Al almacén, rápido. … Ya se han ido. Me debes una.'); }]); return o; } });
  const pats = []; for (const [xx, zz] of [[2.5, .2], [3.3, 1.6], [-2.5, 1.2], [-1.2, 2.6]]) pats.push(roomNPC('presa', R2.ox + xx, R2.oz + zz, mr(0, 6.28), [pickM(['#6c3483', '#f4d03f', '#7d3c98']), pickM(SKINS), '#1b2631', '#111'], null));
  const boss = roomNPC('presa', R2.ox + 1.6, R2.oz - .8, Math.PI, ['#7d3c98', '#c68a5e', '#1b2631', '#111'], 'Pelayero de la barra');
  boss.talk = () => openDlg({ name: 'Pelayero de la barra', text: pickM(['¿Y tú qué miras? ¿Eres de San Martín o qué?', 'Aquí cuando viene Marcos todos nos callamos. Bueno, él no.', 'Como seas de San Martín, sales rodando.']), opts: [['Liarla', () => { closeDlg(); for (const p of [...pats, boss]) p.g.visible = false; const f = spawnFoes(R2.ox, R2.oz, 5, 'Pelayero', 'presa', 3); evt.barFoes = f; banner('¡SE LÍA EN EL BAR LA PRESA!', '', 2); frAdd('rocio', -2); }], ['Nada, nada', closeDlg]] });
  evt.barNPC = [...pats, boss];
  const pw = new THREE.Group(); const dp = roadPointNear({ x: PEL.x - 12, z: PEL.z - 10 }); DOORS_POS.presa = dp;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.9, .07, 6, 24), new THREE.MeshBasicMaterial({ color: 0x5ec8ff })); ring.rotation.x = Math.PI / 2; ring.position.y = .1; pw.add(ring);
  const sp = textSprite('BAR LA PRESA', .75, '#fff', 'rgba(108,52,131,.9)'); sp.position.y = 2.6; pw.add(sp); pw.position.set(dp.x, hgt(dp.x, dp.z), dp.z); scene.add(pw);
  DOORS.push({ id: 'presa', x: dp.x, z: dp.z, r: 2.2, label: 'Entrar al Bar La Presa', short: 'ENTRAR', act: () => { if (S.wanted > 0 && fr('rocio') >= 3) { const w = S.wanted; S.wanted = 0; enterRoom('presa'); S.wanted = w; } else enterRoom('presa'); } });
  POI.d_presa = { id: 'd_presa', name: 'Bar La Presa', x: dp.x, z: dp.z, kind: 'shop', rp: dp };
  // pintadas para la secundaria de Fonsi
  [[40, -30], [-60, 40], [70, 55]].forEach(([dx, dz], i) => { const p = roadPointNear({ x: PEL.x + dx, z: PEL.z + dz }); POI['q_pin' + i] = { id: 'q_pin' + i, name: 'Pared de Pelayos', x: p.x, z: p.z, kind: 'q', rp: p }; });
  // San Martín se ríe de Marcos Durante
  const meme = { daperez: 'Marcos Durante ha dicho otra vez que viene a conquistar San Martín. Van 47 veces', papi: 'Marcos Durante dice que es el más fuerte de Pelayos. Jajajaja', fonsi: '¡TÚ! ¿Sabes lo último de Marcos Durante? Que dice que levanta 200 kilos. Papi está to\' quedao.', gorito: 'Marcos Durante dice que liga más que yo. Eso no se lo cree ni él.', cacharra: 'Marcos Durante me debe 20 euros desde 2019. Habla mucho, paga poco.', joni: 'Lo de Marcos Durante es un meme, tío. Lo pongo en directo y se parten.' };
  for (const id in meme) { const c = chr(id); if (c && c.lines) c.lines.push(meme[id]); if (c && c.nightLines) c.nightLines.push(meme[id]); }
  for (const [id, l] of [['papi', '¡{n}! Mira quién viene por ahí'], ['lola', '{n}, hijo, ¿tú no habrás visto a los Wisimis?'], ['gorito', '{n}, ¿tú cómo ligas? Dímelo, que yo me sé todas las calles pero ninguna mujer.']]) { const c = chr(id); if (c) c.lines.push(l); }
}
for (const m of [
  { id: 'pintadas', giver: 'fonsi', name: 'Pintadas en Pelayos', pay: 350, offer: '¡TÚ! Los de Pelayos nos pintaron el castillo. Toca devolvérsela: tres pintadas de «SAN MARTÍN MANDA» en Pelayos. Papi está to\' quedao solo de pensarlo.', steps: [{ to: 'q_pin0', txt: 'Haz la primera pintada en Pelayos', k: 1.8, done: 'Pintada: SAN MARTÍN MANDA' }, { to: 'q_pin1', txt: 'Segunda pintada', k: 1.4, done: 'Pintada: SAN MARTÍN MANDA (y una caca dibujada)' }, { to: 'q_pin2', txt: 'Tercera pintada, la más grande', k: 1.4, heat: .6 }], after: () => { gangAdd(4); S.fame += 150; } },
]) { m.side = true; m.hidden = 1; MISSIONS.push(m); }

// ---------- eventos sorpresa ----------
const evt = { cur: null, t: 0, next: 90, list: [], barFoes: [], lillo: null };
const EVENTS = {
  partido: { n: '¡Partido en el campo de fútbol!', sub: 'Locales contra Pelayos. Si metes gol, 50 € por gol', day: true, at: () => POI.deportes },
  toro: { n: '¡Se ha escapado un toro!', sub: 'Corre por la La Marquesina. Aguanta cerca 20 segundos sin que te pille', day: true, at: () => POI.corredera },
  verbena: { n: '¡Verbena en la Plaza Real!', sub: 'Música, baile y DJ hasta tarde', night: true, at: () => ({ x: (POI.ayto.x + POI.iglesia.x) / 2, z: (POI.ayto.z + POI.iglesia.z) / 2 }) },
  visita: { n: '¡Los Pelayeros están en La Marquesina!', sub: 'Han venido a buscar bronca. Échalos del pueblo', at: () => POI.corredera },
  carrera: { n: 'Carrera ilegal en la Avenida de Madrid', sub: 'Llega a la Ermita de la Sangre antes que Furti', day: true, at: () => DOORS_POS.dealer },
};
function startEvent(k) {
  const E = EVENTS[k]; if (!E) return; const p = E.at();
  evt.cur = { k, E, x: p.x, z: p.z, t: k === 'partido' ? 180 : k === 'verbena' ? 200 : 150, obj: [] };
  banner(E.n, E.sub, 3.5); uiSnd('notif');
  const feed = $('feed'); feed.textContent = 'Daperez: «' + E.n + ' Corred, que lo emito en Pinchegram»'; feed.classList.add('on'); setTimeout(() => feed.classList.remove('on'), 4500);
  (EV_START[k] || (() => { }))(evt.cur);
}
function endEvent(msg) { const c = evt.cur; if (!c) return; (EV_END[c.k] || (() => { }))(c); for (const o of c.obj) scene.remove(o); evt.cur = null; evt.next = mr(130, 230); if (msg) hint(msg, 3); }
const EV_START = {
  partido(c) {
    const F = ball.F; ball.x = F.x; ball.z = F.z; ball.vx = ball.vz = 0; c.score = [0, 0]; c.pl = [];
    for (let team = 0; team < 2; team++) for (let i = 0; i < 6; i++) {
      const g = personMesh(team ? '#7d3c98' : '#2980b9', pickM(SKINS), team ? '#f4d03f' : '#ecf0f1', pickM(['#111', '#2b1d14', '#5a3a22']));
      const keeper = i === 0, side = team ? 1 : -1; const hx = F.x + side * (keeper ? F.hw - 1.5 : mr(8, F.hw - 10)), hz = F.z + (keeper ? 0 : mr(-F.hd + 5, F.hd - 5));
      c.pl.push({ g, team, keeper, x: hx, z: hz, hx, hz, yaw: 0, ph: 0, cd: 0 }); c.obj.push(g);
    }
    c.ref = personMesh('#111', '#e0ac83', '#111', '#555'); c.obj.push(c.ref); c.rx = F.x; c.rz = F.z;
  },
  toro(c) {
    const g = new THREE.Group(); g.add(new THREE.Mesh(merge([[BOX, M4(0, 1, 0, 0, 0, 0, .8, .9, 2.1), col('#151515')], [BOX, M4(0, 1.2, 1.25, 0, 0, 0, .55, .55, .6), col('#1d1d1d')], [BOX, M4(.35, 1.55, 1.35, 0, 0, .6, .08, .45, .08), col('#e8dcc4')], [BOX, M4(-.35, 1.55, 1.35, 0, 0, -.6, .08, .45, .08), col('#e8dcc4')], [BOX, M4(.3, .3, .8, 0, 0, 0, .15, .6, .15), col('#111')], [BOX, M4(-.3, .3, .8, 0, 0, 0, .15, .6, .15), col('#111')], [BOX, M4(.3, .3, -.8, 0, 0, 0, .15, .6, .15), col('#111')], [BOX, M4(-.3, .3, -.8, 0, 0, 0, .15, .6, .15), col('#111')]]), matV));
    g.children[0].castShadow = true; scene.add(g); c.obj.push(g); c.bull = { g, x: c.x, z: c.z, yaw: 0, st: 'walk', tm: 2, vx: 0, vz: 0 }; c.near = 0;
  },
  verbena(c) {
    const G = new GB(), y = hgt(c.x, c.z), sx = c.x + 12, sz = c.z - 4;
    G.box(sx, y, sz, 4, 1, 2.5, 1, 0, col('#333'), col('#555')); for (const e of [-3.8, 3.8]) G.box(sx + e, y + 1, sz - 2.3, .1, 3, .1, 1, 0, col('#222')); G.box(sx, y + 4, sz - 2.3, 3.9, .15, .15, 1, 0, col('#222'));
    G.box(sx, y + 1, sz - .5, 1, .9, .4, 1, 0, col('#111')); for (const e of [-3.2, 3.2]) G.box(sx + e, y + 1, sz - 1.5, .5, 1.6, .5, 1, 0, col('#0d0d0d'));
    const m = G.mesh(matV); scene.add(m); c.obj.push(m);
    c.lights = []; for (let i = 0; i < 6; i++) { const mm = new THREE.MeshBasicMaterial({ color: 0xff00aa }); const b = new THREE.Mesh(new THREE.BoxGeometry(.25, .25, .25), mm); b.position.set(sx - 3 + i * 1.2, y + 3.85, sz - 2.3); scene.add(b); c.obj.push(b); c.lights.push(mm); }
    c.dj = personMesh('#111', '#c68a5e', '#111', '#111'); c.dj.position.set(sx, y + 1, sz - 1); c.obj.push(c.dj);
    c.dancers = []; for (let i = 0; i < 14; i++) { const g = personMesh(pickM(SHIRTS), pickM(SKINS), pickM(PANTS), pickM(['#111', '#2b1d14', '#a67c52'])); const x = sx + mr(-6, 6), z = sz + mr(3, 10); g.position.set(x, hgt(x, z) + .08, z); g.rotation.y = Math.PI + mr(-.5, .5); c.dancers.push({ g, ph: mr(0, 6) }); c.obj.push(g); }
    const lb = textSprite('VERBENA', .9, '#fff', 'rgba(232,67,147,.9)'); lb.position.set(sx, y + 5, sz - 2.3); scene.add(lb); c.obj.push(lb);
    c.booth = { x: sx + 1.5, z: sz + 1.2 };
    DOORS.push(c.door = { id: 'verbena', x: c.booth.x, z: c.booth.z, r: 2, get label() { return S.job === 'dj' ? 'Pinchar en la verbena' : 'Pedirle una canción al DJ'; }, short: 'DJ', act: () => { if (S.job === 'dj' && !c.played) { c.played = true; startDJ(10, 1.2, h => { const p = h * 15; S.money += p; updMoney(); save(); banner('¡LA PLAZA ARDE!', '+' + p + ' €', 2.5); gangAdd(-2); }); } else { songMueve(); hint('El DJ pone «Mueve ese mmmm» y la plaza se viene arriba', 3); } } });
  },
  visita(c) { c.foes = spawnFoes(c.x, c.z, 5, 'Pelayero', null, 10); for (const b of c.foes) b.st = 'idle'; },
  carrera(c) { c.started = false; },
};
const EV_END = {
  partido(c) { ball.x = ball.F.x; ball.z = ball.F.z; ball.vx = ball.vz = 0; banner('FINAL DEL PARTIDO', `Locales ${c.score[0]} - ${c.score[1]} Pelayos`, 3); },
  verbena(c) { if (c.door) DOORS.splice(DOORS.indexOf(c.door), 1); stopMusic(); },
  visita(c) { clearEvtFoes(c.foes); },
};
function evGoal(side) {
  const c = evt.cur; if (!c || c.k !== 'partido') return false;
  const team = side > 0 ? 0 : 1; c.score[team]++;
  banner(team === 0 ? '¡GOL DE SAN MARTÍN!' : 'Gol de Pelayos…', `Locales ${c.score[0]} - ${c.score[1]} Pelayos`, 2.5);
  if (ball.lastK === 'player') { S.money += side > 0 ? 50 : 0; updMoney(); save(); if (side > 0) hint('¡Golazo tuyo! +50 €. Te quieren fichar', 3); else hint('Gol en propia… La grada te pita', 3); }
  return true;
}
function updEvents(dt) {
  if (!running || cine) return;
  if (!evt.cur) {
    if (S.mission || S.inside) return; evt.next -= dt;
    if (evt.next <= 0) { const night = nightK > .6; const opts = Object.keys(EVENTS).filter(k => (!EVENTS[k].day || !night) && (!EVENTS[k].night || night)); startEvent(pickM(opts)); }
    return;
  }
  const c = evt.cur; c.t -= dt; if (c.t <= 0) return endEvent();
  const T = performance.now() / 1000;
  if (c.k === 'partido') {
    const F = ball.F; if (Math.hypot(player.x - ball.x, player.z - ball.z) < 1.2 && !player.car) ball.lastK = 'player';
    for (const p of c.pl) {
      p.cd -= dt; let tx = p.hx, tz = p.hz, sp = 2.5;
      const goalX = F.x + (p.team ? -1 : 1) * F.hw;
      const mates = c.pl.filter(q => q.team === p.team && !q.keeper); const closest = mates.reduce((a, q) => Math.hypot(q.x - ball.x, q.z - ball.z) < Math.hypot(a.x - ball.x, a.z - ball.z) ? q : a, mates[0]);
      if (p.keeper) { tx = p.hx; tz = clamp(ball.z, F.z - 3.2, F.z + 3.2); sp = 3.5; if (Math.hypot(ball.x - p.x, ball.z - p.z) < 6) { tx = ball.x; tz = ball.z; } }
      else if (p === closest || Math.hypot(ball.x - p.x, ball.z - p.z) < 5) { tx = ball.x - Math.sign(goalX - ball.x) * .5; tz = ball.z; sp = 4.8; }
      else { tx = p.hx * .6 + (ball.x) * .4; tz = p.hz * .7 + ball.z * .3; sp = 3; }
      const d = Math.hypot(tx - p.x, tz - p.z);
      if (d > .3) { const a = Math.atan2(tx - p.x, tz - p.z); p.yaw = p.yaw + wrapA(a - p.yaw) * (1 - Math.exp(-8 * dt)); const s = Math.min(sp, d * 3); p.x += Math.sin(p.yaw) * s * dt; p.z += Math.cos(p.yaw) * s * dt; p.ph += s * dt * 3; }
      if (Math.hypot(ball.x - p.x, ball.z - p.z) < .95 && p.cd <= 0 && ball.reset <= 0) {
        p.cd = .7; const gx = p.keeper ? F.x + (p.team ? -1 : 1) * 20 : goalX, gz = F.z + mr(-3.2, 3.2), a = Math.atan2(gx - ball.x, gz - ball.z), pw = Math.hypot(gx - ball.x, gz - ball.z) < 22 ? mr(13, 18) : mr(7, 11);
        ball.vx = Math.sin(a) * pw; ball.vz = Math.cos(a) * pw; ball.vy = mr(1, 3.5); ball.lastK = 'ai'; beep(140, .05, 'sine', .15);
      }
      animWalk(p.g, p.ph, d > .3 ? .55 : 0); p.g.position.set(p.x, hgt(p.x, p.z) + .08, p.z); p.g.rotation.y = p.yaw;
    }
    c.rx = lerp(c.rx, ball.x - 6, dt * .8); c.rz = lerp(c.rz, ball.z + 4, dt * .8); c.ref.position.set(c.rx, hgt(c.rx, c.rz) + .08, c.rz); c.ref.rotation.y = Math.atan2(ball.x - c.rx, ball.z - c.rz);
  }
  if (c.k === 'toro') {
    const b = c.bull, dP = Math.hypot(player.x - b.x, player.z - b.z), onFoot = !player.car;
    b.tm -= dt;
    if (b.st === 'walk') { if (b.tm <= 0 || Math.hypot(b.x - c.x, b.z - c.z) > 38) { b.tm = mr(1.5, 3); b.yaw = Math.atan2(c.x - b.x + mr(-15, 15), c.z - b.z + mr(-15, 15)); } b.x += Math.sin(b.yaw) * 1.6 * dt; b.z += Math.cos(b.yaw) * 1.6 * dt; if (dP < 20 && onFoot) { b.st = 'aim'; b.tm = .8; hint('¡El toro te ha visto!', 1.2); } }
    else if (b.st === 'aim') { b.yaw = b.yaw + wrapA(Math.atan2(player.x - b.x, player.z - b.z) - b.yaw) * (1 - Math.exp(-6 * dt)); if (b.tm <= 0) { b.st = 'charge'; b.tm = 2.2; beep(80, .3, 'sawtooth', .2); } }
    else if (b.st === 'charge') { b.x += Math.sin(b.yaw) * 10 * dt; b.z += Math.cos(b.yaw) * 10 * dt; if (b.tm <= 0) { b.st = 'walk'; b.tm = 2; } }
    collideCircle(b, .9, 0);
    if (b.st === 'charge') {
      if (onFoot && dP < 1.7 && player.hitCd <= 0) { S.hp -= 24; player.hitCd = 1.2; player.x += Math.sin(b.yaw) * 3; player.z += Math.cos(b.yaw) * 3; camShake = .9; sfxHit(); hint('¡Te ha pillado el toro!', 2); c.near = Math.max(0, c.near - 6); b.st = 'walk'; b.tm = 2; }
      for (const p of peds) if (p.st !== 'down' && Math.hypot(p.x - b.x, p.z - b.z) < 1.5) knock(p, { vx: Math.sin(b.yaw) * 8, vz: Math.cos(b.yaw) * 8 }, 8);
    }
    if (onFoot && dP < 14) { c.near += dt; if (c.near >= 20 && !c.won) { c.won = true; S.money += 250; S.fame += 100; updMoney(); save(); gangAdd(2); banner('¡RECORTADOR DE SAN MARTÍN!', '+250 € · Te aplaude toda La Marquesina', 3); setTimeout(() => endEvent('Los mozos se llevan el toro a la plaza'), 3500); } }
    b.g.position.set(b.x, hgt(b.x, b.z), b.z); b.g.rotation.y = b.yaw; b.g.rotation.z = b.st === 'charge' ? Math.sin(T * 18) * .05 : 0;
    const box = $('mis'); if (!S.mission) box.innerHTML = `<div class="st">El toro suelto</div><div class="o">Aguanta cerca: ${Math.min(20, Math.floor(c.near))}/20 s · ${Math.ceil(c.t)} s</div>`;
  }
  if (c.k === 'verbena') {
    c.lights.forEach((m, i) => m.color.setHSL((T * .4 + i * .17) % 1, 1, Math.floor(T * 4.2 + i) % 2 ? .6 : .25));
    for (const d of c.dancers) { d.ph += dt * 8; const [a1, a2] = d.g.userData.arms; a1.rotation.x = -1.5 - Math.sin(d.ph) * .8; a2.rotation.x = -1.5 + Math.sin(d.ph) * .8; }
    const [a1] = c.dj.userData.arms; a1.rotation.x = -1.2 + Math.sin(T * 8) * .3;
    const near = Math.hypot(player.x - c.x, player.z - c.z) < 45 && !S.inside; if (near && !musicT) startMusic(); if (!near && musicT && !S.inside && !mini) stopMusic();
  }
  if (c.k === 'visita') { const up = c.foes.filter(b => b.st !== 'down').length; if (!S.mission) $('mis').innerHTML = `<div class="st">Los Pelayeros en La Marquesina</div><div class="o">Quedan en pie: ${up}</div>`; if (!up) { S.money += 150; updMoney(); gangAdd(2); banner('¡FUERA DE SAN MARTÍN!', '+150 € · los vecinos te invitan a una caña', 3); endEvent(); } }
  if (c.k === 'carrera') {
    if (!c.started && !S.mission && Math.hypot(player.x - c.x, player.z - c.z) < 8) { c.started = true; startMission(MISSIONS.find(m => m.id === 'furti')); endEvent(); }
    else if (!S.mission) $('mis').innerHTML = `<div class="st">Carrera ilegal</div><div class="o">Ve a Talleres Pasa y Monta · ${Math.ceil(c.t)} s</div>`;
  }
}
// ---------- macropeleas y redadas en el Lillo's ----------
function updLillos(dt) {
  if (S.inside !== 'lillos') { evt.lillo = null; return; }
  if (!evt.lillo) evt.lillo = { t: mr(18, 45), done: false, foes: [], cops: [] };
  const L = evt.lillo; const R = ROOMS.lillos;
  if (!L.done && nightK > .5 && !S.mission) { L.t -= dt; if (L.t <= 0) { L.done = true; if (Math.random() < .5) {
      L.foes = spawnFoes(R.ox + 1, R.oz, 7, pickM(['Pelayero', 'Borracho']), 'lillos', 4); for (const b of L.foes) b.hp = 45; banner('¡MACROPELEA EN EL LILLO\'S!', 'Vuelan los taburetes', 2.6); camShake = .5;
    } else { L.raid = true; banner('¡REDADA DE LA GUARDIA CIVIL!', 'Que nadie se mueva', 2.6); for (let i = 0; i < 3; i++) { const b = newCop(R.ox - 2 + i * 2, R.oz + R.d / 2 - 2, true); b.room = 'lillos'; b.st = 'check'; b.evt = true; b.yaw = Math.PI; L.cops.push(b); }
      setTimeout(raidDlg, 1600); } } }
  if (L.foes.length && !L.foes.some(b => b.st !== 'down') && !L.paid) { L.paid = true; S.money += 80; updMoney(); gangAdd(2); hint('El dueño del Lillo\'s te invita: +80 € y copas gratis esta noche', 3.5); }
}
function raidDlg() {
  const drugs = Object.keys(S.inv).filter(k => ITEMS[k].k === 'droga'), arms = ['pistola', 'taser', 'porra'].filter(w => S.weap[w]);
  const L = evt.lillo; const leave = () => { setTimeout(() => { clearEvtFoes(L.cops); hint('La Guardia Civil se va. Sigue la fiesta', 2.5); }, 6000); };
  if (!drugs.length && !arms.length) { openDlg({ name: 'Guardia Civil', text: 'Documentación. … Todo en orden. Siga bailando, ' + NM() + '.', opts: [['Gracias, agente', () => { closeDlg(); leave(); }]] }); return; }
  openDlg({ name: 'Guardia Civil', text: 'Control de la Guardia Civil. Vacíe los bolsillos, que le vamos a registrar.', opts: [
    ['Dejar que me registren', () => { for (const k of drugs) delete S.inv[k]; for (const w of arms) S.weap[w] = false; if (arms.includes(S.eq)) equip('puno'); S.money = Math.max(0, S.money - 150); updMoney(); save(); dlgPlain('Guardia Civil', 'Requisado todo y 150 € de multa. Y no le quiero volver a ver por aquí.'); leave(); }],
    ['Tirarlo todo al baño', () => { if (Math.random() < .55) { for (const k of drugs) delete S.inv[k]; save(); dlgPlain('Guardia Civil', '… Pues está limpio. Qué raro. Siga, siga.'); leave(); } else { closeDlg(); for (const b of L.cops) b.st = 'fight'; setWanted(2); hint('¡Te han visto ir al baño! Se lía', 2.5); } }],
    ['Salir corriendo', () => { closeDlg(); exitRoom(); clearEvtFoes(L.cops); setWanted(2); hint('¡Escapas por la puerta de atrás!', 2.5); }]] });
}
function updBarFight() { if (evt.barFoes.length && !evt.barFoes.some(b => b.st !== 'down')) { clearEvtFoes(evt.barFoes); gangAdd(3); hint('Has dejado el Bar La Presa como un solar. En Pelayos se hablará de esto', 3.5); setTimeout(() => { for (const p of evt.barNPC) p.g.visible = true; }, 60000); } }

// ---------- arranque y bucle ----------
function buildBlock6() { buildPelayos2(); hookFriends(); }
function updBlock6(dt) { updMini(dt); updAllies(dt); updEvents(dt); updLillos(dt); updBarFight(); }

try { $('pname').value = S.name || ''; } catch (e) { }
function roadHitEx(x, z, margin, except) { let hit = false; segGrid.each(x - 16, z - 16, x + 16, z + 16, s => { if (hit || s === except) return; const px = x - s.ax, pz = z - s.az, t = clamp(px * s.dx + pz * s.dz, 0, s.len); if (Math.hypot(px - s.dx * t, pz - s.dz * t) < s.w / 2 + margin) hit = true; }); return hit; }
// final de la historia principal según tu nivel de gánster
{ const o6 = STORY[5].outro; STORY[5].outro = () => { const a = o6(); const last = a.pop(); const gv = S.gang || 0;
  const e = gv >= 85 ? { t: 'FINAL · CAPO DE SAN MARTÍN', txt: 'San Martín te teme y te respeta. Hasta Marcos Durante baja la voz cuando pasa {n}.' } : gv < 15 ? { t: 'FINAL · EL BUEN CHAVAL', txt: 'El pueblo entero quiere a {n}. La Lola dice que eres su tercer Wisimi.' } : { t: 'FINAL · UNO MÁS DEL PUEBLO', txt: '{n} se queda en San Martín: ni santo ni capo. Lo justo para que en el Lillo\'s te pongan la primera sin pedirla.' };
  a.push(orbitShot(POI.iglesia, 70, 35, 1, 1.6, 5, e.t, e.txt, () => { S.endings.main = e.t; save(); })); a.push(last); return a; }; }
// =====================================================================
//  BLOQUE 7 · Más emoción: daños y explosiones, marcas de frenada,
//  «por los pelos», radio, lluvia y niebla, controles de carretera y
//  helicóptero, cámara lenta, salud que se recupera y ladrones
// =====================================================================
let slowT = 0;
function slowMo(t = 1.2) { slowT = Math.max(slowT, t); }
// ---------- partículas ----------
const parts = [];
const sparkMat = new THREE.SpriteMaterial({ color: 0xffd27a, transparent: true, depthWrite: false, map: smokeMat.map, blending: THREE.AdditiveBlending });
const fireMat = new THREE.SpriteMaterial({ color: 0xff7a1a, transparent: true, depthWrite: false, map: smokeMat.map, blending: THREE.AdditiveBlending });
function puff(mat, x, y, z, n, o) {
  for (let i = 0; i < n; i++) {
    if (parts.length > 260) { const p = parts.shift(); scene.remove(p.s); }
    const s = new THREE.Sprite(mat.clone()); const sz = mr(o.s0 || .4, o.s1 || .9); s.scale.set(sz, sz, 1); s.position.set(x + mr(-.3, .3), y, z + mr(-.3, .3)); scene.add(s);
    parts.push({ s, vx: mr(-1, 1) * (o.spread || 1) + (o.vx || 0), vy: mr(o.vy0 ?? .5, o.vy1 ?? 2), vz: mr(-1, 1) * (o.spread || 1) + (o.vz || 0), t: o.life || 1, life: o.life || 1, grow: o.grow ?? 1.2, g: o.g ?? 0 });
  }
}
function updParts(dt) {
  for (const p of [...parts]) {
    p.t -= dt; if (p.t <= 0) { scene.remove(p.s); parts.splice(parts.indexOf(p), 1); continue; }
    p.vy -= p.g * dt; p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt;
    const k = p.t / p.life; p.s.material.opacity = k * .8; const sc = p.s.scale.x * (1 + p.grow * dt); p.s.scale.set(sc, sc, 1);
  }
}
// ---------- daños del coche y explosiones ----------
function carEffects(dt) {
  for (const c of cars) {
    if (Math.abs(c.x - player.x) > 120 || Math.abs(c.z - player.z) > 120 || !c.mesh.visible) continue;
    const y = c.mesh.position.y, f0 = Math.sin(c.yaw), f1 = Math.cos(c.yaw), hx = c.x + f0 * 1.6, hz = c.z + f1 * 1.6;
    if (c.burnt) { if (Math.random() < dt * 3) puff(smokeMat, c.x, y + 1.2, c.z, 1, { s0: .8, s1: 1.5, vy0: 1, vy1: 2.5, life: 2.2, grow: .8 }); continue; }
    if (c.hp < 45 && Math.random() < dt * (c.hp < 20 ? 14 : 5)) puff(smokeMat, hx, y + .9, hz, 1, { s0: .4, s1: .8, vy0: .8, vy1: 2, life: 1.4, spread: .4 });
    if (c.hp < 18 && Math.random() < dt * 10) puff(fireMat, hx, y + .8, hz, 1, { s0: .3, s1: .7, vy0: 1, vy1: 2.2, life: .5, spread: .3 });
    if (c.hp <= 0 && !c.boomT) { c.boomT = 4; if (c === player.car) hint('¡El coche está ardiendo! ¡Sal antes de que explote!', 3); }
    if (c.boomT) { c.boomT -= dt; if (c.boomT <= 0) explodeCar(c); }
  }
}
function explodeCar(c) {
  c.burnt = true; c.hp = 0; c.dead = true; c.noSteal = true; c.mode = 'parked'; c.vx = c.vz = 0;
  c.mesh.geometry = carGeo2('#1c1c1c', 'civil'); c.mesh.material = c.bike ? matV : matCar; c.real = null; // chasis quemado de colores, sin textura
  if (c.lA && c.real) { c.lA.visible = c.lB.visible = false; }
  const y = c.mesh.position.y; puff(fireMat, c.x, y + 1, c.z, 26, { s0: 1, s1: 2.4, vy0: 1, vy1: 6, life: .9, spread: 5, grow: 1.6 }); puff(smokeMat, c.x, y + 1.5, c.z, 14, { s0: 1.5, s1: 3, vy0: 1, vy1: 4, life: 3, spread: 2 });
  if (AC && S.snd) { const b = AC.createBuffer(1, AC.sampleRate * .9, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (AC.sampleRate * .25)); const s = AC.createBufferSource(); s.buffer = b; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; const g = AC.createGain(); g.gain.value = 1.1; s.connect(lp); lp.connect(g); g.connect(master); s.start(); }
  const dP = Math.hypot(player.x - c.x, player.z - c.z); camShake = Math.max(camShake, clamp(1.4 - dP / 40, 0, 1.2));
  if (player.car === c) { enterExit(); S.hp -= 45; }
  else if (!player.car && dP < 7) { S.hp -= (7 - dP) * 9; player.x += (player.x - c.x) / (dP || 1) * 3; player.z += (player.z - c.z) / (dP || 1) * 3; }
  for (const p of peds) { const d = Math.hypot(p.x - c.x, p.z - c.z); if (d < 7 && p.st !== 'down') knock(p, { vx: (p.x - c.x) / (d || 1) * 10, vz: (p.z - c.z) / (d || 1) * 10 }, 9); }
  for (const o of cars) if (o !== c && !o.burnt && Math.hypot(o.x - c.x, o.z - c.z) < 6) { o.hp -= 60; o.vx += (o.x - c.x) * 2; o.vz += (o.z - c.z) * 2; if (o.mode === 'road') o.mode = 'free'; }
  if (dP < 60) { slowMo(1.4); if (!S.inside) crime(1, policeSeen(c.x, c.z, 90)); gangAdd(2); }
  setTimeout(() => { if (cars.includes(c) && Math.hypot(player.x - c.x, player.z - c.z) > 150 && player.car !== c) removeCar(c); }, 90000);
}
// ---------- marcas de frenada ----------
const skidGeo = new THREE.PlaneGeometry(.26, 1.1); skidGeo.rotateX(-Math.PI / 2);
const skidMat = new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
const skids = []; let skidI = 0, skidT = 0;
function updSkids(dt) {
  const pc = player.car; if (!pc) return; skidT -= dt;
  const f0 = Math.sin(pc.yaw), f1 = Math.cos(pc.yaw), lat = Math.abs(pc.vx * -f1 + pc.vz * f0), sp = Math.hypot(pc.vx, pc.vz);
  const sliding = (inp.hand && sp > 6) || lat > 3.2 || (inp.y < -.5 && pc.fw > 12);
  if (!sliding || skidT > 0) return; skidT = .045;
  for (const side of [-.8, .8]) {
    const x = pc.x - f0 * 1.3 - f1 * side, z = pc.z - f1 * 1.3 + f0 * side;
    let m = skids[skidI]; if (!m) { m = new THREE.Mesh(skidGeo, skidMat); scene.add(m); skids[skidI] = m; }
    m.position.set(x, hgt(x, z) + .36, z); m.rotation.y = Math.atan2(pc.vx, pc.vz); skidI = (skidI + 1) % 400;
  }
  if (sp > 9 && Math.random() < .5) puff(smokeMat, pc.x - f0 * 1.6, hgt(pc.x, pc.z) + .4, pc.z - f1 * 1.6, 1, { s0: .5, s1: 1, vy0: .2, vy1: .8, life: .9, spread: .6 });
}
// ---------- golpes, «por los pelos» y combos al volante ----------
let prevSp = 0, combo = 0, comboT = 0, nearCd = 0;
function updDriveThrills(dt) {
  const pc = player.car; comboT -= dt; nearCd -= dt; if (comboT <= 0) combo = 0;
  if (!pc) { prevSp = 0; return; }
  const sp = Math.hypot(pc.vx, pc.vz), drop = prevSp - sp; prevSp = sp;
  if (drop > 9) { const y = pc.mesh.position.y + .8, f0 = Math.sin(pc.yaw), f1 = Math.cos(pc.yaw); puff(sparkMat, pc.x + f0 * 2, y, pc.z + f1 * 2, 10, { s0: .1, s1: .25, vy0: 1, vy1: 4, life: .45, spread: 4, g: 9, grow: 0 }); if (drop > 17) { slowMo(.9); camShake = 1; } combo = 0; }
  if (sp > 13 && nearCd <= 0) for (const c of cars) {
    if (c === pc || c.burnt) continue; const dx = c.x - pc.x, dz = c.z - pc.z, d = Math.hypot(dx, dz); if (d > 3.4 || d < 2.3) continue;
    const rel = Math.hypot(c.vx - pc.vx, c.vz - pc.vz); if (rel < 12) continue;
    nearCd = 1.2; combo++; comboT = 4; const bonus = 5 * combo; S.money += bonus; updMoney(); gangAdd(.3);
    banner('', `¡POR LOS PELOS!${combo > 1 ? ' x' + combo : ''} +${bonus} €`, 1.2); break;
  }
}
// ---------- radio ----------
const TRACKS = { thugs: 'Thugs', syntheticity: 'Syntheticity', defiance: 'Defiance', retribution: 'Retribution', now_or_never: 'Now or Never', reign_of_anarchy: 'Reign of Anarchy', daybreak: 'Daybreak', crossroads: 'Crossroads', 'honky-tonk_villain': 'Honky-Tonk Villain' };
const RADIO = [
  { n: 'Apagada' },
  { n: 'Sierra Oeste FM · Rock y electrónica', files: ['thugs', 'syntheticity', 'defiance', 'retribution', 'now_or_never', 'reign_of_anarchy'], dj: ['Sierra Oeste FM, la que más suena de Gredos al Pantano', 'Saludos a los del Lillo\'s, ¡esta noche se lía!', 'Seguimos con más caña, que la Carretera de los Pantanos es larga'] },
  { n: 'Radio Pantano · Para ir tranquilo', files: ['daybreak', 'crossroads', 'honky-tonk_villain'], dj: ['Radio Pantano: buen día para bajar al Muro con la ventanilla abajo', 'Se ha perdido un Wisimi. Si lo ven, avisen a La Lola', 'Saludos a la Peña Taurina, ¡olé!'] },
  { n: 'Sierra FM · Ritmos (generados)', bpm: 96, kind: 'dembow', dj: ['Sierra FM: dedicada a María Lastras, que la ha pedido doce veces', 'Ritmo pa\' La Marquesina, que no pare'] },
  { n: 'Radio Verbena (generada)', bpm: 120, kind: 'verbena', dj: ['Radio Verbena: aviso a los vecinos, La Marquesina estará cortada por las fiestas'] },
  { n: 'Onda Pelayos · Tertulia', bpm: 0, kind: 'talk', dj: ['Hoy en la tertulia, Marcos Durante: «San Martín caerá esta semana». Llevamos 47 semanas', 'Un oyente pregunta si Marcos Durante ha ganado alguna pelea. Pasamos a deportes', 'Marcos Durante asegura que levanta 200 kilos. Nuestro equipo lo está verificando… desde 2021', 'Nos escribe El Topo: «Saludos a nadie de San Martín». Vale, Topo, vale'] },
  { n: 'Mi música', mine: true, dj: [] },
];
let radioI = 0, radioT = null, radioStep = 0, radioDj = 0, radioNow = '', radioWant = false;
const radioAudio = new Audio(); radioAudio.preload = 'none'; radioAudio.volume = .6;
radioAudio.addEventListener('ended', () => nextTrack());
radioAudio.addEventListener('error', () => { if (radioI && RADIO[radioI].files) setTimeout(nextTrack, 800); });
function nowPlaying(t) { radioNow = t; const e = $('radioTxt'); e.textContent = RADIO[radioI].n.split(' · ')[0] + ' · ' + t; e.classList.add('on'); setTimeout(() => e.classList.remove('on'), 4500); const np = $('radioNow'); if (np) np.textContent = '► ' + t; }
function nextTrack() {
  const st = RADIO[radioI]; if (!st) return;
  if (st.files) { st.k = ((st.k ?? Math.floor(Math.random() * st.files.length)) + 1) % st.files.length; const f = st.files[st.k]; radioAudio.src = 'music/' + f + '.mp3'; nowPlaying(TRACKS[f] + ' — Tanner Helland'); }
  else if (st.mine) { if (!myTracks.length) { hint('«Mi música» está vacía: añade canciones en el móvil, app Radio', 3.5); return; } st.k = ((st.k ?? -1) + 1) % myTracks.length; radioAudio.src = myTracks[st.k].url; nowPlaying(myTracks[st.k].name); }
  else return;
  if (S.snd && player.car && !S.inside) radioAudio.play().catch(() => { });
}
function setRadio(i) {
  radioI = i; if (radioT) { clearInterval(radioT); radioT = null; } radioStep = 0; radioAudio.pause(); radioNow = '';
  const st = RADIO[i]; hint(st.n, 2.2); $('bRadio').classList.toggle('on', i > 0); radioWant = i > 0;
  if (!i) { renderRadioApp && renderRadioApp(); return; }
  if (st.files || st.mine) { nextTrack(); renderRadioApp && renderRadioApp(); return; }
  if (!AC) return; radioDj = 6;
  const iv = st.bpm ? 60000 / st.bpm / 2 : 1000;
  radioT = setInterval(() => {
    if (!S.snd || !player.car || S.inside || cine || mini || mg) return; const t = AC.currentTime, s = radioStep++, v = .045;
    if (st.kind === 'dembow') { if (s % 4 === 0) kick(t, v * 2); if (s % 4 === 3 || s % 8 === 6) snare(t, v); if (s % 16 === 0) beep([220, 196, 175, 196][(s / 16 | 0) % 4], .5, 'triangle', v); if (s % 2 === 1) beep([440, 392, 349, 392][(s / 16 | 0) % 4] * (s % 8 === 5 ? 1.5 : 1), .1, 'triangle', v * .5); }
    if (st.kind === 'verbena') { if (s % 2 === 0) kick(t, v * 1.6); if (s % 2 === 1) beep([330, 392, 440, 392, 349, 330, 294, 330][(s / 2 | 0) % 8], .18, 'square', v * .7); }
  }, iv);
  renderRadioApp && renderRadioApp();
}
function kick(t, v) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(40, t + .12); g.gain.setValueAtTime(v * 8, t); g.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(g); g.connect(master); o.start(t); o.stop(t + .17); }
function snare(t, v) { const b = AC.createBuffer(1, AC.sampleRate * .12, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); const s = AC.createBufferSource(); s.buffer = b; const g = AC.createGain(); g.gain.value = v * 3; s.connect(g); g.connect(master); s.start(t); }
function updRadio(dt) {
  const st = RADIO[radioI], audible = !!radioI && !!player.car && !S.inside && !cine && !mini && !mg && S.snd;
  if ((st.files || st.mine) && radioAudio.src) { if (audible && radioAudio.paused) radioAudio.play().catch(() => { }); if (!audible && !radioAudio.paused) radioAudio.pause(); }
  if (!audible) return; radioDj -= dt;
  if (radioDj <= 0 && st.dj && st.dj.length) { radioDj = st.kind === 'talk' ? 9 : mr(40, 70); const t = $('radioTxt'); t.textContent = st.n.split(' · ')[0] + ': «' + pickM(st.dj) + '»'; t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 6000); }
}
// ---------- tiempo: lluvia y niebla ----------
let weather = 'sol', weatherT = 240, rain = null;
function buildRain() {
  const n = TOUCH ? 900 : 1800, pos = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) { const x = mr(-40, 40), y = mr(0, 30), z = mr(-40, 40); pos.set([x, y, z, x + .05, y - .7, z], i * 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xaac4dd, transparent: true, opacity: .45 })); rain.visible = false; rain.frustumCulled = false; scene.add(rain);
}
function setWeather(w) {
  weather = w; S.rain = w === 'lluvia'; rain.visible = S.rain;
  hint(w === 'lluvia' ? 'Empieza a llover: el asfalto resbala' : w === 'niebla' ? 'Baja la niebla desde la sierra' : 'Se despeja el cielo', 3);
}
function updWeather(dt) {
  if (!rain) return; weatherT -= dt;
  if (weatherT <= 0) { weatherT = mr(180, 360); const r = Math.random(); setWeather(r < .25 ? 'lluvia' : r < .37 ? 'niebla' : 'sol'); }
  if (rain.visible) { rain.position.set(camera.position.x, camera.position.y - 12 - ((performance.now() / 1000 * 26) % 3), camera.position.z); }
  if (!S.inside) { const far = weather === 'niebla' ? 160 : weather === 'lluvia' ? 520 : (S.hq ? 1500 : 950); scene.fog.far = lerp(scene.fog.far, far, 1 - Math.exp(-.8 * dt)); scene.fog.near = Math.min(180, scene.fog.far * .25); }
  hemi.intensity *= weather === 'sol' ? 1 : .82; sun.intensity *= weather === 'sol' ? 1 : .55;
}
// ---------- policía: controles de carretera y helicóptero ----------
let heli = null, blockCd = 20;
const roadblocks = [];
function buildHeli() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(merge([[BOX, M4(0, 0, 0, 0, 0, 0, 1.6, 1.5, 3.4), col('#1f3a78')], [BOX, M4(0, .1, 1.7, 0, 0, 0, 1.3, 1.1, .6), col('#9ad0ec')], [BOX, M4(0, .3, -3.2, 0, 0, 0, .3, .4, 3.4), col('#1f3a78')], [BOX, M4(0, .9, -4.8, 0, 0, 0, .1, 1.1, .6), col('#f4f4f0')], [BOX, M4(.7, -1, 0, 0, 0, 0, .1, .1, 3), col('#333')], [BOX, M4(-.7, -1, 0, 0, 0, 0, .1, .1, 3), col('#333')], [BOX, M4(0, -.2, 0, 0, 0, 0, 1.62, .25, 2), col('#f4f4f0')]]), matV));
  const rot = new THREE.Mesh(merge([[BOX, M4(0, 0, 0, 0, 0, 0, 9, .05, .3), col('#222')], [BOX, M4(0, 0, 0, 0, 0, 0, .3, .05, 9), col('#222')]]), matV); rot.position.y = 1; g.add(rot); g.userData.rot = rot;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(7, 40, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xfffbe0, transparent: true, opacity: .12, depthWrite: false, side: 2 })); cone.position.y = -20; g.add(cone); g.userData.cone = cone;
  g.visible = false; scene.add(g); heli = { g, x: 0, z: 0, y: 60, on: false };
}
function updPolice2(dt) {
  if (!heli) return;
  const want = S.wanted >= 4 && !S.inside;
  if (want && !heli.on) { heli.on = true; heli.x = player.x - 150; heli.z = player.z - 150; heli.g.visible = true; banner('', '¡Helicóptero de la Guardia Civil!', 2); }
  if (!want && heli.on) { heli.on = false; }
  if (heli.g.visible) {
    const tx = heli.on ? player.x : heli.x + 200, tz = heli.on ? player.z : heli.z + 200, k = 1 - Math.exp(-.7 * dt);
    heli.x = lerp(heli.x, tx, k); heli.z = lerp(heli.z, tz, k); const gy = hgt(heli.x, heli.z) + 42;
    heli.g.position.set(heli.x, gy, heli.z); heli.g.rotation.y = Math.atan2(tx - heli.x, tz - heli.z) || 0; heli.g.userData.rot.rotation.y += dt * 25;
    heli.g.userData.cone.visible = nightK > .3 && heli.on;
    if (!heli.on && Math.hypot(heli.x - player.x, heli.z - player.z) > 400) heli.g.visible = false;
    if (heli.on) S.lost = Math.max(0, S.lost - dt * .55); // con el helicóptero encima cuesta más despistarlos
  }
  blockCd -= dt;
  if (S.wanted >= 3 && player.car && blockCd <= 0 && !S.inside) { blockCd = 28; spawnRoadblock(); }
  for (const rb of [...roadblocks]) { rb.t -= dt; if (rb.t <= 0 || S.wanted === 0) { for (const c of rb.cars) if (cars.includes(c) && c !== player.car) removeCar(c); for (const b of rb.cops) { const i = brawlers.indexOf(b); if (i >= 0) { scene.remove(b.g); brawlers.splice(i, 1); } } roadblocks.splice(roadblocks.indexOf(rb), 1); } }
}
function spawnRoadblock() {
  if (!player.car) return; const pc = player.car, h = Math.atan2(pc.vx, pc.vz) || pc.yaw;
  for (let k = 0; k < 10; k++) {
    const d = mr(110, 170), a = h + mr(-.4, .4), r = nearSeg(pc.x + Math.sin(a) * d, pc.z + Math.cos(a) * d, 30, s => s.drive && s.w >= 5); if (!r) continue;
    const s = r.s, x = s.ax + s.dx * r.t, z = s.az + s.dz * r.t; const rb = { t: 45, cars: [], cops: [] };
    for (const side of [-1, 1]) { const c = makeCar('gc'); c.x = x - s.dz * side * 1.6; c.z = z + s.dx * side * 1.6; c.yaw = Math.atan2(-s.dz, s.dx) + (side > 0 ? Math.PI : 0); c.mode = 'parked'; c.keep = true; c.checkCar = true; placeCar(c); rb.cars.push(c); }
    for (let i = 0; i < 2; i++) { const b = newCop(x + s.dx * 5 + mr(-2, 2), z + s.dz * 5 + mr(-2, 2), true); b.st = 'fight'; b.temp = true; rb.cops.push(b); }
    roadblocks.push(rb); hint('¡Control de carretera más adelante!', 2.5); return;
  }
}
// ---------- salud que se recupera y aviso de daño ----------
let lastHp = 100, calmT = 0;
function updHealth(dt) {
  if (S.hp < lastHp - .5) { calmT = 0; const f = $('hurt'); f.style.opacity = clamp((lastHp - S.hp) / 25, .25, .7); setTimeout(() => f.style.opacity = 0, 140); }
  lastHp = S.hp; calmT += dt;
  if (calmT > 7 && S.hp > 0 && S.hp < 60 && S.wanted === 0) S.hp = Math.min(60, S.hp + 2.5 * dt);
  document.body.classList.toggle('lowhp', S.hp < 25 && S.hp > 0);
}
// ---------- evento: ¡al ladrón! ----------
EVENTS.ladron = { n: '¡Al ladrón!', sub: 'Le han robado el bolso a una vecina. Pilla al ladrón y dale un buen susto', at: () => ({ x: player.x, z: player.z }) };
EV_START.ladron = c => {
  const r = spawnPoint(25, 45, false); const x = r ? r.s.ax + r.s.dx * r.t : player.x + 30, z = r ? r.s.az + r.s.dz * r.t : player.z;
  const b = newPelayero(x, z, false); b.evt = true; b.st = 'flee2'; b.hp = 30; foeLabel(b, 'Ladrón', '#ff9f1a'); c.thief = b; c.t = 70;
};
EV_END.ladron = c => { if (c.thief) { const i = brawlers.indexOf(c.thief); if (i >= 0) { scene.remove(c.thief.g); brawlers.splice(i, 1); } } };
function updThief(dt) {
  const c = evt.cur; if (!c || c.k !== 'ladron' || !c.thief) return; const b = c.thief;
  if (b.st === 'down') { if (!c.won) { c.won = true; S.money += 80; S.fame += 40; updMoney(); save(); gangAdd(-3); banner('¡LADRÓN CAZADO!', '+80 € · la vecina te da las gracias', 3); setTimeout(() => endEvent(), 3000); } return; }
  if (b.st !== 'flee2') b.st = 'flee2';
  const dx = b.x - player.x, dz = b.z - player.z, d = Math.hypot(dx, dz) || 1, sp = player.car ? 6.5 : 5.6;
  const a = Math.atan2(dx, dz) + Math.sin(performance.now() / 700) * .5; b.yaw = b.yaw + wrapA(a - b.yaw) * (1 - Math.exp(-5 * dt));
  b.x += Math.sin(b.yaw) * sp * dt; b.z += Math.cos(b.yaw) * sp * dt; collideCircle(b, .4, 0);
  b.ph += sp * dt * 3; animWalk(b.g, b.ph, .7); b.g.position.set(b.x, hgt(b.x, b.z) + .08, b.z); b.g.rotation.y = b.yaw; b.g.visible = true;
  if (d > 160) { hint('El ladrón se ha escapado…', 2.5); endEvent(); }
  if (!S.mission) $('mis').innerHTML = `<div class="st">¡Al ladrón!</div><div class="o">Está a ${Math.round(d)} m · ${Math.ceil(c.t)} s</div>`;
}
// ---------- arranque y bucle ----------
function buildBlock7() { buildRain(); buildHeli(); }
function updBlock7(dt) { slowT -= dt; updParts(dt); carEffects(dt); updSkids(dt); updDriveThrills(dt); updRadio(dt); updWeather(dt); updPolice2(dt); updHealth(dt); updThief(dt); }
// =====================================================================
//  BLOQUE 8 · Más realismo (inspirado en GTA Alcorcón): cielo con nubes
//  y sol, coches con matrícula, tiendas con rótulo, semáforos que
//  funcionan, marquesinas del 551 y mapa con buscador y viaje rápido
// =====================================================================
// ---------- cielo: nubes y sol ----------
let clouds = [], sunSpr = null, moonSpr = null;
function buildSkyExtras() {
  const ct = canvasTex(256, 128, g => {
    g.clearRect(0, 0, 256, 128);
    for (let i = 0; i < 26; i++) { const x = 40 + Math.random() * 176, y = 50 + Math.random() * 40, r = 18 + Math.random() * 30; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(.6, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    const sh = g.createLinearGradient(0, 40, 0, 128); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(120,130,150,.35)'); g.globalCompositeOperation = 'source-atop'; g.fillStyle = sh; g.fillRect(0, 0, 256, 128);
  }, false);
  const n = TOUCH ? 16 : 28;
  for (let i = 0; i < n; i++) {
    const m = new THREE.SpriteMaterial({ map: ct, transparent: true, depthWrite: false, fog: false, opacity: .9 });
    const s = new THREE.Sprite(m); const w = mr(380, 720); s.scale.set(w, w * mr(.32, .45), 1); s.renderOrder = -0.5;
    const a = mr(0, 6.283), d = mr(900, 2300); clouds.push({ s, ox: Math.cos(a) * d, oz: Math.sin(a) * d, h: mr(320, 520) }); scene.add(s);
  }
  const glowT = canvasTex(128, 128, g => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(.12, 'rgba(255,250,215,1)'); gr.addColorStop(.3, 'rgba(255,230,160,.35)'); gr.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }, false);
  sunSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); sunSpr.scale.set(700, 700, 1); scene.add(sunSpr);
  const moonT = canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(240,244,255,1)'); gr.addColorStop(.35, 'rgba(225,232,255,.95)'); gr.addColorStop(.45, 'rgba(200,210,255,.25)'); gr.addColorStop(1, 'rgba(200,210,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }, false);
  moonSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonT, transparent: true, depthWrite: false, fog: false })); moonSpr.scale.set(260, 260, 1); scene.add(moonSpr);
}
function updSkyExtras(dt) {
  if (!sunSpr) return; const cp = camera.position, T = performance.now() / 1000, day = 1 - nightK;
  const cc = new THREE.Color().setRGB(lerp(.32, 1, day), lerp(.34, .99, day), lerp(.42, .98, day)); if (nightK > .25 && nightK < .75) cc.lerp(new THREE.Color(1, .72, .62), .35);
  const wet = weather === 'lluvia' ? .55 : weather === 'niebla' ? .75 : 1;
  for (const c of clouds) {
    let x = c.ox + T * 4, z = c.oz + T * 1.2; x = ((x + 2400) % 4800 + 4800) % 4800 - 2400;
    { const k = Math.min(1, camera.far * .85 / Math.hypot(x, c.h, z)); if (!c.bs) c.bs = c.s.scale.clone(); c.s.scale.copy(c.bs).multiplyScalar(k); c.s.position.set(cp.x + x * k, c.h * k, cp.z + z * k); } c.s.material.color.copy(cc).multiplyScalar(wet); c.s.material.opacity = (nightK > .6 ? .35 : .88) * (weather === 'sol' ? 1 : 1);
    c.s.visible = !S.inside;
  }
  const skD = Math.min(3000, camera.far * .85), skK = skD / 3000; if (!sunSpr.bs) { sunSpr.bs = sunSpr.scale.clone(); moonSpr.bs = moonSpr.scale.clone(); } sunSpr.scale.copy(sunSpr.bs).multiplyScalar(skK); moonSpr.scale.copy(moonSpr.bs).multiplyScalar(skK);
  sunSpr.position.set(cp.x + SUNDIR.x * skD, cp.y + SUNDIR.y * skD, cp.z + SUNDIR.z * skD); sunSpr.material.opacity = clamp(day * 1.2 - .1, 0, 1) * (weather === 'sol' ? 1 : .25); sunSpr.visible = !S.inside;
  moonSpr.position.set(cp.x - SUNDIR.x * skD, cp.y + SUNDIR.y * skD * .87, cp.z - SUNDIR.z * skD); moonSpr.material.opacity = clamp(nightK * 1.4 - .4, 0, 1); moonSpr.visible = !S.inside;
}

// ---------- matrículas españolas ----------
const PLATE_TEX = [];
function plateTex(txt) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 56; const g = c.getContext('2d');
  g.fillStyle = '#f7f7f2'; g.fillRect(0, 0, 256, 56); g.strokeStyle = '#111'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 253, 53);
  g.fillStyle = '#1a3fa0'; g.fillRect(3, 3, 30, 50); g.fillStyle = '#ffd23f'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.fillRect(17 + Math.cos(a) * 9 - 1, 18 + Math.sin(a) * 9 - 1, 2.5, 2.5); }
  g.fillStyle = '#fff'; g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.fillText('E', 18, 46);
  g.fillStyle = '#111'; g.font = 'bold 38px "Arial Narrow", Arial, sans-serif'; g.textBaseline = 'middle'; g.fillText(txt, 146, 30, 210);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
function randPlate() { const L = 'BCDFGHJKLMNPRSTVWXYZ'; let s = ''; for (let i = 0; i < 4; i++) s += Math.floor(Math.random() * 10); s += ' '; for (let i = 0; i < 3; i++) s += L[Math.floor(Math.random() * L.length)]; return s; }
const plateGeo = new THREE.PlaneGeometry(.52, .115);
function addPlates(car) {
  if (!PLATE_TEX.length) { for (let i = 0; i < 14; i++) PLATE_TEX.push(new THREE.MeshBasicMaterial({ map: plateTex(randPlate()) })); PLATE_TEX.gc = new THREE.MeshBasicMaterial({ map: plateTex('PGC ' + (1000 + Math.floor(Math.random() * 8999)) + ' ' + 'BCDF'[Math.floor(Math.random() * 4)]) }); }
  const m = car.kind === 'gc' ? PLATE_TEX.gc : pickM(PLATE_TEX);
  const rear = new THREE.Mesh(plateGeo, m); rear.position.set(0, .5, -2.215); rear.rotation.y = Math.PI; car.mesh.add(rear);
  const front = new THREE.Mesh(plateGeo, m); front.position.set(0, .42, 2.215); car.mesh.add(front);
}
// ---------- coches más detallados ----------
const RIM = new THREE.CylinderGeometry(.22, .22, .05, 10);
// ============ coches con modelo (Kenney «Car Kit», CC0; ver CREDITOS.md) ============
// carGeo2() sigue siendo quien fabrica los coches: cuando llegan los modelos devuelve uno de verdad
// con la chapa pintada del color pedido. Los coches que ya había se cambian solos.
var KCAR = { ready: false, src: {}, geo: {} };
// Los servicios usan carrocerías diferentes para que se distingan al primer vistazo.
var KCAR_MODEL = { civil: 'sedan', hatch: 'hatchback-sports', suv: 'suv', van: 'van', gc: 'suv', pl: 'hatchback-sports' };
function kcarLoad() {
  if (!THREE.GLTFLoader || KCAR.loading) return; KCAR.loading = true;
  const names = [...new Set(Object.values(KCAR_MODEL))], ld = new THREE.GLTFLoader();
  Promise.all(names.map(n => new Promise((ok, ko) => ld.load('coches/' + n + '.glb', ok, undefined, ko)))).then(gs => {
    names.forEach((n, i) => { let m = null; gs[i].scene.traverse(o => { if (o.isMesh) m = o; }); KCAR.src[n] = m.geometry; });
    KCAR.ready = true;
    scene.traverse(o => { const cg = o.isMesh && o.geometry.userData.cg; if (cg && !o.geometry.userData.kenney) o.geometry = carGeo2(cg[0], cg[1]); });
    for (const c of cars) if (c.lA) c.lA.parent.position.y = c.realTop != null ? c.realTop : KCAR.top + .06;
  }).catch(e => console.warn('coches con modelo no disponibles', e));
}
// ============ coches de calle (Rally Cars Low Poly de Kayque Rotondo, CC0; ver CREDITOS.md) ============
// Doce utilitarios, familiares y monovolúmenes de los 90 a escala real, ya pintados (textura). El tráfico normal los usa
// en vez de los Kenney de dibujos. Cada modelo se junta en UNA malla con sus texturas en un atlas de 512 px:
// una llamada de dibujo por coche, igual que antes. Sin interior ni sombra falsa (ya hay sombras).
var STREET = { ready: false, list: [], mats: [] };
const STREET_N = ['street_hatchback_bombom', 'street_hatchback_brigadeiro', 'street_hatchback_cocada', 'street_hatchback_fosforo', 'street_hatchback_jujuba', 'street_hatchback_lampejo', 'street_hatchback_pirulito', 'street_hatchback_polvora', 'street_hatchback_rastilho', 'street_coupe_dengo', 'street_minivan_pudim', 'street_wagon_rapadura'];
function streetLoad() {
  if (!THREE.GLTFLoader || STREET.loading) return; STREET.loading = true;
  const ld = new THREE.GLTFLoader();
  Promise.all(STREET_N.map(n => new Promise(ok => ld.load('coches/calle/' + n + '.glb', g => ok(g), undefined, () => ok(null))))).then(gs => {
    gs.forEach(g => { if (g) { try { STREET.list.push(streetBake(g)); } catch (e) { console.warn('coche de calle', e); } } });
    STREET.ready = STREET.list.length > 0;
    if (STREET.ready) for (const c of cars) if (c.street === 0) streetApply(c);
  });
}
function streetBake(g) {
  const parts = []; g.scene.updateMatrixWorld(true);
  g.scene.traverse(o => { if (o.isMesh && !/Shadow|Interior/.test(o.name + (o.parent ? o.parent.name : ''))) parts.push(o); });
  // atlas: una casilla de 256 px por textura distinta y una blanca para lo que solo lleva color
  const imgs = []; for (const o of parts) { const m = o.material.map && o.material.map.image; if (m && !imgs.includes(m)) imgs.push(m); }
  const cells = imgs.length + 1, per = 2, A = 512, cs = A / per, cv = document.createElement('canvas'); cv.width = cv.height = A;
  const gx = cv.getContext('2d'); gx.fillStyle = '#fff'; gx.fillRect(0, 0, A, A);
  imgs.forEach((im, i) => gx.drawImage(im, (i % per) * cs, Math.floor(i / per) * cs, cs, cs));
  if (cells > per * per) throw new Error('demasiadas texturas');
  const white = imgs.length, P = [], N = [], U = [], C = [], box = new THREE.Box3();
  for (const o of parts) box.expandByObject(o);
  const L = box.max.z - box.min.z, k = 4.25 / L, cx = (box.max.x + box.min.x) / 2, cz = (box.max.z + box.min.z) / 2;
  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const o of parts) {
    const geo = o.geometry, pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv, idx = geo.index;
    const mat = o.material, im = mat.map && mat.map.image, cell = im ? imgs.indexOf(im) : white, ox = (cell % per) * cs / A, oy = Math.floor(cell / per) * cs / A;
    const colr = im ? new THREE.Color(1, 1, 1) : mat.color.clone(), glass = /glass/i.test(mat.name) || mat.transparent;
    if (glass) colr.setRGB(.05, .07, .09); // cristal opaco oscuro: el reflejo del cielo hace el resto
    nm.getNormalMatrix(o.matrixWorld);
    const n = idx ? idx.count : pos.count;
    for (let j = 0; j < n; j++) {
      const i = idx ? idx.getX(j) : j;
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); P.push((v.x - cx) * k, (v.y - box.min.y) * k, (v.z - cz) * k);
      v.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z);
      let u = .5, w = .5; if (uv && im) { u = uv.getX(i) - Math.floor(uv.getX(i)); w = uv.getY(i) - Math.floor(uv.getY(i)); }
      U.push(ox + u * cs / A, oy + w * cs / A); C.push(colr.r, colr.g, colr.b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.computeBoundingSphere();
  const tex = new THREE.CanvasTexture(cv); tex.flipY = false; tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: .3, metalness: .12, envMap: matCar.envMap, envMapIntensity: matCar.envMapIntensity });
  mat.onBeforeCompile = matCar.onBeforeCompile; STREET.mats.push(mat);
  return { geo, mat, top: (box.max.y - box.min.y) * k };
}
// coches del tráfico normal: si ya han llegado los modelos de calle, uno al azar; si no, se cambia al llegar
function streetApply(c) {
  if (!STREET.ready) { c.street = 0; return; }
  const m = pickM(STREET.list); c.mesh.geometry = m.geo; c.mesh.material = m.mat; c.street = 1;
  if (REAL.ready) realCivil(c);
}
// ============ modelos de Said (coches/said/): patrullas, deportivo, 4x4, motos y patinete ============
// Una malla con textura PBR cada uno. Se cargan después del pueblo y cambian a los que ya hay en la calle:
// Policía Local (europea o blanca y negra), algún deportivo negro y 4x4 en el tráfico, y las motos de campo,
// deportivas y patinetes. En el móvil van sin mapas de relieve ni de brillo para ahorrar memoria.
var REAL = { ready: false, m: {} };
const REAL_N = { policia_europea: 4.45, policia_bn: 4.45, deportivo_negro: 4.4, todoterreno_camuflaje: 4.5, moto_cross_azul: 0, moto_deportiva_azul: 0, patinete_electrico: 0 };
const REAL_BIKE = { cross: 'moto_cross_azul', moto: 'moto_deportiva_azul', scooter: 'patinete_electrico' };
function realLoad() {
  if (!THREE.GLTFLoader || REAL.loading) return; REAL.loading = true;
  const ld = new THREE.GLTFLoader(), names = Object.keys(REAL_N);
  Promise.all(names.map(n => new Promise(ok => ld.load('coches/said/' + n + '.glb', g => ok(g), undefined, () => ok(null))))).then(gs => {
    gs.forEach((g, i) => { if (g) { try { REAL.m[names[i]] = realBake(g, names[i]); } catch (e) { console.warn('modelo ' + names[i], e); } } });
    REAL.ready = true; if (window.__game) Object.assign(window.__game, { REAL, realUse, realPolice, makeCar, placeCar: c => placeCar(c) });
    for (const c of cars) { if (c.bike) realBike(c); else if (c.police) realPolice(c); else if (c.street) realCivil(c); }
  });
}
function realBake(g, name) {
  let o = null; g.scene.updateMatrixWorld(true); g.scene.traverse(x => { if (x.isMesh && !o) o = x; });
  // los archivos van cuantizados (enteros de 16 bits): se pasan a decimales antes de mover y escalar, si no se recortan
  const geo = new THREE.BufferGeometry(), src = o.geometry;
  for (const [k, a] of Object.entries(src.attributes)) {
    const f = new Float32Array(a.count * a.itemSize);
    for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j);
    geo.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize));
  }
  if (src.index) geo.setIndex(src.index.clone());
  geo.applyMatrix4(o.matrixWorld); geo.computeBoundingBox();
  const b = geo.boundingBox; let L = REAL_N[name];
  if (!L) { // motos: del largo de las de antes, para que el asiento y la escala de siempre sigan valiendo
    const kd = Object.keys(REAL_BIKE).find(k => REAL_BIKE[k] === name), ob = bikeGeo(kd, '#888'); ob.computeBoundingBox(); L = ob.boundingBox.max.z - ob.boundingBox.min.z; ob.dispose();
  }
  const k = L / (b.max.z - b.min.z);
  geo.translate(-(b.max.x + b.min.x) / 2, -b.min.y, -(b.max.z + b.min.z) / 2); geo.scale(k, k, k); geo.computeBoundingSphere();
  const m = o.material;
  if (TOUCH) { for (const t of ['normalMap', 'roughnessMap', 'metalnessMap']) if (m[t]) { m[t].dispose(); m[t] = null; } m.metalness = .25; m.roughness = .45; }
  m.envMap = matCar.envMap; m.envMapIntensity = matCar.envMapIntensity; STREET.mats.push(m); m.needsUpdate = true;
  return { geo, mat: m, top: (b.max.y - b.min.y) * k };
}
function realUse(c, name) {
  const r = REAL.m[name]; if (!r || c.burnt) return false;
  c.mesh.geometry = r.geo; c.mesh.material = r.mat; c.real = name; return true;
}
function realPolice(c) {
  if (!c.police || c.bike || c.real || !realUse(c, Math.random() < .6 ? 'policia_europea' : 'policia_bn')) return;
  c.realTop = REAL.m[c.real].top - .08; // las luces viejas, pequeñas y metidas en la barra del modelo: solo destellan al perseguir
  if (c.lA) { c.lA.parent.position.y = c.realTop; for (const l of [c.lA, c.lB]) { l.scale.set(.3, .07, .16); l.visible = false; } c.lA.position.x = -.18; c.lB.position.x = .18; }
}
function realCivil(c) { const r = Math.random(); if (r < .05) realUse(c, 'deportivo_negro'); else if (r < .1) realUse(c, 'todoterreno_camuflaje'); }
function realBike(c) { const n = REAL_BIKE[c.bike]; if (n) realUse(c, n); }
const S2L = v => v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4);
function kcarGeo(color, kind) {
  const key = 'k' + color + kind; if (KCAR.geo[key]) return KCAR.geo[key];
  const src = KCAR.src[KCAR_MODEL[kind]]; src.computeBoundingBox(); // ojo: atributos intercalados, sin toNonIndexed() (falla en r128)
  const b = src.boundingBox, sx = 1.84 / (b.max.x - b.min.x), sz = 4.25 / (b.max.z - b.min.z), sy = Math.min(sx, sz) * 1.02;
  const p = src.attributes.position, n = src.attributes.normal, cA = src.attributes.color, body = src.attributes._body, idx = src.index, cnt = idx ? idx.count : p.count;
  const tint = col(color), gb = new GB();
  for (let j = 0; j < cnt; j++) {
    const i = idx ? idx.getX(j) : j;
    gb.p.push((p.getX(i) - (b.max.x + b.min.x) / 2) * sx, (p.getY(i) - b.min.y) * sy, (p.getZ(i) - (b.max.z + b.min.z) / 2) * sz);
    const nx = n.getX(i) / sx, ny = n.getY(i) / sy, nz = n.getZ(i) / sz, l = Math.hypot(nx, ny, nz) || 1; gb.n.push(nx / l, ny / l, nz / l);
    // los colores del modelo vienen en sRGB (como se veían con r128): se pasan a luz lineal, si no gomas y bajos salen casi blancos
    const r = S2L(body.getX(i)); if (r > 0) gb.c.push(Math.min(1, tint.r * r), Math.min(1, tint.g * r), Math.min(1, tint.b * r)); else gb.c.push(S2L(cA.getX(i)), S2L(cA.getY(i)), S2L(cA.getZ(i)));
    gb.u.push(0, 0);
  }
  KCAR.top = Math.max(KCAR.top || 0, (b.max.y - b.min.y) * sy);
  let g = gb.mesh(null).geometry;
  if (kind === 'gc' || kind === 'pl') { // bandas de servicio a la altura de las puertas
    const y = .42 * (b.max.y - b.min.y) * sy, parts = kind === 'gc' ? [[BOX, M4(0, y, 0, 0, 0, 0, 1.86, .2, 3.2), col('#1d6b3a')], [BOX, M4(0, y + .12, 0, 0, 0, 0, 1.86, .035, 3.2), col('#d8b526')]] : [[BOX, M4(0, y, 0, 0, 0, 0, 1.86, .2, 3.2), col('#173b79')], [BOX, M4(0, y + .13, 0, 0, 0, 0, 1.86, .045, 3.2), col('#f1c40f')]];
    const s = merge(parts), out = new GB();
    for (const G of [g, s]) { const P = G.attributes.position, N = G.attributes.normal, C = G.attributes.color; for (let i = 0; i < P.count; i++) { out.p.push(P.getX(i), P.getY(i), P.getZ(i)); out.n.push(N.getX(i), N.getY(i), N.getZ(i)); out.c.push(C.getX(i), C.getY(i), C.getZ(i)); out.u.push(0, 0); } }
    g = out.mesh(null).geometry;
    // Barra azul de emergencia y soportes, combinados con la carrocería.
    const lightParts = [
      [BOX, M4(0, .91, -.12, 0, 0, 0, .72, .07, .16), col('#171b20')],
      [BOX, M4(-.24, .99, -.12, 0, 0, 0, .2, .09, .14), col('#1878ff')],
      [BOX, M4(.24, .99, -.12, 0, 0, 0, .2, .09, .14), col('#e33a32')],
      [BOX, M4(0, .99, -.12, 0, 0, 0, .16, .08, .14), col('#e9f4ff')],
      [BOX, M4(0, .39, 2.19, 0, 0, 0, .52, .11, .045), col('#202a32')]
    ];
    const extras = merge(lightParts), final = new GB();
    for (const G of [g, extras]) { const P = G.attributes.position, N = G.attributes.normal, C = G.attributes.color; for (let i = 0; i < P.count; i++) { final.p.push(P.getX(i), P.getY(i), P.getZ(i)); final.n.push(N.getX(i), N.getY(i), N.getZ(i)); final.c.push(C.getX(i), C.getY(i), C.getZ(i)); final.u.push(0, 0); } }
    g = final.mesh(null).geometry;
  }
  g.userData.cg = [color, kind]; g.userData.kenney = true;
  return KCAR.geo[key] = g;
}

function carGeo2(color, kind) {
  if (KCAR.ready && KCAR_MODEL[kind]) return kcarGeo(color, kind);
  const key = 'v2' + color + kind; if (geoCache[key]) { geoCache[key].userData.cg = [color, kind]; return geoCache[key]; }
  const b = col(color), bd = col(color).multiplyScalar(.8), glass = col('#16202a'), blk = col('#101010'), dk = col('#2a2a2a'), rim = col('#c3c7cc'), chrome = col('#d9dde2');
  const P = [], van = kind === 'van', suv = kind === 'suv', hatch = kind === 'hatch';
  const H = suv ? .1 : 0;
  P.push([BOX, M4(0, .56 + H, 0, 0, 0, 0, 1.8, .46 + H, 4.18), b]);
  P.push([BOX, M4(0, .36 + H * .5, 0, 0, 0, 0, 1.84, .14, 2.5), dk]); // taloneras
  P.push([BOX, M4(0, .43, 2.1, 0, 0, 0, 1.82, .3, .16), bd]); P.push([BOX, M4(0, .43, -2.1, 0, 0, 0, 1.82, .3, .16), bd]);
  P.push([BOX, M4(0, .57 + H, 2.17, 0, 0, 0, .86, .15, .03), blk]); P.push([BOX, M4(0, .34, 2.18, 0, 0, 0, 1.2, .08, .03), blk]); // parrilla
  for (const sx of [-.62, .62]) {
    P.push([BOX, M4(sx, .7 + H, 2.13, 0, 0, 0, .42, .13, .06), col('#fff9e0')]); P.push([BOX, M4(sx, .61 + H, 2.16, 0, 0, 0, .36, .025, .03), col('#ffffff')]);
    P.push([BOX, M4(sx * 1.05, .75 + H, -2.13, 0, 0, 0, .4, .14, .06), col('#b30f0f')]); P.push([BOX, M4(sx * 1.05, .75 + H, -2.16, 0, 0, 0, .2, .05, .02), col('#ff4d4d')]);
    P.push([BOX, M4(sx * 1.2, .34, 2.17, 0, 0, 0, .12, .06, .03), col('#fff4c2')]); // antinieblas
  }
  P.push([BOX, M4(.55, .25, -2.2, Math.PI / 2, 0, 0, .07, .16, .07), dk]); // escape
  for (const sx of [-1, 1]) {
    P.push([BOX, M4(sx * .96, 1 + H, .62, 0, 0, 0, .14, .09, .2), b]); P.push([BOX, M4(sx * .905, .63 + H, .25, 0, 0, 0, .012, .42, .02), dk]); P.push([BOX, M4(sx * .905, .63 + H, -.7, 0, 0, 0, .012, .42, .02), dk]);
    P.push([BOX, M4(sx * .91, .78 + H, -.05, 0, 0, 0, .02, .035, .14), chrome]); P.push([BOX, M4(sx * .91, .78 + H, -1, 0, 0, 0, .02, .035, .14), chrome]);
  }
  if (van) { P.push([BOX, M4(0, 1.42, -.35, 0, 0, 0, 1.78, 1.1, 3.4), b]); P.push([BOX, M4(0, 1.47, 1.37, -.25, 0, 0, 1.66, .7, .08), glass]); P.push([BOX, M4(.9, 1.52, -.3, 0, 0, 0, .02, .5, 2.6), glass]); P.push([BOX, M4(-.9, 1.52, -.3, 0, 0, 0, .02, .5, 2.6), glass]); P.push([BOX, M4(0, .84, 1.6, -.12, 0, 0, 1.72, .12, .9), b]); }
  else {
    const hl = hatch ? 1.05 : 1.3, roofZ = hatch ? -.55 : -.35, roofL = hatch ? 1.95 : 1.62, ry = 1.36 + H * 2, gh = .47 + H;
    P.push([BOX, M4(0, .83 + H, 2.08 - hl / 2, -.1, 0, 0, 1.72, .12, hl), b]); // capó
    P.push([BOX, M4(0, ry - gh / 2 - .03, roofZ, 0, 0, 0, 1.6, gh, roofL + .2), glass]);
    P.push([BOX, M4(0, ry, roofZ, 0, 0, 0, 1.62, .08, roofL), b]);
    P.push([BOX, M4(0, ry - .3, roofZ + roofL / 2 + .36, -.85, 0, 0, 1.58, .06, .78), glass]); // parabrisas
    for (const sx of [-.8, .8]) { P.push([BOX, M4(sx, ry - .3, roofZ + roofL / 2 + .32, -.85, 0, 0, .07, .07, .8), b]); P.push([BOX, M4(sx, ry - .26, roofZ, 0, 0, 0, .065, .45, .1), b]); }
    if (hatch) { P.push([BOX, M4(0, ry - .32, roofZ - roofL / 2 - .2, 1.15, 0, 0, 1.58, .06, .55), glass]); P.push([BOX, M4(0, ry + .02, roofZ - roofL / 2 - .05, 0, 0, 0, 1.5, .05, .28), bd]); }
    else { P.push([BOX, M4(0, ry - .3, roofZ - roofL / 2 - .3, .8, 0, 0, 1.58, .06, .62), glass]); P.push([BOX, M4(0, .84 + H, -1.72, .05, 0, 0, 1.74, .1, .72), b]); }
    if (suv) for (const sx of [-.7, .7]) P.push([BOX, M4(sx, ry + .07, roofZ, 0, 0, 0, .05, .05, roofL * .9), dk]);
  }
  for (const sx of [-.86, .86]) for (const sz of [-1.32, 1.36]) {
    P.push([WHEEL, M4(sx, .34, sz, 0, 0, Math.PI / 2, suv ? 1.1 : 1, 1, suv ? 1.1 : 1), blk]); P.push([RIM, M4(sx * 1.07, .34, sz, 0, 0, Math.PI / 2), rim]); P.push([BOX, M4(sx * 1.1, .34, sz, 0, 0, 0, .02, .07, .07), dk]);
    P.push([BOX, M4(sx * 1.02, .62 + H, sz, 0, 0, 0, .05, .08, .9), blk]); // paso de rueda
  }
  if (kind === 'gc') { P.push([BOX, M4(0, .66, 0, 0, 0, 0, 1.83, .22, 4.22), col('#1d6b3a')]); P.push([BOX, M4(0, .9, 0, 0, 0, 0, 1.83, .05, 4.22), col('#f1c40f')]); }
  if (kind === 'pl') { P.push([BOX, M4(0, .66, 0, 0, 0, 0, 1.83, .22, 4.22), col('#1f4fbf')]); P.push([BOX, M4(0, .9, 0, 0, 0, 0, 1.83, .06, 4.22), col('#f1c40f')]); }
  const g = geoCache[key] = merge(P); g.userData.cg = [color, kind]; return g;
}

// ---------- tiendas con rótulo, toldo y escaparate ----------
const SHOP_NAMES = [['PANADERÍA LA ESPIGA', '#7a3b14', '#ffe9b3'], ['FRUTERÍA MARI', '#fff', '#2e7d32'], ['CARNICERÍA EL CORRAL', '#fff', '#8b1e1e'], ['FERRETERÍA EL CLAVO', '#111', '#f1c40f'], ['PELUQUERÍA ESTILO', '#fff', '#8e44ad'], ['BAR EL RINCÓN', '#fff', '#2c3e50'], ['CAFETERÍA LA PLAZA', '#3b2a1a', '#f5e6c8'], ['ÓPTICA VISIÓN', '#fff', '#1f4fbf'], ['ZAPATERÍA PASOS', '#fff', '#5d4037'], ['LIBRERÍA PAPELES', '#2c3e50', '#ecf0f1'], ['FLORISTERÍA EL ROSAL', '#fff', '#c2185b'], ['MERCERÍA ANITA', '#5d4037', '#fce4ec'], ['INMOBILIARIA SIERRA OESTE', '#fff', '#00695c'], ['BAZAR TODO A 1', '#c0392b', '#f1c40f'], ['PASTELERÍA DULCE', '#fff', '#e91e63'], ['PESCADERÍA EL PANTANO', '#fff', '#0277bd'], ['VINOS VALLEYGLESIAS', '#f5e6c8', '#5b1a2e'], ['ASADOR LA SIERRA', '#f1c40f', '#3b2a1a'], ['PIZZERÍA BELLA', '#fff', '#c0392b'], ['AUTOESCUELA GREDOS', '#fff', '#e67e22'], ['PAPELERÍA EL LÁPIZ', '#111', '#ffeb3b'], ['DROGUERÍA LIMPIA', '#fff', '#00838f'], ['MUEBLES VALDEIGLESIAS', '#fff', '#6d4c41'], ['CLÍNICA DENTAL SONRISA', '#1f4fbf', '#ffffff'], ['MODA JOVEN', '#fff', '#111111'], ['TALLER AUTO SIERRA', '#fff', '#37474f'], ['ELECTRODOMÉSTICOS RAYO', '#fff', '#d84315'], ['TIENDA DE MASCOTAS GUAU', '#fff', '#43a047'], ['MULTIPRECIO', '#111', '#ffd23f'], ['CHARCUTERÍA IBÉRICA', '#f5e6c8', '#4e342e'], ['HELADERÍA POLO', '#e91e63', '#e0f7fa'], ['BODEGA VALLEYGLESIAS', '#f5e6c8', '#4a148c'], ['CERVECERÍA EL GRIFO', '#fff', '#bf360c'], ['TABERNA EL CASTILLO', '#f5e6c8', '#263238'], ['GESTORÍA PAPELES', '#fff', '#455a64'], ['CENTRO DE ESTÉTICA', '#fff', '#ad1457'], ['CASA RURAL LA ENCINA', '#f5e6c8', '#33691e'], ['FOTO ESTUDIO FLASH', '#fff', '#212121'], ['DEPORTES GREDOS', '#fff', '#1565c0'], ['ALIMENTACIÓN PEPI', '#fff', '#2e7d32']];
const shopWinMat = new THREE.MeshBasicMaterial({ color: 0x23323d });
function buildShopSigns() {
  const COLS = 4, ROWS = 10, CW = 512, CH = 96, cv = document.createElement('canvas'); cv.width = CW * COLS; cv.height = CH * ROWS; const g = cv.getContext('2d');
  SHOP_NAMES.forEach(([n, fg, bg], i) => { const x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH; g.fillStyle = bg; g.fillRect(x, y, CW, CH); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 6; g.strokeRect(x + 3, y + 3, CW - 6, CH - 6); g.fillStyle = fg; g.font = 'bold 52px "Barlow Condensed", "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, x + CW / 2, y + CH / 2 + 2, CW - 30); });
  const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4;
  const sp = [], su = [], wp = [], G = new GB(); let k = 0;
  const cand = blds.filter(b => b.front !== undefined && b.fl && Math.hypot(b.x - OLD.x, b.z - OLD.z) < 430 && b.hw > 2.6);
  for (const b of cand) {
    if (Math.random() > .42) continue;
    const c = b.c, s = b.s, f = b.front, nx = -s * f, nz = c * f;
    const P = (lx, lz) => [b.x + lx * c - lz * s, b.z + lx * s + lz * c];
    const [fx, fz] = P(0, f * b.hd), gy = hgt(fx, fz);
    if (roadHitEx(fx + nx * .5, fz + nz * .5, -1.2, null)) continue;
    const w = Math.min(b.hw * 1.6, 4.6), i = k++ % SHOP_NAMES.length, u0 = (i % COLS) / COLS, u1 = u0 + 1 / COLS, v1 = 1 - Math.floor(i / COLS) / ROWS, v0 = v1 - 1 / ROWS;
    const ox = fx + nx * .07, oz = fz + nz * .07, tx = c, tz = s, y0 = gy + 2.85, y1 = gy + 3.45;
    const A = [ox - tx * w / 2, y0, oz - tz * w / 2], B = [ox + tx * w / 2, y0, oz + tz * w / 2], C = [ox + tx * w / 2, y1, oz + tz * w / 2], D = [ox - tx * w / 2, y1, oz - tz * w / 2];
    // el rótulo mira a la calle: ordenamos para que la cara frontal apunte hacia fuera
    const flip = (tz * nx - tx * nz) > 0;
    const quad = flip ? [B, A, D, C] : [A, B, C, D], uq = flip ? [[u0, v0], [u1, v0], [u1, v1], [u0, v1]] : [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    for (const t of [0, 1, 2, 0, 2, 3]) { sp.push(...quad[t]); su.push(...uq[t]); }
    // escaparate
    const ww = w * .9, wy0 = gy + .45, wy1 = gy + 2.35, wx = fx + nx * .06, wz = fz + nz * .06;
    const WA = [wx - tx * ww / 2, wy0, wz - tz * ww / 2], WB = [wx + tx * ww / 2, wy0, wz + tz * ww / 2], WC = [wx + tx * ww / 2, wy1, wz + tz * ww / 2], WD = [wx - tx * ww / 2, wy1, wz - tz * ww / 2];
    const wq = flip ? [WB, WA, WD, WC] : [WA, WB, WC, WD]; for (const t of [0, 1, 2, 0, 2, 3]) wp.push(...wq[t]);
    // toldo
    if (Math.random() < .6) { const ac = col(pickM(['#c0392b', '#27ae60', '#2980b9', '#e67e22', '#8e44ad', '#16a085', '#7f8c8d'])); const [ax, az] = [fx + nx * .45, fz + nz * .45]; G.box(ax, gy + 2.45, az, w / 2, .1, .42, c, s, ac, col('#f4f4f0')); }
    // puerta
    const [dx, dz] = [fx + nx * .05 + tx * (w * .3), fz + nz * .05 + tz * (w * .3)]; G.box(dx, gy, dz, .45, 2.2, .04, c, s, col('#3b2a1f'));
    if (!window.__sign0) window.__sign0 = { x: fx + nx * 6, z: fz + nz * 6, yaw: Math.atan2(-nx, -nz) };
    if (k > 140) break;
  }
  window.__shopN = k;
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2)); sg.computeVertexNormals();
  scene.add(new THREE.Mesh(sg, new THREE.MeshLambertMaterial({ map: tex, emissive: 0x222222, side: THREE.DoubleSide })));
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); scene.add(new THREE.Mesh(wg, Object.assign(shopWinMat, { side: THREE.DoubleSide })));
  addMesh(G, matV);
}

// ---------- semáforos ----------
const TL = { nodes: new Map(), mats: [] };
function buildTrafficLights() {
  const pole = new GB(), lamps = [[], []].map(() => ({ r: [], a: [], g: [] }));
  let count = 0;
  for (const n of nodes) {
    if (count >= 34) break;
    const ds = n.e.filter(s => s.drive); if (ds.length < 3 || Math.hypot(n.x - OLD.x, n.z - OLD.z) > 700) continue;
    if (!ds.some(s => /secondary|primary|tertiary/.test(s.type))) continue;
    if ([...TL.nodes.values()].some(o => Math.hypot(o.x - n.x, o.z - n.z) < 45)) continue;
    const o = { x: n.x, z: n.z, ph: Math.random() * 30 }; TL.nodes.set(n.id, o); count++;
    for (const s of ds) {
      const out = s.na === n.id ? 1 : -1, dx = s.dx * out, dz = s.dz * out; // dirección saliendo del cruce
      const grp = Math.abs(dx) > Math.abs(dz) ? 0 : 1; s.tlGrp = s.tlGrp || {}; s.tlGrp[n.id] = grp;
      const off = s.w / 2 + .7, back = Math.min(s.len * .5, s.w / 2 + 4); const x = n.x + dx * back + dz * off, z = n.z + dz * back - dx * off, y = hgt(x, z);
      if (roadHitEx(x, z, .3, s)) continue;
      pole.box(x, y, z, .06, 3.1, .06, 1, 0, col('#2b2b2b')); pole.box(x, y + 2.35, z, .16, .75, .13, dx, dz, col('#1b1b1b')); addCirc(x, z, .15, y + 3);
      const fx = x + dx * .14, fz = z + dz * .14; // las luces miran a los coches que llegan
      for (const [k, yy] of [['r', 2.95], ['a', 2.7], ['g', 2.45]]) lamps[grp][k].push([fx, y + yy, fz]);
    }
  }
  addMesh(pole, matV, true, false);
  const lg = new THREE.SphereGeometry(.085, 8, 6);
  for (let grp = 0; grp < 2; grp++) for (const [k, cOn] of [['r', 0xff2a2a], ['a', 0xffb020], ['g', 0x34ff6a]]) {
    const pts = lamps[grp][k]; if (!pts.length) continue; const mat = new THREE.MeshBasicMaterial({ color: 0x222222 }); const im = new THREE.InstancedMesh(lg, mat, pts.length); const m4 = new THREE.Matrix4();
    pts.forEach((p, i) => { m4.makeTranslation(p[0], p[1], p[2]); im.setMatrixAt(i, m4); }); scene.add(im); TL.mats.push({ grp, k, mat, on: new THREE.Color(cOn), off: new THREE.Color(0x262626) });
  }
}
const TL_CYCLE = 30; // 12 verde, 3 ámbar, 15 rojo
function tlState(grp, ph) { const t = ((performance.now() / 1000 + ph) % TL_CYCLE + (grp ? TL_CYCLE / 2 : 0)) % TL_CYCLE; return t < 12 ? 'g' : t < 15 ? 'a' : 'r'; }
function updTrafficLights() { for (const m of TL.mats) m.mat.color.copy(tlState(m.grp, 0) === m.k ? m.on : m.off); }
function tlRed(s, nodeId) { const o = TL.nodes.get(nodeId); if (!o || !s.tlGrp || s.tlGrp[nodeId] === undefined) return false; return tlState(s.tlGrp[nodeId], 0) !== 'g'; }

// ---------- marquesinas del autobús 551 ----------
const BUS_STOPS = [];
function buildBusStops() {
  const spots = [['Bajada de la Iglesia', { x: 224.5, z: 191.1 }], ['Avenida de Madrid', { x: 470, z: 318 }], ['La Marquesina', POI.corredera], ['Plaza Real', { x: POI.ayto.x - 25, z: POI.ayto.z + 30 }], ['Pelayos de la Presa', { x: PEL.x + 30, z: PEL.z - 30 }], ['Pantano · El Muro', { x: POI.pantano.x - 40, z: POI.pantano.z - 10 }]];
  const G = new GB();
  for (const [name, p0] of spots) {
    const r = nearSeg(p0.x, p0.z, 80, s => s.drive); if (!r) continue; const s = r.s, off = s.w / 2 + 1.6;
    const x = s.ax + s.dx * r.t - s.dz * off, z = s.az + s.dz * r.t + s.dx * off, y = hgt(x, z), c = s.dx, sn = s.dz;
    const P = (lx, lz) => [x + lx * c - lz * sn, z + lx * sn + lz * c];
    for (const lx of [-1.6, 1.6]) { const [px, pz] = P(lx, .55); G.box(px, y, pz, .05, 2.5, .05, c, sn, col('#9aa3a8')); }
    { const [px, pz] = P(0, .55); G.box(px, y + 2.5, pz, 1.8, .08, .75, c, sn, col('#1d6b3a')); G.box(px, y + .45, pz, 1.4, .08, .25, c, sn, col('#9aa3a8')); }
    { const [px, pz] = P(0, .95); G.box(px, y + .2, pz, 1.6, 2.2, .03, c, sn, col('#b8d4e3')); }
    const [bx, bz] = P(1.25, .9), board = wallSign('551 · MADRID (Príncipe Pío)\nPELAYOS · EL TIEMBLO\nPRÓXIMO: 4 min', bx, y + 1.9, bz, Math.atan2(-sn, c) + Math.PI, 1.3, .6, '#ffd23f', '#111');
    const sgn = textSprite('551 · ' + name, .5, '#fff', 'rgba(29,107,58,.92)'); const [sx, sz] = P(-1.6, .55); sgn.position.set(sx, y + 3.2, sz); scene.add(sgn); labels.push(sgn);
    addCirc(x, z, .6, y + 2.5);
    const st = { name, x: x - sn * -.2, z: z + c * -.2, board }; BUS_STOPS.push(st);
    DOORS.push({ id: 'bus_' + BUS_STOPS.length, x: st.x, z: st.z, r: 2.4, label: 'Coger el autobús 551 (2,50 €)', short: 'BUS', act: () => busDlg(st) });
  }
  addMesh(G, matV);
}
function busDlg(st) {
  openDlg({ name: 'Parada del 551 · ' + st.name, text: 'Interurbano 551 · Madrid (Príncipe Pío) – San Martín – Pelayos – El Tiemblo. ¿A qué parada vas? Billete: 2,50 €.', opts: [...BUS_STOPS.filter(b => b !== st).map(b => [b.name, () => { closeDlg(); fastTravel(b.x, b.z, 2.5, 'Viajas en el 551 hasta ' + b.name); }]), ['Esperar a otro', closeDlg]] });
}
function fastTravel(x, z, cost, msg) {
  if (S.mission) return hint('No puedes viajar rápido en mitad de una misión', 2.5);
  if (S.wanted > 0) return hint('Con la policía detrás no hay viaje rápido', 2.5);
  if (S.money < cost) return hint('No te llega: cuesta ' + cost.toLocaleString('es-ES') + ' €', 2.5);
  S.money -= cost; updMoney(); save(); const f = $('fade'); f.classList.add('on');
  setTimeout(() => {
    const p = roadPointNear({ x, z }); const d = Math.hypot(p.x - player.x, p.z - player.z);
    if (player.car) { const c = player.car; c.x = p.x; c.z = p.z; c.vx = c.vz = 0; placeCar(c); player.x = p.x; player.z = p.z; } else { player.x = p.x; player.z = p.z; player.y = hgt(p.x, p.z); }
    clockT = (clockT + DAY_LEN * Math.min(.08, d / 30000)) % DAY_LEN; camS.tx = undefined; f.classList.remove('on'); hint(msg, 3);
  }, 700);
}

// ---------- mapa: buscador, marcar destino y viaje rápido ----------
let mapSel = null, placeIndex = null;
function buildPlaceIndex() {
  const out = [], seen = new Set();
  for (const k in POI) { const p = POI[k]; if (!p.name || p.kind === 'q' || seen.has(p.name)) continue; seen.add(p.name); out.push({ n: p.name, t: p.kind === 'shop' ? 'Local' : 'Lugar', x: p.x, z: p.z }); }
  for (const c of CHARS) if (!c.room && !c.moto && c.hx !== undefined && !seen.has(c.name)) { seen.add(c.name); out.push({ n: c.name, t: 'Persona', x: c.hx, z: c.hz }); }
  for (const st of BUS_STOPS) out.push({ n: 'Parada 551 · ' + st.name, t: 'Autobús', x: st.x, z: st.z });
  const streets = new Map(); for (const s of segs) { if (!s.name || !s.drive) continue; const e = streets.get(s.name); if (!e || s.len > e.len) streets.set(s.name, { len: s.len, x: s.ax + s.dx * s.len / 2, z: s.az + s.dz * s.len / 2 }); }
  for (const [n, e] of streets) out.push({ n, t: 'Calle', x: e.x, z: e.z });
  placeIndex = out;
}
const norm = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function renderMapSearch() {
  if (!placeIndex) buildPlaceIndex();
  const q = norm($('mapQ').value.trim()), L = $('mapRes'); L.innerHTML = '';
  const list = q ? placeIndex.filter(p => norm(p.n).includes(q)).slice(0, 8) : placeIndex.filter(p => p.t !== 'Calle').slice(0, 6);
  for (const p of list) { const b = document.createElement('button'); b.className = 'mres'; b.innerHTML = '<b></b><small></small>'; b.querySelector('b').textContent = p.n; b.querySelector('small').textContent = p.t + ' · ' + (Math.hypot(p.x - player.x, p.z - player.z) / 1000).toFixed(1).replace('.', ',') + ' km'; b.onclick = () => selectPlace(p); L.append(b); }
}
function selectPlace(p) {
  mapSel = p; $('mapDest').innerHTML = '<b></b><small></small>'; $('mapDest').querySelector('b').textContent = p.n; $('mapDest').querySelector('small').textContent = p.t + ' · ' + (Math.hypot(p.x - player.x, p.z - player.z) / 1000).toFixed(1).replace('.', ',') + ' km en línea recta';
  $('mapMark').disabled = $('mapFast').disabled = false; const cost = Math.max(5, Math.round(Math.hypot(p.x - player.x, p.z - player.z) / 60)); $('mapFast').textContent = 'VIAJE RÁPIDO (taxi ' + cost + ' €)'; mapSel.cost = cost;
}
function wireMapSearch() {
  $('mapQ').addEventListener('input', renderMapSearch); $('mapQ').addEventListener('keydown', e => e.stopPropagation());
  $('mapMark').onclick = () => { if (!mapSel) return; const r = nearSeg(mapSel.x, mapSel.z, 80, s => s.drive); const p = r ? { x: r.s.ax + r.s.dx * r.t, z: r.s.az + r.s.dz * r.t } : mapSel; customRoute = { x: p.x, z: p.z, t: 1e9, user: true }; routeTimer = 0; $('mapInfo').textContent = 'Destino: ' + mapSel.n; drawBigMap(); beep(880, .08, 'triangle', .2); };
  $('mapFast').onclick = () => { if (!mapSel) return; $('ovMap').classList.remove('on'); fastTravel(mapSel.x, mapSel.z, mapSel.cost, 'El taxi te deja en ' + mapSel.n); };
}

// ---------- arranque y bucle ----------
function buildBlock8() { buildSkyExtras(); buildShopSigns(); buildTrafficLights(); buildBusStops(); wireMapSearch(); }
function updBlock8(dt) {
  updSkyExtras(dt); updTrafficLights();
  shopWinMat.color.setRGB(lerp(.14, .95, nightK * .9), lerp(.2, .78, nightK * .9), lerp(.24, .45, nightK * .9));
  if (Math.floor(performance.now() / 1000) % 15 === 0) for (const b of BUS_STOPS) if (!b.upd || performance.now() - b.upd > 14000) { b.upd = performance.now(); }
}
// =====================================================================
//  BLOQUE 9 · Flechas en el móvil, rueda de armas y consumibles en PC,
//  menú arriba, billar y máquina recreativa jugables, y tu música
// =====================================================================
// ---------- flechas táctiles ----------
const dp = { x: 0, y: 0, keys: {} };
function setCtl(mode) { S.ctl = mode; save(); document.body.classList.toggle('dpad', mode === 'flechas'); $('mCtl').textContent = 'Controles: ' + (mode === 'flechas' ? 'flechas' : 'joystick'); }
function wireDpad() {
  for (const b of document.querySelectorAll('#dpad button')) {
    const k = b.dataset.d;
    const on = e => { e.preventDefault(); dp.keys[k] = true; b.classList.add('on'); recalc(); try { b.setPointerCapture(e.pointerId); } catch (er) { } };
    const off = e => { dp.keys[k] = false; b.classList.remove('on'); recalc(); };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
  }
  function recalc() { dp.x = (dp.keys.r ? 1 : 0) - (dp.keys.l ? 1 : 0); dp.y = (dp.keys.u ? 1 : 0) - (dp.keys.d ? 1 : 0); }
  $('mCtl').onclick = () => setCtl(S.ctl === 'flechas' ? 'joystick' : 'flechas');
  setCtl(S.ctl || 'joystick');
}
// ---------- armas con la rueda y consumibles ----------
function cycleWeapDir(dir) { const order = ['puno', 'porra', 'taser', 'pistola'].filter(w => w === 'puno' || S.weap[w]); if (order.length < 2) return; equip(order[(order.indexOf(S.eq) + dir + order.length) % order.length]); beep(520, .03, 'triangle', .08); }
const CONS_K = ['comida', 'bebida', 'droga'];
function consList() { return Object.keys(S.inv).filter(k => S.inv[k] > 0 && ITEMS[k] && CONS_K.includes(ITEMS[k].k)); }
function cycleCons(dir = 1) { const L = consList(); if (!L.length) { S.qc = null; updConsHUD(); return hint('No llevas nada que comer, beber o tomar', 1.8); } const i = L.indexOf(S.qc); S.qc = L[(i + dir + L.length) % L.length]; updConsHUD(); beep(660, .03, 'triangle', .08); }
function useCons() { const L = consList(); if (!S.qc || !S.inv[S.qc]) S.qc = L[0]; if (!S.qc) return hint('No llevas consumibles', 1.6); useItem(S.qc); if (!S.inv[S.qc]) S.qc = consList()[0] || null; updConsHUD(); }
function updConsHUD() {
  const e = $('cons'); const L = consList(); if (!L.length) { e.style.display = 'none'; return; } if (!S.qc || !S.inv[S.qc]) S.qc = L[0];
  e.style.display = ''; $('consN').textContent = ITEMS[S.qc].n + ' ×' + S.inv[S.qc]; $('consK').textContent = TOUCH ? 'USAR' : 'Z usar · X cambiar';
}
// ---------- tu música (archivos tuyos, se guardan en este navegador) ----------
const myTracks = [];
function idb() { return new Promise((res, rej) => { try { const r = indexedDB.open('vw-music', 1); r.onupgradeneeded = () => r.result.createObjectStore('t', { autoIncrement: true }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }); }
async function loadMyMusic() { try { const db = await idb(); const tx = db.transaction('t'), st = tx.objectStore('t'); const req = st.openCursor(); req.onsuccess = () => { const c = req.result; if (!c) return; myTracks.push({ name: c.value.name, url: URL.createObjectURL(c.value.blob) }); c.continue(); }; } catch (e) { } }
async function addMyMusic(files) {
  let n = 0; let db = null; try { db = await idb(); } catch (e) { }
  for (const f of files) { if (!f.type.startsWith('audio')) continue; const name = f.name.replace(/\.[^.]+$/, ''); myTracks.push({ name, url: URL.createObjectURL(f) }); n++; if (db) try { db.transaction('t', 'readwrite').objectStore('t').add({ name, blob: f }); } catch (e) { } }
  hint(n ? `${n} canción${n > 1 ? 'es' : ''} añadida${n > 1 ? 's' : ''} a «Mi música»` : 'No eran archivos de audio', 2.5); renderRadioApp();
}
async function clearMyMusic() { myTracks.length = 0; try { const db = await idb(); db.transaction('t', 'readwrite').objectStore('t').clear(); } catch (e) { } renderRadioApp(); }
function renderRadioApp() {
  const L = $('radioL'); if (!L) return; L.innerHTML = '';
  RADIO.forEach((st, i) => { const b = document.createElement('button'); b.className = 'sb' + (i === radioI ? ' sel' : ''); b.textContent = (i === radioI ? '► ' : '') + st.n; b.onclick = () => { setRadio(i); renderRadioApp(); }; L.append(b); });
  const d = document.createElement('div'); d.className = 'jrow'; d.innerHTML = '<b>Mi música</b><br><small></small>'; d.querySelector('small').textContent = myTracks.length ? myTracks.length + ' canciones tuyas guardadas en este navegador' : 'Añade canciones de tu móvil u ordenador (MP3). Solo suenan aquí, no se suben a ningún sitio.'; L.append(d);
  const lab = document.createElement('label'); lab.className = 'sb'; lab.textContent = 'Añadir mis canciones'; const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'audio/*'; inp.multiple = true; inp.style.display = 'none'; inp.onchange = () => addMyMusic([...inp.files]); lab.append(inp); L.append(lab);
  if (myTracks.length) { const c = document.createElement('button'); c.className = 'sb'; c.textContent = 'Borrar mis canciones'; c.onclick = clearMyMusic; L.append(c); }
  const cr = document.createElement('div'); cr.className = 'jrow'; cr.innerHTML = '<small>Música de Sierra Oeste FM y Radio Pantano: Tanner Helland, licencia CC BY 4.0 (tannerhelland.com/music). Las demás emisoras son música generada por el juego.</small>'; L.append(cr);
  const np = $('radioNow'); if (np) np.textContent = radioI ? '► ' + (radioNow || RADIO[radioI].n) : 'Radio apagada';
}
// ---------- menú arriba con atajos ----------
function wireMenu2() {
  if (!TOUCH) for (const [id, k] of [['mPhone', 'P'], ['mInv', 'I'], ['mMap', 'M'], ['mMis', 'J'], ['mCam', 'C']]) { const b = $(id); if (b && !b.dataset.k) { b.dataset.k = k; const s = document.createElement('kbd'); s.textContent = k; b.append(s); } }
  document.addEventListener('pointerdown', e => { if (document.body.classList.contains('menuopen') && !e.target.closest('#menu')) document.body.classList.remove('menuopen'); }, true);
}
// ---------- minijuegos: billar y recreativa ----------
let mg = null;
function openGame(kind, free) {
  if (document.pointerLockElement) document.exitPointerLock();
  if (!free) { if (S.money < 1) return hint('Necesitas 1 € para jugar', 2); S.money -= 1; updMoney(); save(); }
  const cv = $('mgC'), W = kind === 'billar' ? 800 : 480, H = kind === 'billar' ? 420 : 640; cv.width = W; cv.height = H;
  mg = kind === 'billar' ? poolInit() : arcInit(); mg.kind = kind; mg.W = W; mg.H = H; mg.ctx = cv.getContext('2d');
  $('ovGame').classList.add('on'); $('ovGame').classList.toggle('tall', kind !== 'billar'); $('mgT').textContent = kind === 'billar' ? 'Billar' : 'Ladrillazo · Rompe el muro de Pelayos';
}
function closeGame() { if (!mg) return; const m = mg; mg = null; $('ovGame').classList.remove('on'); if (m.end) m.end(); }
function mgPos(e) { const r = $('mgC').getBoundingClientRect(); return { x: (e.clientX - r.left) * mg.W / r.width, y: (e.clientY - r.top) * mg.H / r.height }; }
// billar
function poolInit() {
  const balls = [{ x: 200, y: 210, vx: 0, vy: 0, c: '#f5f5f0', cue: true }];
  const cols = ['#f1c40f', '#2980b9', '#c0392b', '#8e44ad', '#e67e22', '#27ae60', '#111111']; let k = 0;
  for (let row = 0; row < 4 && k < 7; row++) for (let i = 0; i <= row && k < 7; i++) balls.push({ x: 560 + row * 20, y: 210 + (i - row / 2) * 22.5, vx: 0, vy: 0, c: cols[k++] });
  return { balls, shots: 0, max: 14, potted: 0, aim: null, msg: 'Arrastra hacia atrás desde la bola blanca y suelta para tirar', end() { } };
}
const POCKETS = [[30, 30], [400, 22], [770, 30], [30, 390], [400, 398], [770, 390]];
function poolStep(dt) {
  const B = mg.balls, R = 11; let moving = false;
  for (let s = 0; s < 4; s++) {
    for (const b of B) { if (b.out) continue; b.x += b.vx * dt / 4; b.y += b.vy * dt / 4; const f = Math.exp(-1.1 * dt / 4); b.vx *= f; b.vy *= f; if (Math.hypot(b.vx, b.vy) < 6) { b.vx = b.vy = 0; } else moving = true;
      if (b.x < 30 + R) { b.x = 30 + R; b.vx = -b.vx * .85; } if (b.x > 770 - R) { b.x = 770 - R; b.vx = -b.vx * .85; } if (b.y < 30 + R) { b.y = 30 + R; b.vy = -b.vy * .85; } if (b.y > 390 - R) { b.y = 390 - R; b.vy = -b.vy * .85; }
      for (const [px, py] of POCKETS) if (Math.hypot(b.x - px, b.y - py) < 21) { b.out = true; b.vx = b.vy = 0; if (b.cue) { mg.msg = '¡Blanca dentro! Falta.'; mg.scratch = true; } else { mg.potted++; beep(300, .08, 'sine', .2); mg.msg = '¡Dentro! ' + mg.potted + '/7'; } }
    }
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j]; if (a.out || b.out) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d < 2 * R && d > 0) { const nx = dx / d, ny = dy / d, ov = 2 * R - d; a.x -= nx * ov / 2; a.y -= ny * ov / 2; b.x += nx * ov / 2; b.y += ny * ov / 2; const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (rv < 0) { a.vx += rv * nx; a.vy += rv * ny; b.vx -= rv * nx; b.vy -= rv * ny; if (-rv > 60) beep(900, .02, 'square', .05); } } }
  }
  if (!moving && mg.rolling) { mg.rolling = false; const cue = B[0]; if (cue.out) { cue.out = false; cue.x = 200; cue.y = 210; }
    if (mg.potted >= 7) { const pay = 40 + (mg.max - mg.shots) * 8; S.money += pay; updMoney(); save(); mg.msg = `¡Mesa limpia en ${mg.shots} tiros! +${pay} €`; mg.over = true; beep(880, .2, 'triangle', .2); }
    else if (mg.shots >= mg.max) { mg.msg = `Se acabaron los tiros: ${mg.potted}/7. +${mg.potted * 3} €`; S.money += mg.potted * 3; updMoney(); save(); mg.over = true; } }
}
function poolDraw() {
  const g = mg.ctx; g.fillStyle = '#4a2c17'; g.fillRect(0, 0, 800, 420); g.fillStyle = '#1e7a3a'; g.fillRect(30, 30, 740, 360);
  g.strokeStyle = 'rgba(255,255,255,.15)'; g.beginPath(); g.moveTo(200, 30); g.lineTo(200, 390); g.stroke();
  for (const [px, py] of POCKETS) { g.fillStyle = '#0b0b0b'; g.beginPath(); g.arc(px, py, 19, 0, 7); g.fill(); }
  for (const b of mg.balls) { if (b.out) continue; g.fillStyle = b.c; g.beginPath(); g.arc(b.x, b.y, 11, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(b.x - 3, b.y - 4, 3.5, 0, 7); g.fill(); }
  const cue = mg.balls[0];
  if (mg.aim && !mg.rolling && !mg.over) { const dx = cue.x - mg.aim.x, dy = cue.y - mg.aim.y, d = Math.min(220, Math.hypot(dx, dy)); const nx = dx / (Math.hypot(dx, dy) || 1), ny = dy / (Math.hypot(dx, dy) || 1);
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(cue.x, cue.y); g.lineTo(cue.x + nx * 320, cue.y + ny * 320); g.stroke(); g.setLineDash([]);
    g.strokeStyle = '#d8b07a'; g.lineWidth = 6; g.beginPath(); g.moveTo(cue.x - nx * (16 + d * .4), cue.y - ny * (16 + d * .4)); g.lineTo(cue.x - nx * (200 + d * .4), cue.y - ny * (200 + d * .4)); g.stroke(); g.lineWidth = 1;
    g.fillStyle = '#ffd23f'; g.fillRect(40, 400, d / 220 * 200, 10); }
  $('mgS').textContent = `Bolas ${mg.potted}/7 · Tiros ${mg.shots}/${mg.max} · ${mg.msg}`;
}
// recreativa: Ladrillazo
function arcInit() {
  const bricks = []; const C = ['#f4d03f', '#7d3c98', '#e74c3c', '#e67e22', '#27ae60', '#3498db'];
  for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) bricks.push({ x: 20 + c * 55, y: 70 + r * 24, w: 50, h: 18, c: C[r], hp: r === 0 ? 2 : 1 });
  return { bricks, px: 240, ball: { x: 240, y: 560, vx: 0, vy: 0, stuck: true }, lives: 3, score: 0, level: 1, msg: 'Toca o pulsa ESPACIO para lanzar', end() { const best = +(localStorage.getItem('vw-arc') || 0); if (this.score > best) try { localStorage.setItem('vw-arc', this.score); } catch (e) { } const pay = Math.min(40, Math.floor(this.score / 25)); if (pay) { S.money += pay; updMoney(); save(); hint('Ladrillazo: ' + this.score + ' puntos · +' + pay + ' €', 3); } } };
}
function arcStep(dt) {
  const b = mg.ball; if (mg.keyL) mg.px -= 520 * dt; if (mg.keyR) mg.px += 520 * dt; mg.px = clamp(mg.px, 45, 435);
  if (b.stuck) { b.x = mg.px; b.y = 584; return; }
  b.x += b.vx * dt; b.y += b.vy * dt;
  if (b.x < 8) { b.x = 8; b.vx = Math.abs(b.vx); } if (b.x > 472) { b.x = 472; b.vx = -Math.abs(b.vx); } if (b.y < 8) { b.y = 8; b.vy = Math.abs(b.vy); }
  if (b.y > 586 && b.y < 600 && Math.abs(b.x - mg.px) < 48 && b.vy > 0) { const k = (b.x - mg.px) / 48, sp = Math.hypot(b.vx, b.vy) * 1.01; b.vx = sp * Math.sin(k * 1.1); b.vy = -sp * Math.cos(k * 1.1); beep(440, .03, 'square', .06); }
  if (b.y > 650) { mg.lives--; beep(110, .3, 'sawtooth', .1); if (mg.lives <= 0) { mg.over = true; mg.msg = 'GAME OVER · ' + mg.score + ' puntos'; } else { b.stuck = true; mg.msg = 'Te quedan ' + mg.lives + ' vidas'; } }
  for (const br of mg.bricks) { if (br.hp <= 0) continue; if (b.x > br.x - 7 && b.x < br.x + br.w + 7 && b.y > br.y - 7 && b.y < br.y + br.h + 7) { br.hp--; const ox = Math.min(b.x - (br.x - 7), br.x + br.w + 7 - b.x), oy = Math.min(b.y - (br.y - 7), br.y + br.h + 7 - b.y); if (ox < oy) b.vx = -b.vx; else b.vy = -b.vy; mg.score += br.hp ? 5 : 10; beep(700 + br.y * 2, .03, 'square', .06); break; } }
  if (mg.bricks.every(br => br.hp <= 0)) { mg.level++; mg.score += 100; const n = arcInit(); mg.bricks = n.bricks; b.stuck = true; mg.msg = '¡Muro de Pelayos derribado! Nivel ' + mg.level; }
}
function arcLaunch() { const b = mg.ball; if (mg.over) return; if (b.stuck) { b.stuck = false; const sp = 330 + mg.level * 40; b.vx = sp * .5; b.vy = -sp * .86; mg.msg = ''; } }
function arcDraw() {
  const g = mg.ctx; g.fillStyle = '#0d0b1a'; g.fillRect(0, 0, 480, 640);
  g.fillStyle = '#ff6ad5'; g.font = 'bold 20px "Barlow Condensed", sans-serif'; g.textAlign = 'left'; g.fillText('PUNTOS ' + mg.score, 14, 34); g.textAlign = 'right'; g.fillText('VIDAS ' + '♥'.repeat(mg.lives) + 'RÉCORD ' + Math.max(mg.score, +(localStorage.getItem('vw-arc') || 0)), 466, 34);
  for (const br of mg.bricks) if (br.hp > 0) { g.fillStyle = br.c; g.fillRect(br.x, br.y, br.w, br.h); if (br.hp > 1) { g.strokeStyle = '#fff'; g.strokeRect(br.x + 2, br.y + 2, br.w - 4, br.h - 4); } }
  g.fillStyle = '#5ec8ff'; g.fillRect(mg.px - 44, 592, 88, 10); g.fillStyle = '#fff'; g.beginPath(); g.arc(mg.ball.x, mg.ball.y, 7, 0, 7); g.fill();
  if (mg.msg) { g.fillStyle = '#fff'; g.font = 'bold 22px "Barlow Condensed", sans-serif'; g.textAlign = 'center'; g.fillText(mg.msg, 240, 380); }
  $('mgS').textContent = mg.over ? 'Pulsa Salir para cobrar el premio' : '←/→ o mueve el dedo · ESPACIO o toca para lanzar';
}
function wireGames() {
  const cv = $('mgC');
  cv.addEventListener('pointerdown', e => { if (!mg) return; e.preventDefault(); const p = mgPos(e); if (mg.kind === 'billar') { if (!mg.rolling && !mg.over) mg.aim = p; } else { mg.px = p.x; arcLaunch(); } try { cv.setPointerCapture(e.pointerId); } catch (er) { } });
  cv.addEventListener('pointermove', e => { if (!mg) return; const p = mgPos(e); if (mg.kind === 'billar') { if (mg.aim) mg.aim = p; } else mg.px = p.x; });
  cv.addEventListener('pointerup', e => { if (!mg || mg.kind !== 'billar' || !mg.aim) return; const cue = mg.balls[0], dx = cue.x - mg.aim.x, dy = cue.y - mg.aim.y, d = Math.min(220, Math.hypot(dx, dy)); mg.aim = null; if (d < 8) return; const nx = dx / Math.hypot(dx, dy), ny = dy / Math.hypot(dx, dy); cue.vx = nx * d * 5.2; cue.vy = ny * d * 5.2; mg.shots++; mg.rolling = true; mg.msg = ''; beep(180, .06, 'sine', .25); });
  $('mgX').onclick = closeGame; $('mgR').onclick = () => { const k = mg && mg.kind; closeGame(); if (k) openGame(k); };
  addEventListener('keydown', e => { if (!mg) return; if (e.code === 'Escape') { closeGame(); return; } if (mg.kind !== 'billar') { if (e.code === 'ArrowLeft' || e.code === 'KeyA') mg.keyL = true; if (e.code === 'ArrowRight' || e.code === 'KeyD') mg.keyR = true; if (e.code === 'Space') arcLaunch(); } e.stopPropagation(); }, true);
  addEventListener('keyup', e => { if (!mg) return; if (e.code === 'ArrowLeft' || e.code === 'KeyA') mg.keyL = false; if (e.code === 'ArrowRight' || e.code === 'KeyD') mg.keyR = false; }, true);
}
let mgLast = 0;
function mgLoop(t) { requestAnimationFrame(mgLoop); if (!mg) { mgLast = t; return; } const dt = Math.min(.033, (t - mgLast) / 1000 || .016); mgLast = t; if (mg.kind === 'billar') { poolStep(dt); poolDraw(); } else { arcStep(dt); arcDraw(); } }
requestAnimationFrame(mgLoop);
function arcadeCabinet(room, x, z, yaw) {
  const G = new GB(), c = Math.cos(yaw), s = Math.sin(yaw), y = IY;
  G.box(x, y, z, .35, 1.75, .38, c, s, col('#1b1342'), col('#2a1f5c')); G.box(x - s * .3, y + .95, z + c * .3, .33, .06, .12, c, s, col('#111'));
  addMesh(G, matV, false);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.55, .45), new THREE.MeshBasicMaterial({ color: 0x2bd9ff })); scr.position.set(x - s * .39, y + 1.35, z + c * .39); scr.rotation.y = yaw + Math.PI; scene.add(scr); blinkers.push({ m: scr.material, k: 'slot' });
  const lb = wallSign('LADRILLAZO', x - s * .4, y + 1.75, z + c * .4, yaw + Math.PI, .6, .16, '#ff6ad5', '#111');
  DOORS.push({ room, x: x - s * .9, z: z + c * .9, r: 1.6, label: 'Jugar al Ladrillazo (1 €)', short: 'JUGAR', act: () => openGame('arcade') });
}
function buildGames() {
  const C = ROOMS.cueva; if (C) { DOORS.push({ room: 'cueva', x: C.ox + 3, z: C.oz + .7, r: 1.8, label: 'Jugar al billar (1 €)', short: 'BILLAR', act: () => openGame('billar') }); arcadeCabinet('cueva', C.ox - 6.1, C.oz + 4.2, -Math.PI / 2); }
  const K = ROOMS.kebab; if (K) arcadeCabinet('kebab', K.ox - 3.6, K.oz - .2, -Math.PI / 2);
  const O = ROOMS.ortiz; if (O) arcadeCabinet('ortiz', O.ox + 5.2, O.oz + 1, Math.PI / 2);
  const P = ROOMS.presa; if (P) arcadeCabinet('presa', P.ox + 4.6, P.oz + 1.5, Math.PI / 2);
}
// ---------- arranque ----------
function buildBlock9() { wireDpad(); wireMenu2(); wireGames(); buildGames(); loadMyMusic(); updConsHUD(); }
let consT = 0;
function updBlock9(dt) { consT -= dt; if (consT <= 0) { consT = .5; updConsHUD(); } }
// =====================================================================
//  BLOQUE 10 · Inmobiliaria «Hogares» y casas con interior jugable
// =====================================================================
const HOUSES = [
  { id: 'casa_corredera', room: 'h_estudio', name: 'Estudio en la Corredera Alta', price: 3000, desc: 'Un estudio pequeño: cama, cocina americana y tele. Para empezar.' },
  { id: 'piso_plaza', room: 'h_piso', name: 'Piso en la Plaza Real', price: 5500, desc: 'Dos habitaciones, salón con sofá, cocina y ducha. Vistas a la iglesia.' },
  { id: 'casa_pilar', room: 'h_casa', name: 'Casa de pueblo en la Calle del Pilar', price: 8500, desc: 'Casa de piedra con chimenea, cocina grande, armario y consola en el salón.' },
  { id: 'atico', room: 'h_atico', name: 'Ático con vistas al castillo', price: 12000, desc: 'Ático moderno con terraza, cama de matrimonio, cine en casa y recreativa.' },
  { id: 'chalet', room: 'h_chalet', name: 'Chalet junto al Pantano', price: 16000, desc: 'El sueño: salón enorme, billar, piscina, barbacoa y garaje.' },
];
PROPS.push({ id: 'casa_pilar', name: 'Casa de pueblo en la Calle del Pilar', price: 8500, kind: 'casa', p: () => ({ x: -70, z: 20 }) }, { id: 'atico', name: 'Ático con vistas al castillo', price: 12000, kind: 'casa', p: () => ({ x: POI.castillo.x + 40, z: POI.castillo.z + 45 }) });
for (const h of HOUSES) { const p = PROPS.find(q => q.id === h.id); if (p) { p.price = h.price; p.name = h.name; p.room = h.room; } }
Object.assign(ROOM_NAMES, { hogares: 'Hogares · Inmobiliaria (Marco)', h_estudio: 'Tu estudio', h_piso: 'Tu piso', h_casa: 'Tu casa de pueblo', h_atico: 'Tu ático', h_chalet: 'Tu chalet' });
// ---------- muebles ----------
function rug(G, x, z, w, d, c) { G.box(x, IY, z, w, .015, d, 1, 0, col(c)); }
function bed(G, x, z, ang, dbl) { const c = Math.cos(ang), s = Math.sin(ang), w = dbl ? .8 : .5, P = (lx, lz) => [x + lx * c - lz * s, z + lx * s + lz * c];
  G.box(x, IY, z, w, .42, 1.05, c, s, col('#6d4c41')); { const [a, b] = P(0, .02); G.box(a, IY + .42, b, w - .03, .14, 1, c, s, col('#ecf0f1')); }
  { const [a, b] = P(0, -.35); G.box(a, IY + .56, b, w - .06, .06, .6, c, s, col(dbl ? '#2c3e50' : '#c0392b')); } { const [a, b] = P(0, .82); G.box(a, IY + .56, b, w - .12, .1, .18, c, s, col('#ffffff')); }
  { const [a, b] = P(0, 1.08); G.box(a, IY, b, w, 1.05, .05, c, s, col('#5d4037')); } }
function sofa(G, x, z, ang, c1 = '#34495e', w = 1.1) { const c = Math.cos(ang), s = Math.sin(ang), P = (lx, lz) => [x + lx * c - lz * s, z + lx * s + lz * c];
  G.box(x, IY, z, w, .42, .42, c, s, col(c1)); { const [a, b] = P(0, -.38); G.box(a, IY + .42, b, w, .42, .1, c, s, col(c1)); } for (const e of [-1, 1]) { const [a, b] = P(e * (w - .08), 0); G.box(a, IY + .42, b, .08, .2, .42, c, s, col(c1)); } }
function tvSet(G, room, x, z, ang, big) { const c = Math.cos(ang), s = Math.sin(ang); G.box(x, IY, z, big ? .9 : .6, .45, .22, c, s, col('#2b2b2b'));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(big ? 1.7 : 1.1, big ? .95 : .62), new THREE.MeshBasicMaterial({ color: 0x1d3557 })); scr.position.set(x + s * .05, IY + (big ? 1.05 : .85), z + c * .05); scr.rotation.y = ang; scene.add(scr); neonMats.push({ m: scr.material, k: 'tv' });
  G.box(x, IY + .45, z, big ? .87 : .57, big ? .52 : .35, .03, c, s, col('#111'));
  DOORS.push({ room, x: x + Math.sin(ang) * 1.4, z: z + Math.cos(ang) * 1.4, r: 1.3, label: 'Ver la tele', short: 'TELE', act: watchTV }); }
function kitchen(G, room, x, z, ang, len = 2.4) { const c = Math.cos(ang), s = Math.sin(ang), P = (lx, lz) => [x + lx * c - lz * s, z + lx * s + lz * c];
  G.box(x, IY, z, len / 2, .9, .3, c, s, col('#ecf0f1'), col('#7f8c8d')); { const [a, b] = P(-len / 4, 0); G.box(a, IY + .9, b, .25, .02, .2, c, s, col('#222')); } { const [a, b] = P(len / 4, 0); G.box(a, IY + .9, b, .22, .03, .16, c, s, col('#b0bec5')); }
  { const [a, b] = P(-len / 2 - .38, 0); G.box(a, IY, b, .34, 1.85, .32, c, s, col('#dfe6e9')); G.box(a + Math.sin(ang) * .33, IY + 1.2, b + Math.cos(ang) * .33, .02, .2, .02, c, s, col('#888')); const [fx, fz] = P(-len / 2 - .38, 1.1); DOORS.push({ room, x: fx, z: fz, r: 1.2, label: 'Abrir la nevera', short: 'NEVERA', act: fridge }); }
  { const [a, b] = P(0, -.05); G.box(a, IY + 1.55, b, len / 2, .6, .18, c, s, col('#d7ccc8')); } }
function wardrobe(G, room, x, z, ang) { const c = Math.cos(ang), s = Math.sin(ang); G.box(x, IY, z, .6, 2.1, .3, c, s, col('#8d6e63')); G.box(x + s * .31, IY + 1, z + c * .31, .01, 1.9, .005, c, s, col('#5d4037'));
  DOORS.push({ room, x: x + s * 1.1, z: z + c * 1.1, r: 1.2, label: 'Abrir el armario (cambiarte de ropa)', short: 'ARMARIO', act: wardrobeDlg }); }
function shower(G, room, x, z) { G.box(x, IY, z, .5, .08, .5, 1, 0, col('#ecf0f1')); G.box(x - .5, IY, z, .02, 2.1, .5, 1, 0, col('#bde0fe')); G.box(x, IY + 2, z - .4, .05, .05, .2, 1, 0, col('#9e9e9e'));
  DOORS.push({ room, x: x + .9, z, r: 1.2, label: 'Darte una ducha', short: 'DUCHA', act: showerAct }); }
function bedSpot(room, x, z) { DOORS.push({ room, x, z, r: 1.4, label: 'Usar la cama (dormir o guardar)', short: 'CAMA', act: bedDlg }); }
function consoleSpot(G, room, x, z) { G.box(x, IY + .45, z, .18, .05, .12, 1, 0, col('#1b1b1b')); DOORS.push({ room, x, z: z + 1.3, r: 1.2, label: 'Jugar a la consola (gratis)', short: 'JUGAR', act: () => openGame('arcade', true) }); }
function plant(G, x, z) { G.box(x, IY, z, .2, .35, .2, 1, 0, col('#8d6e63')); G.box(x, IY + .35, z, .3, .7, .3, .7, .7, col('#2e7d32')); }
function winGlow(x, y, z, ry, w = 1.2, h = 1.1) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0xbfe3ff })); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); houseWins.push(m.material); G_WIN_FRAME(x, y, z, ry, w, h); }
const houseWins = [];
function G_WIN_FRAME(x, y, z, ry, w, h) { const f = new THREE.Mesh(new THREE.PlaneGeometry(w + .12, h + .12), new THREE.MeshBasicMaterial({ color: 0xffffff })); f.position.set(x - Math.sin(ry) * .005, y, z - Math.cos(ry) * .005); f.rotation.y = ry; scene.add(f); }
// ---------- acciones dentro de casa ----------
const TV_NEWS = ['Telemadrid: atasco en la Carretera de los Pantanos por un toro suelto', 'Última hora: Marcos Durante anuncia que «esta vez sí» conquista San Martín', 'El tiempo: sol en la Sierra Oeste, posibles tormentas en el Pantano', 'Deportes: el San Martín gana 3-1 a Pelayos en un partido polémico', 'Sucesos: alguien ha pintado «SAN MARTÍN MANDA» en Pelayos. Se desconoce el autor'];
function watchTV() { openDlg({ name: 'Tele', text: pickM(TV_NEWS), opts: [['Cambiar de canal', () => { $('dlgT').textContent = pickM(TV_NEWS); }], ['Tumbarte una hora en el sofá', () => { closeDlg(); fade(); clockT = (clockT + DAY_LEN / 24) % DAY_LEN; S.hp = Math.min(100, S.hp + 15); hint('Una horita de sofá: +15 de salud', 2.5); }], ['Apagar', closeDlg]] }); }
function fridge() {
  const now = Math.floor(performance.now() / 120000);
  if (S.fridgeT === now) return openDlg({ name: 'Nevera', text: 'Está casi vacía. Mañana vas al Carrefour.', opts: [['Cerrar', closeDlg]] });
  openDlg({ name: 'Nevera', text: 'Hay de todo un poco. ¿Qué coges?', opts: [['Un bocata', () => { addItem('bocata'); S.fridgeT = now; closeDlg(); hint('Bocata al inventario', 2); }], ['Una cerveza', () => { addItem('cerveza'); S.fridgeT = now; closeDlg(); hint('Tercio al inventario', 2); }], ['Agua', () => { addItem('agua'); S.fridgeT = now; closeDlg(); }], ['Nada', closeDlg]] });
}
const OUTFITS = [['Camiseta blanca y vaqueros', '#f2f2f2', '#1e3a5f'], ['Chándal negro', '#1b1b1b', '#1b1b1b'], ['Sudadera roja', '#c0392b', '#2c3e50'], ['Camisa de fiesta', '#8e44ad', '#111111'], ['Polo del Atleti… digo, rojiblanco', '#e74c3c', '#ecf0f1'], ['Camiseta verde de cazar (como Furti)', '#4e6b35', '#5d4037'], ['Traje de capo', '#222831', '#222831']];
function wardrobeDlg() { openDlg({ name: 'Armario', text: '¿Qué te pones hoy?', opts: [...OUTFITS.map(([n, sh, pa]) => [n, () => { S.shirt = sh; S.pant = pa; setHair(S.hair || '#2b1d14'); closeDlg(); fade(); hint('Te has cambiado: ' + n.toLowerCase(), 2.2); }]), ['Cerrar', closeDlg]] }); }
function showerAct() { closeDlg(); fade(); S.tox = 0; S.hp = Math.min(100, S.hp + 20); if (typeof fxS !== 'undefined' && fxS.list) fxS.list.length = 0; hint('Duchita: se te pasa el colocón y +20 de salud', 2.5); }
function bedDlg() { openDlg({ name: 'Tu cama', text: '¿Te echas?', opts: [['Dormir hasta la mañana', () => sleepTo(.3)], ['Dormir hasta la noche', () => sleepTo(.86)], ['Guardar la partida', () => { save(); $('dlgT').textContent = 'Partida guardada.'; }], ['Nada', closeDlg]] }); }
// ---------- interiores de las casas ----------
function buildHouses() {
  // Estudio
  { const R = roomShell('h_estudio', 12, 7, 6, '#efe7da', '#9c7b5b', '#fbf8f2'), G = R.G, ox = R.ox, oz = R.oz;
    bed(G, ox - 2.4, oz - 1.7, 0, false); bedSpot('h_estudio', ox - 1.4, oz - .3); kitchen(G, 'h_estudio', ox + 1.6, oz - 2.65, 0, 2); tvSet(G, 'h_estudio', ox + 3.1, oz + .6, -Math.PI / 2, false);
    sofa(G, ox + 1.2, oz + .6, Math.PI / 2, '#7f8c8d', .8); rug(G, ox + 1.9, oz + .6, 1, .8, '#b08968'); plant(G, ox - 3.1, oz + 2.4); finishRoom(R); glow(ox, IY + 3.38, oz, 1.6, .3);
    winGlow(ox - 3.47, IY + 1.6, oz + .6, Math.PI / 2); }
  // Piso
  { const R = roomShell('h_piso', 13, 10, 8, '#f4f1ea', '#b5895f', '#ffffff'), G = R.G, ox = R.ox, oz = R.oz;
    bed(G, ox - 3.9, oz - 2.6, 0, true); bedSpot('h_piso', ox - 2.6, oz - 1); G.box(ox - 2.2, IY, oz - 1, .05, 3.4, 3, 1, 0, col('#e0d8cc')); // tabique
    kitchen(G, 'h_piso', ox + 2.6, oz - 3.65, 0, 3); tableSet(G, ox + 2.8, oz - 1.4, '#c9b38a', '#5d4037', 4);
    sofa(G, ox + .5, oz + 1.8, Math.PI, '#2c3e50', 1.2); rug(G, ox + .5, oz + 1, 1.5, 1, '#c0392b'); tvSet(G, 'h_piso', ox + .5, oz - .3, 0, false);
    wardrobe(G, 'h_piso', ox - 4.6, oz + .8, Math.PI / 2); shower(G, 'h_piso', ox + 4.3, oz + 3.2); plant(G, ox + 4.5, oz + .2);
    finishRoom(R); glow(ox - 2.5, IY + 3.38, oz - 1, 1.4, .3); glow(ox + 2, IY + 3.38, oz, 1.4, .3);
    winGlow(ox + 4.97, IY + 1.6, oz - 1, -Math.PI / 2, 1.4); winGlow(ox - 4.97, IY + 1.6, oz - 2.5, Math.PI / 2);
    wallSign('SAN MARTÍN\n1985', ox - .5, IY + 1.9, oz - 3.97, 0, 1, .7, '#5d4037', '#f5e6c8'); }
  // Casa de pueblo
  { const R = roomShell('h_casa', 14, 12, 9, '#d8c7a6', '#7a5a3a', '#efe2c8'), G = R.G, ox = R.ox, oz = R.oz;
    for (let i = 0; i < 30; i++) G.box(ox - 5.8 + mr(0, 11.6), IY + mr(.2, 3), oz - 4.47, mr(.15, .4), mr(.12, .22), .02, 1, 0, col(pickM(['#b8a682', '#c9b796', '#a8956f'])));
    G.box(ox, IY, oz - 4.1, 1, 1.3, .35, 1, 0, col('#6e6a63')); G.box(ox, IY + .3, oz - 3.9, .6, .6, .2, 1, 0, col('#1a1a1a')); G.box(ox, IY + 1.3, oz - 4.1, 1.15, .12, .42, 1, 0, col('#5d4037'));
    const fire = new THREE.Mesh(new THREE.PlaneGeometry(.9, .45), new THREE.MeshBasicMaterial({ color: 0xff8a2b })); fire.position.set(ox, IY + .55, oz - 3.69); scene.add(fire); blinkers.push({ m: fire.material, k: 'party', i: 0 });
    sofa(G, ox, oz - 1.4, Math.PI, '#6d4c41', 1.3); rug(G, ox, oz - 2.4, 1.6, .9, '#8e3b2f'); tvSet(G, 'h_casa', ox + 4, oz - 3.9, 0, false); consoleSpot(G, 'h_casa', ox + 4, oz - 3.6);
    kitchen(G, 'h_casa', ox - 3.4, oz - 4.15, 0, 3.2); tableSet(G, ox - 3.4, oz - 1.6, '#8d6e63', '#4e342e', 4);
    G.box(ox + 2.2, IY, oz + 1.2, .05, 3.4, 3.3, 1, 0, col('#cbb894')); bed(G, ox + 4.4, oz + 2.4, Math.PI, true); bedSpot('h_casa', ox + 4.4, oz + .8); wardrobe(G, 'h_casa', ox + 5.6, oz - .2, -Math.PI / 2);
    shower(G, 'h_casa', ox - 5.3, oz + 3.6); plant(G, ox - 5.4, oz + .3); plant(G, ox + 1.6, oz - 4); finishRoom(R); glow(ox, IY + 3.38, oz - 1.5, 2, .3); glow(ox + 4, IY + 3.38, oz + 2, 1.2, .3);
    winGlow(ox - 5.97, IY + 1.6, oz - 2, Math.PI / 2); winGlow(ox + 5.97, IY + 1.6, oz + 2.4, -Math.PI / 2); }
  // Ático
  { const R = roomShell('h_atico', 15, 13, 10, '#f7f7f5', '#cfd8dc', '#ffffff'), G = R.G, ox = R.ox, oz = R.oz;
    for (let i = -2; i <= 2; i++) winGlow(ox + i * 2.4, IY + 1.6, oz - 4.97, 0, 2, 2.4);
    bed(G, ox - 5, oz + 2.8, Math.PI, true); bedSpot('h_atico', ox - 5, oz + 1.2); wardrobe(G, 'h_atico', ox - 6.1, oz - .5, Math.PI / 2);
    sofa(G, ox + 1, oz + 1, Math.PI, '#ecf0f1', 1.6); sofa(G, ox + 3.4, oz - .4, -Math.PI / 2, '#ecf0f1', .9); rug(G, ox + 1.5, oz - .2, 2, 1.3, '#1d3557'); tvSet(G, 'h_atico', ox + 1, oz - 2.6, 0, true);
    kitchen(G, 'h_atico', ox + 5, oz + 4.65, Math.PI, 3); G.box(ox + 5, IY, oz + 2.6, 1.2, .95, .5, 1, 0, col('#263238'), col('#eceff1')); for (let i = 0; i < 3; i++) stool(G, ox + 4.2 + i * .8, oz + 1.8, '#111');
    shower(G, 'h_atico', ox - 5.7, oz - 3.9); arcadeCabinet('h_atico', ox + 6.1, oz - 2, Math.PI / 2); plant(G, ox - 1.5, oz - 4.4); plant(G, ox + 6.1, oz - 4.4);
    finishRoom(R); for (const [a, b] of [[-3, -1], [2, 0], [4, 3]]) glow(ox + a, IY + 3.38, oz + b, 1.4, .3);
    wallSign('VISTAS AL CASTILLO', ox - 2, IY + 2.9, oz - 4.95, 0, 2, .3, '#1d3557', '#ffffff'); }
  // Chalet
  { const R = roomShell('h_chalet', 16, 18, 13, '#f3ead8', '#a67c52', '#fffaf0'), G = R.G, ox = R.ox, oz = R.oz;
    for (let i = -3; i <= 3; i++) winGlow(ox + i * 2.5, IY + 1.6, oz - 6.47, 0, 2, 2.2);
    sofa(G, ox - 3, oz - 1, Math.PI, '#5d4037', 1.8); sofa(G, ox - 5.6, oz - 2.6, Math.PI / 2, '#5d4037', 1.1); rug(G, ox - 3, oz - 2.6, 2.2, 1.4, '#7b1e1e'); tvSet(G, 'h_chalet', ox - 3, oz - 6, 0, true);
    G.box(ox + 3.5, IY, oz - 2.5, 1.3, .75, .7, 1, 0, col('#3b2a1f'), col('#1e7a3a')); DOORS.push({ room: 'h_chalet', x: ox + 3.5, z: oz - 1.3, r: 1.6, label: 'Jugar al billar (gratis, es tuyo)', short: 'BILLAR', act: () => openGame('billar', true) });
    kitchen(G, 'h_chalet', ox + 6, oz + 6.15, Math.PI, 4); tableSet(G, ox + 5.5, oz + 3, '#8d6e63', '#3e2723', 6);
    G.box(ox - 2, IY, oz + 3, .05, 3.4, 3.5, 1, 0, col('#e6dcc8')); bed(G, ox - 5.5, oz + 4.6, Math.PI, true); bedSpot('h_chalet', ox - 5.5, oz + 3); wardrobe(G, 'h_chalet', ox - 8.6, oz + 2, Math.PI / 2); shower(G, 'h_chalet', ox - 3, oz + 5.6);
    arcadeCabinet('h_chalet', ox + 8.6, oz - 4, Math.PI / 2); consoleSpot(G, 'h_chalet', ox - 3, oz - 5.7);
    // piscina (se ve por la cristalera)
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.5), new THREE.MeshBasicMaterial({ color: 0x2bb5e8 })); pool.rotation.x = -Math.PI / 2; pool.position.set(ox, IY - .4, oz - 9); scene.add(pool);
    G.box(ox, IY - .6, oz - 9, 4.9, .2, 2.2, 1, 0, col('#e0e0e0')); G.box(ox + 6, IY - .6, oz - 9, 1, .9, .6, 1, 0, col('#555'));
    plant(G, ox + 8.4, oz + 4); plant(G, ox - 8.4, oz - 6); finishRoom(R); for (const [a, b] of [[-3, -2], [3, -2], [5, 4], [-5, 4]]) glow(ox + a, IY + 3.38, oz + b, 1.6, .3);
    wallSign('MI CHALET', ox + 4, IY + 2.8, oz - 6.45, 0, 2.6, .35, '#3e2723', '#f5e6c8'); }
}
// ---------- inmobiliaria Hogares ----------
function buildHogares() {
  const R = roomShell('hogares', 11, 9, 7, '#ffffff', '#cfd8dc', '#ffffff'), G = R.G, ox = R.ox, oz = R.oz;
  G.box(ox, IY, oz - 1.4, 1.3, .75, .5, 1, 0, col('#455a64'), col('#eceff1')); G.box(ox - .4, IY + .75, oz - 1.5, .25, .02, .17, 1, 0, col('#222'));
  for (const sx of [-.6, .6]) { G.box(ox + sx, IY, oz - .4, .25, .45, .25, 1, 0, col('#00897b')); }
  G.box(ox, IY, oz - 2.3, .27, .48, .27, 1, 0, col('#222'));
  plant(G, ox - 4, oz + 2.8); plant(G, ox + 4, oz + 2.8); G.box(ox + 3.6, IY, oz + .5, .4, .8, .5, 1, 0, col('#eceff1'));
  finishRoom(R); glow(ox - 2, IY + 3.38, oz, 1.4, .3); glow(ox + 2, IY + 3.38, oz, 1.4, .3);
  wallSign('HOGARES\nInmobiliaria · San Martín', ox, IY + 2.6, oz - 3.47, 0, 3, .9, '#ffffff', '#00695c');
  HOUSES.forEach((h, i) => wallSign(h.name + '\n' + h.price.toLocaleString('es-ES') + ' €', ox - 4.47, IY + 2.4 - i * .45, oz - 2.2 + i * 1, Math.PI / 2, .95, .38, '#004d40', '#e0f2f1'));
  const a = roomNPC('hogares', ox, oz - 2.1, 0, ['#1c1f2b', '#e0ac83', '#1c1f2b', '#2b1d14'], 'Marco');
  a.g.scale.set(.92, .84, .92); // bajito
  { const tie = new THREE.Mesh(merge([[BOX, M4(0, 1.26, .128, 0, 0, 0, .1, .26, .012), col('#ffffff')], [BOX, M4(0, 1.24, .136, 0, 0, 0, .04, .24, .01), col('#8b0000')]]), matV); a.g.add(tie); } // camisa y corbata
  a.talk = hogaresDlg;
  const d = roadPointNear({ x: -186, z: 138 }); DOORS_POS.hogares = d;
  const g = new THREE.Group(); const ring = new THREE.Mesh(new THREE.TorusGeometry(.9, .07, 6, 24), new THREE.MeshBasicMaterial({ color: 0x5ec8ff })); ring.rotation.x = Math.PI / 2; ring.position.y = .1; g.add(ring);
  const sp = textSprite('HOGARES · INMOBILIARIA', .75, '#fff', 'rgba(0,105,92,.92)'); sp.position.y = 2.6; g.add(sp); g.position.set(d.x, hgt(d.x, d.z), d.z); scene.add(g);
  DOORS.push({ id: 'hogares', x: d.x, z: d.z, r: 2.2, label: 'Entrar en Hogares (inmobiliaria)', short: 'ENTRAR', act: () => enterRoom('hogares') });
  POI.d_hogares = { id: 'd_hogares', name: 'Hogares · Inmobiliaria', x: d.x, z: d.z, kind: 'shop', rp: d };
}
function hogaresDlg() {
  openDlg({ name: 'Marco · Hogares', text: pickM(['Buenas, soy Marco, de Hogares. Traje a medida, casas a medida. ¿Cuál te interesa?', 'Bienvenido. Aquí no vendemos casas, vendemos estilo de vida. ¿Qué buscas?', 'Pase, pase. Siéntese. Tengo justo lo que necesita, aunque usted todavía no lo sepa.']), opts: [...HOUSES.map(h => [(S.props[h.id] ? '✓ ' : '') + h.name + ' · ' + h.price.toLocaleString('es-ES') + ' €', () => houseDlg(h)]), ['Solo miraba', closeDlg]] });
}
function houseDlg(h) {
  const own = S.props[h.id], pr = PROPS.find(p => p.id === h.id);
  openDlg({ name: h.name, text: h.desc + (own ? ' Ya es tuya.' : ' Precio: ' + h.price.toLocaleString('es-ES') + ' €.'), opts: [
    ...(own ? [] : [['Comprarla', () => { if (!buy(h.price)) return; S.props[h.id] = 1; save(); if (pr) refreshProp(pr); closeDlg(); banner('¡CASA COMPRADA!', h.name, 2.6); gangAdd(1); if (pr) routeTo(pr); hint('Te la marco en el GPS. Entra con E en la puerta', 3.5); }]]),
    ['Marcarla en el mapa', () => { if (pr) { customRoute = { x: pr.x, z: pr.z, t: 1e9, user: true }; routeTimer = 0; } closeDlg(); hint('Marcada en el GPS', 2); }],
    ['Volver', hogaresDlg]] });
}
// ---------- arranque ----------
function buildBlock10() { buildHogares(); buildHouses(); }
function updBlock10() { const n = nightK; for (const m of houseWins) m.color.setRGB(lerp(.75, .08, n), lerp(.89, .12, n), lerp(1, .25, n)); }


// =====================================================================
//  BLOQUE 11 · días de la semana y horarios, turnos en La Oficina,
//  Daperez + los dos Jonis, la noche más peligrosa, Donde Gorito,
//  sonido de verdad (efectos, ambientes, música de bar) y voces
// =====================================================================
const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'], DIAS_C = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
if (S.dayN === undefined || S.dayN === null) S.dayN = (new Date().getDay() + 6) % 7;
function dow() { return ((S.dayN % 7) + 7) % 7; }
function dayShort() { return DIAS_C[dow()]; }
function gHour() { return clockT / DAY_LEN * 24; }
function hhmm(h) { h = ((h % 24) + 24) % 24; const H = Math.floor(h), M = Math.round((h - H) * 60); return H + ':' + String(M === 60 ? 0 : M).padStart(2, '0'); }

// ---------- horarios ----------
function sch(...p) { const w = {}; for (let i = 0; i < p.length; i += 2) for (const d of p[i]) w[d] = p[i + 1]; return w; }
const LV = [0, 1, 2, 3, 4], LS = [0, 1, 2, 3, 4, 5], ALLD = [0, 1, 2, 3, 4, 5, 6];
const HOURS = {
  ortiz: { n: 'Bar Las Vegas', w: sch([1, 2, 3, 6], [[7.5, 23.5]], [4, 5], [[7.5, 25.5]]), t: 'mar–dom 7:30–23:30 (vie y sáb hasta la 1:30) · lunes cerrado' },
  lillos: { n: "Pub Lillo's", w: sch([3, 4, 5, 6], [[23, 30]]), t: 'jue–dom 23:00–6:00 · lun a mié cerrado' },
  cueva: { n: 'Pub Valleyglesias', w: sch([0, 1, 2, 3, 6], [[17, 27]], [4, 5], [[17, 28]]), t: 'todos los días 17:00–3:00 (vie y sáb hasta las 4:00)' },
  gorito: { n: 'Donde Gorito', w: sch(ALLD, [[21, 29]]), t: 'todas las noches 21:00–5:00' },
  presa: { n: 'Bar La Presa', w: sch(ALLD, [[9, 24]]), t: 'todos los días 9:00–24:00' },
  gym: { n: 'Gimnasio C.A.R.', w: sch(LV, [[7, 22]], [5], [[9, 14]]), t: 'lun–vie 7:00–22:00 · sáb 9:00–14:00 · dom cerrado' },
  estanco: { n: 'Estanco', w: sch(LV, [[9, 14], [17, 20.5]], [5], [[9, 14]]), t: 'lun–vie 9:00–14:00 y 17:00–20:30 · sáb 9:00–14:00' },
  farmacia: { n: 'Farmacia', w: sch(LV, [[9.5, 14], [17, 21]], [5], [[10, 14]]), t: 'lun–vie 9:30–14:00 y 17:00–21:00 · sáb 10:00–14:00' },
  churreria: { n: 'Churrería', w: sch(ALLD, [[7, 13]]), t: 'todos los días 7:00–13:00' },
  kebab: { n: 'Kebab', w: sch(ALLD, [[12, 16], [19.5, 26]]), t: 'todos los días 12:00–16:00 y 19:30–2:00' },
  barberia: { n: 'Barbería El Tijeras', w: sch([1, 2, 3, 4], [[10, 14], [16.5, 20.5]], [5], [[9, 14]]), t: 'mar–vie 10:00–14:00 y 16:30–20:30 · sáb 9:00–14:00' },
  burger: { n: 'Burguer El Castillo', w: sch([0, 2, 3, 4, 5, 6], [[12.5, 16.5], [20, 24]]), t: '12:30–16:30 y 20:00–24:00 · martes cerrado' },
  supeco: { n: 'Carrefour', w: sch(LS, [[9, 21.5]]), t: 'lun–sáb 9:00–21:30 · dom cerrado' },
  hogares: { n: 'Hogares', w: sch(LV, [[10, 14], [17, 20]], [5], [[10, 13.5]]), t: 'lun–vie 10:00–14:00 y 17:00–20:00 · sáb 10:00–13:30' },
  dealer: { n: 'Talleres Pasa y Monta', w: sch(LV, [[9.5, 14], [16.5, 20]], [5], [[10, 14]]), t: 'lun–vie 9:30–14:00 y 16:30–20:00 · sáb 10:00–14:00' },
};
function openAt(id, d, h) {
  const H = HOURS[id]; if (!H) return true;
  for (const [a, b] of (H.w[d] || [])) if (h >= a && h < b) return true;
  for (const [a, b] of (H.w[(d + 6) % 7] || [])) if (b > 24 && h + 24 < b) return true;
  return false;
}
function isOpen(id) { return openAt(id, dow(), gHour()); }
function nextOpen(id) { // horas que faltan para abrir
  const h0 = gHour(), d0 = dow();
  for (let k = 1; k <= 7 * 96; k++) { const tot = h0 + k * .25, d = (d0 + Math.floor(tot / 24)) % 7, h = tot % 24; if (openAt(id, d, h)) return k * .25; }
  return null;
}
function opensTxt(id) {
  const w = nextOpen(id); if (w === null) return 'Hoy no abre';
  const tot = gHour() + w, days = Math.floor(tot / 24), when = days === 0 ? 'hoy' : days === 1 ? 'mañana' : 'el ' + DIAS[(dow() + days) % 7].toLowerCase();
  return 'Abre ' + when + ' a las ' + hhmm(Math.round(tot % 24 * 4) / 4);
}
function skipHours(w) {
  fade(); clockT += w / 24 * DAY_LEN; while (clockT >= DAY_LEN) { clockT -= DAY_LEN; S.dayN++; } prevCT = clockT; save(); updDayNight(0);
}
function closedDlg(id) {
  const H = HOURS[id], w = nextOpen(id);
  const opts = [['Vale', closeDlg]];
  if (w !== null && S.wanted === 0) opts.unshift(['Esperar a que abra (' + (w < 1 ? Math.round(w * 60) + ' min' : Math.round(w * 10) / 10 + ' h') + ')', () => { closeDlg(); skipHours(w + .05); hint(H.n + ' ya está abierto', 2.5); }]);
  openDlg({ name: H.n, text: 'Está cerrado. Horario: ' + H.t + '. ' + opensTxt(id) + '.', opts });
}
let prevCT = clockT, kickT = 0;
function wrapDoorHours() {
  for (const d of DOORS) {
    if (!d.id || d.room || !HOURS[d.id] || d.hoursOk) continue; d.hoursOk = true;
    const id = d.id, act = d.act, desc = Object.getOwnPropertyDescriptor(d, 'label'), base = desc.get ? desc.get.bind(d) : (() => desc.value);
    d.act = () => (S.mission || isOpen(id)) ? act() : closedDlg(id);
    Object.defineProperty(d, 'label', { get: () => (S.mission || isOpen(id)) ? base() : HOURS[id].n + ' · cerrado (' + opensTxt(id).replace('Abre ', 'abre ') + ')', configurable: true });
  }
}
function updHours(dt) {
  if (clockT < prevCT - DAY_LEN / 2) { S.dayN++; save(); banner(DIAS[dow()], 'Nuevo día en San Martín', 2.5); }
  prevCT = clockT;
  const id = S.inside;
  if (id && HOURS[id] && !isOpen(id) && !S.mission) {
    if (kickT <= 0) { kickT = 7; hint('«¡Venga, que cerramos! ¡Todo el mundo a la calle!»', 3.5); }
    kickT -= dt; if (kickT <= .05) { kickT = 0; exitRoom(); hint(HOURS[id].n + ' ha cerrado. ' + opensTxt(id), 3); }
  } else kickT = 0;
}

// ---------- La Oficina: siempre abierta, pero cambia quién atiende ----------
const OF_STAFF = {
  of: { name: 'El Oficinista', look: ['#dfe6e9', '#e0ac83', '#2d3436', '#2b1d14'] },
  mujer: { name: 'La mujer del Oficinista', look: ['#8e44ad', '#f1c9a5', '#2d3436', '#6d3b1e'],
    lines: ['Mi marido hoy libra. Hoy mando yo, así que ojito.', 'Aquí se viene a lo que se viene, cariño. Nada de charla.', 'Si te pregunta alguien, esto es una gestoría y yo la secretaria.', 'Mi marido dice que negociando soy más dura que él. Y es verdad.'] },
  hermano: { name: 'El hermano del Oficinista', look: ['#566573', '#d9a77f', '#1b2631', '#111'],
    lines: ['Mi hermano hoy no está. Estoy yo: mismo género, mismo precio.', 'Yo soy el que lleva las cuentas. Bueno, las cuentas que no existen.', 'No me mires así, que aquí somos todos familia.', 'Si mi hermano pregunta, tú no me has visto fumando aquí dentro.'] },
};
const OF_ROTA = ['of', 'mujer', 'of', 'hermano', 'of', 'mujer', 'hermano'];
function setupOficina() {
  const c = chr('oficinista'); if (!c) return; OF_STAFF.of.lines = c.lines.slice(); OF_STAFF.of.g = c.g; OF_STAFF.of.label = c.label;
  for (const k of ['mujer', 'hermano']) {
    const st = OF_STAFF[k], L = st.look, g = personMesh(L[0], L[1], L[2], L[3]); const nm = textSprite(st.name, .3, '#ffe08a', 'rgba(0,0,0,.6)'); nm.position.y = 2.1; g.add(nm);
    g.visible = false; st.g = g; st.label = nm;
  }
  c.staff = null; updOficina();
}
function updOficina() {
  const c = chr('oficinista'); if (!c || !OF_STAFF.of.g) return; const k = OF_ROTA[dow()]; if (c.staff === k) return;
  const st = OF_STAFF[k]; for (const kk in OF_STAFF) if (OF_STAFF[kk].g) OF_STAFF[kk].g.visible = false;
  st.g.position.copy(c.g.position); st.g.rotation.copy(c.g.rotation); st.g.visible = true;
  c.g = st.g; c.label = st.label; c.name = st.name; c.lines = st.lines; c.li = -1; c.staff = k;
}

// ---------- Daperez, Joni Porroncho y Joni: siempre juntos ----------
const TRIO = ['daperez', 'joni', 'jonif'];
const TRIO_L = {
  daperez: {
    day: ['Aquí en La Marquesina con los dos Jonis. El contenido se graba solo.', 'Lo que pasa en el pueblo, lo subo yo antes que nadie.', 'Joni Porroncho y Joni, mis dos fichajes. Bueno, ellos dicen que el fichaje soy yo.', 'Si haces alguna locura, avísame que lo grabo.', 'De noche nos vamos de garitos. Los findes, al Lillo\'s; entre semana, al Valleyglesias.'],
    lillos: ['¡Fiestón en el Lillo\'s! Esto lo estoy emitiendo en directo.', 'Los Jonis ya van tocados, y son las doce.', 'Si se lía, yo grabo y tú repartes.'],
    cueva: ['Entre semana, el Valleyglesias. Más tranquilo, pero con exclusivas igual.', 'Ese billar tiene más historias que el castillo.', 'Joni dice que te reta al billar. No le dejes ganar.'] },
  joni: {
    day: ['¿Qué pasa? Aquí con Daperez y con Joni, como siempre.', 'Joni y yo nos llamamos igual, pero el Porroncho soy yo, que quede claro.', '¿Has visto a mi hermano el Buca? Siempre se pierde.', 'Los findes cerramos el Lillo\'s. Entre semana, el Valleyglesias.'],
    lillos: ['¡Esta noche no se duerme! ¡Porroncho en el Lillo\'s!', 'Que no me pongan otra copa, que mañana curro… ¡bueno, venga, la última!', 'Daperez lo está grabando todo. Mañana somos virales.'],
    cueva: ['Aquí en el Valleyglesias, una partidita de billar y a casa. Bueno, eso dije ayer.', 'El camarero ya nos pone lo de siempre sin preguntar.', 'Entre semana se está mejor aquí, sin tanto jaleo.'] },
  jonif: {
    day: ['Estoy en directo en Pinchegram, ¡saluda a la peña!', 'Aquí en La Marquesina con Daperez y el Porroncho, como cada día.', 'Si nos buscas de noche: el finde en el Lillo\'s y entre semana en el Valleyglesias.'],
    lillos: ['Esta noche el Lillo\'s está a reventar.', 'Mi hermana la Fabiola no para de bailar, mírala.', '¡Saluda, que estamos en directo desde el Lillo\'s!'],
    cueva: ['¿Echamos un billar? El que pierde paga la ronda.', 'Directo tranquilo hoy desde el Valleyglesias.', 'Entre semana el Valleyglesias es nuestra casa.'] },
};
let trioBase = null;
function trioPlace() {
  const h = gHour(); if (h >= 6 && h < 22) return 'day';
  const nd = h < 6 ? (dow() + 6) % 7 : dow(); const bar = [3, 4, 5].includes(nd) ? 'lillos' : 'cueva';
  if (bar === 'lillos' && h >= 22 && h < 23) return 'cueva';
  return isOpen(bar) ? bar : 'home';
}
function updTrio() {
  if (!trioBase) { const p = roadPointNear(POI.corredera); trioBase = { x: p.x, z: p.z }; }
  if (S.mission && !S.inside) return;
  const pl = trioPlace(); const offs = [[0, 0], [1.7, .7], [-1.1, 1.5]];
  TRIO.forEach((id, i) => {
    const c = chr(id); if (!c || c._pl === pl) return;
    if (S.inside && (c.room === S.inside || pl === S.inside)) { if (c._pl !== undefined) return; }
    c._pl = pl; c.wp = null; c.li = -1;
    c.nextWp = cc => ({ x: cc.hx + mr(-1.2, 1.2), z: cc.hz + mr(-1.2, 1.2) });
    c.lines = TRIO_L[id][pl === 'lillos' || pl === 'cueva' ? pl : 'day'];
    if (pl === 'home') { c.hidden = true; c.g.visible = false; return; }
    c.hidden = false; c.g.visible = true;
    if (pl === 'day') { delete c.room; c.x = c.hx = trioBase.x + offs[i][0]; c.z = c.hz = trioBase.z + offs[i][1]; c.g.position.set(c.x, hgt(c.x, c.z) + .08, c.z); }
    else { const R = ROOMS[pl]; const o = pl === 'lillos' ? [[-4.5, -2.5], [-3.2, -1.6], [-5.4, -1.2]][i] : [[-1.5, 1], [-.4, 1.8], [-2.4, 2.1]][i]; c.room = pl; c.y0 = IY; c.x = c.hx = R.ox + o[0]; c.z = c.hz = R.oz + o[1]; c.g.position.set(c.x, IY + .08, c.z); }
  });
}

// ---------- la noche: más policía, cacheos y líos ----------
const nightCops = []; let friskCd = 15, nightSpawnT = 0;
function isNightH() { const h = gHour(); return h >= 21.5 || h < 6; }
function updNightPatrols(dt) {
  const night = isNightH() && !S.inside;
  for (const b of [...nightCops]) {
    const d = Math.hypot(player.x - b.x, player.z - b.z);
    if (!night || d > 170 || (b.st === 'down' && d > 40)) { const i = brawlers.indexOf(b); if (i >= 0) { scene.remove(b.g); brawlers.splice(i, 1); } nightCops.splice(nightCops.indexOf(b), 1); }
  }
  if (!night) return;
  nightSpawnT -= dt;
  if (nightCops.length < (TOUCH ? 2 : 3) && nightSpawnT <= 0 && !S.mission) {
    nightSpawnT = 8; const r = spawnPoint(35, 90, false);
    if (r) { const gc = Math.random() < .55, x = r.s.ax + r.s.dx * r.t, z = r.s.az + r.s.dz * r.t, n = Math.random() < .6 ? 2 : 1;
      for (let i = 0; i < n; i++) { const b = newCop(x + i * 1.2, z + i * .8, gc); b.st = 'patrol'; b.evt = true; b.nightCop = true; b.hx = x; b.hz = z; nightCops.push(b); } }
  }
  friskCd -= dt;
  if (friskCd > 0 || S.wanted > 0 || player.car || uiOpen() || S.mission) return;
  for (const b of nightCops) {
    if (b.st !== 'patrol') continue;
    if (Math.hypot(player.x - b.x, player.z - b.z) < 4.5) { friskCd = 110; frisk(b); break; }
  }
}
function frisk(b) {
  const pair = nightCops.filter(o => o.st === 'patrol' && Math.hypot(o.x - b.x, o.z - b.z) < 4);
  for (const o of pair) { o.st = 'check'; o.yaw = Math.atan2(player.x - o.x, player.z - o.z); }
  const who = b.gc ? 'Guardia Civil' : 'Policía Local';
  const drugs = Object.keys(S.inv).filter(k => ITEMS[k] && ITEMS[k].k === 'droga'), arms = ['pistola', 'taser', 'porra'].filter(w => S.weap[w]);
  const done = () => setTimeout(() => { for (const o of pair) if (o.st === 'check') o.st = 'patrol'; }, 2500);
  openDlg({ name: who, text: pickM(['¡Alto! Control. Documentación y las manos donde las vea.', 'Buenas noches. Un momento, que le vamos a cachear.', 'Alto ahí. Esta noche hay mucho movimiento. Vacíe los bolsillos.']), opts: [
    ['Dejar que te cacheen', () => {
      if (!drugs.length && !arms.length) { dlgPlain(who, pickM(['Todo en orden. Circule, y no haga tonterías, que esta noche está la cosa calentita.', 'Limpio. Puede irse. Y a casa prontito, que de noche este pueblo se pone muy loco.'])); done(); return; }
      for (const k of drugs) delete S.inv[k]; for (const w of arms) S.weap[w] = false; if (arms.includes(S.eq)) equip('puno');
      const fine = 100 + drugs.length * 50; if (S.money >= fine) { S.money -= fine; updMoney(); save(); dlgPlain(who, `Esto queda requisado. Y ${fine} € de multa. Que no le vuelva a ver.`); done(); }
      else { save(); closeDlg(); for (const o of pair) o.st = 'fight'; setWanted(1); hint('No puedes pagar la multa. ¡Al calabozo… si te pillan!', 3); }
    }],
    ['Salir corriendo', () => { closeDlg(); for (const o of pair) o.st = 'fight'; setWanted(drugs.length || arms.length ? 2 : 1); hint('«¡ALTO!» Te persiguen a pie', 2.5); }]] });
}
// eventos de noche nuevos
EVENTS.pelea = { n: '¡Pelea en la calle!', sub: 'Se están pegando a la salida de un bar. Sepáralos… o métete', night: true, at: () => { const p = goritoDoor || POI.corredera; return { x: p.x + 6, z: p.z + 4 }; } };
EV_START.pelea = c => { c.foes = []; const lb = pickM(['Borracho', 'Matón', 'Camorrista']); for (let i = 0; i < 4; i++) { const b = newPelayero(c.x + mr(-2, 2), c.z + mr(-2, 2), Math.random() < .2); b.evt = true; b.st = 'check'; b.hp = 50; foeLabel(b, lb); c.foes.push(b); } c.t = 180; };
EV_END.pelea = c => clearEvtFoes(c.foes || []);
EVENTS.camello = { n: 'Trapicheo en el Parque de la Bola', sub: 'Alguien está vendiendo de todo a precio de saldo. Ojo, que los monos rondan', night: true, at: () => POI.bola2 };
EV_START.camello = c => {
  const p = roadPointNear({ x: c.x + 4, z: c.z + 4 }); const g = personMesh('#212121', pickM(SKINS), '#111', '#111', { cap: '#111' }); g.position.set(p.x, hgt(p.x, p.z) + .08, p.z); c.obj.push(g);
  const lb = textSprite('Camello', .3, '#ffe08a', 'rgba(0,0,0,.6)'); lb.position.y = 2.1; g.add(lb); c.t = 160;
  DOORS.push(c.door = { x: p.x, z: p.z, r: 2.2, label: 'Hablar con el camello', short: 'HABLAR', act: () => openDlg({ name: 'Camello', text: pickM(['Psst… ¿Qué buscas? Tengo de todo y barato.', 'Rápido, que esto está lleno de monos esta noche.']), opts: [['A ver qué tienes', () => { closeDlg(); openShop('cacharra'); if (Math.random() < .35) setTimeout(() => { if (!S.inside) { setWanted(1); hint('«¡Los monos! ¡Corre!» Una patrulla os ha visto', 3); } }, 7000); }], ['Nada', closeDlg]] }) });
};
EV_END.camello = c => { const i = DOORS.indexOf(c.door); if (i >= 0) DOORS.splice(i, 1); };
function updNightEvents(dt) {
  const c = evt.cur;
  if (!c && isNightH() && !S.mission && !S.inside) evt.next -= dt * .9; // de noche pasan más cosas
  if (c && c.k === 'pelea') {
    const up = c.foes.filter(b => b.st !== 'down'), d = Math.hypot(player.x - c.x, player.z - c.z);
    if (!c.on) {
      const T = performance.now() / 1000; c.foes.forEach((b, i) => { const o = c.foes[i ^ 1] || c.foes[0]; b.yaw = Math.atan2(o.x - b.x, o.z - b.z); b.g.rotation.y = b.yaw; animWalk(b.g, T * 6 + i, .2, Math.sin(T * 5 + i * 2) > .6 ? .3 : 0); });
      if (d < 11 && !player.car) { c.on = true; for (const b of c.foes) b.st = 'fight'; hint('«¿Y tú qué miras?» ¡Van a por ti!', 2.5); }
      if (!S.mission) $('mis').innerHTML = `<div class="st">Pelea en la calle</div><div class="o">A ${Math.round(d)} m · ${Math.ceil(c.t)} s</div>`;
    } else {
      if (!S.mission) $('mis').innerHTML = `<div class="st">Pelea en la calle</div><div class="o">Quedan en pie: ${up.length}</div>`;
      if (!up.length) { S.money += 60; updMoney(); gangAdd(2); banner('¡PELEA GANADA!', '+60 € que se les ha caído', 3); endEvent(); }
    }
  }
}

// ---------- Donde Gorito (pub de noche frente a La Marquesina) ----------
let goritoDoor = null;
const RED_N = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
function buildGorito() {
  const R2 = roomShell('gorito', 17, 16, 12, '#20141f', '#1a1216', '#0c080b'); const G = R2.G, ox = R2.ox, oz = R2.oz, y = IY;
  G.box(ox - 4, y, oz - 4.6, 3.2, 1.1, .5, 1, 0, col('#26160f'), col('#4b2d1c')); // barra
  shelf(G, ox - 4, oz - 5.75, 0, 3.4, 1.6, .18, 3, ['#2e7d32', '#c0392b', '#f1c40f', '#ddd', '#8e44ad', '#5d4037', '#2980b9'], '#1a0f0a');
  for (let i = 0; i < 7; i++) stool(G, ox - 6.6 + i * .85, oz - 3.7, '#6d1b4f');
  // dos billares
  G.box(ox + 3.4, y, oz - 3, 1.3, .75, .7, 1, 0, col('#2a1b12'), col('#1b6e8a')); G.box(ox + 3.4, y, oz + .2, 1.3, .75, .7, 1, 0, col('#2a1b12'), col('#1e7a3a'));
  for (let i = 0; i < 8; i++) G.box(ox + 2.6 + mr(0, 1.6), y + .75, oz - 3.4 + mr(0, .8), .035, .07, .035, 1, 0, col(pickM(['#f1c40f', '#c0392b', '#2980b9', '#111', '#fff'])));
  // ruleta
  G.box(ox - 3.5, y, oz + 2.2, 1.5, .78, .8, 1, 0, col('#2a1b12'), col('#0f5a2a'));
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .08, 37), new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, g => { for (let i = 0; i < 37; i++) { g.fillStyle = i === 0 ? '#1e8b3a' : i % 2 ? '#b71c1c' : '#111'; g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, 128, i / 37 * 6.283, (i + 1) / 37 * 6.283); g.fill(); } g.fillStyle = '#c8a26a'; g.beginPath(); g.arc(128, 128, 40, 0, 6.283); g.fill(); }, false) }));
  wheel.position.set(ox - 4.4, y + .83, oz + 2.2); scene.add(wheel); gorWheel = wheel;
  tableSet(G, ox + 1, oz + 4, '#3a2418', '#1a0f0a', 4, true); tableSet(G, ox - 6, oz + 4.2, '#3a2418', '#1a0f0a', 4, true);
  for (const e of [-7.4, 7.4]) G.box(ox + e, y, oz + 5.5, .45, 1.9, .35, 1, 0, col('#111')); // altavoces
  finishRoom(R2);
  // pista con luces
  for (let i = 0; i < 4; i++) { const m = new THREE.MeshBasicMaterial({ color: 0xff00aa }); const t = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), m); t.rotation.x = -Math.PI / 2; t.position.set(ox - 1.5 + (i % 2) * 1.55, y + .02, oz + .3 + (i >> 1) * 1.55); scene.add(t); gorFloor.push(m); }
  for (const [c, z] of [[0xff2fa8, -5.95], [0x2fd6ff, 5.95]]) { const n = new THREE.Mesh(new THREE.PlaneGeometry(15.6, .07), new THREE.MeshBasicMaterial({ color: c })); n.position.set(ox, y + 3.1, oz + z); if (z > 0) n.rotation.y = Math.PI; scene.add(n); }
  wallSign('DONDE GORITO', ox - 4, y + 2.6, oz - 5.97, 0, 3, .7, '#ff5cc8', '#140a12');
  wallSign('Ruleta · Billar\nDe 21:00 a 5:00', ox + 7.97, y + 2.3, oz, -Math.PI / 2, 1.8, .7, '#ffd36b', '#140a12');
  for (let i = 0; i < 9; i++) roomNPC('gorito', ox - 1.5 + mr(-1.2, 2.6), oz + .3 + mr(-.6, 2.2), mr(0, 6.28), [pickM(SHIRTS), pickM(SKINS), pickM(PANTS), pickM(['#111', '#2b1d14', '#a67c52'])], null, { dance: true });
  for (const [xx, zz] of [[3.4, -1.6], [2.4, 1.3], [1, 3.2], [-6, 3.4], [-2.6, 2.9], [-5.5, -3.6]]) roomNPC('gorito', ox + xx, oz + zz, mr(0, 6.28), [pickM(SHIRTS), pickM(SKINS), pickM(PANTS), pickM(['#111', '#2b1d14', '#5a3a22'])], null);
  shopNPC('gorito', ox - 4, oz - 5.25, 0, ['#111', '#d9a77f', '#111', '#111'], 'Camarero de Donde Gorito', ['¿Qué te pongo, máquina?', 'Aquí se viene a gozar. Si quieres bronca, a la calle.', 'La ruleta paga, pero la casa siempre gana.'], 'cueva');
  addChar({ id: 'goritodealer', name: 'El de la esquina', room: 'gorito', x: ox + 6.6, z: oz + 4.6, yaw: -2.4, look: ['#212121', '#c68a5e', '#111', '#111'], opt: { cap: '#111' },
    lines: ['Psst. Aquí dentro no, en la esquina. ¿Qué necesitas?', 'Lo bueno se vende de noche, primo.', 'Si ves a los monos entrar, tú no me conoces.'],
    extra: () => [['¿Qué llevas?', () => { closeDlg(); openShop('cacharra'); }]] });
  const ch = CHARS[CHARS.length - 1]; ch.y0 = IY; ch.hx = ch.x; ch.hz = ch.z; ch.g.position.set(ch.x, IY + .08, ch.z);
  DOORS.push({ room: 'gorito', x: ox + 3.4, z: oz + 1.3, r: 1.6, label: 'Jugar al billar (1 €)', short: 'BILLAR', act: () => openGame('billar') });
  DOORS.push({ room: 'gorito', x: ox - 3.5, z: oz + 3.3, r: 1.7, label: 'Jugar a la ruleta', short: 'RULETA', act: roulette });
  // puerta en la calle, frente a la La Marquesina
  const p = roadPointNear({ x: POI.corredera.x + 14, z: POI.corredera.z + 10 }); goritoDoor = p; DOORS_POS.gorito = p;
  const g = new THREE.Group(), yy = hgt(p.x, p.z);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.9, .07, 6, 24), new THREE.MeshBasicMaterial({ color: 0xff5cc8 })); ring.rotation.x = Math.PI / 2; ring.position.y = .1; g.add(ring);
  const sp = textSprite('DONDE GORITO', .8, '#fff', 'rgba(200,30,140,.9)'); sp.position.y = 2.7; g.add(sp); g.position.set(p.x, yy, p.z); scene.add(g);
  DOORS.push({ id: 'gorito', x: p.x, z: p.z, r: 2.2, label: 'Entrar en Donde Gorito (pub)', short: 'ENTRAR', act: () => enterRoom('gorito') });
  POI.d_gorito = { id: 'd_gorito', name: 'Donde Gorito · pub de noche', x: p.x, z: p.z, kind: 'shop', rp: p };
  ROOM_NAMES.gorito = 'Donde Gorito'; if (!GARITOS.includes('gorito')) GARITOS.push('gorito');
}
let gorWheel = null; const gorFloor = []; let gorEvt = null;
function roulette() {
  const bets = [['Rojo · 10 €', 10, 'r'], ['Negro · 10 €', 10, 'n'], ['Rojo · 50 €', 50, 'r'], ['Negro · 50 €', 50, 'n'], ['Al 0 · 5 € (paga 36)', 5, 'z']];
  openDlg({ name: 'Ruleta de Donde Gorito', text: '«Hagan juego, señores.» Rojo o negro pagan el doble. El 0 paga 36 veces.', opts: [...bets.map(([t, a, k]) => [t, () => spin(a, k)]), ['Dejarlo', closeDlg]] });
}
function spin(a, k) {
  if (S.money < a) { $('dlgT').textContent = 'No te llega para esa apuesta.'; return; }
  S.money -= a; updMoney(); setOpts([]); const res = Math.floor(Math.random() * 37); let n = 0; uiSnd('whoosh');
  const iv = setInterval(() => { n++; if (gorWheel) gorWheel.rotation.y += .7; $('dlgT').textContent = '¡Gira, gira…! ' + Math.floor(Math.random() * 37);
    if (n > 18) { clearInterval(iv); const red = RED_N.has(res), win = k === 'z' ? res === 0 : res !== 0 && (k === 'r') === red;
      const pay = win ? (k === 'z' ? a * 36 : a * 2) : 0; if (pay) { S.money += pay; updMoney(); uiSnd('cash'); }
      save(); $('dlgT').textContent = `Sale el ${res} ${res === 0 ? 'verde' : red ? 'rojo' : 'negro'}. ` + (win ? `¡Ganas ${pay} €!` : 'La casa gana.');
      setOpts([['Otra', roulette], ['Dejarlo', closeDlg]]); } }, 90);
}
function updGorito(dt) {
  if (gorFloor.length && S.inside === 'gorito') { const T = performance.now() / 1000; gorFloor.forEach((m, i) => m.color.setHSL((T * .2 + i * .25) % 1, 1, (Math.floor(T * 3.5) + i) % 2 ? .5 : .15)); }
  if (S.inside !== 'gorito') { if (gorEvt) { clearEvtFoes(gorEvt.foes); clearEvtFoes(gorEvt.cops); } gorEvt = null; return; }
  if (!gorEvt) gorEvt = { t: mr(25, 50), foes: [], cops: [] };
  const E = gorEvt, R = ROOMS.gorito; if (S.mission || uiOpen()) return;
  if (E.foes.length && !E.foes.some(b => b.st !== 'down')) { clearEvtFoes(E.foes); S.money += 50; updMoney(); gangAdd(2); hint('El camarero te pone una copa gratis por quitarle el lío de encima: +50 €', 3.5); E.t = mr(70, 120); }
  if (E.foes.length || E.cops.length) return;
  E.t -= dt; if (E.t > 0) return; E.t = mr(80, 140);
  const r = Math.random();
  if (r < .55) { E.foes = spawnFoes(R.ox + mr(-2, 2), R.oz + 1, 5, pickM(['Borracho', 'Matón', 'Camorrista']), 'gorito', 4); for (const b of E.foes) b.hp = 45; banner('¡SE LÍA EN DONDE GORITO!', 'Vuelan las sillas y los tacos de billar', 2.6); camShake = .5; uiSnd('crash'); }
  else if (r < .8) { banner('¡LOS MONOS!', 'Entra la Guardia Civil a registrar el local', 2.6); for (let i = 0; i < 3; i++) { const b = newCop(R.ox - 2 + i * 2, R.oz + R.d / 2 - 2, true); b.room = 'gorito'; b.st = 'check'; b.evt = true; b.yaw = Math.PI; E.cops.push(b); }
    setTimeout(() => { const b = E.cops[0]; if (b && S.inside === 'gorito') { friskRoom(E); } }, 1500); }
  else hint('Alguien ha cantado línea en la ruleta y el bar entero grita', 2.5);
}
function friskRoom(E) {
  const drugs = Object.keys(S.inv).filter(k => ITEMS[k] && ITEMS[k].k === 'droga'), arms = ['pistola', 'taser', 'porra'].filter(w => S.weap[w]);
  const leave = () => setTimeout(() => { clearEvtFoes(E.cops); hint('Se van los monos. Vuelve la música', 2.5); }, 5000);
  if (!drugs.length && !arms.length) { openDlg({ name: 'Guardia Civil', text: 'Documentación… Está limpio. Siga, siga.', opts: [['Gracias, agente', () => { closeDlg(); leave(); }]] }); return; }
  openDlg({ name: 'Guardia Civil', text: 'Registro. Todo el mundo contra la pared y vaciando bolsillos.', opts: [
    ['Dejar que me registren', () => { for (const k of drugs) delete S.inv[k]; for (const w of arms) S.weap[w] = false; if (arms.includes(S.eq)) equip('puno'); S.money = Math.max(0, S.money - 150); updMoney(); save(); dlgPlain('Guardia Civil', 'Requisado y 150 € de multa. A ver si aprendemos.'); leave(); }],
    ['Dárselo al de la esquina', () => { if (Math.random() < .6) { for (const k of drugs) delete S.inv[k]; save(); dlgPlain('Guardia Civil', 'Limpio. Hoy ha tenido suerte.'); leave(); } else { closeDlg(); for (const b of E.cops) b.st = 'fight'; setWanted(2); hint('¡Te han visto pasarle la mercancía!', 2.5); } }],
    ['Salir corriendo', () => { closeDlg(); exitRoom(); clearEvtFoes(E.cops); setWanted(2); hint('¡Sales por la puerta de atrás!', 2.5); }]] });
}

// =====================================================================
//  SONIDO
// =====================================================================
const SFX_FILES = ['engine', 'siren', 'horn', 'shot', 'explosion', 'punch', 'crash', 'skid', 'cash', 'click', 'door', 'notif', 'success', 'fail', 'pickup', 'whoosh', 'thunder', 'amb_day', 'amb_night', 'amb_rain', 'amb_bar', 'heli'];
const SND = { buf: {}, ok: false, started: false, loops: {}, bus: null };
async function sndLoad() {
  SND.bus = AC.createGain(); SND.bus.gain.value = 1; SND.bus.connect(master);
  await Promise.all(SFX_FILES.map(async n => { try { const r = await fetch('sfx/' + n + '.mp3'); if (!r.ok) return; const ab = await r.arrayBuffer(); SND.buf[n] = await new Promise((ok, ko) => AC.decodeAudioData(ab, ok, ko)); } catch (e) { } }));
  if (Object.keys(SND.buf).length < 8) return;
  SND.ok = true; try { engG.disconnect(); sirG.disconnect(); } catch (e) { }
  for (const n of ['engine', 'siren', 'skid', 'heli', 'amb_day', 'amb_night', 'amb_rain', 'amb_bar']) {
    if (!SND.buf[n]) continue; const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = SND.buf[n]; s.loop = true; { const d = SND.buf[n].getChannelData(0); let i0 = 0, i1 = d.length - 1; while (i0 < d.length && Math.abs(d[i0]) < 1e-4) i0++; while (i1 > i0 && Math.abs(d[i1]) < 1e-4) i1--; s.loopStart = i0 / SND.buf[n].sampleRate; s.loopEnd = i1 / SND.buf[n].sampleRate; } g.gain.value = 0; s.connect(g); g.connect(SND.bus); s.start(0, Math.random() * SND.buf[n].duration * .9); SND.loops[n] = { s, g };
  }
}
function sndPlay(n, v = 1, rate = 1) {
  if (!SND.ok || !S.snd || !SND.buf[n]) return false;
  const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = SND.buf[n]; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); g.connect(SND.bus); s.start(); return true;
}
function sndAt(n, x, z, v = 1, maxD = 120, rate = 1) { const d = Math.hypot(x - player.x, z - player.z); if (d > maxD) return; sndPlay(n, v * (1 - d / maxD) ** 1.5, rate); }
const UI_FALLBACK = {
  success: () => { beep(523, .15, 'triangle', .3); setTimeout(() => beep(784, .3, 'triangle', .3), 150); },
  cash: () => beep(880, .08, 'triangle', .2), door: () => beep(300, .1, 'triangle', .15), pickup: () => beep(990, .1, 'triangle', .2),
  notif: () => { beep(660, .1, 'triangle', .2); setTimeout(() => beep(990, .15, 'triangle', .2), 150); }, punch: () => beep(110 + Math.random() * 40, .12, 'square', .25),
  hurt: () => beep(90, .1, 'square', .2), crash: () => sfxHitOld(), fail: () => beep(150, .3, 'sawtooth', .1), whoosh: () => { }, click: () => { },
};
function uiSnd(n) { const map = { hurt: 'punch' }; if (!sndPlay(map[n] || n, n === 'hurt' ? .7 : n === 'punch' ? .9 : .8, n === 'punch' || n === 'hurt' ? mr(.9, 1.1) : 1)) (UI_FALLBACK[n] || (() => { }))(); }
let sfxHitOld = sfxHit, hornCd2 = 0;
function playerHorn() { if (!sndPlay('horn', .7)) { beep(392, .4, 'square', .15); beep(494, .4, 'square', .12); } }
function hookSounds() {
  const oShot = sfxShot; sfxShot = () => { if (!sndPlay('shot', .9, mr(.94, 1.06))) oShot(); };
  let crashCd = 0; sfxHit = () => { if (player.car) { const t = performance.now(); if (t - crashCd < 700) return; crashCd = t; sndPlay('crash', .1, mr(.55, .65)); return; } if (!sndPlay('punch', .9, mr(.9, 1.1))) sfxHitOld(); };
  const oHonk = honk; honk = (car, v = .6) => { if (!SND.ok) return oHonk(car, v); const t = performance.now(); if (t < hornCd2) return; hornCd2 = t + 6000; sndAt('horn', car.x, car.z, .5 * v, 60, mr(.92, 1.08)); };
  const oExp = explodeCar; explodeCar = c => { sndAt('explosion', c.x, c.z, 1, 400); camShake = Math.max(camShake, .6); return oExp(c); };
  const oEnter = enterRoom; enterRoom = id => { oEnter(id); if (S.inside === id) { if (SND.ok) sndPlay('door', .7); if (id === 'gorito') startMusic(); } };
  const oExit = exitRoom; exitRoom = s => { const was = S.inside; oExit(s); if (was && !S.inside && SND.ok) sndPlay('door', .6); };
  // música de bar con canciones de verdad
  startMusic = fast => { barPlay(fast); };
  stopMusic = () => { barStop(); };
}
// ---- música de bar ----
const barAudio = new Audio(); barAudio.preload = 'none'; let barList = [], barI = 0;
barAudio.addEventListener('ended', () => { barI++; barNext(); });
function barNext() { if (!barList.length) return; barAudio.src = 'music/' + barList[barI % barList.length] + '.mp3'; barAudio.play().catch(() => { }); }
function barPlay(fast) {
  const r = S.inside; barList = r === 'cueva' ? ['honky-tonk_villain', 'crossroads', 'now_or_never'] : fast ? ['reign_of_anarchy', 'thugs'] : r === 'gorito' ? ['syntheticity', 'thugs', 'defiance'] : r === 'lillos' ? ['thugs', 'syntheticity', 'defiance', 'reign_of_anarchy'] : ['retribution', 'thugs', 'defiance'];
  barI = Math.floor(Math.random() * barList.length); musicT = 1; barNext();
}
function barStop() { musicT = null; barAudio.pause(); }
// ---- bucles y ambientes ----
let thunderT = 30, sirRun = 0;
function updSound(dt) {
  if (AC && !SND.started) { SND.started = true; sndLoad(); }
  barAudio.volume = S.snd ? (S.inside ? .55 : .38) * (cine ? .5 : 1) : 0; if (!S.snd && !barAudio.paused) barAudio.pause();
  if (!SND.ok) return; const now = AC.currentTime, L = SND.loops, on = S.snd ? 1 : 0;
  const set = (n, v, r) => { const l = L[n]; if (!l) return; l.g.gain.setTargetAtTime(v * on, now, .12); if (r) l.s.playbackRate.setTargetAtTime(r, now, .08); };
  const pc = player.car;
  if (pc && !S.inside) { const sp = Math.abs(pc.fw || Math.hypot(pc.vx, pc.vz)); set('engine', (.32 + Math.min(.25, sp / 90) + (inp.y > 0 ? .06 : 0)) * (pc.bike === 'scooter' ? .25 : 1), (.55 + Math.min(1.7, sp / 22) + (inp.y > 0 ? .08 : 0)) * (pc.bike ? (pc.bike === 'scooter' ? 2.4 : 1.5) : 1));
    const lat = Math.abs(pc.vx * Math.cos(pc.yaw) - pc.vz * Math.sin(pc.yaw)); set('skid', lat > 5 ? Math.min(.45, (lat - 5) / 9) : 0, .9 + Math.min(.3, lat / 60)); }
  else { set('engine', 0); set('skid', 0); }
  let near = 1e9; if (S.wanted > 0) for (const c of cars) if (c.police && c.mode !== 'parked') near = Math.min(near, Math.hypot(c.x - player.x, c.z - player.z));
  { const on = !S.inside && near < 150; if (on) sirRun += dt; else sirRun = Math.max(0, sirRun - dt * 2); const duty = sirRun % 26 < 9; // 9 s sonando, 17 s callada
    set('siren', on && duty ? .2 * (1 - near / 150) : 0); }
  set('heli', heli && heli.on && !S.inside ? .5 * Math.max(0, 1 - Math.hypot(heli.x - player.x, heli.z - player.z) / 300) : 0);
  const inK = S.inside ? .12 : 1, rainy = weather === 'lluvia';
  set('amb_day', 0); set('amb_night', .55 * nightK * inK * (rainy ? .4 : 1)); set('amb_rain', rainy ? .6 * (S.inside ? .2 : 1) : 0);
  const busy = S.inside && (GARITOS.includes(S.inside) || S.inside === 'presa' || S.inside === 'kebab');
  set('amb_bar', busy ? (S.inside === 'ortiz' || S.inside === 'presa' || S.inside === 'kebab' ? .5 : .32) : 0);
  if (rainy) { thunderT -= dt; if (thunderT <= 0) { thunderT = mr(25, 60); sndPlay('thunder', S.inside ? .25 : .6, mr(.85, 1.1)); } }
}

// =====================================================================
//  VOCES
// =====================================================================
const VOZ = { cache: {}, src: null };
let voBusy = 0;
function voKey(t) { return String(t).replace(/\{n\}/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ''); }
function voFind(t) { const m = window.VO_MAP; if (!m) return null; return m[voKey(t)] || null; }
function voLoad(s) {
  if (!VOZ.cache[s]) VOZ.cache[s] = fetch('voz/' + s + '.mp3').then(r => r.arrayBuffer()).then(ab => new Promise((ok, ko) => AC.decodeAudioData(ab, ok, ko))).catch(() => { delete VOZ.cache[s]; return null; });
  return VOZ.cache[s];
}
function voPlay(t, vol = 1) {
  if (!S.snd || !AC) return false; const f = voFind(t); if (!f) return false;
  const [s, st, du] = f, ticket = (VOZ.tk = (VOZ.tk || 0) + 1); voStop(); voBusy = performance.now() + du * 1000 + 600;
  voLoad(s).then(buf => { if (!buf || ticket !== VOZ.tk || !S.snd) return; const src = AC.createBufferSource(), g = AC.createGain(); src.buffer = buf; g.gain.value = Math.min(1, vol) * 1.4; src.connect(g); g.connect(master); src.start(0, st, du + .05); VOZ.src = src; });
  return true;
}
function voStop() { if (VOZ.src) { try { VOZ.src.stop(); } catch (e) { } VOZ.src = null; } }
function hookVoices() {
  const oDT = dlgText; dlgText = (name, text) => { oDT(name, text); voPlay(text); };
  const oOD = openDlg; openDlg = o => { oOD(o); if (!(o.isChar || o.lines) && o.text) voPlay(o.text); };
  const oCD = closeDlg; closeDlg = () => { oCD(); voStop(); };
}
// comentarios sueltos al pasar cerca de los personajes
let barkT = 10;
function updBarks(dt) {
  barkT -= dt; if (barkT > 0 || !S.snd || !window.VO_MAP || uiOpen() || player.car || performance.now() < voBusy) return; barkT = 2;
  let best = null, bd = 7;
  for (const c of CHARS) { if (c.moto || c.hidden || !c.g || !c.lines || (c.room || null) !== (S.inside || null)) continue; const d = Math.hypot(player.x - c.x, player.z - c.z); if (d < bd && (c.barkAt || 0) < performance.now()) { bd = d; best = c; } }
  if (!best) return; const l = pickM(best.lines.filter(x => voFind(x))); if (!l) return;
  best.barkAt = performance.now() + 75000; barkT = 14;
  if (voPlay(l, .35 + .6 * (1 - bd / 7))) hint(best.name + ': «' + l.replace(/\{n\}/g, NM()) + '»', 3.2);
}

// ---------- arranque y bucle ----------
function buildBlock11() {
  buildGorito(); setupOficina(); wrapDoorHours(); hookSounds(); hookVoices(); updTrio();
  window.__game && Object.assign(window.__game, { VOZ, setFriskCd: v => { friskCd = v; }, CHARS, chr, TRIO_L, OF_STAFF, HOURS, isOpen, dow, gHour, skipHours, trioPlace, SND, voFind, frisk, nightCops, roulette });
}
function updBlock11(dt) {
  updHours(dt); updOficina(); updTrio(); updNightPatrols(dt); updNightEvents(dt); updGorito(dt); updSound(dt); updBarks(dt);
}


// =====================================================================
//  BLOQUE 12 · conducción y controles en el móvil
// =====================================================================
if (!S.drive) S.drive = 'pedales';
const ped = { gas: 0, brk: 0 }, tilt = { ok: false, raw: 0, c: 0, v: 0 };
function steerCurve(x) { const a = Math.abs(x); if (a < .1) return 0; return Math.sign(x) * Math.min(1, Math.pow((a - .1) / .9, 1.35)); }
function baseFov() { const a = innerWidth / innerHeight; return a >= 1 ? 60 : Math.min(100, 2 * Math.atan(Math.tan(30 * Math.PI / 180) / a) * 180 / Math.PI); }
function touchX() {
  const pc = player.car;
  if (pc && TOUCH) {
    let v = S.drive === 'inclinar' && tilt.ok ? tilt.v : steerCurve(joy.x) + dp.x;
    const sp = Math.abs(pc.fw || 0); v *= lerp(1, .72, clamp(sp / 35, 0, 1)); // a más velocidad, volante más suave
    return clamp(v, -1, 1);
  }
  return joy.x + dp.x;
}
function touchY() {
  if (player.car && TOUCH && S.drive !== 'joystick') return ped.gas - ped.brk;
  return joy.y + dp.y;
}
function setDrive(m) {
  S.drive = m; save(); document.body.classList.toggle('drvjoy', m === 'joystick');
  $('mDrv').textContent = 'Conducción: ' + (m === 'pedales' ? 'pedales' : m === 'joystick' ? 'joystick' : 'inclinar móvil');
  if (m === 'inclinar') {
    const D = window.DeviceOrientationEvent;
    if (D && typeof D.requestPermission === 'function') D.requestPermission().then(r => { if (r !== 'granted') { hint('Sin permiso para el giroscopio: vuelvo a pedales', 3); setDrive('pedales'); } }).catch(() => setDrive('pedales'));
    else if (!D) { hint('Este móvil no deja usar el giroscopio', 3); setDrive('pedales'); return; }
    hint('Inclina el móvil como un volante. Se centra al subir al coche', 3.5);
  }
}
addEventListener('deviceorientation', e => {
  if (e.beta === null) return; const ang = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
  tilt.raw = ang === 90 ? e.beta : (ang === 270 || ang === -90) ? -e.beta : e.gamma; tilt.ok = true;
  tilt.v = clamp(steerCurve((tilt.raw - tilt.c) / 26), -1, 1);
});
function wireTouch12() {
  const P = (id, k) => { const b = $(id); const on = e => { e.preventDefault(); e.stopPropagation(); ped[k] = 1; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (er) { } };
    const off = () => { ped[k] = 0; b.classList.remove('on'); }; b.addEventListener('pointerdown', on); for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, off); };
  P('bGas', 'gas'); P('bBrk', 'brk');
  hold('bCar', () => { if (!uiOpen()) enterExit(); });
  hold('bWeap', () => cycleWeap());
  $('mDrv').onclick = () => setDrive(S.drive === 'pedales' ? 'joystick' : S.drive === 'joystick' ? 'inclinar' : 'pedales');
  $('radar').addEventListener('click', () => { if (!uiOpen()) toggleMap(); });
  setDrive(S.drive);
}
let wasCar = false, btnT = 0;
function updBlock12(dt) {
  const pc = player.car;
  if (pc && !wasCar) { tilt.c = tilt.raw; ped.gas = ped.brk = 0; }
  wasCar = !!pc;
  if (!TOUCH) return;
  btnT -= dt; if (btnT > 0) return; btnT = .15;
  const bA = $('bAct'), bC = $('bCar'), bP = $('bPunch'), bW = $('bWeap');
  if (pc) { bA.textContent = 'SALIR'; bA.classList.remove('dim'); bC.style.display = 'none'; return; }
  const it = !uiOpen() && S.over <= 0 ? findInteract() : null;
  let carNear = false;
  if (!S.inside) for (const c of cars) { if (c.noSteal) continue; if (Math.hypot(c.x - player.x, c.z - player.z) < 4.2) { carNear = true; break; } }
  bA.textContent = it ? (it.short || 'USAR') : carNear ? 'COCHE' : 'USAR';
  bA.classList.toggle('dim', !it && !carNear);
  bC.style.display = carNear && it ? '' : 'none';
  bP.textContent = S.eq === 'puno' ? 'PEGAR' : (S.eq === 'pistola' || S.eq === 'taser') ? 'DISPARAR' : 'GOLPEAR';
  const nm = { puno: 'PUÑOS', porra: 'PORRA', taser: 'TÁSER', pistola: 'PISTOLA' }[S.eq] || 'ARMA';
  bW.innerHTML = nm + '<br><small>cambiar</small>'; bW.style.display = Object.keys(S.weap).some(w => S.weap[w]) ? '' : 'none';
}


// =====================================================================
//  BLOQUE 13 · casa de la abuela de Gary (alijo), el Melilla, Mamelo,
//  Jareto, Aarón, el Rifino, Carrefour, control de la parada de bus,
//  motos y patinetes, policía menos exagerada
// =====================================================================
ITEMS.tussi = { n: 'Tussi', p: 50, k: 'droga', fx: 'tussi' };
FX.tussi = { dur: 50, hueSpin: .6, sat: 1.9, wob: .5, spd: 1.05, col: 'rgba(255,90,200,.13)', tox: .35, dance: 1, msg: 'Todo se ha vuelto rosa…' };
ITEMS.tacos = { n: 'Tacos franceses XL', p: 8, k: 'comida', hp: 45 };
ITEMS.pan = { n: 'Barra de pan', p: 1, k: 'comida', hp: 8 };
ITEMS.fruta = { n: 'Plátanos', p: 2, k: 'comida', hp: 10, tox: -.05 };
ITEMS.pizza = { n: 'Pizza congelada', p: 4, k: 'comida', hp: 35 };
ITEMS.chuches = { n: 'Bolsa de chuches', p: 2, k: 'comida', hp: 6 };
SHOPS.supeco = { t: 'Carrefour Market', sub: 'Avenida de Madrid · caja', items: ['pan', 'fruta', 'bocata', 'pizza', 'chuches', 'patatas', 'agua', 'refresco', 'cerveza', 'litrona', 'bebidaE', 'botiquin', 'rasca'] };
SHOPS.jareto = { t: 'Lo de Jareto', sub: 'El único que tiene tussi en todo el pueblo', items: ['maria', 'dry', 'polen', 'tussi'] };
SHOPS.mamelo = { t: 'Mamelo · DJ & más', sub: 'Con toda la movie', items: ['maria', 'pastis', 'popper', 'globos'] };
SHOPS.rifino = { t: 'El Rifino', sub: 'Tacos franceses', items: ['tacos', 'patatas', 'refresco', 'agua'] };
SHOPS.rif_polen = { t: 'El de la mesa del fondo', sub: 'Por lo bajo', items: ['polen'] };
SHOPS.rif_dry = { t: 'El de la gorra', sub: 'Por lo bajo', items: ['dry'] };
if (typeof HOURS !== 'undefined') {
  HOURS.carrefour = HOURS.supeco = { n: 'Carrefour Market', w: sch(LS, [[9, 21.5]]), t: 'lun–sáb 9:00–21:30 · dom cerrado' };
  HOURS.rifino = { n: 'El Rifino', w: sch([0, 1, 2, 3, 6], [[13, 16.5], [20, 24]], [4, 5], [[13, 16.5], [20, 26]]), t: '13:00–16:30 y 20:00–24:00 (vie y sáb hasta las 2:00)' };
}
const ILLEGAL_W = ['pistola', 'taser', 'porra'];
function isDrug(k) { return ITEMS[k] && ITEMS[k].k === 'droga'; }
function addAcc(g, kind) { // gafas, gafas de sol, dilataciones, pelo rizado
  const M = (c) => new THREE.MeshLambertMaterial({ color: c });
  if (kind === 'gafas' || kind === 'sol') {
    const m = M(kind === 'sol' ? 0x0a0a0a : 0x222222);
    for (const sx of [-.048, .048]) { const l = new THREE.Mesh(BOX, m); l.scale.set(.06, kind === 'sol' ? .04 : .045, .01); l.position.set(sx, 1.672, .128); if (kind === 'gafas') { l.material = new THREE.MeshLambertMaterial({ color: 0x9fb8c8, transparent: true, opacity: .55 }); } g.add(l);
      if (kind === 'gafas') { const fr = new THREE.Mesh(BOX, m); fr.scale.set(.066, .052, .006); fr.position.set(sx, 1.672, .125); g.add(fr); } }
    const br = new THREE.Mesh(BOX, m); br.scale.set(.03, .008, .008); br.position.set(0, 1.676, .13); g.add(br);
    for (const sx of [-.08, .08]) { const p = new THREE.Mesh(BOX, m); p.scale.set(.006, .01, .12); p.position.set(sx, 1.676, .07); g.add(p); }
  }
  if (kind === 'dilata') for (const sx of [-.122, .122]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .012, 10), M(0x111111)); d.rotation.z = Math.PI / 2; d.position.set(sx, 1.61, 0); g.add(d); }
  if (kind === 'rizos') { const m = M(0x2b1a10); for (let i = 0; i < 26; i++) { const a = Math.random() * 6.283, h = Math.random(); const s = new THREE.Mesh(G_SPH, m); s.scale.setScalar(.07 + Math.random() * .03); s.position.set(Math.sin(a) * (.13 + h * .02), 1.5 + h * .28, Math.cos(a) * .12 - .03 - (h < .4 ? .04 : 0)); if (s.position.z > .08 && s.position.y < 1.72) s.position.z = -.02; g.add(s); } }
}
function mkChar(o) {
  addChar(o); const c = CHARS[CHARS.length - 1];
  c.hx = c.x; c.hz = c.z; if (c.room) { c.y0 = IY; c.g.position.set(c.x, IY + .08, c.z); } else c.g.position.set(c.x, hgt(c.x, c.z) + .08, c.z);
  if (o.tall) c.g.scale.set(1, o.tall, 1); for (const a of (o.acc || [])) addAcc(c.g, a);
  return c;
}

// ---------- casa de la abuela de Gary (encima del Bar Ortiz) ----------
if (!S.stash) S.stash = { inv: {}, weap: {} };
function buildGary() {
  const R = roomShell('gary', 18, 9, 7, '#93a4b5', '#d9bba3', '#f4f1ea'), G = R.G, ox = R.ox, oz = R.oz, y = IY, HW = 4.5, HD = 3.5;
  const L = m => new THREE.MeshLambertMaterial(m);
  // --- texturas: papel pintado de rayas, friso de madera, suelo de baldosa y techo de placas ---
  const paper = canvasTex(128, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#8b9db0' : '#a3b3c3'; g.fillRect(i * 16, 0, 16, h); }
    g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 2; for (let i = 0; i < 8; i++) { g.beginPath(); for (let yy = 0; yy <= h; yy += 8) g.lineTo(i * 16 + 8 + Math.sin(yy / 14 + i) * 4, yy); g.stroke(); } });
  paper.repeat.set(4, 1);
  const wood = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#d8b56c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(120,80,30,${.08 + (i % 3) * .04})`; g.fillRect(i * 16, 0, 1.5, h); }
    for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(150,100,40,.15)'; g.beginPath(); const x0 = Math.random() * w; g.moveTo(x0, 0); g.bezierCurveTo(x0 + 4, h * .3, x0 - 4, h * .6, x0 + 2, h); g.stroke(); } });
  wood.repeat.set(3, 1);
  const tiles = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#dcc0a6'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(120,110,105,${.15 + Math.random() * .2})`; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); let x = Math.random() * w, yy = Math.random() * h; g.moveTo(x, yy); for (let k = 0; k < 4; k++) { x += (Math.random() - .5) * 60; yy += (Math.random() - .5) * 60; g.lineTo(x, yy); } g.stroke(); }
    g.strokeStyle = '#b89c86'; g.lineWidth = 3; for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); } });
  tiles.repeat.set(9 / 1.2, 7 / 1.2);
  const ceil = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#f2efe8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .06})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.strokeStyle = '#d8d3c8'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2); });
  ceil.repeat.set(9 / .6, 7 / .6);
  const plane = (w, h, m, x, yy, z, ry, rx = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, yy, z); p.rotation.set(rx, ry, 0, 'YXZ'); scene.add(p); return p; };
  plane(9, 7, L({ map: tiles }), ox, y + .012, oz, 0, -Math.PI / 2);
  plane(9, 7, L({ map: ceil }), ox, y + 3.39, oz, 0, Math.PI / 2);
  const mP = L({ map: paper }), mW = L({ map: wood });
  for (const [w, x, z, ry] of [[9, ox, oz - HD + .01, 0], [9, ox, oz + HD - .01, Math.PI], [7, ox - HW + .01, oz, Math.PI / 2], [7, ox + HW - .01, oz, -Math.PI / 2]]) {
    plane(w, 2.3, mP, x, y + 2.25, z, ry); plane(w, 1.1, mW, x, y + .55, z, ry);
  }
  // remates: moldura del techo y listón del friso
  for (const [x, z, hw, hd] of [[ox, oz - HD + .03, HW, .03], [ox, oz + HD - .03, HW, .03], [ox - HW + .03, oz, .03, HD], [ox + HW - .03, oz, .03, HD]]) {
    G.box(x, y + 1.08, z, hw, .05, hd, 1, 0, col('#b8924c')); G.box(x, y + 3.3, z, hw, .1, hd, 1, 0, col('#fbfaf6'));
  }
  // --- la mesa de los dos cajones, en medio del salón ---
  G.box(ox, y, oz, .7, .74, .45, 1, 0, col('#5d3b22'), col('#7a4f2e'));
  for (const sx of [-.33, .33]) { G.box(ox + sx, y + .5, oz + .455, .28, .14, .01, 1, 0, col('#4a2e1a')); G.box(ox + sx, y + .57, oz + .47, .05, .025, .02, 1, 0, col('#c9a227')); }
  G.box(ox, y + .742, oz, .5, .01, .3, 1, 0, col('#efe6d0'));
  // --- puerta del balcón: doble hoja de aluminio blanco con visillos ---
  const bx = ox + HW - .02, bz = oz - 1.6;
  G.box(bx, y, bz, .04, 2.25, .8, 1, 0, col('#f3f3f3'));
  const glass = plane(1.45, 2.05, new THREE.MeshBasicMaterial({ color: 0x8fd3ff }), bx - .03, y + 1.07, bz, -Math.PI / 2); houseWins.push(glass.material);
  G.box(bx - .05, y + 1.07, bz, .03, 1.05, .03, 1, 0, col('#ffffff')); G.box(bx - .05, y + 2.1, bz, .03, .04, .76, 1, 0, col('#ffffff'));
  for (const e of [-1, 1]) G.box(bx - .1, y + .1, bz + e * .95, .04, 2.1, .2, 1, 0, col('#f4f1ea')); // visillos
  // --- sofá granate con manta de flores, cojines y un trapo amarillo ---
  sofa(G, ox + 1.9, oz - HD + .55, 0, '#7a1c22', 1.15);
  G.box(ox + 1.9, y + .43, oz - HD + .62, 1.05, .03, .36, 1, 0, col('#4a4a6a'));
  for (let i = 0; i < 12; i++) G.box(ox + 1.0 + Math.random() * 1.8, y + .465, oz - HD + .35 + Math.random() * .55, .06, .005, .06, 1, 0, col(pickM(['#c96f4a', '#e3c46b', '#6d8fb3', '#f0e4d0'])));
  for (const [x, c] of [[ox + 1.1, '#dfe9f3'], [ox + 1.55, '#8fb7d6'], [ox + 2.8, '#dfe9f3']]) G.box(x, y + .5, oz - HD + .36, .2, .2, .08, 1, 0, col(c));
  G.box(ox + 2.7, y + .82, oz - HD + .26, .18, .04, .1, 1, 0, col('#f4d03f'));
  // --- mesa camilla con mantel de ganchillo y botellas ---
  const mc = new THREE.Mesh(new THREE.CylinderGeometry(.5, .56, .74, 18), L({ color: 0xf0eadf })); mc.position.set(ox + 3.6, y + .37, oz - .2); scene.add(mc);
  const lace = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#f7f2e8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9bca6'; for (let r = 8; r < 64; r += 8) { g.beginPath(); g.arc(64, 64, r, 0, 7); g.stroke(); } for (let a = 0; a < 16; a++) { g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(a / 16 * 6.283) * 64, 64 + Math.sin(a / 16 * 6.283) * 64); g.stroke(); } }, false);
  const top = new THREE.Mesh(new THREE.CircleGeometry(.56, 24), L({ map: lace })); top.rotation.x = -Math.PI / 2; top.position.set(ox + 3.6, y + .745, oz - .2); scene.add(top);
  for (const [dx, dz, c, h] of [[-.15, .05, 0x2e7d32, .32], [.1, -.12, 0xf1f1f1, .26], [.2, .15, 0x6d4c41, .3], [-.05, -.2, 0x90caf9, .22]]) { const bt = new THREE.Mesh(new THREE.CylinderGeometry(.045, .05, h, 8), L({ color: c })); bt.position.set(ox + 3.6 + dx, y + .745 + h / 2, oz - .2 + dz); scene.add(bt); }
  // --- dos sillones orejeros con mantas naranjas ---
  const armchair = (x, z, ang) => { const c = Math.cos(ang), s = Math.sin(ang), P = (lx, lz) => [x + lx * c - lz * s, z + lx * s + lz * c], cr = col('#d8c79a');
    G.box(x, y, z, .42, .42, .4, c, s, cr); { const [a, b] = P(0, -.36); G.box(a, y + .42, b, .42, .62, .1, c, s, cr); }
    for (const e of [-1, 1]) { const [a, b] = P(e * .38, 0); G.box(a, y + .42, b, .07, .2, .4, c, s, cr); const [a2, b2] = P(e * .38, -.28); G.box(a2, y + .62, b2, .07, .38, .12, c, s, cr); }
    { const [a, b] = P(0, -.3); G.box(a, y + .85, b, .44, .3, .14, c, s, col('#f0a540')); } { const [a, b] = P(.05, .05); G.box(a, y + .43, b, .36, .02, .34, c, s, col('#e8952e')); }
    { const [a, b] = P(-.4, .1); G.box(a, y + .2, b, .03, .45, .3, c, s, col('#e8952e')); } };
  armchair(ox - HW + .55, oz - 1.5, Math.PI / 2); armchair(ox - HW + .55, oz + .2, Math.PI / 2);
  // --- sillas: una tallada oscura, una de enea con cenicero y una con cojín rojo ---
  const carved = (x, z, a) => { const c = Math.cos(a), s = Math.sin(a), cr = col('#3b2314'); G.box(x, y, z, .21, .46, .2, c, s, cr); G.box(x - s * .19, y + .46, z - c * .19, .21, .55, .025, c, s, cr); G.box(x - s * .19, y + .9, z - c * .19, .24, .06, .03, c, s, col('#2a180d')); };
  const enea = (x, z, a, cush) => { const c = Math.cos(a), s = Math.sin(a), cr = col('#3a2416'); for (const [lx, lz] of [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]]) G.box(x + lx * c - lz * s, y, z + lx * s + lz * c, .02, .44, .02, c, s, cr);
    G.box(x, y + .42, z, .2, .025, .2, c, s, col(cush || '#c9a76a')); G.box(x - s * .19, y + .44, z - c * .19, .2, .5, .02, c, s, cr); for (let k = 0; k < 4; k++) G.box(x - s * .19, y + .52 + k * .12, z - c * .19, .2, .015, .025, c, s, cr); };
  carved(ox - HW + .4, oz - 2.75, Math.PI / 2); enea(ox - HW + .4, oz + 1.35, Math.PI / 2); enea(ox - HW + .4, oz + 2.3, Math.PI / 2, '#a8232b');
  G.box(ox - HW + .4, y + .45, oz + 1.35, .06, .015, .06, 1, 0, col('#9e9e9e'));
  const chair = (x, z, a) => { const c = Math.cos(a), s = Math.sin(a); G.box(x, y, z, .2, .45, .2, c, s, col('#6b4423')); G.box(x - s * .18, y + .45, z - c * .18, .2, .45, .025, c, s, col('#6b4423')); };
  for (const [x, z, a] of [[-.9, 0, Math.PI / 2], [.9, 0, -Math.PI / 2], [0, -.8, 0], [0, .8, Math.PI], [3.8, 1.6, -1.6], [3.8, 2.6, -1.5], [-1.4, -2.95, 0], [1.6, 2.95, Math.PI]]) chair(ox + x, oz + z, a);
  // --- la tele en una mesa al lado de la puerta ---
  G.box(ox - 2.2, y, oz + 2.9, .6, .7, .32, 1, 0, col('#5d3b22'));
  G.box(ox - 2.2, y + .7, oz + 2.95, .38, .28, .05, 1, 0, col('#222')); G.box(ox - 2.2, y + .84, oz + 2.92, .32, .2, .01, 1, 0, col('#3c5a7a'));
  // --- cuadros: el lienzo grande encima de los sillones y una foto enmarcada ---
  const art = canvasTex(256, 384, (g, w, h) => { // óleo original: el castillo de la Coracera al anochecer
    const sk = g.createLinearGradient(0, 0, 0, h); sk.addColorStop(0, '#2b1d3a'); sk.addColorStop(.55, '#b5654a'); sk.addColorStop(.75, '#e8b070'); g.fillStyle = sk; g.fillRect(0, 0, w, h);
    g.fillStyle = '#3d2b22'; g.beginPath(); g.moveTo(0, h * .78); g.quadraticCurveTo(w * .5, h * .62, w, h * .8); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    g.fillStyle = '#5a4434'; g.fillRect(w * .28, h * .46, w * .44, h * .24); g.fillRect(w * .44, h * .34, w * .14, h * .14);
    for (let i = 0; i < 7; i++) g.fillRect(w * .28 + i * w * .065, h * .43, w * .035, h * .035); for (let i = 0; i < 3; i++) g.fillRect(w * .44 + i * w * .05, h * .315, w * .028, h * .03);
    g.fillStyle = '#f6c56a'; g.fillRect(w * .48, h * .55, w * .03, h * .04);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,230,200' : '30,15,10'},.05)`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); } }, false);
  plane(.95, 1.4, L({ color: 0xb08d3a }), ox - HW + .025, y + 2.15, oz - .65, Math.PI / 2);
  plane(.82, 1.27, L({ map: art }), ox - HW + .035, y + 2.15, oz - .65, Math.PI / 2);
  const photo = canvasTex(64, 80, (g, w, h) => { g.fillStyle = '#e9dcc4'; g.fillRect(0, 0, w, h); g.fillStyle = '#7d8b97'; g.fillRect(6, 6, w - 12, h - 12); g.fillStyle = '#c9a98a'; g.beginPath(); g.arc(w / 2, h * .42, 11, 0, 7); g.fill(); g.fillStyle = '#5a4a3a'; g.fillRect(w / 2 - 15, h * .6, 30, h * .3); }, false);
  plane(.42, .52, L({ color: 0xc9a227 }), ox + .3, y + 2.25, oz - HD + .02, 0); plane(.36, .45, L({ map: photo }), ox + .3, y + 2.25, oz - HD + .03, 0);
  // --- detalles: la cuerda en el suelo ---
  for (let i = 0; i < 9; i++) G.box(ox + .9 + i * .13, y + .015, oz + 1.4 + Math.sin(i * .9) * .12, .08, .012, .015, Math.cos(i * .4), Math.sin(i * .4), col('#d9d4c7'));
  finishRoom(R); glow(ox, IY + 3.38, oz, 1, .3);
  wallSign('Casa de la abuela de Gary', ox - 1.6, y + 2.75, oz - HD + .03, 0, 2.2, .4, '#5d3b22', '#efe6d0');
  DOORS.push({ room: 'gary', x: ox, z: oz + .7, r: 1.3, label: 'Abrir los cajones (alijo)', short: 'ALIJO', act: stashDlg });
  DOORS.push({ room: 'gary', x: ox + 3.7, z: oz - 1.6, r: 1.2, label: 'Salir al balcón', short: 'BALCÓN', act: () => { S.tox = Math.max(0, (S.tox || 0) - .1); hint('Sales al balcón: La Marquesina a tus pies. Aire fresco.', 3); } });
  DOORS.push({ room: 'gary', x: ox - 2.2, z: oz + 2.3, r: 1.1, label: 'Ver la tele de la abuela', short: 'TELE', act: () => hint(pickM(['Echan un concurso de los de toda la vida. La abuela lo tendría puesto a todo volumen.', 'Noticias: «Aumentan los controles de la Guardia Civil en la Sierra Oeste».', 'Telenovela. Alguien ha descubierto que su hermano es su padre.']), 3.5) });
  const od = DOORS.find(d => d.id === 'ortiz'); const p = od ? { x: od.x + 3.2, z: od.z } : roadPointNear(POI.corredera);
  const g = new THREE.Group(); const ring = new THREE.Mesh(new THREE.TorusGeometry(.8, .06, 6, 24), new THREE.MeshBasicMaterial({ color: 0xc9a227 })); ring.rotation.x = Math.PI / 2; ring.position.y = .1; g.add(ring);
  const sp = textSprite('Portal · 2º piso', .5, '#fff', 'rgba(90,60,30,.9)'); sp.position.y = 2.4; g.add(sp); g.position.set(p.x, hgt(p.x, p.z), p.z); scene.add(g);
  DOORS.push({ id: 'gary', x: p.x, z: p.z, r: 1.8, label: 'Subir a casa de la abuela de Gary', short: 'SUBIR', act: () => enterRoom('gary') });
  POI.d_gary = { id: 'd_gary', name: 'Casa de la abuela de Gary · alijo', x: p.x, z: p.z, kind: 'shop', rp: p };
  ROOM_NAMES.gary = 'Casa de la abuela de Gary';
}
function stashDlg() {
  const st = S.stash, mine = Object.keys(S.inv).filter(isDrug), myW = ILLEGAL_W.filter(w => S.weap[w]);
  const inside = [...Object.keys(st.inv).map(k => ITEMS[k].n + ' ×' + st.inv[k]), ...Object.keys(st.weap).filter(w => st.weap[w]).map(w => w)];
  const opts = [];
  if (mine.length || myW.length) opts.push(['Guardar todo lo ilegal', () => {
    for (const k of mine) { st.inv[k] = (st.inv[k] || 0) + S.inv[k]; delete S.inv[k]; }
    for (const w of myW) { st.weap[w] = true; S.weap[w] = false; } if (myW.includes(S.eq)) equip('puno');
    save(); dlgText('Alijo', 'Guardado en los cajones. Aquí no lo busca ni la Guardia Civil ni la abuela.'); setOpts([['Cerrar', closeDlg]]); }]);
  for (const k of Object.keys(st.inv).slice(0, 6)) opts.push(['Coger ' + ITEMS[k].n + ' (' + st.inv[k] + ')', () => { addItem(k); st.inv[k]--; if (!st.inv[k]) delete st.inv[k]; save(); stashDlg(); }]);
  for (const w of Object.keys(st.weap).filter(w => st.weap[w])) opts.push(['Coger ' + w, () => { st.weap[w] = false; S.weap[w] = true; save(); stashDlg(); }]);
  opts.push(['Cerrar', closeDlg]);
  openDlg({ name: 'Alijo · cajones de la mesa', text: inside.length ? 'Dentro hay: ' + inside.join(', ') + '.' : 'Los cajones están vacíos. Bueno, hay un dedal y caramelos de menta de 1998.', opts });
}

// ---------- el Melilla: guardia largo, feo, con gafas… y fumeta ----------
let melilla = null;
function makeMelilla(b) {
  if (melilla && brawlers.includes(melilla)) return false;
  b.melilla = true; melilla = b; b.g.scale.set(1, 1.13, 1); addAcc(b.g, 'gafas');
  const lb = textSprite('El Melilla', .3, '#ffe08a', 'rgba(0,0,0,.6)'); lb.position.y = 2.05; b.g.add(lb); return true;
}
function melillaFrisk(b) {
  const pair = [b]; b.st = 'check';
  const drugs = Object.keys(S.inv).filter(isDrug), smoke = ['maria', 'polen', 'dry'].find(k => S.inv[k]);
  const done = () => setTimeout(() => { if (b.st === 'check') b.st = 'patrol'; }, 3000);
  const opts = [];
  if (smoke) opts.push(['Ofrecerle un porro para que te deje en paz', () => { S.inv[smoke]--; if (!S.inv[smoke]) delete S.inv[smoke]; save(); dlgPlain('El Melilla', 'Hombre… esto no lo has visto, ¿eh? Venga, circula, circula.'); done(); }]);
  opts.push(['Dejar que te cachee', () => {
    if (!drugs.length) { dlgPlain('El Melilla', 'Nada. Qué aburrido eres, chaval. Circula.'); done(); return; }
    for (const k of drugs) delete S.inv[k]; save();
    dlgPlain('El Melilla', 'Esto… queda requisado. Lo requiso yo. Personalmente. Ni multa ni nada, que hoy estoy generoso.'); done(); }]);
  opts.push(['Salir corriendo', () => { closeDlg(); b.st = 'fight'; setWanted(1); hint('El Melilla corre como una jirafa con gafas', 2.5); }]);
  openDlg({ name: 'El Melilla', text: pickM(['Alto, alto… control. A ver qué llevamos por aquí, ¿eh?', 'Buenas nocheees. Vacía los bolsillos, que me tienes cara de llevar algo bueno.', 'Control rutinario. Tú tranquilo, que yo soy muy comprensivo… según lo que lleves.']), opts });
}
function hookMelilla() {
  const oFrisk = frisk; frisk = b => { if (b.melilla) return melillaFrisk(b); return oFrisk(b); };
  const oNewCop = newCop; newCop = (x, z, gc) => { const b = oNewCop(x, z, gc); if (gc && b && Math.random() < .22) makeMelilla(b); return b; };
}

// ---------- Mamelo, Jareto y Aarón ----------
function buildNewChars() {
  const T = POI.toros;
  mkChar({ id: 'mamelo', name: 'Mamelo', ...roadPointNear({ x: T.x - 34, z: T.z - 22 }), look: ['#111111', '#e0ac83', '#1b1b1b', '#3b2a1f'], tall: 1.14, acc: ['sol', 'dilata'],
    lines: ['¿Sabes quién soy? Mamelo. DJ. Medio famoso. Bueno, famoso famoso.', 'Este finde pincho en… bueno, todavía no me han confirmado, pero pincho.', 'Me ha escrito un sello de Ibiza. Bueno, me han dado like.', '¿De qué te ríes? Todo el pueblo se ríe, pero yo tengo más seguidores que el alcalde.', 'Las gafas de sol no me las quito ni de noche. Es la imagen, hermano.'],
    extra: () => [['¿Qué llevas, DJ?', () => { closeDlg(); openShop('mamelo'); }]] });
  mkChar({ id: 'jareto', name: 'Jareto', ...roadPointNear({ x: T.x + 30, z: T.z - 8 }), look: ['#4e6b3a', '#c68a5e', '#2c3e50', '#111'], opt: { cap: '#2d3436' },
    lines: ['¿Qué pasa, chaval? Tengo maría, dry, polen sucio… y lo otro.', 'El tussi solo lo tengo yo en todo el pueblo. Que no te engañen.', 'Vivo aquí al lado de la plaza de toros. Llama dos veces y espera.', 'Si te pregunta la Guardia Civil, yo vendo calcetines.'],
    extra: () => [['A ver qué tienes', () => { closeDlg(); openShop('jareto'); }]] });
  mkChar({ id: 'aaron', name: 'Aarón', ...roadPointNear({ x: POI.corredera.x - 40, z: POI.corredera.z + 20 }), look: ['#7d5a3c', '#f1c9a5', '#3d5a80', '#2b1a10'], acc: ['rizos'],
    lines: AARON_L.slice(0, 4), extra: () => aaronExtra() });
  const b = chr('buca'); if (b) b.lines = b.lines.map(l => l.startsWith('¡Voiii') ? l : '¡Voiii! ' + l).concat(['¡Voiii! ¿Qué pasa, máquina?', '¡Voiiiii! ¡Cuánto tiempo!']);
  const al = chr('alexis'); if (al) { const old = al.extra; al.extra = () => {
    const has = ['maria', 'polen', 'dry'].find(k => S.inv[k]); const o = [];
    if (has) o.push(['Darle una china (' + ITEMS[has].n + ')', () => { S.inv[has]--; if (!S.inv[has]) delete S.inv[has]; save(); dlgText('Paco Alexis', '¡Eres el mejor! Te la devuelvo… cuando tenga un duro. O sea, nunca.'); }]);
    o.push(['Pasarle la chusta', () => dlgText('Paco Alexis', fxS.list.some(f => f.id === 'maria' || f.id === 'polen' || f.id === 'dry') ? '¡Gracias, tío! Unos tiritos y como nuevo. Pagarte no te pago, que no tengo un duro.' : '¿Qué chusta? Si no llevas nada, mentiroso.')]);
    return o; }; al.lines = al.lines.concat(['No tengo un duro, pero tengo mucha conversación.']); }
}
const AARON_L = ['¿Tú te has fijado en que las palomas de la iglesia nunca duermen? Son drones, tío.', 'El pantano lo vaciaron en los 90 para esconder algo. Yo lo sé.', 'El castillo tiene un túnel hasta Pelayos. Lo usan los de Pelayos para venir a robarnos las fiestas.', 'Las farolas nuevas graban lo que dices. Por eso hablo bajito.', 'El 551 no va a Madrid. Da vueltas y te deja en el mismo sitio, y tú no te das cuenta.', 'Los reptilianos se reúnen en el Ayuntamiento los martes. Por eso cierran tarde.', 'Si miras el castillo desde La Marquesina a las tres de la mañana, se ve una luz. Señales.', 'La Lola sabe cosas. Muchas cosas.'];
const AARON_M = [
  ['Las antenas del castillo', 'Ve al castillo y mira si la antena emite. Luego baja a la iglesia y comprueba si las palomas reaccionan.', ['castillo', 'iglesia']],
  ['El submarino del pantano', 'Hay un submarino en el pantano. Ve a mirar al muro, luego al chiringuito, y cuéntame.', ['pantano', 'chopera']],
  ['Los reptilianos del Ayuntamiento', 'Ve a fisgar al Ayuntamiento. Si te ven… corre.', ['ayto', 'WANTED']],
  ['El túnel a Pelayos', 'El túnel empieza en el castillo y sale por la ermita. Compruébalo antes de que lo tapen.', ['castillo', 'cristo']],
  ['Las luces de la plaza de toros', 'Anoche vi luces en la plaza de toros. Ve, y luego al polideportivo, que es donde aterrizan.', ['toros', 'deportes']],
  ['El 551 fantasma', 'Coge nota: ve a la parada de La Marquesina y luego a la piscina. Si el bus te sigue, es que tengo razón.', ['corredera', 'piscina']],
];
let aaronN = 0, aaronT = 120, aaronOffer = null;
function aaronNewOffer() {
  const [n, txt, stp] = pickM(AARON_M); const steps = [];
  for (const k of stp) { if (k === 'WANTED') steps.push({ wanted: 1, txt: '¡Te han visto fisgando! Despista a la Guardia Civil' }); else if (POI[k]) steps.push({ to: k, txt: 'Aarón: ' + (POI[k].name || k) + '. Mira bien…', done: pickM(['No hay nada raro… o eso quieren que creas', 'Has visto algo moverse. O era un gato', 'Apuntas todo en el móvil para Aarón']) }); }
  aaronOffer = { id: 'aaron_' + (++aaronN), giver: 'aaron', name: n, pay: 120 + Math.floor(Math.random() * 5) * 30, offer: txt, side: true, steps, after: () => { S.fame += 40; } };
}
function aaronExtra() {
  const o = []; if (!aaronOffer) aaronNewOffer();
  if (!S.mission && aaronOffer) o.unshift(['★ Misión de Aarón: ' + aaronOffer.name, () => { const m = aaronOffer; dlgText('Aarón', m.offer + 'Te doy ' + m.pay + ' € si me traes pruebas.'); setOpts([['Vale, loco', () => { closeDlg(); aaronOffer = null; startSide(m); }], ['Paso', closeDlg]]); }]);
  return o;
}
function updAaron(dt) {
  const c = chr('aaron'); if (!c) return; aaronT -= dt;
  const d = Math.hypot(player.x - c.x, player.z - c.z);
  if (aaronT <= 0 && d > 90 && !S.inside && !S.mission) { // aparece en cualquier sitio del pueblo
    aaronT = mr(150, 260); const r = spawnPoint(30, 70, false); if (!r) return;
    const x = r.s.ax + r.s.dx * r.t, z = r.s.az + r.s.dz * r.t; const off = r.s.w / 2 + 1;
    c.x = c.hx = x - r.s.dz * off; c.z = c.hz = z + r.s.dx * off; c.wp = null; c.g.position.set(c.x, hgt(c.x, c.z) + .08, c.z);
    c.lines = [pickM(AARON_L), pickM(AARON_L), pickM(AARON_L)]; aaronNewOffer();
  }
}

// ---------- El Rifino (tacos franceses) ----------
function buildRifino() {
  const R = roomShell('rifino', 20, 12, 9, '#fff3e0', '#3e2723', '#2b2b2b'), G = R.G, ox = R.ox, oz = R.oz, y = IY;
  G.box(ox - 2, y, oz - 3.6, 3.4, 1.05, .5, 1, 0, col('#e65100'), col('#fafafa'));
  G.box(ox - 2, y + 1.05, oz - 3.6, 3.4, .5, .02, 1, 0, col('#b0bec5')); // vitrina
  G.box(ox - 2, y + 1.6, oz - 4.45, 3, .4, .02, 1, 0, col('#ffcc80'));
  for (let i = 0; i < 4; i++) G.box(ox - 4.4 + i * 1.6, y + .9, oz - 4.3, .5, .9, .15, 1, 0, col('#c62828')); // freidoras / plancha
  const seats = [];
  for (const [x, z] of [[2.5, -2.4], [2.5, .2], [2.5, 2.8], [-2.8, .6], [-2.8, 3]]) { tableSet(G, ox + x, oz + z, '#ff8f00', '#212121', 2); seats.push([ox + x, oz + z]); }
  finishRoom(R); glow(ox - 2, IY + 3.38, oz - 2, 1.4, .3); glow(ox + 2, IY + 3.38, oz + 1, 1.4, .3);
  wallSign('EL RIFINO\nTacos franceses', ox - 2, y + 2.6, oz - 4.47, 0, 3.2, 1, '#fff', '#e65100');
  wallSign('TACO M 6 € · L 8 € · XL 10 €\nSalsa argelina · samurái · fromagère', ox + 5.97, y + 2.2, oz - 1, -Math.PI / 2, 2.6, .8, '#fff', '#3e2723');
  shopNPC('rifino', ox - 2, oz - 4.1, 0, ['#e65100', '#c68a5e', '#212121', '#111'], 'Camarero del Rifino', ['¿Qué te pongo? El XL con salsa argelina es la verdad.', 'Los tacos franceses no son tacos ni son franceses. Pero están brutales.', '¿Con patatas dentro o fuera? Dentro, siempre dentro.'], 'rifino');
  // clientes sentados: según con quién hables, polen sucio, dry o nada
  const kinds = ['polen', 'nada', 'dry', 'nada', 'polen', 'dry', 'nada'];
  let i = 0;
  for (const [tx, tz] of seats) for (const s of [-1, 1]) {
    if (i >= kinds.length) break; const k = kinds[i++], x = tx + s * .72, z = tz;
    const n = roomNPC('rifino', x, z, s > 0 ? -Math.PI / 2 : Math.PI / 2, [pickM(SHIRTS), pickM(SKINS), pickM(PANTS), pickM(['#111', '#2b1d14', '#5a3a22'])], k === 'nada' ? 'Cliente del Rifino' : k === 'polen' ? 'El de la mesa del fondo' : 'El de la gorra', k === 'dry' ? { look: { cap: '#111' } } : {});
    n.g.position.y = IY - .31; const [l1, l2] = n.g.userData.legs; l1.rotation.x = l2.rotation.x = -1.45;
    n.talk = () => {
      if (k === 'nada') return openDlg({ name: n.name, text: pickM(['¿Qué miras? Estoy comiendo.', 'Aquí se viene a comer, no a buscar nada.', 'No tengo nada, chaval. Pídete un XL.']), opts: [['Perdona', closeDlg]] });
      openDlg({ name: n.name, text: k === 'polen' ? 'Psst… si buscas polen sucio, tengo. Pero aquí no lo saques.' : 'Tengo dry del bueno. Rápido, que entra gente.', opts: [['Vale, enséñamelo', () => { closeDlg(); openShop(k === 'polen' ? 'rif_polen' : 'rif_dry'); }], ['No, gracias', closeDlg]] });
    };
  }
  const p = roadPointNear({ x: POI.corredera.x + 40, z: POI.corredera.z + 34 });
  const g = new THREE.Group(); const ring = new THREE.Mesh(new THREE.TorusGeometry(.9, .07, 6, 24), new THREE.MeshBasicMaterial({ color: 0xff8f00 })); ring.rotation.x = Math.PI / 2; ring.position.y = .1; g.add(ring);
  const sp = textSprite('EL RIFINO · TACOS FRANCESES', .7, '#fff', 'rgba(230,81,0,.92)'); sp.position.y = 2.7; g.add(sp); g.position.set(p.x, hgt(p.x, p.z), p.z); scene.add(g);
  DOORS.push({ id: 'rifino', x: p.x, z: p.z, r: 2.2, label: 'Entrar en El Rifino (tacos franceses)', short: 'ENTRAR', act: () => enterRoom('rifino') });
  POI.d_rifino = { id: 'd_rifino', name: 'El Rifino · tacos franceses', x: p.x, z: p.z, kind: 'shop', rp: p }; ROOM_NAMES.rifino = 'El Rifino';
}

// ---------- Carrefour (antes Supeco) con interior ----------
function buildCarrefour() {
  const R = roomShell('carrefour', 19, 18, 13, '#f5f5f5', '#d7d7d2', '#ffffff'), G = R.G, ox = R.ox, oz = R.oz, y = IY;
  const prod = ['#e53935', '#1e88e5', '#fdd835', '#43a047', '#fb8c00', '#8e24aa', '#ffffff', '#6d4c41'];
  for (let i = 0; i < 4; i++) { const x = ox - 6 + i * 3.4; shelf(G, x - .45, oz - 1, Math.PI / 2, 4.2, 1.8, .4, 4, prod, '#90a4ae'); shelf(G, x + .45, oz - 1, -Math.PI / 2, 4.2, 1.8, .4, 4, prod, '#90a4ae'); }
  for (let i = 0; i < 5; i++) G.box(ox - 7 + i * 3, y, oz - 6.1, 1.4, 1.9, .35, 1, 0, col('#cfd8dc'), col('#eceff1')); // neveras al fondo
  for (let i = 0; i < 5; i++) G.box(ox - 7 + i * 3, y + .95, oz - 5.74, 1.35, .9, .01, 1, 0, col(['#b3e5fc', '#ffe0b2', '#c8e6c9', '#ffcdd2', '#e1bee7'][i]));
  for (const x of [-4, 0, 4]) { G.box(ox + x, y, oz + 4.2, 1.2, .9, .4, 1, 0, col('#455a64'), col('#263238')); G.box(ox + x - .6, y + .9, oz + 4.2, .2, .3, .2, 1, 0, col('#111')); }
  for (let i = 0; i < 5; i++) { const cx = ox + 7.2, cz = oz + 1 + i * .55; G.box(cx, y + .4, cz, .35, .3, .25, 1, 0, col('#9e9e9e')); }
  finishRoom(R); for (const x of [-5, 0, 5]) for (const z of [-3, 2]) glow(ox + x, IY + 3.38, oz + z, 1.8, .3);
  wallSign('Carrefour Market', ox, y + 2.75, oz - 6.47, 0, 4, .7, '#ffffff', '#1e4d9e');
  wallSign('FRUTA · PAN · BEBIDAS · CONGELADOS', ox + 8.97, y + 2.4, oz - 1, -Math.PI / 2, 3.5, .5, '#1e4d9e', '#ffffff');
  for (const x of [-4, 4]) shopNPC('carrefour', ox + x, oz + 4.75, Math.PI, ['#1e4d9e', pickM(SKINS), '#263238', pickM(['#111', '#6d4c41', '#c9a227'])], 'Cajera del Carrefour', ['Buenas. ¿Tienes la tarjeta Club?', '¿Bolsa? Son 10 céntimos.', 'Pasa por aquí, que esta caja está libre.'], 'supeco');
  for (let i = 0; i < 6; i++) roomNPC('carrefour', ox - 6 + Math.random() * 12, oz - 4 + Math.random() * 6, Math.random() * 6.28, [pickM(SHIRTS), pickM(SKINS), pickM(PANTS), pickM(['#111', '#2b1d14', '#bbb'])], null);
  ROOM_NAMES.carrefour = 'Carrefour Market';
  const d = DOORS.find(dd => dd.id === 'supeco');
  if (d) { d.label = 'Entrar en el Carrefour'; d.short = 'ENTRAR'; d.act = () => enterRoom('carrefour'); }
}

// ---------- control fijo en la parada de bus bajo la iglesia ----------
function buildBusControl() {
  const st = (typeof BUS_STOPS !== 'undefined') && BUS_STOPS.find(s => s.name === 'Bajada de la Iglesia'); if (!st) return;
  const r = nearSeg(st.x, st.z, 40, s => s.drive); if (!r) return; const s = r.s, x = s.ax + s.dx * r.t, z = s.az + s.dz * r.t;
  const ck = { x, z, s, cd: 0, name: 'Parada de la Iglesia', cops: [], bus: true };
  const cone = new GB();
  for (const [lt, ll] of [[-6, -.5], [-3, 0], [0, .5], [3, 0], [6, -.5]]) { const cx = x + s.dx * lt - s.dz * ll, cz = z + s.dz * lt + s.dx * ll, cy = hgt(cx, cz); cone.box(cx, cy + .3, cz, .18, .55, .18, 1, 0, col('#ff6a00'), col('#ff6a00')); }
  addMesh(cone, matV);
  { const c = makeCar('gc'); const off = s.w / 2 + 1.2; c.x = x + s.dx * 9 - s.dz * off; c.z = z + s.dz * 9 + s.dx * off; c.yaw = Math.atan2(s.dx, s.dz) + .5; c.mode = 'parked'; c.driver = true; c.keep = true; c.checkCar = true; placeCar(c); }
  for (const sd of [1, -1]) { const off = s.w / 2 + .5, b = newCop(st.x + s.dx * sd * 1.6, st.z + s.dz * sd * 1.6, true); b.patrol = true; b.st = 'check'; b.evt = true; b.yaw = Math.atan2(x - b.x, z - b.z); ck.cops.push(b); }
  const sg = textSprite('CONTROL · GUARDIA CIVIL', .7, '#fff', 'rgba(20,90,50,.9)'); sg.position.set(x, hgt(x, z) + 4, z); scene.add(sg); labels.push(sg);
  CHECKS.push(ck); busCk = ck;
}
let busCk = null, busFriskCd = 20;
function updBusControl(dt) {
  if (!busCk) return; busFriskCd -= dt;
  if (player.car || S.wanted > 0 || uiOpen() || S.mission || busFriskCd > 0) return;
  const b = busCk.cops.find(c => c.st === 'check'); if (!b) return;
  if (Math.hypot(player.x - busCk.x, player.z - busCk.z) < 7) { busFriskCd = 120; if (Math.random() < .25) { hint('Los guardias de la parada te miran de arriba abajo… y te dejan pasar', 2.5); return; } frisk(b); }
}

// ---------- motos, motos de campo y patinetes ----------
const BIKE_T = {
  scooter: { n: 'Patinete eléctrico', acc: 6, max: 13, wr: .13, len: .55 },
  ciclo: { n: 'Scooter', acc: 7.5, max: 20, wr: .22, len: .75 },
  cross: { n: 'Moto de campo', acc: 11, max: 29, wr: .34, len: .8 },
  moto: { n: 'Moto de carretera', acc: 14, max: 44, wr: .32, len: .9 },
};
function bikeGeo(kind, color) {
  const T = BIKE_T[kind], C = col(color), K = col('#111'), Mt = col('#9aa3a8'), parts = [];
  const wheel = new THREE.CylinderGeometry(T.wr, T.wr, kind === 'scooter' ? .05 : .1, 14); wheel.rotateZ(Math.PI / 2);
  for (const z of [T.len, -T.len]) parts.push([wheel, M4(0, T.wr, z, 0, 0, 0, 1, 1, 1), K]);
  if (kind === 'scooter') {
    parts.push([BOX, M4(0, .14, 0, 0, 0, 0, .14, .04, .62), K], [BOX, M4(0, .55, T.len - .05, -.1, 0, 0, .025, .45, .025), Mt], [BOX, M4(0, .98, T.len - .1, 0, 0, 0, .26, .02, .02), Mt]);
  } else {
    const h = T.wr * 2 + .1;
    parts.push([BOX, M4(0, h, 0, 0, 0, 0, .14, .12, T.len * .6), C], [BOX, M4(0, h + .17, -.15, 0, 0, 0, .13, .05, .3), K], [BOX, M4(0, h + .08, T.len * .55, -.35, 0, 0, .04, .3, .04), Mt], [BOX, M4(0, h + .38, T.len * .62, 0, 0, 0, .32, .02, .02), Mt]);
    if (kind === 'ciclo') parts.push([BOX, M4(0, h - .05, .25, 0, 0, 0, .2, .2, .25), C], [BOX, M4(0, h - .13, -.05, 0, 0, 0, .16, .04, .3), K]);
    if (kind === 'cross') parts.push([BOX, M4(0, h + .2, T.len * .7, .4, 0, 0, .1, .02, .14), C], [BOX, M4(0, h + .15, -.45, -.3, 0, 0, .1, .02, .2), C]);
    if (kind === 'moto') parts.push([BOX, M4(0, h + .1, .35, -.2, 0, 0, .19, .14, .22), C], [BOX, M4(0, h + .32, .58, -.6, 0, 0, .14, .02, .12), col('#8fb3c9')], [BOX, M4(.12, h - .2, -.35, 0, 0, 0, .035, .035, .3), Mt]);
  }
  return merge(parts);
}
function riderMesh(kind) {
  const g = new THREE.Group(), T = BIKE_T[kind], sh = col(S.shirt || '#c0392b'), sk = col('#e0ac83'), pn = col(S.pant || '#2c3e50');
  const seatY = kind === 'scooter' ? .2 : T.wr * 2 + .25, stand = kind === 'scooter';
  const m = merge([
    [BOX, M4(0, seatY + (stand ? .85 : .42), stand ? .05 : -.05, stand ? 0 : .25, 0, 0, .17, .26, .11), sh],
    [G_SPH, M4(0, seatY + (stand ? 1.32 : .9), stand ? .07 : .08, 0, 0, 0, .11, .13, .11), kind === 'moto' || kind === 'cross' ? col('#202020') : sk],
    [BOX, M4(.1, seatY + (stand ? .25 : .1), stand ? 0 : .12, stand ? 0 : -1.2, 0, 0, .055, .25, .055), pn], [BOX, M4(-.1, seatY + (stand ? .25 : .1), stand ? 0 : .12, stand ? 0 : -1.2, 0, 0, .055, .25, .055), pn],
    [BOX, M4(.19, seatY + (stand ? .9 : .5), T.len * .35, -1.1, 0, 0, .04, .26, .04), sh], [BOX, M4(-.19, seatY + (stand ? .9 : .5), T.len * .35, -1.1, 0, 0, .04, .26, .04), sh],
  ]);
  g.add(new THREE.Mesh(m, matV)); return g;
}
function makeBike(kind) {
  const color = kind === 'cross' ? pickM(['#f57c00', '#2e7d32', '#1565c0', '#d32f2f']) : kind === 'moto' ? pickM(['#111', '#b71c1c', '#1a237e', '#ececec']) : pickM(['#eceff1', '#212121', '#80cbc4', '#f06292']);
  const mesh = new THREE.Mesh(bikeGeo(kind, color), matV); mesh.castShadow = true; mesh.rotation.order = 'YXZ'; scene.add(mesh);
  const rider = riderMesh(kind); rider.visible = false; mesh.add(rider);
  const T = BIKE_T[kind];
  const car = { mesh, kind: 'bike', bike: kind, bikeName: T.n, rider, police: false, x: 0, z: 0, yaw: 0, vx: 0, vz: 0, fw: 0, steer: 0, hp: 60, mode: 'parked', driver: false, acc: T.acc, max: T.max, stuck: 0, rev: 0, idle: 0, py: 0, keep: true };
  cars.push(car); if (REAL.ready) realBike(car); return car;
}
// en moto o patinete va tu propio personaje: sentado en el asiento con la postura de conducir, o de pie en el patinete
var BIKE_SEAT = { scooter: { y: .19, z: -.08, pose: 'Scooter' }, ciclo: { y: .83, z: -.3, pose: 'Drive' }, cross: { y: .98, z: -.25, pose: 'Drive' }, moto: { y: .89, z: -.3, pose: 'Drive' } };
var _rideV = new THREE.Vector3();
function rideBike(c) {
  const g = player.g, st = BIKE_SEAT[c.bike] || BIKE_SEAT.moto, sk = g.userData.sk;
  c.rider.visible = !(sk && sk.on); // el muñeco de cajas solo si tu personaje aún no ha cargado
  g.visible = !c.rider.visible; c.mesh.updateMatrixWorld(true);
  g.position.copy(c.mesh.localToWorld(_rideV.set(0, st.y, st.z)));
  g.rotation.order = 'YXZ'; g.rotation.set(c.mesh.rotation.x, c.yaw, c.mesh.rotation.z);
  g.userData.pose = st.pose; g.userData.seatHip = st.pose === 'Drive' ? .1 : undefined; g.userData.onBike = c;
}
function offBike() { // al bajarte: de pie otra vez
  const g = player.g; if (!g.userData.onBike || player.car === g.userData.onBike) return;
  g.userData.onBike = null; g.userData.pose = null; g.userData.seatHip = undefined; g.rotation.x = g.rotation.z = 0;
}
function hookBikes() {
  const oCirc = carCircles; carCircles = c => c.bike ? [[c.x + Math.sin(c.yaw) * .4, c.z + Math.cos(c.yaw) * .4], [c.x - Math.sin(c.yaw) * .4, c.z - Math.cos(c.yaw) * .4]] : oCirc(c);
  const oPlace = placeCar; placeCar = (c, dt) => {
    if (!c.bike) return oPlace(c, dt);
    const f0 = Math.sin(c.yaw), f1 = Math.cos(c.yaw), hf = hgt(c.x + f0 * .8, c.z + f1 * .8), hb = hgt(c.x - f0 * .8, c.z - f1 * .8);
    c.mesh.position.set(c.x, (hf + hb) / 2, c.z); const lean = c === player.car ? -c.steer * clamp(Math.abs(c.fw) / 14, 0, 1) * 1.1 : (c.mode === 'parked' ? .12 : 0);
    c.mesh.rotation.set(-Math.atan2(hf - hb, 1.6), c.yaw, lean); c.slope = (hf - hb) / 1.6;
    if (c === player.car) rideBike(c); else c.rider.visible = false;
  };
  const oEE = enterExit; enterExit = () => { const was = player.car; oEE(); const pc = player.car; if (pc && pc.bike && pc !== was) { pc.mode = 'player'; hint('Te subes a: ' + pc.bikeName, 2); } };
}
function spawnBikes() {
  const spots = [[POI.corredera, 'scooter'], [POI.ayto, 'scooter'], [POI.supeco, 'ciclo'], [POI.iglesia, 'ciclo'], [POI.toros, 'moto'], [POI.deportes, 'moto'], [POI.castillo, 'moto'], [POI.salud || POI.ayto, 'ciclo'], [POI.chopera || POI.pantano, 'cross'], [POI.costaneras || POI.castillo, 'cross'], [POI.cristo, 'cross'], [POI.pantano, 'cross'], [POI.bola2 || POI.corredera, 'scooter']];
  for (const [p, k] of spots) {
    if (!p) continue; const r = nearSeg(p.x + mr(-20, 20), p.z + mr(-20, 20), 90, s => s.drive); if (!r) continue;
    const s = r.s, off = s.w / 2 + .5, b = makeBike(k); b.x = s.ax + s.dx * r.t - s.dz * off; b.z = s.az + s.dz * r.t + s.dx * off; b.yaw = Math.atan2(s.dx, s.dz) + 1.2; placeCar(b);
  }
}

// ---------- la policía ya no te pone 5 estrellas por nada ----------
let lastRaise = -99;
function hookPolice() {
  crime = (n, severe) => {
    if (S.inside) return;
    if (n > 0 && !severe && S.wanted === 0 && !policeSeen(player.x, player.z) && Math.random() > .22 + (S.gang || 0) * .004) return;
    const now = performance.now() / 1000;
    if (S.wanted > 0) { if (now - lastRaise < 12) return; n = 1; }    // como mucho una estrella cada 12 s
    const cap = S.wanted >= 3 && !severe ? 3 : S.wanted >= 4 ? 5 : 4;  // la 5ª solo por cosas gordas
    const w = Math.min(cap, S.wanted + n); if (w <= S.wanted) return;
    lastRaise = now; setWanted(w); if (Math.random() < .6) daperezPost(Math.floor(Math.random() * 5));
  };
}

// ---------- arranque y bucle ----------
function buildBlock13() {
  buildGary(); buildNewChars(); buildRifino(); buildCarrefour(); hookMelilla(); hookBikes(); spawnBikes(); hookPolice(); buildBusControl();
  if (window.__game) Object.assign(window.__game, { enterExit: () => enterExit(), crime: (a, b) => crime(a, b), setWanted: w => setWanted(w), stashDlg, melillaFrisk, makeMelilla, aaronExtra, BIKE_T, makeBike, busCk: () => busCk });
}
function updBlock13(dt) { updAaron(dt); updBusControl(dt); }


// =====================================================================
//  BLOQUE 14 · mapa a pantalla completa con zoom, arrastre y pellizco
// =====================================================================
const MV = { s: 0, cx: 0, cz: 0, ptrs: new Map(), moved: false, pinch: null, lastTap: 0, drawT: 0, sel: null };
function mvSize() { const c = $('bigmap'), dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(c.clientWidth * dpr), H = Math.round(c.clientHeight * dpr); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } return { c, dpr, W, H }; }
function mvLimits(W, H) { return [Math.min(W, H) / 6000, 7 * Math.min(2, devicePixelRatio || 1)]; }
function mvReset() {
  const { W, H, dpr } = mvSize();
  const mapW = mapImg ? mapImg.width : W, mapH = mapImg ? mapImg.height : H;
  MV.s = Math.min(W * .82 / mapW, H * .78 / mapH) * MS;
  MV.cx = bounds.ox + mapW / (2 * MS) - W * .08 / MV.s;
  MV.cz = bounds.oz + mapH / (2 * MS);
  MV.dpr = dpr;
}
function W2S(x, z) { const c = $('bigmap'); return [(x - MV.cx) * MV.s + c.width / 2, (z - MV.cz) * MV.s + c.height / 2]; }
function S2W(px, py) { const c = $('bigmap'); return [(px - c.width / 2) / MV.s + MV.cx, (py - c.height / 2) / MV.s + MV.cz]; }
function mvZoom(f, px, py) {
  const { W, H } = mvSize(); const [a, b] = mvLimits(W, H); const [wx, wz] = S2W(px ?? W / 2, py ?? H / 2);
  MV.s = clamp(MV.s * f, a, b); const [wx2, wz2] = S2W(px ?? W / 2, py ?? H / 2); MV.cx += wx - wx2; MV.cz += wz - wz2; drawBigMap();
}
function pill(g, txt, x, y, fg, bg, fs) {
  g.font = `700 ${fs}px Barlow Condensed, Arial Narrow, sans-serif`; const w = g.measureText(txt).width + fs * .7, h = fs * 1.35;
  g.fillStyle = bg; g.beginPath(); if (g.roundRect) g.roundRect(x - w / 2, y - h, w, h, h / 2); else g.rect(x - w / 2, y - h, w, h); g.fill();
  g.fillStyle = fg; g.textAlign = 'center'; g.fillText(txt, x, y - h * .27);
}
function dot(g, x, y, r, c, stroke = '#000') { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.lineWidth = Math.max(1.5, r * .3); g.strokeStyle = stroke; g.stroke(); }
function drawMapVectors(g, W, H, s, u) {
  const left = MV.cx - W / (2 * s), right = MV.cx + W / (2 * s), top = MV.cz - H / (2 * s), bottom = MV.cz + H / (2 * s);
  const visible = (x0, z0, x1, z1, pad = 0) => !(x1 + pad < left || x0 - pad > right || z1 + pad < top || z0 - pad > bottom);
  // Edificios: se trazan desde las huellas Catastro/OSM a resolución de pantalla.
  g.lineJoin = 'round';
  for (const b of blds) {
    const r = Math.hypot(b.hw || 0, b.hd || 0);
    if (!visible(b.x - r, b.z - r, b.x + r, b.z + r)) continue;
    g.beginPath();
    if (b.real && b.real.length >= 3) {
      b.real.forEach(([x, z], i) => { const p = W2S(x, z); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); });
    } else {
      for (const [a, d] of [[-1,-1],[1,-1],[1,1],[-1,1]]) { const x = b.x + a * b.hw * b.c - d * b.hd * b.s, z = b.z + a * b.hw * b.s + d * b.hd * b.c, p = W2S(x, z); if (a === -1 && d === -1) g.moveTo(p[0], p[1]); else g.lineTo(p[0], p[1]); }
    }
    g.closePath(); g.fillStyle = '#30313d'; g.fill();
    if (s > .16 * u) { g.strokeStyle = '#42424e'; g.lineWidth = Math.max(.45 * u, .7 * s); g.stroke(); }
  }
  // Agua y zonas verdes, por encima de las huellas y debajo de las calles.
  { const p = W2S(LAKE.x, LAKE.z); g.fillStyle = '#315486'; g.beginPath(); g.ellipse(p[0], p[1], LAKE.rx * s * 1.08, LAKE.rz * s * 1.08, 0, 0, Math.PI * 2); g.fill(); }
  for (const k in POI) { const p = POI[k]; if (p.kind !== 'park') continue; const q = W2S(p.x, p.z); g.fillStyle = '#263d3d'; g.beginPath(); g.arc(q[0], q[1], 28 * s, 0, Math.PI * 2); g.fill(); }
  // Calles: dos pasadas vectoriales para un borde oscuro y una superficie clara.
  const roadColor = t => t === 'pedestrian' ? '#9289aa' : /trunk|primary|secondary/.test(t) ? '#d9d4e4' : '#aaa4bd';
  for (let pass = 0; pass < 2; pass++) {
    for (const road of segs) {
      if (!visible(Math.min(road.ax, road.bx), Math.min(road.az, road.bz), Math.max(road.ax, road.bx), Math.max(road.az, road.bz), road.w + 5)) continue;
      const a = W2S(road.ax, road.az), b = W2S(road.bx, road.bz);
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]);
      g.strokeStyle = pass ? roadColor(road.type) : '#1c1b27';
      g.lineWidth = Math.max(.8 * u, (road.w + (pass ? 0 : 2.4)) * s * 1.25);
      g.lineCap = 'round'; g.stroke();
    }
  }
}
drawBigMap = function () {
  if (!mapImg || !$('ovMap').classList.contains('on')) return;
  const { c, W, H, dpr } = mvSize(); if (!MV.s) mvReset(); const g = c.getContext('2d'), s = MV.s, u = dpr;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#252333'; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(190,185,215,.055)'; g.lineWidth = Math.max(1, u);
  const grid = 48 * u; g.beginPath(); for (let x = (W % grid); x < W; x += grid) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = (H % grid); y < H; y += grid) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
  drawMapVectors(g, W, H, s, u);
  // ruta del GPS
  if (route && route.length > 1) { g.strokeStyle = '#ffd23f'; g.lineWidth = 5 * u; g.lineJoin = g.lineCap = 'round'; g.setLineDash([]); g.beginPath(); route.forEach((p, i) => { const [x, y] = W2S(p.x, p.z); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); }
  const fs = 14 * u, inView = (x, y) => x > -60 && y > -60 && x < W + 60 && y < H + 60;
  // calles con nombre cuando hay zoom
  if (s > 1.6 * u && placeIndex) { g.globalAlpha = .9; for (const p of placeIndex) if (p.t === 'Calle') { const [x, y] = W2S(p.x, p.z); if (inView(x, y)) { g.font = `600 ${12 * u}px Barlow Condensed, Arial Narrow, sans-serif`; g.textAlign = 'center'; g.lineWidth = 3 * u; g.strokeStyle = '#000a'; g.strokeText(p.n, x, y); g.fillStyle = '#fff'; g.fillText(p.n, x, y); } } g.globalAlpha = 1; }
  // tiendas, bares y sitios con puerta
  const shown = [];
  for (const k in POI) { const p = POI[k]; if (!p || !p.name || k.startsWith('q_')) continue; const [x, y] = W2S(p.x, p.z); if (!inView(x, y)) continue;
    const big = !k.startsWith('d_'); if (!big && s < .9 * u) { dot(g, x, y, 3.5 * u, '#5ec8ff'); continue; }
    if (shown.some(([a, b]) => Math.abs(a - x) < 70 * u && Math.abs(b - y) < 16 * u)) { dot(g, x, y, 3.5 * u, big ? '#fff' : '#5ec8ff'); continue; }
    shown.push([x, y]); dot(g, x, y, 4 * u, big ? '#fff' : '#5ec8ff'); pill(g, p.name, x, y - 6 * u, big ? '#fff' : '#002b3d', big ? '#000b' : '#bfefffee', big ? fs : fs * .9);
  }
  for (const st of (typeof BUS_STOPS !== 'undefined' ? BUS_STOPS : [])) { const [x, y] = W2S(st.x, st.z); if (inView(x, y)) { g.fillStyle = '#1d6b3a'; g.fillRect(x - 6 * u, y - 6 * u, 12 * u, 12 * u); g.fillStyle = '#fff'; g.font = `800 ${9 * u}px Arial`; g.textAlign = 'center'; g.fillText('BUS', x, y + 3 * u); } }
  for (const ck of CHECKS) { const [x, y] = W2S(ck.x, ck.z); if (inView(x, y)) { g.fillStyle = '#2ecc71'; g.fillRect(x - 6 * u, y - 6 * u, 12 * u, 12 * u); g.strokeStyle = '#000'; g.lineWidth = 2; g.strokeRect(x - 6 * u, y - 6 * u, 12 * u, 12 * u); } }
  // personajes conocidos cuando hay bastante zoom
  if (s > 2.2 * u) for (const ch of CHARS) { if (ch.room || ch.hidden || ch.moto || !ch.g) continue; const [x, y] = W2S(ch.x, ch.z); if (!inView(x, y)) continue; dot(g, x, y, 4 * u, '#d68cff'); g.font = `700 ${11 * u}px Barlow Condensed, Arial Narrow, sans-serif`; g.textAlign = 'center'; g.fillStyle = '#f3d9ff'; g.fillText(ch.name, x, y + 15 * u); }
  // misiones
  if (!S.mission) for (const id in markers) { const [x, y] = W2S(markers[id].x, markers[id].z); if (!inView(x, y)) continue; dot(g, x, y, 9 * u, '#ffd23f'); g.fillStyle = '#000'; g.font = `800 ${11 * u}px Arial`; g.textAlign = 'center'; g.fillText('M', x, y + 4 * u); }
  if (jaki) { const [x, y] = W2S(jaki.x, jaki.z); dot(g, x, y, 6 * u, '#3cff6a'); }
  // destino
  const t = target() || customRoute; if (t) { const [x, y] = W2S(t.x, t.z); g.fillStyle = '#ffd23f'; g.strokeStyle = '#000'; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(x, y); g.arc(x, y - 22 * u, 11 * u, Math.PI * .8, Math.PI * 2.2); g.closePath(); g.fill(); g.stroke(); dot(g, x, y - 22 * u, 4 * u, '#000', '#000'); }
  // tú: flecha hacia donde miras o vas
  { const [x, y] = W2S(player.x, player.z), yaw = player.car ? player.car.yaw : player.yaw, fx = Math.sin(yaw), fz = Math.cos(yaw), r = 11 * u;
    g.fillStyle = '#ff3b3b'; g.strokeStyle = '#fff'; g.lineWidth = 2.5 * u; g.beginPath(); g.moveTo(x + fx * r * 1.3, y + fz * r * 1.3); g.lineTo(x - fx * r * .8 + fz * r * .8, y - fz * r * .8 - fx * r * .8); g.lineTo(x - fx * r * .35, y - fz * r * .35); g.lineTo(x - fx * r * .8 - fz * r * .8, y - fz * r * .8 + fx * r * .8); g.closePath(); g.fill(); g.stroke(); }
  // escala
  { const m = [25, 50, 100, 200, 500, 1000].find(v => v * s > 70 * u) || 1000, px = m * s; g.fillStyle = '#000a'; g.fillRect(12 * u, H - 30 * u, px + 16 * u, 22 * u); g.fillStyle = '#fff'; g.fillRect(20 * u, H - 15 * u, px, 3 * u); g.font = `700 ${11 * u}px Arial`; g.textAlign = 'left'; g.fillText(m >= 1000 ? (m / 1000) + ' km' : m + ' m', 20 * u, H - 19 * u); }
};
function mapPickAt(px, py) { // lo más cercano al dedo; si no, el punto de la calle
  const u = MV.dpr || 1; let best = null, bd = 30 * u;
  const cand = [...(placeIndex || []).filter(p => p.t !== 'Calle')];
  for (const id in markers) if (!S.mission) cand.push({ n: 'Misión: ' + (MISSIONS.find(m => m.id === id) || { name: 'misión' }).name, t: 'Misión', x: markers[id].x, z: markers[id].z });
  for (const p of cand) { const [x, y] = W2S(p.x, p.z), d = Math.hypot(x - px, y - py); if (d < bd) { bd = d; best = p; } }
  const [wx, wz] = S2W(px, py);
  if (!best) { const sn = nearSeg(wx, wz, 80, s => s.drive); const p = sn ? { x: sn.s.ax + sn.s.dx * sn.t, z: sn.s.az + sn.s.dz * sn.t } : { x: wx, z: wz }; best = { n: sn && sn.s.name ? sn.s.name : 'Punto del mapa', t: 'Calle', x: p.x, z: p.z }; }
  selectPlace(best); const r = nearSeg(best.x, best.z, 80, s => s.drive); const q = r ? { x: r.s.ax + r.s.dx * r.t, z: r.s.az + r.s.dz * r.t } : best;
  customRoute = { x: q.x, z: q.z, t: 1e9, user: true }; routeTimer = 0; uiSnd('click');
  $('mapInfo').textContent = 'Destino marcado: ' + best.n + ' · ' + Math.round(Math.hypot(q.x - player.x, q.z - player.z)) + ' m'; $('ovMap').classList.add('hasSel'); drawBigMap();
}
function wireMap14() {
  const c = $('bigmap'); c.onclick = null;
  const pos = e => { const r = c.getBoundingClientRect(), k = c.width / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
  c.addEventListener('pointerdown', e => { e.preventDefault(); c.setPointerCapture(e.pointerId); MV.ptrs.set(e.pointerId, pos(e)); MV.moved = false; MV.down = pos(e);
    if (MV.ptrs.size === 2) { const [a, b] = [...MV.ptrs.values()]; MV.pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; } });
  c.addEventListener('pointermove', e => {
    if (!MV.ptrs.has(e.pointerId)) return; const p = pos(e), old = MV.ptrs.get(e.pointerId); MV.ptrs.set(e.pointerId, p);
    if (MV.ptrs.size === 2 && MV.pinch) { const [a, b] = [...MV.ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      MV.cx -= (m[0] - MV.pinch.m[0]) / MV.s; MV.cz -= (m[1] - MV.pinch.m[1]) / MV.s; mvZoom(d / MV.pinch.d, m[0], m[1]); MV.pinch = { d, m }; MV.moved = true; return; }
    if (Math.hypot(p[0] - MV.down[0], p[1] - MV.down[1]) > 8 * (MV.dpr || 1)) MV.moved = true;
    if (MV.moved) { MV.cx -= (p[0] - old[0]) / MV.s; MV.cz -= (p[1] - old[1]) / MV.s; drawBigMap(); }
  });
  const up = e => { if (!MV.ptrs.has(e.pointerId)) return; const p = MV.ptrs.get(e.pointerId); MV.ptrs.delete(e.pointerId); if (MV.ptrs.size < 2) MV.pinch = null;
    if (!MV.moved && MV.ptrs.size === 0) { const now = performance.now(); if (now - MV.lastTap < 300) { mvZoom(2, p[0], p[1]); MV.lastTap = 0; } else { MV.lastTap = now; mapPickAt(p[0], p[1]); } } };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = pos(e); mvZoom(e.deltaY < 0 ? 1.25 : .8, x, y); }, { passive: false });
  $('mzIn').onclick = () => mvZoom(1.6); $('mzOut').onclick = () => mvZoom(1 / 1.6);
  $('mzMe').onclick = () => { MV.cx = player.x; MV.cz = player.z; drawBigMap(); };
  $('mzSearch').onclick = () => { $('ovMap').classList.toggle('search'); if ($('ovMap').classList.contains('search')) setTimeout(() => $('mapQ').focus(), 50); };
  if (!TOUCH) $('ovMap').classList.add('search');
  const oSel = selectPlace; selectPlace = p => { oSel(p); $('ovMap').classList.add('hasSel'); if (TOUCH) $('ovMap').classList.remove('search'); MV.cx = p.x; MV.cz = p.z; drawBigMap(); };
  const oTog = toggleMap; toggleMap = () => { const was = $('ovMap').classList.contains('on'); if (!was) { MV.s = 0; } oTog(); if (!was) requestAnimationFrame(() => { mvReset(); if (!placeIndex) buildPlaceIndex(); drawBigMap(); }); };
  $('mapClear').onclick = () => { customRoute = null; route = null; mapSel = null; $('ovMap').classList.remove('hasSel'); $('mapInfo').textContent = 'Destino borrado. Toca el mapa para marcar otro.'; drawBigMap(); };
  addEventListener('resize', () => drawBigMap());
  addEventListener('keydown', e => { if (e.code === 'Escape' && $('ovMap').classList.contains('on')) $('ovMap').classList.remove('on'); });
}
function updBlock14(dt) { if (!$('ovMap').classList.contains('on')) return; MV.drawT -= dt; if (MV.drawT <= 0 && !MV.ptrs.size) { MV.drawT = .25; drawBigMap(); } }


// =====================================================================
//  BLOQUE 15 · rendimiento: interiores ocultos, sombras a ritmo,
//  distancia de dibujo, coches reutilizados, radar recortado, sirena
// =====================================================================
const ROOM_OBJ = {}; let outdoorHidden = [];
function indexRooms() { // cada objeto del escenario que está en la zona de interiores se apunta a su local
  const ids = Object.keys(ROOMS);
  const skip = new Set(CHARS.map(c => c.g)); if (typeof OF_STAFF !== 'undefined') for (const k in OF_STAFF) if (OF_STAFF[k].g) skip.add(OF_STAFF[k].g);
  for (const o of scene.children) {
    if (o.isLight || o === camera || o.userData.roomIdx || skip.has(o)) continue;
    let x = o.position.x, z = o.position.z;
    if (o.geometry && Math.abs(x) < 1 && Math.abs(z) < 1) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const c = o.geometry.boundingSphere.center; if (o.geometry.boundingSphere.radius > 60) continue; x = c.x; z = c.z; }
    if (x < 3200 || z < 3200 || z > 3400) continue;
    let best = null, bd = 32; for (const id of ids) { const d = Math.abs(ROOMS[id].ox - x); if (d < bd) { bd = d; best = id; } }
    if (!best) continue; (ROOM_OBJ[best] = ROOM_OBJ[best] || []).push(o); o.userData.roomIdx = best;
  }
}
function showRooms(id) {
  for (const k in ROOM_OBJ) { const v = k === id; for (const o of ROOM_OBJ[k]) if (!o.userData.keepHidden) o.visible = v; }
  if (id) { // dentro: fuera todo lo de la calle (no se ve y gasta)
    if (outdoorHidden.length) return; // ya estaba escondida la calle (de un local a otro)
    const chars = new Set(CHARS.map(c => c.g)); chars.add(player.g); for (const a of allies) if (a.g) chars.add(a.g); for (const b of brawlers) if (b.g) chars.add(b.g); outdoorHidden = []; for (const o of scene.children) if (!o.isLight && !o.userData.roomIdx && o.visible && o !== camera && !chars.has(o) && !(o.isSprite && o.position.x > 3200)) {
      const p = o.position, c = o.geometry && o.geometry.boundingSphere ? o.geometry.boundingSphere.center : null;
      const inner = (p.x > 3200 && p.z > 3200) || (c && c.x > 3200 && c.z > 3200 && o.geometry.boundingSphere.radius < 60); if (inner) continue;
      o.visible = false; outdoorHidden.push(o); }
  } else { for (const o of outdoorHidden) o.visible = true; outdoorHidden = []; }
}
let roomsIndexed = false;
function hookPerf() {
  // interiores solo visibles cuando estás dentro
  const oEnter = enterRoom; enterRoom = id => { oEnter(id); if (S.inside === id) { if (!roomsIndexed) { indexRooms(); roomsIndexed = true; } showRooms(id); perfInside = id; } };
  const oExit = exitRoom; exitRoom = s => { const was = S.inside; oExit(s); if (was && !S.inside) { showRooms(null); perfInside = null; } };
  // coches: la misma forma se reutiliza en vez de fabricarla cada vez
  const GEO = new Map(), oGeo = carGeo2; carGeo2 = (c, k) => { const key = c + '|' + k; let g = GEO.get(key); if (!g) { g = oGeo(c, k); GEO.set(key, g); } return g; };
  // sombras: se recalculan a ritmo, no en cada fotograma
  renderer.shadowMap.autoUpdate = false;
  // radar: solo el trozo de mapa que se ve
  drawRadarFull = drawRadar;
}
let drawRadarFull = null, radarT = 0, shadowT = 0, farT = 0;
let perfInside = null;
function updPerf(dt) {
  if (roomsIndexed && (S.inside || null) !== perfInside) { perfInside = S.inside || null; showRooms(perfInside); } // al salir por donde sea (hospital, comisaría, misión…), vuelve la calle
  if (S.inside && !player.g.visible && !player.car) player.g.visible = true;
  if (!roomsIndexed) { indexRooms(); roomsIndexed = true; perfInside = S.inside || null; showRooms(perfInside); }
  shadowT -= dt; if (renderer.shadowMap.enabled && shadowT <= 0) { const pc = player.car, fast = pc && Math.hypot(pc.vx || 0, pc.vz || 0) > 3; shadowT = fast ? (TOUCH ? .05 : 0) : (TOUCH ? .2 : .1); renderer.shadowMap.needsUpdate = true; } // conduciendo, la sombra del coche sigue al coche sin saltos
  farT -= dt; if (farT <= 0) { farT = .5; const f = S.inside ? 300 : Math.max(1100, scene.fog.far + 120); if (Math.abs(camera.far - f) > 30) { camera.far = f; camera.updateProjectionMatrix(); const sk = scene.userData.sky; if (sk) sk.scale.setScalar(f * .9 / 4500); } }
}
// radar recortado y a 20 fps
drawRadar = function () {
  radarT++; if (radarT % 3 && !$('ovMap').classList.contains('on')) return;
  const W = rg.canvas.width, H = rg.canvas.height, sc = 1.2, R = 190;
  rg.save(); rg.clearRect(0, 0, W, H);
  rg.fillStyle = '#1d1a2e'; rg.fillRect(0, 0, W, H);
  rg.translate(W / 2, H / 2); rg.rotate(camS.yaw - Math.PI); rg.scale(sc, sc);
  const px = (player.x - bounds.ox) * MS, pz = (player.z - bounds.oz) * MS;
  if (mapImg) { const sx = Math.max(0, px - R), sy = Math.max(0, pz - R), sw = Math.min(mapImg.width - sx, 2 * R), sh = Math.min(mapImg.height - sy, 2 * R); if (sw > 0 && sh > 0) rg.drawImage(mapImg, sx, sy, sw, sh, sx - px, sy - pz, sw, sh); }
  const B = (x, z, c, r = 5) => { const X = (x - bounds.ox) * MS - px, Z = (z - bounds.oz) * MS - pz; if (Math.abs(X) > R || Math.abs(Z) > R) return; rg.fillStyle = c; rg.beginPath(); rg.arc(X, Z, r, 0, 7); rg.fill(); rg.strokeStyle = '#000'; rg.lineWidth = 1; rg.stroke(); };
  if (route && route.length > 1) { rg.strokeStyle = '#ffaccb'; rg.lineWidth = 4; rg.lineJoin = 'round'; rg.beginPath(); route.forEach((n, i) => { const x = (n.x - bounds.ox) * MS - px, z = (n.z - bounds.oz) * MS - pz; i ? rg.lineTo(x, z) : rg.moveTo(x, z); }); rg.stroke(); }
  if (!S.mission) for (const id in markers) B(markers[id].x, markers[id].z, '#ffd23f', 6);
  const t = target() || customRoute; if (t) B(t.x, t.z, '#ffd23f', 8);
  if (S.quests.wisimis === 1) for (const w of wisimis) if (!w.found) B(w.x, w.z, '#ff9f1a', 6);
  if (storyMk && storyMk.g.visible) B(storyMk.x, storyMk.z, '#ff7b00', 7);
  for (const pr of PROPS) if (S.props[pr.id] && pr.x !== undefined) B(pr.x, pr.z, '#2ecc71', 4);
  for (const f of fires) B(f.x, f.z, '#ff5a00', 5);
  if (jaki && player.car !== jaki) B(jaki.x, jaki.z, '#3cff6a', 6);
  for (const c of cars) if (c.police) B(c.x, c.z, (performance.now() / 250 | 0) % 2 ? '#2b6bff' : '#ff3030', 5);
  for (const b of brawlers) if (b.st !== 'down') B(b.x, b.z, '#ff3030', 3);
  rg.restore();
  rg.save(); rg.translate(W / 2, H / 2); rg.rotate(camS.yaw - (player.car ? player.car.yaw : player.yaw));
  rg.fillStyle = '#fff'; rg.strokeStyle = '#000'; rg.lineWidth = 2; rg.beginPath(); rg.moveTo(0, -12); rg.lineTo(8, 9); rg.lineTo(0, 4); rg.lineTo(-8, 9); rg.closePath(); rg.fill(); rg.stroke();
  rg.restore();
  const r = camS.yaw - Math.PI, R2 = W / 2 - 18; rg.font = '700 24px Barlow Condensed, Arial Narrow, sans-serif'; rg.textAlign = 'center'; rg.textBaseline = 'middle';
  radarEdge(W, r, R2, H);
};


// =====================================================================
//  BLOQUE 16 · la fiesta en San Martín: cada noche es distinta,
//  la gente va donde está el fiestón, nivel de fiesta, misiones de
//  fiesta, DJs y batallas de DJs, y Pancho en la puerta del Lillo's
// =====================================================================
const DJS = {
  mamelo: { n: 'Mamelo', look: ['#111111', '#e0ac83', '#1b1b1b', '#3b2a1f'], acc: ['sol', 'dilata'], tall: 1.14, style: 'tech house «de Ibiza»' },
  mahaki: { n: 'DJ Ismajaki', look: ['#1f3a5f', '#c68a5e', '#111', '#111'], style: 'reguetón y dembow' },
  anita: { n: 'Anita Fermosel', look: ['#c2185b', '#f1c9a5', '#212121', '#6d3b1e'], style: 'remember y pop' },
  alberto: { n: 'Alberto Simón', look: ['#37474f', '#e0ac83', '#263238', '#2b1d14'], style: 'house' },
  alex: { n: 'DJ Alex', look: ['#ffffff', '#d9a77f', '#1a237e', '#111'], opt: { cap: '#111' }, style: 'electrolatino' },
  neti: { n: 'DJ Neti', look: ['#6a1b9a', '#c68a5e', '#111', '#111'], style: 'techno' },
};
const DJ_L = ['¡Arriba esas manos, San Martín!', 'Esta va dedicada a los del fondo, que no paran.', '¿Me pedís una? Venga, pero solo una.', 'Esta noche no se va nadie a casa.', 'Si esto no os mueve, no os mueve nada.'];
const SINGERS = ['Los Garrapatas', 'La Rumbera de la Sierra', 'Manolo y su guitarra', 'Los del Alberche'];
const VENUES = {
  lillos: { n: "Pub Lillo's", booth: [7, -4.6], bar: [-7, -4.2], floor: [1, -.5], bath: [8.6, 5.6], door: 'lillos' },
  cueva: { n: 'Pub Valleyglesias', booth: [4.7, -3.6], bar: [-4, -3.2], floor: [-1, 1.5], bath: [5.6, 4], door: 'cueva' },
  gorito: { n: 'Donde Gorito', booth: [5.5, 4.8], bar: [-4, -4.2], floor: [-1, 1], bath: [7.2, -4.5], door: 'gorito' },
};
function seeded(n) { let a = (n * 2654435761) >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function nightPlan(dayN) { // qué hay cada noche (siempre lo mismo para el mismo día)
  const R = seeded(dayN + 7), d = ((dayN % 7) + 7) % 7, r = R(), djs = Object.keys(DJS), pick = () => djs[Math.floor(R() * djs.length)];
  const T = (k, venue, t, sub, h0, h1, extra) => Object.assign({ k, venue, t, sub, h0, h1, dayN }, extra || {});
  const quiet = () => T('tranquila', null, 'Noche tranquila', 'Hoy no hay nada especial. La gente se queda en casa', 0, 0);
  const djV = (v, dj) => T('dj', v, (DJS[dj].n) + ' pincha en el ' + VENUES[v].n.replace('Pub ', ''), 'Sesión de ' + DJS[dj].style, v === 'lillos' ? 23.5 : 22, v === 'lillos' ? 29.5 : 27, { dj });
  if (d <= 2) return r < .65 ? quiet() : r < .85 ? T('tardeo', 'cueva', 'Tardeo en el Valleyglesias', 'Música, cañas y terraceo a media tarde', 17, 22) : djV('cueva', 'mamelo');
  if (d === 3) return r < .55 ? djV('cueva', pick()) : quiet();
  if (d === 4) return r < .35 ? T('concierto', 'lillos', 'Concierto en el Lillo\'s: ' + SINGERS[Math.floor(R() * SINGERS.length)], 'Todo el pueblo va al Lillo\'s', 23.5, 29.5) : r < .7 ? djV('lillos', pick()) : T('gorito', 'gorito', 'Fiestón en Donde Gorito', 'Ruleta, billar y la pista a reventar', 22, 29);
  if (d === 5) { if (r < .3) { let a = pick(), b = pick(); while (b === a) b = pick(); return T('batalla', 'lillos', 'Batalla de DJs en el Lillo\'s: ' + DJS[a].n + ' contra ' + DJS[b].n, 'El público decide quién gana', 23.5, 29.5, { djs: [a, b] }); }
    if (r < .55) return T('concierto', 'lillos', 'Concierto en el Lillo\'s: ' + SINGERS[Math.floor(R() * SINGERS.length)], 'Todo el pueblo va al Lillo\'s', 23.5, 29.5);
    if (r < .75) return djV('cueva', 'mamelo'); return T('flojo', null, 'Sábado flojito', 'Hoy no sale ni el Tato', 0, 0); }
  return r < .7 ? T('tardeo', 'cueva', 'Tardeo de domingo en el Valleyglesias', 'Para acabar el finde', 17, 22) : quiet();
}
function planFor() { const h = gHour(); return nightPlan(h < 8 ? S.dayN - 1 : S.dayN); } // de madrugada sigue la noche de ayer
function eventOn(p) { if (!p.venue) return false; const h = gHour(), hh = h < 8 ? h + 24 : h; return hh >= p.h0 && hh < p.h1 && isOpen(p.venue); }
function crowdFor(venue) { const p = planFor(), h = gHour(), night = h >= 21 || h < 6; if (eventOn(p)) return p.venue === venue ? 1 : .15; if (!night) return .2; return p.k === 'tranquila' || p.k === 'flojo' ? .15 : .35; }

// ---------- público: bailarines extra dentro y gente en la puerta ----------
const PARTY = { extra: {}, outside: {}, booth: {}, djNow: {} };
function buildParty() {
  for (const v in VENUES) {
    const R = ROOMS[v]; if (!R) continue; const F = VENUES[v].floor; PARTY.extra[v] = [];
    for (let i = 0; i < 12; i++) { const o = roomNPC(v, R.ox + F[0] + mr(-2.6, 2.6), R.oz + F[1] + mr(-1.8, 1.8), mr(0, 6.28), [pickM(SHIRTS), pickM(SKINS), pickM(PANTS), pickM(['#111', '#2b1d14', '#a67c52', '#d9c27a'])], null, { dance: true }); o.g.visible = false; o.extra = true; PARTY.extra[v].push(o); }
    const d = DOORS.find(dd => dd.id === VENUES[v].door); if (!d) continue; PARTY.outside[v] = [];
    for (let i = 0; i < 9; i++) { const a = mr(0, 6.28), r = mr(1.8, 4.5), x = d.x + Math.cos(a) * r, z = d.z + Math.sin(a) * r;
      const g = personMesh(pickM(SHIRTS), pickM(SKINS), pickM(PANTS), pickM(['#111', '#2b1d14', '#a67c52'])); g.position.set(x, hgt(x, z) + .08, z); g.rotation.y = Math.atan2(d.x - x, d.z - z) + mr(-1, 1); g.visible = false; PARTY.outside[v].push(g); }
    // cabina para el DJ invitado
    if (v !== 'lillos') { const G = new GB(), [bx, bz] = VENUES[v].booth; G.box(R.ox + bx, IY, R.oz + bz, .9, 1, .45, 1, 0, col('#151515'), col('#303030')); addMesh(G, matV); }
  }
  // los DJs (aparecen en la cabina cuando pinchan)
  for (const k in DJS) { const D = DJS[k]; if (k === 'mamelo') continue;
    const c = mkChar({ id: 'dj_' + k, name: D.n, x: 0, z: 0, look: D.look, opt: D.opt, tall: D.tall, acc: D.acc, lines: DJ_L.slice(), extra: () => djExtra(k) }); c.hidden = true; c.g.visible = false; }
  // Pancho, el portero del Lillo's
  const dl = DOORS.find(dd => dd.id === 'lillos');
  if (dl) mkChar({ id: 'pancho', name: 'Pancho', x: dl.x + 1.4, z: dl.z + .6, look: ['#111111', '#c68a5e', '#111111', '#111'], tall: 1.12,
    lines: ['Soy Pancho. Aquí entra quien yo diga.', 'Con zapatillas de deporte también entras, que esto es San Martín, no Madrid.', 'Si la lías dentro, la siguiente vez te quedas aquí conmigo.', 'Esta noche viene medio pueblo. Paciencia.'] });
}
function djExtra(k) {
  const p = planFor(), o = [];
  if (p.k === 'batalla' && p.djs.includes(k) && eventOn(p)) {
    o.push(['¡Animar a ' + DJS[k].n + '!', () => { battleCheer(k); dlgText(DJS[k].n, '¡Eso es! ¡Que se oiga!'); }]);
    if (!BAT.bet) o.push(['Apostar 20 € a ' + DJS[k].n, () => { if (S.money < 20) return dlgText(DJS[k].n, 'Sin pasta no hay apuesta, primo.'); S.money -= 20; updMoney(); BAT.bet = k; save(); dlgText(DJS[k].n, 'Hecho. Si gano, te llevas 40 €.'); }]);
  } else if (eventOn(p)) o.push(['Pedirle una canción', () => { addParty(4, 'Te pone tu canción'); dlgText(DJS[k] ? DJS[k].n : 'DJ', 'Esta va por ti. ¡A darlo todo!'); }]);
  return o;
}
function placeDJ(k, venue, slot = 0) {
  const R = ROOMS[venue], [bx, bz] = VENUES[venue].booth; let c = chr(k === 'mamelo' ? 'mamelo' : 'dj_' + k); if (!c) return;
  if (k === 'mamelo' && !c._home) c._home = { x: c.hx, z: c.hz, lines: c.lines };
  c.room = venue; c.y0 = IY; c.hidden = false; c.g.visible = true; c.x = c.hx = R.ox + bx + (slot ? .8 : 0) * (slot === 2 ? -1 : 1); c.z = c.hz = R.oz + bz + .9; c.wp = null; c.nextWp = cc => ({ x: cc.hx + mr(-.3, .3), z: cc.hz });
  c.g.position.set(c.x, IY + .08, c.z); c.yaw = 0; if (k === 'mamelo') c.lines = DJ_L.concat(['Esta noche pincho yo en el Valleyglesias. Bueno, me han dejado.']); PARTY.djNow[k] = venue;
}
function freeDJ(k) {
  const c = chr(k === 'mamelo' ? 'mamelo' : 'dj_' + k); if (!c) return; delete PARTY.djNow[k];
  if (k === 'mamelo' && c._home) { delete c.room; c.x = c.hx = c._home.x; c.z = c.hz = c._home.z; c.lines = c._home.lines; c.y0 = undefined; c.g.position.set(c.x, hgt(c.x, c.z) + .08, c.z); c.nextWp = null; return; }
  c.hidden = true; c.g.visible = false;
}

// ---------- nivel de fiesta ----------
if (!S.party) S.party = { v: 0, max: 0, legend: 0, night: -1, done: {} };
let partyTalkCd = 0, lastStage = 0;
function addParty(n, why) {
  const h = gHour(); if (!(h >= 17 || h < 7)) return; const P = S.party, was = P.v; P.v = clamp(P.v + n, 0, 100); P.max = Math.max(P.max, P.v);
  if (why && n >= 3) hint(' +' + Math.round(n) + ' fiesta · ' + why, 1.8);
  for (const [lv, t, s] of [[30, 'SE ANIMA LA COSA', 'Ya vas entonado'], [60, '¡ESTÁS QUE LO TIRAS!', 'La noche es tuya'], [100, '¡LEYENDA DE LA NOCHE!', '+100 € y todo el pueblo hablará de ti']]) if (was < lv && P.v >= lv && !P.done[lv]) {
    P.done[lv] = 1; banner(t, s, 3); uiSnd('success');
    if (lv === 100) { S.money += 100; updMoney(); S.fame = (S.fame || 0) + 60; P.legend++; if (Math.random() < .7) daperezPost(2); }
  }
}
function hookParty() {
  const oUse = useItem; useItem = id => { const it = ITEMS[id]; const had = S.inv[id]; oUse(id); if (!had || S.inv[id] === had) return;
    const g = { cerveza: 4, cana: 3, litrona: 6, cubata: 7, chupito: 6, bebidaE: 2 }[id] || (it && it.k === 'droga' ? 9 : 0); if (g) addParty(inVenueNow() ? g * 1.3 : g, it.n); };
  const oOD = openDlg; openDlg = o => { oOD(o); if (partyTalkCd <= 0 && inVenueNow() && (o.isChar || o.isNPC || o.lines)) { partyTalkCd = 25; addParty(2.5, 'Buen rollo con la gente'); } };
}
function inVenueNow() { return !!(S.inside && VENUES[S.inside]); }

// ---------- batalla de DJs ----------
const BAT = { hype: {}, turn: 0, t: 0, bet: null, done: -1 };
function battleCheer(k) { BAT.hype[k] = (BAT.hype[k] || 0) + 7; addParty(3, 'Animas a ' + DJS[k].n); }

// ---------- misiones de fiesta ----------
let PM = null, pmT = 40;
const PM_KIND = ['bano', 'amiga', 'ronda', 'foto', 'chupitos'];
function newPartyMission(v) {
  const k = pickM(PM_KIND), V = VENUES[v], R = ROOMS[v], at = s => ({ x: R.ox + V[s][0], z: R.oz + V[s][1] });
  if (k === 'bano') PM = { k, v, txt: 'Uno quiere pillar algo: ve al baño a vérle', spot: at('bath'), room: v };
  if (k === 'amiga') { const d = DOORS.find(dd => dd.id === V.door); PM = { k, v, txt: '¡Tu amiga se está pegando en la puerta! Sal a ayudarla', spot: { x: d.x, z: d.z }, room: null, t: 120 }; }
  if (k === 'ronda') PM = { k, v, txt: 'Te toca pagar la ronda a los colegas (15 €): ve a la barra', spot: at('bar'), room: v };
  if (k === 'foto') PM = { k, v, txt: 'Daperez quiere una foto contigo en mitad de la pista', spot: at('floor'), room: v };
  if (k === 'chupitos') PM = { k, v, txt: 'Reto: tres chupitos seguidos en la barra (9 €)', spot: at('bar'), room: v };
  banner('MISIÓN DE FIESTA', PM.txt, 3); uiSnd('notif');
}
function pmDone(n, msg, money = 0) { if (money) { S.money += money; updMoney(); } addParty(n, msg); PM = null; pmT = mr(70, 130); save(); }
function updPartyMission(dt) {
  if (!PM) { if (!inVenueNow() || !eventOn(planFor()) || planFor().venue !== S.inside || uiOpen() || S.mission) return; pmT -= dt; if (pmT <= 0) newPartyMission(S.inside); return; }
  if (PM.t !== undefined) { PM.t -= dt; if (PM.t <= 0 && PM.k === 'amiga' && !PM.foes) { hint('Llegas tarde: a tu amiga se la han llevado sus colegas a casa', 3); PM = null; pmT = 90; return; } }
  if (PM.k === 'amiga') {
    if (!PM.foes && !S.inside && Math.hypot(player.x - PM.spot.x, player.z - PM.spot.z) < 9) { PM.foes = spawnFoes(PM.spot.x + 3, PM.spot.z + 2, 2, pickM(['Camorrista', 'Borracho']), null, 3); for (const b of PM.foes) b.hp = 45; hint('«¡Suéltala, que te parto!»', 2.5); }
    if (PM.foes && !PM.foes.some(b => b.st !== 'down')) { clearEvtFoes(PM.foes); pmDone(15, 'Has defendido a tu amiga', 20); banner('¡AMIGA SALVADA!', 'Te invita a la siguiente', 2.5); }
    return;
  }
  if ((S.inside || null) !== PM.room || Math.hypot(player.x - PM.spot.x, player.z - PM.spot.z) > 1.7 || uiOpen()) return;
  if (PM.k === 'bano') { const d = Object.keys(S.inv).find(k => ITEMS[k] && ITEMS[k].k === 'droga');
    openDlg({ name: 'El del baño', text: d ? 'Psst, ¿llevas ' + ITEMS[d].n.toLowerCase() + '? Te lo pago bien.' : '¿No llevas nada? Pues vaya. Otra vez será.', opts: d ? [['Vendérselo', () => { S.inv[d]--; if (!S.inv[d]) delete S.inv[d]; closeDlg(); pmDone(10, 'Negocio en el baño', ITEMS[d].p * 2); }], ['Paso', () => { closeDlg(); PM = null; pmT = 80; }]] : [['Vale', () => { closeDlg(); PM = null; pmT = 80; }]] }); }
  else if (PM.k === 'ronda') { if (S.money < 15) { hint('No te llega para la ronda. Qué vergüenza…', 2.5); PM = null; pmT = 80; return; } S.money -= 15; updMoney(); pmDone(12, 'Ronda para todos'); uiSnd('cash'); }
  else if (PM.k === 'foto') { pmDone(7, 'Foto viral con Daperez'); if (typeof daperezPost === 'function') daperezPost(1); }
  else if (PM.k === 'chupitos') { if (S.money < 9) { hint('Sin 9 € no hay reto', 2); PM = null; pmT = 80; return; } S.money -= 9; updMoney(); addFx('alcohol'); addFx('alcohol'); pmDone(14, 'Tres chupitos del tirón'); }
}

// ---------- HUD de fiesta ----------
function partyHud() {
  const el = $('party'), h = gHour(), night = h >= 17 || h < 7, p = planFor();
  if (!night || player.car || cine) { el.style.display = 'none'; return; }
  el.style.display = ''; const P = S.party;
  let html = `<div class="pt"><b>${p.t}</b>${eventOn(p) ? ' <span class="live">EN MARCHA</span>' : ''}</div><div class="pb"><i style="width:${P.v}%"></i><span>Fiesta ${Math.round(P.v)}%</span></div>`;
  if (p.k === 'batalla' && eventOn(p)) { const [a, b] = p.djs, ha = BAT.hype[a] || 0, hb = BAT.hype[b] || 0, t = ha + hb || 1;
    html += `<div class="bt"><span>${DJS[a].n}</span><div class="bb"><i style="width:${ha / t * 100}%"></i></div><span>${DJS[b].n}</span></div>`; }
  if (PM) html += `<div class="pm">★ ${PM.txt}${PM.t !== undefined && !PM.foes ? ' · ' + Math.ceil(PM.t) + ' s' : ''}</div>`;
  el.innerHTML = html;
}
let partyHudT = 0, lastPlanKey = '';
function updParty(dt) {
  const p = planFor(), h = gHour(), key = p.dayN + p.k, on = eventOn(p);
  // nueva noche: resumen de la anterior y reinicio
  if (S.party.night !== p.dayN && h >= 8 && h < 17) { if (S.party.night >= 0 && S.party.max > 10) hint('Resumen de anoche: llegaste al ' + Math.round(S.party.max) + '% de fiesta' + (S.party.max >= 100 ? '. ¡Leyenda!' : ''), 4); S.party = { v: 0, max: 0, legend: S.party.legend || 0, night: p.dayN, done: {} }; save(); }
  if (key !== lastPlanKey) { lastPlanKey = key; POI.fiesta = p.venue ? { name: p.t, x: DOORS.find(d => d.id === VENUES[p.venue].door).x, z: DOORS.find(d => d.id === VENUES[p.venue].door).z } : undefined; if (!POI.fiesta) delete POI.fiesta; }
  if (on && !PARTY.announced) { PARTY.announced = key; banner(p.t, p.sub, 3.5); }
  if (!on && PARTY.announced === key && p.venue) { PARTY.announced = null; }
  if (h >= 12 && h < 12.2 && PARTY.told !== key) { PARTY.told = key; hint('Esta noche en San Martín: ' + p.t + '. ' + p.sub, 4.5); }
  // DJs en su cabina
  const want = {}; if (on && p.k === 'dj') want[p.dj] = p.venue; if (on && p.k === 'batalla') { want[p.djs[0]] = 'lillos'; want[p.djs[1]] = 'lillos'; }
  for (const k in PARTY.djNow) if (want[k] !== PARTY.djNow[k] && S.inside !== PARTY.djNow[k]) freeDJ(k);
  let slot = 1; for (const k in want) if (PARTY.djNow[k] !== want[k] && S.inside !== want[k]) placeDJ(k, want[k], p.k === 'batalla' ? slot++ : 0);
  // batalla: el público y tus ánimos
  if (p.k === 'batalla') { if (on) { for (const k of p.djs) BAT.hype[k] = (BAT.hype[k] || 10) + dt * (.4 + Math.random() * .5); }
    else if (BAT.done !== p.dayN && (h >= 5.5 && h < 8) && (BAT.hype[p.djs[0]] || BAT.hype[p.djs[1]])) { BAT.done = p.dayN; const w = (BAT.hype[p.djs[0]] || 0) >= (BAT.hype[p.djs[1]] || 0) ? p.djs[0] : p.djs[1];
      banner('GANA LA BATALLA: ' + DJS[w].n, 'El Lillo\'s ha hablado', 3.5); if (BAT.bet) { if (BAT.bet === w) { S.money += 40; updMoney(); hint('Ganas la apuesta: +40 €', 3); } else hint('Has perdido la apuesta', 2.5); BAT.bet = null; } BAT.hype = {}; } }
  // gente: dentro y en la puerta
  for (const v in VENUES) { const c = crowdFor(v), n = Math.round(c * 12), out = on && p.venue === v && (h >= 21 || h < 4);
    (PARTY.extra[v] || []).forEach((o, i) => o.g.visible = i < n && S.inside === v);
    (PARTY.outside[v] || []).forEach(g => g.visible = out && !S.inside); }
  // nivel de fiesta: sube en el sitio del fiestón, baja poco a poco
  partyTalkCd -= dt;
  if (inVenueNow()) { if (S.danceT > 0 || fxS.dance > .3) addParty(dt * 1.2); if (on && p.venue === S.inside) addParty(dt * .25); }
  else S.party.v = Math.max(0, S.party.v - dt * .12);
  updPartyMission(dt);
  partyHudT -= dt; if (partyHudT <= 0) { partyHudT = .3; partyHud(); }
}
function buildBlock16() { buildParty(); hookParty(); if (window.__game) Object.assign(window.__game, { nightPlan, planFor, eventOn, addParty, newPartyMission, PARTY, BAT, get PM() { return PM; } }); }
function updBlock16(dt) { updParty(dt); }


// =====================================================================
//  BLOQUE 17 · guardado en la nube, combate con más chicha, armas y
//  drogas nuevas, inventario tipo GTA, alijo a elegir, sitios reales
//  (kebab, Hacienda, Mercadona, Dia), casas de Mamelo y Jareto,
//  Chocolates Quevedo, El Valde y polideportivo, suelo más realista
// =====================================================================

// ---------- precios nuevos de la droga ----------
ITEMS.dry.p = 10; ITEMS.polen.p = 5; ITEMS.cristal.p = 40; ITEMS.pastis.p = 15;
ITEMS.speed = { n: 'Speed', p: 20, k: 'droga', fx: 'speed' };
ITEMS.keta = { n: 'Keta', p: 25, k: 'droga', fx: 'keta' };
ITEMS.setas = { n: 'Setas', p: 15, k: 'droga', fx: 'setas' };
ITEMS.hachis = { n: 'Hachís (chocolate)', p: 8, k: 'droga', fx: 'polen' };
FX.speed = { dur: 40, time: 1.1, spd: 1.3, str: 1.2, shake: .1, tox: .3, crash: 12, msg: 'No puedes parar de hablar' };
FX.keta = { dur: 35, time: .7, spd: .7, wob: 1, blur: 1.5, fovp: 10, col: 'rgba(120,160,255,.14)', tox: .35, msg: 'Estás en el agujero…' };
FX.setas = { dur: 70, hueSpin: .8, sat: 2.2, wob: .7, col: 'rgba(160,255,120,.1)', tox: .25, msg: 'Las farolas respiran' };
SHOPS.camello.items = ['maria', 'polen', 'dry', 'coca', 'speed', 'keta', 'setas', 'globos', 'popper', 'pastis', 'cristal', 'municion', 'w_navaja', 'w_bate', 'w_machete', 'w_revolver', 'w_escopeta', 'w_subfusil'];

// ---------- armas nuevas ----------
Object.assign(WEAP, {
  navaja: { n: 'Navaja', mult: 1.6, reach: 2.2, ic: 'slice' }, bate: { n: 'Bate', mult: 2.2, reach: 2.9, ic: 'gavel' }, machete: { n: 'Machete', mult: 2.7, reach: 2.7, ic: 'sword' },
  revolver: { n: 'Revólver', gun: 1, dmg: 95, ammo: 1, cd: .6, range: 45, ic: 'crosshair' }, escopeta: { n: 'Escopeta', gun: 1, dmg: 38, pellets: 5, ammo: 2, cd: .9, range: 18, cone: .32, ic: 'bomb' },
  subfusil: { n: 'Subfusil', gun: 1, dmg: 32, ammo: 1, cd: .1, range: 38, ic: 'crosshair' },
});
Object.assign(WEAP.puno, { ic: 'hand-fist' }); Object.assign(WEAP.porra, { ic: 'gavel', reach: 2.4 }); Object.assign(WEAP.taser, { ic: 'zap' }); Object.assign(WEAP.pistola, { gun: 1, dmg: 60, ammo: 1, cd: .28, range: 40, ic: 'crosshair' });
const W_ORDER = ['puno', 'navaja', 'porra', 'bate', 'machete', 'taser', 'pistola', 'revolver', 'escopeta', 'subfusil'];
for (const [k, p] of [['navaja', 40], ['bate', 60], ['machete', 90], ['revolver', 450], ['escopeta', 700], ['subfusil', 1200]]) ITEMS['w_' + k] = { n: WEAP[k].n + ' (arma)', p, k: 'arma' };
const ILLEGAL_W2 = ['pistola', 'taser', 'porra', 'navaja', 'machete', 'revolver', 'escopeta', 'subfusil'];

// ---------- partículas: sangre y chispas ----------
const bloodMat = new THREE.SpriteMaterial({ color: 0x8a0000, transparent: true, opacity: .9, depthWrite: false, map: smokeMat.map });
const pools = []; const poolGeo = new THREE.CircleGeometry(1, 14); poolGeo.rotateX(-Math.PI / 2);
function blood(x, z, y, big) {
  puff(bloodMat, x, y + 1, z, big ? 14 : 6, { s0: .12, s1: .3, vy0: 1, vy1: 4, life: .6, spread: 2.5 });
  if (!big) return; const m = new THREE.Mesh(poolGeo, new THREE.MeshLambertMaterial({ color: 0x5a0000, transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
  m.position.set(x + mr(-.3, .3), (S.inside ? IY : hgt(x, z)) + .03, z + mr(-.3, .3)); m.scale.setScalar(.1); m.userData.t = 0; m.userData.max = mr(.7, 1.2); scene.add(m); pools.push(m);
  if (pools.length > 30) { const o = pools.shift(); scene.remove(o); }
}

// ---------- disparos: armas nuevas, coches destruibles ----------
function rayCar(yaw, maxD) { // primer coche que cruza la línea de tiro
  const fx = Math.sin(yaw), fz = Math.cos(yaw); let best = null, bd = maxD;
  for (const c of cars) { if (c.burnt) continue; for (const [cx, cz] of carCircles(c)) { const dx = cx - player.x, dz = cz - player.z, t = dx * fx + dz * fz; if (t < .5 || t > bd) continue; const off = Math.abs(dx * fz - dz * fx); if (off < 1.3) { bd = t; best = c; } } }
  return best ? { c: best, d: bd } : null;
}
function damageCar(c, n) {
  if (c.burnt || (c.keep && !c.bike) || player.car === c) return; c.hp -= n; puff(sparkMat, c.x, (c.mesh ? c.mesh.position.y : 0) + 1, c.z, 4, { s0: .1, s1: .25, vy0: 1, vy1: 3, life: .3, spread: 3 });
  if (c.hp <= 0 && !c.fuse) { c.fuse = mr(.8, 2); }
}
shoot = function () {
  const W = WEAP[S.eq] || WEAP.pistola, need = W.ammo || 1;
  if (S.ammo < need) { hint('Sin balas', 1.2); return; }
  S.ammo -= need; updWeapHUD(); player.punchCd = W.cd || .28; player.punchT = .2;
  const yaw = camS.yaw; player.yaw = yaw; const range = W.range || 40, cone = W.cone || .25, n = W.pellets || 1;
  const targets = [];
  for (const o of [...brawlers, ...peds, ...charList()]) {
    if (o.st === 'down' || (o.room || null) !== (S.inside || null)) continue;
    const dx = o.x - player.x, dz = o.z - player.z, d = Math.hypot(dx, dz); if (d > range || d < .3) continue;
    const da = Math.abs(wrapA(Math.atan2(dx, dz) - yaw)); if (da > cone) continue; targets.push({ o, d, sc: da * 30 + d });
  }
  targets.sort((a, b) => a.sc - b.sc); const hits = targets.slice(0, n > 1 ? 4 : 1);
  const car = S.inside ? null : rayCar(yaw, range); const carFirst = car && (!hits.length || car.d < hits[0].d);
  const y0 = player.y + 1.4;
  for (let i = 0; i < n; i++) {
    const a = yaw + (n > 1 ? mr(-cone, cone) * .7 : 0), tgt = !carFirst && hits[i % Math.max(1, hits.length)];
    const ex = tgt ? tgt.o.x : carFirst ? player.x + Math.sin(a) * car.d : player.x + Math.sin(a) * range, ez = tgt ? tgt.o.z : carFirst ? player.z + Math.cos(a) * car.d : player.z + Math.cos(a) * range;
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(player.x + Math.sin(yaw) * .5, y0, player.z + Math.cos(yaw) * .5), new THREE.Vector3(ex, tgt ? (tgt.o.y0 ?? groundAt(ex, ez, 1e9)) + 1.2 : y0, ez)]);
    const ln = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xfff2a0 })); scene.add(ln); tracers.push({ o: ln, t: .07 });
  }
  sfxShot(); camShake = Math.max(camShake, n > 1 ? .45 : .25);
  if (carFirst) { damageCar(car.c, (W.dmg || 60) * (n > 1 ? 1.6 : .45)); if (!S.inside) crime(1); return; }
  for (const h of (n > 1 ? hits : hits.slice(0, 1))) {
    const o = h.o, dmg = (W.dmg || 60) * (n > 1 ? Math.max(1, Math.round(n * (1 - h.d / range))) : 1);
    if (o.isChar) { o.knock = 6; hint(o.name + ': ¡Ay! ¿Pero qué haces?', 2); continue; }
    hitPerson(o, player.x, player.z, dmg); blood(o.x, o.z, o.y0 ?? hgt(o.x, o.z), o.st === 'down');
    if (o.cop) crime(2, 1);
  }
  if (!S.inside) crime(1);
};
function equip2(w) { if (w !== 'puno' && !S.weap[w]) return; S.eq = w; updWeapHUD(); updHandMesh(); save(); }
cycleWeap = function () { const o = W_ORDER.filter(w => w === 'puno' || S.weap[w]); equip2(o[(o.indexOf(S.eq) + 1) % o.length]); };
cycleWeapDir = function (dir) { const o = W_ORDER.filter(w => w === 'puno' || S.weap[w]); if (o.length < 2) return; equip2(o[(o.indexOf(S.eq) + (dir > 0 ? 1 : o.length - 1)) % o.length]); };
updWeapHUD = function () {
  const W = WEAP[S.eq] || WEAP.puno; $('weap').innerHTML = ico(W.ic) + '<span>' + W.n + '</span>' + (W.gun ? '<small>' + S.ammo + '</small>' : '');
  $('bPunch').textContent = W.gun ? 'DISPARAR' : S.eq === 'taser' ? 'TÁSER' : 'PEGAR';
};
updHandMesh = function () {
  if (handMesh) { handMesh.parent && handMesh.parent.remove(handMesh); handMesh = null; }
  const arm = player.g.userData.arms[1]; if (S.eq === 'puno') return;
  const G = { porra: [[.06, .06, .6, '#111', .25]], navaja: [[.02, .04, .2, '#c0c0c0', .14]], bate: [[.06, .06, .8, '#c8a26a', .38]], machete: [[.02, .08, .55, '#bfc5c9', .3], [.04, .05, .14, '#3b2314', .05]],
    taser: [[.08, .12, .22, '#f1c40f', .12]], pistola: [[.06, .1, .24, '#1a1a1a', .12]], revolver: [[.06, .1, .3, '#2b2b2b', .15]], escopeta: [[.06, .09, .85, '#3b2314', .35], [.04, .04, .5, '#222', .6]], subfusil: [[.07, .14, .45, '#151515', .2]] }[S.eq] || [[.06, .1, .24, '#1a1a1a', .12]];
  handMesh = new THREE.Mesh(merge(G.map(([w, h, l, c, z]) => [BOX, M4(0, 0, z, 0, 0, 0, w, h, l), col(c)])), matV); handMesh.position.set(0, -.62, .02); arm.add(handMesh);
};

// ---------- peleas con más impacto ----------
let combo17 = 0, comboT17 = 0;
function hookCombat() {
  const oHit = hitPerson; hitPerson = (o, fx, fz, dmg) => {
    const byPlayer = Math.hypot(fx - player.x, fz - player.z) < .01, wasDown = o.st === 'down', melee = byPlayer && !(WEAP[S.eq] || {}).gun;
    if (melee) { const now = performance.now(); combo17 = now - comboT17 < 900 ? combo17 + 1 : 1; comboT17 = now; if (combo17 >= 3) { dmg *= 1.6; if (combo17 === 3) hint('¡COMBO!', 1); } }
    oHit(o, fx, fz, dmg);
    if (!o.g) return;
    const dx = o.x - fx, dz = o.z - fz, d = Math.hypot(dx, dz) || 1, push = o.st === 'down' ? (combo17 >= 3 ? 2.2 : 1.2) : .55;
    o.x += dx / d * push; o.z += dz / d * push; o.flinch = .25; o.g.position.x = o.x; o.g.position.z = o.z;
    if (melee) { camShake = Math.max(camShake, combo17 >= 3 ? .5 : .3); hitStop = combo17 >= 3 ? .09 : .045; }
    const edged = S.eq === 'navaja' || S.eq === 'machete';
    if (byPlayer && (edged || (WEAP[S.eq] || {}).gun || Math.random() < .25)) blood(o.x, o.z, o.y0 ?? hgt(o.x, o.z), o.st === 'down' && !wasDown);
    else if (o.st === 'down' && !wasDown && Math.random() < .5) blood(o.x, o.z, o.y0 ?? hgt(o.x, o.z), true);
  };
  const oKnock = knock; knock = (p, c, sp) => { oKnock(p, c, sp); if (sp > 11 && p.g) blood(p.x, p.z, hgt(p.x, p.z), true); };
}
let hitStop = 0;

// ---------- explosiones en cadena, coches ardiendo, motos ----------
function hookExplosions() {
  const oExp = explodeCar; explodeCar = c => {
    if (c.burnt) return; const bikeK = c.bike;
    oExp(c);
    if (bikeK) { c.mesh.geometry = bikeGeo(bikeK, '#1c1c1c'); c.rider.visible = false; }
    flashBoom(c.x, c.mesh.position.y + 1.5, c.z);
    for (let i = 0; i < 6; i++) { const d = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color: 0x222222 })); d.scale.set(mr(.2, .6), mr(.05, .2), mr(.2, .6)); d.position.set(c.x, c.mesh.position.y + 1, c.z); scene.add(d); debris.push({ m: d, vx: mr(-8, 8), vy: mr(5, 11), vz: mr(-8, 8), t: 4 }); }
    for (const o of cars) { if (o === c || o.burnt) continue; const d = Math.hypot(o.x - c.x, o.z - c.z); if (d < 8.5) { o.hp -= (8.5 - d) * 14; if (o.hp <= 0 && !o.fuse) o.fuse = mr(.35, 1.1); } }
    for (const b of brawlers) { const d = Math.hypot(b.x - c.x, b.z - c.z); if (d < 7 && b.st !== 'down' && (b.room || null) === null) hitPerson(b, c.x, c.z, 120); }
  };
}
const debris = []; let boomLight = null;
function flashBoom(x, y, z) {
  if (!boomLight) { boomLight = new THREE.PointLight(0xffa040, 0, 40, 0); scene.add(boomLight); }
  boomLight.position.set(x, y, z); boomLight.intensity = 4 * LI; boomLight.userData.t = .5;
  const sc = new THREE.Mesh(poolGeo, new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: .7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); sc.position.set(x, hgt(x, z) + .03, z); sc.scale.setScalar(3.5); scene.add(sc); pools.push(sc);
}
let burnT = 0;
function updCombat(dt) {
  if (hitStop > 0) hitStop -= dt;
  for (const m of pools) if (m.userData.max && m.userData.t < 1) { m.userData.t += dt * .6; m.scale.setScalar(.1 + m.userData.max * Math.min(1, m.userData.t)); }
  for (let i = debris.length - 1; i >= 0; i--) { const d = debris[i]; d.t -= dt; d.vy -= 20 * dt; d.m.position.x += d.vx * dt; d.m.position.y += d.vy * dt; d.m.position.z += d.vz * dt; d.m.rotation.x += dt * 6; d.m.rotation.z += dt * 4;
    const gy = hgt(d.m.position.x, d.m.position.z) + .05; if (d.m.position.y < gy) { d.m.position.y = gy; d.vy *= -.3; d.vx *= .5; d.vz *= .5; } if (d.t <= 0) { scene.remove(d.m); debris.splice(i, 1); } }
  if (boomLight && boomLight.userData.t > 0) { boomLight.userData.t -= dt; boomLight.intensity = Math.max(0, boomLight.userData.t * 8) * LI; }
  burnT -= dt; const doSmoke = burnT <= 0; if (doSmoke) burnT = .25;
  for (const c of [...cars]) {
    if (c.burnt) continue;
    if (c.fuse !== undefined) { c.fuse -= dt; if (doSmoke) puff(fireMat, c.x, c.mesh.position.y + 1.2, c.z, 2, { s0: .5, s1: 1.2, vy0: 1, vy1: 3, life: .5, spread: 1 }); if (c.fuse <= 0) { delete c.fuse; explodeCar(c); } continue; }
    if (c.hp < 35 && doSmoke && !c.bike) puff(smokeMat, c.x + Math.sin(c.yaw) * 1.6, c.mesh.position.y + 1.1, c.z + Math.cos(c.yaw) * 1.6, 1, { s0: .4, s1: .9, vy0: 1, vy1: 2.5, life: 1.5, spread: .5 });
    if (c.hp <= 0 && c.fuse === undefined) c.fuse = mr(2.5, 4.5);
  }
}

// ---------- morir de verdad ----------
let deadT = 0;
function hookDeath() {
  const oResp = respawn; respawn = (where, txt, sub) => {
    if (txt === 'HOSPITALIZADO') { deadT = 2.6; document.body.classList.add('dying'); slowMo(1.2); if (!S.inside) blood(player.x, player.z, hgt(player.x, player.z), true); if (player.car) { player.car.mode = 'parked'; } }
    oResp(where, txt, sub);
    setTimeout(() => { deadT = 0; document.body.classList.remove('dying'); player.g.rotation.x = 0; }, 2650);
  };
}
function updDeath(dt) {
  if (deadT <= 0) return; deadT -= dt; const k = clamp(1 - (deadT - 1.6) / 1, 0, 1);
  player.g.rotation.x = -k * 1.45; player.g.position.y = (S.inside ? IY : hgt(player.x, player.z)) + .05 + k * .1;
  const [a1, a2] = player.g.userData.arms; a1.rotation.x = a2.rotation.x = -k * 2.2;
}

// ---------- motos más grandes ----------
function biggerBikes() { for (const c of cars) if (c.bike && !c.big) { c.big = 1; c.mesh.scale.setScalar(c.bike === 'scooter' ? 1.25 : 1.35); } }

// ---------- inventario tipo GTA: rueda de armas y pestañas ----------
let invTab = 'armas';
const CAT = { armas: 'Armas', droga: 'Drogas', comida: 'Comida', bebida: 'Bebida', otro: 'Otros' };
const ICON = {'maria': 'leaf', 'polen': 'square', 'dry': 'sprout', 'coca': 'snowflake', 'globos': 'flask-conical', 'popper': 'flask-conical', 'pastis': 'pill', 'cristal': 'gem', 'speed': 'zap', 'keta': 'pill', 'setas': 'sprout', 'hachis': 'square', 'cerveza': 'beer', 'cana': 'beer', 'litrona': 'beer', 'cubata': 'martini', 'chupito': 'wine', 'agua': 'glass-water', 'refresco': 'cup-soda', 'bebidaE': 'cup-soda', 'kebab': 'sandwich', 'durum': 'sandwich', 'bocata': 'sandwich', 'patatas': 'cookie', 'pizza': 'pizza', 'tacos': 'beef', 'churros': 'croissant', 'burger': 'hamburger', 'botiquin': 'heart-pulse', 'tabaco': 'cigarette', 'rasca': 'ticket', 'municion': 'target'}; // nombres de iconos Lucide (lib/iconos.js)
renderInv = function () {
  const L = $('invL'); if (!L) return;
  const tabs = Object.keys(CAT).map(k => `<button class="itab${invTab === k ? ' on' : ''}" data-tab="${k}">${CAT[k]}</button>`).join('');
  let cards = '';
  if (invTab === 'armas') {
    for (const w of W_ORDER) { if (w !== 'puno' && !S.weap[w]) continue; const W = WEAP[w];
      cards += `<li class="icard${S.eq === w ? ' on' : ''}" data-eq="${w}"><i>${ico(W.ic)}</i><b>${W.n}</b><small>${W.gun ? S.ammo + ' balas' : W.mult ? 'Cuerpo a cuerpo ×' + W.mult : w === 'taser' ? 'Aturde' : 'Lo de toda la vida'}</small></li>`; }
  } else for (const id of Object.keys(S.inv)) { const it = ITEMS[id]; if (!it || (it.k || 'otro') !== invTab && !(invTab === 'otro' && !CAT[it.k])) continue;
    cards += `<li class="icard" data-use="${id}"><i>${ico(ICON[id] || 'package')}</i><b>${String(it.n).replace(/[&<>]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[ch]))}</b><small>×${S.inv[id]} · toca para usar</small></li>`; }
  L.innerHTML = `<li class="itabs">${tabs}</li>` + (cards || `<li class="iempty">No llevas nada de esto.</li>`);
  L.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { invTab = b.dataset.tab; renderInv(); });
  L.querySelectorAll('[data-eq]').forEach(b => b.onclick = () => { equip2(b.dataset.eq); renderInv(); });
  L.querySelectorAll('[data-use]').forEach(b => b.onclick = () => { useItem(b.dataset.use); renderInv(); });
  const st = $('invStats'); if (st) st.textContent = `${S.money.toLocaleString('es-ES')} € · Vida ${Math.round(S.hp)} · Balas ${S.ammo}`;
};
function openWheel() {
  if (document.pointerLockElement) document.exitPointerLock();
  if (uiOpen() || cine) return; const el = $('wheel'), own = W_ORDER.filter(w => w === 'puno' || S.weap[w]), N = own.length;
  el.innerHTML = own.map((w, i) => { const a = i / N * 6.283 - Math.PI / 2, x = Math.cos(a) * 112, y = Math.sin(a) * 112; return `<button class="wsl${S.eq === w ? ' on' : ''}" data-w="${w}" style="transform:translate(${x}px,${y}px)"><i>${ico(WEAP[w].ic)}</i><span>${WEAP[w].n}</span></button>`; }).join('') + `<div class="wc">${WEAP[S.eq].n}<small>${WEAP[S.eq].gun ? S.ammo + ' balas' : ''}</small></div>`;
  el.querySelectorAll('[data-w]').forEach(b => b.onclick = e => { e.stopPropagation(); equip2(b.dataset.w); closeWheel(); });
  el.classList.add('on'); fxS.wheel = 1;
}
function closeWheel() { $('wheel').classList.remove('on'); fxS.wheel = 0; }
function wireInv17() {
  $('weap').onclick = () => openWheel();
  $('wheel').addEventListener('click', e => { if (e.target.id === 'wheel') closeWheel(); });
  addEventListener('keydown', e => { if (typing(e) || !running) return; if (e.code === 'Tab' || e.code === 'KeyQ') { e.preventDefault(); if ($('wheel').classList.contains('on')) closeWheel(); else openWheel(); } if (e.code === 'Escape') closeWheel(); });
  const bw = $('bWeap'); if (bw) { let t = 0; bw.addEventListener('pointerdown', () => { t = setTimeout(() => { openWheel(); t = -1; }, 350); }); bw.addEventListener('pointerup', () => { if (t !== -1) clearTimeout(t); }); }
  const oAdd = addItem; addItem = (id, n = 1) => { if (id.startsWith('w_')) { const w = id.slice(2); S.weap[w] = true; if (WEAP[w].gun && S.ammo < 12) S.ammo += 12; save(); hint('Nueva arma: ' + WEAP[w].n + '. Cámbiala con la rueda (Tab o tocando el arma)', 3); return; } oAdd(id, n); };
  // el melee usa el alcance y la fuerza de cada arma
}

// ---------- alijo: elegir qué dejar y qué coger ----------
stashDlg = function () {
  const st = S.stash, opts = [];
  const mine = Object.keys(S.inv).filter(isDrug), myW = ILLEGAL_W2.filter(w => S.weap[w]);
  for (const k of mine) { opts.push(['Dejar 1 ' + ITEMS[k].n + ' (llevas ' + S.inv[k] + ')', () => { S.inv[k]--; if (!S.inv[k]) delete S.inv[k]; st.inv[k] = (st.inv[k] || 0) + 1; save(); stashDlg(); }]);
    if (S.inv[k] > 1) opts.push(['Dejar todo el ' + ITEMS[k].n.toLowerCase(), () => { st.inv[k] = (st.inv[k] || 0) + S.inv[k]; delete S.inv[k]; save(); stashDlg(); }]); }
  for (const w of myW) opts.push(['Dejar ' + WEAP[w].n, () => { st.weap[w] = true; S.weap[w] = false; if (S.eq === w) equip2('puno'); save(); stashDlg(); }]);
  for (const k of Object.keys(st.inv)) opts.push(['Coger 1 ' + ITEMS[k].n + ' (hay ' + st.inv[k] + ')', () => { S.inv[k] = (S.inv[k] || 0) + 1; st.inv[k]--; if (!st.inv[k]) delete st.inv[k]; save(); stashDlg(); }]);
  for (const w of Object.keys(st.weap).filter(w => st.weap[w])) opts.push(['Coger ' + WEAP[w].n, () => { st.weap[w] = false; S.weap[w] = true; save(); stashDlg(); }]);
  if (mine.length + myW.length > 1) opts.push(['Dejarlo todo de golpe', () => { for (const k of mine) { st.inv[k] = (st.inv[k] || 0) + S.inv[k]; delete S.inv[k]; } for (const w of myW) { st.weap[w] = true; S.weap[w] = false; } if (myW.includes(S.eq)) equip2('puno'); save(); stashDlg(); }]);
  opts.push(['Cerrar', closeDlg]);
  const inside = [...Object.keys(st.inv).map(k => ITEMS[k].n + ' ×' + st.inv[k]), ...Object.keys(st.weap).filter(w => st.weap[w]).map(w => WEAP[w].n)];
  openDlg({ name: 'Alijo · cajones de la mesa', text: inside.length ? 'Dentro: ' + inside.join(', ') + '.' : 'Los cajones están vacíos. Bueno, hay un dedal y caramelos de menta de 1998.', opts });
};

// ---------- sitios reales: kebab, Hacienda, Mercadona, Dia ----------
function placeDoor(id, x, z, label, short, act, sign, color = 'rgba(20,90,160,.85)') {
  const p = roadPointNear({ x, z }); const d = { id, x: p.x, z: p.z, r: 2.2, label, short, act }; DOORS.push(d); DOORS_POS[id] = p;
  const g = new THREE.Group(); const ring = new THREE.Mesh(new THREE.TorusGeometry(.9, .07, 6, 24), new THREE.MeshBasicMaterial({ color: 0x5ec8ff })); ring.rotation.x = Math.PI / 2; ring.position.y = .1; g.add(ring);
  const sp = textSprite(sign, .75, '#fff', color); sp.position.y = 2.6; g.add(sp); g.position.set(p.x, hgt(p.x, p.z), p.z); scene.add(g); d.g = g; return d;
}
function moveDoor(id, x, z) { const d = DOORS.find(dd => dd.id === id); if (!d) return; const p = roadPointNear({ x, z }); d.x = p.x; d.z = p.z; DOORS_POS[id] = p; if (d.g) d.g.position.set(p.x, hgt(p.x, p.z), p.z); const q = POI['d_' + id]; if (q) { q.x = p.x; q.z = p.z; q.rp = p; } return d; }

// Las puertas de los locales se ponen en la acera más cercana a su dirección real. Si con las casas del
// Catastro alguna queda dentro de una pared, se corre por la acera hasta el primer hueco libre.
function fixDoors() {
  const inside = (b, x, z, r) => { const dx = x - b.x, dz = z - b.z, lx = dx * b.c + dz * b.s, lz = -dx * b.s + dz * b.c; return Math.abs(lx) < b.hw + r && Math.abs(lz) < b.hd + r; };
  const blocked = (x, z) => { let hit = false; bGrid.each(x - 2, z - 2, x + 2, z + 2, b => { if (!hit && b.fl && inside(b, x, z, .5)) hit = true; }); return hit; };
  let moved = 0;
  for (const d of DOORS) {
    if (d.room || !d.id || d.x === undefined || !blocked(d.x, d.z)) continue;
    const r = nearSeg(d.x, d.z, 30); if (!r) continue;
    let done = false;
    for (let k = 1; k <= 16 && !done; k++) for (const sg of [1, -1]) {
      const p = roadPointNear({ x: d.x + r.s.dx * k * 1.5 * sg, z: d.z + r.s.dz * k * 1.5 * sg });
      if (blocked(p.x, p.z)) continue;
      moveDoor(d.id, p.x, p.z); const q = POI['d_' + d.id]; if (q) { q.x = p.x; q.z = p.z; q.rp = DOORS_POS[d.id]; }
      moved++; done = true; break;
    }
  }
  if (moved) console.log('Puertas corridas para no quedar dentro de una casa:', moved);
}
const HAC_MENU = [['Cochinillo asado', 45, 100], ['Solomillo de ternera', 38, 80], ['Vino reserva de la tierra', 25, 10, 'cubata'], ['Postre de la casa', 12, 20]];
function hacienda() {
  openDlg({ name: 'Maître de la Hacienda La Coracera', text: 'Bienvenido a la Hacienda La Coracera. ¿Qué desea el señor? Aquí se viene a comer bien… y a pagar bien.',
    opts: [...HAC_MENU.map(([n, p, hp, fx]) => [n + ' · ' + p + ' €', () => { if (S.money < p) return dlgText('Maître', 'Me temo que la tarjeta no pasa, caballero.'); S.money -= p; updMoney(); S.hp = Math.min(100, S.hp + hp); if (fx) addFx(fx); S.fame = (S.fame || 0) + 3; save(); uiSnd('cash'); dlgText('Maître', 'Excelente elección. Que aproveche.'); }]), ['Mirar la carta y huir', closeDlg]] });
}
function buildRealPlaces() {
  // el kebab está al lado del Bar Ortiz
  const od = DOORS_POS.ortiz; if (od) moveDoor('kebab', od.x + 9, od.z - 6);
  // donde estaba el kebab no hay nada: la Hacienda La Coracera es un restaurante de lujo
  const H = POI.hacienda; if (H) { placeDoor('hacienda', H.x, H.z, 'Entrar en la Hacienda La Coracera (restaurante)', 'ENTRAR', hacienda, 'HACIENDA LA CORACERA', 'rgba(110,80,30,.9)'); }
  HOURS.hacienda = { n: 'Hacienda La Coracera', w: sch(ALLD, [[13, 16.5], [20.5, 23.5]]), t: 'todos los días 13:00–16:30 y 20:30–23:30' };
  // Mercadona y Dia, en su sitio de verdad
  SHOPS.mercadona = { t: 'Mercadona', sub: 'Marca Hacendado, como siempre', items: ['pan', 'fruta', 'bocata', 'pizza', 'chuches', 'patatas', 'agua', 'refresco', 'cerveza', 'litrona', 'bebidaE', 'botiquin'] };
  SHOPS.dia = { t: 'Maxi Dia', sub: 'Precios de Dia', items: ['pan', 'fruta', 'pizza', 'chuches', 'patatas', 'agua', 'refresco', 'cerveza', 'litrona', 'rasca'] };
  buildSuper('mercadona', 26, 'Mercadona', '#0f7a3a', '#f39c12', -986.7, 349.0);
  buildSuper('dia', 27, 'Maxi Dia', '#e30613', '#ffffff', -730.7, 285.9);
  HOURS.mercadona = { n: 'Mercadona', w: sch(LS, [[9, 21.5]]), t: 'lun–sáb 9:00–21:30 · dom cerrado' };
  HOURS.dia = { n: 'Maxi Dia', w: sch(LS, [[9, 21.5]], [6], [[10, 14.5]]), t: 'lun–sáb 9:00–21:30 · dom 10:00–14:30' };
  // el Valleyglesias no tiene billar ni Donde Gorito ruleta (todavía)
  for (let i = DOORS.length - 1; i >= 0; i--) { const d = DOORS[i]; if ((d.room === 'cueva' && d.short === 'BILLAR') || (d.room === 'gorito' && d.short === 'RULETA')) DOORS.splice(i, 1); }
  if (gorWheel) gorWheel.visible = false;
}
function buildSuper(id, idx, name, c1, c2, wx, wz) {
  const R = roomShell(id, idx, 20, 14, '#f6f6f2', '#d9d6cf', '#ffffff'), G = R.G, ox = R.ox, oz = R.oz, y = IY;
  const prod = ['#e53935', '#1e88e5', '#fdd835', '#43a047', '#fb8c00', '#8e24aa', '#ffffff', '#6d4c41'];
  for (let i = 0; i < 5; i++) { const x = ox - 7 + i * 3.4; shelf(G, x - .45, oz - 1, Math.PI / 2, 4.6, 1.8, .4, 4, prod, '#b0bec5'); shelf(G, x + .45, oz - 1, -Math.PI / 2, 4.6, 1.8, .4, 4, prod, '#b0bec5'); }
  for (let i = 0; i < 6; i++) G.box(ox - 8 + i * 3.2, y, oz - 6.6, 1.4, 1.9, .35, 1, 0, col('#cfd8dc'), col('#eceff1'));
  for (const x of [-5, -1, 3]) { G.box(ox + x, y, oz + 4.8, 1.2, .9, .4, 1, 0, col('#455a64'), col('#263238')); }
  finishRoom(R); for (const x of [-6, 0, 6]) for (const z of [-3, 2]) glow(ox + x, IY + 3.38, oz + z, 1.8, .3);
  wallSign(name, ox, y + 2.75, oz - 6.97, 0, 4.4, .8, c2, c1);
  for (const x of [-5, 3]) shopNPC(id, ox + x, oz + 5.35, Math.PI, [c1, pickM(SKINS), '#263238', pickM(['#111', '#6d4c41', '#c9a227'])], 'Cajera de ' + name, ['¿Necesita bolsa?', 'Pase por esta caja.', '¿Tiene la app?'], id);
  for (let i = 0; i < 7; i++) roomNPC(id, ox - 7 + Math.random() * 14, oz - 4 + Math.random() * 7, Math.random() * 6.28, [pickM(SHIRTS), pickM(SKINS), pickM(PANTS), pickM(['#111', '#2b1d14', '#bbb'])], null);
  ROOM_NAMES[id] = name;
  placeDoor(id, wx, wz, 'Entrar en ' + name, 'ENTRAR', () => enterRoom(id), name.toUpperCase(), c1 === '#ffffff' ? 'rgba(200,0,0,.9)' : c1 + 'e6');
  POI['d_' + id] = { id: 'd_' + id, name, x: DOORS_POS[id].x, z: DOORS_POS[id].z, kind: 'shop', rp: DOORS_POS[id] };
}

// ---------- casas de Mamelo (lujo) y Jareto (humilde) ----------
function buildDealerHouses() {
  { const R = roomShell('h_mamelo', 21, 12, 9, '#f5f5f5', '#e8e8e8', '#ffffff'), G = R.G, ox = R.ox, oz = R.oz, y = IY;
    G.box(ox, y, oz + .5, 3.2, .02, 2, 1, 0, col('#d4af37')); // alfombra dorada
    sofa(G, ox - 1.5, oz - 3.6, 0, '#fafafa', 1.6); sofa(G, ox + 2.2, oz - 3.6, 0, '#fafafa', 1.2);
    G.box(ox - .3, y, oz - 1.6, 1, .38, .5, 1, 0, col('#111'), col('#d4af37')); // mesa de centro negra y oro
    G.box(ox, y + 1.2, oz + 4.45, 2.2, 1.25, .05, 1, 0, col('#111')); G.box(ox, y + 1.2, oz + 4.42, 2.05, 1.12, .01, 1, 0, col('#0d47a1')); // tele enorme
    G.box(ox + 4.5, y, oz + 2, .9, .95, .5, 1, 0, col('#111'), col('#333')); G.box(ox + 4.2, y + .95, oz + 2, .25, .03, .25, 1, 0, col('#666')); G.box(ox + 4.8, y + .95, oz + 2, .25, .03, .25, 1, 0, col('#666')); // platos de DJ
    G.box(ox - 5.5, y, oz + 1, .5, 1.4, 1.6, 1, 0, col('#0277bd'), col('#4fc3f7')); // acuario
    for (const x of [-4.8, 4.9]) G.box(ox + x, y, oz - 3.9, .3, 1.8, .3, 1, 0, col('#d4af37')); // columnas doradas
    G.box(ox - 2.8, y + 2.2, oz - 4.47, 1.2, .8, .02, 1, 0, col('#d4af37')); G.box(ox - 2.8, y + 2.2, oz - 4.45, 1.05, .68, .01, 1, 0, col('#311b92')); // disco de oro
    finishRoom(R); glow(ox, IY + 3.38, oz, 2, .4);
    for (const [c, z] of [[0xff00c8, -4.45], [0x00e5ff, 4.45]]) { const n = new THREE.Mesh(new THREE.PlaneGeometry(11.6, .06), new THREE.MeshBasicMaterial({ color: c })); n.position.set(ox, y + 3.1, oz + z); if (z > 0) n.rotation.y = Math.PI; scene.add(n); }
    wallSign('MAMELO\nRESIDENT DJ', ox + 2.5, y + 2.4, oz - 4.47, 0, 2, .8, '#ffd700', '#111');
    DOORS.push({ room: 'h_mamelo', x: ox + 4.5, z: oz + 1.2, r: 1.3, label: 'Pinchar en los platos de Mamelo', short: 'PINCHAR', act: () => { addParty(3, 'Te marcas un set en casa de Mamelo'); hint('Mamelo: «¡Eh, eh! ¡Que eso vale más que tu coche!»', 2.5); } });
    ROOM_NAMES.h_mamelo = 'Casa de Mamelo';
    const m = chr('mamelo'); const p = m ? { x: m.hx + 4, z: m.hz + 3 } : roadPointNear(POI.toros);
    placeDoor('h_mamelo', p.x, p.z, 'Entrar en casa de Mamelo', 'ENTRAR', () => enterRoom('h_mamelo'), 'CASA DE MAMELO', 'rgba(20,20,20,.9)'); }
  { const R = roomShell('h_jareto', 22, 8, 6, '#cfc6b0', '#8d7f67', '#e8e2d0'), G = R.G, ox = R.ox, oz = R.oz, y = IY;
    sofa(G, ox - 1.5, oz - 2.4, 0, '#5d4e37', 1); G.box(ox - 1.5, y + .43, oz - 2.25, .9, .03, .3, 1, 0, col('#7a6a4a'));
    G.box(ox + 2.4, y, oz - 2.2, .8, .2, 1, 1, 0, col('#d7ccc8')); // colchón en el suelo
    for (const x of [-.4, .6]) G.box(ox + x, y, oz + .2, .2, .44, .2, 1, 0, col('#eeeeee')); G.box(ox + .1, y, oz + .9, .6, .7, .4, 1, 0, col('#eeeeee')); // sillas y mesa de plástico
    for (let i = 0; i < 4; i++) G.box(ox - 3.4, y, oz + 1.5 - i * .6, .25, .45, .25, 1, 0, col('#8d6e63')); // cajas
    G.box(ox + 3.2, y, oz + 2.4, .5, .05, .5, 1, 0, col('#5d4037')); for (let i = 0; i < 3; i++) G.box(ox + 2.9 + i * .3, y + .05, oz + 2.4, .08, .5, .08, 1, 0, col('#2e7d32')); // plantitas bajo la lámpara
    finishRoom(R); glow(ox, IY + 3.38, oz, .8, .2);
    const lamp = new THREE.PointLight(0xff66ff, .8 * LI, 4, 0); lamp.position.set(ox + 3.2, y + 1.6, oz + 2.4); scene.add(lamp);
    ROOM_NAMES.h_jareto = 'Casa de Jareto';
    const j = chr('jareto'); const p = j ? { x: j.hx + 3, z: j.hz + 3 } : roadPointNear(POI.toros);
    placeDoor('h_jareto', p.x, p.z, 'Llamar a casa de Jareto', 'LLAMAR', () => enterRoom('h_jareto'), 'CASA DE JARETO', 'rgba(80,70,50,.9)'); }
}

// ---------- Chocolates Quevedo (callejón de los Olmos) ----------
function quevedoToday() { const R = seeded(S.dayN * 31 + 5); const open = R() < .55, h0 = 10 + Math.floor(R() * 8), h1 = h0 + 1 + Math.floor(R() * 4), r = R(); return { open, h0, h1, item: r < .65 ? 'dry' : r < .85 ? 'polen' : 'maria', mult: .8 + R() * 1.4, mood: R() }; }
function quevedoOpen() { const q = quevedoToday(), h = gHour(); return q.open && h >= q.h0 && h < q.h1; }
function buildQuevedo() {
  const R = roomShell('quevedo', 23, 6, 5, '#5d4037', '#3e2723', '#2b1d14'), G = R.G, ox = R.ox, oz = R.oz, y = IY;
  G.box(ox, y, oz - 1.6, 2.2, 1, .45, 1, 0, col('#4e342e'), col('#d7ccc8'));
  G.box(ox, y + 1, oz - 1.6, 2, .45, .02, 1, 0, col('#b3e5fc'));
  for (let i = 0; i < 12; i++) G.box(ox - 1.8 + (i % 6) * .7, y + .9 + .2 * (i / 6 | 0), oz - 2.35, .25, .08, .15, 1, 0, col(pickM(['#3e2723', '#6d4c41', '#f5f5dc', '#8d6e63'])));
  finishRoom(R); glow(ox, IY + 3.38, oz, .7, .2);
  wallSign('CHOCOLATES QUEVEDO\nArtesanos desde siempre', ox, y + 2.4, oz - 2.47, 0, 3, .8, '#f5deb3', '#3e2723');
  ROOM_NAMES.quevedo = 'Chocolates Quevedo';
  addChar({ id: 'quevedo', name: 'Quevedo', room: 'quevedo', x: ox, z: oz - 2.05, yaw: 0, look: ['#795548', '#d9a77f', '#3e2723', '#888'],
    lines: ['¿Qué quieres? Rápido, que tengo cosas que hacer.', 'Esto es una chocolatería. ¿Qué miras?', 'Hoy no estoy de humor. Bueno, nunca lo estoy.', 'Si no compras, la puerta está ahí.'], extra: () => quevedoExtra() });
  const c = CHARS[CHARS.length - 1]; c.y0 = IY; c.hx = c.x; c.hz = c.z; c.g.position.set(c.x, IY + .08, c.z); c.nextWp = cc => ({ x: cc.hx + mr(-.4, .4), z: cc.hz });
  const pl = POI.olmos || { x: 318, z: 20 };
  placeDoor('quevedo', pl.x - 6, pl.z + 14, 'Chocolates Quevedo (callejón de los Olmos)', 'ENTRAR', () => {
    if (!quevedoOpen() && !S.mission) { const q = quevedoToday(); return openDlg({ name: 'Chocolates Quevedo', text: q.open ? 'Un cartel escrito a mano: «Abro cuando me da la gana». Hoy: de ' + q.h0 + ':00 a ' + q.h1 + ':00. Ahora no.' : 'Persiana bajada. Un papel pegado: «Cerrado. No insistas».', opts: [['Vale…', closeDlg]] }); }
    enterRoom('quevedo'); }, 'CHOCOLATES QUEVEDO', 'rgba(62,39,35,.92)');
  POI.d_quevedo = { id: 'd_quevedo', name: 'Chocolates Quevedo', x: DOORS_POS.quevedo.x, z: DOORS_POS.quevedo.z, kind: 'shop', rp: DOORS_POS.quevedo };
}
function quevedoExtra() {
  const q = quevedoToday(), it = ITEMS[q.item], price = Math.max(3, Math.round(it.p * q.mult));
  return [['Un chocolate…', () => dlgText('Quevedo', pickM(['¿Chocolate? Ja. Tengo ' + it.n.toLowerCase() + '. A ' + price + ' €. Lo tomas o lo dejas.', 'Hoy hay ' + it.n.toLowerCase() + ', ' + price + ' € y no regateo.', 'El precio es ' + price + ' €. ¿Que es caro? Pues vete a Pelayos.'])) || setOpts([['Comprar (' + price + ' €)', () => {
      if (S.money < price) return dlgText('Quevedo', '¿Sin dinero? Fuera de mi tienda.'); if (q.mood < .15 && Math.random() < .5) return dlgText('Quevedo', 'Ahora no me apetece venderte. Vuelve otro día.');
      S.money -= price; updMoney(); S.inv[q.item] = (S.inv[q.item] || 0) + 1; save(); uiSnd('cash'); dlgText('Quevedo', pickM(['Toma. Y no vuelvas hoy.', 'Ahí tienes. No me des las gracias, me da igual.', 'Lo que hay. Si no te gusta, peor para ti.'])); }], ['Paso', closeDlg]])]];
}

// ---------- El Valde, Mesut y Gusa, y un polideportivo con más deportes ----------
const CACH_DAY = ['¿Qué pasa, máquina? Aquí, en la Bola, viendo pasar la vida.', '¿Fútbol? Bah. Háblame de lo que sea menos de eso.', 'Siéntate un rato, que te cuento una cosa.', 'Hoy estoy filosófico. No me preguntes por qué.'];
const CACH_TALK = {
  'De la noche y lo que corre': ['El dry de ahora no es el de antes. Antes con uno te ibas a Marte, ahora ni a Pelayos.', 'El polen sucio es como la lotería: a veces toca, a veces te toca a ti.', 'Yo no vendo, yo… reparto felicidad. A buen precio, eso sí.', 'Cuidado con el cristal, que he visto a gente buena irse por ahí. Yo lo llevo, pero no lo toco.'],
  'De música': ['Mamelo pincha bien, pero le pierde el ego. Eso sí, cuando suelta el temazo, se cae el Lillo\'s.', 'Lo que más me flipa es el flamenco de madrugada, cuando ya no queda nadie. Eso es verdad pura.', 'El reguetón de ahora todo suena igual. Dame algo de antes, algo con alma.', 'Una vez estuve a punto de montar un grupo. Se llamaba «Los del Pantano». Duramos un ensayo.'],
  'De arte': ['El castillo de la Coracera es arte, tío. Lo miras de noche con la luna y flipas.', 'Yo de chaval pintaba. Paredes, sobre todo. La Guardia Civil no lo veía como arte.', 'Un cuadro bueno es el que te mira de vuelta. Como el del castillo en casa de la abuela de Gary.', '¿Sabes qué es arte? Liarte un porro perfecto a la primera. Eso no lo enseñan en ningún museo.'],
  'De pelis': ['La mejor peli es una de gánsteres de las de antes. Todo el mundo traiciona a todo el mundo, como aquí.', 'Si hicieran una peli de San Martín, yo saldría. De secundario, pero el que roba la escena.', 'Las de miedo no me van. Bastante miedo da el Melilla con las gafas esas.', 'Me gustan las pelis en las que el malo tiene sus motivos. Porque todos los tenemos, ¿no?'],
  'De series': ['Me he visto una serie de narcos entera en dos días. Para documentarme, ya sabes.', 'Las series de ahora tienen 8 capítulos y te dejan a medias. Eso es maltrato.', 'Daperez debería tener su serie. Con lo que graba, ya tiene material para tres temporadas.', 'Estoy viendo una de un pueblo donde todos se conocen y todos se la lían. Me siento muy identificado.'],
};
function cachTalk() {
  return Object.keys(CACH_TALK).map(k => [k, () => dlgText('Cacharra', pickM(CACH_TALK[k]))]).concat([['¿Y de fútbol?', () => dlgText('Cacharra', pickM(['¿Fútbol? Yo no he pegado una patada a un balón en mi vida. Pregúntale a Mesut.', 'De eso no hablo. Siguiente tema.', 'Paso. Siguiente tema, que hay muchos.']))]]);
}

// ---------- Igli, ludópata de nacimiento ----------
const IGLI_L = ['¿Has visto el Betis-Getafe? Me ha jodido la combinada en el minuto 93. Como siempre.', 'Tengo un método infalible para la ruleta. Bueno, infalible no, pero casi.', 'Mañana me toca. Lo noto en los huesos. Préstame 20, que te devuelvo 200.', 'Me he jugado el sueldo a un caballo que se llamaba «Seguro». No era seguro.', 'Esta noche, si gano, me voy al club de la carretera y pago yo la ronda. Si pierdo, también, pero fiado.', 'Las chicas del club ya me conocen. Dicen que soy el único que llora más cuando pierde que cuando paga.', '¿Sabes cuál es la mejor apuesta? La siguiente. Siempre la siguiente.', 'Un empate a cero en la liga turca. Me lo ha dicho un primo. Fijo.'];
function buildIgli() {
  const d = DOORS_POS.estanco; if (!d) return;
  const c = mkChar({ id: 'igli', name: 'Igli', x: d.x + 3, z: d.z + 2, look: ['#6a1b9a', '#d9a066', '#263238', '#111'],
    lines: IGLI_L.slice(),
    extra: () => [
      ['¿Una apuesta?', () => { if (S.money < 20) return dlgText('Igli', '¿Sin 20 pavos? Hermano, así no se puede vivir.'); openDlg({ name: 'Igli', text: 'Cara o cruz. 20 € a doble o nada. Venga, que hoy tengo el día.', opts: [['Cara', () => igliBet()], ['Cruz', () => igliBet()], ['Mejor no', () => dlgText('Igli', 'Cobarde. Así no se hace uno rico.')]] }); }],
      ['Préstame algo', () => dlgText('Igli', pickM(['¿Yo? ¿Prestar? Si debo dinero hasta en Pelayos.', 'Cuando gane la combinada te hago rico. Bueno, te invito a una caña.']))],
      ['¿Dónde vas esta noche?', () => dlgText('Igli', pickM(['Primero al estanco a por rascas, luego a Donde Gorito, y si la cosa va bien… al club de la carretera.', 'Hoy al club no, que ya debo dos noches. Bueno, igual sí.']))],
    ] });
  c.nextWp = cc => ({ x: cc.hx + mr(-2.5, 2.5), z: cc.hz + mr(-2.5, 2.5) });
}
function igliBet() { const win = Math.random() < .47; S.money += win ? 20 : -20; updMoney(); save(); uiSnd(win ? 'cash' : 'fail'); dlgText('Igli', win ? pickM(['¡NOOO! ¿Cómo puede ser? Toma, toma tus 20. Mañana revancha.', 'Me has dado suerte para la siguiente, lo noto.']) : pickM(['¡JAJA! Lo sabía. Hoy es mi día. Esto va directo a la combinada.', 'Gracias, socio. Con esto me voy al club de la carretera.'])); }

// ---------- Bar Las Vegas (antes Bar Ortiz), enfrente de tu casa, debajo de Hogares ----------
function buildLasVegas() {
  const hd = DOORS_POS.hogares; if (!hd) return;
  let vx = -186 - hd.x, vz = 138 - hd.z; const L = Math.hypot(vx, vz) || 1; vx /= L; vz /= L; // hacia el lado de Hogares
  const p = moveDoor('ortiz', hd.x - vx * 9, hd.z + 13 - vz * 9);
  const d = DOORS.find(dd => dd.id === 'ortiz'); if (d && d.g) { for (const ch of [...d.g.children]) if (ch.isSprite) d.g.remove(ch);
    const sp = textSprite('BAR LAS VEGAS', .85, '#ffe066', 'rgba(150,0,40,.92)'); sp.position.y = 2.7; d.g.add(sp);
    blinkers.push({ m: sp.material, k: 'slot' }); }
  const R = ROOMS.ortiz; if (R) wallSign('LAS VEGAS\nBar · Cañas y tapas', R.ox - 2, IY + 2.55, R.oz - 3.97, 0, 2.2, .8, '#ffe066', '#7a0020');
  const b = chr('barrilete'); if (b && p) { const q = roadPointNear({ x: p.x + 2.5, z: p.z + 1 }); b.x = b.hx = q.x; b.z = b.hz = q.z; b.g.position.set(q.x, hgt(q.x, q.z) + .08, q.z); }
  POI.d_casa = { id: 'd_casa', name: 'Tu casa (debajo de Hogares)', x: hd.x, z: hd.z + 13, kind: 'home', rp: { x: hd.x, z: hd.z + 13 } };
}

// ---------- interiores nuevos: Bar Las Vegas y Hacienda La Coracera ----------
function clearRoomArea(R) { // quita la decoración vieja de una sala (no las personas)
  const x0 = R.ox - R.w / 2 - .5, x1 = R.ox + R.w / 2 + .5, z0 = R.oz - R.d / 2 - .5, z1 = R.oz + R.d / 2 + .5, bb = new THREE.Box3(), c = new THREE.Vector3();
  for (const o of [...scene.children]) {
    if (!(o.isMesh || o.isSprite || o.isPointLight)) continue;
    o.updateMatrixWorld(true);
    if (o.isMesh && o.geometry) { o.geometry.computeBoundingBox(); bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); bb.getCenter(c); } else c.copy(o.position);
    if (c.x > x0 && c.x < x1 && c.z > z0 && c.z < z1 && c.y > IY - 2 && c.y < IY + 5) scene.remove(o);
  }
}
function shellOnly(R, wallC, floorC, ceilC) {
  const G = new GB(), y = IY, ox = R.ox, oz = R.oz, w = R.w, d = R.d;
  G.face([[ox - w / 2, y, oz - d / 2], [ox + w / 2, y, oz - d / 2], [ox + w / 2, y, oz + d / 2], [ox - w / 2, y, oz + d / 2]], col(floorC), 'auto', [ox, y - 5, oz], 1.5);
  G.face([[ox - w / 2, y + 3.4, oz - d / 2], [ox + w / 2, y + 3.4, oz - d / 2], [ox + w / 2, y + 3.4, oz + d / 2], [ox - w / 2, y + 3.4, oz + d / 2]], col(ceilC), null, [ox, y + 20, oz]);
  const wc = col(wallC);
  G.face([[ox - w / 2, y, oz - d / 2], [ox + w / 2, y, oz - d / 2], [ox + w / 2, y + 3.4, oz - d / 2], [ox - w / 2, y + 3.4, oz - d / 2]], wc, null, [ox, y, oz - d]);
  G.face([[ox - w / 2, y, oz + d / 2], [ox + w / 2, y, oz + d / 2], [ox + w / 2, y + 3.4, oz + d / 2], [ox - w / 2, y + 3.4, oz + d / 2]], wc, null, [ox, y, oz + d]);
  G.face([[ox - w / 2, y, oz - d / 2], [ox - w / 2, y, oz + d / 2], [ox - w / 2, y + 3.4, oz + d / 2], [ox - w / 2, y + 3.4, oz - d / 2]], wc, null, [ox - w, y, oz]);
  G.face([[ox + w / 2, y, oz - d / 2], [ox + w / 2, y, oz + d / 2], [ox + w / 2, y + 3.4, oz + d / 2], [ox + w / 2, y + 3.4, oz - d / 2]], wc, null, [ox + w, y, oz]);
  G.face([[ox - .7, y, oz + d / 2 - .03], [ox + .7, y, oz + d / 2 - .03], [ox + .7, y + 2.2, oz + d / 2 - .03], [ox - .7, y + 2.2, oz + d / 2 - .03]], col('#3b2314'), null, [ox, y, oz + d]);
  return G;
}
function neonBar(x, y, z, w, ry, color) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, .07), new THREE.MeshBasicMaterial({ color })); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; }
function buildVegasInterior() {
  const R = ROOMS.ortiz; if (!R) return; clearRoomArea(R);
  for (let i = DOORS.length - 1; i >= 0; i--) if (DOORS[i].room === 'ortiz' && DOORS[i].short !== 'SALIR') DOORS.splice(i, 1);
  const G = shellOnly(R, '#5c0a1e', '#151515', '#120a10'), ox = R.ox, oz = R.oz, y = IY;
  for (let i = 0; i < 11; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) G.box(ox - 5 + i, y + .005, oz - 3.5 + j, .5, .005, .5, 1, 0, col('#7a5a12')); // suelo de damero negro y oro
  G.box(ox, y, oz - 3.95, 5.5, 1.1, .05, 1, 0, col('#2a0610')); // zócalo
  // barra larga con tapa dorada y taburetes rojos
  G.box(ox - 1.5, y, oz - 2.5, 3.6, 1.05, .45, 1, 0, col('#1b1b1b'), col('#d4af37'));
  for (let i = 0; i < 6; i++) { const x = ox - 4.6 + i * 1.25; G.box(x, y, oz - 1.75, .05, .72, .05, 1, 0, col('#999')); G.box(x, y + .72, oz - 1.75, .22, .06, .22, 1, 0, col('#c0001a')); }
  // botellero iluminado detrás de la barra
  shelf(G, ox - 1.5, oz - 3.8, 0, 3.4, 2, .2, 4, ['#2e7d32', '#ffb300', '#c62828', '#e0e0e0', '#6d4c41', '#1565c0'], '#111');
  // tragaperras en la pared este
  const slotMats = [];
  for (let i = 0; i < 4; i++) { const z = oz - 2.6 + i * 1.3; G.box(ox + 5.15, y, z, .32, 1.75, .42, 1, 0, col('#2c2c54'), col('#d4af37'));
    const sm = new THREE.MeshBasicMaterial({ color: 0xffcc00 }); const sc = new THREE.Mesh(new THREE.PlaneGeometry(.5, .45), sm); sc.position.set(ox + 4.82, y + 1.3, z); sc.rotation.y = -Math.PI / 2; scene.add(sc); blinkers.push({ m: sm, k: 'slot' }); slotMats.push(sm); }
  DOORS.push({ room: 'ortiz', x: ox + 4.3, z: oz - .6, r: 1.6, label: 'Jugar a la tragaperras (1 €)', short: 'JUGAR', act: vegasSlot });
  // mesas altas redondas
  for (const [tx, tz] of [[-3.5, 1.2], [-1, 2.4], [1.6, 1.2], [3, 2.8]]) { G.box(ox + tx, y, oz + tz, .06, 1.05, .06, 1, 0, col('#888')); G.box(ox + tx, y + 1.05, oz + tz, .45, .04, .45, 1, 0, col('#111'), col('#d4af37')); }
  // tele con el fútbol y cartel
  const tv = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .9), new THREE.MeshBasicMaterial({ color: 0x2e8b3a })); tv.position.set(ox - 5.45, y + 2.2, oz); tv.rotation.y = Math.PI / 2; scene.add(tv);
  const m = G.mesh(matV); scene.add(m);
  wallSign('LAS VEGAS', ox + 2.8, y + 2.55, oz - 3.97, 0, 2.6, .7, '#ffe066', '#7a0020');
  wallSign('Lo que pasa en Las Vegas…\n…se queda en San Martín', ox + 2.8, y + 1.75, oz - 3.97, 0, 2.4, .55, '#fff', '#111');
  for (const [z, c] of [[-3.96, 0xff2fb4], [3.96, 0x2fe7ff]]) { const n = neonBar(ox, y + 3.15, oz + z, 10.8, z > 0 ? Math.PI : 0, c); blinkers.push({ m: n.material, k: 'slot' }); }
  neonBar(ox - 1.5, y + .15, oz - 2.04, 7.2, 0, 0xff2fb4);
  for (const x of [-3, 0, 3]) glow(ox + x, y + 3.38, oz, 1.2, .2, 0xffd9a0);
}
let vegasJack = 0;
function vegasSlot() {
  if (S.money < 1) return hint('Ni un euro para la máquina. Así no se hace uno rico.', 2.5);
  S.money -= 1; uiSnd('click'); const sym = ['CEREZA', 'LIMÓN', 'CAMPANA', 'ESTRELLA', '7', 'TRÉBOL'], r = [0, 1, 2].map(() => pickM(sym)); let win = 0;
  if (r[0] === r[1] && r[1] === r[2]) win = r[0] === '7' ? 100 : 25; else if (r[0] === r[1] || r[1] === r[2]) win = 2;
  vegasJack++; S.money += win; updMoney(); save(); if (win) uiSnd('cash');
  banner(r.join(' · '), win ? (win >= 25 ? '¡PREMIO! +' + win + ' €' : '+' + win + ' €') : 'Nada. Otra, que ya cae.', 1.6);
}
function buildHaciendaInterior() {
  const R = roomShell('hacienda', 24, 14, 10, '#efe4cf', '#7a4a2a', '#3e2716'), G = R.G, ox = R.ox, oz = R.oz, y = IY;
  for (let i = 0; i < 7; i++) G.box(ox - 6 + i * 2, y + 3.18, oz, .12, .2, 5, 1, 0, col('#4e2f1a')); // vigas de madera
  G.box(ox, y, oz - 4.95, 7, .9, .05, 1, 0, col('#6b3e22')); // zócalo
  // chimenea de piedra
  G.box(ox - 6.7, y, oz - 2, .3, 1.6, 1.3, 1, 0, col('#9e9384'), col('#7d7366')); G.box(ox - 6.45, y + .1, oz - 2, .06, .7, .8, 1, 0, col('#1a1210'));
  // mesas con mantel blanco, velas y copas
  const tabs = [[-3.5, -2.2], [0, -2.2], [3.5, -2.2], [-3.5, 1.4], [0, 1.4], [3.5, 1.4]];
  for (const [tx, tz] of tabs) { const x = ox + tx, z = oz + tz;
    G.box(x, y, z, .7, .76, .55, 1, 0, col('#fafafa'), col('#ffffff'));
    for (const [a, b] of [[0, .85], [0, -.85]]) { G.box(x + a, y, z + b, .22, .46, .22, 1, 0, col('#5a2e14')); G.box(x + a, y + .46, z + b + (b > 0 ? .2 : -.2), .22, .5, .03, 1, 0, col('#5a2e14')); }
    G.box(x, y + .76, z, .03, .16, .03, 1, 0, col('#f5f0dc')); for (const d of [-.25, .25]) G.box(x + d, y + .76, z, .03, .12, .03, 1, 0, col('#d8eef5')); G.box(x + .4, y + .76, z, .045, .3, .045, 1, 0, col('#4a0d1a')); }
  // vinoteca acristalada en la pared del fondo
  shelf(G, ox + 4.5, oz - 4.8, 0, 3.4, 2.4, .25, 6, ['#4a0d1a', '#5d1020', '#2f3b1d', '#3a0812'], '#3e2716');
  // atril del maître junto a la entrada
  G.box(ox + 2.2, y, oz + 3.8, .3, 1.1, .25, 1, 0, col('#3e2716'), col('#5a3a22'));
  finishRoom(R);
  for (const [tx, tz] of tabs) { const l = new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffb347 })); l.position.set(ox + tx, y + .97, oz + tz); scene.add(l); }
  for (const x of [-3.5, 0, 3.5]) { glow(ox + x, y + 3.05, oz - .4, .9, .9, 0xffe2a8); const lamp = new THREE.Mesh(new THREE.CylinderGeometry(.5, .3, .25, 8), new THREE.MeshLambertMaterial({ color: 0xb8860b })); lamp.position.set(ox + x, y + 2.9, oz - .4); scene.add(lamp); } // lámparas de araña
  wallSign('HACIENDA LA CORACERA\nRestaurante · Asador', ox, y + 2.45, oz - 4.97, 0, 3.4, .9, '#f5deb3', '#3e2716');
  // cuadro grande del castillo
  wallSign('', ox - 2.6, y + 2, oz - 4.96, 0, 2, 1.3, '#000', '#6b5a3a'); wallSign('Castillo de la Coracera\n— óleo —', ox - 2.6, y + 2, oz - 4.95, 0, 1.8, 1.1, '#efe4cf', '#4f6b7a');
  const mt = roomNPC('hacienda', ox + 2.2, oz + 3.3, Math.PI, ['#111111', '#e0ac83', '#111111', '#cfcfcf'], 'Maître'); mt.talk = hacienda;
  { const tie = new THREE.Mesh(merge([[BOX, M4(0, 1.32, .128, 0, 0, 0, .1, .12, .012), col('#ffffff')], [BOX, M4(0, 1.38, .136, 0, 0, 0, .09, .04, .01), col('#111')]]), matV); mt.g.add(tie); } // pajarita
  const waiter = roomNPC('hacienda', ox - 1.5, oz - .3, 0, ['#ffffff', '#c68a5e', '#111111', '#2b1d14'], 'Camarero'); waiter.talk = hacienda;
  for (const [tx, tz] of [[-3.5, -1.4], [3.5, -3], [0, 2.2], [3.5, .6], [-3.5, 2.2]]) roomNPC('hacienda', ox + tx, oz + tz, tz > -2.2 && tz < 1.4 ? Math.PI : 0, [pickM(['#1c1f2b', '#4a0d1a', '#2f3b1d', '#efe4cf', '#263238']), pickM(SKINS), pickM(['#1c1f2b', '#111', '#3e2716']), pickM(['#111', '#bbb', '#6d4c41', '#c9a227'])], null);
  ROOM_NAMES.hacienda = 'Hacienda La Coracera';
  const d = DOORS.find(dd => dd.id === 'hacienda'); if (d) d.act = () => enterRoom('hacienda');
}
const SPORT = { lap: null, hoops: [], streak: 0, run: null };
function buildSports2() {
  const F = ball.F; if (!F) return;
  // Cacharra ya no va al campo: de día está en el Parque de la Bola
  const ca = chr('cacharra'); if (ca && POI.bola2) { const p = roadPointNear({ x: POI.bola2.x + 6, z: POI.bola2.z + 4 }); ca.x = ca.hx = p.x; ca.z = ca.hz = p.z; ca.g.position.set(p.x, hgt(p.x, p.z) + .08, p.z); ca.lines = CACH_DAY; ca.extra2 = () => cachTalk(); }
  if (typeof cachDay !== 'undefined' && cachDay && ca) { cachDay.x = ca.x; cachDay.z = ca.z; cachDay.lines = CACH_DAY; }
  const base = { x: F.x - F.hw - 4, z: F.z + F.hd + 2 };
  mkChar({ id: 'mesut', name: 'Mesut', x: F.x - 6, z: F.z + F.hd + 3.5, look: ['#0b6e3a', '#c68a5e', '#111', '#111'], opt: { cap: '#ffffff' },
    lines: ['Soy Mesut, entrenador de El Valde. Aquí se viene a sudar.', '¡Esa defensa, coño! Perdón, me sale solo.', 'El domingo jugamos en casa. Ven a animar.'],
    extra: () => S.quests.gol === 1 ? [['¡Ya he metido el gol!', () => { if (!S.goals) return dlgText('Mesut', '¿Gol? Yo no lo he visto. ¡Otra vez!'); S.quests.gol = 2; S.money += 50; updMoney(); save(); dlgText('Mesut', '¡Golazo! Toma 50 €. Tú tienes madera.'); }]] : S.quests.gol ? [] : [['Prueba de tiro', () => { S.quests.gol = 1; S.goals = 0; save(); dlgText('Mesut', 'El balón está en el centro. Llévalo a la portería y chuta con PEGAR. Mete uno y hablamos.'); }]] });
  mkChar({ id: 'gusa', name: 'Gusa', x: F.x + 6, z: F.z + F.hd + 3.5, look: ['#ffffff', '#e0ac83', '#0b6e3a', '#2b1d14'],
    lines: ['Gusa, segundo entrenador de El Valde. Y el que lleva los balones.', 'En El Valde no hay estrellas, hay equipo.', 'Si quieres fichar, demuéstramelo en el campo.'],
    extra: () => S.valde ? [['¿Qué tal el equipo?', () => dlgText('Gusa', 'Contigo en la plantilla, esto es otra cosa. ¡Aúpa Valde!')]] : [['Quiero fichar por El Valde', () => { if ((S.goals || 0) >= 3) { S.valde = true; S.fame = (S.fame || 0) + 30; save(); banner('¡FICHADO POR EL VALDE!', 'Ya eres del equipo del pueblo', 3); dlgText('Gusa', '¡Bienvenido a El Valde, crack!'); } else dlgText('Gusa', 'Mete 3 goles en el campo y te ficho. Llevas ' + (S.goals || 0) + '.'); }]] });
  // cartel del equipo
  const sp = textSprite('EL VALDE · C.D. San Martín', 1.2, '#fff', 'rgba(11,110,58,.92)'); sp.position.set(F.x, hgt(F.x, F.z - F.hd - 4) + 6, F.z - F.hd - 4); scene.add(sp);
  // canasta de baloncesto y pista de pádel al norte del campo
  const bz = F.z - F.hd - 22, bx = F.x - 20, G = new GB();
  G.box(bx, hgt(bx, bz) + .05, bz, 7.5, .03, 14, 1, 0, col('#b5543a'));
  for (const s of [-1, 1]) { const hz = bz + s * 12.6; G.box(bx, hgt(bx, hz), hz + s * .6, .08, 3.05, .08, 1, 0, col('#555')); G.box(bx, hgt(bx, hz) + 3.05, hz, .9, .6, .03, 1, 0, col('#fff')); SPORT.hoops.push({ x: bx, z: hz - s * .3, y: hgt(bx, hz) + 3.05 }); }
  const px = F.x + 20, pz = F.z - F.hd - 18; G.box(px, hgt(px, pz) + .05, pz, 5, .03, 10, 1, 0, col('#1565c0'));
  for (const s of [-1, 1]) { G.box(px + s * 5, hgt(px, pz), pz, .05, 2.5, 10, 1, 0, col('#9ecbe8')); G.box(px, hgt(px, pz + s * 10), pz + s * 10, 5, 3, .05, 1, 0, col('#9ecbe8')); }
  G.box(px, hgt(px, pz), pz, 5, .9, .02, 1, 0, col('#eee'));
  addMesh(G, matV);
  for (const h of SPORT.hoops) DOORS.push({ x: h.x, z: h.z + (h.z > bz ? -4 : 4), r: 4.5, label: 'Tirar a canasta', short: 'TIRAR', act: () => hoopShot(h) });
  DOORS.push({ x: px, z: pz + 10.5, r: 2.5, label: 'Echar un pádel con Gusa', short: 'PÁDEL', act: padel });
  DOORS.push({ x: F.x - F.hw - 2, z: F.z, r: 2.5, label: 'Carrera: una vuelta al campo', short: 'CORRER', act: startLap });
  const lbl = (t, x, z) => { const s = textSprite(t, .6, '#fff', 'rgba(0,0,0,.6)'); s.position.set(x, hgt(x, z) + 4.2, z); scene.add(s); };
  lbl('Baloncesto', bx, bz); lbl('Pádel', px, pz); lbl('Salida de la carrera', F.x - F.hw - 2, F.z);
  // jugadores de El Valde entrenando por la tarde
  SPORT.players = []; for (let i = 0; i < 10; i++) { const g = personMesh(i < 9 ? '#0b6e3a' : '#ffeb3b', pickM(SKINS), '#ffffff', pickM(['#111', '#2b1d14', '#5a3a22'])); g.visible = false; SPORT.players.push({ g, ph: i / 10 * 6.283 }); }
}
function hoopShot(h) {
  const d = Math.hypot(player.x - h.x, player.z - h.z), p = clamp(.9 - d * .09, .15, .85) * (fxS.str > 1 ? .9 : 1) * ((fxS.wob || 0) > .3 ? .6 : 1);
  if (Math.random() < p) { SPORT.streak++; hint('¡Canasta! Racha: ' + SPORT.streak + (d > 6.7 ? ' · ¡TRIPLE!' : ''), 1.6); uiSnd('pickup'); if (SPORT.streak === 5) { S.money += 30; updMoney(); S.sta = Math.min(100, (S.sta || 0) + 2); save(); banner('¡5 SEGUIDAS!', '+30 € y más aguante', 2.5); SPORT.streak = 0; } }
  else { SPORT.streak = 0; hint(pickM(['¡Al aro!', 'Ni rozó la red', 'Tablero y fuera']), 1.4); }
}
function padel() {
  const win = Math.random() < .35 + (S.sta || 0) / 250; S.sta = Math.min(100, (S.sta || 0) + 1);
  openDlg({ name: 'Gusa', text: win ? '¡6-4, 6-3! Me has machacado. Toma, 20 € de la apuesta.' : '6-2, 6-1. El pádel es lo mío, chaval. Vuelve cuando entrenes.', opts: [['Otra', () => { closeDlg(); padel(); }], ['Vale', closeDlg]] });
  if (win) { S.money += 20; updMoney(); } save();
}
function startLap() {
  const F = ball.F; SPORT.lap = { t: 0, pts: [[F.x - F.hw - 2, F.z - F.hd - 2], [F.x + F.hw + 2, F.z - F.hd - 2], [F.x + F.hw + 2, F.z + F.hd + 2], [F.x - F.hw - 2, F.z + F.hd + 2], [F.x - F.hw - 2, F.z]], i: 0 };
  banner('¡A CORRER!', 'Vuelta al campo en menos de 45 s', 2); uiSnd('notif');
}
function updSports(dt) {
  const L = SPORT.lap;
  if (L) { L.t += dt; const [x, z] = L.pts[L.i]; if (Math.hypot(player.x - x, player.z - z) < 5) { L.i++; uiSnd('click'); if (L.i >= L.pts.length) { const ok = L.t < 45; banner(ok ? '¡RÉCORD!' : 'DEMASIADO LENTO', Math.round(L.t) + ' s', 2.5); if (ok) { S.money += 40; S.sta = Math.min(100, (S.sta || 0) + 3); updMoney(); save(); } SPORT.lap = null; } }
    else if (!S.mission) $('mis').innerHTML = `<div class="st">Carrera</div><div class="o">${Math.round(L.t)} s · punto ${L.i + 1}/${L.pts.length}</div>`;
    if (L && (L.t > 90 || player.car)) { hint('Carrera abandonada', 2); SPORT.lap = null; } }
  // entreno de El Valde de 17 a 20 h
  if (SPORT.players && ball.F) { const h = gHour(), on = h >= 17 && h < 20 && !S.inside, F = ball.F, T = performance.now() / 1000;
    for (const p of SPORT.players) { p.g.visible = on; if (!on) continue; const a = p.ph + T * .25, x = F.x + Math.cos(a) * (F.hw - 4), z = F.z + Math.sin(a) * (F.hd - 4); p.g.position.set(x, hgt(x, z) + .08, z); p.g.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a)); animWalk(p.g, T * 9 + p.ph * 3, .9, 0); } }
}

// ---------- suelo y calles más realistas ----------
function betterTextures() {
  const an = Math.min(renderer.capabilities.getMaxAnisotropy(), TOUCH ? 4 : 8);
  const redraw = (tex, w, fn) => { const cv = document.createElement('canvas'); cv.width = cv.height = w; const g = cv.getContext('2d'); fn(g, w); tex.image = cv; tex.anisotropy = an; tex.needsUpdate = true; };
  const spots = (g, w, n, cols, r0, r1) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(Math.random() * cols.length)]; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * w, mr(r0, r1), mr(r0, r1) * .7, Math.random() * 3, 0, 7); g.fill(); } };
  redraw(groundTex, 512, (g, w) => { g.fillStyle = '#a3945f'; g.fillRect(0, 0, w, w);
    spots(g, w, 260, ['rgba(120,110,60,.25)', 'rgba(150,140,80,.22)', 'rgba(190,170,120,.25)', 'rgba(95,110,50,.22)'], 6, 30);
    for (let i = 0; i < 2600; i++) { const x = Math.random() * w, y = Math.random() * w; g.strokeStyle = Math.random() < .5 ? 'rgba(80,95,40,.45)' : 'rgba(160,150,90,.4)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + mr(-2, 2), y - mr(2, 6)); g.stroke(); }
    for (let i = 0; i < 900; i++) { const v = mr(120, 200) | 0; g.fillStyle = `rgba(${v},${v - 8},${v - 25},.55)`; g.fillRect(Math.random() * w, Math.random() * w, mr(1, 3), mr(1, 3)); } });
  redraw(asphaltTex, 512, (g, w) => { g.fillStyle = '#4f5054'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 26000; i++) { const v = mr(40, 120) | 0; g.fillStyle = `rgba(${v},${v},${v + 4},.35)`; g.fillRect(Math.random() * w, Math.random() * w, 1.5, 1.5); }
    spots(g, w, 18, ['rgba(30,30,32,.25)', 'rgba(90,90,95,.18)'], 20, 70); spots(g, w, 6, ['rgba(10,10,10,.22)'], 6, 16); // parches y manchas de aceite
    for (let i = 0; i < 10; i++) { g.strokeStyle = 'rgba(15,15,15,.45)'; g.lineWidth = mr(.8, 2); g.beginPath(); let x = Math.random() * w, y = Math.random() * w; g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += mr(-28, 28); y += mr(-28, 28); g.lineTo(x, y); } g.stroke(); } });
  redraw(walkTex, 256, (g, w) => { const s = 32; for (let y = 0; y < w; y += s) for (let x = 0; x < w; x += s) { const v = mr(-14, 14); g.fillStyle = `rgb(${186 + v},${180 + v},${168 + v})`; g.fillRect(x, y, s, s); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(90,85,75,${Math.random() * .25})`; g.fillRect(x + Math.random() * s, y + Math.random() * s, 1.5, 1.5); } }
    g.strokeStyle = 'rgba(70,65,55,.55)'; g.lineWidth = 2; for (let i = 0; i <= w; i += s) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, w); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } spots(g, w, 8, ['rgba(60,55,45,.12)'], 10, 30); });
  for (const t of [settsTex, stoneTex, grassTex]) { t.anisotropy = an; t.needsUpdate = true; }
}

// ---------- guardado en la nube (tu cuenta de Claude) ----------
let CLOUD = null, cloudT = 0, cloudDirty = false, cloudBusy = false;
function applySave(sv) {
  S.money = sv.money || 0; S.done = sv.done || {}; if (sv.hq !== undefined) S.hq = sv.hq;
  for (const k of ['inv', 'weap', 'ammo', 'eq', 'str', 'sta', 'fame', 'quests', 'known', 'hair', 'chap', 'gang', 'props', 'cars', 'biz', 'name', 'job', 'jobLv', 'jobSt', 'endings', 'friends', 'ctl', 'shirt', 'pant', 'dayN', 'drive', 'stash', 'party', 'valde', 'petTrophy', 'samuInv', 'bets', 'okupa', 'okupaDay']) if (sv[k] !== undefined) S[k] = sv[k];
  try { localStorage.setItem('valdeiglesias', JSON.stringify(sv)); } catch (e) { }
  updMoney(); updWeapHUD(); if (typeof updMarkers === 'function') updMarkers();
}
async function cloudInit() {
  try {
    if (!window.claude || !window.claude.use) return; const db = await window.claude.use('db'), user = await window.claude.use('user'); if (!db || !user) return;
    const id = await user.id(); if (!id) return; const ref = db.doc('data/users/' + id + '/valdeiglesias');
    const snap = await ref.get(); let local = {}; try { local = JSON.parse(localStorage.getItem('valdeiglesias') || '{}'); } catch (e) { }
    if (snap.exists) { const c = snap.data(); if ((c.ts || 0) > (local.ts || 0) && c.json) { applySave(JSON.parse(c.json)); hint('Partida recuperada de la nube', 3); } }
    CLOUD = ref; cloudDirty = true;
  } catch (e) { }
}
async function cloudPush() {
  if (!CLOUD || cloudBusy) return; cloudBusy = true; cloudDirty = false;
  try { const sv = localStorage.getItem('valdeiglesias'); if (sv) await CLOUD.set({ ts: JSON.parse(sv).ts || Date.now(), json: sv }); } catch (e) { cloudDirty = true; }
  cloudBusy = false;
}
function hookSave() {
  const oSave = save; save = () => { oSave(); try { const sv = JSON.parse(localStorage.getItem('valdeiglesias') || '{}'); sv.ts = Date.now(); sv.valde = S.valde; sv.petTrophy = S.petTrophy; sv.samuInv = S.samuInv; sv.bets = S.bets; sv.okupa = S.okupa; sv.okupaDay = S.okupaDay; localStorage.setItem('valdeiglesias', JSON.stringify(sv)); } catch (e) { } cloudDirty = true; };
  addEventListener('visibilitychange', () => { if (document.hidden) { save(); cloudPush(); } });
  cloudInit();
}
// copia de seguridad a mano (para quien no tenga la nube)
function exportSave() { save(); const s = localStorage.getItem('valdeiglesias') || '{}'; const code = btoa(unescape(encodeURIComponent(s))); prompt('Copia este código y guárdalo. Con «Cargar partida» la recuperas:', code); }
function importSave() { const code = prompt('Pega aquí tu código de partida:'); if (!code) return; try { applySave(JSON.parse(decodeURIComponent(escape(atob(code.trim()))))); save(); hint('Partida cargada', 2.5); } catch (e) { hint('Ese código no vale', 2.5); } }

// ---------- arranque y bucle ----------
function buildBlock17() {
  hookCombat(); hookExplosions(); hookDeath(); wireInv17(); buildRealPlaces(); buildDealerHouses(); buildIgli(); buildLasVegas(); buildVegasInterior(); buildHaciendaInterior(); buildQuevedo(); buildSports2(); betterTextures(); hookSave();
  wrapDoorHours();
  if (window.__game) Object.assign(window.__game, { exitRoom: () => exitRoom(), openWheel, damageCar, quevedoToday, applySave, exportSave, SPORT, get CLOUD() { return CLOUD; } });
}
function updBlock17(dt) {
  updCombat(dt); updDeath(dt); biggerBikes(); updSports(dt);
  cloudT -= dt; if (cloudT <= 0) { cloudT = 20; if (cloudDirty) cloudPush(); }
}

// ---------- bloque 18: pausa, menú de pausa y resolución automática ----------
let pauseOn = false, lockedOnce = false;
// el juego se para con el menú, el mapa, las misiones, el inventario o la pantalla de pausa
function isPaused() { const c = document.body.classList; return pauseOn || c.contains('menuopen') || $('ovMis').classList.contains('on') || $('ovInv').classList.contains('on') || $('ovMap').classList.contains('on') || $('wheel').classList.contains('on') || $('ovSave').classList.contains('on') || $('ovAcc').classList.contains('on'); }
function canPause() { return running && !uiOpen() && !$('wheel').classList.contains('on') && !$('ovSave').classList.contains('on') && !$('ovAcc').classList.contains('on') && $('start').style.display === 'none' && !document.body.classList.contains('dying'); }
function openPause() {
  if (!canPause()) return;
  pauseOn = true; $('pKeys').innerHTML = keysHelpHTML(); $('ovPause').classList.add('on');
  if (AC && master) master.gain.setTargetAtTime(S.snd ? .18 : 0, AC.currentTime, .1);
}
function closePause(relock) {
  if (!pauseOn) return; pauseOn = false; $('ovPause').classList.remove('on');
  if (AC && master) master.gain.setTargetAtTime(S.snd ? .6 : 0, AC.currentTime, .1);
  if (relock && !TOUCH) lockMouse();
}
function lockMouse() { const fail = () => hint('Haz clic en el juego para volver a mirar con el ratón', 2.5); try { const r = canvas.requestPointerLock(); r && r.catch && r.catch(fail); } catch (e) { fail(); } }
// al cerrar una ventana con el ratón, vuelve a capturarlo para seguir jugando sin otro clic
function relockSoon() { if (TOUCH || !running) return; setTimeout(() => { if (!uiOpen() && !isPaused() && document.pointerLockElement !== canvas) { lockMouse(); } }, 0); }
function buildBlock18() {
  wireSaveBox();
  $('pResume').onclick = () => closePause(true);
  $('ovPause').addEventListener('click', e => { if (e.target.id === 'ovPause') closePause(true); });
  const STAY = { mCam: 'Cámara', mSnd: 0, mGfx: 0 }; // estos se cambian sin salir de la pausa
  const syncPB = () => { for (const b of document.querySelectorAll('#ovPause [data-go]')) if (b.dataset.go in STAY) { const t = $(b.dataset.go); b.textContent = b.dataset.go === 'mCam' ? 'Cámara ' + (S.cam + 1) + '/3' : t ? t.firstChild.textContent : b.textContent; } };
  for (const b of document.querySelectorAll('#ovPause [data-go]')) b.onclick = () => { const id = b.dataset.go, t = $(id); if (!(id in STAY)) closePause(false); if (t) t.click(); document.body.classList.remove('menuopen'); syncPB(); };
  const oOpen = openPause; openPause = () => { oOpen(); syncPB(); };
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === canvas) { closePause(false); if (!lockedOnce) { lockedOnce = true; hint('Esc: pausa y menú', 3); } return; }
    setTimeout(() => { if (document.pointerLockElement !== canvas && canPause()) openPause(); }, 60);
  });
  addEventListener('keydown', e => { if (e.code === 'Escape' && pauseOn) { e.preventDefault(); closePause(true); } else if (pauseOn && ['KeyP', 'KeyM', 'KeyJ', 'KeyI'].includes(e.code)) closePause(false); });
  $('shopL').addEventListener('click', e => { if (e.target.closest('[data-buy]')) setTimeout(markShop, 0); });
  for (const id of ['invClose', 'mClose', 'mapClose', 'shopClose']) { const b = $(id); if (b) b.addEventListener('click', relockSoon); }
  // en el móvil, si sales de la app el juego te espera con el menú abierto
  addEventListener('visibilitychange', () => { if (document.hidden && TOUCH && canPause()) document.body.classList.add('menuopen'); });
  window.__game && Object.assign(window.__game, { renderer, openPause, closePause, isPaused, get resScale() { return resScale; } });
}
// guardar y cargar con código, en una ventana propia (el prompt() del navegador es incómodo en el móvil)
function openSaveBox(load) {
  if (document.pointerLockElement) document.exitPointerLock();
  const o = $('ovSave'), t = $('svCode'); o.classList.toggle('load', load); $('svM').textContent = ''; $('svM').className = '';
  if (load) { $('svT').textContent = 'Cargar partida'; $('svP').textContent = 'Pega aquí el código que guardaste. Se cambiará la partida de este navegador por la del código.'; t.value = ''; t.readOnly = false; t.placeholder = 'Pega el código aquí'; }
  else { save(); const sv = localStorage.getItem('valdeiglesias') || '{}'; $('svT').textContent = 'Guardar partida'; $('svP').textContent = 'Copia este código y guárdalo (en notas, WhatsApp…). Con «Cargar partida» recuperas la partida en cualquier móvil u ordenador.'; t.value = btoa(unescape(encodeURIComponent(sv))); t.readOnly = true; }
  o.classList.add('on'); if (load) setTimeout(() => t.focus(), 50); else t.select();
}
function wireSaveBox() {
  const t = $('svCode'), m = $('svM');
  $('svClose').onclick = () => { $('ovSave').classList.remove('on'); relockSoon(); };
  $('ovSave').addEventListener('click', e => { if (e.target.id === 'ovSave') $('ovSave').classList.remove('on'); });
  $('svCopy').onclick = async () => {
    t.select(); let ok = false;
    try { await navigator.clipboard.writeText(t.value); ok = true; } catch (e) { try { ok = document.execCommand('copy'); } catch (e2) { } }
    m.className = ok ? '' : 'bad'; m.textContent = ok ? 'Código copiado ✓' : 'No se pudo copiar solo: mantén pulsado el código y cópialo a mano.';
  };
  $('svLoad').onclick = () => {
    const code = t.value.trim(); if (!code) { m.className = 'bad'; m.textContent = 'Primero pega el código.'; return; }
    try { applySave(JSON.parse(decodeURIComponent(escape(atob(code))))); save(); $('ovSave').classList.remove('on'); hint('Partida cargada', 2.5); }
    catch (e) { m.className = 'bad'; m.textContent = 'Ese código no vale. Comprueba que lo has pegado entero.'; }
  };
  addEventListener('keydown', e => { if (e.code === 'Escape' && $('ovSave').classList.contains('on')) $('ovSave').classList.remove('on'); });
}
// tiendas: se ve qué puedes pagar y cuántos tienes ya
function markShop() {
  for (const b of document.querySelectorAll('#shopL [data-buy]')) {
    const id = b.dataset.buy, it = ITEMS[id], li = b.closest('li'); if (!it || !li) continue;
    const poor = S.money < it.p; li.classList.toggle('poor', poor); b.textContent = poor ? 'Sin dinero' : 'Comprar';
    let o = li.querySelector('.own'); if (!o) { o = document.createElement('small'); o.className = 'own'; b.before(o); }
    const n = id === 'municion' ? S.ammo : S.inv[id] || 0; o.textContent = n ? (id === 'municion' ? n + ' balas' : 'Tienes ' + n) : '';
  }
}
{ const oShop = openShop; openShop = id => { oShop(id); markShop(); }; }
// resolución automática: si el móvil no llega a ~40 fps baja un poco la resolución, y la sube si va sobrado
let resScale = 1, resAcc = 0, resN = 0, resT = 0;
function basePR() { return Math.min(devicePixelRatio, S.hq ? (TOUCH ? 1.5 : 1.75) : 1); }
function applyRes() { renderer.setPixelRatio(Math.max(Math.min(.75, basePR()), basePR() * resScale)); resize(); }
function autoRes(ms) {
  if (!running || isPaused() || uiOpen() || document.hidden || ms > 250) { resAcc = resN = resT = 0; return; }
  resAcc += ms; resN++; resT += ms; if (resT < 3000) return;
  const avg = resAcc / resN; resAcc = resN = resT = 0; let ns = resScale;
  if (avg > 25) ns = Math.max(.6, resScale - .1); else if (avg < 17.5 && resScale < 1) ns = Math.min(1, resScale + .1);
  if (ns !== resScale) { resScale = ns; applyRes(); }
}
{ const oAQ = applyQuality; applyQuality = () => { oAQ(); resScale = 1; applyRes(); }; }

// ---------- bloque 19: app instalable (PWA), iPhone y guardado persistente ----------
const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const STANDALONE = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;
if (STANDALONE) document.body.classList.add('app');
// el service worker guarda el juego para que cargue rápido y se abra sin conexión
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => { }); });
// pedir que el navegador no borre la partida guardada (Safari la borra tras 7 días sin jugar si no está instalada)
try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => { }); } catch (e) { }
let installEvt = null;
function showInstall(html, btn) {
  const box = $('install'); if (!box || STANDALONE || localStorage.getItem('vw_noinstall')) return;
  box.innerHTML = '<span>' + html + '</span>'; if (btn) { const b = document.createElement('button'); b.className = 'ib'; b.textContent = btn.t; b.onclick = btn.f; box.append(b); }
  const x = document.createElement('button'); x.className = 'ix'; x.setAttribute('aria-label', 'No mostrar más'); x.textContent = '✕'; x.onclick = () => { box.classList.remove('on'); try { localStorage.setItem('vw_noinstall', '1'); } catch (e) { } }; box.append(x);
  box.classList.add('on');
}
// Android y ordenador (Chrome, Edge): botón «Instalar»
addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); installEvt = e;
  showInstall('<b>Instálalo como app</b>: pantalla completa y carga más rápido.', { t: 'Instalar', f: async () => { const ev = installEvt; installEvt = null; if (!ev) return; ev.prompt(); try { await ev.userChoice; } catch (er) { } $('install').classList.remove('on'); } });
});
addEventListener('appinstalled', () => { const b = $('install'); if (b) b.classList.remove('on'); });
// iPhone y iPad: Safari no tiene botón de instalar, hay que hacerlo desde Compartir
if (IOS && !STANDALONE) showInstall('<b>Juega a pantalla completa:</b> pulsa <b>Compartir</b> ' + ico('share') + ' y luego <b>«Añadir a pantalla de inicio»</b>. Así tampoco se borra tu partida.');
// en iPhone el sonido se corta al salir de la app o con una llamada: vuelve con el siguiente toque
{
  const wake = () => { try { if (AC && AC.state !== 'running') AC.resume().catch(() => { }); } catch (e) { } };
  addEventListener('pointerdown', wake, true); addEventListener('touchend', wake, true); addEventListener('keydown', wake, true);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
}

// ---------- bloque 20: cuenta y partida en la nube (Firebase, plan gratuito) ----------
// Se habla directamente con la API de Firebase (sin librerías). Usuario + contraseña, sin correo:
// el usuario se convierte en un correo interno que nadie recibe. Cada jugador solo puede leer y
// escribir su propio documento (reglas en nube/firestore.rules).
const FB = { key: 'AIzaSyCHQ5uo2qTNKhIoUYRMSllrrD5hVrNvors', project: 'valdeiglesias-wanted', mail: '@jugadores.valdeiglesias-wanted.firebaseapp.com' };
const ACC = { user: '', uid: '', rt: '', tok: '', exp: 0, last: 0 };
try { Object.assign(ACC, JSON.parse(localStorage.getItem('vw_acc') || '{}')); } catch (e) { }
const accSaveLocal = () => { try { localStorage.setItem('vw_acc', JSON.stringify({ user: ACC.user, uid: ACC.uid, rt: ACC.rt })); } catch (e) { } };
const accUserOk = u => /^[a-z0-9_]{3,20}$/.test(u);
const accNorm = u => String(u || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ñ/g, 'n').replace(/[\s.\-]+/g, '_');
const ACC_ERR = { EMAIL_EXISTS: 'Ese usuario ya existe. Elige otro o entra con él.', INVALID_LOGIN_CREDENTIALS: 'Usuario o contraseña incorrectos.', INVALID_PASSWORD: 'Usuario o contraseña incorrectos.', EMAIL_NOT_FOUND: 'Usuario o contraseña incorrectos.', USER_DISABLED: 'Esta cuenta está desactivada.', TOO_MANY_ATTEMPTS_TRY_LATER: 'Demasiados intentos. Espera un rato y prueba otra vez.', WEAK_PASSWORD: 'La contraseña debe tener al menos 6 caracteres.', TOKEN_EXPIRED: 'La sesión ha caducado: vuelve a entrar.', INVALID_REFRESH_TOKEN: 'La sesión ha caducado: vuelve a entrar.' };
class AccError extends Error { }
async function accPost(url, body, form) {
  if (ONL_EMU) url = url.replace('https://', 'http://127.0.0.1:9099/'); // pruebas con el emulador (bloque 31)
  let r; try { r = await fetch(url, { method: 'POST', headers: { 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json' }, body: form ? new URLSearchParams(body) : JSON.stringify(body) }); }
  catch (e) { throw new AccError('Sin conexión. Prueba otra vez cuando tengas internet.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const code = String((j.error && j.error.message) || '').split(' ')[0].split(':')[0]; throw new AccError(ACC_ERR[code] || 'No se pudo conectar con la nube (' + (code || r.status) + ').'); }
  return j;
}
async function accAuth(mode, user, pass) {
  const j = await accPost(`https://identitytoolkit.googleapis.com/v1/accounts:${mode === 'up' ? 'signUp' : 'signInWithPassword'}?key=${FB.key}`, { email: user + FB.mail, password: pass, returnSecureToken: true });
  Object.assign(ACC, { user, uid: j.localId, rt: j.refreshToken, tok: j.idToken, exp: Date.now() + (+j.expiresIn - 60) * 1000 }); accSaveLocal();
}
async function accToken() {
  if (ACC.tok && Date.now() < ACC.exp) return ACC.tok;
  if (!ACC.rt) throw new AccError('No has entrado en tu cuenta.');
  try { const j = await accPost(`https://securetoken.googleapis.com/v1/token?key=${FB.key}`, { grant_type: 'refresh_token', refresh_token: ACC.rt }, true); ACC.tok = j.id_token; ACC.rt = j.refresh_token; ACC.uid = j.user_id; ACC.exp = Date.now() + (+j.expires_in - 60) * 1000; accSaveLocal(); return ACC.tok; }
  catch (e) { if (/caducado/.test(e.message)) accLogout(true); throw e; }
}
const docURL = () => `https://firestore.googleapis.com/v1/projects/${FB.project}/databases/(default)/documents/partidas/${ACC.uid}`;
async function cloudGetDoc() {
  const t = await accToken(); let r;
  try { r = await fetch(docURL(), { headers: { Authorization: 'Bearer ' + t } }); } catch (e) { throw new AccError('Sin conexión.'); }
  if (r.status === 404) return null; if (!r.ok) throw new AccError('No se pudo leer la partida de la nube (' + r.status + ').');
  const f = (await r.json()).fields || {}; return { json: f.json ? f.json.stringValue : '', ts: f.ts ? +f.ts.integerValue : 0 };
}
async function cloudSetDoc(o) {
  const t = await accToken(); let r;
  try { r = await fetch(docURL(), { method: 'PATCH', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: { json: { stringValue: o.json }, ts: { integerValue: String(Math.round(o.ts || Date.now())) }, name: { stringValue: ACC.user } } }) }); }
  catch (e) { throw new AccError('Sin conexión.'); }
  if (!r.ok) throw new AccError('No se pudo guardar en la nube (' + r.status + ').');
  ACC.last = Date.now(); accRender();
}
// mismo formato que usa cloudPush(): get() → { exists, data() } y set({ ts, json })
const CLOUD_FB = { async get() { const d = await cloudGetDoc(); return { exists: !!d, data: () => d }; }, set: o => cloudSetDoc(o) };
const localSave = () => { try { return JSON.parse(localStorage.getItem('valdeiglesias') || 'null'); } catch (e) { return null; } };
// fecha de la partida de este dispositivo ANTES de arrancar (el juego guarda nada más empezar y la pondría al día)
const LOCAL_TS0 = (localSave() || {}).ts || 0;
const saveEmpty = sv => !sv || (!(sv.money > 0) && !sv.chap && !Object.keys(sv.done || {}).length && !Object.keys(sv.quests || {}).length);
function saveSummary(sv, title) {
  const d = sv && sv.ts ? new Date(sv.ts).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'sin fecha';
  const n = Object.keys((sv && sv.done) || {}).length;
  return `<b>${title}</b>${(sv && sv.money || 0).toLocaleString('es-ES')} €<br>Capítulo ${(sv && sv.chap) || 0} · ${n} misiones<br><small>Guardada: ${d}</small>`;
}
// cargar la partida de la nube: se guarda en este dispositivo y se recarga el juego para empezar limpio
let accReloading = false;
function takeCloud(json) {
  if (accReloading) return;
  // red de seguridad: nunca más de una recarga por la nube cada 30 s
  try { const t = +sessionStorage.getItem('vwCloudReload') || 0; if (Date.now() - t < 30000) return; sessionStorage.setItem('vwCloudReload', Date.now()); } catch (e) { }
  accReloading = true; CLOUD = null; cloudDirty = false;
  try { const sv = JSON.parse(json); sv.ts = Date.now(); localStorage.setItem('valdeiglesias', JSON.stringify(sv)); } catch (e) { try { localStorage.setItem('valdeiglesias', json); } catch (e2) { } }
  // mientras se recarga, que nada vuelva a escribir la partida vieja encima (el juego guarda al cerrarse)
  try { const set0 = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'valdeiglesias') return; return set0.call(this, k, v); }; } catch (e) { } if (running) { $('fade').classList.add('on'); hint('Cargando tu partida de la nube…', 3); } else $('load').textContent = 'Cargando tu partida de la nube…'; setTimeout(() => location.reload(), 600); }
// después de entrar: decidir qué partida vale
async function accSync(ask) {
  const cloud = await cloudGetDoc(), local = localSave();
  CLOUD = CLOUD_FB;
  if (!cloud || !cloud.json) { cloudDirty = true; await cloudPush(); accMsg('Partida subida a la nube ✓'); return; }
  let csv = null; try { csv = JSON.parse(cloud.json); } catch (e) { }
  const lj = localStorage.getItem('valdeiglesias') || '';
  if (lj === cloud.json || !csv) { accMsg('Todo al día ✓'); return; }
  accMsg('');
  // si la de la nube también está vacía no hay nada que traer: recargar aquí metía la página en un bucle sin fin
  if (saveEmpty(csv)) { cloudDirty = !saveEmpty(local); accMsg('Todo al día ✓'); return; }
  if (saveEmpty(local)) return takeCloud(cloud.json);
  if (!ask) { if ((cloud.ts || 0) > LOCAL_TS0) return takeCloud(cloud.json); cloudDirty = true; return; }
  // dos partidas distintas: que elija el jugador
  $('accPickC').innerHTML = saveSummary(Object.assign({ ts: cloud.ts }, csv), 'La de la nube');
  $('accPickL').innerHTML = saveSummary(local, 'La de este dispositivo');
  $('ovAcc').classList.add('pick');
  $('accPickC').onclick = () => { $('ovAcc').classList.remove('pick'); takeCloud(cloud.json); };
  $('accPickL').onclick = async () => { $('ovAcc').classList.remove('pick'); cloudDirty = true; try { await cloudPush(); accMsg('Subida la partida de este dispositivo ✓'); } catch (e) { accMsg(e.message, true); } };
}
function accLogout(expired) {
  Object.assign(ACC, { user: '', uid: '', rt: '', tok: '', exp: 0, last: 0 }); try { localStorage.removeItem('vw_acc'); } catch (e) { }
  if (CLOUD === CLOUD_FB) CLOUD = null; accRender(); if (expired) hint('Tu sesión de la nube ha caducado: vuelve a entrar', 3);
}
function accMsg(t, bad) { const m = $('accM'); if (!m) return; m.textContent = t || ''; m.className = bad ? 'bad' : ''; }
function accRender() {
  const on = !!ACC.rt, o = $('ovAcc'); if (!o) return;
  o.classList.toggle('logged', on); $('accName').textContent = ACC.user;
  $('accSync').textContent = ACC.last ? 'Último guardado en la nube: ' + new Date(ACC.last).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : '';
  const bar = $('accBar'); bar.innerHTML = ''; bar.classList.add('on');
  const s = document.createElement('span'), b = document.createElement('button');
  if (on) { s.innerHTML = ico('cloud') + ' Partida en la nube: <b></b>'; s.querySelector('b').textContent = ACC.user; b.textContent = 'Cuenta'; }
  else { s.textContent = 'Guarda tu partida en la nube y juega en el móvil y el PC'; b.textContent = 'Entrar / crear cuenta'; }
  b.onclick = () => openAcc(); bar.append(s, b);
  $('mAcc').textContent = on ? 'Cuenta: ' + ACC.user : 'Cuenta (nube)';
}
function openAcc() { if (document.pointerLockElement) document.exitPointerLock(); accMsg(''); $('ovAcc').classList.remove('pick'); accRender(); $('ovAcc').classList.add('on'); if (!ACC.rt) setTimeout(() => $('accU').focus(), 60); }
function wireAcc() {
  let mode = 'in';
  const setMode = m => { mode = m; document.querySelectorAll('[data-acc]').forEach(b => b.classList.toggle('on', b.dataset.acc === m)); $('ovAcc').classList.toggle('up', m === 'up'); $('accGo').textContent = m === 'up' ? 'Crear cuenta' : 'Entrar'; $('accP').autocomplete = m === 'up' ? 'new-password' : 'current-password'; accMsg(''); };
  document.querySelectorAll('[data-acc]').forEach(b => b.onclick = () => setMode(b.dataset.acc));
  $('accForm').addEventListener('submit', async e => {
    e.preventDefault(); const u = accNorm($('accU').value), p = $('accP').value;
    if (!accUserOk(u)) return accMsg('El usuario debe tener de 3 a 20 letras, números o _ (sin espacios ni símbolos).', true);
    if (p.length < 6) return accMsg('La contraseña debe tener al menos 6 caracteres.', true);
    if (mode === 'up' && p !== $('accP2').value) return accMsg('Las dos contraseñas no coinciden.', true);
    const go = $('accGo'); go.disabled = true; accMsg(mode === 'up' ? 'Creando la cuenta…' : 'Entrando…');
    try { await accAuth(mode, u, p); $('accP').value = $('accP2').value = ''; accRender(); accMsg('¡Hola, ' + u + '! Comprobando tu partida…'); await accSync(true); }
    catch (er) { accMsg(er instanceof AccError ? er.message : 'Algo ha fallado. Prueba otra vez.', true); }
    go.disabled = false;
  });
  $('accNow').onclick = async () => { accMsg('Guardando…'); try { save(); cloudDirty = true; CLOUD = CLOUD_FB; await cloudSetDoc({ json: localStorage.getItem('valdeiglesias') || '{}', ts: (localSave() || {}).ts || Date.now() }); accMsg('Guardado en la nube ✓'); } catch (e) { accMsg(e.message, true); } };
  $('accOutB').onclick = () => { accLogout(); accMsg('Sesión cerrada. Tu partida sigue en este dispositivo.'); };
  $('accClose').onclick = () => { $('ovAcc').classList.remove('on'); relockSoon(); };
  $('ovAcc').addEventListener('click', e => { if (e.target.id === 'ovAcc' && !$('ovAcc').classList.contains('pick')) $('ovAcc').classList.remove('on'); });
  $('mAcc').onclick = () => openAcc();
  addEventListener('keydown', e => { if (e.code === 'Escape' && $('ovAcc').classList.contains('on') && !$('ovAcc').classList.contains('pick')) $('ovAcc').classList.remove('on'); });
  accRender();
}
wireAcc();
Object.assign(window, { __acc: { ACC, accSync, cloudGetDoc, takeCloud, saveEmpty, localSave } }); // para probar desde la consola
// al abrir el juego con la sesión iniciada: baja la partida más nueva o sube la de aquí
if (ACC.rt) accSync(false).catch(e => { if (!(e instanceof AccError)) console.warn(e); });


// =====================================================================
//  BLOQUE 21 · petanca en el Parque de la Estación (torneos de Daperez),
//  Samu en el Valleyglesias, motos y patinetes bien aparcados, misión del
//  Piolín, IES Pedro de Tolosa (interior y el gran boicot)
// =====================================================================

// ---------- utilidades ----------
function addSideQ21(m) {
  m.side = true; m.hidden = 1; MISSIONS.push(m);
  const c = CHARS.find(cc => cc.id === m.giver); if (!c) return;
  const old = c.extra;
  c.extra = cc => {
    const o = old ? old(cc) : []; if (!S.known[m.id]) { S.known[m.id] = 1; save(); }
    if (!S.done[m.id] && S.mission !== m) o.unshift(['★ Misión: ' + m.name, () => { dlgText(cc.name, m.offer); setOpts([['Acepto', () => { closeDlg(); startSide(m); }], ['Ahora no', () => dlgText(cc.name, sayLine(cc))]]); }]);
    return o;
  };
}
function qPOI(id, name, x, z) { const rp = roadPointNear({ x, z }); POI[id] = { id, name, x: rp.x, z: rp.z, kind: 'q', rp }; return POI[id]; }

// =====================================================================
//  PETANCA
// =====================================================================
const PET = { courts: [], on: false, balls: [], jack: null, ui: null };
const PET_RIVALS = [
  { n: 'Abuelo Fermín', sk: .55, look: ['#8d6e63', '#e0ac83', '#5d4037', '#ddd'] },
  { n: 'Paca la del Hogar', sk: .65, look: ['#ad1457', '#f1c9a5', '#37474f', '#bbb'] },
  { n: 'Joni Porroncho', sk: .75, look: ['#16a085', '#f1c9a5', '#3d5a80', '#a67c52'] },
];
function buildPetanca() {
  const P = POI.estacion; if (!P) return;
  const cx = P.x - 16, cz = P.z - 4, G = new GB();
  const mk = (x, z, L, W, main) => {
    const y = hgt(x, z);
    G.box(x, y - .3, z, L / 2 + .15, .38, W / 2 + .15, 1, 0, col('#6d4c2f'), col('#7a5232')); // marco de madera
    G.box(x, y - .3, z, L / 2, .4, W / 2, 1, 0, col('#c8b48a'), col('#d6c49a')); // gravilla
    G.box(x - L / 2 + 1, y + .1, z, .03, .005, W / 2 - .1, 1, 0, col('#ffffff')); // línea de tiro
    const c = { x, z, y: y + .1, L, W, main, x0: x - L / 2 + 1 };
    PET.courts.push(c); return c;
  };
  const big = mk(cx, cz, 15, 4, true), s1 = mk(cx, cz - 4.6, 10, 2.8, false), s2 = mk(cx, cz + 4.6, 10, 2.8, false);
  // bancos y un toldo para el público del torneo
  for (const s of [-1, 1]) { const z = cz + s * 6.8, y = hgt(cx, z); G.box(cx + 3, y, z, 1.6, .45, .25, 1, 0, col('#5d4037')); G.box(cx - 3, y, z, 1.6, .45, .25, 1, 0, col('#5d4037')); }
  addMesh(G, matV);
  const sp = textSprite('PETANCA · Torneos de Daperez', .9, '#fff', 'rgba(30,90,40,.9)'); sp.position.set(cx, hgt(cx, cz) + 4, cz); scene.add(sp);
  POI.petanca = { id: 'petanca', name: 'Petanca (Parque de la Estación)', x: cx, z: cz, kind: 'park', rp: roadPointNear({ x: cx, z: cz }) };
  for (const c of PET.courts) DOORS.push({ x: c.x0 - .6, z: c.z, r: 1.8, get label() { return c.main && torneoHoy() && !S.petTrophy ? 'Torneo de petanca de Daperez (10 €)' : 'Echar una partida de petanca (5 €)'; }, short: 'PETANCA', act: () => petMenu(c) });
  // el árbitro del torneo
  const ref = mkChar({ id: 'petref', name: 'Daperez (organizador)', x: big.x0 - 2.2, z: big.z - 3, look: ['#e67e22', '#e0ac83', '#2c3e50', '#2b1d14'],
    lines: ['¡Torneo de petanca en directo para Pinchegram! Sábados y domingos por la mañana.', 'El premio es una bolsa deportiva con sorpresa… y unas copas.', 'Aquí se viene a ganar, que lo estoy emitiendo.'] });
  ref.nextWp = c => ({ x: c.hx + mr(-1, 1), z: c.hz + mr(-.5, .5) });
  ref.g.visible = false; PET.ref = ref;
  // ui
  const d = document.createElement('div'); d.id = 'petUI';
  d.innerHTML = `<div class="pt"></div><div class="pb"><span>Puntería</span><div class="bar"><i id="petAim"></i></div></div><div class="pb"><span>Fuerza</span><div class="bar"><i id="petPow"></i></div></div><button id="petGo">LANZAR</button><button id="petQuit">Abandonar</button>`;
  document.body.appendChild(d); PET.ui = d;
  const st = document.createElement('style'); st.textContent = `#petUI{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:35;display:none;flex-direction:column;align-items:center;gap:6px;background:#000b;padding:10px 14px;border-radius:12px;color:#fff;font-family:inherit;min-width:260px}#petUI.on{display:flex}#petUI .pt{font-weight:700;text-align:center;font-size:15px}#petUI .pb{display:flex;align-items:center;gap:8px;width:100%}#petUI .pb span{width:70px;font-size:13px}#petUI .bar{flex:1;height:12px;background:#333;border-radius:6px;position:relative;overflow:hidden}#petUI .bar i{position:absolute;top:0;bottom:0;width:6px;background:#ffd23f;border-radius:3px}#petUI button{padding:10px 26px;border-radius:10px;border:0;font-weight:800;font-size:16px;background:#ffd23f;color:#111}#petUI #petQuit{background:#555;color:#fff;font-size:12px;padding:6px 12px}`;
  document.head.appendChild(st);
  $('petGo').onclick = e => { e.stopPropagation(); petPress(); };
  $('petQuit').onclick = e => { e.stopPropagation(); petEnd(false, true); };
  addEventListener('keydown', e => { if (PET.on && (e.code === 'KeyF' || e.code === 'Enter')) { e.preventDefault(); petPress(); } });
}
function torneoHoy() { const wd = (S.dayN || 0) % 7, h = gHour(); return (wd === 5 || wd === 6) && h >= 10 && h < 14; }
function petMenu(c) {
  if (PET.on) return;
  if (gHour() < 9 || gHour() > 21) return hint('De noche no se ve el boliche. Vuelve de día.', 2.5);
  if (c.main && torneoHoy() && !S.petTrophy) {
    return openDlg({ name: 'Daperez', text: '¡Torneo de petanca! Inscripción 10 €. Tres rondas: Abuelo Fermín, Paca la del Hogar y la final contra Joni Porroncho. El premio: una bolsa deportiva con sorpresa y unas copas. ¿Te apuntas? Lo emito en directo.',
      opts: [['Me apunto (10 €)', () => { if (S.money < 10) return dlgText('Daperez', 'Sin 10 € no hay torneo, chaval.'); S.money -= 10; updMoney(); closeDlg(); petStart(c, 0, true); }], ['Ahora no', closeDlg]] });
  }
  openDlg({ name: 'Petanca', text: c.main ? 'Pista grande. Partida suelta contra quien esté por aquí: 5 € y el que gane se lleva 10.' : 'Pista pequeña para echar una partidilla: 5 € y el que gane se lleva 10.',
    opts: [['Jugar (5 €)', () => { if (S.money < 5) return dlgText('Petanca', 'No llevas ni 5 €.'); S.money -= 5; updMoney(); closeDlg(); petStart(c, Math.floor(Math.random() * 2), false); }], ['Cómo se juega', () => dlgText('Petanca', 'Se tira el boliche (la bolita amarilla) y luego cada uno lanza 3 bolas. Gana la manga quien deje una bola más cerca del boliche, y suma un punto por cada bola suya más cerca que la mejor del rival. Para lanzar: pulsa LANZAR (o F) para fijar la puntería y otra vez para fijar la fuerza. Se juegan 3 mangas.')], ['Nada', closeDlg]] });
}
function petStart(court, rivalIdx, tour) {
  PET.on = true; PET.court = court; PET.tour = tour; PET.round = rivalIdx; PET.rival = PET_RIVALS[rivalIdx]; PET.end = 0; PET.score = [0, 0];
  if (!PET.rivalG) { PET.rivalG = personMesh(...PET.rival.look); scene.add(PET.rivalG); }
  else { scene.remove(PET.rivalG); PET.rivalG = personMesh(...PET.rival.look); scene.add(PET.rivalG); }
  PET.rivalG.position.set(court.x0 - .8, hgt(court.x0, court.z + 1.4), court.z + 1.4); PET.rivalG.rotation.y = Math.PI / 2;
  PET.ui.classList.add('on'); if (tour) { PET.ref.g.visible = true; banner('TORNEO DE PETANCA', 'Ronda ' + (rivalIdx + 1) + ': contra ' + PET.rival.n, 2.5); } else banner('PETANCA', 'Contra ' + PET.rival.n, 2);
  petNewEnd();
}
function petClear() { for (const b of PET.balls) scene.remove(b.m); PET.balls = []; if (PET.jack) scene.remove(PET.jack.m); PET.jack = null; }
const PET_GEO = new THREE.SphereGeometry(.11, 14, 10), JACK_GEO = new THREE.SphereGeometry(.055, 10, 8);
const PET_MAT = [new THREE.MeshStandardMaterial({ color: 0xd0d4d8, metalness: .9, roughness: .3 }), new THREE.MeshStandardMaterial({ color: 0x9c6b30, metalness: .8, roughness: .35 })];
function petNewEnd() {
  petClear(); const c = PET.court, L = c.L;
  const jx = c.x0 + mr(L * .42, L * .72), jz = c.z + mr(-c.W * .22, c.W * .22);
  const m = new THREE.Mesh(JACK_GEO, new THREE.MeshLambertMaterial({ color: 0xffd400 })); m.position.set(jx, c.y + .055, jz); scene.add(m);
  PET.jack = { m, x: jx, z: jz, vx: 0, vz: 0, r: .055 };
  PET.left = [3, 3]; PET.turn = PET.end % 2; PET.phase = 'wait'; PET.wait = .6; petTitle();
}
function petTitle(extra) { PET.ui.querySelector('.pt').textContent = (extra ? extra + ' · ' : '') + `Manga ${PET.end + 1}/3 · Tú ${PET.score[0]} – ${PET.score[1]} ${PET.rival.n} · Bolas: ${PET.left[0]} / ${PET.left[1]}`; }
function petPress() {
  if (!PET.on || PET.turn !== 0) return;
  if (PET.phase === 'aim') { PET.phase = 'power'; PET.aimV = PET.aimO; uiSnd('click'); }
  else if (PET.phase === 'power') { PET.powV = PET.powO; uiSnd('click'); petThrow(0, PET.aimV * .2, PET.powV); }
}
function petThrow(who, ang, pow) {
  const c = PET.court, dist = .6 + pow * (c.L - 1.6), v0 = Math.sqrt(2 * 2.4 * dist) * (1 + mr(-.03, .03));
  const m = new THREE.Mesh(PET_GEO, PET_MAT[who]); m.castShadow = true; const z0 = c.z + (who ? .25 : -.25);
  m.position.set(c.x0, c.y + .11, z0); scene.add(m);
  PET.balls.push({ m, x: c.x0, z: z0, vx: Math.cos(ang) * v0, vz: Math.sin(ang) * v0, r: .11, own: who });
  PET.left[who]--; PET.phase = 'roll'; petTitle();
}
function petAI() {
  const c = PET.court, J = PET.jack, sk = PET.rival.sk;
  // a veces tira para arrimar, a veces para «tirar» la bola rival más cercana
  const mine = PET.balls.filter(b => b.own === 0), best = mine.sort((a, b) => Math.hypot(a.x - J.x, a.z - J.z) - Math.hypot(b.x - J.x, b.z - J.z))[0];
  let tx = J.x - .15, tz = J.z;
  if (best && Math.hypot(best.x - J.x, best.z - J.z) < .35 && Math.random() < .45) { tx = best.x + .6; tz = best.z; }
  const err = (1 - sk) * 1.1;
  const d = Math.max(.6, tx - c.x0 + mr(-err, err)), ang = Math.atan2(tz - (c.z + .25), d) + mr(-err, err) * .06;
  const pow = clamp((d - .6) / (c.L - 1.6), 0, 1); petThrow(1, ang, pow);
}
function petScore() {
  const J = PET.jack, dd = b => Math.hypot(b.x - J.x, b.z - J.z);
  const valid = PET.balls.filter(b => Math.abs(b.z - PET.court.z) < PET.court.W / 2 && b.x < PET.court.x0 + PET.court.L - 1);
  const s = [0, 1].map(w => valid.filter(b => b.own === w).map(dd).sort((a, b) => a - b));
  if (!s[0].length && !s[1].length) return [0, 0];
  const w = !s[1].length || (s[0].length && s[0][0] < s[1][0]) ? 0 : 1, o = 1 - w, lim = s[o].length ? s[o][0] : 1e9;
  const pts = s[w].filter(x => x < lim).length; return w === 0 ? [pts, 0] : [0, pts];
}
function updPetanca(dt) {
  if (PET.ref && !PET.on) PET.ref.g.visible = torneoHoy();
  if (!PET.on) return;
  const c = PET.court;
  if (Math.hypot(player.x - (c.x0 - .8), player.z - c.z) > 12 || S.inside || player.car) return petEnd(false, true);
  player.x = c.x0 - .8; player.z = c.z; player.yaw = Math.PI / 2; camS.yaw = Math.PI / 2; camS.pitch = Math.max(camS.pitch, .25);
  const T = performance.now() / 1000;
  PET.aimO = Math.sin(T * 2.1); PET.powO = (Math.sin(T * 1.7 - 1.57) + 1) / 2;
  $('petAim').style.left = `calc(${(PET.phase === 'power' ? PET.aimV : PET.aimO) * 50 + 50}% - 3px)`;
  $('petPow').style.left = `calc(${(PET.phase === 'power' ? PET.powO : 0) * 100}% - 3px)`;
  // física de las bolas
  const all = [...PET.balls, PET.jack]; let moving = false;
  for (const b of all) {
    const sp = Math.hypot(b.vx, b.vz); if (sp < .02) { b.vx = b.vz = 0; continue; } moving = true;
    const ns = Math.max(0, sp - 2.4 * dt); b.vx *= ns / sp; b.vz *= ns / sp; b.x += b.vx * dt; b.z += b.vz * dt;
    if (b.x > c.x0 + c.L - 1.15) { b.x = c.x0 + c.L - 1.15; b.vx *= -.3; }
    if (Math.abs(b.z - c.z) > c.W / 2 - b.r) { b.z = c.z + Math.sign(b.z - c.z) * (c.W / 2 - b.r); b.vz *= -.3; }
    b.m.rotation.z -= b.vx * dt / b.r; b.m.rotation.x += b.vz * dt / b.r;
  }
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], b = all[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), rr = a.r + b.r; if (d >= rr || d < 1e-4) continue;
    const nx = dx / d, nz = dz / d, ma = a.r ** 3, mb = b.r ** 3, rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
    if (rv < 0) { const imp = -1.8 * rv / (1 / ma + 1 / mb); a.vx -= imp * nx / ma; a.vz -= imp * nz / ma; b.vx += imp * nx / mb; b.vz += imp * nz / mb; if (Math.abs(rv) > .4) uiSnd('click'); }
    const push = (rr - d) / 2; a.x -= nx * push; a.z -= nz * push; b.x += nx * push; b.z += nz * push;
  }
  for (const b of all) b.m.position.set(b.x, c.y + b.r, b.z);
  if (PET.phase === 'roll' && !moving) { PET.phase = 'wait'; PET.wait = .7; }
  if (PET.phase === 'wait') {
    PET.wait -= dt; if (PET.wait > 0) return;
    if (!PET.left[0] && !PET.left[1]) return petEndRound();
    // le toca a quien tenga la bola más lejos (como en la petanca de verdad), si le quedan
    const J = PET.jack, best = w => Math.min(9, ...PET.balls.filter(b => b.own === w).map(b => Math.hypot(b.x - J.x, b.z - J.z)));
    let t = PET.balls.length === 0 ? PET.turn : (best(0) <= best(1) ? 1 : 0);
    if (!PET.left[t]) t = 1 - t; PET.turn = t;
    if (t === 0) { PET.phase = 'aim'; petTitle('Te toca'); } else { PET.phase = 'ai'; PET.wait = .9; petTitle(PET.rival.n + ' lanza'); }
  }
  if (PET.phase === 'ai') { PET.wait -= dt; if (PET.wait <= 0) petAI(); }
}
function petEndRound() {
  const s = petScore(); PET.score[0] += s[0]; PET.score[1] += s[1];
  banner(s[0] ? '¡Manga para ti! +' + s[0] : s[1] ? 'Manga para ' + PET.rival.n + ' +' + s[1] : 'Manga nula', `Tú ${PET.score[0]} – ${PET.score[1]} ${PET.rival.n}`, 2);
  PET.end++; PET.phase = 'done';
  setTimeout(() => {
    if (!PET.on) return;
    if (PET.end < 3 || PET.score[0] === PET.score[1]) petNewEnd(); else petEnd(PET.score[0] > PET.score[1]);
  }, 2100);
}
function petEnd(win, quit) {
  PET.on = false; PET.ui.classList.remove('on'); petClear(); if (PET.rivalG) { scene.remove(PET.rivalG); PET.rivalG = null; }
  if (quit) { hint('Has dejado la partida', 2); return; }
  if (!PET.tour) { if (win) { S.money += 10; updMoney(); banner('¡GANAS!', '+10 € · ' + PET.rival.n + ' pide la revancha', 2.5); } else banner('PIERDES', PET.rival.n + ' se ríe de ti', 2.5); save(); return; }
  if (!win) { banner('ELIMINADO', 'Daperez: «Lo siento, máquina, a la próxima»', 3); return; }
  if (PET.round < 2) { const next = PET.round + 1; banner('¡PASAS DE RONDA!', 'Siguiente: ' + PET_RIVALS[next].n, 2.5); setTimeout(() => petStart(PET.court, next, true), 2700); return; }
  // campeón
  S.petTrophy = S.dayN; addItem('bolsa_dep'); S.inv.cristal = (S.inv.cristal || 0) + 2; S.inv.cubata = (S.inv.cubata || 0) + 3; S.fame = (S.fame || 0) + 150; save();
  banner('¡CAMPEÓN DE PETANCA!', 'Bolsa deportiva: 2 de cristal y 3 copas', 4); uiSnd('cash');
  if (typeof daperezPost === 'function') try { daperezPost(4); } catch (e) { }
}
ITEMS.bolsa_dep = { n: 'Bolsa deportiva (trofeo de petanca)', p: 0, k: 'otro' };

// =====================================================================
//  SAMU en el Valleyglesias
// =====================================================================
SHOPS.samu = { t: 'Samu', sub: 'Para la gente de confianza', items: ['coca'] };
const SAMU_JOKES = [
  '¿Sabes por qué los de Pelayos no juegan al escondite? Porque nadie los quiere buscar. ¡JAJAJA!',
  '¿Qué le dice un jardinero a otro? Disfrutemos mientras podamos. ¡Toma ya!',
  'Mi cuñado dice que el pantano es suyo porque una vez se bañó. Yo igual, con el Valle: aquí vivo.',
  'Van dos y se cae el del medio. ¿Lo pillas? ¡Que no había del medio! JAJAJA, qué bueno soy.',
  '¿Cómo se dice «me he quedado sin dinero» en San Martín? «Ponme otra, que mañana te pago».',
  'Ayer le dije a mi mujer que me iba al gimnasio. Ahora estoy aquí. Esto también es cardio, ¿eh?',
  '¿Qué hace una abeja en el gimnasio? ¡Zum-ba! ¿Ves? Si es que tendría que estar en la tele.',
  'Te digo una cosa: la cerveza es pan líquido. Yo llevo una dieta muy sana, de panadería.',
  'Yo de joven era muy guapo. Bueno, sigo siéndolo, pero ahora con más experiencia.',
  '¿Sabes cuál es el colmo de un electricista? Que su mujer se llame Luz y le deje a oscuras. ¡Pum!',
];
let samu = null;
function samuTonight() { const n = S.dayN || 0, R = seeded(n * 97 + 3); const here = R() < .4, coke = R() < .5; let ev = false; try { const p = nightPlan(n); ev = p && /valle|tardeo|dj/i.test(JSON.stringify(p)); } catch (e) { } return { here: here || ev, coke }; }
function buildSamu() {
  const R = ROOMS.cueva; if (!R) return;
  samu = roomNPC('cueva', R.ox + 2.2, R.oz - .5, Math.PI * .8, ['#c62828', '#d9a066', '#1c1f2b', '#2b1d14'], 'Samu');
  samu.talk = () => {
    const t = samuTonight();
    const opts = [['Cuéntame otro', () => dlgText('Samu', pickM(SAMU_JOKES))]];
    opts.push(['Oye… ¿llevas algo?', () => {
      if (!t.coke) return dlgText('Samu', 'Hoy vengo limpio, chaval. Solo traigo chistes, que son gratis. ¿Te cuento uno?');
      if (S.samuInv !== S.dayN) { S.samuInv = S.dayN; save(); addFx('coca'); dlgText('Samu', 'Ven, ven… esta te la regalo yo, que me caes bien. Pero no se lo digas a nadie, ¿eh? ¡JAJAJA!'); return; }
      dlgText('Samu', 'La de regalo ya te la has llevado. Si quieres más, eso ya es negocio.'); setOpts([['Vale, véndeme', () => { closeDlg(); openShop('samu'); }], ['Paso', closeDlg]]);
    }]);
    opts.push(['Nada, Samu', closeDlg]);
    openDlg({ name: 'Samu', text: pickM(SAMU_JOKES), opts });
  };
}
function updSamu() { if (!samu) return; const h = gHour(), t = samuTonight(), on = t.here && (h >= 20 || h < 5); samu.g.visible = on; samu.off = !on; }

// =====================================================================
//  Motos y patinetes: bien aparcados junto a la acera, grandes y quietos
// =====================================================================
function parkBike(b, x, z) {
  const r = nearSeg(x, z, 60, s => s.drive); if (!r) return false;
  const s = r.s, side = Math.random() < .5 ? 1 : -1, off = (s.w / 2 - .45) * side;
  b.x = s.ax + s.dx * r.t - s.dz * off; b.z = s.az + s.dz * r.t + s.dx * off; b.yaw = Math.atan2(s.dx, s.dz) + (side > 0 ? 0 : Math.PI) + mr(-.25, .25);
  b.vx = b.vz = 0; b.mode = 'parked'; placeCar(b); b.park = { x: b.x, z: b.z, yaw: b.yaw }; return true;
}
function fixBikes() {
  for (const b of cars) if (b.bike && b !== player.car && !b.burnt) { b.big = 1; b.mesh.scale.setScalar(b.bike === 'scooter' ? 1.55 : 1.6); parkBike(b, b.x, b.z); }
  const extra = [['corredera', 'scooter'], ['estacion', 'ciclo'], ['bola2', 'scooter'], ['ies', 'scooter'], ['ies', 'ciclo'], ['piscina', 'scooter'], ['toros', 'cross'], ['pantano', 'cross'], ['supeco', 'moto'], ['ayto', 'moto']];
  for (const [k, kind] of extra) { const p = POI[k]; if (!p) continue; const b = makeBike(kind); b.big = 1; b.mesh.scale.setScalar(kind === 'scooter' ? 1.55 : 1.6); if (!parkBike(b, p.x + mr(-15, 15), p.z + mr(-15, 15))) { scene.remove(b.mesh); cars.splice(cars.indexOf(b), 1); } }
}
let bikeT = 0;
function updBikes(dt) {
  bikeT -= dt; if (bikeT > 0) return; bikeT = .5;
  for (const b of cars) {
    if (!b.bike || b.burnt) continue;
    if (player.car === b) { b.park = null; continue; }
    if (!b.park) { if (b.mode === 'parked' && Math.hypot(b.vx, b.vz) < .2) b.park = { x: b.x, z: b.z, yaw: b.yaw }; continue; }
    // si un coche la ha empujado a mitad de la calle, vuelve a su sitio cuando no la miras
    if (Math.hypot(b.x - b.park.x, b.z - b.park.z) > 1 && Math.hypot(player.x - b.x, player.z - b.z) > 25) { b.x = b.park.x; b.z = b.park.z; b.yaw = b.park.yaw; b.vx = b.vz = 0; placeCar(b); }
  }
}

// =====================================================================
//  Misión del Piolín: robar marihuana de una casa
// =====================================================================
function buildPiolinMission() {
  if (!piolin) return;
  const h = POI.pantano ? { x: (piolin.hx + POI.pantano.x) / 2, z: (piolin.hz + POI.pantano.z) / 2 } : { x: piolin.hx + 180, z: piolin.hz - 120 };
  qPOI('q_casamaria', 'La casa del cultivo', h.x, h.z);
  addSideQ21({ id: 'piolinmaria', giver: 'piolin', name: 'Las plantas del vecino', pay: 300,
    offer: 'Bueno, bueno, ¿eh, primo? Hay uno a las afueras que tiene la casa llena de plantas, ¿sabes lo que te digo? Tú entras, pillas lo que puedas y me lo traes. Yo te pago y te doy tu parte. Pero sin hacer ruido, ¿eh?',
    steps: [
      { to: 'q_casamaria', txt: 'Ve a la casa del cultivo y entra sin que te vean', k: 1.2, done: 'Estás dentro. Huele que tira para atrás…' },
      { to: 'q_casamaria', txt: 'Arrambla con las plantas (espera dentro de la marca)', k: .7, done: '¡Te has llevado 5 plantas! Alguien ha encendido la luz…', heat: .7 },
      { to: 'q_piolin', txt: 'Lleva las plantas al Piolín sin que te pille la Guardia Civil', k: 1.4 },
    ],
    after: () => { S.inv.maria = (S.inv.maria || 0) + 3; save(); hint('El Piolín: «¡Uff, eso es material del bueno, primo! Toma, tu parte: 3 de maría»', 3.5); } });
}

// =====================================================================
//  IES Pedro de Tolosa: «el mejor centro para tus estudios»
// =====================================================================
const JEFE_ORDERS = ['Siéntate. Recto. Las manos encima de la mesa.', 'Aquí no se habla, no se ríe y no se mira por la ventana.', 'Copia cien veces: «Obedeceré al centro».', 'El baño se pide por escrito con tres días de antelación.', 'Ese corte de pelo no cumple la normativa. Mañana, rapado.', 'El recreo dura 4 minutos. Los 4 en silencio.'];
function buildIES() {
  const P = POI.ies; if (!P) return;
  const R = roomShell('ies', 28, 12, 9, '#c9ccc4', '#9e9e9e', '#e8e8e2'), G = R.G, ox = R.ox, oz = R.oz, y = IY;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const x = ox - 3.6 + c * 2.4, z = oz - 1.6 + r * 1.5; G.box(x, y, z, .55, .74, .3, 1, 0, col('#8d8f8a'), col('#a8aaa4')); G.box(x, y, z + .55, .22, .45, .2, 1, 0, col('#5d6d7e')); }
  G.box(ox, y, oz - 3.4, 1.2, .8, .45, 1, 0, col('#5d4037'), col('#6d4c41')); // mesa del profe
  G.box(ox, y + 1, oz - 4.45, 3, 1.1, .04, 1, 0, col('#263238')); // pizarra
  for (const x of [-5.95, 5.95]) for (let i = 0; i < 3; i++) for (let k = -3; k <= 3; k++) G.box(ox + x, y + 1.1, oz - 2.5 + i * 2.5 + k * .15, .03, .9, .02, 1, 0, col('#222')); // rejas en las ventanas
  finishRoom(R); for (const x of [-3, 0, 3]) glow(ox + x, y + 3.38, oz, 2, .25, 0xf2fbff);
  wallSign('OBEDECE', ox, y + 1.55, oz - 4.42, 0, 2.6, .6, '#fff', '#263238');
  wallSign('IES PEDRO DE TOLOSA\n«El mejor centro para tus estudios»', ox - 4, y + 2.6, oz - 4.47, 0, 3.2, .8, '#fff', '#1565c0');
  wallSign('NORMAS:\n1. Obedecer\n2. Obedecer más\n3. Ver norma 1', ox + 4, y + 2, oz - 4.47, 0, 1.8, 1.4, '#111', '#fff59d');
  for (let i = 0; i < 9; i++) { const c = i % 4, r = (i / 4) | 0; roomNPC('ies', ox - 3.6 + c * 2.4, oz - 1.05 + r * 1.5, 0, [pickM(['#90a4ae', '#78909c', '#b0bec5']), pickM(SKINS), '#37474f', pickM(['#111', '#2b1d14', '#6d4c41', '#c9a227'])], null); }
  const jefe = roomNPC('ies', ox + 1.6, oz - 3.6, Math.PI, ['#37474f', '#e0ac83', '#263238', '#9e9e9e'], 'El Jefe de Estudios');
  jefe.talk = () => {
    if (S.done.boicot) return openDlg({ name: 'El Jefe de Estudios', text: 'Desde el boicot ya nadie me hace caso… ¡Siéntate! ¿Hola? ¿Alguien?', opts: [['Pobre hombre', closeDlg]] });
    openDlg({ name: 'El Jefe de Estudios', text: pickM(JEFE_ORDERS), opts: [
      ['Sí, señor', () => { S.fame = Math.max(0, (S.fame || 0) - 5); save(); dlgText('El Jefe de Estudios', pickM(['Así me gusta. Un alumno ejemplar. Y gris.', 'Bien. Tu alma acaba de perder un poco de color.'])); }],
      ['Me niego', () => { closeDlg(); exitRoom(); banner('EXPULSADO', 'Tres días sin venir. Ojalá fueran más.', 2.5); }],
      ['¿Me deja ir al baño?', () => dlgText('El Jefe de Estudios', '¿Has rellenado el formulario 27-B? Pues no.')],
    ] });
  };
  ROOM_NAMES.ies = 'IES Pedro de Tolosa';
  placeDoor('ies', P.x, P.z, 'Entrar en el IES Pedro de Tolosa', 'ENTRAR', () => enterRoom('ies'), 'IES PEDRO DE TOLOSA', 'rgba(21,101,192,.92)');
  HOURS.ies = { n: 'IES Pedro de Tolosa', w: sch([0, 1, 2, 3, 4], [[8.5, 14.5]]), t: 'lun–vie 8:30–14:30 (y ni un minuto más)' };
  const sp = textSprite('«El mejor centro para tus estudios»', .7, '#fff', 'rgba(21,101,192,.85)'); sp.position.set(DOORS_POS.ies.x, hgt(DOORS_POS.ies.x, DOORS_POS.ies.z) + 4, DOORS_POS.ies.z); scene.add(sp);
  // el alumno que organiza el boicot
  const q = roadPointNear({ x: P.x + 14, z: P.z + 10 });
  mkChar({ id: 'alumno', name: 'Lucas (alumno del Tolosa)', x: q.x, z: q.z, look: ['#455a64', '#e0ac83', '#1c1f2b', '#2b1d14'],
    lines: ['Dicen que es el mejor centro. Es una cárcel con pizarra.', 'Llevo tres años sin ver el sol en el recreo.', 'Nos estamos organizando. Algún día lo liamos.'] });
  qPOI('q_ies_luz', 'Cuadro eléctrico del IES', P.x - 18, P.z + 6);
  qPOI('q_ies_alarma', 'Alarma de incendios del IES', P.x + 6, P.z - 16);
  qPOI('q_ies_porton', 'Portón del IES', P.x, P.z);
  addSideQ21({ id: 'boicot', giver: 'alumno', name: 'El gran boicot del Tolosa', pay: 400,
    offer: 'Somos varios y estamos hartos. El plan: dejar el insti sin luz, hacer saltar la alarma para que nos saquen a todos a la calle y reventar el candado del portón para que no nos vuelvan a meter. Sin hacer daño a nadie, eh. ¿Te apuntas?',
    steps: [
      { to: 'q_ies_luz', txt: 'Ve al cuadro eléctrico del instituto y corta la luz', k: 1.2, done: '¡Apagón! El Jefe de Estudios grita a oscuras' },
      { to: 'q_ies_alarma', txt: 'Haz saltar la alarma de incendios (sin fuego) para que evacúen', k: 1.2, done: '¡Evacuación! Los alumnos salen corriendo por el patio' },
      { to: 'q_ies_porton', txt: 'Revienta el candado del portón y pinta «LIBERTAD» en la fachada', k: 1.2, done: '«LIBERTAD». El portón ya no cierra.', heat: 1 },
      { wanted: 1, txt: 'Los conserjes han llamado a la Guardia Civil. ¡Despístalos!' },
    ],
    after: () => { S.fame = (S.fame || 0) + 300; if (typeof gangAdd === 'function') gangAdd(3); save(); banner('¡EL TOLOSA ES LIBRE!', 'Los alumnos te sacan a hombros por La Marquesina', 3.5); iesFreed(); } });
  if (S.done && S.done.boicot) iesFreed();
}
function iesFreed() {
  const d = DOORS_POS.ies; if (!d || PET.freed) return; PET.freed = true;
  const s = textSprite('LIBERTAD', 1.2, '#fff', 'rgba(198,40,40,.9)'); s.position.set(d.x + 2, hgt(d.x, d.z) + 2.2, d.z); scene.add(s);
}

// =====================================================================
//  arranque y bucle
// =====================================================================
function buildBlock21() { try { const sv = JSON.parse(localStorage.getItem('valdeiglesias') || '{}'); S.petTrophy = sv.petTrophy; S.samuInv = sv.samuInv; } catch (e) { }
  buildPetanca(); buildSamu(); fixBikes(); buildPiolinMission(); buildIES(); wrapDoorHours(); if (window.__game) Object.assign(window.__game, { PET, petStart, samuTonight, CHARS, POI }); }
function updBlock21(dt) { updPetanca(dt); updSamu(); updBikes(dt); }


// =====================================================================
//  BLOQUE 22 · motos de verdad, BET SMV (ruleta, caballos, póker y
//  apuestas deportivas con supercuotas de El Valde + app betsmv),
//  okupas (Kaka), Talleres Pasa y Monta, La Lola por todo el pueblo
// =====================================================================

// ---------- motos y patinetes con cuerpo ----------
bikeGeo = function (kind, color) {
  const T = BIKE_T[kind], C = col(color), K = col('#151515'), G = col('#3a3d42'), Mt = col('#b8c0c6'), L = col('#fff6c8'), R = col('#d01010'), P = [];
  const tyre = (r, w) => { const g = new THREE.CylinderGeometry(r, r, w, 16); g.rotateZ(Math.PI / 2); return g; };
  const wheel = (z, r, w) => {
    P.push([tyre(r, w, 20), M4(0, r, z, 0, 0, 0, 1, 1, 1), K], [tyre(r * .62, w + .012, 16), M4(0, r, z, 0, 0, 0, 1, 1, 1), Mt]);
    if (kind !== 'scooter') { // discos, bujes y pinzas de freno
      const disc = new THREE.CylinderGeometry(r * .55, r * .55, .025, 20); disc.rotateZ(Math.PI / 2);
      P.push([disc, M4(0, r, z, 0, 0, 0, 1, 1, 1), col('#899198')], [tyre(r * .16, w + .035, 12), M4(0, r, z, 0, 0, 0, 1, 1, 1), G]);
      b(-w * .57, r + .02, z, 0, .07, .11, .13, col('#d64032'));
    }
  };
  const b = (x, y, z, rx, sx, sy, sz, c) => P.push([BOX, M4(x, y, z, rx, 0, 0, sx, sy, sz), c]);
  if (kind === 'scooter') { // patinete eléctrico
    wheel(.42, .11, .07); wheel(-.42, .11, .07);
    b(0, .16, 0, 0, .19, .06, .86, C); b(0, .16, -.47, .5, .12, .04, .16, C); // plataforma y guardabarros
    b(0, .62, .44, -.12, .07, 1.0, .07, G); b(0, 1.1, .5, 0, .56, .045, .045, G); // mástil y manillar
    for (const x of [-.27, .27]) b(x, 1.1, .5, 0, .07, .06, .06, K); b(0, .98, .55, 0, .1, .07, .05, L); b(0, .3, -.47, 0, .08, .04, .04, R);
    return merge(P);
  }
  const r = T.wr;
  if (kind === 'ciclo') { // scooter tipo vespa
    wheel(.62, r, .14); wheel(-.6, r, .16);
    b(0, .32, 0, 0, .36, .08, .72, G); // suelo
    b(0, .62, .43, -.18, .46, .7, .12, C); // escudo delantero
    b(0, .5, -.38, 0, .42, .42, .62, C); b(0, .78, -.32, 0, .34, .1, .6, K); // carrocería trasera y asiento
    b(0, .45, .62, 0, .18, .18, .3, C); // guardabarros delantero
    b(0, 1.02, .5, 0, .6, .05, .05, G); b(0, .98, .56, 0, .2, .12, .1, C); b(0, .98, .62, 0, .12, .08, .03, L);
    b(0, .6, -.72, 0, .24, .08, .04, R); b(.16, .22, -.55, 0, .07, .07, .32, Mt);
    return merge(P);
  }
  if (kind === 'cross') { // moto de campo
    wheel(.68, r, .12); wheel(-.62, r * .95, .15);
    b(0, r + .2, 0, 0, .22, .3, .5, G); // motor
    b(0, r * 2 + .2, .16, -.08, .26, .2, .42, C); b(0, r * 2 + .25, -.3, -.04, .24, .09, .68, K); // depósito y asiento largo
    b(0, r * 2 + .25, .74, .35, .2, .03, .42, C); b(0, r * 2 + .22, -.72, -.3, .2, .03, .4, C); // guardabarros altos
    b(0, r * 2 + .3, .58, -.3, .3, .26, .04, col('#ffffff')); // placa de número
    for (const x of [-.09, .09]) b(x, r + .42, .62, -.35, .04, .78, .04, Mt); // horquilla
    b(0, r * 2 + .48, .52, 0, .7, .04, .04, G); for (const x of [-.36, .36]) b(x, r * 2 + .48, .52, 0, .08, .06, .06, K);
    b(.17, r + .45, -.38, -.25, .07, .07, .55, Mt); // escape
    return merge(P);
  }
  // moto de carretera
  wheel(.78, r, .15); wheel(-.72, r, .19);
  b(0, r + .18, .02, 0, .3, .34, .56, G); // motor
  b(0, r * 2 + .2, .22, -.1, .36, .24, .48, C); // depósito
  b(0, r * 2 + .2, -.32, 0, .3, .1, .52, K); // asiento
  b(0, r * 2 + .16, -.72, -.25, .24, .16, .36, C); b(0, r * 2 + .12, -.92, 0, .16, .06, .04, R); // colín y piloto
  b(0, r * 2 + .3, .66, -.45, .44, .42, .16, C); b(0, r * 2 + .56, .6, -.8, .3, .02, .2, col('#8fb3c9')); // carenado y cúpula
  b(0, r * 2 + .26, .75, 0, .16, .1, .04, L); // faro
  for (const x of [-.11, .11]) b(x, r + .38, .72, -.4, .045, .7, .045, Mt); // horquilla
  b(0, r * 2 + .42, .5, 0, .66, .04, .04, G); for (const x of [-.34, .34]) b(x, r * 2 + .42, .5, 0, .09, .06, .06, K);
  b(0, r + .15, .8, -.3, .18, .04, .36, C); // guardabarros delantero
  b(.2, r + .14, -.42, -.12, .1, .1, .62, Mt); // escape
  // Retrovisores, intermitentes y detalles del tren trasero.
  for (const x of [-.24, .24]) { b(x, r * 2 + .76, .52, -.65, .035, .28, .035, G); b(x * 1.18, r * 2 + .9, .56, 0, .12, .055, .09, K); }
  b(0, r + .12, -.77, 0, .08, .045, .12, R);
  for (const x of [-.23, .23]) b(x, r + .38, .52, 0, .07, .05, .06, col('#ffb52e'));
  return merge(P);
};
function rebuildBikes() { for (const c of cars) if (c.bike) { c.mesh.geometry = bikeGeo(c.bike, c.bikeColor || pickM(['#b71c1c', '#1a237e', '#111', '#ececec', '#f57c00', '#2e7d32'])); c.mesh.scale.setScalar(c.bike === 'scooter' ? 1.15 : 1.08); if (c.burnt) c.mesh.geometry = bikeGeo(c.bike, '#1c1c1c'); else if (c.real) realUse(c, c.real); } }

// ---------- La Marquesina (antes La Marquesina) ----------
function renameMarquesina() { if (POI.corredera) POI.corredera.name = 'La Marquesina'; }

// ---------- utilidades de fichas ----------
let betAmt = 10;
function chipOpt(back) { return ['Ficha: ' + betAmt + ' € (cambiar)', () => { betAmt = betAmt === 5 ? 10 : betAmt === 10 ? 20 : betAmt === 20 ? 50 : betAmt === 50 ? 100 : 5; back(); }]; }
function canBet() { if (S.money < betAmt) { hint('No te llega para esa ficha', 2); return false; } S.money -= betAmt; updMoney(); return true; }
function payWin(n) { S.money += n; updMoney(); save(); uiSnd('cash'); }

// ---------- ruleta ----------
const ROJOS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
function ruletaDlg() {
  const bet = (k, pay, test) => () => { if (!canBet()) return; closeDlg(); const n = Math.floor(Math.random() * 37), c = n === 0 ? 'verde' : ROJOS.has(n) ? 'rojo' : 'negro'; uiSnd('click');
    banner(' …', 'No va más', 1.4); setTimeout(() => { const w = test(n); banner(`${n} ${c.toUpperCase()}`, w ? `¡Ganas ${betAmt * pay} €!` : 'La banca gana', 2.4); if (w) payWin(betAmt * pay); else save(); setTimeout(ruletaDlg, 2500); }, 1500); };
  openDlg({ name: 'Ruleta · BET SMV', text: `Hagan sus apuestas. Ficha de ${betAmt} €. Llevas ${Math.floor(S.money)} €.`, opts: [
    ['Rojo (x2)', bet('rojo', 2, n => ROJOS.has(n))], ['Negro (x2)', bet('negro', 2, n => n && !ROJOS.has(n))], ['Par (x2)', bet('par', 2, n => n && n % 2 === 0)],
    ['Pleno al 7 (x36)', bet('7', 36, n => n === 7)], ['Pleno al 17 (x36)', bet('17', 36, n => n === 17)], ['Al 0 (x36)', bet('0', 36, n => n === 0)], chipOpt(ruletaDlg), ['Levantarse', closeDlg]] });
}

// ---------- carreras de caballos ----------
const HORSES = [['Relámpago de Gredos', 2.2], ['Rocinante', 9], ['El Muro', 3.5], ['Pelayera Veloz', 6], ['Torito Bravo', 4], ['Chopera', 14]];
let raceUI = null;
function caballosDlg() {
  openDlg({ name: 'Carreras de caballos · BET SMV', text: `Próxima carrera en el hipódromo virtual. Ficha de ${betAmt} €. ¿A qué caballo vas?`, opts: [
    ...HORSES.map(([n, o], i) => [`${n} · cuota ${o.toFixed(1)}`, () => { if (!canBet()) return; closeDlg(); runRace(i); }]), chipOpt(caballosDlg), ['Nada', closeDlg]] });
}
function runRace(pick) {
  if (!raceUI) { raceUI = document.createElement('div'); raceUI.id = 'raceUI'; document.body.appendChild(raceUI);
    const st = document.createElement('style'); st.textContent = `#raceUI{position:fixed;inset:auto 8px 16px 8px;max-width:560px;margin:auto;z-index:36;background:#0d3b1e;border:3px solid #c9a227;border-radius:12px;padding:10px;color:#fff;font-weight:700;display:none}#raceUI.on{display:block}#raceUI .ln{position:relative;height:26px;border-bottom:1px dashed #ffffff33;font-size:12px}#raceUI .ln span{position:absolute;left:0;top:5px;white-space:nowrap}#raceUI .ln.me span{color:#ffd23f}#raceUI .h{position:absolute;top:0;font-size:22px;transform:scaleX(-1)}#raceUI .fin{position:absolute;right:6px;top:0;bottom:0;width:4px;background:repeating-linear-gradient(#fff 0 4px,#000 4px 8px)}`; document.head.appendChild(st); }
  raceUI.innerHTML = '<div style="text-align:center;margin-bottom:4px">Hipódromo BET SMV</div>' + HORSES.map(([n], i) => `<div class="ln${i === pick ? ' me' : ''}"><span>${n}</span><i class="h" id="hz${i}" style="left:0">${i + 1}</i><div class="fin"></div></div>`).join('');
  raceUI.classList.add('on');
  const pos = HORSES.map(() => 0), sp = HORSES.map(([, o]) => 1 / Math.sqrt(o)); let winner = -1, last = performance.now();
  const tick = now => { const dt = Math.min(.05, (now - last) / 1000); last = now;
    for (let i = 0; i < pos.length; i++) { pos[i] += dt * (sp[i] * .14 + Math.random() * .06); const el = $('hz' + i); if (el) el.style.left = `calc(${Math.min(1, pos[i]) * 88}% )`; if (winner < 0 && pos[i] >= 1) winner = i; }
    if (winner < 0) return requestAnimationFrame(tick);
    const o = HORSES[pick][1], w = winner === pick; banner(w ? '¡TU CABALLO GANA!' : 'Gana ' + HORSES[winner][0], w ? `+${Math.round(betAmt * o)} €` : 'Otra vez será', 2.6);
    if (w) payWin(Math.round(betAmt * o)); else save(); setTimeout(() => raceUI.classList.remove('on'), 2600);
  };
  requestAnimationFrame(tick);
}

// ---------- póker (cinco cartas, contra Igli) ----------
const SUITS = ['♠', '♥', '♦', '♣'], RANKS = '23456789TJQKA';
function deck() { const d = []; for (const s of SUITS) for (let r = 0; r < 13; r++) d.push({ r, s }); for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; }
function cardTxt(c) { return (RANKS[c.r] === 'T' ? '10' : RANKS[c.r]) + c.s; }
function handVal(h) {
  const rs = h.map(c => c.r).sort((a, b) => b - a), cnt = {}; for (const r of rs) cnt[r] = (cnt[r] || 0) + 1;
  const groups = Object.entries(cnt).map(([r, n]) => [n, +r]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  const flush = h.every(c => c.s === h[0].s), uniq = [...new Set(rs)]; let straight = uniq.length === 5 && rs[0] - rs[4] === 4; if (uniq.join() === '12,3,2,1,0') straight = true;
  const cat = straight && flush ? 8 : groups[0][0] === 4 ? 7 : groups[0][0] === 3 && groups[1][0] === 2 ? 6 : flush ? 5 : straight ? 4 : groups[0][0] === 3 ? 3 : groups[0][0] === 2 && groups[1][0] === 2 ? 2 : groups[0][0] === 2 ? 1 : 0;
  return [cat, ...groups.map(g => g[1])];
}
const HAND_N = ['Carta alta', 'Pareja', 'Doble pareja', 'Trío', 'Escalera', 'Color', 'Full', 'Póker', 'Escalera de color'];
function cmpHand(a, b) { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] || 0) - (b[i] || 0); if (d) return d; } return 0; }
function pokerDlg() {
  openDlg({ name: 'Sala de póker · BET SMV', text: `Mesa de cinco cartas. En la mesa está Igli, como siempre. Ciega: ${betAmt} €.`, opts: [['Repartir', () => {
    if (!canBet()) return; const d = deck(), me = d.slice(0, 5), ig = d.slice(5, 10), vm = handVal(me), vi = handVal(ig);
    dlgText('Igli', `Tus cartas: ${me.map(cardTxt).join('  ')} (${HAND_N[vm[0]]}). Igli te mira: «${pickM(['Voy con todo, hermano.', 'Hoy me toca, lo noto.', 'Tú no sabes lo que llevo yo.'])}»`);
    setOpts([[`Ir (otros ${betAmt} €)`, () => { if (S.money < betAmt) return hint('No te llega', 2); S.money -= betAmt; updMoney(); const r = cmpHand(vm, vi);
      dlgText('Igli', `Igli enseña: ${ig.map(cardTxt).join('  ')} (${HAND_N[vi[0]]}). ` + (r > 0 ? `¡Ganas ${betAmt * 4} €! Igli: «Me has robado, eso es trampa».` : r < 0 ? 'Gana Igli. «¡JAJA! Esto va directo al club de la carretera».' : 'Empate. Os devolvéis lo vuestro.'));
      if (r > 0) payWin(betAmt * 4); else if (r === 0) payWin(betAmt * 2); else save(); setOpts([['Otra mano', pokerDlg], ['Me levanto', closeDlg]]); }],
    ['Retirarse', () => { save(); dlgText('Igli', '«Cobarde. Así no se hace uno rico.»'); setOpts([['Otra mano', pokerDlg], ['Me levanto', closeDlg]]); }]]);
  }], chipOpt(pokerDlg), ['Nada', closeDlg]] });
}

// ---------- apuestas deportivas (con supercuotas de El Valde) ----------
const RIVALES = ['CD Pelayos', 'Navas del Rey CF', 'CD Cadalso', 'Villa del Prado', 'Robledo de Chavela', 'Cenicientos CF', 'Aldea del Fresno', 'Chapinería'];
function matchesFor(day) {
  const R = seeded(day * 131 + 7), list = [], wd = day % 7;
  const valde = wd >= 5 ? true : R() < .35;
  if (valde) { const riv = RIVALES[Math.floor(R() * RIVALES.length)], p = .42 + R() * .14; list.push({ id: day + '-v', a: 'El Valde', b: riv, pA: p, pD: .25, super: true }); }
  for (let i = 0; i < 3; i++) { const a = RIVALES[Math.floor(R() * RIVALES.length)]; let b = RIVALES[Math.floor(R() * RIVALES.length)]; if (b === a) b = RIVALES[(RIVALES.indexOf(a) + 3) % RIVALES.length]; const p = .3 + R() * .35; list.push({ id: day + '-' + i, a, b, pA: p, pD: .24 }); }
  for (const m of list) { const pB = Math.max(.12, 1 - m.pA - m.pD), mg = m.super ? 1.35 : .92; m.o = [m.pA, m.pD, pB].map(p => Math.max(1.1, Math.round(mg / p * 100) / 100)); m.pB = pB; }
  return list;
}
function sportsBets() {
  S.bets = S.bets || []; const day = S.dayN || 0, list = matchesFor(day);
  const opts = [];
  for (const m of list) {
    const lab = (m.super ? 'SUPERCUOTA · ' : '') + `${m.a} – ${m.b}`;
    opts.push([lab + `  (1: ${m.o[0]} · X: ${m.o[1]} · 2: ${m.o[2]})`, () => {
      dlgText('BET SMV', `${m.a} – ${m.b}. Se juega esta tarde y se cobra mañana. Ficha: ${betAmt} €.${m.super ? ' Supercuota solo para el partido de El Valde.' : ''}`);
      setOpts([[`Gana ${m.a} (${m.o[0]})`, () => placeBet(m, 0)], [`Empate (${m.o[1]})`, () => placeBet(m, 1)], [`Gana ${m.b} (${m.o[2]})`, () => placeBet(m, 2)], chipOpt(sportsBets), ['Atrás', sportsBets]]);
    }]);
  }
  const pend = S.bets.filter(b => !b.res);
  opts.push(['Mis apuestas (' + pend.length + ' pendientes)', () => { dlgText('BET SMV', pend.length ? pend.map(b => `${b.lab}: ${['1', 'X', '2'][b.pick]} · ${b.amt} € a ${b.odd}`).join(' | ') : 'No tienes apuestas pendientes.'); setOpts([['Atrás', sportsBets]]); }]);
  opts.push(['Cerrar', closeDlg]);
  openDlg({ name: 'Apuestas deportivas · BET SMV', text: `Partidos de hoy (${DIAS[dow()]}). Ficha: ${betAmt} €.`, opts });
}
function placeBet(m, pick) {
  if (S.bets.some(b => b.mid === m.id && !b.res)) return dlgText('BET SMV', 'Ya tienes una apuesta en ese partido.');
  if (!canBet()) return; S.bets.push({ mid: m.id, day: S.dayN, pick, amt: betAmt, odd: m.o[pick], lab: `${m.a} – ${m.b}`, p: [m.pA, m.pD, m.pB] }); if (S.bets.length > 40) S.bets.splice(0, S.bets.length - 40); save();
  dlgText('BET SMV', `Apuesta hecha: ${betAmt} € a ${m.o[pick]}. Mañana sabrás si cobras.`); setOpts([['Otra apuesta', sportsBets], ['Cerrar', closeDlg]]);
}
function resolveBets() {
  if (!S.bets) return; let won = 0, lost = 0, msg = [];
  for (const b of S.bets) { if (b.res || b.day >= S.dayN) continue; const R = seeded(parseInt(b.mid) * 977 + b.mid.length * 13 + (b.mid.endsWith('v') ? 5 : b.mid.charCodeAt(b.mid.length - 1))); const x = R(); const out = x < b.p[0] ? 0 : x < b.p[0] + b.p[1] ? 1 : 2;
    b.res = out === b.pick ? 'win' : 'lose'; if (b.res === 'win') { const n = Math.round(b.amt * b.odd); won += n; S.money += n; } else lost += b.amt; msg.push(`${b.lab}: ${['1', 'X', '2'][out]}`); }
  if (msg.length) { updMoney(); save(); banner('BET SMV · resultados', won ? `¡Cobras ${won} €!` : 'No ha entrado ninguna', 3); hint(msg.join(' · '), 5); }
}

// ---------- el local BET SMV ----------
function buildBetSMV() {
  const C = POI.corredera; if (!C) return;
  const R = roomShell('betsmv', 29, 14, 10, '#0f3d2a', '#1b1b1b', '#0b0b0b'), G = R.G, ox = R.ox, oz = R.oz, y = IY;
  for (let i = 0; i < 14; i++) for (let j = 0; j < 10; j++) if ((i + j) % 2) G.box(ox - 6.5 + i, y + .004, oz - 4.5 + j, .5, .004, .5, 1, 0, col('#123d2b'));
  // ruleta
  G.box(ox - 4, y, oz - 1.5, 1.3, .8, .8, 1, 0, col('#3e2716'), col('#0b6e3a')); const wh = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .08, 24), new THREE.MeshLambertMaterial({ color: 0x5a2e14 })); wh.position.set(ox - 4.8, y + .85, oz - 1.5); scene.add(wh);
  const wt = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .09, 24), new THREE.MeshBasicMaterial({ color: 0xc62828 })); wt.position.copy(wh.position); scene.add(wt); BET.wheel = wh;
  // póker
  const pk = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, .08, 24), new THREE.MeshLambertMaterial({ color: 0x0b6e3a })); pk.position.set(ox + 3.6, y + .78, oz + 1.2); scene.add(pk);
  G.box(ox + 3.6, y, oz + 1.2, .25, .74, .25, 1, 0, col('#3e2716'));
  // pantallas de caballos y de deportes
  wallSign('CARRERAS EN DIRECTO\nRelámpago de Gredos 2.2 · El Muro 3.5 · Torito Bravo 4.0', ox - 3, y + 2.3, oz - 4.96, 0, 4.4, 1.3, '#fff', '#0d3b1e');
  const ms = matchesFor(S.dayN || 0).slice(0, 3).map(m => `${m.super ? '' : ''}${m.a} – ${m.b}  ${m.o.join(' / ')}`).join('\n');
  wallSign('APUESTAS DEPORTIVAS\n' + ms, ox + 3, y + 2.3, oz - 4.96, 0, 4.6, 1.5, '#ffe066', '#111');
  wallSign('BET SMV', ox, y + 3.05, oz - 4.96, 0, 2.4, .5, '#111', '#ffd23f');
  for (let i = 0; i < 3; i++) G.box(ox + 5.6, y, oz - 3 + i * 1.3, .35, 1.4, .45, 1, 0, col('#222'), col('#ffd23f')); // terminales
  finishRoom(R); for (const x of [-4, 0, 4]) glow(ox + x, y + 3.38, oz, 2, .25, 0xfff2c0);
  for (const [z, c] of [[-4.96, 0xffd23f], [4.96, 0x2fe7ff]]) { const n = new THREE.Mesh(new THREE.PlaneGeometry(13.8, .07), new THREE.MeshBasicMaterial({ color: c })); n.position.set(ox, y + 3.18, oz + z); if (z > 0) n.rotation.y = Math.PI; scene.add(n); }
  DOORS.push({ room: 'betsmv', x: ox - 4, z: oz - .4, r: 1.6, label: 'Ruleta', short: 'RULETA', act: ruletaDlg });
  DOORS.push({ room: 'betsmv', x: ox - 3, z: oz - 3.6, r: 1.8, label: 'Carreras de caballos', short: 'CABALLOS', act: caballosDlg });
  DOORS.push({ room: 'betsmv', x: ox + 3.6, z: oz + 2.6, r: 1.6, label: 'Sala de póker (contra Igli)', short: 'PÓKER', act: pokerDlg });
  DOORS.push({ room: 'betsmv', x: ox + 4.8, z: oz - 1.7, r: 1.8, label: 'Apuestas deportivas', short: 'APOSTAR', act: sportsBets });
  roomNPC('betsmv', ox + 3.6, oz + .1, 0, ['#6a1b9a', '#d9a066', '#263238', '#111'], 'Igli').talk = pokerDlg;
  roomNPC('betsmv', ox - 4, oz - 2.4, 0, ['#111', '#e0ac83', '#111', '#2b1d14'], 'Crupier').talk = ruletaDlg;
  for (const [x, z] of [[-2.6, -1.2], [-5.2, -.6], [5, -3.4], [4.6, 2.2], [2.3, 1.4], [-1.5, -3.6]]) roomNPC('betsmv', ox + x, oz + z, Math.random() * 6.28, [pickM(SHIRTS), pickM(SKINS), pickM(PANTS), pickM(['#111', '#bbb', '#2b1d14'])], null);
  ROOM_NAMES.betsmv = 'BET SMV · Casa de apuestas';
  placeDoor('betsmv', C.x + 4, C.z + 38, 'Entrar en BET SMV (casa de apuestas)', 'ENTRAR', () => enterRoom('betsmv'), 'BET SMV', 'rgba(15,61,42,.95)');
  HOURS.betsmv = { n: 'BET SMV', w: sch(ALLD, [[10, 26]]), t: 'todos los días 10:00–2:00' };
  POI.d_betsmv = { id: 'd_betsmv', name: 'BET SMV', x: DOORS_POS.betsmv.x, z: DOORS_POS.betsmv.z, kind: 'shop', rp: DOORS_POS.betsmv };
}
const BET = {};

// ---------- app betsmv en el móvil ----------
function wireBetApp() {
  const radio = document.querySelector('[data-app="radio"]'); if (!radio) return;
  const btn = document.createElement('button'); btn.className = 'app'; btn.dataset.app = 'bet'; btn.innerHTML = '<i style="background:#0f3d2a;color:#ffd23f;font-size:11px">BET</i>betsmv'; radio.after(btn);
  btn.onclick = () => { closePhone(); sportsBets(); };
}

// ---------- okupas: Kaka ----------
let kaka = null, okupaCops = [];
function ownedHouses() { return PROPS.filter(p => p.kind === 'casa' && S.props[p.id]); }
let okT = 30;
function updOkupa(dt) {
  if (S.okupa || S.mission || S.inside) return;
  okT -= dt; if (okT > 0) return; okT = 45;
  const hs = ownedHouses(); if (!hs.length) return;
  if (S.okupaDay === S.dayN) return;
  if (Math.random() < .08) { const h = pickM(hs); S.okupa = h.id; S.okupaDay = S.dayN; save(); banner('¡TE HAN OKUPADO LA CASA!', h.name + ' · Un tal Kaka se ha metido dentro', 4); uiSnd('fail'); }
}
function hookOkupa() {
  for (const pr of PROPS) {
    const d = DOORS.find(dd => dd.id === 'prop_' + pr.id); if (!d) continue; const act = d.act;
    d.act = () => { if (S.okupa === pr.id) return okupaDoor(pr); return act(); };
  }
}
function okupaDoor(pr) {
  if (S.mission && S.mission.id === 'okupa') return hint('Los agentes: «Espere fuera, que ya sale»', 2);
  openDlg({ name: 'Kaka (desde la ventana)', text: pickM(['¡Esta casa ahora es mía, colega! Ley de okupación, búscala.', '¿Qué miras? Aquí vivo yo ahora. Y la nevera también es mía.', 'Si entras te denuncio yo a ti. JAJAJA.']), opts: [
    ['Llamar a la Guardia Civil', () => { closeDlg(); startOkupa(pr); }],
    ['Echarle yo a hostias', () => dlgText('Kaka', '¡Allanamiento! ¡Socorro! Si me tocas, te denuncio y la casa es mía para siempre. Mejor ve al cuartel, que así no te comes tú el marrón.')],
    ['Ya volveré', closeDlg]] });
}
function startOkupa(pr) {
  const gc = POI.gc || POI.ayto; qPOI('q_cuartel', 'Cuartel de la Guardia Civil', gc.x, gc.z); POI.q_okupa = { id: 'q_okupa', name: pr.name, x: pr.x, z: pr.z, kind: 'q', rp: { x: pr.x, z: pr.z } };
  const m = { id: 'okupa', name: 'Fuera, Kaka', pay: 0, side: true, hidden: 1, steps: [
    { to: 'q_cuartel', txt: 'Ve al cuartel de la Guardia Civil a denunciar la okupación', k: 1.3, done: 'Los agentes vienen contigo. «Usted tranquilo, que esto lo arreglamos»' },
    { to: 'q_okupa', txt: 'Vuelve a tu casa con los agentes', k: 1.2, done: 'Los agentes sacan a Kaka a la calle…' },
    { txt: 'Los agentes miran para otro lado: «Ahí lo tiene, nosotros no hemos visto nada». Dale su merecido a Kaka', custom: { upd: () => okupaFight() } },
  ], after: () => { S.okupa = null; save(); clearOkupa(); banner('¡CASA RECUPERADA!', 'Kaka se va cojeando calle abajo', 3); } };
  const i0 = MISSIONS.findIndex(q => q.id === 'okupa'); if (i0 >= 0) MISSIONS.splice(i0, 1); MISSIONS.push(m); startSide(m);
}
function okupaFight() {
  const pr = PROPS.find(p => p.id === S.okupa); if (!pr) return true;
  if (!kaka) {
    kaka = newPelayero(pr.x + 2, pr.z + 1, false); kaka.gang = false; kaka.okupa = true; kaka.hp = 110; kaka.st = 'fight';
    for (const ch of [...kaka.g.children]) if (ch.isSprite) kaka.g.remove(ch);
    const nm = textSprite('Kaka', .32, '#fff', 'rgba(120,60,0,.85)'); nm.position.y = 2.2; kaka.g.add(nm);
    for (const s of [-1, 1]) { const g = personMesh('#2f5d3a', pickM(SKINS), '#2f5d3a', '#111', { cap: '#2f5d3a' }); backLabel(g, true); g.position.set(pr.x + s * 3, hgt(pr.x + s * 3, pr.z - 2), pr.z - 2); g.rotation.y = s * 1.2; scene.add(g); okupaCops.push(g); }
    S.okupaFight = true; hint('Kaka: «¡Esto es abuso policial!» · Agente: «¿Qué abuso? Si estamos aquí de paseo»', 3.5);
  }
  return kaka.st === 'down';
}
function clearOkupa() { S.okupaFight = false; for (const g of okupaCops) scene.remove(g); okupaCops = []; if (kaka) { const i = brawlers.indexOf(kaka); if (i >= 0) brawlers.splice(i, 1); scene.remove(kaka.g); kaka = null; } }
function hookCrimeOkupa() { const oc = crime; crime = (n, sev) => { if (S.okupaFight) return; return oc(n, sev); }; }

// ---------- Talleres Pasa y Monta (antes Autos Valdeiglesias), entre el Dia y el Mercadona ----------
function moveDealer() {
  const d = DOORS.find(dd => dd.id === 'dealer'); if (!d) return;
  const o0 = { x: d.x, z: d.z }; for (const o of [...scene.children]) { if ((o.isGroup || o.isMesh) && !cars.some(c => c.mesh === o) && Math.hypot(o.position.x - o0.x, o.position.z - o0.z) < 11 && Math.abs(o.position.y - hgt(o0.x, o0.z)) < 4 && (o.position.x || o.position.z)) scene.remove(o); }
  const p = roadPointNear({ x: -858, z: 317 }); d.x = p.x; d.z = p.z; Object.defineProperty(d, 'label', { value: 'Talleres Pasa y Monta (coches)', writable: true, configurable: true }); DOORS_POS.dealer = p;
  if (POI.d_dealer) { POI.d_dealer.x = p.x; POI.d_dealer.z = p.z; POI.d_dealer.rp = p; POI.d_dealer.name = 'Talleres Pasa y Monta'; }
  // quita el cartel y los coches viejos y pone los nuevos
  const old = { x: d.x, z: d.z };
  const g = new THREE.Group(), y = hgt(p.x, p.z);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, .08, 6, 28), new THREE.MeshBasicMaterial({ color: 0xf1c40f })); ring.rotation.x = Math.PI / 2; ring.position.y = .1; g.add(ring);
  const sp = textSprite('TALLERES PASA Y MONTA', .75, '#111', 'rgba(241,196,15,.95)'); sp.position.y = 3.3; g.add(sp); g.position.set(p.x, y, p.z); scene.add(g);
  const r = nearSeg(p.x, p.z, 40, s => s.drive); if (r) { const s = r.s; for (let i = 0; i < 3; i++) { const c = CARSHOP[i + 1], m = new THREE.Mesh(carGeo2(c.color, c.v), matV); const off = s.w / 2 + 4.5, along = (i - 1) * 5; m.position.set(p.x + s.dx * along - s.dz * off, y + .3, p.z + s.dz * along + s.dx * off); m.rotation.y = Math.atan2(s.dx, s.dz) + Math.PI / 2; scene.add(m); } }
}

// ---------- La Lola: un ser andante ----------
let lolaT = 0;
function updLola(dt) {
  const l = chr('lola'); if (!l) return; lolaT -= dt; if (lolaT > 0) return; lolaT = mr(60, 120);
  if (Math.hypot(player.x - l.x, player.z - l.z) < 70 || l.talking) { lolaT = 15; return; }
  const spots = ['corredera', 'corredera', 'corredera', 'plazareal', 'iglesia', 'ayto', 'supeco', 'bola2', 'estacion', 'toros', 'salud', 'd_kebab', 'd_mercadona'].map(k => POI[k]).filter(Boolean);
  const t = pickM(spots), q = roadPointNear({ x: t.x + mr(-12, 12), z: t.z + mr(-12, 12) });
  l.x = l.hx = q.x; l.z = l.hz = q.z; l.g.position.set(q.x, hgt(q.x, q.z) + .08, q.z);
}

// ---------- arranque y bucle ----------
function buildBlock22() {
  try { const sv = JSON.parse(localStorage.getItem('valdeiglesias') || '{}'); for (const k of ['bets', 'okupa', 'okupaDay']) if (sv[k] !== undefined) S[k] = sv[k]; } catch (e) { }
  rebuildBikes(); renameMarquesina(); buildBetSMV(); wireBetApp(); hookOkupa(); hookCrimeOkupa(); moveDealer(); wrapDoorHours();
  if (window.__game) Object.assign(window.__game, { sportsBets, resolveBets, matchesFor, handVal, startOkupa, PROPS });
}
let betDay = null;
function updBlock22(dt) {
  if (betDay !== S.dayN) { betDay = S.dayN; resolveBets(); }
  updOkupa(dt); updLola(dt);
}


// =====================================================================
//  BLOQUE 23 · Super Alimentación Ayu (La Marquesina), Biblioteca Municipal,
//  rasca de verdad (se rasca con el dedo), menú e inventario más sencillos
// =====================================================================

// ---------- apuestas: partidos sin equipos repetidos ----------
matchesFor = (function (orig) {
  return function (day) {
    const R = seeded(day * 131 + 7), pool = RIVALES.slice(); for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const wd = ((day % 7) + 7) % 7, list = [], valde = wd >= 5 || R() < .35;
    if (valde) list.push({ id: day + '-v', a: 'El Valde', b: pool.pop(), pA: .42 + R() * .14, pD: .25, super: true });
    for (let i = 0; i < 3; i++) list.push({ id: day + '-' + i, a: pool.pop(), b: pool.pop(), pA: .3 + R() * .35, pD: .24 });
    for (const m of list) { const pB = Math.max(.12, 1 - m.pA - m.pD), mg = m.super ? 1.35 : .92; m.o = [m.pA, m.pD, pB].map(p => Math.max(1.1, Math.round(mg / p * 100) / 100)); m.pB = pB; }
    return list;
  };
})(matchesFor);

// ---------- Super Alimentación Ayu ----------
SHOPS.ayu = { t: 'Super Alimentación Ayu', sub: 'Chuches, bebidas, hielo… y abierto hasta tarde', items: ['chuches', 'patatas', 'pan', 'refresco', 'bebidaE', 'agua', 'cerveza', 'litrona', 'tabaco', 'mechero', 'rasca'] };
function buildAyu() {
  const C = POI.corredera; if (!C) return;
  const R = roomShell('ayu', 30, 6, 14, '#f4f4f0', '#e3d6c3', '#f7f7f4'), G = R.G, ox = R.ox, oz = R.oz, y = IY;
  const prod = ['#e53935', '#fdd835', '#43a047', '#1e88e5', '#fb8c00', '#8e24aa', '#ec407a', '#6d4c41', '#00acc1', '#ffffff'];
  // pared izquierda: estanterías llenas de todo
  for (let i = 0; i < 4; i++) shelf(G, ox - 2.8, oz - 5.5 + i * 3.1, Math.PI / 2, 3, 2.2, .45, 5, prod, '#cfd8dc');
  // pared derecha: los cajoncitos rosas de chuches y encima las cajas de patatas
  for (let r = 0; r < 4; r++) for (let c = 0; c < 18; c++) { const z = oz - 6.2 + c * .62, yy = y + .25 + r * .38;
    G.box(ox + 2.85, yy, z, .12, .34, .29, 1, 0, col('#e91e63'), col('#f06292')); G.box(ox + 2.72, yy + .05, z, .01, .22, .24, 1, 0, col(pickM(['#fff59d', '#f8bbd0', '#c8e6c9', '#b3e5fc', '#ffccbc']))); }
  for (let c = 0; c < 12; c++) G.box(ox + 2.75, y + 1.8, oz - 6 + c * .95, .22, .45, .42, 1, 0, col(pickM(['#fdd835', '#ec407a', '#4fc3f7', '#ffb300', '#7cb342'])));
  G.box(ox + 2.75, y + 1.68, oz, .3, .02, 6.9, 1, 0, col('#eceff1')); G.box(ox + 2.75, y + 1.7 + .5, oz, .3, .02, 6.9, 1, 0, col('#eceff1'));
  // centro: arcones congeladores, la caja y las bandejas de pan
  G.box(ox - .4, y, oz + 1.5, .55, .85, 1, 1, 0, col('#ffffff'), col('#c62828')); G.box(ox - .4, y, oz - .8, .55, .85, 1, 1, 0, col('#1565c0'), col('#e3f2fd'));
  G.box(ox - .2, y, oz + 4.6, 1.1, 1, .5, 1, 0, col('#8d6e63'), col('#efebe9')); // mostrador
  for (let i = 0; i < 3; i++) { G.box(ox - .9 + i * .55, y + 1, oz + 4.55, .24, .08, .2, 1, 0, col('#d7ccc8')); G.box(ox - .9 + i * .55, y + 1.08, oz + 4.55, .2, .05, .16, 1, 0, col('#e0a96d')); }
  for (let i = 0; i < 3; i++) G.box(ox - 1.3 + i * .6, y, oz + 3.2, .28, .3, .22, 1, 0, col('#c8a26a')); // cajas «la emilita»
  // árbol de Navidad, máquina de bolas en la entrada
  G.box(ox + 1.4, y, oz - 5.2, .5, .1, .5, 1, 0, col('#5d4037')); for (let k = 0; k < 4; k++) G.box(ox + 1.4, y + .1 + k * .35, oz - 5.2, .45 - k * .1, .35, .45 - k * .1, 1, 0, col('#2e7d32'));
  G.box(ox + 2.1, y, oz + 6.2, .18, .9, .18, 1, 0, col('#c62828')); const gb = new THREE.Mesh(new THREE.SphereGeometry(.22, 12, 10), new THREE.MeshLambertMaterial({ color: 0xbfe7ff, transparent: true, opacity: .7 })); gb.position.set(ox + 2.1, y + 1.12, oz + 6.2); scene.add(gb);
  finishRoom(R); for (let i = 0; i < 4; i++) glow(ox, y + 3.38, oz - 5 + i * 3.3, 1.2, .6, 0xffffff);
  // gorras y riñoneras colgadas del techo
  for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.13, 8, 6, 0, 6.28, 0, 1.6), new THREE.MeshLambertMaterial({ color: new THREE.Color(pickM(['#212121', '#90a4ae', '#ec407a', '#cddc39', '#1976d2', '#fafafa'])) })); m.position.set(ox + 1.6, y + 2.75, oz - 4 + i * .55); scene.add(m); }
  // ventilador de techo
  const fan = new THREE.Mesh(new THREE.BoxGeometry(1.4, .02, .14), new THREE.MeshLambertMaterial({ color: 0xffffff })); fan.position.set(ox - .6, y + 3.1, oz - 2); scene.add(fan); AYU.fan = fan;
  wallSign('SUPER ALIMENTACION AYU', ox, y + 2.9, oz - 6.97, 0, 4, .45, '#ffe066', '#d50000');
  shopNPC('ayu', ox - .2, oz + 4, Math.PI, ['#455a64', '#d9a066', '#263238', '#111'], 'Ayu', ['¿Qué te pongo? Hay chuches a granel, a 0,50 la bolsa.', 'Hielo, bebidas frías, lo que quieras. Abro hasta tarde.', 'Coge cesta, coge cesta.'], 'ayu');
  for (let i = 0; i < 3; i++) roomNPC('ayu', ox + mr(-1, 1.2), oz + mr(-5, 2), Math.random() * 6.28, [pickM(SHIRTS), pickM(SKINS), pickM(PANTS), pickM(['#111', '#2b1d14', '#c9a227'])], null);
  ROOM_NAMES.ayu = 'Super Alimentación Ayu';
  placeDoor('ayu', C.x - 14, C.z + 6, 'Entrar en Super Alimentación Ayu', 'ENTRAR', () => enterRoom('ayu'), 'SUPER ALIMENTACION AYU', 'rgba(213,0,0,.95)');
  const sp = DOORS.find(d => d.id === 'ayu'); if (sp && sp.g) for (const ch of sp.g.children) if (ch.isSprite) ch.material.color = new THREE.Color(1, 1, 1);
  HOURS.ayu = { n: 'Super Alimentación Ayu', w: sch(ALLD, [[9, 24.5]]), t: 'todos los días 9:00–0:30' };
  POI.d_ayu = { id: 'd_ayu', name: 'Super Alimentación Ayu', x: DOORS_POS.ayu.x, z: DOORS_POS.ayu.z, kind: 'shop', rp: DOORS_POS.ayu };
}
const AYU = {};

// ---------- Biblioteca Municipal Miguel Hernández ----------
const LIBROS = ['«Crónicas del Pantano», tomo II', '«Historia del castillo de la Coracera»', '«Cómo ligar en Pelayos sin morir en el intento»', '«Recetas de la abuela de Gary»', '«El Valde: cien años de goles»', '«Guía secreta de las Costaneras»', '«Poesía para corazones de la Corredera»'];
function buildBiblio() {
  const B = POI.biblio; if (!B) return;
  const R = roomShell('biblio', 31, 14, 12, '#f5f4f0', '#efe6da', '#f7f7f4'), G = R.G, ox = R.ox, oz = R.oz, y = IY;
  for (let i = -6; i <= 6; i += 2) G.box(ox, y + .004, oz + i * .9 + .2, 7, .004, .45, 1, 0, col('#8f5a58')); // terrazo a rayas rojas y blancas
  for (let i = 0; i < 6; i++) { const x = ox - 6 + i * 2.4; G.box(x, y + 3.05, oz, .08, .1, 5.9, 1, 0, col('#4e342e')); G.box(x, y + 2.75, oz - 2.5, .06, .06, 1.6, 1, 0, col('#4e342e')); G.box(x, y + 2.75, oz + 2.5, .06, .06, 1.6, 1, 0, col('#4e342e')); } // cerchas de hierro
  const books = ['#c62828', '#1565c0', '#2e7d32', '#f9a825', '#6a1b9a', '#37474f', '#ef6c00', '#ffffff', '#00838f'];
  for (let i = 0; i < 5; i++) shelf(G, ox - 6.8, oz - 4.5 + i * 2.2, Math.PI / 2, 2, 2.1, .35, 5, books, '#dcdcdc'); // estanterías de la pared
  for (let i = 0; i < 4; i++) shelf(G, ox - 4 + i * 2.6, oz - 5.8, 0, 2.3, 2.1, .35, 5, books, '#dcdcdc');
  for (const x of [-2, 1.2]) { G.box(x + ox, y, oz - .6, 1.1, .9, .35, 1, 0, col('#e0e0e0'), col('#f5f5f5')); for (let k = 0; k < 14; k++) G.box(ox + x - 1 + k * .15, y + .55, oz - .6, .06, .28, .24, 1, 0, col(pickM(books))); } // islas bajas
  // mesas de madera con sillas
  for (const [x, z] of [[-3.5, 2.6], [-.5, 2.6], [2.5, 2.6], [-3.5, 4.6]]) { G.box(ox + x, y, oz + z, .9, .74, .55, 1, 0, col('#d4a373'), col('#deb887')); for (const s of [-1, 1]) for (const d of [-.45, .45]) G.box(ox + x + d, y, oz + z + s * .75, .2, .45, .2, 1, 0, col('#c9a06b')); }
  // fila de ordenadores junto a las ventanas con persianas amarillas
  for (let i = 0; i < 5; i++) { const z = oz - 3.6 + i * 1.3; G.box(ox + 6.5, y, z, .4, .74, .55, 1, 0, col('#d4a373'), col('#deb887')); G.box(ox + 6.55, y + .74, z, .05, .32, .42, 1, 0, col('#111')); G.box(ox + 6.2, y, z, .2, .45, .2, 1, 0, col('#c9a06b')); }
  for (let i = 0; i < 3; i++) G.box(ox + 6.96, y + 1.2, oz - 3 + i * 2.6, .02, 1.3, 1.6, 1, 0, col('#fbc02d')); // persianas amarillas
  // sillones grises
  for (const x of [-1, 1]) { G.box(ox + x * .8, y, oz + 4.8, .32, .45, .32, 1, 0, col('#9e9e9e')); G.box(ox + x * .8, y + .45, oz + 5.1, .32, .5, .06, 1, 0, col('#9e9e9e')); }
  G.box(ox + 4.5, y, oz + 4.4, .8, .95, .4, 1, 0, col('#d4a373'), col('#efebe9')); // mostrador de préstamo
  finishRoom(R); for (let i = 0; i < 5; i++) glow(ox - 5 + i * 2.5, y + 3.38, oz, .2, 5, 0xffffff);
  wallSign('periódicos y revistas', ox, y + 2.55, oz - 5.97, 0, 2.8, .45, '#1565c0', '#ffffff');
  wallSign('BIBLIOTECA MUNICIPAL\nMiguel Hernández', ox + 3.5, y + 2.55, oz - 5.97, 0, 2.6, .7, '#fff', '#8f3b2b');
  const lib = roomNPC('biblio', ox + 4.5, oz + 3.9, 0, ['#6d4c41', '#f1c9a5', '#37474f', '#bbb'], 'La bibliotecaria');
  lib.talk = () => openDlg({ name: 'La bibliotecaria', text: pickM(['¡Shhh! Aquí se viene a leer.', 'Bienvenido. El carné es gratis, ¿sabes?', 'Los ordenadores son para buscar cosas de clase, no para ver vídeos.']), opts: [
    ['Leer un rato (1 hora)', () => { closeDlg(); skipHours(1); S.sta = Math.min(100, (S.sta || 0) + 1); save(); hint('Lees ' + pickM(LIBROS) + '. Te sientes un poco más listo.', 3.5); }],
    ['Usar un ordenador', () => dlgText('La bibliotecaria', pickM(['Te quedan 30 minutos. Y nada de apuestas, que te veo.', 'Buscas «cómo ganar en BET SMV». La bibliotecaria te mira mal.', 'Ves los resultados de El Valde. Han ganado. ¡Bien!']))],
    ['Me voy', closeDlg]] });
  for (const [x, z] of [[-3.5, 1.9], [2.5, 3.3], [6.2, -2.3], [-.5, 1.9]]) roomNPC('biblio', ox + x, oz + z, z < 2.6 ? 0 : Math.PI, [pickM(SHIRTS), pickM(SKINS), pickM(PANTS), pickM(['#111', '#2b1d14', '#bbb'])], null);
  ROOM_NAMES.biblio = 'Biblioteca Municipal Miguel Hernández';
  placeDoor('biblio', B.x, B.z, 'Entrar en la Biblioteca Municipal', 'ENTRAR', () => enterRoom('biblio'), 'BIBLIOTECA MUNICIPAL', 'rgba(143,59,43,.92)');
  HOURS.biblio = { n: 'Biblioteca Municipal', w: sch([0, 1, 2, 3, 4], [[9, 14], [16, 20.5]], [5], [[10, 14]]), t: 'lun–vie 9:00–14:00 y 16:00–20:30 · sáb 10:00–14:00' };
}

// ---------- rasca de verdad ----------
const RASCA_SYM = [['cherry', 2], ['bell', 5], ['star', 20], ['coins', 100], ['crown', 500]];
let rascaUI = null;
function openRasca() {
  if (!rascaUI) {
    rascaUI = document.createElement('div'); rascaUI.id = 'rascaUI';
    rascaUI.innerHTML = '<div class="rc"><div class="rt">RASCA Y GANA · San Martín</div><div class="rs">Tres iguales y te llevas el premio</div><div class="rw"><div id="rGrid"></div><canvas id="rCan" width="300" height="300"></canvas></div><div id="rMsg">Rasca con el dedo o con el ratón</div><div class="rb"><button id="rAll">Destapar todo</button><button id="rOk">Cerrar</button></div></div>';
    document.body.appendChild(rascaUI);
    const st = document.createElement('style'); st.textContent = `#rascaUI{position:fixed;inset:0;z-index:40;background:#000a;display:none;align-items:center;justify-content:center}#rascaUI.on{display:flex}#rascaUI .rc{background:linear-gradient(160deg,#ffd23f,#ff7043);border-radius:16px;padding:14px;width:min(340px,92vw);text-align:center;color:#3b1d00;box-shadow:0 8px 30px #0008}#rascaUI .rt{font-weight:900;font-size:20px}#rascaUI .rs{font-size:13px;margin-bottom:8px}#rascaUI .rw{position:relative;width:100%;aspect-ratio:1;border-radius:10px;overflow:hidden;background:#fff8e1;touch-action:none}#rGrid{position:absolute;inset:0;display:grid;grid-template-columns:repeat(3,1fr);font-size:min(14vw,58px);align-items:center;justify-items:center}#rCan{position:absolute;inset:0;width:100%;height:100%;cursor:crosshair;touch-action:none}#rMsg{font-weight:800;margin:8px 0;min-height:22px}#rascaUI .rb{display:flex;gap:8px;justify-content:center}#rascaUI button{border:0;border-radius:10px;padding:10px 16px;font-weight:800;font-size:15px;background:#3b1d00;color:#fff}#rOk{background:#fff!important;color:#3b1d00!important}`;
    document.head.appendChild(st);
    const cv = $('rCan'), g = cv.getContext('2d');
    let down = false;
    const scratch = e => { if (!down || rascaUI.done) return; const r = cv.getBoundingClientRect(), p = e.touches ? e.touches[0] : e; const x = (p.clientX - r.left) / r.width * 300, y = (p.clientY - r.top) / r.height * 300;
      g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); rascaUI.n = (rascaUI.n || 0) + 1; if (rascaUI.n % 12 === 0) checkRasca(); e.preventDefault(); };
    cv.addEventListener('pointerdown', e => { down = true; cv.setPointerCapture(e.pointerId); scratch(e); });
    cv.addEventListener('pointermove', scratch); cv.addEventListener('pointerup', () => { down = false; checkRasca(); });
    $('rAll').onclick = () => { g.clearRect(0, 0, 300, 300); checkRasca(true); };
    $('rOk').onclick = () => { if (!rascaUI.done) { g.clearRect(0, 0, 300, 300); checkRasca(true); } rascaUI.classList.remove('on'); };
  }
  // el premio se decide antes de rascar, como en los de verdad
  const w = Math.random(), win = w < .015 ? 4 : w < .04 ? 3 : w < .12 ? 2 : w < .3 ? 1 : w < .45 ? 0 : -1;
  const cells = []; if (win >= 0) cells.push(win, win, win);
  while (cells.length < 9) { const s = Math.floor(Math.random() * 5); if (cells.filter(c => c === s).length < 2) cells.push(s); }
  for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
  rascaUI.prize = win >= 0 ? RASCA_SYM[win][1] : 0; rascaUI.done = false; rascaUI.n = 0;
  $('rGrid').innerHTML = cells.map(c => `<span>${ico(RASCA_SYM[c][0])}</span>`).join(''); $('rMsg').textContent = 'Rasca con el dedo o con el ratón';
  const g = $('rCan').getContext('2d'); g.globalCompositeOperation = 'source-over'; const gr = g.createLinearGradient(0, 0, 300, 300); gr.addColorStop(0, '#b0b6bb'); gr.addColorStop(.5, '#e6e9eb'); gr.addColorStop(1, '#9aa1a6');
  g.fillStyle = gr; g.fillRect(0, 0, 300, 300); g.fillStyle = '#7b8287'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.fillText('RASCA AQUÍ', 150, 158);
  rascaUI.classList.add('on'); if (document.pointerLockElement) document.exitPointerLock();
}
function checkRasca(force) {
  if (rascaUI.done) return; const d = $('rCan').getContext('2d').getImageData(0, 0, 300, 300).data; let clear = 0; for (let i = 3; i < d.length; i += 64) if (d[i] === 0) clear++;
  if (!force && clear / (d.length / 64) < .62) return;
  rascaUI.done = true; $('rCan').getContext('2d').clearRect(0, 0, 300, 300);
  const p = rascaUI.prize; if (p) { S.money += p; updMoney(); uiSnd('cash'); } save();
  $('rMsg').textContent = p ? `¡PREMIO! +${p} €` : 'Nada… ¡el próximo seguro!';
}
useItem = (function (orig) { return function (id) { if (id === 'rasca' && S.inv.rasca) { S.inv.rasca--; if (!S.inv.rasca) delete S.inv.rasca; save(); if (typeof renderInv === 'function') try { renderInv(); } catch (e) { } return openRasca(); } return orig(id); }; })(useItem);

// ---------- menú e inventario más sencillos ----------
function simpleMenu() {
  document.querySelectorAll('[data-ico]').forEach(e => { e.innerHTML = ico(e.dataset.ico) + e.innerHTML; });
  const M = $('menu'); if (!M) return;
  const main = [['mMap', 'map', 'Mapa'], ['mMis', 'star', 'Misiones'], ['mInv', 'backpack', 'Mochila'], ['mPhone', 'smartphone', 'Móvil']];
  for (const [id, ic, t] of main) { const b = $(id); if (b) { b.innerHTML = `<i>${ico(ic)}</i><span>${t}</span>`; b.classList.add('mMain'); } }
  const more = document.createElement('div'); more.id = 'mMore';
  for (const b of [...M.querySelectorAll('button')]) if (b.id !== 'mTog' && !b.classList.contains('mMain')) more.appendChild(b);
  const tog = document.createElement('button'); tog.id = 'mSet'; tog.className = 'mMain'; tog.innerHTML = '<i>' + ico('settings') + '</i><span>Ajustes</span>'; tog.onclick = e => { e.stopPropagation(); M.classList.toggle('more'); };
  M.appendChild(tog); M.appendChild(more);
  // el panel de ajustes se cierra al elegir algo, al tocar fuera o con Escape
  more.addEventListener('click', () => M.classList.remove('more'));
  document.addEventListener('pointerdown', e => { if (M.classList.contains('more') && !M.contains(e.target)) M.classList.remove('more'); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && M.classList.contains('more')) { M.classList.remove('more'); e.stopPropagation(); } }, true);
  const st = document.createElement('style'); st.textContent = `
#menu .mMain{display:inline-flex!important;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:64px;min-height:56px;font-size:12px}
#menu .mMain i{font-style:normal;font-size:22px;line-height:1}
#mMore{display:none;flex-wrap:wrap;gap:6px;max-width:360px}
#menu .mMain{align-self:flex-start;width:76px;flex:0 0 auto}
body:not(.touch) #menu{display:flex;flex-direction:row;flex-wrap:wrap;align-items:flex-start;max-width:min(96vw,420px)}
body:not(.touch) #menu #mTog{display:none}
body:not(.touch) #menu.more #mMore{flex-basis:100%}
#menu.more #mMore{display:flex}
#mMore button{display:block!important;flex:1 1 140px;min-height:44px;font-size:14px}
body:not(.touch) #menu{flex-wrap:wrap;justify-content:center;max-width:min(96vw,720px)}
body:not(.touch) #menu.more #mMore{width:100%;max-width:none;justify-content:center}
.touch #menu .mMain{display:none!important}
.touch.menuopen #menu{display:grid;grid-template-columns:repeat(5,auto);gap:8px;align-items:start}
.touch.menuopen #menu #mTog{grid-column:1/-1;justify-self:start}
.touch.menuopen #menu .mMain{display:inline-flex!important;min-width:68px;min-height:64px}
.touch.menuopen #menu #mMore{grid-column:1/-1}
@media (max-width:420px){.touch.menuopen #menu{grid-template-columns:repeat(3,auto)}}
#invL .icard{min-height:96px;justify-content:center}#invL .icard i{font-size:34px}#invL .icard b{font-size:15px}
#invL .itab{font-size:16px;padding:12px 6px}
.ico{width:1em;height:1em;vertical-align:-.15em;flex:none}
#menu .mMain i .ico{width:24px;height:24px}
#invL .icard i .ico{width:34px;height:34px;stroke-width:1.75}
#wheel .wsl i .ico{width:26px;height:26px}
#rGrid span .ico{width:56%;height:56%}
[data-ico] > .ico{width:1.25em;height:1.25em}
/* barra de menú: arriba en el centro en PC, con el panel de ajustes debajo */
body:not(.touch) #menu{left:50%!important;transform:translateX(-50%)!important;top:max(8px,env(safe-area-inset-top))!important;flex-direction:row!important;flex-wrap:nowrap!important;gap:6px!important;background:none!important;padding:0!important;max-width:none!important;overflow:visible!important}
#menu .mMain{background:linear-gradient(#1b1e26f0,#101218f0)!important;border:1px solid #ffffff2e!important;border-radius:12px!important;color:#f3f3f3;width:68px!important;min-width:0!important;min-height:58px!important;box-shadow:0 4px 14px #0007;transition:transform .12s,border-color .12s,background .12s}
#menu .mMain span{font-size:12px;font-weight:700;letter-spacing:.02em}
#menu .mMain:hover{border-color:#ffd23f!important;transform:translateY(-1px)}
#menu .mMain:active{transform:scale(.96)}
#menu.more #mSet{border-color:#ffd23f!important;color:#ffd23f}
body:not(.touch) #mMore{position:absolute;top:calc(100% + 8px);left:50%;transform:translateX(-50%);width:340px;max-width:92vw;display:none;grid-template-columns:1fr 1fr;gap:6px!important;padding:10px;background:#101218f5;border:1px solid #ffffff2e;border-radius:14px;box-shadow:0 12px 32px #000a;flex-basis:auto!important}
body:not(.touch) #menu.more #mMore{display:grid!important;width:340px!important}
#mMore button{display:flex!important;align-items:center;justify-content:space-between;gap:8px;min-height:44px;padding:8px 12px!important;background:#ffffff0d!important;border:1px solid #ffffff1f!important;border-radius:10px!important;font-size:14px!important;text-align:left;color:#eee}
#mMore button:hover{background:#ffffff1f!important;border-color:#ffd23f99!important}
#mMore button:last-child:nth-child(odd){grid-column:1/-1}
.touch.menuopen #menu{background:#101218f7!important;border:1px solid #ffffff24;box-shadow:0 12px 32px #000a}`;
  document.head.appendChild(st);
}
function simpleInv() {
  // tres pestañas en vez de cinco: Armas, Consumir y Otros
  const merged = { droga: 'consumir', comida: 'consumir', bebida: 'consumir' };
  for (const k of Object.keys(CAT)) delete CAT[k]; CAT.armas = 'Armas'; CAT.consumir = 'Comer, beber y lo otro'; CAT.otro = 'Otros';
  const oR = renderInv;
  renderInv = function () {
    if (!CAT[invTab17()]) setInvTab17('armas');
    const saved = {}; for (const id in ITEMS) { const k = ITEMS[id].k; if (merged[k]) { saved[id] = k; ITEMS[id].k = 'consumir'; } }
    try { oR(); } finally { for (const id in saved) ITEMS[id].k = saved[id]; }
  };
}
function invTab17() { try { return invTab; } catch (e) { return 'armas'; } }
function setInvTab17(v) { try { invTab = v; } catch (e) { } }

// ---------- arranque y bucle ----------
function buildBlock23() { buildAyu(); buildBiblio(); simpleMenu(); simpleInv(); wrapDoorHours(); if (window.__game) Object.assign(window.__game, { openRasca, matchesFor }); }
function updBlock23(dt) { if (AYU.fan && S.inside === 'ayu') AYU.fan.rotation.y += dt * 6; }


// =====================================================================
//  BLOQUE 25 · todos los comercios del pueblo, la Nave, cabina de DJ
//  jugable, COPE Pinares en la radio, batalla de gallos, Furti «umm»,
//  nivel gánster más difícil, Juanjo y sus drogas, fiestas en Pelayos,
//  baño y puerta en las fiestas, Congui y Yisus (graffitis)
// =====================================================================

// ---------------------------------------------------------------------
//  1 · COMERCIOS, BARES Y ESTABLECIMIENTOS (sacados de Google Maps y OSM)
// ---------------------------------------------------------------------
const PLACES = [
  ['La Esquinita de Tay', 40.361737, -4.398399, 'rest'], ['Bioko Taberna', 40.361606, -4.399223, 'rest'], ['Bar BB', 40.361103, -4.400544, 'bar'],
  ['Punto Kfé', 40.359227, -4.4071, 'bar'], ['Bar La Plaza', 40.361589, -4.398405, 'bar'], ['Bar Cafetería Muñoz', 40.361017, -4.40106, 'bar'],
  ['Bar Restaurante Casa Pepe', 40.361152, -4.403209, 'rest'], ['Zipi Bar', 40.3617, -4.403317, 'bar'], ['Cafetería Sol', 40.363098, -4.403447, 'bar'],
  ['Eneldo Nature', 40.358578, -4.392624, 'rest'], ['Bar Poincaré', 40.360985, -4.40091, 'bar'], ['Massa Smash Burger', 40.361701, -4.399865, 'rest'],
  ['La Parrilla de Corona', 40.361677, -4.399951, 'rest'], ['La Reserva', 40.361585, -4.399997, 'bar'], ['Restaurante 7 Capillas', 40.362585, -4.399122, 'rest'],
  ['Kiosko La Estación', 40.365287, -4.396337, 'bar'], ['Café Burguer El Castillo', 40.362661, -4.402589, 'rest'], ['Bar Lady Anais', 40.361105, -4.404209, 'bar'],
  ['Bar La Estación', 40.360483, -4.395952, 'bar'], ['Bar El Burladero', 40.361131, -4.401395, 'bar'], ['Bar Rikura', 40.361657, -4.398356, 'bar'],
  ['La Toscana Pasta & Pizza', 40.361466, -4.398254, 'rest'], ['Marcus Pizza', 40.361723, -4.396263, 'rest'], ['La Solana', 40.360864, -4.400341, 'bar'],
  ['Restaurante Diamante Rojo', 40.361102, -4.403072, 'rest'], ['Hamburguesería Adaros', 40.361056, -4.400036, 'rest'], ['Coffee Fénix', 40.359358, -4.406472, 'bar'],
  ['Vinoteca Offerendus', 40.366662, -4.398402, 'bar'], ['Pak España Döner Kebab', 40.361094, -4.401315, 'rest'], ['El Tejar', 40.361159, -4.4033266, 'rest'],
  ['A Porta Gayola', 40.361046, -4.4027439, 'rest'], ['Casa Paco', 40.3611828, -4.400586, 'rest'], ['Bar Willy', 40.3615858, -4.3983702, 'bar'],
  ['Rodo\'s', 40.3612858, -4.3983722, 'bar'], ['Augusto', 40.361595, -4.3982411, 'rest'], ['El Pijama', 40.3616836, -4.4034301, 'bar'], ['Bar David-Araceli', 40.3632075, -4.3990542, 'bar'],
  ['Pastelería Dulces Caprichos', 40.363907, -4.398763, 'food'], ['Antojos de Laurita', 40.361263, -4.400288, 'food'], ['Serrano Chocolatería', 40.36217, -4.39982, 'food'],
  ['Supermercado Covirán', 40.36159, -4.39941, 'food'], ['La Despensa Express', 40.36163, -4.4008, 'food'], ['Alimentación Lili', 40.36343, -4.39967, 'food'],
  ['San Martín Natur', 40.36095, -4.40239, 'food'], ['Carnicería Justo', 40.36249, -4.39931, 'food'], ['La Playa Mini Super', 40.36108, -4.40276, 'food'],
  ['Ahorraves', 40.3629134, -4.4032769, 'food'], ['Supermercado Iris', 40.3643483, -4.3979918, 'food'], ['Panadería Gloria', 40.360869, -4.4013884, 'food'],
  ['Bazar San Martín', 40.36407, -4.39828, 'shop'], ['La Cestería de Evelia', 40.36276, -4.39927, 'shop'], ['Cris Araujo', 40.36288, -4.40249, 'shop'],
  ['Ideal Home', 40.359, -4.41077, 'shop'], ['Jin Bazar', 40.35915, -4.40875, 'shop'], ['Sheyl Boutique', 40.3634, -4.39951, 'shop'], ['Azahar Floristas', 40.36192, -4.40672, 'shop'],
  ['Ropa E & B', 40.36171, -4.40019, 'shop'], ['Valdeisabella', 40.36222, -4.39911, 'shop'], ['Decoraciones San Martín', 40.36313, -4.40326, 'shop'], ['Animalia', 40.36176, -4.40009, 'shop'],
  ['Hiper Bazar Lucía', 40.36141, -4.39913, 'shop'], ['BEEP Informática', 40.36305, -4.40308, 'shop'], ['Piensos Huellapark', 40.36192, -4.40993, 'shop'],
  ['Joyería Relojería Rubí', 40.36159, -4.39871, 'shop'], ['Bazar My House', 40.36136, -4.39998, 'shop'], ['Ferretería David Simón', 40.36139, -4.39875, 'shop'],
  ['La Filina · Regalos', 40.35988, -4.40719, 'shop'], ['Centro de Jardinería', 40.3599622, -4.4064863, 'shop'],
  ['Centro Óptico San Martín', 40.36163, -4.39856, 'pharm'], ['Farmacia Julio Álvarez', 40.36122, -4.40047, 'pharm'], ['La Farmacia de María', 40.36186, -4.39805, 'pharm'],
  ['Naturaleza Herbolario', 40.36144, -4.39978, 'pharm'], ['Aromas Artesanales', 40.36154, -4.39974, 'pharm'],
  ['San Beauty', 40.36346, -4.39993, 'hair'], ['Barbería Márquez', 40.36103, -4.40083, 'hair'], ['Agatha Estilistas', 40.36178, -4.39863, 'hair'], ['Peluquería Abel & P', 40.36102, -4.40431, 'hair'],
  ['Peluquería Pelusas', 40.36142, -4.39996, 'hair'], ['B&K Peluquería', 40.36166, -4.39836, 'hair'], ['Pinup Estilistas', 40.36157, -4.39976, 'hair'], ['TuniNails', 40.36098, -4.40469, 'hair'],
  ['Salón de Estética Belén', 40.36139, -4.3983, 'hair'], ['ZAK Pro Peluquería', 40.36163, -4.39884, 'hair'], ['La Boutique del Cabello', 40.35905, -4.40972, 'hair'],
];
const TPL = {
  bar: { idx: 32, n: 'Bar', items: ['cana', 'cerveza', 'cubata', 'chupito', 'refresco', 'agua', 'bocata', 'patatas'], col: 'rgba(120,40,20,.92)', hours: [ALLD, [[8, 26]]], t: 'todos los días 8:00–2:00' },
  rest: { idx: 33, n: 'Restaurante', items: ['bocata', 'burger', 'pizza', 'kebab', 'cana', 'refresco', 'agua'], col: 'rgba(30,80,40,.92)', hours: [ALLD, [[12, 16.5], [20, 24]]], t: 'todos los días 12:00–16:30 y 20:00–0:00' },
  food: { idx: 34, n: 'Alimentación', items: ['pan', 'fruta', 'chuches', 'patatas', 'agua', 'refresco', 'cerveza', 'litrona', 'vino'], col: 'rgba(200,90,0,.92)', hours: [LS, [[9, 14.5], [17, 21]]], t: 'lun–sáb 9:00–14:30 y 17:00–21:00' },
  shop: { idx: 35, n: 'Tienda', items: ['mechero', 'tabaco', 'rasca', 'agua'], col: 'rgba(40,60,130,.92)', hours: [LS, [[10, 14], [17, 20.5]]], t: 'lun–sáb 10:00–14:00 y 17:00–20:30' },
  hair: { idx: 36, n: 'Peluquería', items: [], col: 'rgba(150,30,110,.92)', hours: [LS, [[9.5, 20]]], t: 'lun–sáb 9:30–20:00' },
  pharm: { idx: 37, n: 'Farmacia', items: ['botiquin', 'agua'], col: 'rgba(0,120,70,.92)', hours: [LS, [[9, 21.5]]], t: 'lun–sáb 9:00–21:30' },
};
ITEMS.vino = ITEMS.vino || { n: 'Vino de cartón', p: 2, k: 'bebida', fx: 'alcohol', hp: 2 };
let CUR_PLACE = null; const TPL_SIGN = {};
function signCanvas(txt, fg = '#fff', bg = '#333') { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 512, 128); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = 64; g.font = `900 ${fs}px sans-serif`; while (g.measureText(txt).width > 480 && fs > 20) { fs -= 3; g.font = `900 ${fs}px sans-serif`; } g.fillText(txt, 256, 66); return cv; }
function buildTemplates() {
  const books = ['#e53935', '#1e88e5', '#fdd835', '#43a047', '#fb8c00', '#8e24aa', '#ffffff', '#6d4c41'];
  for (const [k, T] of Object.entries(TPL)) {
    const id = 'tpl_' + k, W = k === 'rest' ? 12 : 10, D = 8;
    const wall = { bar: '#c8a27a', rest: '#efe4cf', food: '#f4f4f0', shop: '#eef1f5', hair: '#fbe9f0', pharm: '#f3fbf6' }[k], floor = { bar: '#5d4037', rest: '#8d6e63', food: '#e3d6c3', shop: '#d7ccc8', hair: '#eeeeee', pharm: '#e0f2f1' }[k];
    const R = roomShell(id, T.idx, W, D, wall, floor, '#f5f5f2'), G = R.G, ox = R.ox, oz = R.oz, y = IY;
    G.box(ox, y, oz - D / 2 + .03, W / 2, .12, .03, 1, 0, col('#5d4037')); G.box(ox, y, oz + D / 2 - .03, W / 2, .12, .03, 1, 0, col('#5d4037'));
    if (k === 'bar') {
      G.box(ox - 1, y, oz - 2.4, 3.2, 1.05, .45, 1, 0, col('#4e342e'), col('#8d6e63')); shelf(G, ox - 1, oz - 3.8, 0, 3, 2, .22, 4, ['#2e7d32', '#ffb300', '#c62828', '#e0e0e0', '#6d4c41'], '#3e2716');
      for (let i = 0; i < 5; i++) { G.box(ox - 3.6 + i * 1.3, y, oz - 1.7, .05, .72, .05, 1, 0, col('#999')); G.box(ox - 3.6 + i * 1.3, y + .72, oz - 1.7, .2, .06, .2, 1, 0, col('#5d4037')); }
      for (const [tx, tz] of [[-3, 1], [0, 1.6], [3, 1], [3.6, -1.6]]) { G.box(ox + tx, y, oz + tz, .45, .74, .45, 1, 0, col('#6d4c41'), col('#8d6e63')); for (const s of [-1, 1]) G.box(ox + tx + s * .7, y, oz + tz, .2, .45, .2, 1, 0, col('#4e342e')); }
      G.box(ox + 4.6, y, oz - 2.8, .3, 1.5, .4, 1, 0, col('#263238'), col('#ff9800')); // tragaperras
      G.box(ox - 4.9, y + 1.9, oz, .02, .55, .9, 1, 0, col('#111')); G.box(ox - 4.88, y + 1.9, oz, .01, .48, .82, 1, 0, col('#2e7d32')); // tele con el fútbol
      for (let i = 0; i < 3; i++) G.box(ox - 2.4 + i * .5, y + 1.05, oz - 2.4, .04, .16, .04, 1, 0, col('#d4af37'));
    } else if (k === 'rest') {
      for (const [tx, tz] of [[-4, -1.5], [-1.3, -1.5], [1.4, -1.5], [4.1, -1.5], [-4, 1.4], [-1.3, 1.4], [1.4, 1.4]]) { G.box(ox + tx, y, oz + tz, .7, .76, .5, 1, 0, col('#fafafa'), col('#ffffff')); for (const s of [-1, 1]) G.box(ox + tx, y, oz + tz + s * .8, .22, .46, .22, 1, 0, col('#6d4c41')); G.box(ox + tx, y + .76, oz + tz, .03, .12, .03, 1, 0, col('#c62828')); }
      G.box(ox + 4.2, y, oz + 2.6, 1.5, 1.05, .4, 1, 0, col('#5d4037'), col('#bcaaa4')); G.box(ox, y + .9, oz - 3.97, 2, .5, .02, 1, 0, col('#3e2716'));
      shelf(G, ox - 5.8, oz + 2, Math.PI / 2, 1.6, 1.8, .25, 4, ['#4a0d1a', '#2f3b1d', '#c9a227'], '#3e2716');
    } else if (k === 'food') {
      for (let i = 0; i < 3; i++) { shelf(G, ox - 3 + i * 3, oz - .5, Math.PI / 2, 2.4, 1.7, .35, 4, books, '#cfd8dc'); }
      shelf(G, ox, oz - 3.8, 0, 4.5, 2, .3, 5, books, '#cfd8dc');
      G.box(ox + 4.4, y, oz + 1, .45, .85, 1.1, 1, 0, col('#ffffff'), col('#bbdefb')); G.box(ox + 2.6, y, oz + 3.2, 1, 1, .4, 1, 0, col('#8d6e63'), col('#efebe9'));
      for (let i = 0; i < 4; i++) G.box(ox - 4.5 + i * .5, y, oz + 3.2, .2, .35, .2, 1, 0, col(pickM(['#e53935', '#fdd835', '#43a047', '#fb8c00']))); // cajas de fruta
    } else if (k === 'shop') {
      shelf(G, ox - 4.8, oz, Math.PI / 2, 3.5, 2.1, .35, 5, books, '#eceff1'); shelf(G, ox + 4.8, oz, -Math.PI / 2, 3.5, 2.1, .35, 5, books, '#eceff1');
      for (const x of [-1.6, 1.6]) { G.box(ox + x, y, oz - .5, .8, .9, .5, 1, 0, col('#eceff1'), col('#ffffff')); for (let q = 0; q < 6; q++) G.box(ox + x - .6 + q * .24, y + .9, oz - .5, .09, .12, .3, 1, 0, col(pickM(books))); }
      G.box(ox, y, oz + 2.8, 1.2, 1, .45, 1, 0, col('#37474f'), col('#eceff1')); for (let i = 0; i < 3; i++) G.box(ox - 2 + i * 2, y + 1.6, oz - 3.95, .3, .7, .02, 1, 0, col(pickM(books)));
      for (let i = 0; i < 4; i++) G.box(ox - 3 + i * 2, y, oz - 3.3, .2, 1.6, .2, 1, 0, col('#9e9e9e')); // percheros
    } else if (k === 'hair') {
      for (let i = 0; i < 3; i++) { const x = ox - 3 + i * 3; G.box(x, y + 1.3, oz - 3.97, .45, .6, .02, 1, 0, col('#cfd8dc')); G.box(x, y, oz - 3.3, .3, .5, .3, 1, 0, col('#212121')); G.box(x, y + .5, oz - 3.55, .3, .6, .05, 1, 0, col('#212121')); G.box(x, y + .8, oz - 3.85, .5, .05, .12, 1, 0, col('#fafafa')); }
      G.box(ox + 3.6, y, oz + 2.4, 1, 1, .4, 1, 0, col('#f8bbd0'), col('#fafafa')); G.box(ox - 4, y, oz + 2.2, .9, .45, .4, 1, 0, col('#ad1457')); // mostrador y sofá de espera
      shelf(G, ox + 4.8, oz - .5, -Math.PI / 2, 1.5, 1.8, .25, 4, ['#f48fb1', '#80deea', '#fff59d', '#ce93d8'], '#fafafa');
    } else if (k === 'pharm') {
      shelf(G, ox, oz - 3.8, 0, 4.6, 2.1, .3, 6, ['#ffffff', '#c8e6c9', '#b3e5fc', '#fff9c4', '#ffccbc'], '#fafafa');
      shelf(G, ox - 4.8, oz, Math.PI / 2, 3, 1.8, .3, 5, ['#ffffff', '#c8e6c9', '#b3e5fc'], '#fafafa');
      G.box(ox, y, oz - 1.6, 2.4, 1, .45, 1, 0, col('#00796b'), col('#e0f2f1')); G.box(ox + 4.5, y, oz + 2, .3, 1.6, .3, 1, 0, col('#e0e0e0')); // báscula
    }
    finishRoom(R); for (let i = 0; i < 3; i++) glow(ox - W / 3 + i * W / 3, y + 3.38, oz, 1.6, .5, 0xfff6e0);
    const tex = new THREE.CanvasTexture(signCanvas(T.n.toUpperCase())); const sp = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), new THREE.MeshBasicMaterial({ map: tex })); sp.position.set(ox, y + 2.75, oz - D / 2 + .04); scene.add(sp); TPL_SIGN[k] = tex;
    const clerkPos = { bar: [ox - 1, oz - 3], rest: [ox + 4.2, oz + 3.2], food: [ox + 2.6, oz + 3.7], shop: [ox, oz + 3.3], hair: [ox + 3.6, oz + 2.9], pharm: [ox, oz - 2.1] }[k];
    const clerk = roomNPC(id, clerkPos[0], clerkPos[1], k === 'pharm' || k === 'bar' ? 0 : Math.PI, [k === 'pharm' ? '#ffffff' : pickM(SHIRTS), pickM(SKINS), '#263238', pickM(['#111', '#6d4c41', '#bbb'])], 'Dependiente');
    clerk.talk = () => placeTalk(k);
    for (let i = 0; i < 3; i++) roomNPC(id, ox + mr(-W / 2 + 1.5, W / 2 - 1.5), oz + mr(-1, 2.5), Math.random() * 6.28, [pickM(SHIRTS), pickM(SKINS), pickM(PANTS), pickM(['#111', '#2b1d14', '#bbb'])], null);
    SHOPS[id] = { t: T.n, sub: '', items: T.items };
  }
}
function placeTalk(k) {
  const p = CUR_PLACE || { n: TPL[k].n }, n = p.n;
  if (k === 'hair') return openDlg({ name: n, text: pickM(['¿Qué te hacemos hoy, guapo?', 'Siéntate, que en diez minutos estás nuevo.', '¿Lo de siempre? ¿Degradado?']), opts: [
    ['Corte y degradado (12 €)', () => { if (S.money < 12) return dlgText(n, 'Sin dinero no hay degradado, cariño.'); S.money -= 12; updMoney(); S.fame = (S.fame || 0) + 4; save(); closeDlg(); skipHours(.5); banner('¡RECIÉN CORTADO!', 'Ligas un 10 % más (dicen)', 2.5); }],
    ['Arreglo de barba (6 €)', () => { if (S.money < 6) return dlgText(n, 'Vuelve con 6 €.'); S.money -= 6; updMoney(); S.fame = (S.fame || 0) + 2; save(); dlgText(n, 'Listo. Esa barba ya parece de persona.'); }],
    ['Solo miraba', closeDlg]] });
  SHOPS['tpl_' + k].t = n; SHOPS['tpl_' + k].sub = TPL[k].n; openShop('tpl_' + k);
}
function enterPlace(p) {
  CUR_PLACE = p; const T = TPL[p.k], tex = TPL_SIGN[p.k];
  const cv = signCanvas(p.n.toUpperCase(), '#fff', { bar: '#7a2a14', rest: '#1e5028', food: '#c85a00', shop: '#283c82', hair: '#961e6e', pharm: '#007846' }[p.k]); tex.image = cv; tex.needsUpdate = true;
  ROOM_NAMES['tpl_' + p.k] = p.n; enterRoom('tpl_' + p.k);
}
const PLACE_DOORS = [];
function buildPlaces() {
  buildTemplates();
  let n = 0;
  for (const [name, lat, lon, k] of PLACES) {
    const x = (lon - LON0) * KX, z = -(lat - LAT0) * KZ, rp = roadPointNear({ x, z });
    if (DOORS.some(d => !d.room && Math.hypot(d.x - rp.x, d.z - rp.z) < 4.5)) { // ya hay un local justo ahí: se desplaza un poco
      const r = nearSeg(rp.x, rp.z, 20, s => s.drive); if (r) { rp.x += r.s.dx * 5; rp.z += r.s.dz * 5; } }
    const id = 'pl' + (n++), p = { id, n: name, k };
    placeDoor(id, rp.x, rp.z, 'Entrar en ' + name, 'ENTRAR', () => enterPlace(p), name.toUpperCase(), TPL[k].col);
    const d = DOORS.find(dd => dd.id === id); if (d && d.g) for (const ch of d.g.children) if (ch.isSprite) { ch.scale.multiplyScalar(.72); ch.position.y = 2.3; }
    HOURS[id] = { n: name, w: sch(...TPL[k].hours), t: TPL[k].t };
    POI['d_' + id] = { id: 'd_' + id, name, x: DOORS_POS[id].x, z: DOORS_POS[id].z, kind: k === 'bar' || k === 'rest' ? 'bar' : 'shop', rp: DOORS_POS[id] };
    PLACE_DOORS.push(p);
  }
}

// ---------------------------------------------------------------------
//  2 · RADIO: COPE PINARES (92.2 FM) EN DIRECTO
// ---------------------------------------------------------------------
const COPE_URL = 'https://radios.blumhost.es/8024/stream';
function addCope() {
  const i = RADIO.findIndex(r => r.mine); RADIO.splice(i < 0 ? RADIO.length : i, 0, { n: 'COPE Pinares · 92.2 FM (en directo)', live: COPE_URL, dj: [] });
  const oSet = setRadio;
  setRadio = function (k) {
    const st = RADIO[k];
    if (st && st.live) {
      radioI = k; if (radioT) { clearInterval(radioT); radioT = null; } radioAudio.pause(); radioWant = true; $('bRadio').classList.add('on');
      if (/claude|anthropic|usercontent/.test(location.hostname)) { hint('COPE Pinares solo suena en la web del juego (github.io). Aquí no se puede conectar a emisoras de fuera.', 4); return; }
      radioAudio.src = COPE_URL; nowPlaying('La radio de San Martín, en directo'); if (S.snd && (player.car || S.radioFoot) && !S.inside) radioAudio.play().catch(() => hint('No se ha podido conectar con COPE Pinares', 3));
      try { renderRadioApp && renderRadioApp(); } catch (e) { } return;
    }
    return oSet(k);
  };
  const oNext = nextTrack; nextTrack = function () { const st = RADIO[radioI]; if (st && st.live) { radioAudio.src = COPE_URL; if (S.snd) radioAudio.play().catch(() => { }); return; } return oNext(); };
}

// ---------------------------------------------------------------------
//  3 · CABINA DE DJ JUGABLE
// ---------------------------------------------------------------------
let djUI = null;
const DJ_TRACKS = ['thugs', 'syntheticity', 'defiance', 'retribution', 'now_or_never', 'reign_of_anarchy'];
function djSet(where, onEnd) {
  if (!djUI) {
    djUI = document.createElement('div'); djUI.id = 'djUI';
    djUI.innerHTML = `<div class="dj"><div class="djh"><b id="djWhere"></b><span id="djTime"></span></div><div class="djdecks"><div class="deck" id="deckA"><i></i><span>A</span></div><div class="mixer"><div id="djHype"><b></b></div><small>Ambiente</small></div><div class="deck" id="deckB"><i></i><span>B</span></div></div><div class="lane"><div class="hitl"></div><div id="djNotes"></div></div><div id="djMsg">Pulsa PINCHAR cuando la bola llegue a la línea</div><div class="djb"><button id="djHit">PINCHAR</button><button id="djFx">EFECTO</button><button id="djSwap">CAMBIAR TEMA</button><button id="djEnd">Acabar</button></div></div>`;
    document.body.appendChild(djUI);
    const st = document.createElement('style'); st.textContent = `#djUI{position:fixed;inset:0;z-index:38;display:none;align-items:flex-end;justify-content:center;background:linear-gradient(transparent 40%,#000c);pointer-events:none}#djUI.on{display:flex}#djUI .dj{pointer-events:auto;width:min(560px,96vw);margin-bottom:10px;background:#111d;border:2px solid #7c4dff;border-radius:14px;padding:10px;color:#fff}#djUI .djh{display:flex;justify-content:space-between;font-size:14px}#djUI .djdecks{display:flex;align-items:center;gap:10px;margin:8px 0}#djUI .deck{flex:0 0 74px;height:74px;border-radius:50%;background:radial-gradient(#333 20%,#111 22%,#222 60%,#000);position:relative;display:flex;align-items:center;justify-content:center}#djUI .deck i{position:absolute;inset:6px;border-radius:50%;border-top:3px solid #7c4dff;animation:spin 1.2s linear infinite}#djUI .deck.off i{animation-play-state:paused;border-color:#444}#djUI .mixer{flex:1;text-align:center}#djHype{height:14px;background:#333;border-radius:7px;overflow:hidden}#djHype b{display:block;height:100%;width:30%;background:linear-gradient(90deg,#00e5ff,#7c4dff,#ff2fb4);transition:width .2s}#djUI .lane{position:relative;height:46px;background:#000;border-radius:8px;overflow:hidden}#djUI .hitl{position:absolute;left:18%;top:0;bottom:0;width:4px;background:#fff}#djNotes .n{position:absolute;top:11px;width:24px;height:24px;border-radius:50%;background:#ff2fb4;box-shadow:0 0 10px #ff2fb4}#djNotes .n.fx{background:#00e5ff;box-shadow:0 0 10px #00e5ff}#djMsg{text-align:center;font-weight:800;margin:6px 0;min-height:20px}#djUI .djb{display:flex;gap:6px;flex-wrap:wrap}#djUI button{flex:1;min-height:48px;border:0;border-radius:10px;font-weight:900;font-size:15px;background:#7c4dff;color:#fff}#djHit{background:#ff2fb4!important;flex:2!important}#djEnd{flex:.6!important;background:#444!important;font-size:12px!important}@keyframes spin{to{transform:rotate(360deg)}}`;
    document.head.appendChild(st);
    $('djHit').onclick = e => { e.stopPropagation(); djHit25(false); }; $('djFx').onclick = e => { e.stopPropagation(); djHit25(true); };
    $('djSwap').onclick = e => { e.stopPropagation(); djSwap(); }; $('djEnd').onclick = e => { e.stopPropagation(); djFinish(); };
    addEventListener('keydown', e => { if (!DJ.on) return; if (e.code === 'Space' || e.code === 'KeyJ') { e.preventDefault(); djHit25(false); } if (e.code === 'KeyK') { e.preventDefault(); djHit25(true); } if (e.code === 'KeyL') djSwap(); });
  }
  if (document.pointerLockElement) document.exitPointerLock();
  Object.assign(DJ, { on: true, where, onEnd, t: 0, len: 45, bpm: 124, notes: [], next: 1.2, hype: 30, combo: 0, hits: 0, miss: 0, deck: 0, swapOk: 0 });
  $('djWhere').textContent = 'Pinchando en ' + where; djUI.classList.add('on'); $('djNotes').innerHTML = ''; djTrack(); DJ.on = true;
}
const DJ = { on: false };
const djAudio = new Audio(); djAudio.loop = true; djAudio.volume = .55;
function djTrack() { const f = pickM(DJ_TRACKS); djAudio.src = 'music/' + f + '.mp3'; if (S.snd) djAudio.play().catch(() => { }); $('deckA').classList.toggle('off', DJ.deck === 1); $('deckB').classList.toggle('off', DJ.deck === 0); }
function djHit25(fx) {
  if (!DJ.on) return; let best = null, bd = 1e9; for (const n of DJ.notes) { const d = Math.abs(n.x - .18); if (d < bd && !n.done) { bd = d; best = n; } }
  if (best && bd < .055 && !!best.fx === fx) { best.done = 1; best.el.remove(); DJ.combo++; DJ.hits++; DJ.hype = Math.min(100, DJ.hype + (bd < .02 ? 5 : 3) + Math.min(4, DJ.combo * .3)); $('djMsg').textContent = bd < .02 ? '¡PERFECTO! x' + DJ.combo : '¡Bien! x' + DJ.combo; uiSnd('click'); camShake = Math.max(camShake, .08); }
  else { DJ.combo = 0; DJ.miss++; DJ.hype = Math.max(0, DJ.hype - 4); $('djMsg').textContent = pickM(['¡Fuera de tiempo!', 'Uy… el público te mira raro', 'Eso no ha cuadrado']); }
}
function djSwap() { if (!DJ.on) return; const beatPhase = (DJ.t * DJ.bpm / 60) % 16; DJ.deck = 1 - DJ.deck; if (beatPhase > 14 || beatPhase < 1.5) { DJ.hype = Math.min(100, DJ.hype + 12); $('djMsg').textContent = '¡Mezcla limpia! La pista explota'; } else { DJ.hype = Math.max(0, DJ.hype - 10); $('djMsg').textContent = 'Has cortado el tema a mitad… abucheos'; } djTrack(); }
function updDJ(dt) {
  if (!DJ.on) return; DJ.t += dt; const beat = 60 / DJ.bpm;
  DJ.next -= dt; if (DJ.next <= 0) { DJ.next = beat * (Math.random() < .3 ? 1 : 2); const fx = Math.random() < .18, el = document.createElement('div'); el.className = 'n' + (fx ? ' fx' : ''); $('djNotes').appendChild(el); DJ.notes.push({ x: 1.05, fx, el }); }
  for (const n of DJ.notes) { n.x -= dt * .42; n.el.style.left = `calc(${n.x * 100}% - 12px)`; if (n.x < .1 && !n.done) { n.done = 1; n.el.remove(); DJ.combo = 0; DJ.miss++; DJ.hype = Math.max(0, DJ.hype - 2); } }
  DJ.notes = DJ.notes.filter(n => !n.done || n.x > -.1); DJ.hype = Math.max(0, DJ.hype - dt * 1.2);
  $('djHype').firstChild.style.width = DJ.hype + '%'; $('djTime').textContent = Math.max(0, Math.ceil(DJ.len - DJ.t)) + ' s';
  if (DJ.t >= DJ.len) djFinish();
}
function djFinish() {
  if (!DJ.on) return; DJ.on = false; djUI.classList.remove('on'); djAudio.pause(); for (const n of DJ.notes) n.el.remove(); DJ.notes = [];
  const h = Math.round(DJ.hype), pay = h > 80 ? 150 : h > 55 ? 70 : h > 30 ? 25 : 0;
  S.money += pay; updMoney(); S.fame = (S.fame || 0) + Math.round(h / 8); S.djSets = (S.djSets || 0) + 1; save(); try { addParty(Math.round(h / 4), 'Has pinchado'); } catch (e) { }
  banner(h > 80 ? '¡SESIÓN LEGENDARIA!' : h > 55 ? '¡BUENA SESIÓN!' : h > 30 ? 'SESIÓN NORMALITA' : 'TE HAN QUITADO LOS PLATOS', `Ambiente ${h}% · ${pay ? '+' + pay + ' €' : 'ni un euro'}`, 3);
  if (DJ.onEnd) DJ.onEnd(h);
}
function djBoothDlg(room, venue) {
  const p = (() => { try { return nightPlan(S.dayN); } catch (e) { return null; } })(); const djId = p && p.dj; const dj = djId && DJS[djId];
  const name = dj ? dj.n : 'El DJ', canPlay = room === 'nave' || (S.fame || 0) >= 60 || (djId && fr(djId) >= 3) || (S.djSets || 0) >= 3;
  openDlg({ name: name + ' (cabina)', text: dj ? `${dj.n} está pinchando ${dj.style}. ${pickM(['Te hace un gesto con la cabeza.', 'Lleva los cascos en una oreja.', 'Te grita algo que no se oye.'])}` : 'La cabina está libre. Hay dos platos, un mezclador y un montón de cables.', opts: [
    ['Pedirle un tema', () => { try { addParty(5, 'Te han puesto tu tema'); } catch (e) { } dlgText(name, pickM(['¡Ese lo pongo ahora mismo!', 'Después del drop, tranquilo.', 'Eso es muy de 2014, pero venga.'])); if (djId) frAdd(djId, .3); }],
    ['¿Me dejas pinchar un rato?', () => { if (!canPlay) return dlgText(name, pickM(['¿Tú? Primero hazte un nombre, chaval.', 'Cuando la gente sepa quién eres, hablamos.', 'Aquí no pincha cualquiera.'])); closeDlg(); djSet(ROOM_NAMES[room] || venue || 'la cabina'); }],
    ['Nada', closeDlg]] });
}

// ---------------------------------------------------------------------
//  4 · LA NAVE (solo con invitación de un colega)
// ---------------------------------------------------------------------
const NAVE = { inv: -1 };
function absHour() { return (S.dayN || 0) * 24 + gHour(); }
function buildNave() {
  const base = roadPointNear({ x: 520, z: 470 }), r = nearSeg(base.x, base.z, 60, s => s.drive); let ax = 0, az = 1;
  if (r) { const qx = r.s.ax + r.s.dx * r.t, qz = r.s.az + r.s.dz * r.t, d = Math.hypot(base.x - qx, base.z - qz) || 1; ax = (base.x - qx) / d; az = (base.z - qz) / d; }
  const bx = base.x + ax * 13, bz = base.z + az * 13, c = az, s = -ax, y0 = hgt(bx, bz), G = new GB();
  G.box(bx, y0 - .5, bz, 15, 8.5, 10, c, s, col('#8e9499'), col('#6b7177')); // la nave
  for (let i = -6; i <= 6; i++) G.box(bx - ax * 10.03 + i * 2.2 * c, y0 + 4, bz - az * 10.03 + i * 2.2 * s, .06, 4, .03, c, s, col('#7a8086')); // chapa ondulada
  G.box(bx - ax * 10.05, y0, bz - az * 10.05, 2.2, 3.6, .06, c, s, col('#3d4246')); // portón
  addMesh(G, matV); addBld({ x: bx, z: bz, hw: 15, hd: 10, c, s, top: y0 + 8 });
  const sp = textSprite('LA NAVE', 1, '#ff2fb4', 'rgba(0,0,0,.8)'); sp.position.set(bx - ax * 10.5, y0 + 5, bz - az * 10.5); scene.add(sp);
  placeDoor('nave', base.x, base.z, 'La Nave', 'ENTRAR', naveDoor, 'LA NAVE', 'rgba(20,0,30,.95)');
  POI.nave = { id: 'nave', name: 'La Nave', x: base.x, z: base.z, kind: 'q', rp: base };
  // dentro
  const R = roomShell('nave', 38, 24, 16, '#4a4f55', '#2b2b2b', '#1b1b1b'), Gi = R.G, ox = R.ox, oz = R.oz, y = IY;
  for (let i = 0; i < 7; i++) Gi.box(ox - 11 + i * 3.6, y + 3.1, oz, .12, .15, 7.9, 1, 0, col('#222')); // vigas
  Gi.box(ox, y, oz - 6.6, 4.5, .6, 1.2, 1, 0, col('#111'), col('#222')); Gi.box(ox, y + .6, oz - 6.8, 1.6, .5, .4, 1, 0, col('#151515'), col('#333')); // escenario y cabina
  for (const x of [-.6, .6]) Gi.box(ox + x, y + 1.1, oz - 6.8, .25, .02, .25, 1, 0, col('#777'));
  for (const [x, z] of [[-8, -2], [8, -2], [0, 3.5]]) Gi.box(ox + x, y, oz + z, .9, .8, .9, 1, 0, col('#ff2fb4'), col('#ffffff')); // tarimas de las gogós
  Gi.box(ox + 10.5, y, oz + 2, .6, 1.1, 4, 1, 0, col('#111'), col('#7c4dff')); shelf(Gi, ox + 11.7, oz + 2, -Math.PI / 2, 3.5, 2, .25, 4, ['#2e7d32', '#ffb300', '#c62828', '#e0e0e0'], '#111'); // barra
  sofa(Gi, ox - 10.5, oz + 4, Math.PI / 2, '#5e35b1', 1.6); sofa(Gi, ox - 10.5, oz - 1, Math.PI / 2, '#5e35b1', 1.6);
  finishRoom(R);
  const led = new THREE.Mesh(new THREE.PlaneGeometry(8, 2.2), new THREE.MeshBasicMaterial({ color: 0x7c4dff })); led.position.set(ox, y + 2.4, oz - 7.95); scene.add(led); NAVE.led = led;
  NAVE.lasers = []; for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(.05, 14), new THREE.MeshBasicMaterial({ color: [0xff2fb4, 0x00e5ff, 0x76ff03][i % 3], transparent: true, opacity: .6, side: 2 })); l.position.set(ox - 5 + i * 2, y + 3, oz - 6); l.rotation.x = 1.2; scene.add(l); NAVE.lasers.push(l); }
  // gogós y gente bailando
  NAVE.dancers = [];
  for (const [x, z] of [[-8, -2], [8, -2], [0, 3.5]]) { const g = personMesh(pickM(['#e91e63', '#111111', '#ffeb3b', '#00e5ff']), pickM(SKINS), pickM(['#111111', '#e91e63', '#ffffff']), pickM(['#2b1d14', '#c9a227', '#111']), { long: 1 }); g.position.set(ox + x, y + .82, oz + z); scene.add(g); NAVE.dancers.push({ g, ph: Math.random() * 6, gogo: 1, room: 'nave' }); }
  for (let i = 0; i < 22; i++) { const g = personMesh(pickM(SHIRTS), pickM(SKINS), pickM(PANTS), pickM(['#111', '#2b1d14', '#c9a227', '#bbb'])); const x = ox + mr(-7, 7), z = oz + mr(-4.5, 5.5); g.position.set(x, y + .02, z); g.rotation.y = Math.atan2(ox - x, oz - 6.6 - z); scene.add(g); NAVE.dancers.push({ g, ph: Math.random() * 6, room: 'nave' }); }
  ROOM_NAMES.nave = 'La Nave';
  DOORS.push({ room: 'nave', x: ox, z: oz - 5.2, r: 1.6, label: 'Cabina del DJ', short: 'CABINA', act: () => djBoothDlg('nave') });
  DOORS.push({ room: 'nave', x: ox, z: oz + 1.6, r: 2.4, label: 'Bailar en la pista', short: 'PERREAR', act: () => danceMini('la pista de La Nave') });
  DOORS.push({ room: 'nave', x: ox - 8, z: oz - .6, r: 1.6, label: 'Bailar con la gogó', short: 'BAILAR', act: () => danceMini('la tarima, con la gogó') });
  DOORS.push({ room: 'nave', x: ox + 9.4, z: oz + 2, r: 1.6, label: 'Pedir en la barra', short: 'BARRA', act: () => { SHOPS.nave = { t: 'Barra de La Nave', sub: 'Aquí no hay hora de cierre', items: ['cubata', 'chupito', 'cerveza', 'agua', 'bebidaE'] }; openShop('nave'); } });
  DOORS.push({ room: 'nave', x: ox - 11.2, z: oz - 6.5, r: 1.4, label: 'Ir al baño con la peña', short: 'BAÑO', act: () => bathDlg('La Nave') });
  DOORS.push({ room: 'nave', x: ox + 11.2, z: oz - 6.5, r: 1.4, label: 'Salir a fumar al patio', short: 'FUMAR', act: () => smokeDlg('el patio de La Nave') });
}
function naveDoor() {
  const h = gHour(), late = h >= 1.5 && h < 9;
  if (!late) return openDlg({ name: 'La Nave', text: 'Portón cerrado. Ni un ruido. Esto se abre cuando cierran los bares, y solo para los de dentro.', opts: [['Vale', closeDlg]] });
  if (NAVE.inv < absHour() - 8 || NAVE.inv > absHour() + 1) {
    const best = CHARS.filter(c => fr(c.id) >= 3).sort((a, b) => fr(b.id) - fr(a.id))[0];
    return openDlg({ name: 'El de la puerta', text: pickM(['¿Y tú quién eres? Aquí no entra nadie sin que le invite alguien de dentro.', 'Esto es privado, chaval. Lista cerrada.', 'Si no te ha invitado nadie, date la vuelta.']) + (best ? ` (Quizá ${best.name} te pueda meter. Llévate bien con la gente.)` : ' (Hazte colega de la gente del pueblo y alguno te invitará.)'), opts: [['Me piro', closeDlg]] });
  }
  enterRoom('nave'); banner('LA NAVE', 'La fiesta sigue aquí', 2.5); try { addParty(10, 'Has entrado en La Nave'); } catch (e) { }
}
let naveChk = -1;
function updNave(dt) {
  if (!NAVE.led) return; const T = performance.now() / 1000;
  if (S.inside === 'nave') { NAVE.led.material.color.setHSL((T * .1) % 1, .9, .5); for (let i = 0; i < NAVE.lasers.length; i++) NAVE.lasers[i].rotation.z = Math.sin(T * 1.3 + i) * .7;
    for (const d of NAVE.dancers) { const b = Math.sin(T * 8.3 + d.ph); d.g.position.y = IY + (d.gogo ? .82 : .02) + Math.abs(b) * .07; d.g.rotation.y += Math.sin(T * 2 + d.ph) * .01; const [a1, a2] = d.g.userData.arms || []; if (a1) { a1.rotation.x = -1.6 + b * .5; a2.rotation.x = -1.6 - b * .5; } } }
  // invitaciones: cada noche, a la 1:30, un colega te puede escribir
  const ah = absHour(), key = Math.floor((ah - 1.5) / 24); const h = gHour();
  if (h >= 1.5 && h < 2 && naveChk !== key) {
    naveChk = key; const cands = CHARS.filter(c => fr(c.id) >= 3); if (!cands.length) return;
    const c = cands.sort((a, b) => fr(b.id) - fr(a.id))[0], chance = Math.min(.9, .25 + fr(c.id) * .08 + ((S.party || 0) > 40 ? .2 : 0));
    if (Math.random() < chance) { NAVE.inv = ah; banner(c.name, pickM(['Vente a La Nave, que esto sigue', 'Estamos en La Nave. Di que vienes conmigo', 'La Nave está reventada. Te meto yo']), 4); uiSnd('notif'); }
  }
}
function danceMini(where) {
  let n = 0, good = 0; const t0 = performance.now();
  const step = () => { const ok = ((performance.now() - t0) / 1000 * 2.07) % 1; return ok < .22 || ok > .85; };
  const round = () => {
    if (n >= 6) { const p = good * 5; try { addParty(p, 'Has bailado'); } catch (e) { } S.fame = (S.fame || 0) + good; save(); closeDlg(); banner(good >= 5 ? '¡LA PISTA ES TUYA!' : good >= 3 ? '¡Bien bailado!' : 'Bailas como un mueble', where, 2.5); return; }
    openDlg({ name: 'Bailando en ' + where, text: `Paso ${n + 1}/6 · Pulsa «¡Ahora!» justo cuando caiga el bajo (cada medio segundo). Aciertos: ${good}`, opts: [['¡Ahora!', () => { n++; if (step()) { good++; uiSnd('click'); } round(); }], ['Dejarlo', closeDlg]] });
  };
  round();
}
function bathDlg(where) {
  const drugs = Object.keys(S.inv).filter(k => isDrug(k));
  if (!drugs.length) return openDlg({ name: 'El baño de ' + where, text: 'Hay cola, un espejo roto y alguien hablando solo. No llevas nada para compartir.', opts: [['Salir', closeDlg]] });
  openDlg({ name: 'El baño de ' + where, text: 'Os metéis unos cuantos en el baño. ¿Qué sacas para compartir?', opts: [...drugs.slice(0, 6).map(k => [ITEMS[k].n, () => {
    useItem(k); try { addParty(15, 'Baño compartido'); } catch (e) { } for (const a of allies) frAdd(a.c.id, 1); S.fame = (S.fame || 0) + 2; save(); closeDlg();
    hint(pickM(['Salís del baño como si nada. Nadie se lo cree.', 'Alguien aporrea la puerta: «¡¿Cuánto os queda?!»', 'Os hacéis una foto en el espejo. Mañana te arrepentirás.']), 3.5); }]), ['Mejor no', closeDlg]] });
}
function smokeDlg(where) {
  const opts = [], has = k => S.inv[k];
  for (const k of ['maria', 'polen', 'dry', 'hachis', 'tabaco']) if (has(k)) opts.push([`Sacar ${ITEMS[k].n.toLowerCase()} y pasarlo`, () => { S.inv[k]--; if (!S.inv[k]) delete S.inv[k]; if (k !== 'tabaco') try { addFx(ITEMS[k].fx || 'maria'); } catch (e) { } try { addParty(8, 'Fumando en la puerta'); } catch (e) { } for (const a of allies) frAdd(a.c.id, .6); save(); closeDlg(); hint(pickM(['Corrillo en la puerta. Se arregla el mundo en diez minutos.', 'Un vecino se asoma al balcón y os manda callar.', 'Te cuentan tres cotilleos del pueblo. Uno es sobre ti.']), 3.5); }]);
  opts.push(['Solo charlar', () => { try { addParty(3, 'Charla en la puerta'); } catch (e) { } closeDlg(); hint('Te quedas en la puerta de charla. Hace frío.', 2.5); }], ['Volver dentro', closeDlg]);
  openDlg({ name: 'En la puerta de ' + where, text: 'Fuera está medio bar fumando.', opts });
}
function partyDoors() {
  for (const [room, name] of [['lillos', "el Lillo's"], ['cueva', 'el Valleyglesias'], ['gorito', 'Donde Gorito'], ['ortiz', 'Las Vegas']]) {
    const R = ROOMS[room]; if (!R) continue;
    DOORS.push({ room, x: R.ox - R.w / 2 + .8, z: R.oz - R.d / 2 + .8, r: 1.3, label: 'Ir al baño con la peña', short: 'BAÑO', act: () => bathDlg(name) });
    DOORS.push({ room, x: R.ox + R.w / 2 - 1, z: R.oz + R.d / 2 - 1, r: 1.2, label: 'Salir a fumar a la puerta', short: 'FUMAR', act: () => smokeDlg(name) });
    if (room !== 'ortiz') DOORS.push({ room, x: R.ox, z: R.oz - R.d / 2 + 1.3, r: 1.3, label: 'Cabina del DJ', short: 'CABINA', act: () => djBoothDlg(room) });
  }
}

// ---------------------------------------------------------------------
//  5 · BATALLA DE GALLOS EN EL ANFITEATRO (más o menos una vez al mes)
// ---------------------------------------------------------------------
const MCS = {
  cacharra: { n: 'Cacharra', lines: [['Vengo de la Bola con el flow tranquilo, tú rapeas como quien pide un kilo.', 7], ['Me hablas de calle y vives en un chalet, tu madre te plancha hasta el gorro de lana.', 6], ['Yo no sé de balones, yo sé de barrio, tú sabes de mamá y del horario.', 8], ['Te tiemblan las rodillas como flan de la abuela, rapeas tan flojo que tu rima ni vuela.', 7]] },
  quevedo: { n: 'Quevedo', lines: [['Rapeo cuando quiero, al precio que quiero. Si no te gusta, ahí está la puerta, caballero.', 8], ['Tú vendes humo, yo vendo chocolate. El mío al menos se come, el tuyo ni se bate.', 7], ['No me caes bien. No me cae bien nadie. Fin del verso. Siguiente.', 6], ['Mi tienda abre poco y aun así facturo más que tú en un año de esfuerzo.', 7]] },
  kripto: { n: 'MC Kriptonita', lines: [['Soy la kriptonita de todos estos supermanes, rimas de acero y tú de flanes.', 7], ['Te debilito con un verso, te dejo en el suelo, como a Superman en un bar del pueblo.', 6], ['Del Pantano a la Coracera me conocen las piedras, tú no te conoce ni tu madre cuando te enredas.', 8], ['Mi flow es verde, brilla en la oscuridad, el tuyo es gris como un lunes de verdad.', 7]] },
  alexis: { n: 'Alexis MC', lines: [['Polen en la mano, dry en el bolsillo, la vida se ve mejor desde el pasillo.', 6], ['Me lío un verso como me lío un porro: con calma, con arte y sin pedir socorro.', 8], ['Cristal no, que eso te come la cara; yo voy de maría, de la que no se para.', 7], ['La Oficina me conoce, el Rifino me fía, tú no tienes ni para una bolsita al día.', 7]] },
};
const BATTLE = { on: false };
function battleDay(d = S.dayN || 0) { return d % 26 === 12; }
function buildAnfiBattle() {
  const A = POI.anfi; if (!A) return;
  const G = new GB(), y = hgt(A.x, A.z); G.box(A.x, y, A.z - 2, 4, .5, 2, 1, 0, col('#3e2716'), col('#5d4037')); for (const x of [-3.6, 3.6]) G.box(A.x + x, y + .5, A.z - 3.6, .12, 2.6, .12, 1, 0, col('#222'));
  G.box(A.x, y + 3, A.z - 3.6, 3.8, .3, .12, 1, 0, col('#111')); addMesh(G, matV);
  const sp = textSprite('BATALLA DE GALLOS', 1, '#ffd23f', 'rgba(0,0,0,.85)'); sp.position.set(A.x, y + 4, A.z - 3.6); scene.add(sp); BATTLE.sign = sp;
  DOORS.push({ x: A.x, z: A.z + 1, r: 3, get label() { return battleDay() ? 'Batalla de gallos · sentarte en el jurado' : 'Anfiteatro'; }, short: 'GALLOS', act: () => {
    const h = gHour(); if (!battleDay() || h < 20 || h >= 24) return openDlg({ name: 'Anfiteatro', text: 'Un cartel: «Próxima batalla de gallos: día ' + nextBattle() + '. 21:00. Jurado: tú (si te atreves)».', opts: [['Vale', closeDlg]] });
    if (S.battleDone === S.dayN) return hint('La batalla de esta noche ya ha terminado', 2.5); startBattle(); } });
}
function nextBattle() { for (let d = S.dayN || 0; d < (S.dayN || 0) + 40; d++) if (battleDay(d)) return DIAS[d % 7] + ' (dentro de ' + (d - (S.dayN || 0)) + ' días)'; return '?'; }
function startBattle() {
  BATTLE.on = true; BATTLE.bracket = [['cacharra', 'kripto'], ['quevedo', 'alexis']]; BATTLE.round = 0; BATTLE.winners = []; BATTLE.agree = 0;
  playCine([orbitShot(POI.anfi, 16, 7, 0, 1.2, 5, 'Presentador', '¡Bienvenidos a la batalla de gallos de San Martín! Esta noche el jurado es… ¡{n}!')], () => battle(BATTLE.bracket[0][0], BATTLE.bracket[0][1]));
}
function battle(a, b) {
  const A = MCS[a], B = MCS[b], la = [...A.lines].sort(() => Math.random() - .5).slice(0, 2), lb = [...B.lines].sort(() => Math.random() - .5).slice(0, 2);
  const sa = la.reduce((s, l) => s + l[1], 0) + mr(-1.5, 1.5), sb = lb.reduce((s, l) => s + l[1], 0) + mr(-1.5, 1.5);
  const txt = `${A.n}: «${la[0][0]}»\n«${la[1][0]}»\n\n ${B.n}: «${lb[0][0]}»\n«${lb[1][0]}»\n\nEl público: ${sa > sb + 1 ? 'más ruido para ' + A.n : sb > sa + 1 ? 'más ruido para ' + B.n : 'dividido'}.`;
  const vote = w => () => {
    const crowd = sa >= sb ? a : b, agree = w === crowd || Math.abs(sa - sb) < 1; BATTLE.agree += agree ? 1 : 0;
    S.fame = Math.max(0, (S.fame || 0) + (agree ? 4 : -3)); if (w === 'cacharra' || w === 'quevedo') frAdd(w, .5);
    dlgText('Presentador', `¡El jurado da la victoria a ${MCS[w].n}! ${agree ? 'El anfiteatro aplaude.' : 'Abucheos… «¡Jurado comprado!»'}`);
    BATTLE.winners.push(w); setOpts([['Siguiente', () => { closeDlg(); nextBattleRound(); }]]);
  };
  openDlg({ name: `${A.n} vs ${B.n}`, text: txt, opts: [[`Gana ${A.n}`, vote(a)], [`Gana ${B.n}`, vote(b)], ['Réplica (otra ronda)', () => battle(a, b)]] });
}
function nextBattleRound() {
  BATTLE.round++;
  if (BATTLE.round === 1) return battle(BATTLE.bracket[1][0], BATTLE.bracket[1][1]);
  if (BATTLE.round === 2) { banner('¡LA FINAL!', MCS[BATTLE.winners[0]].n + ' contra ' + MCS[BATTLE.winners[1]].n, 2.5); return setTimeout(() => battle(BATTLE.winners[0], BATTLE.winners[1]), 2600); }
  const champ = BATTLE.winners[2]; BATTLE.on = false; S.battleDone = S.dayN; S.money += 50; updMoney(); save();
  banner(MCS[champ].n.toUpperCase(), 'Campeón de la batalla de gallos · +50 € por hacer de jurado', 4);
}

// ---------------------------------------------------------------------
//  6 · FURTI SIEMPRE EMPIEZA CON «UMM»
// ---------------------------------------------------------------------
function hookFurti() {
  const um = (n, t) => n && /^Furti/.test(n) && typeof t === 'string' && !/^umm/i.test(t) ? 'Umm… ' + t : t;
  const oD = dlgText; dlgText = (n, t, ...r) => oD(n, um(n, t), ...r);
  const oO = openDlg; openDlg = o => oO(o && o.name ? Object.assign({}, o, { text: um(o.name, o.text) }) : o);
}

// ---------------------------------------------------------------------
//  7 · NIVEL GÁNSTER MÁS DIFÍCIL
// ---------------------------------------------------------------------
function hookGang() {
  const oG = gangAdd;
  gangAdd = function (n) {
    const g = S.gang || 0, done = Object.keys(S.done || {}).length;
    if (n > 0) n *= Math.max(.12, .55 * (1 - g / 120)); // cuanto más alto, más cuesta subir
    let cap = 100; if (done < 10) cap = 59; else if (done < 25 || (S.money || 0) < 20000) cap = 84; // Gánster: 10 misiones · Capo: 25 misiones y 20.000 €
    if (n > 0 && g + n > cap) { n = Math.max(0, cap - g); if (!S.capHint || S.capHint !== cap) { S.capHint = cap; hint(cap === 59 ? 'Para ser Gánster de verdad necesitas al menos 10 misiones hechas' : 'Para ser Capo de San Martín: 25 misiones hechas y 20.000 € en el bolsillo', 4); } }
    return oG(n);
  };
  if ((S.gang || 0) > 59 && Object.keys(S.done || {}).length < 10) S.gang = 59;
}
let gangDecayDay = -1;
function updGangDecay() { if (gangDecayDay === S.dayN) return; if (gangDecayDay >= 0 && !S.crimeToday && (S.gang || 0) > 5) S.gang = Math.max(0, S.gang - 1.5); gangDecayDay = S.dayN; S.crimeToday = false; }

// ---------------------------------------------------------------------
//  8 · JUANJO, SUS DROGAS RARAS, LA FÁBRICA DEL DUENDE Y EL OPIO
// ---------------------------------------------------------------------
ITEMS.juanjo = { n: 'Pastilla de Juanjo (???)', p: 30, k: 'droga' };
ITEMS.opio = { n: 'Opio', p: 70, k: 'droga', fx: 'keta' };
const JUANJO_L = ['En el 89 vi un ovni encima del pantano. Me guiñó un ojo. Desde entonces no duermo los martes.', 'Las piedras de la Coracera tienen memoria, tío. Si les pones la oreja te cuentan cosas del siglo XV.', 'Yo fabriqué una pastilla en el 97 que te hacía oír los colores. El azul decía cosas feas.', 'Una vez un duende me llevó a su fábrica. Tenía contrato indefinido. Me escapé por el conducto del aire.', 'Los chopos del parque se comunican de noche. Lo sé porque me lo dijo un chopo.', 'Antes aquí había un tren. Yo me subí una vez y salí en 2003. No sé qué pasó en medio.'];
let juanjo = null, weird = null;
function buildJuanjo() {
  const p = roadPointNear(POI.costaneras ? { x: POI.costaneras.x + 8, z: POI.costaneras.z + 6 } : { x: 60, z: 20 });
  juanjo = mkChar({ id: 'juanjo', name: 'Juanjo', x: p.x, z: p.z, look: ['#556b2f', '#e0ac83', '#4e342e', '#5d4037'], acc: ['gafas'], lines: JUANJO_L.slice(),
    extra: () => [
      ['¿Tienes algo de lo tuyo? (30 €)', () => { if (S.money < 30) return dlgText('Juanjo', 'Sin pasta no hay viaje, colega. Los viajes cuestan.'); S.money -= 30; updMoney(); S.inv.juanjo = (S.inv.juanjo || 0) + 1; save(); dlgText('Juanjo', pickM(['Toma. No sé lo que hace. Cada vez hace una cosa. Eso es lo bonito.', 'Esta la he hecho con una receta de mi abuela y un manual de química del 74.', 'Si ves un duende, salúdale de mi parte. Me debe dinero.'])); }],
      ...(S.opioDone ? [['Venderle opio de la plantación (60 €)', () => { if (!S.inv.opio) return dlgText('Juanjo', 'No traes nada. Ve a la plantación, que las flores no se recogen solas.'); S.inv.opio--; if (!S.inv.opio) delete S.inv.opio; S.money += 60; updMoney(); save(); dlgText('Juanjo', 'Ufff… esto es material del bueno. Del de antes.'); }]] : []),
    ] });
  // melena larga
  const hair = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color: 0x5d4037 })); hair.scale.set(.27, .45, .12); hair.position.set(0, 1.47, -.1); juanjo.g.add(hair);
  juanjo.nextWp = c => ({ x: c.hx + mr(-10, 10), z: c.hz + mr(-10, 10) });
  // la fábrica del duende
  const R = roomShell('fabrica', 39, 18, 12, '#3b2f4a', '#1e1a24', '#140f1a'), G = R.G, ox = R.ox, oz = R.oz, y = IY;
  for (let i = 0; i < 4; i++) { G.box(ox - 6 + i * 4, y, oz - 3, 1, 1.6, .8, 1, 0, col('#5d6d7e'), col('#76ff03')); G.box(ox - 6 + i * 4, y + 1.6, oz - 3, .2, 1, .2, 1, 0, col('#3e4a59')); } // máquinas
  G.box(ox, y, oz + 1, 8, .7, .5, 1, 0, col('#263238'), col('#455a64')); // cinta transportadora
  for (let i = 0; i < 12; i++) G.box(ox - 7 + i * 1.3, y + .7, oz + 1, .18, .12, .18, 1, 0, col(pickM(['#ff2fb4', '#76ff03', '#00e5ff', '#ffd23f'])));
  for (let i = 0; i < 6; i++) G.box(ox - 8 + i * .8, y, oz + 4.5, .35, .9, .35, 1, 0, col('#33691e')); // barriles
  finishRoom(R); glow(ox, y + 3.38, oz, 10, 2, 0x76ff03);
  wallSign('FÁBRICA DE DROGAS · Prohibido salir', ox, y + 2.6, oz - 5.97, 0, 5, .7, '#76ff03', '#140f1a');
  for (let i = 0; i < 5; i++) { const g = personMesh('#2e7d32', '#7cb342', '#1b5e20', '#ff3d00'); g.scale.set(.55, .55, .55); g.position.set(ox - 6 + i * 3, y, oz - 1.6); scene.add(g); }
  const boss = roomNPC('fabrica', ox, oz - 1.2, 0, ['#2e7d32', '#7cb342', '#1b5e20', '#ff3d00'], 'El duende jefe'); boss.g.scale.set(.6, .6, .6);
  boss.talk = () => openDlg({ name: 'El duende jefe', text: '¡Nuevo empleado! Aquí se trabaja 25 horas al día. El sueldo son caramelos. ¿Algo que decir?', opts: [
    ['Trabajar un turno (te pagan en caramelos… y 40 €)', () => { closeDlg(); skipHours(3); S.money += 40; updMoney(); S.inv.chuches = (S.inv.chuches || 0) + 3; save(); banner('TURNO TERMINADO', 'Te pagan 40 € y 3 bolsas de chuches', 2.5); }],
    ['Escaparme por el conducto del aire', () => { closeDlg(); exitRoom(); banner('¡TE HAS ESCAPADO!', 'Te despiertas en la calle. Te duele la cabeza.', 3); }]] });
  ROOM_NAMES.fabrica = 'La fábrica del duende';
  // la plantación de opio (se desbloquea con la misión)
  const P = roomShell('opio', 40, 16, 12, '#2e2e2e', '#3e2a1a', '#1a1a1a'), Gp = P.G, px = P.ox, pz = P.oz;
  for (let r = 0; r < 4; r++) { Gp.box(px, y, pz - 3.6 + r * 2.4, 6.5, .35, .45, 1, 0, col('#4e342e'), col('#3e2a1a')); for (let i = 0; i < 18; i++) { const x = px - 6 + i * .7, z = pz - 3.6 + r * 2.4; Gp.box(x, y + .35, z, .02, .5, .02, 1, 0, col('#558b2f')); Gp.box(x, y + .85, z, .07, .05, .07, 1, 0, col(i % 3 ? '#e53935' : '#f48fb1')); } }
  finishRoom(P); for (let i = 0; i < 4; i++) glow(px, y + 2.6, pz - 3.6 + i * 2.4, 12, .25, 0xff00ff);
  ROOM_NAMES.opio = 'La macroplantación de Juanjo';
  DOORS.push({ room: 'opio', x: px, z: pz - 1, r: 3, label: 'Recoger la cosecha', short: 'RECOGER', act: () => { if (S.opioHarvest === S.dayN) return hint('Hoy ya has recogido. Las flores necesitan un día.', 2.5); S.opioHarvest = S.dayN; S.inv.opio = (S.inv.opio || 0) + 3; save(); banner('COSECHA', '+3 de opio. Juanjo te lo compra a 60 € cada uno', 3); } });
  qPOI('q_campo_opio', 'Campo de amapolas', 900, -650); qPOI('q_juanjo_casa', 'Casa de Juanjo', p.x + 30, p.z + 25);
  placeDoor('opio', POI.q_juanjo_casa.x, POI.q_juanjo_casa.z, 'La macroplantación de Juanjo', 'ENTRAR', () => { if (!S.opioDone) return openDlg({ name: 'Casa de Juanjo', text: 'La persiana está bajada. Dentro se oye un ventilador enorme.', opts: [['Vale', closeDlg]] }); enterRoom('opio'); }, 'CASA DE JUANJO', 'rgba(60,20,60,.9)');
  addSideQ21({ id: 'opio', giver: 'juanjo', name: 'Las flores de Juanjo', pay: 400,
    offer: 'Escucha… a las afueras, pasado el pantano, hay un campo de amapolas que nadie mira. Corta todas las que puedas y tráelas a mi casa. Vamos a montar la macroplantación más grande de la Sierra Oeste. Bajo techo, con luces. Como en el 82, pero bien.',
    steps: [
      { to: 'q_campo_opio', txt: 'Ve al campo de amapolas a las afueras', k: 1.3, done: 'Cortas un saco entero de amapolas. Una abeja te mira mal.' },
      { to: 'q_juanjo_casa', txt: 'Llévale las flores a casa de Juanjo sin que te pare nadie', k: 1.2, heat: .5 },
    ], after: () => { S.opioDone = true; save(); banner('MACROPLANTACIÓN', 'Ya puedes entrar en casa de Juanjo y recoger cada día', 3.5); } });
}
function useJuanjo() {
  const r = Math.random();
  if (r < .3) { weird = { k: 'gigante', t: 60 }; player.g.scale.set(2.4, 2.4, 2.4); camS.dist = 7; banner('¡ERES GIGANTE!', 'La gente te ve como un edificio con patas', 3); }
  else if (r < .65) { weird = { k: 'ovnis', t: 75, objs: [] }; banner('¿¡QUÉ ES ESO!?', 'Hay ovnis encima de San Martín y bichos verdes por la calle', 3);
    for (let i = 0; i < 4; i++) { const u = new THREE.Group(); const d = new THREE.Mesh(new THREE.CylinderGeometry(3, 4.2, .9, 20), new THREE.MeshLambertMaterial({ color: 0x9e9e9e })); const c = new THREE.Mesh(new THREE.SphereGeometry(1.6, 14, 10, 0, 6.28, 0, 1.5), new THREE.MeshBasicMaterial({ color: 0x76ff03, transparent: true, opacity: .7 })); c.position.y = .4; u.add(d, c); u.position.set(player.x + mr(-60, 60), 45 + i * 6, player.z + mr(-60, 60)); scene.add(u); weird.objs.push({ o: u, ph: i }); }
    for (let i = 0; i < 6; i++) { const g = personMesh('#33691e', '#76ff03', '#1b5e20', '#000'); g.scale.set(.7, .7, .7); const x = player.x + mr(-12, 12), z = player.z + mr(-12, 12); g.position.set(x, hgt(x, z), z); scene.add(g); weird.objs.push({ o: g, walk: 1, ph: Math.random() * 6 }); } }
  else if (r < .85) { banner('UN DUENDE TE AGARRA DEL PIE…', 'Todo se vuelve verde', 2.5); setTimeout(() => { const R = ROOMS.fabrica; S.ret = { x: player.x, z: player.z }; S.inside = 'fabrica'; player.x = R.spawn.x; player.z = R.spawn.z; player.y = IY; S.clampP = R.plat; fade(); hint('Estás en la fábrica de drogas del duende', 3); }, 1800); }
  else { weird = { k: 'reves', t: 40 }; banner('EL MUNDO SE DA LA VUELTA', 'Literalmente', 2.5); }
}
function updWeird(dt) {
  if (!weird) return; weird.t -= dt; const T = performance.now() / 1000;
  if (weird.k === 'reves') camera.rotation.z = Math.PI * Math.min(1, (40 - weird.t) / 3) * (weird.t > 3 ? 1 : weird.t / 3);
  if (weird.objs) for (const w of weird.objs) { if (w.walk) { w.o.position.x += Math.sin(T + w.ph) * dt * 1.5; w.o.position.z += Math.cos(T * .7 + w.ph) * dt * 1.5; w.o.position.y = hgt(w.o.position.x, w.o.position.z); animWalk(w.o, T * 8 + w.ph, 1, 0); } else { w.o.rotation.y += dt * 2; w.o.position.x += Math.sin(T * .5 + w.ph) * dt * 4; } }
  if (weird.t <= 0) { if (weird.k === 'gigante') { player.g.scale.set(1, 1, 1); camS.dist = 4; } if (weird.objs) for (const w of weird.objs) scene.remove(w.o); hint('El efecto de la pastilla de Juanjo se pasa… ¿o no?', 3); weird = null; }
}

// ---------------------------------------------------------------------
//  9 · FIESTAS EN PELAYOS: ligar con las de allí y pelea con los pelayeros
// ---------------------------------------------------------------------
const PELF = { on: false, crowd: [], girls: [] };
function pelayosNight() { const wd = (S.dayN || 0) % 7, h = gHour(); return (wd === 4 || wd === 5) && (h >= 22 || h < 4); }
function buildPelayosFiesta() {
  if (!POI.pelayos) return; const P = roadPointNear({ x: POI.pelayos.x + 10, z: POI.pelayos.z }), y = hgt(P.x, P.z);
  const G = new GB(); G.box(P.x, y, P.z - 8, 5, 1, 2.5, 1, 0, col('#263238'), col('#37474f')); for (const x of [-4.8, 4.8]) G.box(P.x + x, y + 1, P.z - 9.8, .12, 3.4, .12, 1, 0, col('#111')); G.box(P.x, y + 4.4, P.z - 9.8, 5, .25, .15, 1, 0, col('#111'));
  G.box(P.x + 9, y, P.z, .6, 1.1, 2.5, 1, 0, col('#5d4037'), col('#efebe9')); PELF.stage = addMesh(G, matV); PELF.stage.visible = false; PELF.P = P;
  PELF.bulbs = []; for (let i = 0; i < 16; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.12, 6, 4), new THREE.MeshBasicMaterial({ color: [0xffd23f, 0xff2fb4, 0x00e5ff, 0x76ff03][i % 4] })); b.position.set(P.x - 12 + i * 1.6, y + 4.6 + Math.sin(i) * .3, P.z - 2); b.visible = false; scene.add(b); PELF.bulbs.push(b); }
  for (let i = 0; i < 26; i++) { const g = personMesh(pickM(SHIRTS), pickM(SKINS), pickM(PANTS), pickM(['#111', '#2b1d14', '#c9a227', '#bbb'])); const x = P.x + mr(-9, 9), z = P.z + mr(-5, 4); g.position.set(x, hgt(x, z), z); g.rotation.y = Math.atan2(P.x - x, P.z - 8 - z); g.visible = false; scene.add(g); PELF.crowd.push({ g, ph: Math.random() * 6 }); }
  const names = ['Andrea', 'Lucía', 'Paula'];
  names.forEach((n, i) => { const c = mkChar({ id: 'pel_' + n.toLowerCase(), name: n + ' (de Pelayos)', x: P.x - 4 + i * 4, z: P.z + 2, look: [pickM(['#e91e63', '#7e57c2', '#26a69a', '#ffb300']), pickM(SKINS), pickM(['#111', '#37474f', '#ffffff']), pickM(['#2b1d14', '#c9a227', '#111'])],
    lines: ['¿Tú eres de San Martín? Se nota.', 'Aquí en Pelayos las fiestas son mejores, no lo niegues.', 'Si viene mi primo, tú y yo no hemos hablado.'],
    extra: () => [['Intentar ligar', () => ligar(n)], ['Invitarla a algo (5 €)', () => { if (S.money < 5) return dlgText(n, 'Si no tienes ni para una caña…'); S.money -= 5; updMoney(); S.ligue = (S.ligue || 0) + 1; save(); dlgText(n, pickM(['Bueno, vale. Pero solo una.', 'Qué detalle. Los de aquí no invitan nunca.'])); }]] });
    c.hidden = true; c.g.visible = false; PELF.girls.push(c); });
}
function ligar(n) {
  const chance = .25 + Math.min(.4, (S.fame || 0) / 400) + Math.min(.2, (S.ligue || 0) * .07) + ((S.party || 0) > 50 ? .1 : 0);
  if (Math.random() < chance) { dlgText(n, pickM(['Jajaja, eres un payaso. Toma, mi Insta. Pero no me escribas a las 4.', 'Vale, me has caído bien. Bailamos uno.', 'Mira, igual sí. Pero que no se entere nadie de Pelayos.'])); S.fame = (S.fame || 0) + 5; save(); setTimeout(() => pelayerosAngry(), 2500); }
  else dlgText(n, pickM(['Ni de coña. Pero gracias por intentarlo.', 'Jajaja no. Siguiente.', 'Eso se lo dices a todas, ¿verdad?']));
}
function pelayerosAngry() {
  if (PELF.fight) return; PELF.fight = true; closeDlg(); banner('¡LOS PELAYEROS!', '«¿Qué haces tú hablando con nuestra gente?»', 3); uiSnd('fail');
  const P = PELF.P; for (let i = 0; i < 4; i++) { const b = newPelayero(P.x + mr(-6, 6), P.z + mr(5, 9), true); b.st = 'fight'; }
  if (allies.length) hint('Tus colegas se ponen a tu lado. Esto se lía.', 3);
  setTimeout(() => PELF.fight = false, 60000);
}
function updPelayos(dt) {
  if (!PELF.P) return; const on = pelayosNight();
  if (on !== PELF.on) { PELF.on = on; PELF.stage.visible = on; for (const b of PELF.bulbs) b.visible = on; for (const c of PELF.crowd) c.g.visible = on; for (const g of PELF.girls) { g.hidden = !on; g.g.visible = on; } if (on && Math.hypot(player.x - PELF.P.x, player.z - PELF.P.z) < 500) hint('Esta noche hay fiestas en Pelayos de la Presa', 3); }
  if (!on || Math.hypot(player.x - PELF.P.x, player.z - PELF.P.z) > 120) return; const T = performance.now() / 1000;
  for (const c of PELF.crowd) { const b = Math.sin(T * 7.5 + c.ph); c.g.position.y = hgt(c.g.position.x, c.g.position.z) + Math.abs(b) * .06; const a = c.g.userData.arms; if (a) { a[0].rotation.x = -1.4 + b * .5; a[1].rotation.x = -1.4 - b * .5; } }
}

// ---------------------------------------------------------------------
//  10 · CONGUI, EL BORRACHO DEL PUEBLO
// ---------------------------------------------------------------------
let congui = null, conguiT = 0;
function buildCongui() {
  const p = roadPointNear(POI.corredera || { x: 0, z: 0 });
  congui = mkChar({ id: 'congui', name: 'Congui', x: p.x + 6, z: p.z + 4, look: ['#8d6e63', '#d7a27f', '#4e342e', '#9e9e9e'],
    lines: ['¡Eeeh, tú! ¿Tú eres el de… el de… bueno, da igual. ¡Salud!', 'El vino de cartón es lo mejor que ha inventado el ser humano. Después del cartón.', 'Yo antes era el más guapo de San Martín. Pregúntale a tu madre. Bueno, mejor no.', 'Que no estoy borracho, que el suelo está torcido.', 'Una vez escondí una cosa en 1998 y no me acuerdo dónde. Bueno, sí me acuerdo. Pero no te lo digo. Bueno, sí.'] });
  const box = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color: 0x7b1fa2 })); box.scale.set(.08, .18, .06); box.position.set(.28, .95, .1); congui.g.add(box);
  congui.nextWp = c => ({ x: c.hx + mr(-6, 6), z: c.hz + mr(-6, 6) });
  qPOI('q_congui_tesoro', 'Lo que escondió Congui', (POI.chopera || POI.corredera).x + 18, (POI.chopera || POI.corredera).z - 10);
  POI.q_congui = { id: 'q_congui', name: 'Congui', x: congui.x, z: congui.z, kind: 'q', rp: { x: congui.x, z: congui.z } };
  addSideQ21({ id: 'congui', giver: 'congui', name: 'Un vinito pa\' Congui', pay: 50,
    offer: '¡Oye, oye! Hazme un favor… tráeme un vinito de cartón, que se me ha acabado. Y si me lo traes… te cuento dónde escondí una cosa en el 98. Palabra de Congui.',
    steps: [
      { txt: 'Compra un vino de cartón (Ayu o cualquier tienda de alimentación)', custom: { upd: () => (S.inv.vino || 0) > 0 } },
      { to: 'q_congui', txt: 'Llévale el vino a Congui (no para quieto)', k: 1 , done: 'Congui: «¡Mi vida! Vale, vale: en la Chopera, detrás del tercer árbol. O del cuarto.»' },
      { to: 'q_congui_tesoro', txt: 'Busca lo que escondió Congui en la Chopera', k: 1.2, done: 'Desentierras una lata de galletas con 200 € en pesetas… y 200 € en euros.' },
    ], after: () => { if (S.inv.vino) { S.inv.vino--; if (!S.inv.vino) delete S.inv.vino; } S.money += 200; updMoney(); save(); } });
}
function updCongui(dt) {
  if (!congui) return; const T = performance.now() / 1000;
  congui.g.rotation.z = Math.sin(T * 1.7) * .14; // se tambalea
  if (congui.moving) congui.g.rotation.y += Math.PI / 2 * .02; // anda de lado
  if (POI.q_congui) { POI.q_congui.x = congui.x; POI.q_congui.z = congui.z; POI.q_congui.rp = { x: congui.x, z: congui.z }; }
  conguiT -= dt; if (conguiT > 0) return; conguiT = mr(70, 140);
  if (Math.hypot(player.x - congui.x, player.z - congui.z) < 60) { conguiT = 20; return; }
  const spots = ['corredera', 'corredera', 'estacion', 'bola2', 'iglesia', 'toros', 'chopera', 'costaneras', 'supeco'].map(k => POI[k]).filter(Boolean), t = pickM(spots), q = roadPointNear({ x: t.x + mr(-10, 10), z: t.z + mr(-10, 10) });
  congui.x = congui.hx = q.x; congui.z = congui.hz = q.z; congui.g.position.set(q.x, hgt(q.x, q.z) + .08, q.z);
  congui.lying = Math.random() < .4; congui.g.rotation.x = congui.lying ? -1.45 : 0; if (congui.lying) congui.g.position.y = hgt(q.x, q.z) + .25;
}

// ---------------------------------------------------------------------
//  11 · YISUS Y SUS GRAFFITIS (easter egg) · invitar a fumar a Yisus, Fonsi y Papi
// ---------------------------------------------------------------------
function graffitiTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
  g.strokeStyle = '#fff'; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round'; const w = (n = 3) => mr(-n, n);
  g.beginPath(); g.ellipse(110 + w(), 120 + w(), 58, 74, w(.1), 0, 6.3); g.stroke(); // cabeza
  for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(70 + i * 18, 56 + w()); g.lineTo(78 + i * 18 + w(4), 24 + w(6)); g.stroke(); } // pelos de punta
  for (const ex of [88, 132]) { g.beginPath(); g.arc(ex + w(), 108 + w(), 16, 0, 6.3); g.stroke(); g.beginPath(); g.arc(ex + 4, 110, 4, 0, 6.3); g.fillStyle = '#fff'; g.fill(); } // ojos saltones
  g.beginPath(); g.moveTo(110, 120); g.quadraticCurveTo(100 + w(), 146, 116, 146); g.stroke(); // nariz
  g.beginPath(); g.arc(110, 160, 26, .2, 2.9); g.stroke(); // sonrisa
  g.lineWidth = 5; g.font = 'italic 900 38px sans-serif'; g.fillStyle = '#fff'; g.save(); g.translate(150, 222); g.rotate(-.18); g.fillText('Yisus', 0, 0); g.restore();
  g.beginPath(); g.moveTo(150, 232); g.lineTo(236, 214); g.stroke(); // subrayado de la firma
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; return t;
}
const YISUS = { spots: [], met: false };
let yisus = null, yisusMoto = null, yisusAudio = null;
function buildYisus() {
  const keys = ['corredera', 'estacion', 'bola2', 'chopera', 'costaneras', 'piscina', 'toros', 'ies', 'supeco', 'iglesia'];
  const mat = new THREE.MeshBasicMaterial({ map: graffitiTex(), transparent: true, depthWrite: false }), cont = new THREE.MeshLambertMaterial({ color: 0x2e7d32 });
  for (const k of keys) { const p0 = POI[k]; if (!p0) continue; const r = nearSeg(p0.x + 8, p0.z + 8, 60, s => s.drive); if (!r) continue; const s = r.s, off = s.w / 2 + 1.3, x = s.ax + s.dx * r.t - s.dz * off, z = s.az + s.dz * r.t + s.dx * off, y = hgt(x, z), yaw = Math.atan2(s.dx, s.dz);
    const c = new THREE.Mesh(BOX, cont); c.scale.set(1.1, 1.45, 1.6); c.position.set(x, y + .72, z); c.rotation.y = yaw; scene.add(c); addBld({ x, z, hw: .55, hd: .8, c: Math.cos(yaw), s: -Math.sin(yaw), top: y + 1.45 });
    for (const sg of [1, -1]) { const d = new THREE.Mesh(new THREE.PlaneGeometry(.95, .95), mat); d.position.set(x + Math.cos(yaw) * .57 * sg, y + .82, z - Math.sin(yaw) * .57 * sg); d.rotation.y = yaw + Math.PI / 2 * sg; scene.add(d); }
    YISUS.spots.push({ x: x + Math.sin(yaw + Math.PI / 2) * 1.6, z: z + Math.cos(yaw + Math.PI / 2) * 1.6, name: p0.name }); }
  const sp = YISUS.spots[0] || { x: 0, z: 0 };
  yisus = mkChar({ id: 'yisus', name: 'Yisus', x: sp.x, z: sp.z, look: ['#212121', '#d9a066', '#37474f', '#111'], opt: { cap: '#c62828' },
    lines: ['Pinto donde soy feliz. Así cuando paso por ahí, el sitio me devuelve la sonrisa.', '¿Has visto mi cara en el contenedor de la Estación? Esa la hice un día de lluvia.', 'El spray blanco es el más sincero. No engaña.', 'La moto y la música a tope. Así se piensa mejor.'],
    extra: () => [smokeOpt('yisus', ['maria', 'polen', 'dry', 'hachis'], 'Yisus', ['Uff, gracias, tío. Esto me inspira para el próximo.', 'Fumando así me salen las mejores caras.'])] });
  yisus.hidden = true; yisus.g.visible = false;
  const spray = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color: 0xffffff })); spray.scale.set(.05, .16, .05); spray.position.set(.28, 1.1, .2); yisus.g.add(spray);
  yisusMoto = new THREE.Mesh(bikeGeo('moto', '#111111'), matV); yisusMoto.visible = false; scene.add(yisusMoto);
  yisusAudio = new Audio('music/thugs.mp3'); yisusAudio.loop = true; yisusAudio.volume = 0;
  if (S.yisusDay === undefined) { S.yisusDay = (S.dayN || 0) + 1 + Math.floor(Math.random() * 6); save(); }
  YISUS.met = !!S.yisusMet;
  const YM = [
    { id: 'yisus_spray', name: 'Sprays para Yisus', offer: 'Me he quedado sin blanco. En Decoraciones San Martín tienen. Tráeme unos cuantos y te hago una cara en tu honor.', steps: [{ to: 'd_' + (PLACE_DOORS.find(p => /Decoraciones/.test(p.n)) || { id: 'pl0' }).id, txt: 'Compra sprays blancos en Decoraciones San Martín', k: 1.2, done: 'Te llevas seis sprays blancos. La dependienta sospecha.' }, { to: 'q_yisus', txt: 'Llévale los sprays a Yisus', k: 1.2 }] },
    { id: 'yisus_deposito', name: 'Una cara en el depósito', offer: 'Quiero pintar en el depósito de agua, que se ve desde todo el pueblo. Tú vigila que no venga la poli mientras pinto.', steps: [{ to: 'q_deposito', txt: 'Ve con Yisus al depósito de agua', k: 1.3, done: 'Yisus empieza a pintar. Tú vigilas.' }, { to: 'q_deposito', txt: 'Vigila mientras pinta (no te alejes)', k: .9, heat: .6, done: '¡Ya está! Una cara enorme sonríe al pueblo.' }] },
    { id: 'yisus_moto', name: 'Ruta con Yisus', offer: 'Súbete, que nos vamos al Pantano con la música a tope. Llegamos antes de que se ponga el sol.', steps: [{ to: 'pantano', txt: 'Llega al Pantano con Yisus antes del atardecer', k: 1.5, done: 'Llegáis con el sol cayendo. Yisus pinta una cara pequeñita en una piedra.' }] },
  ];
  qPOI('q_deposito', 'Depósito de agua', 260, -330); POI.q_yisus = { id: 'q_yisus', name: 'Yisus', x: sp.x, z: sp.z, kind: 'q', rp: { x: sp.x, z: sp.z } };
  for (const m of YM) addSideQ21(Object.assign({ giver: 'yisus', pay: 200, after: () => { frAdd('yisus', 1); } }, m));
  // Fonsi y Papi también se hacen colegas si los invitas
  for (const [id, items, name, rep] of [['fonsi', ['maria', 'polen', 'dry', 'hachis'], 'Fonsi', ['¡Este es de los míos!', 'Hombre, así sí. Siéntate, siéntate.']], ['papi', ['tussi'], 'Papi', ['¡¡Eso es, eso es!!', 'Tú sí que sabes, chaval.']]]) {
    const c = chr(id); if (!c) continue; const old = c.extra; c.extra = cc => { const o = old ? old(cc) : []; o.push(smokeOpt(id, items, name, rep)); return o; };
  }
}
function smokeOpt(id, items, name, rep) {
  return [id === 'papi' ? 'Invitarle a tussi' : 'Invitarle a fumar', () => {
    const k = items.find(i => S.inv[i]); if (!k) return dlgText(name, id === 'papi' ? '¿Y el tussi? Si no traes nada no me hagas ilusiones.' : 'Si no llevas nada, ¿a qué me invitas, al aire?');
    S.inv[k]--; if (!S.inv[k]) delete S.inv[k]; try { addFx(ITEMS[k].fx || k); } catch (e) { } frAdd(id, 1.2); save(); dlgText(name, pickM(rep));
  }];
}
let yisusT = 0;
function updYisus(dt) {
  if (!yisus) return; const h = gHour(), T = performance.now() / 1000;
  if (!S.yisusMet) {
    const today = S.dayN === S.yisusDay && h >= 11 && h < 20, sp = YISUS.spots[(S.yisusDay || 0) % Math.max(1, YISUS.spots.length)];
    if (S.dayN > S.yisusDay) { S.yisusDay = S.dayN + 2 + Math.floor(Math.random() * 5); save(); }
    yisus.hidden = !today; yisus.g.visible = today; if (!today || !sp) return;
    if (Math.hypot(yisus.x - sp.x, yisus.z - sp.z) > 1) { yisus.x = yisus.hx = sp.x; yisus.z = yisus.hz = sp.z; yisus.g.position.set(sp.x, hgt(sp.x, sp.z) + .08, sp.z); }
    const [a1] = yisus.g.userData.arms || []; if (a1) a1.rotation.x = -1.7 + Math.sin(T * 6) * .3; // pintando
    if (!S.inside && !cine && Math.hypot(player.x - yisus.x, player.z - yisus.z) < 6) {
      S.yisusMet = true; save();
      playCine([
        faceShot(yisus, 4.5, 'Yisus', 'Ey… ¿me has pillado? Tranqui, no es vandalismo. Bueno, un poco sí.'),
        faceShot(yisus, 5, 'Yisus', 'Hago estas caras en los sitios que me hacen feliz. El contenedor de la Estación, el de la Bola… cada uno es un día bueno.', -.6),
        faceShot(yisus, 5, 'Yisus', 'Cuando estoy mal, paso por delante y la cara me sonríe. Es mi forma de decir lo que siento sin hablar.'),
        faceShot(yisus, 4, 'Yisus', 'Si quieres, un día te vienes conmigo. Pero no se lo cuentes a nadie, ¿eh?', .8),
      ].filter(Boolean), () => { banner('EASTER EGG · YISUS', 'Has conocido a Yisus. Ahora te lo encontrarás por el pueblo', 4); frAdd('yisus', 1); });
    }
    return;
  }
  // después: anda por el pueblo, sobre todo por la tarde; a veces va en moto con la música a tope
  yisusT -= dt; const tarde = h >= 15 && h < 22, out = tarde || (h >= 10 && h < 15 && S.dayN % 3 === 0);
  if (!out) { yisus.hidden = true; yisus.g.visible = false; yisusMoto.visible = false; yisusAudio.volume = 0; if (!yisusAudio.paused) yisusAudio.pause(); return; }
  yisus.hidden = false; yisus.g.visible = true;
  if (yisusT <= 0) { yisusT = mr(80, 160); if (Math.hypot(player.x - yisus.x, player.z - yisus.z) > 50 || yisusT < 0) { const sp = pickM(YISUS.spots); yisus.x = yisus.hx = sp.x; yisus.z = yisus.hz = sp.z; yisus.g.position.set(sp.x, hgt(sp.x, sp.z) + .08, sp.z); YISUS.moto = Math.random() < .4; } }
  if (POI.q_yisus) { POI.q_yisus.x = yisus.x; POI.q_yisus.z = yisus.z; POI.q_yisus.rp = { x: yisus.x, z: yisus.z }; }
  yisusMoto.visible = !!YISUS.moto; if (YISUS.moto) { yisusMoto.position.set(yisus.x + 1.2, hgt(yisus.x, yisus.z), yisus.z); yisusMoto.rotation.y = .6; }
  const d = Math.hypot(player.x - yisus.x, player.z - yisus.z), vol = YISUS.moto && !S.inside && S.snd ? clamp(1 - d / 45, 0, .6) : 0;
  yisusAudio.volume = vol; if (vol > 0 && yisusAudio.paused) yisusAudio.play().catch(() => { }); if (vol === 0 && !yisusAudio.paused) yisusAudio.pause();
}

// ---------------------------------------------------------------------
//  arranque y bucle
// ---------------------------------------------------------------------
function buildBlock25() {
  try { const sv = JSON.parse(localStorage.getItem('valdeiglesias') || '{}'); for (const k of ['djSets', 'opioDone', 'opioHarvest', 'battleDone', 'yisusDay', 'yisusMet', 'ligue', 'capHint']) if (sv[k] !== undefined) S[k] = sv[k]; } catch (e) { }
  const oSave = save; save = () => { oSave(); try { const sv = JSON.parse(localStorage.getItem('valdeiglesias') || '{}'); for (const k of ['djSets', 'opioDone', 'opioHarvest', 'battleDone', 'yisusDay', 'yisusMet', 'ligue', 'capHint']) sv[k] = S[k]; localStorage.setItem('valdeiglesias', JSON.stringify(sv)); } catch (e) { } };
  buildPlaces(); addCope(); buildNave(); partyDoors(); buildAnfiBattle(); hookFurti(); hookGang(); buildJuanjo(); buildPelayosFiesta(); buildCongui(); buildYisus(); wrapDoorHours();
  const oUse = useItem; useItem = id => { if (id === 'juanjo' && S.inv.juanjo) { S.inv.juanjo--; if (!S.inv.juanjo) delete S.inv.juanjo; save(); try { renderInv(); } catch (e) { } return useJuanjo(); } return oUse(id); };
  const oCrime = crime; crime = (n, sev) => { if (n > 0) S.crimeToday = true; return oCrime(n, sev); };
  if (window.__game) Object.assign(window.__game, { PLACES, PLACE_DOORS, enterPlace, djSet, DJ, NAVE, naveDoor, startBattle, useJuanjo, PELF, YISUS, congui: () => congui, yisus: () => yisus });
}
function updBlock25(dt) { updDJ(dt); updNave(dt); updWeird(dt); updPelayos(dt); updCongui(dt); updYisus(dt); updGangDecay(); }


// =====================================================================
//  BLOQUE 26 · comercios útiles con su labor, interiores mejores,
//  casa (cocina y despensa), Cacharra (camellos y borrachera), controles
//  con señas y el Melilla, Mamelo prepotente, Pancho «¿qué pasa, macho?»
//  y David, Furti de fiesta y en el parque, el amor, y EL BARRIO
// =====================================================================

// ---------- objetos nuevos ----------
Object.assign(ITEMS, {
  carne: { n: 'Filetes de ternera', p: 6, k: 'comida', hp: 6 }, chorizo: { n: 'Chorizo de la tierra', p: 4, k: 'comida', hp: 8 }, huevos: { n: 'Docena de huevos', p: 3, k: 'comida', hp: 4 },
  verdura: { n: 'Verdura', p: 3, k: 'comida', hp: 5 }, leche: { n: 'Leche', p: 1, k: 'bebida', hp: 4 }, pasta: { n: 'Paquete de pasta', p: 2, k: 'comida', hp: 3 },
  bollos: { n: 'Bollos', p: 2, k: 'comida', hp: 8 }, pastel: { n: 'Pastel', p: 12, k: 'comida', hp: 15 }, chocolate: { n: 'Tableta de chocolate', p: 3, k: 'comida', hp: 8 },
  plato: { n: 'Plato casero', p: 0, k: 'comida', hp: 45 }, tortilla: { n: 'Tortilla de patatas', p: 0, k: 'comida', hp: 55 },
  infusion: { n: 'Infusión relajante', p: 3, k: 'bebida' }, ginseng: { n: 'Ginseng', p: 8, k: 'otro' }, valeriana: { n: 'Valeriana', p: 6, k: 'otro' },
  perfume: { n: 'Perfume', p: 35, k: 'otro' }, velas: { n: 'Velas aromáticas', p: 12, k: 'otro' }, flores: { n: 'Ramo de flores', p: 20, k: 'otro' },
  ibuprofeno: { n: 'Ibuprofeno', p: 4, k: 'otro' }, condones: { n: 'Preservativos', p: 6, k: 'otro' }, vitaminas: { n: 'Vitaminas', p: 9, k: 'otro' },
  gafas_sol: { n: 'Gafas de sol', p: 40, k: 'otro' }, cadena: { n: 'Cadena de oro', p: 400, k: 'otro' }, anillo: { n: 'Anillo', p: 250, k: 'otro' },
  spray: { n: 'Spray de pintura', p: 5, k: 'otro' },
});
const GIFTS26 = { flores: 12, velas: 8, perfume: 10, chocolate: 5, pastel: 7, anillo: 25 };

// ---------- 1 · sólo los comercios que sirven para algo, y cada uno con lo suyo ----------
const PLACE_DROP = ['Ideal Home', 'Jin Bazar', 'La Cestería de Evelia', 'Valdeisabella', 'Animalia', 'Hiper Bazar Lucía', 'BEEP Informática', 'Piensos Huellapark', 'Bazar My House', 'Ferretería David Simón', 'La Filina · Regalos', 'Centro de Jardinería', 'La Playa Mini Super', 'Ahorraves', 'Bioko Taberna'];
const PLACE_SPEC = {
  'Carnicería Justo': { items: ['carne', 'chorizo', 'huevos'], sub: 'Carne de la sierra' },
  'San Martín Natur': { items: ['fruta', 'verdura'], sub: 'Frutería' },
  'Panadería Gloria': { items: ['pan', 'bollos'], sub: 'Pan del día' },
  'Pastelería Dulces Caprichos': { items: ['pastel', 'bollos', 'chocolate'], sub: 'Pastelería' },
  'Antojos de Laurita': { items: ['chuches', 'pastel', 'refresco', 'chocolate'], sub: 'Caprichos y chuches' },
  'Serrano Chocolatería': { items: ['chocolate', 'churros', 'leche'], sub: 'Chocolate con churros' },
  'Supermercado Covirán': { items: ['pan', 'leche', 'huevos', 'pasta', 'verdura', 'carne', 'agua', 'refresco', 'cerveza', 'litrona', 'vino'] },
  'La Despensa Express': { items: ['pan', 'leche', 'huevos', 'pasta', 'verdura', 'agua', 'refresco', 'cerveza', 'vino'] },
  'Alimentación Lili': { items: ['pan', 'leche', 'chuches', 'patatas', 'refresco', 'cerveza', 'litrona', 'vino', 'tabaco'] },
  'Supermercado Iris': { items: ['pan', 'leche', 'huevos', 'pasta', 'verdura', 'carne', 'agua', 'cerveza', 'vino'] },
  'Naturaleza Herbolario': { k: 'herbo', items: ['infusion', 'ginseng', 'valeriana', 'vitaminas'], sub: 'Herbolario · Lo natural' },
  'Aromas Artesanales': { k: 'herbo', items: ['perfume', 'velas'], sub: 'Perfumes y velas (para regalar)' },
  'Farmacia Julio Álvarez': { items: ['botiquin', 'ibuprofeno', 'condones', 'vitaminas'] },
  'La Farmacia de María': { items: ['botiquin', 'ibuprofeno', 'condones', 'vitaminas'] },
  'Centro Óptico San Martín': { items: ['gafas_sol'], sub: 'Gafas de sol con estilo' },
  'Joyería Relojería Rubí': { k: 'shop', items: ['cadena', 'anillo'], sub: 'Oro y anillos' },
  'Decoraciones San Martín': { k: 'shop', items: ['spray'], sub: 'Pinturas y sprays' },
  'Bazar San Martín': { k: 'shop', items: ['mechero', 'tabaco', 'gafas_sol', 'rasca', 'agua'], sub: 'De todo un poco' },
  'Azahar Floristas': { k: 'herbo', items: ['flores'], sub: 'Ramos para quedar bien' },
  'Ropa E & B': { k: 'ropa' }, 'Sheyl Boutique': { k: 'ropa' }, 'Cris Araujo': { k: 'ropa' },
  'Marcus Pizza': { items: ['pizza', 'refresco', 'cerveza'] }, 'La Toscana Pasta & Pizza': { items: ['pizza', 'refresco', 'cana'] },
  'Massa Smash Burger': { items: ['burger', 'patatas', 'refresco'] }, 'Hamburguesería Adaros': { items: ['burger', 'patatas', 'refresco'] }, 'Café Burguer El Castillo': { items: ['burger', 'patatas', 'refresco', 'cana'] },
  'Pak España Döner Kebab': { items: ['kebab', 'durum', 'refresco'] }, 'Restaurante Diamante Rojo': { items: ['arroz', 'refresco', 'cerveza'], sub: 'Comida china' },
};
ITEMS.arroz = ITEMS.arroz || { n: 'Arroz tres delicias', p: 6, k: 'comida', hp: 30 };
const SHOP_OUTFITS = [['Chaqueta de cuero', '#2b2b2b', '#111111', 60], ['Camisa blanca de fiesta', '#fafafa', '#1b1b1b', 35], ['Chándal de marca', '#0d47a1', '#0d47a1', 70], ['Polo rosa', '#f48fb1', '#e0e0e0', 30], ['Sudadera oversize verde', '#2e7d32', '#212121', 45], ['Traje elegante', '#263238', '#263238', 150]];
function prunePlaces() {
  for (const p of [...PLACE_DOORS]) {
    if (PLACE_DROP.includes(p.n)) { const i = DOORS.findIndex(d => d.id === p.id); if (i >= 0) { const d = DOORS[i]; if (d.g) scene.remove(d.g); DOORS.splice(i, 1); } delete POI['d_' + p.id]; PLACE_DOORS.splice(PLACE_DOORS.indexOf(p), 1); continue; }
    const sp = PLACE_SPEC[p.n]; if (!sp) continue; p.spec = sp; if (sp.k) p.k2 = sp.k;
  }
}
function hookPlaceTalk() {
  const oTalk = placeTalk;
  placeTalk = function (k) {
    const p = CUR_PLACE, sp = p && p.spec;
    if (p && p.k2 === 'ropa') return clothesDlg(p.n);
    if (k === 'hair') return hairDlg(p ? p.n : 'Peluquería');
    if (sp && sp.items) { SHOPS.place = { t: p.n, sub: sp.sub || TPL[k].n, items: sp.items }; return openShop('place'); }
    return oTalk(k);
  };
  const oEnter = enterPlace; enterPlace = p => { const kk = p.k2 === 'ropa' ? 'shop' : p.k2 === 'herbo' ? 'pharm' : p.k; return oEnter(Object.assign({}, p, { k: kk })); };
}
function clothesDlg(n) {
  openDlg({ name: n, text: pickM(['¿Buscas algo en concreto? Tenemos lo último.', 'Pruébatelo sin compromiso, el probador está ahí.', 'Eso te queda que ni pintado.']), opts: [...SHOP_OUTFITS.map(([t, sh, pa, pr]) => [`${t} · ${pr} €`, () => {
    if (S.money < pr) return dlgText(n, 'Te falta dinero, guapo.'); S.money -= pr; updMoney(); S.shirt = sh; S.pant = pa; S.fame = (S.fame || 0) + Math.round(pr / 20); S.lookT = S.dayN; setHair(S.hair || '#2b1d14'); reapplyLook(); save(); closeDlg(); fade(); banner('LOOK NUEVO', t, 2.5); }]), ['Solo miraba', closeDlg]] });
}
function hairDlg(n) {
  openDlg({ name: n, text: pickM(['Siéntate. ¿Qué nos hacemos hoy?', '¿Cambio de look o lo de siempre?', 'Con esto vas a triunfar el finde, ya verás.']), opts: [...HAIRS.map(([t, pr, c]) => [`${t} · ${pr} €`, () => {
    if (S.money < pr) return dlgText(n, 'Vuelve cuando tengas para pagar.'); S.money -= pr; updMoney(); S.lookT = S.dayN; S.fame = (S.fame || 0) + 2; setHair(c); reapplyLook(); save(); closeDlg(); fade(); skipHours(.5); banner('¡NUEVO PEINADO!', t, 2.5); }]),
    ['Arreglo de barba · 6 €', () => { if (S.money < 6) return dlgText(n, 'Sin dinero, sin barba.'); S.money -= 6; updMoney(); S.lookT = S.dayN; save(); dlgText(n, 'Listo. Ya pareces una persona de bien.'); }], ['Nada', closeDlg]] });
}
function reapplyLook() { if (S.inv && S.gafasOn) addAcc(player.g, 'sol'); if (S.cadenaOn) { const m = new THREE.Mesh(new THREE.TorusGeometry(.1, .012, 6, 16), new THREE.MeshBasicMaterial({ color: 0xffd700 })); m.rotation.x = Math.PI / 2 + .3; m.position.set(0, 1.42, .06); player.g.add(m); } }
function hookItems() {
  const oUse = useItem;
  useItem = id => {
    const take = () => { S.inv[id]--; if (!S.inv[id]) delete S.inv[id]; save(); try { renderInv(); } catch (e) { } };
    if (!S.inv[id]) return oUse(id);
    switch (id) {
      case 'infusion': take(); S.tox = 0; for (const k in fxS) if (typeof fxS[k] === 'number' && k !== 'str') fxS[k] = k === 'time' || k === 'spd' ? 1 : 0; hint('Una infusión calentita. Se te pasa todo.', 2.5); return;
      case 'ginseng': take(); addFx('speed'); hint('El ginseng te pone las pilas', 2); return;
      case 'valeriana': take(); skipHours(3); S.hp = Math.min(100, S.hp + 30); hint('Duermes como un bebé tres horas', 2.5); return;
      case 'ibuprofeno': take(); S.hp = Math.min(100, S.hp + 20); S.tox = Math.max(0, (S.tox || 0) - .5); hint('Adiós resaca', 2); return;
      case 'vitaminas': take(); S.sta = Math.min(100, (S.sta || 0) + 1); hint('Te sientes más fuerte (o eso crees)', 2); return;
      case 'perfume': take(); S.perfumeT = performance.now() + 600000; hint('Hueles de maravilla. Durante un rato ligas más.', 3); return;
      case 'gafas_sol': S.gafasOn = !S.gafasOn; setHair(S.hair || '#2b1d14'); reapplyLook(); save(); hint(S.gafasOn ? 'Te pones las gafas de sol. Estilo Mamelo.' : 'Te quitas las gafas', 2); return;
      case 'cadena': if (!S.cadenaOn) { S.cadenaOn = true; S.fame = (S.fame || 0) + 25; } else S.cadenaOn = false; setHair(S.hair || '#2b1d14'); reapplyLook(); save(); hint(S.cadenaOn ? 'Cadena de oro al cuello. Respeto en el pueblo.' : 'Te guardas la cadena', 2); return;
      case 'condones': case 'velas': case 'flores': case 'anillo': case 'spray': return hint('Esto se usa en el momento adecuado', 2);
    }
    return oUse(id);
  };
}

// ---------- 2 · interiores más currados ----------
function buildRopaHerbo() {
  // tienda de ropa
  const R = roomShell('tpl_ropa', 41, 12, 8, '#f3efe9', '#bcaaa4', '#fafafa'), G = R.G, ox = R.ox, oz = R.oz, y = IY;
  for (const x of [-3.5, 0, 3.5]) { G.box(ox + x, y + 1.55, oz - .5, 1.3, .03, .03, 1, 0, col('#9e9e9e')); for (const s of [-1, 1]) G.box(ox + x + s * 1.3, y, oz - .5, .03, 1.55, .03, 1, 0, col('#9e9e9e')); for (let i = 0; i < 9; i++) G.box(ox + x - 1.1 + i * .27, y + .65, oz - .5, .1, .85, .32, 1, 0, col(pickM(['#212121', '#fafafa', '#1565c0', '#c62828', '#2e7d32', '#f48fb1', '#795548']))); }
  for (let i = 0; i < 3; i++) G.box(ox - 5.5 + i * 1.3, y, oz - 3.6, .55, 2.3, .38, 1, 0, col('#5d4037')); // probadores
  for (let i = 0; i < 3; i++) G.box(ox - 5.5 + i * 1.3, y + .1, oz - 3.21, .5, 2, .01, 1, 0, col('#8d6e63'));
  G.box(ox + 5.9, y + .4, oz - 2, .02, 1.6, .5, 1, 0, col('#cfe8f5')); // espejo
  G.box(ox + 3.8, y, oz + 2.7, 1.3, 1, .45, 1, 0, col('#3e2723'), col('#efebe9')); G.box(ox - 4, y, oz + 2.4, .7, .8, .5, 1, 0, col('#eeeeee'), col('#ffffff'));
  for (let q = 0; q < 6; q++) G.box(ox - 4.5 + q * .2, y + .8, oz + 2.4, .08, .06 + q % 2 * .04, .35, 1, 0, col(pickM(['#212121', '#c62828', '#1565c0'])));
  for (const x of [-1.8, 1.8]) { G.box(ox + x, y, oz + 1.2, .14, 1.75, .14, 1, 0, col('#fafafa')); G.box(ox + x, y + 1.05, oz + 1.2, .22, .5, .14, 1, 0, col(pickM(['#c62828', '#212121']))); } // maniquíes
  finishRoom(R); for (let i = 0; i < 3; i++) glow(ox - 4 + i * 4, y + 3.38, oz, 1.5, .5, 0xffffff);
  wallSign('NUEVA COLECCIÓN', ox, y + 2.6, oz - 3.97, 0, 3, .5, '#fff', '#111');
  const cl = roomNPC('tpl_ropa', ox + 3.8, oz + 3.2, Math.PI, ['#212121', pickM(SKINS), '#212121', '#2b1d14'], 'Dependienta'); cl.talk = () => clothesDlg(CUR_PLACE ? CUR_PLACE.n : 'Tienda de ropa');
  ROOM_NAMES.tpl_ropa = 'Tienda de ropa'; TPL.ropa = { idx: 41, n: 'Tienda de ropa', items: [], col: 'rgba(60,30,30,.92)', hours: TPL.shop.hours, t: TPL.shop.t };
  const tex = new THREE.CanvasTexture(signCanvas('ROPA')); const sp = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), new THREE.MeshBasicMaterial({ map: tex })); sp.position.set(ox, y + 3, oz - 3.96); scene.add(sp); TPL_SIGN.ropa = tex;
  // herbolario / perfumería / floristería
  const H = roomShell('tpl_herbo', 42, 9, 7, '#efe6d2', '#a1887f', '#f5efe2'), Gh = H.G, hx = H.ox, hz = H.oz;
  for (const [x, a] of [[-4.2, Math.PI / 2], [4.2, -Math.PI / 2]]) shelf(Gh, hx + x, hz - .4, a, 2.8, 2.1, .3, 6, ['#8d6e63', '#c5e1a5', '#fff59d', '#ffccbc', '#b39ddb'], '#6d4c41');
  shelf(Gh, hx, hz - 3.3, 0, 3.6, 2.1, .3, 6, ['#a5d6a7', '#ffe082', '#f8bbd0', '#ffffff'], '#6d4c41');
  Gh.box(hx, y, hz + 2, 1.4, 1, .45, 1, 0, col('#6d4c41'), col('#a1887f')); for (let i = 0; i < 5; i++) Gh.box(hx - .9 + i * .45, y + 1, hz + 2, .08, .2, .08, 1, 0, col(pickM(['#c5e1a5', '#fff59d', '#b39ddb'])));
  for (const [x, z] of [[-3.6, 2.6], [3.6, 2.6], [0, -.6]]) { Gh.box(hx + x, y, hz + z, .25, .5, .25, 1, 0, col('#8d6e63')); for (let k = 0; k < 6; k++) Gh.box(hx + x + mr(-.2, .2), y + .5 + k * .14, hz + z + mr(-.2, .2), .16, .16, .16, 1, 0, col(pickM(['#2e7d32', '#43a047', '#e91e63', '#fdd835']))); }
  finishRoom(H); glow(hx, y + 3.38, hz, 2, 1, 0xfff1d0);
  const hc = roomNPC('tpl_herbo', hx, hz + 2.5, Math.PI, ['#8bc34a', pickM(SKINS), '#5d4037', '#bbb'], 'Dependienta'); hc.talk = () => { const p = CUR_PLACE; SHOPS.place = { t: p ? p.n : 'Herbolario', sub: (p && p.spec && p.spec.sub) || '', items: (p && p.spec && p.spec.items) || ['infusion'] }; openShop('place'); };
  ROOM_NAMES.tpl_herbo = 'Herbolario'; TPL.herbo = { idx: 42, n: 'Herbolario', items: [], col: 'rgba(80,110,40,.92)', hours: TPL.shop.hours, t: TPL.shop.t };
  const tex2 = new THREE.CanvasTexture(signCanvas('HERBOLARIO')); const sp2 = new THREE.Mesh(new THREE.PlaneGeometry(3.4, .85), new THREE.MeshBasicMaterial({ map: tex2 })); sp2.position.set(hx, y + 2.85, hz - 3.46); scene.add(sp2); TPL_SIGN.herbo = tex2;
  // ahora la ropa y el herbolario usan su propio interior
  enterPlace = (function (orig) { return p => { const k = p.k2 || p.k; if (k === 'ropa' || k === 'herbo') { CUR_PLACE = p; const t = TPL_SIGN[k]; t.image = signCanvas(p.n.toUpperCase(), '#fff', k === 'ropa' ? '#3c1e1e' : '#506e28'); t.needsUpdate = true; ROOM_NAMES['tpl_' + k] = p.n; return enterRoom('tpl_' + k); } return orig(p); }; })(enterPlace);
}
function decorTemplates() {
  const add = fn => { const G = new GB(); fn(G); addMesh(G, matV); };
  const pend = (G, x, z, c) => { G.box(x, IY + 2.85, z, .01, .55, .01, 1, 0, col('#333')); G.box(x, IY + 2.6, z, .2, .22, .2, 1, 0, col(c)); };
  for (const k of ['bar', 'rest', 'food', 'shop', 'hair', 'pharm']) {
    const R = ROOMS['tpl_' + k]; if (!R) continue; const { ox, oz, w, d } = R, y = IY;
    add(G => {
      for (const sx of [-.78, .78]) G.box(ox + sx, y, oz + d / 2 - .05, .06, 2.3, .05, 1, 0, col('#4e342e')); G.box(ox, y + 2.25, oz + d / 2 - .05, .84, .06, .05, 1, 0, col('#4e342e')); // marco de puerta
      G.box(ox, y + .005, oz + d / 2 - .7, .7, .005, .45, 1, 0, col('#5d4037')); // felpudo
      G.box(ox + w / 2 - .12, y + .8, oz + d / 2 - .5, .08, .45, .08, 1, 0, col('#d50000')); // extintor
      for (let i = 0; i < 3; i++) { const side = i % 2 ? 1 : -1, z = oz - d / 4 + i * d / 5; G.box(ox + side * (w / 2 - .03), y + 1.7, z, .02, .55, .42, 1, 0, col('#3e2716')); G.box(ox + side * (w / 2 - .05), y + 1.72, z, .01, .45, .34, 1, 0, col(pickM(['#4f6b7a', '#c2185b', '#ffb300', '#3949ab', '#7cb342']))); } // cuadros y carteles
      for (const [px, pz] of [[-w / 2 + .45, d / 2 - .5], [w / 2 - .45, -d / 2 + .5]]) { G.box(ox + px, y, oz + pz, .2, .38, .2, 1, 0, col('#8d6e63')); for (let q = 0; q < 6; q++) G.box(ox + px + mr(-.18, .18), y + .38 + q * .13, oz + pz + mr(-.18, .18), .15, .15, .15, 1, 0, col(pickM(['#2e7d32', '#388e3c', '#43a047']))); } // plantas
      for (let i = 0; i < 3; i++) pend(G, ox - w / 3 + i * w / 3, oz + .5, k === 'bar' ? '#ffb74d' : '#fff3e0');
      if (k === 'bar') { G.box(ox - 4.9, y, oz + 3, .25, 1.7, .5, 1, 0, col('#455a64'), col('#ffeb3b')); G.box(ox + 3, y + 2.2, oz - 3.97, .7, .45, .02, 1, 0, col('#fff')); } // máquina de dardos y pizarra de tapas
      if (k === 'rest') { G.box(ox - 5.9, y + 1.4, oz - 2, .03, .8, 1.2, 1, 0, col('#5d4037')); for (let i = 0; i < 4; i++) G.box(ox + 5.7, y + .4 + i * .4, oz - 3, .2, .05, .5, 1, 0, col('#8d6e63')); }
      if (k === 'food') { G.box(ox - 2, y, oz + 2.4, 1.2, .95, .45, 1, 0, col('#eceff1'), col('#b3e5fc')); for (let i = 0; i < 6; i++) G.box(ox - 2.9 + i * .36, y + .7, oz + 2.4, .14, .08, .3, 1, 0, col(pickM(['#c62828', '#e57373', '#ffcc80']))); G.box(ox + 2.6, y + 1, oz + 3.1, .15, .1, .15, 1, 0, col('#9e9e9e')); } // mostrador de charcutería
      if (k === 'hair') { for (let i = 0; i < 3; i++) G.box(ox - 3 + i * 3, y + 1.92, oz - 3.97, .35, .02, .02, 1, 0, col('#fafafa')); G.box(ox + 4.8, y + 1.3, oz + 2.8, .02, .7, 1, 1, 0, col('#f48fb1')); }
      if (k === 'pharm') { G.box(ox, y + 2.9, oz - 3.97, .4, .4, .02, 1, 0, col('#00c853')); G.box(ox - 2.5, y, oz + 2.5, .5, .5, .5, 1, 0, col('#e0f2f1')); }
      if (k === 'shop') { for (let i = 0; i < 4; i++) G.box(ox - 3 + i * 2, y + 2.5, oz + 1, .4, .02, .3, 1, 0, col(pickM(['#e53935', '#1e88e5', '#fdd835']))); }
    });
  }
}

// ---------- 3 · casa: cocinar, despensa, fiesta, llamar a tu pareja ----------
const FOOD_STORE = ['carne', 'chorizo', 'huevos', 'verdura', 'leche', 'pasta', 'pan', 'fruta', 'bollos', 'pastel', 'chocolate', 'patatas', 'agua', 'refresco', 'cerveza', 'litrona', 'vino', 'plato', 'tortilla'];
function houseIds() { return Object.keys(ROOMS).filter(id => /^h_(estudio|piso|casa|atico|chalet|barrio)$/.test(id)); }
function homeDoors() {
  for (const id of houseIds()) {
    const R = ROOMS[id]; const x = R.ox + R.w / 2 - 1.2, z = R.oz - R.d / 2 + 1.4;
    DOORS.push({ room: id, x, z, r: 1.2, label: 'Cocinar', short: 'COCINA', act: cookDlg });
    DOORS.push({ room: id, x: x - 1.5, z, r: 1.1, label: 'Despensa (guardar comida y bebida)', short: 'DESPENSA', act: pantryDlg });
    DOORS.push({ room: id, x: R.ox, z: R.oz, r: 1.3, label: 'Hacer algo en casa', short: 'CASA', act: homeDlg });
  }
}
const RECIPES = [
  ['Tortilla de patatas', { huevos: 1, patatas: 1 }, 'tortilla'], ['Filete con patatas', { carne: 1, patatas: 1 }, 'plato'], ['Macarrones con chorizo', { pasta: 1, chorizo: 1 }, 'plato'],
  ['Huevos fritos con chorizo', { huevos: 1, chorizo: 1 }, 'plato'], ['Ensalada de la huerta', { verdura: 1 }, 'plato'], ['Bocata de chorizo', { pan: 1, chorizo: 1 }, 'bocata'],
];
function cookDlg() {
  openDlg({ name: 'La cocina', text: 'Fogón, sartén y un poco de grasa de 2019. ¿Qué cocinas? (Los ingredientes salen de la mochila o de la despensa).', opts: [...RECIPES.map(([n, need, out]) => {
    const have = k => (S.inv[k] || 0) + ((S.pantry || {})[k] || 0); const ok = Object.entries(need).every(([k, q]) => have(k) >= q);
    return [`${n}${ok ? '' : ' (faltan ingredientes)'}`, () => {
      if (!ok) return dlgText('La cocina', 'Te falta: ' + Object.keys(need).filter(k => have(k) < need[k]).map(k => ITEMS[k].n).join(', ') + '. Hay carnicería, frutería y súper en el pueblo.');
      for (const [k, q] of Object.entries(need)) for (let i = 0; i < q; i++) { if ((S.pantry || {})[k]) { S.pantry[k]--; if (!S.pantry[k]) delete S.pantry[k]; } else { S.inv[k]--; if (!S.inv[k]) delete S.inv[k]; } }
      closeDlg(); fade(); skipHours(.5); S.inv[out] = (S.inv[out] || 0) + 1; S.cooked = (S.cooked || 0) + 1; save(); banner('¡A COMER!', n + ' listo. Está en la mochila.', 2.5); uiSnd('pickup');
    }]; }), ['Nada', closeDlg]] });
}
function pantryDlg() {
  S.pantry = S.pantry || {}; const P = S.pantry, mine = Object.keys(S.inv).filter(k => FOOD_STORE.includes(k)), stored = Object.keys(P);
  openDlg({ name: 'La despensa', text: stored.length ? 'Guardado: ' + stored.map(k => ITEMS[k].n + ' ×' + P[k]).join(', ') : 'Vacía. Hasta las arañas se han mudado.', opts: [
    ...mine.slice(0, 5).map(k => [`Guardar ${ITEMS[k].n} (${S.inv[k]})`, () => { P[k] = (P[k] || 0) + S.inv[k]; delete S.inv[k]; save(); pantryDlg(); }]),
    ...stored.slice(0, 5).map(k => [`Coger ${ITEMS[k].n}`, () => { S.inv[k] = (S.inv[k] || 0) + 1; P[k]--; if (!P[k]) delete P[k]; save(); pantryDlg(); }]), ['Cerrar', closeDlg]] });
}
function homeDlg() {
  const nov = loveNovia();
  openDlg({ name: 'Tu casa', text: 'Tu casa, tus normas.', opts: [
    ['Echarte la siesta (2 horas)', () => { closeDlg(); fade(); skipHours(2); S.hp = Math.min(100, S.hp + 35); save(); hint('Siesta de las buenas', 2); }],
    ['Limpiar la casa', () => { closeDlg(); fade(); skipHours(1); S.cleanDay = S.dayN; save(); hint('La casa reluce. Si viene alguien, mejor impresión.', 2.5); }],
    ['Montar una fiesta en casa (40 €)', () => { if (S.money < 40) return dlgText('Tu casa', 'Sin 40 € para bebida, la fiesta es de agua.'); S.money -= 40; updMoney(); closeDlg(); fade(); skipHours(3); try { addParty(40, 'Fiesta en tu casa'); } catch (e) { } for (const a of allies) frAdd(a.c.id, 1.5); S.fame = (S.fame || 0) + 10; save(); banner('FIESTA EN CASA', 'Los vecinos han llamado dos veces a la Guardia Civil', 3); }],
    ...(nov ? [['Llamar a ' + nov.n + ' para que venga', () => { closeDlg(); loveAtHome(nov); }]] : []),
    ['Nada', closeDlg]] });
}

// ---------- 4 · Cacharra: dónde pillar y su borrachera ----------
function cachDrunk() { return S.cachDay === S.dayN && (S.cachN || 0) >= 4; }
function hookCacharra() {
  const c = chr('cacharra'); if (!c) return;
  const old = c.extra;
  c.extra = cc => {
    const o = old ? old(cc) : [];
    if (!S.inside) o.push(['Oye… ¿tienes algo?', () => {
      const who = [];
      if (typeof quevedoOpen === 'function' && quevedoOpen()) who.push('Quevedo tiene abierta la chocolatería, en el callejón de los Olmos. Ya sabes lo que vende de verdad.');
      if ((() => { try { return isOpen('oficina'); } catch (e) { return false; } })()) who.push('La Oficina está abierta, en la Calle del Pilar. Ahí hay de todo.');
      who.push('Jareto, el de al lado de la plaza de toros. Llama dos veces.');
      if (gHour() > 9 && gHour() < 21) who.push('Los del Rifino, sentados fuera. A veces tienen algo.');
      if (typeof samuTonight === 'function' && samuTonight().here && (gHour() >= 20 || gHour() < 5)) who.push('Esta noche está Samu en el Valleyglesias. Ese a veces invita.');
      who.push('En El Barrio, bajando por la Calle de las Tenerías, siempre hay alguien. Pero cuidado, que está lleno de secretas.');
      dlgText('Cacharra', 'Yo ahora no llevo nada, colega. Pero mira: ' + pickM(who));
    }]);
    o.push(['Invitarle a algo (5 €)', () => {
      if (S.money < 5) return dlgText('Cacharra', 'Si no tienes ni para invitarme, ¿qué haces hablándome?'); S.money -= 5; updMoney();
      if (S.cachDay !== S.dayN) { S.cachDay = S.dayN; S.cachN = 0; } S.cachN++; frAdd('cacharra', .4); save();
      dlgText('Cacharra', S.cachN >= 4 ? 'Y yo qué cojones sé… *hip*' : pickM(['¡Eso es! Salud, salud.', 'Tú sí que eres un amigo de verdad.', 'Otra, otra, que esto no ha empezado.']));
    }]);
    return o;
  };
  const yy = (n, t) => n && /^Cacharra/.test(n) && cachDrunk() && typeof t === 'string' ? 'Y yo qué cojones sé.' : t;
  const oD = dlgText; dlgText = (n, t, ...r) => oD(n, yy(n, t), ...r);
  const oO = openDlg; openDlg = o => oO(o && o.name ? Object.assign({}, o, { text: yy(o.name, o.text) }) : o);
}

// ---------- 5 · controles: los guardias fuera y con señas; si te para el Melilla, es él ----------
function hookChecks() {
  updChecks = function (dt) {
    const pc = player.car;
    for (const ck of CHECKS) {
      ck.cd -= dt; const d = pc ? Math.hypot(pc.x - ck.x, pc.z - ck.z) : 1e9;
      // decide antes de que llegues: el guardia levanta la mano (para) o te hace señas (sigue)
      if (pc && d < 45 && ck.cd <= 0 && !ck.dec && S.wanted === 0) {
        ck.dec = Math.random() > .35 + (S.gang || 0) * .006 ? 'pasa' : 'para';
        if (ck.dec === 'para' && Math.random() < .3 && !(melilla && brawlers.includes(melilla))) { const b = ck.cops.find(x => x.st === 'check'); if (b) makeMelilla(b); }
      }
      if (ck.dec && d > 60) ck.dec = null;
      const T = performance.now() / 1000;
      for (const b of ck.cops) { if (b.st !== 'check' || !b.g.userData.arms) continue; const [l, r] = b.g.userData.arms;
        if (ck.dec === 'para' && d < 45) { r.rotation.x = -2.9; r.rotation.z = 0; l.rotation.x = 0; b.g.rotation.y = Math.atan2(pc.x - b.x, pc.z - b.z); }
        else if (ck.dec === 'pasa' && d < 45) { r.rotation.x = -1.4; r.rotation.z = Math.sin(T * 6) * .6; b.g.rotation.y = Math.atan2(pc.x - b.x, pc.z - b.z); }
        else { r.rotation.z = 0; } }
      if (!pc || S.wanted > 0 || ck.cd > 0 || uiOpen() || d > 14 || !ck.dec) continue;
      if (ck.dec === 'pasa') { ck.cd = 90; ck.dec = null; hint('El guardia te hace señas para que sigas', 2.5); continue; }
      ck.cd = 150; ck.dec = null; pc.vx *= .1; pc.vz *= .1;
      const mel = ck.cops.find(b => b.melilla);
      if (mel) { hint('Es el Melilla el que te para…', 2); melillaFrisk(mel); continue; }
      openDlg({ name: 'Guardia Civil', text: 'Buenas. Control de la Guardia Civil. Pare el motor y baje la ventanilla: vamos a registrar el vehículo.', opts: [
        ['Dejar que registren el coche', () => searchCar(ck)],
        ['Mandarlos a tomar por culo', () => { closeDlg(); hint('Tú: «¡Iros a tomar por culo!»', 2.5); for (const b of ck.cops) b.st = 'fight'; setWanted(Math.max(S.wanted, 3)); }],
        ['Pisar el acelerador', () => { closeDlg(); setWanted(Math.max(S.wanted, 2)); hint('Te saltas el control…', 2); }]] });
    }
  };
  // los guardias de los controles, fuera del coche y en la carretera
  for (const ck of CHECKS) for (const b of ck.cops) { b.g.visible = true; }
}

// ---------- 6 · Mamelo prepotente · Pancho y David · La Nave sin portero ----------
function tweakPeople() {
  const m = chr('mamelo'); if (m) m.lines = ['¿Tú quién eres? Ah, nadie. Normal que no te conozca.', 'Yo pincho en Ibiza. Tú pinchas… ¿la rueda del coche?', 'Hazte una foto conmigo, anda, que así alguien te mira en Instagram.', 'Mira, chaval, yo a tu edad ya tenía más seguidores que tú amigos.', 'Las gafas de sol son para no tener que mirar a gente como tú.', 'No te ofendas, pero es que estás a otro nivel. A uno más bajo.', 'Si quieres te firmo algo. Bueno, no, que luego lo vendes.'];
  const p = chr('pancho'); if (p) p.lines = ['¿Qué pasa, macho? Aquí entra quien yo diga.', '¿Qué pasa, macho? Con zapatillas también entras, esto es San Martín.', '¿Qué pasa, macho? Si la lías dentro, la próxima te quedas aquí conmigo.'];
  const mac = (n, t) => n && /^Pancho/.test(n) && typeof t === 'string' && !/^¿?Qué pasa, macho/i.test(t) ? '¿Qué pasa, macho? ' + t : t;
  const oD = dlgText; dlgText = (n, t, ...r) => oD(n, mac(n, t), ...r);
  const oO = openDlg; openDlg = o => oO(o && o.name ? Object.assign({}, o, { text: mac(o.name, o.text) }) : o);
  if (SHOPS.lillos) SHOPS.lillos.sub = 'Te atiende David';
  const nd = DOORS.find(d => d.id === 'nave'); if (nd) nd.act = () => {
    const h = gHour(), ok = NAVE.inv >= absHour() - 8 && NAVE.inv <= absHour() + 1;
    if (!(h >= 1.5 && h < 9) || !ok) return openDlg({ name: 'La Nave', text: 'Portón cerrado. Esto es un sitio privado: solo entras si te invita alguien de dentro. Llévate bien con la gente del pueblo.', opts: [['Vale', closeDlg]] });
    enterRoom('nave'); banner('LA NAVE', 'La fiesta sigue aquí', 2.5); try { addParty(10, 'Has entrado en La Nave'); } catch (e) { }
  };
}

// ---------- 7 · Furti: fumando en el parque y borracho en los bares ----------
let furtiPark = null; const furtiBars = [];
function buildFurtiExtra() {
  const p = roadPointNear(POI.bola2 || POI.estacion);
  furtiPark = mkChar({ id: 'furti_parque', name: 'Furti', x: p.x + 4, z: p.z + 3, look: ['#2e7d32', '#e0ac83', '#2c3e50', '#2b1d14'], lines: ['Aquí, tranquilo, en el parque. Fumando un poco.', 'El parque a estas horas es lo mejor del pueblo.', '¿Quieres una calada? Bueno, no, que es la última.'] });
  const joint = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: 0xffffff })); joint.scale.set(.015, .015, .09); joint.position.set(.05, 1.58, .16); furtiPark.g.add(joint);
  furtiPark.hidden = true; furtiPark.g.visible = false;
  for (const room of ['lillos', 'cueva']) { const R = ROOMS[room]; if (!R) continue; const f = roomNPC(room, R.ox + mr(-2, 2), R.oz + mr(-1, 2), Math.random() * 6, ['#2e7d32', '#e0ac83', '#2c3e50', '#2b1d14'], 'Furti');
    f.talk = () => openDlg({ name: 'Furti', text: pickM(['*hip* ¿Tú… tú eres mi mejor amigo? Que sí, que sí que lo eres.', 'Me he tomado… ¿cuántas? Muchas. Muchas son.', 'Vamos a otro sitio… no, quédate… no, vámonos.', '¡Pon otra! ¡Que no pare esto!']), opts: [['Llevarle a casa', () => { closeDlg(); f.g.visible = false; frAdd('furti', 1); hint('Le llevas a casa. Te vomita en las zapatillas, pero te da las gracias.', 3.5); }], ['Otra ronda (5 €)', () => { if (S.money < 5) return; S.money -= 5; updMoney(); frAdd('furti', .5); try { addParty(6, 'Ronda con Furti'); } catch (e) { } dlgText('Furti', '¡Eso es! ¡Mi hermano!'); }], ['Déjale', closeDlg]] });
    furtiBars.push({ f, room }); }
}
function updFurtiExtra() {
  const h = gHour(), T = performance.now() / 1000;
  if (furtiPark) { const on = h >= 12 && h < 20 && ((S.dayN || 0) % 2 === 0); furtiPark.hidden = !on; furtiPark.g.visible = on; if (on && Math.random() < .02) puff(smokeMat, furtiPark.x, hgt(furtiPark.x, furtiPark.z) + 1.7, furtiPark.z, 1, { s0: .1, s1: .3, vy0: .3, vy1: .8, life: 1.5, spread: .1 }); }
  for (const { f, room } of furtiBars) { let on = false; try { const p = nightPlan(S.dayN); on = (h >= 23 || h < 5) && (p && p.venue === room || seeded(S.dayN * 13 + room.length)() < .4); } catch (e) { } if (f.hiddenByUser) on = false; f.g.visible = on; f.off = !on; if (on) { f.g.rotation.z = Math.sin(T * 1.6) * .16; } }
}

// ---------- 8 · EL AMOR ----------
const LOVERS = [
  { id: 'laura', n: 'Laura', look: ['#e91e63', '#f1c9a5', '#263238', '#6d3b1e'], at: 'corredera', h: [17, 23], txt: 'Trabaja en una tienda de La Marquesina. Le gusta que la hagan reír.' },
  { id: 'nerea', n: 'Nerea', look: ['#111111', '#e0ac83', '#111111', '#111'], at: 'cueva_door', h: [21, 3], txt: 'Siempre de fiesta en el Valleyglesias.' },
  { id: 'sara', n: 'Sara', look: ['#4fc3f7', '#f1c9a5', '#37474f', '#c9a227'], at: 'biblio', h: [10, 19], txt: 'Estudia en la biblioteca. Lista y un poco borde.' },
  { id: 'cristina', n: 'Cristina', look: ['#7e57c2', '#c68a5e', '#212121', '#2b1d14'], at: 'd_mercadona', h: [11, 20], txt: 'Trabaja en el Mercadona. No aguanta a los fanfarrones.' },
  { id: 'marta', n: 'Marta', look: ['#ffb300', '#f1c9a5', '#1b1b1b', '#5d4037'], at: 'lillos_door', h: [22, 4], txt: 'Canta en el Lillo\'s cuando hay concierto.' },
  { id: 'alba', n: 'Alba', look: ['#26a69a', '#e0ac83', '#ffffff', '#2b1d14'], at: 'bola2', h: [16, 21], txt: 'Pasea al perro por el Parque de la Bola.' },
];
function L26(id) { S.love = S.love || {}; return S.love[id] = S.love[id] || { v: 0, st: 'nada', last: -9, talk: -1 }; }
function loveNovia() { const id = Object.keys(S.love || {}).find(k => S.love[k].st === 'novia'); return id ? LOVERS.find(l => l.id === id) : null; }
function loveStatus(v) { return v >= 75 ? 'enamorada' : v >= 50 ? 'le gustas mucho' : v >= 25 ? 'le caes bien' : v >= 10 ? 'te conoce' : 'ni te conoce'; }
function loveAdd(id, n, why) { const o = L26(id); o.v = clamp(o.v + n, 0, 100); save(); if (why) hint(`${LOVERS.find(l => l.id === id).n}: ${why} (${n > 0 ? '+' : ''}${n} ♥)`, 2.5); }
function lookBonus() { return (S.lookT !== undefined && S.dayN - S.lookT < 3 ? .1 : 0) + (S.perfumeT && performance.now() < S.perfumeT ? .12 : 0) + (S.cleanDay === S.dayN ? .05 : 0) + (S.cadenaOn ? .05 : 0); }
function buildLovers() {
  for (const l of LOVERS) {
    const base = l.at === 'cueva_door' ? DOORS_POS.cueva : l.at === 'lillos_door' ? DOORS_POS.lillos : POI[l.at]; if (!base) continue;
    const p = roadPointNear({ x: base.x + mr(-5, 5), z: base.z + mr(-5, 5) });
    l.c = mkChar({ id: 'love_' + l.id, name: l.n, x: p.x, z: p.z, look: l.look, opt: { long: 1 }, lines: ['Hola.'], extra: () => loveOpts(l) });
    const hair = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color: new THREE.Color(l.look[3]) })); hair.scale.set(.25, .4, .1); hair.position.set(0, 1.5, -.1); l.c.g.add(hair);
    l.c.nextWp = c => ({ x: c.hx + mr(-4, 4), z: c.hz + mr(-4, 4) });
  }
}
function loveOpts(l) {
  const o = L26(l.id), nov = loveNovia(), d = S.dayN || 0;
  l.c.lines = [o.st === 'novia' ? pickM(['¡Hola, cariño! ¿Me has echado de menos?', '¿Dónde te metes? Llevas todo el día sin escribirme.', 'Hoy estás guapo, ¿eh?']) : o.st === 'ex' ? pickM(['¿Qué quieres? Ya está todo dicho.', 'No me hables.']) : o.v < 10 ? pickM(['¿Nos conocemos?', 'Hola… ¿qué tal?']) : pickM(['¡Hombre! ¿Qué tal?', 'Otra vez tú, jaja.', 'Hola, guapo.'])];
  const opts = [];
  if (o.st === 'ex') return [['Pedirle otra oportunidad', () => { if (o.v > 45 && Math.random() < .4) { o.st = 'nada'; save(); dlgText(l.n, 'Bueno… vamos a ir poco a poco. Pero como me la vuelvas a liar…'); } else dlgText(l.n, 'Ni de coña. Me hiciste mucho daño.'); }]];
  opts.push(['Hablar un rato', () => { if (o.talk === d) return dlgText(l.n, 'Ya hemos hablado hoy, ¿eh? Que no tengo todo el día.'); o.talk = d; loveAdd(l.id, 3); dlgText(l.n, l.txt + ' ' + pickM(['Me lo paso bien hablando contigo.', 'Eres más majo de lo que parecías.', '¿Siempre eres así de gracioso?'])); }]);
  if (o.st !== 'novia') opts.push(['Tirarle la caña', () => {
    const ch = .2 + o.v / 140 + lookBonus() + Math.min(.15, (S.fame || 0) / 600);
    if (Math.random() < ch) { loveAdd(l.id, 6); dlgText(l.n, pickM(['Jajaja… vale, me has sacado una sonrisa.', 'Eres un liante. Pero me gusta.', 'Cuidado, que me lo voy a creer.'])); }
    else { loveAdd(l.id, -3); dlgText(l.n, pickM(['Eso se lo dices a todas, ¿no?', 'Qué mal. De verdad, qué mal.', 'Vuelve a intentarlo cuando te duches.'])); } }]);
  const gifts = Object.keys(GIFTS26).filter(k => S.inv[k]);
  if (gifts.length) opts.push(['Hacerle un regalo', () => { setOpts(gifts.map(k => [ITEMS[k].n, () => { S.inv[k]--; if (!S.inv[k]) delete S.inv[k]; loveAdd(l.id, GIFTS26[k]); dlgText(l.n, k === 'anillo' ? '¿¡Esto es un anillo!? Estás loco… loco de verdad.' : pickM(['¡Ay, qué detalle! Nadie me regala nunca nada.', 'Me encanta. Eres un cielo.', 'Bueno, bueno… vas por buen camino.'])); }])); }]);
  if (o.v >= 30) opts.push(['Invitarla a cenar (30 €)', () => { if (S.money < 30) return dlgText(l.n, 'Si me invitas, que sea con dinero, cariño.'); S.money -= 30; updMoney(); o.last = d; closeDlg(); fade(); skipHours(2); loveAdd(l.id, 12, 'Cena perfecta'); banner('CITA CON ' + l.n.toUpperCase(), 'Cenáis en La Marquesina. Ríe con todos tus chistes.', 3); }]);
  if (o.v >= 55) opts.push(['¿Te vienes a mi casa?', () => {
    const home = PROPS.find(p => p.kind === 'casa' && S.props[p.id]); if (!home) return dlgText(l.n, '¿A tu casa? ¿Qué casa? ¿La de tu madre? Jajaja. Cómprate un piso primero.');
    if (o.v < 65 && Math.random() < .5) return dlgText(l.n, 'Hoy no… otro día, ¿vale?');
    closeDlg(); spendNight(l);
  }]);
  if (o.v >= 75 && o.st !== 'novia') opts.push(['¿Quieres ser mi novia?', () => {
    if (nov) { dlgText(l.n, '¿Y ' + nov.n + '? Todo el pueblo sabe que estás con ella. ¿Me tomas por tonta?'); loveAdd(l.id, -15); return; }
    o.st = 'novia'; o.since = d; save(); dlgText(l.n, '¡Sí! Pero como me pongas los cuernos te mato. Literalmente no, pero casi.'); banner('♥ ' + l.n.toUpperCase() + 'ES TU NOVIA', 'Cuídala, que en San Martín todo se sabe', 3.5); }]);
  if (o.st === 'novia') opts.push(['Dejarlo con ella', () => { o.st = 'ex'; o.v = Math.max(0, o.v - 50); save(); dlgText(l.n, '¿En serio? ¿Así, en la calle? Eres lo peor.'); }]);
  return opts;
}
function spendNight(l) {
  const o = L26(l.id), nov = loveNovia(); o.last = S.dayN; S.lastNight = { id: l.id, d: S.dayN };
  playCine([{ p0: V3(player.x + 4, hgt(player.x, player.z) + 3, player.z + 4), p1: V3(player.x + 3, hgt(player.x, player.z) + 6, player.z + 3), l0: V3(player.x, hgt(player.x, player.z) + 1.5, player.z), l1: V3(player.x, hgt(player.x, player.z) + 1.5, player.z), dur: 3.5, who: l.n, txt: pickM(['Vamos… pero sin hacer ruido, que tus vecinos son unos cotillas.', 'Venga, que hoy me apetece.']) }], () => {
    fade(); skipHours(8); S.hp = 100; if (S.inv.condones) { S.inv.condones--; if (!S.inv.condones) delete S.inv.condones; }
    loveAdd(l.id, 8); banner('…', 'Pasáis la noche juntos. Por la mañana te deja una nota en la nevera.', 4);
    if (nov && nov.id !== l.id) { S.cheat = { by: 'tu', with: l.id, d: S.dayN }; hint('Ojo: en San Martín todo se acaba sabiendo…', 3); }
    save();
  });
}
function loveAtHome(nov) {
  const o = L26(nov.id); if (o.cheating) return;
  fade(); skipHours(3); loveAdd(nov.id, 6); banner('PLAN EN CASA CON ' + nov.n.toUpperCase(), 'Peli, sofá y pizza. Os quedáis dormidos a la mitad.', 3);
}
let loveDayChk = -1;
function updLove() {
  for (const l of LOVERS) { if (!l.c) continue; const h = gHour(), [a, b] = l.h, on = a < b ? h >= a && h < b : h >= a || h < b, o = L26(l.id); const vis = on && !(o.st === 'novia' && o.cheating && S.inside); l.c.hidden = !vis; l.c.g.visible = vis; }
  if (loveDayChk === S.dayN) return; loveDayChk = S.dayN; const nov = loveNovia();
  // te pillan los cuernos
  if (S.cheat && nov && S.cheat.by === 'tu' && S.dayN > S.cheat.d && Math.random() < .45) { const o = L26(nov.id); o.v = Math.max(0, o.v - 40); if (o.v < 40 || Math.random() < .5) { o.st = 'ex'; banner(nov.n.toUpperCase() + 'SE HA ENTERADO', 'Te ha dejado. Lo sabe todo el pueblo.', 4); } else banner(nov.n.toUpperCase() + 'SE HA ENTERADO', 'Te ha perdonado… de momento. (−40 ♥)', 4); S.cheat = null; save(); }
  // ella también te puede mentir y poner los cuernos (más si la tienes abandonada)
  if (nov) { const o = L26(nov.id), lazy = S.dayN - (o.last || 0); o.cheating = Math.random() < (o.v < 50 ? .3 : .08) + Math.min(.25, lazy * .04); if (o.cheating) setTimeout(() => hint(` ${nov.n}: «Hoy no puedo quedar, estoy en casa de mi madre»`, 4), 4000); if (lazy > 3) o.v = Math.max(0, o.v - 3); save(); }
}
function hookHomeCheating() {
  const oEnter = enterRoom;
  enterRoom = id => {
    const r = oEnter(id); const nov = loveNovia();
    if (nov && houseIds().includes(id) && L26(nov.id).cheating && !L26(nov.id).caught) {
      const o = L26(nov.id); o.caught = true;
      setTimeout(() => openDlg({ name: 'Tu casa', text: `Entras en casa y… ${nov.n} está en el sofá con un tío que no has visto en tu vida. «¡No es lo que parece!», dice. Pues lo parece.`, opts: [
        ['Echar al tío de casa a hostias', () => { closeDlg(); o.v = Math.max(0, o.v - 25); S.fame = (S.fame || 0) + 5; save(); banner('¡FUERA DE MI CASA!', 'El tío sale corriendo en calzoncillos por la calle', 3); }],
        ['Perdonarla', () => { o.v = Math.max(0, o.v - 15); o.cheating = false; save(); dlgText(nov.n, 'Te juro que no volverá a pasar… te lo juro.'); }],
        ['Dejarla', () => { o.st = 'ex'; o.v = Math.max(0, o.v - 50); o.cheating = false; save(); dlgText(nov.n, '¡Tú tampoco eras un santo, eh!'); }]] }), 900);
    }
    return r;
  };
}

// ---------- 9 · EL BARRIO (Calle del Olivar y Arroyo del Rucero, bajo la Calle de las Tenerías) ----------
const BARRIO = { line: [[293.3, 268.3], [288.9, 275.1], [279.9, 289.1], [192.3, 272.3], [175.5, 269.4], [91.7, 254.8], [81.9, 242.9], [68.5, 239.2], [56.3, 228.7], [26.0, 194.9], [19.8, 184.7], [14.7, 176.5], [10.4, 164.5]], npcs: [], dealers: [], cops: [], secreta: null, thiefT: 40 };
function barrioKeep(x, z, r = 0) { for (let i = 0; i < 6; i++) { const [ax, az] = BARRIO.line[i], [bx, bz] = BARRIO.line[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, t = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < 24 + r * .5) return true; } return false; }
function inBarrio(x, z) { for (let i = 0; i < BARRIO.line.length - 1; i++) { const [ax, az] = BARRIO.line[i], [bx, bz] = BARRIO.line[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, t = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < 30) return true; } return false; }
function alongBarrio(i, t, side) { const [ax, az] = BARRIO.line[i], [bx, bz] = BARRIO.line[i + 1], dx = bx - ax, dz = bz - az, L26 = Math.hypot(dx, dz), ux = dx / L26, uz = dz / L26; return { x: ax + dx * t - uz * side, z: az + dz * t + ux * side, yaw: Math.atan2(ux, uz), L: L26 }; }
function buildBarrio() {
  const G = new GB();
  // la fila de casas de ladrillo rojo (dos plantas, persianas blancas, rejas abajo, puertas rojas con escalones)
  for (const seg of [4, 3]) {
    const a = alongBarrio(seg, 0, 0); const n = Math.floor(a.L / 9.5);
    for (let k = 0; k < n; k++) {
      const p = alongBarrio(seg, (k + .5) / n, 10.5), y0 = hgt(p.x, p.z), c = Math.cos(p.yaw), s = -Math.sin(p.yaw);
      const fx = (lx, lz) => [p.x + lx * Math.sin(p.yaw + Math.PI / 2) * -1 + lz * Math.sin(p.yaw), p.z + lx * Math.cos(p.yaw + Math.PI / 2) * -1 + lz * Math.cos(p.yaw)];
      G.box(p.x, y0 - 1, p.z, 4.7, 8, 4.5, c, s, col('#b5562f'), col('#8d3b24')); // bloque de ladrillo
      const front = (lz, w, h, yy, cl) => { const [x, z] = fx(-4.52, lz); G.box(x, y0 + yy, z, .04, h, w, c, s, col(cl)); };
      front(0, 4.7, 1.2, -.1, '#b0aea8'); // zócalo de bloque gris
      for (const lz of [-2.6, 0, 2.6]) { front(lz, .55, .85, 3.9, '#fafafa'); front(lz, .6, .06, 4.78, '#d32f2f'); } // ventanas de arriba con persiana blanca
      for (const lz of [-1.4, 1.6]) { front(lz, .55, .8, 1.5, '#f5f5f5'); for (let r = -2; r <= 2; r++) front(lz + r * .11, .015, .85, 1.48, '#e0e0e0'); } // ventanas de abajo con reja
      front(-3.4, .55, 2.1, .9, '#c62828'); const [sx, sz] = fx(-5.1, -3.4); for (let st = 0; st < 3; st++) G.box(sx + Math.sin(p.yaw + Math.PI / 2) * st * .25, y0 + .3 * st, sz + Math.cos(p.yaw + Math.PI / 2) * st * .25, .3, .3, .6, c, s, col('#bf5a3a')); // puerta roja y escalones
      addBld({ x: p.x, z: p.z, hw: 4.7, hd: 4.5, c, s, top: y0 + 7 });
      if (k % 3 === 1) { const [ex, ez] = fx(-5, 2.2); G.box(ex, y0, ez, .3, 1.3, .5, c, s, col('#cfcfcf')); BARRIO.tags = BARRIO.tags || []; BARRIO.tags.push({ x: ex, z: ez, yaw: p.yaw }); } // armario de la luz con pintadas
    }
  }
  // al otro lado: olivar con valla de alambre
  for (const seg of [3, 4]) { const a = alongBarrio(seg, 0, 0), n = Math.floor(a.L / 3);
    for (let k = 0; k < n; k++) { const p = alongBarrio(seg, k / n, -6.5), y0 = hgt(p.x, p.z); G.box(p.x, y0, p.z, .04, 1.4, .04, 1, 0, col('#8a8a8a')); if (k % 2 === 0) { const q = alongBarrio(seg, k / n, -12 - Math.random() * 10); const yq = hgt(q.x, q.z); G.box(q.x, yq, q.z, .1, .9, .1, 1, 0, col('#5d4037')); G.box(q.x, yq + .9, q.z, .9, .7, .9, 1, 0, col('#6b8e23')); } } }
  // la casa vieja de frontón escalonado (C. del Olivar, 3) y la nave larga de piedra
  { const p = alongBarrio(1, .3, 9), y0 = hgt(p.x, p.z), c = Math.cos(p.yaw), s = -Math.sin(p.yaw);
    G.box(p.x, y0 - .5, p.z, 3.5, 7, 4, c, s, col('#e6d3a8'), col('#c9b27e')); G.box(p.x, y0 - .5, p.z, 3.55, 2.2, 4.05, c, s, col('#8a8580')); // estuco y zócalo de piedra
    for (let i = 0; i < 4; i++) G.box(p.x, y0 + 6.5 + i * .45, p.z, 3.6 - i * .8, .45, .3, c, s, col('#e6d3a8')); // frontón escalonado
    addBld({ x: p.x, z: p.z, hw: 3.5, hd: 4, c, s, top: y0 + 7 }); BARRIO.okupa1 = p; }
  { const p = alongBarrio(2, .35, 11), y0 = hgt(p.x, p.z), c = Math.cos(p.yaw), s = -Math.sin(p.yaw);
    G.box(p.x, y0 - .5, p.z, 4, 6, 16, c, s, col('#b9b2a6'), col('#9c4a2f')); for (let i = -3; i <= 3; i++) G.box(p.x + Math.cos(p.yaw) * -4.05 + Math.sin(p.yaw) * i * 4, y0 + 3.6, p.z - Math.sin(p.yaw) * -4.05 * -1 + Math.cos(p.yaw) * i * 4, .05, .5, .45, c, s, col('#2b2b2b'));
    addBld({ x: p.x, z: p.z, hw: 4, hd: 16, c, s, top: y0 + 6 }); BARRIO.okupa2 = p; }
  // el solar vallado junto a la Plaza 46 / Arroyo del Rucero
  { const p = alongBarrio(6, .5, -9), y0 = hgt(p.x, p.z); G.box(p.x, y0 + .01, p.z, 6, .02, 6, 1, 0, col('#c8b48a')); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; G.box(p.x + Math.cos(a) * 6, y0, p.z + Math.sin(a) * 6, .04, 1.6, .04, 1, 0, col('#8a8a8a')); } }
  // contenedores verdes y amarillos
  for (const [seg, t] of [[3, .2], [4, .6], [5, .5]]) { const p = alongBarrio(seg, t, -5.2), y0 = hgt(p.x, p.z); G.box(p.x, y0, p.z, .6, 1.3, .6, 1, 0, col('#2e7d32')); G.box(p.x + 1.3, y0, p.z, .6, 1.3, .6, 1, 0, col('#fbc02d')); }
  addMesh(G, matV);
  // pintadas en los armarios de la luz
  if (BARRIO.tags) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); g.strokeStyle = '#3949ab'; g.lineWidth = 6; g.font = 'italic 900 40px sans-serif'; g.fillStyle = '#5c6bc0'; g.fillText('BARRIO', 6, 60); g.fillText('4EVER', 10, 104); const t = new THREE.CanvasTexture(cv);
    for (const tg of BARRIO.tags) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.9, .9), new THREE.MeshBasicMaterial({ map: t, transparent: true })); m.position.set(tg.x - Math.sin(tg.yaw + Math.PI / 2) * .32, hgt(tg.x, tg.z) + .8, tg.z - Math.cos(tg.yaw + Math.PI / 2) * .32); m.rotation.y = tg.yaw - Math.PI / 2; scene.add(m); } }
  const c0 = alongBarrio(4, .5, 0); const lb = textSprite('EL BARRIO', 1.1, '#ffffff', 'rgba(120,0,0,.85)'); lb.position.set(c0.x, hgt(c0.x, c0.z) + 9, c0.z); scene.add(lb);
  POI.barrio = { id: 'barrio', name: 'El Barrio (C. del Olivar)', x: c0.x, z: c0.z, kind: 'q', rp: roadPointNear(c0) };
  // camellos del barrio (más baratos… y más vigilados)
  const DEALS = [['dry', 8], ['polen', 4], ['maria', 15], ['cristal', 32], ['pastis', 12], ['coca', 50]];
  [['El Chino del Barrio', 4, .3], ['Yeyo', 3, .7], ['La Tata', 5, .5]].forEach(([n, seg, t]) => { const p = alongBarrio(seg, t, 6.5);
    const d = mkChar({ id: 'barrio_' + n.replace(/\W/g, '').toLowerCase(), name: n, x: p.x, z: p.z, look: [pickM(['#212121', '#37474f', '#4e342e']), pickM(SKINS), '#263238', '#111'], opt: { cap: '#111' },
      lines: ['¿Qué buscas? Aquí no se mira, se compra.', 'Rápido, que hay ojos por todas partes.', '¿Tú no serás secreta, no?'],
      extra: () => [['Pillar algo', () => setOpts(DEALS.map(([k, pr]) => [`${ITEMS[k].n} · ${pr} €`, () => {
        if (S.money < pr) return dlgText(n, 'Sin pasta no hay nada. Fuera.'); S.money -= pr; updMoney(); S.inv[k] = (S.inv[k] || 0) + 1; save(); dlgText(n, pickM(['Toma. Y piérdete.', 'Ni me conoces.', 'Venga, circulando.'])); barrioSeen();
      }]).concat([['Nada', closeDlg]]))]] });
    d.nextWp = c => ({ x: c.hx + mr(-2, 2), z: c.hz + mr(-2, 2) }); BARRIO.dealers.push(d); });
  // okupas sentados en la puerta
  for (const p of [BARRIO.okupa1, BARRIO.okupa2]) if (p) for (let i = 0; i < 2; i++) { const g = personMesh(pickM(['#5d4037', '#455a64', '#827717']), pickM(SKINS), '#3e2723', pickM(['#111', '#5d4037'])); const q = { x: p.x - Math.sin(p.yaw + Math.PI / 2) * -5 + i, z: p.z - Math.cos(p.yaw + Math.PI / 2) * -5 }; g.position.set(q.x, hgt(q.x, q.z) - .4, q.z); g.rotation.y = p.yaw + Math.PI / 2; scene.add(g); BARRIO.npcs.push(g); }
  // yonquis y gente rara
  for (let i = 0; i < 5; i++) { const p = alongBarrio(3 + (i % 3), Math.random(), mr(-4, 4)); const g = personMesh(pickM(['#6d4c41', '#546e7a', '#9e9d24']), pickM(SKINS), '#424242', pickM(['#111', '#5d4037', '#9e9e9e'])); g.position.set(p.x, hgt(p.x, p.z), p.z); scene.add(g); BARRIO.npcs.push(g); g.userData.wob = Math.random() * 6; }
  // la policía: pareja de patrulla y un secreta de paisano
  for (let i = 0; i < 2; i++) { const p = alongBarrio(4, .2 + i * .03, 3); const b = newCop(p.x, p.z, false); b.patrol = true; b.st = 'patrol'; BARRIO.cops.push(b); }
  { const p = alongBarrio(3, .5, 5); BARRIO.secreta = mkChar({ id: 'barrio_secreta', name: 'Un tío con pinta normal', x: p.x, z: p.z, look: ['#90a4ae', '#e0ac83', '#1a237e', '#2b1d14'], lines: ['¿Qué tal? Nada, aquí, de paseo.', 'Bonito barrio, ¿eh? Mucho movimiento.', '¿Tú vives por aquí? Por saber…'] }); BARRIO.secreta.nextWp = c => ({ x: c.hx + mr(-15, 15), z: c.hz + mr(-15, 15) }); }
}
function barrioSeen() {
  const near = (o, r) => o && Math.hypot(o.x - player.x, o.z - player.z) < r;
  const cop = BARRIO.cops.some(b => b.st !== 'down' && near(b, 28)), sec = near(BARRIO.secreta, 22) || Math.random() < .1;
  if (cop || sec) { setTimeout(() => { closeDlg(); if (sec && !cop) { banner('¡POLICÍA SECRETA!', 'El tío con pinta normal saca la placa: «¡Alto, policía!»', 3); if (BARRIO.secreta) BARRIO.secreta.name = 'Policía secreta'; } else banner('¡TE HAN VISTO PILLANDO!', 'La pareja de patrulla va a por ti', 3); setWanted(Math.max(S.wanted, 2)); for (const b of BARRIO.cops) b.st = 'fight'; }, 900); }
}
function updBarrio(dt) {
  if (!BARRIO.dealers.length) return; const inside = !S.inside && inBarrio(player.x, player.z), T = performance.now() / 1000;
  if (inside && !BARRIO.was) hint('Entras en El Barrio. Cuidado con la cartera… y con quién te ve.', 3.5); BARRIO.was = inside;
  for (const g of BARRIO.npcs) if (g.userData.wob !== undefined) { g.rotation.z = Math.sin(T * 1.3 + g.userData.wob) * .12; g.position.x += Math.sin(T * .3 + g.userData.wob) * dt * .3; }
  // ladrones: a veces uno te roba y sale corriendo
  if (inside && !player.car && S.money > 20) { BARRIO.thiefT -= dt; if (BARRIO.thiefT <= 0) { BARRIO.thiefT = mr(70, 150); if (Math.random() < .55) {
    const stolen = Math.round(S.money * mr(.1, .25)); S.money -= stolen; updMoney(); save();
    const b = newPelayero(player.x + mr(-2, 2), player.z + mr(-2, 2), false); b.st = 'flee2'; b.hp = 35; foeLabel(b, 'Chorizo', '#ff9f1a'); b.loot = stolen; BARRIO.thief = b;
    banner('¡TE HAN ROBADO ' + stolen + ' €!', 'Un chorizo sale corriendo. ¡Píllalo!', 3); uiSnd('fail'); } } }
  const th = BARRIO.thief; if (th) { if (th.st === 'down') { S.money += th.loot; updMoney(); save(); hint('Recuperas tus ' + th.loot + ' €', 2.5); BARRIO.thief = null; } else if (Math.hypot(th.x - player.x, th.z - player.z) > 120) { hint('El chorizo se ha escapado con tu dinero', 2.5); const i = brawlers.indexOf(th); if (i >= 0) { scene.remove(th.g); brawlers.splice(i, 1); } BARRIO.thief = null; } }
  // la patrulla vuelve a patrullar cuando no te buscan
  if (S.wanted === 0) for (const b of BARRIO.cops) if (b.st === 'fight') b.st = 'patrol';
}

// ---------- arranque y bucle ----------
function buildBlock26() {
  const KEYS = ['pantry', 'love', 'cheat', 'lookT', 'gafasOn', 'cadenaOn', 'cachDay', 'cachN', 'cleanDay', 'cooked', 'lastNight'];
  try { const sv = JSON.parse(localStorage.getItem('valdeiglesias') || '{}'); for (const k of KEYS) if (sv[k] !== undefined) S[k] = sv[k]; } catch (e) { }
  const oSave = save; save = () => { oSave(); try { const sv = JSON.parse(localStorage.getItem('valdeiglesias') || '{}'); for (const k of KEYS) sv[k] = S[k]; localStorage.setItem('valdeiglesias', JSON.stringify(sv)); } catch (e) { } };
  prunePlaces(); hookPlaceTalk(); buildRopaHerbo(); decorTemplates(); hookItems(); homeDoors(); hookCacharra(); hookChecks(); tweakPeople(); buildFurtiExtra(); buildLovers(); hookHomeCheating(); buildBarrio(); reapplyLook(); wrapDoorHours();
  if (window.__game) Object.assign(window.__game, { LOVERS, L26, BARRIO, inBarrio, cookDlg, pantryDlg, spendNight });
}
function updBlock26(dt) { updFurtiExtra(); updLove(); updBarrio(dt); }

// =====================================================================
//  BLOQUE 27 · la casa del Barrio (la más barata, se cae a trozos),
//  los que arreglan (Mourad, Dani Bao, Rober y El Chispas), el negocio
//  del material con Jason de distribuidor, y Arid con sus fotos
// =====================================================================

// ---------- la casa más barata del pueblo ----------
HOUSES.unshift({ id: 'casa_barrio', room: 'h_barrio', name: 'Casa en El Barrio (C. del Olivar)', price: 900, desc: 'La más barata del pueblo. Humedades, enchufes que dan calambre y una puerta que cierra a patadas. Se rompe todo. Pero desde aquí se mueve material.' });
PROPS.push({ id: 'casa_barrio', name: 'Casa en El Barrio (C. del Olivar)', price: 900, kind: 'casa', room: 'h_barrio', p: () => { const q = alongBarrio(4, .4375, 5.6); return { x: q.x, z: q.z }; } });
ROOM_NAMES.h_barrio = 'Tu casa del Barrio';
function ownBarrio() { return !!S.props.casa_barrio; }

// lo que se rompe y quién lo arregla
const BRK27 = {
  cama: { n: 'El somier de la cama', who: 'mourad', cost: 60 },
  puerta: { n: 'La puerta de la calle', who: 'mourad', cost: 80 },
  persiana: { n: 'La persiana', who: 'mourad', cost: 40 },
  techo: { n: 'Una gotera en el techo', who: 'danibao', cost: 120 },
  pared: { n: 'Una grieta en la pared', who: 'danibao', cost: 90 },
  grifo: { n: 'El grifo y la ducha', who: 'rober', cost: 55 },
  luz: { n: 'Los plomos (no hay luz)', who: 'chispas', cost: 70 },
};
const FIXERS27 = { mourad: 'Mourad (carpintero)', danibao: 'Dani Bao (albañil)', rober: 'Rober (fontanero)', chispas: 'El Chispas (electricista)' };
function brokenList() { return Object.keys(BRK27).filter(k => S.brk && S.brk[k]); }
function fixPrice(k, phone) { const b = BRK27[k]; let p = b.cost; if (fr(b.who) >= 3) p = Math.round(p * (b.who === 'danibao' ? .5 : .8)); return p + (phone ? 15 : 0); }
function doFix(k, phone) {
  const p = fixPrice(k, phone), b = BRK27[k];
  if (S.money < p) return dlgText(FIXERS27[b.who], `Son ${p} €. Sin dinero no hay arreglo, jefe.`);
  S.money -= p; updMoney(); delete S.brk[k]; frAdd(b.who, .5); save(); refreshBroken(); closeDlg(); fade();
  banner('ARREGLADO', b.n + ' · ' + p + ' €', 2.4);
}
function fixMenu(who, phone) {
  const list = brokenList().filter(k => BRK27[k].who === who);
  if (!ownBarrio()) return [['No tengo nada roto', closeDlg]];
  if (!list.length) return [['Nada, todo bien en casa', closeDlg]];
  return list.map(k => [`Arréglame: ${BRK27[k].n.toLowerCase()} · ${fixPrice(k, phone)} €`, () => doFix(k, phone)]).concat([['Luego', closeDlg]]);
}
function repairDlg() {
  const L = brokenList();
  if (!L.length) return openDlg({ name: 'Tu casa del Barrio', text: 'Por increíble que parezca, hoy no hay nada roto. Disfrútalo, que mañana se cae algo.', opts: [['Vale', closeDlg]] });
  openDlg({ name: 'Lo que está roto', text: L.map(k => '· ' + BRK27[k].n + ' (lo arregla ' + FIXERS27[BRK27[k].who] + ')').join('\n') + '\n\nPuedes llamarles (15 € de desplazamiento) o ir a buscarles.',
    opts: [...Object.keys(FIXERS27).filter(w => L.some(k => BRK27[k].who === w)).map(w => ['Llamar a ' + FIXERS27[w], () => { dlgText(FIXERS27[w], pickM(['Voy para allá. ¿Qué se ha roto ahora?', 'Otra vez tú. Esa casa está maldita, primo.', 'En diez minutos estoy, no toques nada.'])); setOpts(fixMenu(w, true)); }]), ['Dejarlo así', closeDlg]] });
}
function breakSomething() {
  if (!S.brk) S.brk = {};
  const free = Object.keys(BRK27).filter(k => !S.brk[k]); if (!free.length) return null;
  const k = pickM(free); S.brk[k] = 1; return k;
}
function updBreaks() {
  if (!ownBarrio()) return;
  if (S.brkDay === undefined) { S.brkDay = S.dayN; return; }
  if (S.brkDay === S.dayN) return;
  S.brkDay = S.dayN; const got = [];
  if (Math.random() < .7) { const k = breakSomething(); if (k) got.push(k); }
  if (Math.random() < .3) { const k = breakSomething(); if (k) got.push(k); }
  if (got.length) { S.brkNew = got; save(); refreshBroken(); }
}

// ---------- el interior: una pocilga ----------
const BRKMK27 = {};
function buildBarrioHouse() {
  const R = roomShell('h_barrio', 43, 7, 6, '#b8ad8f', '#6d6152', '#9e9684'), G = R.G, ox = R.ox, oz = R.oz;
  // manchas de humedad y desconchones
  for (const [x, z, w, h, y] of [[ox - 2, oz - 2.97, .9, .6, 2.4], [ox + 1.6, oz - 2.97, .5, .9, .2], [ox - 3.47, oz + .5, .02, .7, 1.8], [ox + 3.47, oz - 1.2, .02, .5, 2.5]]) G.box(x, IY + y, z, w > .1 ? w : .02, h, w > .1 ? .02 : .6, 1, 0, col('#7d7358'));
  for (let i = 0; i < 6; i++) G.box(ox + mr(-3, 3), IY + .005, oz + mr(-2.5, 2.5), mr(.2, .6), .01, mr(.2, .6), 1, 0, col('#4e4538')); // suelo con manchas
  // colchón en el suelo y sábana arrugada
  G.box(ox - 2.4, IY, oz - 1.6, .5, .18, 1, 1, 0, col('#d7cfc0')); G.box(ox - 2.4, IY + .18, oz - 1.4, .48, .05, .7, 1, .1, col('#8d9e7a'));
  bedSpot('h_barrio', ox - 1.4, oz - .5);
  kitchen(G, 'h_barrio', ox + 1.9, oz - 2.65, 0, 1.8);
  tvSet(G, 'h_barrio', ox + 3.1, oz + .9, -Math.PI / 2, false);
  shower(G, 'h_barrio', ox - 2.9, oz + 1.9);
  sofa(G, ox + .6, oz + 1.6, Math.PI, '#6d5d4b', .9); G.box(ox + 1.1, IY + .44, oz + 1.6, .25, .03, .25, 1, 0, col('#3e2723')); // sofá roto con un cojín de menos
  G.box(ox - .4, IY, oz + .1, .45, .45, .3, 1, 0, col('#795548')); // mesa coja
  for (let i = 0; i < 5; i++) G.box(ox - .4 + mr(-.3, .3), IY + .45, oz + .1 + mr(-.2, .2), .03, .1, .03, 1, 0, col(pickM(['#2e7d32', '#795548', '#9e9e9e']))); // latas y botellas
  G.box(ox + 3.2, IY, oz - .5, .2, .3, .2, 1, 0, col('#455a64')); G.box(ox + 3.2, IY + .3, oz - .5, .25, .4, .25, 1, 0, col('#2e7d32')); // bolsas de basura
  // ventana con persiana a medio caer (por aquí se vende)
  G.box(ox - .8, IY + 1.2, oz - 2.97, .6, .7, .02, 1, 0, col('#cfd8dc')); G.box(ox - .8, IY + 1.75, oz - 2.95, .62, .18, .03, 1, .15, col('#fafafa'));
  // bombilla pelada
  G.box(ox, IY + 3.1, oz, .01, .3, .01, 1, 0, col('#222')); G.box(ox, IY + 3.0, oz, .06, .1, .06, 1, 0, col('#fff59d'));
  wallSign('SE ALQUILA\n(MENTIRA)', ox + 3.47, IY + 2.2, oz + 2, -Math.PI / 2, .9, .4, '#fff', '#b71c1c');
  finishRoom(R);
  // puertas propias (no las de las otras casas, que aquí no caben)
  DOORS.push({ room: 'h_barrio', x: ox + 2.2, z: oz - 1.7, r: 1, label: 'Cocinar', short: 'COCINA', act: () => S.brk && S.brk.luz ? hint('Sin luz no hay vitro. Llama al Chispas', 2.5) : cookDlg() });
  DOORS.push({ room: 'h_barrio', x: ox + 2.9, z: oz - .3, r: .9, label: 'Despensa (guardar comida y bebida)', short: 'DESPENSA', act: pantryDlg });
  DOORS.push({ room: 'h_barrio', x: ox, z: oz + .6, r: 1, label: 'Hacer algo en casa', short: 'CASA', act: homeDlg });
  DOORS.push({ room: 'h_barrio', x: ox - 1.2, z: oz + 1.8, r: 1, label: 'Ver qué está roto (y llamar para arreglarlo)', short: 'REPARAR', act: repairDlg });
  DOORS.push({ room: 'h_barrio', x: ox - .8, z: oz - 2.2, r: .9, label: 'Vender por la ventana', short: 'VENTANA', act: windowDlg });
  // lo roto estropea lo que hay
  const need = { CAMA: 'cama', DUCHA: 'grifo', TELE: 'luz', NEVERA: 'luz' };
  for (const d of DOORS) if (d.room === 'h_barrio' && need[d.short]) { const k = need[d.short], a = d.act; d.act = () => {
    if (!S.brk || !S.brk[k]) return a();
    if (k === 'cama') return openDlg({ name: 'El colchón', text: 'El somier está roto: duermes en el suelo y te levantas hecho polvo.', opts: [['Dormir igualmente', () => { sleepTo(.3); setTimeout(() => { S.hp = 60; hint('Dormido… pero fatal: solo 60 de salud. Llama a Mourad', 3); }, 1000); }], ['Nada', closeDlg]] });
    hint(k === 'grifo' ? 'El grifo no echa agua. Llama a Rober el fontanero' : 'No hay luz: han saltado los plomos. Llama al Chispas', 2.8);
  }; }
  // carteles de «roto» encima de cada cosa
  const where = { cama: [ox - 2.4, oz - 1.6], puerta: [ox, oz + 2.7], persiana: [ox - .8, oz - 2.7], techo: [ox + 1.4, oz - .6], pared: [ox - 3.2, oz + .5], grifo: [ox - 2.9, oz + 1.9], luz: [ox - 1.3, oz] };
  for (const k in where) { const s = textSprite('¡ROTO! ' + BRK27[k].n.split(' (')[0], .32, '#fff', 'rgba(183,28,28,.9)'); s.scale.multiplyScalar(.3); s.userData.p = [where[k][0], IY + (k === 'techo' || k === 'luz' ? 2.9 : 1.6 + Object.keys(BRKMK27).length * .12), where[k][1]]; s.userData.sc = s.scale.clone(); s.position.set(...s.userData.p); s.scale.set(.0001, .0001, .0001); scene.add(s); BRKMK27[k] = s; }
  // gotera
  BRKMK27.drip = new THREE.Mesh(new THREE.SphereGeometry(.04, 6, 4), new THREE.MeshBasicMaterial({ color: 0x90caf9 })); BRKMK27.drip.position.set(ox + 1.4, IY + 3, oz - .6); scene.add(BRKMK27.drip);
  refreshBroken();
}
function refreshBroken() { for (const k in BRK27) { const s = BRKMK27[k]; if (s) { if (S.brk && S.brk[k]) s.scale.copy(s.userData.sc); else s.scale.set(.0001, .0001, .0001); } } if (BRKMK27.drip) BRKMK27.drip.userData.on = !!(S.brk && S.brk.techo); }
function hookBarrioEnter() {
  const o = enterRoom; enterRoom = id => { o(id); if (id !== 'h_barrio' || S.inside !== id) return; refreshBroken();
    if (S.brkNew && S.brkNew.length) { banner('SE HA ROTO', S.brkNew.map(k => BRK27[k].n).join(' · '), 3.2); S.brkNew = null; save(); }
    else if (brokenList().length) hint('Sigue roto: ' + brokenList().map(k => BRK27[k].n.toLowerCase()).join(', '), 3);
    // con la puerta rota se te cuelan: te pueden faltar cosas de la despensa
    if (S.brk && S.brk.puerta && S.pantry && Math.random() < .35) { const ks = Object.keys(S.pantry).filter(k => S.pantry[k] > 0); if (ks.length) { const k = pickM(ks); S.pantry[k]--; save(); setTimeout(() => hint('Con la puerta rota se ha colado alguien: falta ' + ((ITEMS[k] || {}).n || k).toLowerCase() + ' de la despensa', 3.5), 1500); } }
    if (!S.dist && ownBarrio()) setTimeout(() => hint('Desde esta casa puedes mover material. Te falta un distribuidor: busca a Jason en El Barrio', 4), 3800);
  };
}

// ---------- los que arreglan ----------
function buildFixers() {
  const sk = SKINS;
  // Mourad, el carpintero (al lado de Talleres Pasa y Monta)
  { const p = roadPointNear({ x: 334, z: 296 });
    const c = mkChar({ id: 'mourad', name: 'Mourad', x: p.x, z: p.z, look: ['#8d6e63', sk[2] || sk[0], '#3e2723', '#111'],
      lines: ['Madera buena, trabajo bueno. Lo barato sale caro, amigo.', 'Lo que hago yo dura cincuenta años. Lo que hacen otros, cinco minutos.', 'Esa casa del Barrio… la conozco. La puerta ya la he cambiado tres veces.', 'Tranquilo, sin prisa. La madera hay que entenderla.'],
      extra: () => [['Tengo algo roto en casa', () => { dlgText('Mourad', ownBarrio() ? 'A ver, dime. Si es de madera, lo arreglo.' : 'Tu casa está nueva, amigo. Vuelve cuando se te rompa algo.'); setOpts(fixMenu('mourad', false)); }],
        ['Tomarte un té con él', () => { if (S.money < 2) return dlgText('Mourad', 'Invito yo otro día, tranquilo.'); S.money -= 2; updMoney(); frAdd('mourad', .6); dlgText('Mourad', pickM(['Esto es té, no lo que bebéis aquí. Gracias, amigo.', 'Con un té se arregla todo. Menos las goteras, para eso Dani Bao.'])); }]] });
    c.nextWp = cc => ({ x: cc.hx + mr(-2, 2), z: cc.hz + mr(-2, 2) });
    const s = textSprite('CARPINTERÍA MOURAD', .55, '#fff', 'rgba(93,64,55,.92)'); s.position.set(p.x, hgt(p.x, p.z) + 3.4, p.z); scene.add(s); labels.push(s); }
  // Dani Bao, el albañil (en la obra del solar del Barrio)
  { const p = alongBarrio(6, .55, -6);
    const c = mkChar({ id: 'danibao', name: 'Dani Bao', x: p.x, z: p.z, look: ['#e0e0e0', sk[0], '#5d4037', '#3e2723'], opt: { cap: '#f9a825' },
      lines: ['¿Qué pasa, chaval? Aquí, poniendo ladrillos. Lo de siempre.', 'Yo hago una pared en una mañana. Y por la tarde me fumo uno mirándola.', 'Si tienes una gotera, me llamas. Si tienes un porro, también.', 'El cemento y la maría, lo que mueve este pueblo.'],
      extra: () => {
        const o = [];
        o.push(['¿Me pasas algo?', () => { if (S.daniGift === S.dayN) return dlgText('Dani Bao', 'Ya te he dado hoy, ansias. Mañana más.'); S.daniGift = S.dayN; S.inv.maria = (S.inv.maria || 0) + 1; frAdd('danibao', .3); save(); dlgText('Dani Bao', pickM(['Toma, de la mía, que la cultivo yo. Regalo.', 'Ahí tienes. No digas de dónde sale.', 'Venga, un cogollito pa ti. Que la vida es corta.'])); hint('Marihuana al inventario', 2); }]);
        o.push(['Invitarle a unas cervezas (6 €)', () => { if (S.money < 6) return dlgText('Dani Bao', 'Sin pasta no hay birras, hermano.'); S.money -= 6; updMoney(); if (S.daniBeer !== S.dayN) { S.daniBeer = S.dayN; frAdd('danibao', .8); } else frAdd('danibao', .2); save(); dlgText('Dani Bao', pickM(['¡Eso es! Unas birras y unos ladrillos, la vida.', 'Tú sí que sabes. Te hago precio, que lo sepas.', 'Brindamos por mi última pared, que está torcida pero aguanta.'])); }]);
        o.push(['Fumaros un porro de dry', () => { if (!(S.inv.dry > 0)) return dlgText('Dani Bao', '¿Y el dry? Sin dry no hay fiesta.'); S.inv.dry--; if (!S.inv.dry) delete S.inv.dry; frAdd('danibao', 1.1); save(); closeDlg(); fade(); banner('DANI BAO', fr('danibao') >= 3 ? '«Tú y yo ya somos colegas. Precio de colega para todo.»' : '«Esto pega fuerte, chaval… Tú me caes bien.»', 3); }]);
        o.push(['Tengo algo roto en casa', () => { dlgText('Dani Bao', fr('danibao') >= 3 ? 'Para ti, mitad de precio. Que somos colegas.' : 'A ver qué me cuentas. Si es de obra, es lo mío.'); setOpts(fixMenu('danibao', false)); }]);
        return o;
      } });
    c.nextWp = cc => ({ x: cc.hx + mr(-3, 3), z: cc.hz + mr(-3, 3) });
    // la obra: palés de ladrillos y una hormigonera
    const G = new GB(), y = hgt(p.x, p.z); for (let i = 0; i < 3; i++) G.box(p.x + 2 + i * 1.1, y, p.z + 1.5, .5, .7, .5, 1, 0, col('#c0663c'));
    G.box(p.x - 2, y, p.z + 1.6, .5, .9, .5, 1, 0, col('#f57f17')); G.box(p.x - 2, y + .9, p.z + 1.6, .35, .5, .35, .7, .7, col('#9e9e9e')); addMesh(G, matV); }
  // Rober, el fontanero, y El Chispas, el electricista (gente del barrio)
  { const p = alongBarrio(1, .75, -6);
    const c = mkChar({ id: 'rober', name: 'Rober el fontanero', x: p.x, z: p.z, look: ['#1565c0', sk[0], '#0d47a1', '#5d4037'],
      lines: ['Grifos, tuberías y desatascos. Lo que no quiere hacer nadie.', 'He visto cosas en las cañerías de este pueblo que no te imaginas.', 'Te cobro poco, pero te cobro.'],
      extra: () => [['Tengo algo roto en casa', () => { dlgText('Rober', 'Si es de agua, es lo mío.'); setOpts(fixMenu('rober', false)); }]] });
    c.nextWp = cc => ({ x: cc.hx + mr(-2, 2), z: cc.hz + mr(-2, 2) }); }
  { const p = alongBarrio(5, .4, -6);
    const c = mkChar({ id: 'chispas', name: 'El Chispas', x: p.x, z: p.z, look: ['#fbc02d', sk[1] || sk[0], '#37474f', '#9e9e9e'],
      lines: ['Me llaman El Chispas porque una vez me dio un calambre y me quedé así.', 'Cables, plomos y enchufes. Y algún enganche, pero eso no lo has oído.', 'En el Barrio la mitad de la luz es mía. Bueno, de Iberdrola, pero la he puesto yo.'],
      extra: () => [['Tengo algo roto en casa', () => { dlgText('El Chispas', 'A ver esos plomos… Seguro que es el enchufe del baño.'); setOpts(fixMenu('chispas', false)); }]] });
    c.nextWp = cc => ({ x: cc.hx + mr(-2, 2), z: cc.hz + mr(-2, 2) }); }
}

// ---------- el negocio: Jason, los otros camellos y los clientes ----------
const WHOLE27 = [['dry', 6], ['polen', 3], ['maria', 10], ['pastis', 8], ['cristal', 25], ['coca', 38]];
const RETAIL27 = { dry: 10, polen: 5, maria: 18, pastis: 15, cristal: 40, coca: 60 };
function distName() { return S.dist === 'jason' ? 'Jason' : S.dist || null; }
function wholesale(name, cut) {
  return WHOLE27.map(([k, p]) => { const pr = Math.max(1, p - cut); return [`5 de ${ITEMS[k].n.toLowerCase()} · ${pr * 5} €`, () => {
    if (S.money < pr * 5) return dlgText(name, 'No te llega. Vuelve con el dinero.'); S.money -= pr * 5; updMoney(); S.inv[k] = (S.inv[k] || 0) + 5; save();
    dlgText(name, pickM(['Ahí lo tienes. Ya sabes: discreción.', 'Cinco. Cuenta y no me hagas perder el tiempo.', 'Muévelo rápido, que no se pone bueno con el tiempo.'])); }]; }).concat([['Nada más', closeDlg]]);
}
function stockList() { return Object.keys(RETAIL27).filter(k => S.inv[k] > 0); }
function sellOne(k, who) {
  let p = RETAIL27[k], txt;
  const bad = S.dist && S.dist !== 'jason' && Math.random() < .35;
  if (bad) { p = Math.round(p / 2); S.dealRep = Math.max(0, (S.dealRep || 5) - 1); txt = pickM(['¿Esto qué es, harina? Te pago la mitad y gracias.', 'Esto está cortadísimo, tío. Antes era mejor.', 'Ni coloca. La próxima a otro.']); }
  else { S.dealRep = Math.min(10, (S.dealRep || 5) + .3); txt = pickM(['Gracias, jefe. Vuelvo mañana.', 'Buen material. Se lo digo a los colegas.', 'Perfecto. Ni me has visto.']); }
  S.inv[k]--; if (!S.inv[k]) delete S.inv[k]; S.money += p; S.sold = (S.sold || 0) + 1; updMoney(); save(); gangAdd(.15);
  hint(`+${p} € · ${who}: «${txt}»`, 3); return bad;
}
function windowDlg() {
  if (!S.dist) return openDlg({ name: 'La ventana', text: 'Desde aquí se vende sin salir a la calle… pero no tienes material ni contactos. Busca a Jason en El Barrio.', opts: [['Vale', closeDlg]] });
  const st = stockList(), n = Math.floor(S.cli || 0);
  if (!n) return openDlg({ name: 'La ventana', text: 'No hay nadie esperando. Los clientes van llegando poco a poco (y más si tu material es bueno).', opts: [['Esperar', closeDlg]] });
  if (!st.length) return openDlg({ name: 'La ventana', text: `Hay ${n} esperando abajo y no te queda nada. Pídele material a ${distName()}.`, opts: [['Vaya', closeDlg]] });
  const want = pickM(st);
  openDlg({ name: 'La ventana', text: `Hay ${n} esperando. Uno pide ${ITEMS[want].n.toLowerCase()} (${RETAIL27[want]} €).`, opts: [['Pasárselo', () => { S.cli--; sellOne(want, 'Cliente'); if (Math.random() < .06) { closeDlg(); banner('¡REDADA!', 'Un coche camuflado se para en la puerta', 3); setWanted(Math.max(S.wanted, 2)); exitRoom(); return; } windowDlg(); }], ['Cerrar la persiana', closeDlg]] });
}
function buildJason() {
  const p = alongBarrio(5, .75, 6.5);
  const c = mkChar({ id: 'jason', name: 'Jason', x: p.x, z: p.z, look: ['#111111', SKINS[1] || SKINS[0], '#212121', '#111'], opt: { cap: '#b71c1c' }, acc: [],
    lines: ['Yo no vendo. Yo distribuyo. Hay una diferencia.', 'Aquí todo pasa por mí. Lo que no pasa por mí, no pasa.', 'Si trabajas conmigo, trabajas tranquilo. Si me la juegas, no trabajas.', '¿Ves a esos chavales? Todos me deben algo.'],
    extra: () => {
      if (!ownBarrio()) return [['Quiero trabajar contigo', () => dlgText('Jason', 'No te conozco. Cuando vivas en el Barrio, hablamos. Marco te vende una casa barata, ya verás qué joya.')]];
      if (!S.dist) return [['Quiero mover material', () => { S.dist = 'jason'; frAdd('jason', 1); save(); banner('DISTRIBUIDOR: JASON', 'Le compras al por mayor y vendes en El Barrio o por tu ventana', 3.5); dlgText('Jason', 'Bien. Yo te paso, tú vendes, y nadie hace preguntas. Y una cosa: aquí se es fiel. Los que se van con otro por dos euros… se arrepienten.'); }]];
      if (S.dist !== 'jason') return [['Volver con él (150 €)', () => { if (S.money < 150) return dlgText('Jason', 'Ahora vienes, ¿eh? Ciento cincuenta por las molestias. Y no tienes ni eso.'); S.money -= 150; updMoney(); S.dist = 'jason'; S.distBetray = (S.distBetray || 0) + 1; save(); dlgText('Jason', 'Que no se repita. La próxima no hay vuelta.'); }], ['Nada', () => dlgText('Jason', '¿Te va bien con tu nuevo amigo? Ya me contarás cuando te pasen harina.')]];
      return [['Pedir material', () => { dlgText('Jason', 'Precio de la casa. Material bueno, del que repiten.'); setOpts(wholesale('Jason', 0)); }],
        ['¿Cómo va el negocio?', () => dlgText('Jason', `Llevas ${S.sold || 0} ventas. Tu fama en el Barrio: ${Math.round(S.dealRep || 5)}/10. ${(S.dealRep || 5) >= 7 ? 'Se habla bien de ti.' : 'Te falta calle.'}`)]];
    } });
  c.nextWp = cc => ({ x: cc.hx + mr(-1.5, 1.5), z: cc.hz + mr(-1.5, 1.5) });
}
// los otros camellos te intentan quitar de Jason
function hookRivals() {
  const list = [...BARRIO.dealers]; const jr = chr('jareto'); if (jr) list.push(jr);
  for (const d of list) { const old = d.extra; d.extra = cc => { const o = old ? old(cc) : [];
    if (!ownBarrio() || !S.dist) return o;
    if (S.dist === d.name) o.unshift(['Pedir material (más barato)', () => { dlgText(d.name, 'Dos euros menos que Jason. Pa\' que veas.'); setOpts(wholesale(d.name, 2)); }]);
    else if (S.dist === 'jason' && (S.dayN + d.name.length) % 2 === 0) o.unshift(['★ Oferta: «Te lo dejo más barato que Jason»', () => {
      dlgText(d.name, pickM(['Lo de Jason es lo mismo que lo mío, pero yo te lo dejo dos euros más barato. Piénsalo.', '¿Sigues con Jason? Te estás dejando dinero, tonto. Yo te lo dejo a menos.', 'Dos euros menos por unidad. Haz cuentas.']));
      setOpts([['Me cambio contigo', () => { S.dist = d.name; S.distBetray = (S.distBetray || 0) + 1; save(); closeDlg(); banner('NUEVO DISTRIBUIDOR', d.name + ' · dos euros menos… ya veremos', 3); jasonRevenge(); }], ['Me quedo con Jason', () => { frAdd('jason', .5); dlgText(d.name, 'Tú mismo. Luego no llores.'); }]]);
    }]);
    return o; }; }
}
function jasonRevenge() {
  setTimeout(() => { if (!inBarrio(player.x, player.z) || S.inside) { S.jasonMad = 1; save(); return; } jasonHit(); }, 25000);
}
function jasonHit() {
  S.jasonMad = 0; save(); banner('JASON SE HA ENTERADO', '«Por dos euros… Vas a aprender.»', 3);
  for (let i = 0; i < 2; i++) { const b = newPelayero(player.x + mr(-8, 8), player.z + mr(-8, 8), i === 1); b.st = 'fight'; b.gang = false; foeLabel(b, 'Los de Jason', '#ff5252'); }
}
// clientes por la calle y por la ventana
const CLI27 = { t: 30, wt: 50, cur: null };
function updClients(dt) {
  if (!ownBarrio() || !S.dist) return;
  // por la ventana van llegando, más si tu fama es buena
  CLI27.wt -= dt; if (CLI27.wt <= 0) { CLI27.wt = 90 - (S.dealRep || 5) * 5; S.cli = Math.min(6, (S.cli || 0) + 1); }
  // por la calle: alguien se te acerca a pillar
  const inside = !S.inside && inBarrio(player.x, player.z) && !player.car;
  const cur = CLI27.cur;
  if (cur) { cur.life -= dt; const dx = player.x - cur.x, dz = player.z - cur.z, d = Math.hypot(dx, dz);
    if (d > 1.6) { cur.x += dx / d * dt * 1.6; cur.z += dz / d * dt * 1.6; } cur.g.position.set(cur.x, hgt(cur.x, cur.z) + .08, cur.z); cur.g.rotation.y = Math.atan2(dx, dz); animWalk(cur.g, performance.now() / 120, d > 1.6 ? 1 : 0);
    if (cur.life <= 0 || !inside) { scene.remove(cur.g); const i = DOORS.indexOf(cur.door); if (i >= 0) DOORS.splice(i, 1); CLI27.cur = null; } return; }
  if (!inside || !stockList().length) return;
  CLI27.t -= dt; if (CLI27.t > 0) return; CLI27.t = mr(40, 75) - (S.dealRep || 5) * 2;
  const g = personMesh(pickM(['#6d4c41', '#546e7a', '#9e9d24', '#4527a0']), pickM(SKINS), '#424242', pickM(['#111', '#5d4037'])); scene.add(g);
  const a = Math.random() * 6.28, o = { g, x: player.x + Math.cos(a) * 14, z: player.z + Math.sin(a) * 14, life: 40 };
  o.door = { get x() { return o.x; }, get z() { return o.z; }, r: 2, label: 'Venderle', short: 'VENDER', act: () => {
    const st = stockList(); if (!st.length) return hint('No te queda nada', 2); const k = pickM(st);
    openDlg({ name: 'Cliente', text: `Eh… ¿tienes ${ITEMS[k].n.toLowerCase()}? Te doy ${RETAIL27[k]} €.`, opts: [['Venderle', () => { closeDlg(); sellOne(k, 'Cliente'); barrioSeen(); o.life = 0; }], ['Largo', () => { closeDlg(); o.life = 0; }]] }); } };
  DOORS.push(o.door); CLI27.cur = o; hint('Alguien se te acerca con cara de querer pillar…', 2.5);
}

// ---------- Arid: keta, chicas de carretera y fotos de gente colocada ----------
function buildArid() {
  const p = alongBarrio(2, .75, -7);
  const c = mkChar({ id: 'arid', name: 'Arid', x: p.x, z: p.z, look: ['#ad1457', SKINS[0], '#1a237e', '#111'],
    lines: ['Anoche me metí tanta keta que hablé con una farola. Y me contestó.', 'Tío, ¿tú ves los colores? Yo los oigo.', 'Las chicas de la carretera me conocen. Saben mi nombre. Y mi segundo nombre, que me lo inventé yo.', 'Me han dicho que estoy loco. Les he dicho que vale, pero que me devuelvan el mechero.', 'La keta no es una droga, es un estilo de vida. Horizontal.'],
    extra: () => [['¿Estás bien, Arid?', () => dlgText('Arid', pickM(['¿Bien? Estoy de puta madre. Bueno, eso creo. ¿Qué día es?', 'Hoy me he despertado en el olivar abrazado a una garrafa. Mejor que ayer.', 'Me noto las piernas lejos. Pero cerca. ¿Me entiendes?']))]] });
  c.wob = true; c.nextWp = cc => ({ x: cc.hx + mr(-4, 4), z: cc.hz + mr(-4, 4) });
  addSideQ21({ id: 'arid_fotos', giver: 'arid', name: 'Fotos de colgaos', pay: 120,
    offer: 'Oye, oye, ven. Tengo un proyecto artístico. Necesito fotos de gente bien colocada. Tres. Que se les vea la cara de estar en otro planeta. Por el Barrio hay muchos. Tú hazles la foto con el móvil y me las traes. Arte, hermano.',
    steps: [
      { txt: 'Hazle fotos a tres colgaos del Barrio (acércate y dale a FOTO)', custom: { upd: () => (S.aridPh || 0) >= 3 } },
      { to: 'q_arid', txt: 'Llévale las fotos a Arid', k: 1, done: 'Arid: «Mira esta… parece mi tío. Esta parece yo. Esto es arte, tío. Arte de verdad.»' },
    ], after: () => { S.aridPh = 0; S.inv.keta = (S.inv.keta || 0) + 1; save(); hint('Arid te paga y te da un poco de keta «de propina»', 3); } });
  // las fotos: los yonquis del barrio se pueden fotografiar durante la misión
  BARRIO.npcs.filter(g => g.userData.wob !== undefined).forEach((g, i) => {
    DOORS.push({ get x() { return g.position.x; }, get z() { return g.position.z; }, r: 2.2, get label() { return S.mission && S.mission.id === 'arid_fotos' && !g.userData.ph ? 'Hacerle una foto' : 'Un colgao'; }, short: 'FOTO', act: () => {
      if (!(S.mission && S.mission.id === 'arid_fotos')) return hint(pickM(['«¿Qué miras?»', '«¿Tienes un cigarro? ¿Y un euro? ¿Y un piso?»', '«Shhh… estoy escuchando el suelo.»']), 2.5);
      if (g.userData.ph) return hint('A este ya le has hecho la foto', 2);
      g.userData.ph = 1; S.aridPh = (S.aridPh || 0) + 1; save(); flash27(); uiSnd('coin');
      hint(`Foto ${S.aridPh}/3`, 2.5);
      if (Math.random() < .3) { const b = newPelayero(g.position.x + 1, g.position.z + 1, false); b.st = 'fight'; b.gang = false; b.hp = 40; foeLabel(b, 'Colgao cabreado', '#ff9f1a'); banner('«¡¿QUÉ HACES SACÁNDOME FOTOS?!»', 'Este no estaba tan colgao', 2.5); }
    } });
  });
}
function flash27() { let f = $('flash27'); if (!f) { f = document.createElement('div'); f.id = 'flash27'; f.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;transition:opacity .35s;z-index:50'; document.body.appendChild(f); } f.style.transition = 'none'; f.style.opacity = '.9'; requestAnimationFrame(() => requestAnimationFrame(() => { f.style.transition = 'opacity .35s'; f.style.opacity = '0'; })); }

// ---------- arranque y bucle ----------
function buildBlock27() {
  const KEYS = ['brk', 'brkDay', 'brkNew', 'dist', 'distBetray', 'cli', 'dealRep', 'sold', 'aridPh', 'daniGift', 'daniBeer', 'jasonMad'];
  try { const sv = JSON.parse(localStorage.getItem('valdeiglesias') || '{}'); for (const k of KEYS) if (sv[k] !== undefined) S[k] = sv[k]; } catch (e) { }
  const oSave = save; save = () => { oSave(); try { const sv = JSON.parse(localStorage.getItem('valdeiglesias') || '{}'); for (const k of KEYS) sv[k] = S[k]; localStorage.setItem('valdeiglesias', JSON.stringify(sv)); } catch (e) { } };
  if (!S.brk) S.brk = {};
  buildBarrioHouse(); hookBarrioEnter(); buildFixers(); buildJason(); hookRivals(); buildArid();
  if (window.__game) Object.assign(window.__game, { BRK27, repairDlg, windowDlg, sellOne, jasonHit, CLI27 });
}
let brkT27 = 0;
function updBlock27(dt) {
  brkT27 -= dt; if (brkT27 <= 0) { brkT27 = 2; updBreaks(); if (S.inside === 'h_barrio') refreshBroken(); if (S.jasonMad && !S.inside && inBarrio(player.x, player.z)) jasonHit(); }
  updClients(dt);
  if (BRKMK27.drip) { const dp = BRKMK27.drip.position; if (BRKMK27.drip.userData.on) { dp.y -= dt * 3; if (dp.y < IY) dp.y = IY + 3; } else dp.y = IY + 3.3; }
}


// ============================================================================
//  BLOQUE 28 · la historia en archivos aparte (carpeta historia/)
//  Quien escribe la historia toca solo historia/*.yaml, nunca este archivo.
//  - personajes.yaml: frases de cada personaje (si un personaje sale ahí, sus frases mandan sobre las de aquí).
//  - misiones.yaml: misiones secundarias nuevas, hechas solo con datos.
//  Si algo está mal escrito, el juego no se rompe: ignora esa parte y lo apunta en HIST28.errores
//  (lo ve la prueba de humo y la consola del navegador).
// ============================================================================
const HIST28 = { personajes: {}, misiones: [], errores: [] };
function histErr(archivo, txt) { HIST28.errores.push(archivo + ': ' + txt); console.warn('[historia] ' + archivo + ': ' + txt); }
async function histYaml(archivo) {
  let txt;
  try { const r = await fetch('historia/' + archivo, { cache: 'no-cache' }); if (!r.ok) return null; txt = await r.text(); } catch (e) { return null; } // sin conexión: el juego sigue con lo de siempre
  if (!window.jsyaml) { histErr(archivo, 'falta lib/js-yaml.min.js'); return null; }
  try { return jsyaml.load(txt); } catch (e) { histErr(archivo, 'está mal escrito' + (e.mark ? ' en la línea ' + (e.mark.line + 1) : '') + ': ' + (e.reason || e.message)); return null; }
}
const HIST_PASO = { // cómo se escribe cada paso en misiones.yaml → cómo lo entiende el juego
  ir: (p, st) => { st.to = String(p.ir); if (p.tiempo !== undefined) st.k = +p.tiempo || 1; if (p.hecho) st.done = String(p.hecho); if (p.sospecha !== undefined) st.heat = +p.sospecha || 0; },
  busca: (p, st) => { st.wanted = Math.max(1, Math.min(5, Math.round(+p.busca) || 1)); },
  pelea: (p, st) => { st.fight = 1; },
  banda: (p, st) => { st.gang = 1; st.at = String(p.banda); st.n = Math.max(1, Math.min(10, Math.round(+p.cuantos) || 5)); },
  fuego: (p, st) => { st.fire = 1; },
};
// carga y comprueba la forma de los archivos (antes de montar el pueblo, para que las misiones entren con las demás)
async function cargarHistoria() {
  const per = await histYaml('personajes.yaml');
  if (per && typeof per === 'object' && !Array.isArray(per)) {
    for (const id in per) {
      const v = per[id], fr = v && v.frases;
      if (!Array.isArray(fr) || !fr.length || fr.some(f => typeof f !== 'string' || !f.trim())) { histErr('personajes.yaml', `«${id}»: necesita «frases:» con al menos una frase de texto`); continue; }
      HIST28.personajes[id] = { frases: fr.map(f => f.trim()), noche: Array.isArray(v.noche) ? v.noche.filter(f => typeof f === 'string' && f.trim()) : null };
    }
  } else if (per !== null && per !== undefined) histErr('personajes.yaml', 'debe ser una lista de personajes (el id y debajo «frases:»)');
  const mis = await histYaml('misiones.yaml');
  if (mis !== null && mis !== undefined && !Array.isArray(mis)) histErr('misiones.yaml', 'debe ser una lista de misiones, cada una empezando por «- id:»');
  for (const [i, o] of (Array.isArray(mis) ? mis : []).entries()) {
    const donde = `misión ${i + 1}${o && o.id ? ' («' + o.id + '»)' : ''}`, falta = ['id', 'quien', 'nombre', 'paga', 'oferta', 'pasos'].filter(k => !o || o[k] === undefined || o[k] === null || o[k] === '');
    if (falta.length) { histErr('misiones.yaml', `${donde}: falta ${falta.join(', ')}`); continue; }
    if (!/^[a-z0-9_]+$/.test(String(o.id))) { histErr('misiones.yaml', `${donde}: el id solo puede llevar minúsculas, números y _`); continue; }
    if (MISSIONS.some(m => m.id === o.id) || HIST28.misiones.some(m => m.id === o.id)) { histErr('misiones.yaml', `${donde}: ya hay otra misión con ese id`); continue; }
    if (!Array.isArray(o.pasos) || !o.pasos.length) { histErr('misiones.yaml', `${donde}: «pasos:» debe tener al menos un paso`); continue; }
    const steps = []; let bien = true;
    o.pasos.forEach((p, j) => {
      const tipo = p && typeof p === 'object' && Object.keys(HIST_PASO).find(k => p[k] !== undefined);
      if (!tipo) { bien = false; return histErr('misiones.yaml', `${donde}, paso ${j + 1}: debe ser ir, busca, pelea, banda o fuego`); }
      if (!p.texto) { bien = false; return histErr('misiones.yaml', `${donde}, paso ${j + 1}: falta «texto:» (lo que lee el jugador)`); }
      const st = { txt: String(p.texto) }; HIST_PASO[tipo](p, st); steps.push(st);
    });
    if (!bien) continue;
    const m = { id: String(o.id), giver: String(o.quien), name: String(o.nombre), pay: Math.max(0, Math.round(+o.paga) || 0), offer: String(o.oferta), steps, side: true, hidden: 1, hist: true };
    if (o.final) m.after = () => { const c = CHARS.find(cc => cc.id === m.giver); setTimeout(() => openDlg({ name: c ? c.name : m.giver, text: String(o.final) }), 900); };
    HIST28.misiones.push(m); MISSIONS.push(m);
  }
}
// con el pueblo ya montado: comprueba sitios y personajes, y pone las frases
function buildBlock28() {
  const sitio = id => !!POI[id] || (id.startsWith('q_') && CHARS.some(c => c.id === id.slice(2)));
  for (const m of HIST28.misiones) {
    const malos = [];
    if (!CHARS.some(c => c.id === m.giver)) malos.push(`el personaje «${m.giver}» no existe`);
    for (const st of m.steps) for (const id of [st.to, st.gang && st.at].filter(Boolean)) if (!sitio(id)) malos.push(`el sitio «${id}» no existe`);
    if (malos.length) { m.malo = true; histErr('misiones.yaml', `«${m.id}»: ` + malos.join('; ') + ' (mira historia/LISTA.md)'); }
  }
  for (const id in HIST28.personajes) {
    const c = CHARS.find(cc => cc.id === id), h = HIST28.personajes[id];
    if (!c) { histErr('personajes.yaml', `el personaje «${id}» no existe (mira historia/LISTA.md)`); continue; }
    c.lines = h.frases.slice(); c.li = undefined; if (h.noche && h.noche.length) c.nightLines = h.noche.slice();
  }
  if (window.__game) window.__game.historia = HIST28;
}

// ============================================================================
//  BLOQUE 29 · luz del cielo en los reflejos (coches, cristales y modelos glTF)
//  Cada pocos segundos se hace una foto del cielo del momento (día, atardecer, noche, lluvia) y se usa como
//  entorno: los coches reflejan el cielo real y los modelos con material PBR se iluminan con él.
// ============================================================================
const ENV29 = { pm: null, rt: null, sc: null, sun: null, t: 0, key: '' };
function buildBlock29() {
  ENV29.pm = new THREE.PMREMGenerator(renderer);
  const sc = ENV29.sc = new THREE.Scene(), sk = scene.userData.sky;
  sc.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), sk.material)); // el mismo cielo (comparte colores con el día y la noche)
  ENV29.sun = new THREE.Mesh(new THREE.SphereGeometry(6, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: false })); sc.add(ENV29.sun);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(95, 24), new THREE.MeshBasicMaterial({ color: 0x6b6152, toneMapped: false, fog: false })); ground.rotation.x = -Math.PI / 2; ground.position.y = -4; sc.add(ground); ENV29.ground = ground;
  envUpdate29(true);
}
function envUpdate29(force) {
  const U = scene.userData.sky.material.uniforms, day = 1 - nightK;
  const key = [U.top.value, U.mid.value, U.bot.value].map(c => c.getHexString()).join('') + (weather || '') + Math.round(SUNDIR.x * 20) + Math.round(SUNDIR.y * 20);
  if (!force && key === ENV29.key) return; ENV29.key = key;
  ENV29.sun.position.copy(SUNDIR).multiplyScalar(80); ENV29.sun.visible = day > .2 && weather === 'sol';
  ENV29.sun.material.color.setRGB(1, .95, .85).multiplyScalar(4 * day);
  ENV29.ground.material.color.setRGB(.17, .15, .12).multiplyScalar(.25 + .75 * day);
  const old = ENV29.rt; ENV29.rt = ENV29.pm.fromScene(ENV29.sc, 0, .1, 200, { size: TOUCH ? 64 : 128 });
  scene.environment = ENV29.rt.texture; scene.environmentIntensity = .9;
  matCar.envMap = ENV29.rt.texture; matCar.envMapIntensity = .35 + .35 * day; matCar.needsUpdate = true;
  for (const m of STREET.mats) { const nw = m.envMap !== matCar.envMap; m.envMap = matCar.envMap; m.envMapIntensity = matCar.envMapIntensity; if (nw) m.needsUpdate = true; }
  if (old) old.dispose();
}
// ============================================================
//  BLOQUE 30 · persecuciones: la policía va por las calles
// ============================================================
// Lejos, o sin verte por las casas de en medio, el coche patrulla sigue el camino más corto por las calles
// (findRoute) hasta ti, en vez de ir en línea recta contra las fachadas. Cerca y con la vista libre va directo
// a por ti, como antes. Si ningún policía te ve (a menos de 60 m y sin casas en medio), los despistas antes.
// No tiene buildBlock30: todo se decide en la persecución (updBlock30 solo recalcula si te ven).
const B30 = { seen: true, t: 0 };
function clearLine30(x0, z0, x1, z1) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 4);
  for (let i = 1; i < n; i++) {
    const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; let hit = false;
    bGrid.each(x - .5, z - .5, x + .5, z + .5, b => { if (!hit && bInside(b, x, z)) hit = true; });
    if (hit) return false;
  }
  return true;
}
function chaseTarget30(c, dP, dt) {
  const pc = player.car, tx = player.x + (pc ? pc.vx * .6 : 0), tz = player.z + (pc ? pc.vz * .6 : 0);
  if (dP < 35 && clearLine30(c.x, c.z, player.x, player.z)) { c.path30 = null; return [tx, tz]; }
  c.pt30 = (c.pt30 || 0) - dt;
  if (!c.path30 || c.pt30 <= 0) { c.pt30 = 1 + Math.random() * .6; c.path30 = findRoute(c.x, c.z, player.x, player.z); c.pi30 = 0; }
  const P = c.path30; if (!P || P.length < 2) return [tx, tz];
  const f0 = Math.sin(c.yaw), f1 = Math.cos(c.yaw);
  while (c.pi30 < P.length - 1) { // pasa al siguiente cruce cuando ya llega o lo ha dejado atrás
    const dx = P[c.pi30].x - c.x, dz = P[c.pi30].z - c.z, d = Math.hypot(dx, dz);
    if (d < 9 || (d < 25 && dx * f0 + dz * f1 < 0)) c.pi30++; else break;
  }
  if (c.pi30 >= P.length - 1 && dP < 60) return [tx, tz];
  return [P[c.pi30].x, P[c.pi30].z];
}
function seen30() { return B30.seen; }
function updBlock30(dt) {
  B30.t -= dt; if (B30.t > 0) return; B30.t = .4;
  if (!S.wanted) { B30.seen = true; return; }
  B30.seen = cars.some(c => c.police && c.mode === 'chase' && Math.hypot(c.x - player.x, c.z - player.z) < 60 && clearLine30(c.x, c.z, player.x, player.z))
    || brawlers.some(b => b.cop && b.st === 'fight' && Math.hypot(b.x - player.x, b.z - player.z) < 40);
}
function updBlock29(dt) { ENV29.t -= dt; if (ENV29.t <= 0 && ENV29.pm && !S.inside) { ENV29.t = 5; envUpdate29(false); } }

// =====================================================================
//  BLOQUE 31 · online gratis: ver a los demás jugadores por el pueblo
//  Firebase Realtime Database (plan Spark gratis: 100 conexiones a la vez, 10 GB al mes de bajada).
//  Sin librerías: se escribe con fetch (REST) y se escucha con EventSource (streaming REST).
//  Cada jugador con cuenta escribe solo su ficha online/pueblo/j/{uid}: nombre, ropa, posición y vehículo.
//  Reglas en nube/database.rules.json (el nombre tiene que ser el de su cuenta, máx. ~6 escrituras/s).
//  Nadie manda nada si no activa «Jugar online» en la cuenta. Los demás son fantasmas: no chocan ni pegan.
// =====================================================================
const ONL = { on: false, es: null, me: '', others: {}, busy: false, sent: '', sentT: 0, off: 0, retry: 0, full: true, ok: false, lastSend: 0, fetching: {} };
const ONL_RTDB = 'https://valdeiglesias-wanted-default-rtdb.europe-west1.firebasedatabase.app';
// pruebas en local con los emuladores de Firebase: localStorage.vw_emu = '1' (solo en localhost)
const ONL_EMU = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && localStorage.getItem('vw_emu') === '1';
function onlURL(path, q = '') {
  const tok = ACC.tok ? 'auth=' + encodeURIComponent(ACC.tok) : '';
  if (ONL_EMU) return `http://127.0.0.1:9000/${path}.json?ns=demo-valdeiglesias-wanted-default-rtdb&${tok}${q}`;
  return `${ONL_RTDB}/${path}.json?${tok}${q}`;
}
const onlNum = v => Math.round(v * 100) / 100;
function onlVeh() { // qué llevas, en un texto corto que los demás saben dibujar
  const c = player.car; if (!c) return '';
  if (c.bike) return 'b:' + c.bike;
  if (c.real) return 'r:' + c.real;
  if (c.street) { const i = STREET.list.findIndex(m => m.geo === c.mesh.geometry); if (i >= 0) return 's:' + i; }
  if (c.police) return 'p:' + c.kind;
  const cg = c.mesh.geometry.userData.cg; return cg ? 'c:' + cg[0] + ':' + cg[1] : 'c:#888888:civil';
}
function onlState() {
  const c = player.car, x = c ? c.x : player.x, z = c ? c.z : player.z, yaw = c ? c.yaw : (player.g ? player.g.rotation.y : player.yaw);
  const y = c ? c.mesh.position.y : (player.g ? player.g.position.y : player.y || 0); // la altura: dentro de los locales no vale el suelo del pueblo
  return { p: [onlNum(x), onlNum(z), onlNum(yaw), onlNum(y)].join(','), v: onlVeh(), l: [S.shirt || '#f2f2f2', S.pant || '#1e3a5f', S.hair || '#2b1d14'].join('|') };
}
async function onlSend(force) {
  if (!ONL.on || ONL.busy || !ACC.uid || document.hidden) return; // en segundo plano no (al ocultarse se borra la ficha)
  const st = onlState(), key = st.p + st.v + st.l, now = performance.now();
  if (!force && key === ONL.sent && now - ONL.sentT < 3000) return; // quieto: un latido cada 3 s
  // moviéndote: 4 veces por segundo en coche o moto, 3 a pie; con mucha gente, la mitad (para no pasar del plan gratis)
  const gap = (player.car ? 250 : 333) * (onlCount() > 12 ? 2 : 1);
  if (!force && now - ONL.lastSend < gap) return;
  ONL.lastSend = now;
  ONL.busy = true;
  try {
    await accToken();
    const body = ONL.full ? { n: ACC.user, l: st.l, p: st.p, v: st.v, t: { '.sv': 'timestamp' } } : { p: st.p, v: st.v, t: { '.sv': 'timestamp' } };
    if (!ONL.full && st.l !== ONL.sentL) body.l = st.l; // la ropa solo cuando cambia
    const r = await fetch(onlURL('online/pueblo/j/' + ACC.uid, '&print=silent'), { method: ONL.full ? 'PUT' : 'PATCH', body: JSON.stringify(body) });
    if (r.ok) { ONL.ok = true; ONL.full = false; ONL.sentL = st.l; ONL.sent = key; ONL.sentT = now; }
    else if (r.status === 401 || r.status === 403) { ONL.full = true; ACC.exp = 0; } // pase caducado o escritura rechazada: la próxima, completa y con pase nuevo
  } catch (e) { ONL.ok = false; onlStatus(); }
  ONL.busy = false;
}
function onlListen() {
  if (ONL.es) ONL.es.close();
  accToken().then(() => {
    if (!ONL.on) return;
    const es = ONL.es = new EventSource(onlURL('online/pueblo/j'));
    const apply = (ev, merge) => {
      let d; try { d = JSON.parse(ev.data); } catch (e) { return; } if (!d) return;
      const parts = d.path.split('/').filter(Boolean);
      if (!parts.length) { if (!merge) for (const id in ONL.others) onlDrop(id); for (const id in d.data || {}) onlPut(id, d.data[id], false); return; }
      const id = parts[0];
      if (parts.length === 1) onlPut(id, d.data, merge);
      else onlPut(id, { [parts[1]]: d.data }, true);
    };
    es.addEventListener('put', e => apply(e, false)); es.addEventListener('patch', e => apply(e, true));
    es.addEventListener('auth_revoked', () => { ACC.exp = 0; onlListen(); }); // el pase dura una hora: se renueva
    es.addEventListener('cancel', () => { es.close(); ONL.ok = false; onlStatus('El online no deja entrar ahora mismo. Prueba más tarde.'); });
    es.onerror = () => { ONL.ok = false; onlStatus(); if (es.readyState === 2 && ONL.on && ONL.es === es) setTimeout(() => ONL.on && ONL.es === es && onlListen(), 3000 + 2000 * Math.min(5, ONL.retry++)); };
    es.onopen = () => { ONL.retry = 0; ONL.ok = true; onlStatus(); };
  }).catch(e => onlStatus(e.message));
}
function onlPut(id, d, merge) {
  if (d === null) { onlDrop(id); return; }
  if (id === ACC.uid) { if (d.t) ONL.off = d.t - Date.now(); return; } // mi propio eco: sirve para saber la hora del servidor
  if (!ONL.others[id]) { // ficha vieja de alguien que se cortó: no se dibuja, y si lleva más de 10 min se borra
    const age = Date.now() + ONL.off - ((d && d.t) || 0);
    if (age > 20000) { if (age > 660000 && !merge) fetch(onlURL('online/pueblo/j/' + id, '&print=silent'), { method: 'DELETE' }).catch(() => { }); return; }
  }
  if (!ONL.others[id] && merge && !(d.n && d.l)) { onlFetch(id); return; } // alguien que no conocía y solo manda la posición
  const o = ONL.others[id] || (ONL.others[id] = { d: {}, x: 0, z: 0, yaw: 0, tx: 0, tz: 0, ty: 0, ph: 0, new: true });
  o.d = merge ? Object.assign(o.d, d) : Object.assign({}, d);
  const p = String(o.d.p || '').split(',').map(Number);
  if (p.length >= 3 && p.every(isFinite)) { o.tx = p[0]; o.tz = p[1]; o.ty = p[2]; o.th = p.length > 3 ? p[3] : null; if (o.new) { o.x = o.tx; o.z = o.tz; o.yaw = o.ty; o.h = o.th; } }
  if (o.d.l !== o.look) onlBody(o);
  if (o.d.v !== o.vc) onlVehMesh(o);
  if (o.new && o.d.n) { o.new = false; if ((Date.now() + ONL.off) - (o.d.t || 0) < 15000) hint(o.d.n + ' está en el pueblo', 2.5); }
  onlStatus();
}
function onlFetch(id) { // pide una ficha entera (nombre y ropa) una sola vez
  if (ONL.fetching[id]) return; ONL.fetching[id] = 1;
  accToken().then(() => fetch(onlURL('online/pueblo/j/' + id))).then(r => r.ok ? r.json() : null).then(d => { if (d && d.n) onlPut(id, d, false); }).catch(() => { }).finally(() => setTimeout(() => delete ONL.fetching[id], 5000));
}
function onlDrop(id) {
  const o = ONL.others[id]; if (!o) return;
  if (o.g) scene.remove(o.g); if (o.car) scene.remove(o.car); delete ONL.others[id]; onlStatus();
}
function onlBody(o) {
  o.look = o.d.l; const [sh, pa, ha] = String(o.d.l || '').split('|'), ok = c => /^#[0-9a-f]{3,8}$/i.test(c || '');
  const old = o.g; o.g = personMesh(ok(sh) ? sh : '#f2f2f2', '#e0ac83', ok(pa) ? pa : '#1e3a5f', ok(ha) ? ha : '#2b1d14', { modelo: 'hombre-sudadera' });
  if (old) { o.g.position.copy(old.position); scene.remove(old); }
  const lb = textSprite(String(o.d.n || '?').slice(0, 20), .38, '#ffe9a8', 'rgba(20,24,48,.7)'); lb.position.y = 2.25; o.g.add(lb);
}
function onlVehMesh(o) {
  o.vc = o.d.v || ''; if (o.car) { scene.remove(o.car); o.car = null; }
  const [k, a, b] = o.vc.split(':'); if (!k) return;
  let geo = null, mat = matCar;
  if (k === 'b') { o.bike = a; const r = REAL.m[REAL_BIKE[a]]; if (r) { geo = r.geo; mat = r.mat; } else if (BIKE_T[a]) { geo = bikeGeo(a, '#1565c0'); mat = matV; } }
  else { o.bike = null; if (k === 'r' && REAL.m[a]) { geo = REAL.m[a].geo; mat = REAL.m[a].mat; } else if (k === 's' && STREET.list[+a]) { geo = STREET.list[+a].geo; mat = STREET.list[+a].mat; } else if (k === 'p') geo = carGeo2('#f4f4f0', a === 'gc' ? 'gc' : 'pl'); else geo = carGeo2(/^#[0-9a-f]{6}$/i.test(a) ? a : '#888888', ['civil', 'hatch', 'suv', 'van'].includes(b) ? b : 'civil'); }
  if (!geo) return;
  o.car = new THREE.Mesh(geo, mat); o.car.castShadow = true; o.car.rotation.order = 'YXZ'; if (o.bike) o.car.scale.setScalar(o.bike === 'scooter' ? 1.15 : 1.08); scene.add(o.car);
}
const _onlV = new THREE.Vector3();
function updBlock31(dt) {
  if (!ONL.on) return;
  const now = Date.now() + ONL.off;
  for (const id in ONL.others) {
    const o = ONL.others[id];
    if (now - (o.d.t || 0) > 20000) { onlDrop(id); continue; } // sin latido: se ha ido o se ha cortado
    if (!o.g) continue;
    // lejos (más de 350 m) no se dibuja: en el móvil cada persona cuesta
    const far = Math.hypot(o.tx - player.x, o.tz - player.z) > 350;
    if (far) { o.g.visible = false; if (o.car) o.car.visible = false; o.x = o.tx; o.z = o.tz; o.yaw = o.ty; o.h = o.th; continue; }
    if (o.car) o.car.visible = true;
    const k = 1 - Math.exp(-dt * 8), ox = o.x, oz = o.z;
    if (o.th != null) o.h = o.h == null || Math.abs(o.th - o.h) > 5 ? o.th : o.h + (o.th - o.h) * k;
    o.x += (o.tx - o.x) * k; o.z += (o.tz - o.z) * k;
    let dy = o.ty - o.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); o.yaw += dy * k;
    if (Math.hypot(o.tx - o.x, o.tz - o.z) > 40) { o.x = o.tx; o.z = o.tz; } // teletransporte (taxi, entrar en un local...)
    const sp = Math.hypot(o.x - ox, o.z - oz) / Math.max(dt, 1e-3), f0 = Math.sin(o.yaw), f1 = Math.cos(o.yaw);
    if (o.car) {
      const L = o.bike ? .8 : 1.4, hf = hgt(o.x + f0 * L, o.z + f1 * L), hb = hgt(o.x - f0 * L, o.z - f1 * L);
      o.car.position.set(o.x, (hf + hb) / 2 + (o.bike ? 0 : .3), o.z); o.car.rotation.set(-Math.atan2(hf - hb, 2 * L), o.yaw, 0);
      if (o.bike) { const st = BIKE_SEAT[o.bike] || BIKE_SEAT.moto; o.car.updateMatrixWorld(true); o.g.visible = true; o.g.position.copy(o.car.localToWorld(_onlV.set(0, st.y, st.z))); o.g.rotation.set(o.car.rotation.x, o.yaw, 0); o.g.userData.pose = st.pose; o.g.userData.seatHip = st.pose === 'Drive' ? .1 : undefined; }
      else o.g.visible = false; // dentro del coche
    } else {
      o.g.visible = true; o.g.userData.pose = null; o.g.userData.seatHip = undefined;
      o.g.position.set(o.x, o.h != null ? o.h : hgt(o.x, o.z) + .08, o.z); o.g.rotation.set(0, o.yaw, 0);
      o.ph += sp * dt * 2.2; animWalk(o.g, o.ph, sp > .4 ? Math.min(.9, .35 + sp * .08) : 0, 0);
    }
  }
}
function onlCount() { return Object.keys(ONL.others).length; }
function onlStatus(err) {
  const n = onlCount(), b = $('onlBadge'), info = $('onlInfo');
  if (b) { b.style.display = ONL.on ? '' : 'none'; b.textContent = '🌐 ' + (!ONL.ok ? 'conectando…' : n ? n + (n === 1 ? ' jugador más' : ' jugadores más') : 'online'); }
  if (info) info.textContent = err ? err : ONL.on ? (n ? 'Hay ' + (n + 1) + ' jugadores en el pueblo.' : 'Estás online. Cuando entre alguien más lo verás por la calle.') : 'Los demás jugadores con cuenta te verán por el pueblo y tú a ellos.';
  const bt = $('onlBtn'); if (bt) bt.textContent = ONL.on ? 'Jugar online: SÍ' : 'Jugar online: NO';
}
function onlSet(on) {
  if (on && !ACC.rt) { openAcc(); accMsg('Para jugar online entra en tu cuenta.', true); return; }
  ONL.on = on; try { localStorage.setItem('vw_online', on ? '1' : '0'); } catch (e) { }
  if (on) { ONL.full = true; ONL.ok = false; onlSend(true); onlListen(); }
  else { if (ONL.es) ONL.es.close(); ONL.es = null; for (const id in ONL.others) onlDrop(id); onlBye(); }
  onlStatus();
}
function onlBye() { // al irte, se borra tu ficha (si no llega, los demás te quitan a los 20 s sin latido)
  if (!ACC.uid || !ACC.tok) return;
  try { fetch(onlURL('online/pueblo/j/' + ACC.uid), { method: 'DELETE', keepalive: true }); } catch (e) { }
}
function buildBlock31() {
  const accIn = $('accIn');
  if (accIn) {
    const row = document.createElement('div'); row.className = 'svrow';
    const bt = document.createElement('button'); bt.className = 'sb'; bt.id = 'onlBtn'; bt.onclick = () => onlSet(!ONL.on); row.append(bt);
    const p = document.createElement('p'); p.className = 'accp'; p.id = 'onlInfo';
    accIn.append(row, p);
  }
  const b = document.createElement('div'); b.id = 'onlBadge'; // debajo de la barra de gánster, en la columna de la derecha
  b.style.cssText = 'margin-top:4px;align-self:flex-end;padding:2px 9px;border-radius:10px;background:rgba(20,24,48,.72);color:#ffe9a8;font:600 13px/1.4 "Barlow Condensed",sans-serif;pointer-events:none;display:none;width:max-content;margin-left:auto';
  ($('top') || document.body).append(b);
  setInterval(() => onlSend(false), 125); // onlSend decide el ritmo (de 2 a 4 veces por segundo si te mueves)
  addEventListener('pagehide', onlBye);
  document.addEventListener('visibilitychange', () => { if (!ONL.on) return; if (document.hidden) onlBye(); else { ONL.full = true; onlSend(true); } });
  // al cerrar sesión se sale del online
  const oOut = accLogout; accLogout = (...a) => { if (ONL.on) onlSet(false); return oOut(...a); };
  if (window.__game) Object.assign(window.__game, { ONL, onlSet });
  onlStatus();
  if (localStorage.getItem('vw_online') === '1' && ACC.rt) onlSet(true);
}

const PERF = { u: 0, r: 0, x: 0, n: 0 };
function loop(t) {
  requestAnimationFrame(loop);
  const raw = t - last; autoRes(raw);
  const dt = Math.min(.05, raw / 1000 || .016); last = t;
  const t0 = performance.now();
  const paused = running && isPaused();
  if (running && !paused) { updFx(dt); update(dt * fxS.time * (slowT > 0 ? .35 : 1) * (typeof hitStop !== 'undefined' && hitStop > 0 ? .08 : 1)); }
  else if (paused) updBlock14(dt);
  const t1 = performance.now();
  // el mapa grande tapa toda la pantalla: no hace falta pintar el pueblo debajo
  if (!(running && $('ovMap').classList.contains('on'))) renderer.render(scene, camera);
  const t2 = performance.now();
  if (running) { renderStream(); drawRadar(); }
  PERF.u += t1 - t0; PERF.r += t2 - t1; PERF.x += performance.now() - t2; PERF.n++;
}

// ============ arranque ============
async function boot() {
  const go = $('go');
  try {
    $('load').textContent = 'Descargando calles y relieve de San Martín…';
    skinLoad(); kcarLoad(); streetLoad(); realLoad(); photoTextures(); // personas, coches y fotos llegan mientras se monta el pueblo
    const res = await fetch('data.json'); const data = await res.json();
    try { await cargarHistoria(); } catch (e) { histErr('historia', e.message); } // historia/*.yaml (bloque 28)
    $('load').textContent = 'Levantando casas…';
    await new Promise(r => setTimeout(r, 30));
    buildWorld(data); setupMissions(); parkCars();
    const p = roadPointNear(POI.ayto); player.x = p.x; player.z = p.z;
    const r = nearSeg(player.x, player.z, 60, s => s.drive);
    if (r) { const c = makeCar('civil', '#b8231d'); c.x = r.s.ax + r.s.dx * r.t; c.z = r.s.az + r.s.dz * r.t; c.yaw = Math.atan2(r.s.dx, r.s.dz); c.mode = 'parked'; placeCar(c); player.yaw = c.yaw; player.x = c.x + Math.cos(c.yaw) * 2.3; player.z = c.z - Math.sin(c.yaw) * 2.3; collideCircle(player, .45, 0); }
    camS.yaw = player.yaw; camS.x = player.x - Math.sin(camS.yaw) * 5; camS.z = player.z - Math.cos(camS.yaw) * 5; camS.y = hgt(player.x, player.z) + 3;
    player.y = hgt(player.x, player.z);
    { const r2 = spawnPoint(60, 160); if (r2) { startOnEdge(furti, r2.s, true, Math.min(r2.t, r2.s.len - .1)); const [x, z, y] = edgePos(furti); furti.x = x; furti.z = z; furti.yaw = y; } }
    const prc = { x: (POI.ayto.x + POI.iglesia.x) / 2, z: (POI.ayto.z + POI.iglesia.z) / 2 };
    for (const [p, gc] of [[prc, false], [POI.corredera, true], [{ x: POI.castillo.x, z: POI.castillo.z + 26 }, true]]) { const q = roadPointNear(p), b = newCop(q.x, q.z, gc); b.patrol = true; b.st = 'patrol'; }
    spawnPelayosGang(); buildProps(); buildStoryMarker(); buildBlock7(); buildBlock8(); buildBlock9(); buildBlock10(); buildBlock13(); buildBlock11(); buildBlock16(); buildBlock17(); buildBlock18(); buildBlock21(); buildBlock22(); buildBlock23(); buildBlock25(); buildBlock26(); buildBlock27(); buildBlock28(); buildBlock29(); buildBlock31(); wireTouch12(); wireMap14(); hookPerf(); buildNight(); buildNightCrew(); buildChecks(); updDayNight(0); updWeapHUD(); updHandMesh(); if (S.quests.wisimis === 1) spawnWisimis();
    fixDoors(); // con las casas del Catastro, ninguna puerta puede quedar dentro de una pared
    for (let i = 0; i < 6; i++) populate();
    updMoney(); setWanted(0); applyQuality();
    $('load').textContent = segs.length + ' tramos de calle · ' + blds.length + ' edificios';
    go.disabled = false; go.textContent = 'JUGAR';
  } catch (e) { console.error(e); $('load').textContent = 'No se pudo cargar el pueblo: ' + e.message; }
  go.onclick = () => {
    S.name = ($('pname').value || '').trim().slice(0, 16); save(); $('pn').textContent = NM() === 'Tú' ? '' : NM();
    $('start').style.display = 'none'; running = true; initAudio();
    if (TOUCH) { try { const el = document.documentElement, rq = el.requestFullscreen || el.webkitRequestFullscreen; if (rq) { const pr = rq.call(el, { navigationUI: 'hide' }); pr && pr.then && pr.then(() => { try { screen.orientation.lock('landscape').catch(() => { }); } catch (e2) { } }).catch(() => { }); } } catch (e1) { }
      if (innerHeight > innerWidth) setTimeout(() => hint('Gira el móvil: en horizontal se juega mejor', 4), 8600); }
    if (!S.chap) setTimeout(startChapter, 1200); else banner('San Martín de Valdeiglesias', 'Historia: marca naranja H · Encargos: marcas amarillas M', 4);
    if (S.chap) setTimeout(() => hint(TOUCH ? 'Pulsa COCHE junto a un coche para robarlo. Dentro: ACELERAR y FRENO a la derecha, gira con el dedo a la izquierda' : 'Haz clic para mirar con el ratón · E para robar un coche', 4), 4200);
  };
}
// en el móvil no se guarda copia del pueblo: si el sistema quita la gráfica y la devuelve, se guarda y se vuelve a cargar
if (TOUCH) canvas.addEventListener('webglcontextrestored', () => { if (running) save(); location.reload(); });
applyQuality();
requestAnimationFrame(loop);
boot();
window.__game = { PERF, renderer, sun, hemi, matCar, get rinfo() { return renderer.info; }, scene, HOUSES, hogaresDlg, get mg() { return mg; }, setWeather, setRadio, explodeCar, spawnRoadblock, get heli() { return heli; }, startEvent, evt, addAlly, allies, JOBS, startShift, startJobStory, djHit, get mini() { return mini; }, roadHitEx, chr, STORY, startChapter, PROPS, dealerDlg, propDlg, spawnOwned, gangAdd, get cine() { return cine; }, nextShot, startSide: id => startSide(MISSIONS.find(m => m.id === id)), renderMisList2, gameProgress, MISSIONS, inNPC, setClock: v => clockT = v * DAY_LEN, openPhone, phoneApp, callJaki, CHECKS, toggleMap, enterRoom, exitRoom, openShop, useItem, addItem, DOORS, CHARS, fires, ball, ROOMS, openDlg, findInteract, fxS, info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geos: renderer.info.memory.geometries }), S, player, cars, peds, segs, blds, POI, brawlers, camS, hgt, startMission: id => startMission(MISSIONS.find(m => m.id === id)) };
}
