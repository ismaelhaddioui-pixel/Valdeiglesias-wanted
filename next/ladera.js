// Canto el Guarro, ladera abajo: volar hasta el pueblo con traje de alas y tirarse dentro de una bola gigante de plástico.
import { Molde } from './molde.js';
const T = globalThis.window?.THREE, lim = (v, a, b) => Math.max(a, Math.min(b, v)), G0 = 9.8;
export const SITIO = [452, 1404], SUBE = 430, RB = 1.7;

/** Un paso de vuelo. o: { v, gam, yaw, al }; x: giro; y: +1 picar, −1 levantar. Sin tocar nada planea unas 2,7 a 1, como uno de verdad. */
export function pasoTraje(o, x, y, dt) {
  const pierde = o.v < 19; let meta = y > 0 ? -.35 - y * .72 : -.35 - y * .25; if (pierde) meta = -.75;
  o.gam += (meta - o.gam) * (1 - Math.exp(-dt * 2.2)); o.al += (x * 1.05 - o.al) * (1 - Math.exp(-dt * 4)); const k = .00265 * (1 + Math.max(0, -y) * 1.3 + Math.abs(o.al) * .25);
  o.v = Math.max(9, o.v + (-Math.sin(o.gam) * G0 - k * o.v * o.v) * dt); o.yaw -= Math.tan(o.al) * G0 / o.v * 1.7 * dt; return o;
}
/** Un paso de la bola: gravedad, suelo con bote y empuje de quien va dentro (se queda sin fuerza a partir de cierta velocidad). */
export function pasoBola(b, suelo, ex, ez, dt) {
  b.vy -= G0 * dt; const h0 = suelo(b.x, b.z); b.toca = b.y - h0 < RB + .06; const v = Math.hypot(b.vx, b.vz); if (b.toca) { const f = v < 10 ? 1 : Math.max(.45, 1.6 - v * .06); b.vx += ex * f * dt; b.vz += ez * f * dt; }
  const c = 1 - Math.min(.5, (.035 + .0022 * v) * dt); b.vx *= c; b.vz *= c; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const h = suelo(b.x, b.z); b.bote = 0;
  if (b.y < h + RB) { const e = .7, nx = suelo(b.x - e, b.z) - suelo(b.x + e, b.z), nz = suelo(b.x, b.z - e) - suelo(b.x, b.z + e), l = Math.hypot(nx, e * 2, nz), n = [nx / l, e * 2 / l, nz / l], vn = b.vx * n[0] + b.vy * n[1] + b.vz * n[2]; b.y = h + RB; if (vn < 0) { const r = vn < -2.2 ? 1.45 : 1; b.vx -= n[0] * vn * r; b.vy -= n[1] * vn * r; b.vz -= n[2] * vn * r; b.bote = -vn; } } return b;
}
export const premioTraje = (m, aros, ras, pueblo) => Math.round((Math.min(900, m * .35) + aros * 120 + Math.min(1200, ras * 60) + (pueblo ? 1000 : 0)) / 10) * 10;
export const premioBola = (m, golpes, pueblo) => Math.round((Math.min(900, m * .5) + Math.min(1500, golpes * 40) + (pueblo ? 1500 : 0)) / 10) * 10;

/** Pinos de la bajada: a los dos lados y por en medio de la línea que va de la cima al pueblo, sin tapar del todo el paso. */
export function pinar(x0, z0, x1, z1, n, desde, hasta, sem = 7) { let s = sem; const a = () => (s = (s * 16807) % 2147483647) / 2147483647, D = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / D, uz = (z1 - z0) / D, L = []; for (let i = 0; i < n * 9 && L.length < n; i++) { const d = desde + a() * (hasta - desde), c = (a() * 2 - 1) * 34, x = x0 + ux * d - uz * c, z = z0 + uz * d + ux * c; if (L.every((q) => Math.hypot(q[0] - x, q[1] - z) > 6.5)) L.push([x, z]); } return L; }

export function creaLadera(g, op, { comarca, obrador: O, aereo, prog, mandos: H }) {
  const S = g.S, p = g.player, [SX, SZ] = SITIO, IG = g.POI.iglesia, meta = { x: IG.x, z: IG.z }, V = new T.Vector3(), Q = new T.Quaternion(), QX = new T.Vector3(); let L = null, B = null, cae = null, ala = null, esf = null; const nx = () => prog.nx();
  const enPueblo = (x, z) => Math.hypot(x - meta.x, z - meta.z) < 480;
  const cerca = (x, z) => { let m = null, d = 90; for (const k in g.POI) { const q = g.POI[k]; if (!q?.name || /^q_/.test(k)) continue; const e = Math.hypot(q.x - x, q.z - z); if (e < d) { d = e; m = q; } } return m?.name ?? g.nearSeg(x, z, 60, (s) => !!s.name)?.s.name ?? 'medio del campo'; };

  // ---------- el sitio ----------
  const yaw = Math.atan2(meta.x - SX, meta.z - SZ);
  O.pon({ id: 'ladera', n: 'Canto el Guarro: volar y rodar', x: SX, z: SZ, yaw, r: 12, lejos: 500, haz(k) {
    const m = k.mol(''), MA = '#8a6238'; m.caja(0, -5, 0, 11, 5.12, 8, '#8d8579'); k.suelo(0, .12, 0, 11, 8); for (let i = 0; i < 8; i++) m.caja(0, .12, -3.5 + i, 10.8, .05, .92, i % 2 ? MA : '#7a5632'); for (const x of [-5.2, 5.2]) { k.tubo('', x, 0, -3.6, .09, .09, 4.6, '#3a3f45', 6); }
    k.cartel('VUELA O RUEDA HASTA EL PUEBLO', 0, 4.3, -3.6, 10, '#17120a', '#ffb52e', 0, true); k.cartel('El seguro lo pones tú', 0, 3.3, -3.6, 5, '#8c2f22', '#fff', 0, true); m.caja(-4.2, .17, -2.6, 1.8, 1, .7, '#5b4128').caja(-4.2, 1.17, -2.6, 2, .07, .9, MA);
    const b = k.mol('luz'); void b; k.mol('').bola(4.1, 1.72, -1.9, 1.5, '#d9e6ea', 1, 18).bola(4.1, 1.72, -1.9, 1.53, '#ffb52e', .16, 18); k.persona(-4.2, -1.4, .2, 'Brazos', ['#d8451f', '#c98e68', '#24303a', '#1b1512']); k.puerta(-2.4, 1.2, 2.1, 'Volar con el traje de alas', 'VOLAR', despega, .12); k.puerta(2.6, 1.2, 2.1, 'Meterte en la bola gigante', 'RODAR', rueda, .12);
  } });
  g.POI.ladera = { id: 'ladera', name: 'Canto el Guarro: traje de alas y bola', x: SX, z: SZ, kind: 'nx', rp: { x: SX + Math.sin(yaw) * 5, z: SZ + Math.cos(yaw) * 5 } };
  const puede = () => { if (S.mission) { g.hint('Termina antes la misión', 2); return false; } return !L && !B && !cae && !p.ocupado && !p.car && !S.inside && !(S.over > 0); };

  { const N = op.directo ? 24 : 44, ux = Math.sin(yaw), uz = Math.cos(yaw); for (let i = 0; i < 3; i++) { const a = 45 + i * 190, L = pinar(SX, SZ, meta.x, meta.z, N, a, a + 185, 7 + i * 31).filter(([x, z]) => { const o = { x, z, vx: 0, vz: 0 }; g.collideCircle(o, 1.5, 0); return Math.hypot(o.x - x, o.z - z) < .01; }); comarca.monte?.bosquete(SX + ux * (a + 92), SZ + uz * (a + 92), L); } }

  // ---------- traje de alas ----------
  function malla() {
    if (ala) return; const M = new Molde(), tri = (P, c) => { const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P.flat(), 3)); G.computeVertexNormals(); M.pon(G, c); }; const z = -.03;
    for (const s of [-1, 1]) { const h = [s * .2, 1.46, z], o = [s * .98, 1.22, z - .02], w = [s * .8, .72, z - .07], c = [s * .16, .74, z], a = [s * .34, .1, z - .02]; tri([h, o, c, o, w, c], '#16130f'); tri([c, w, a], '#ffb52e'); tri([[s * .24, 1.44, z + .01], [s * .96, 1.23, z + .01], [s * .94, 1.12, z + .01]], '#ffb52e'); tri([c, a, [0, .16, z - .08], c, [0, .16, z - .08], [0, .74, z]], '#c9301f'); M.barra([s * .16, 1.44, 0], [s * .92, 1.24, 0], .062, '#16130f', 7); M.bola(s * .97, 1.225, 0, .07, '#2b2f34'); M.barra([s * .1, .82, 0], [s * .27, .1, 0], .085, '#16130f', 7); }
    M.bola(0, 1.67, 0, .155, '#d8451f', 1.05, 12); M.caja(0, 1.6, .09, .22, .1, .08, '#0b0d10'); M.caja(0, .98, -.17, .3, .44, .14, '#2b2f34'); ala = new T.Mesh(M.hecho(), new T.MeshLambertMaterial({ vertexColors: true, side: 2 })); ala.castShadow = ala.userData.nxP = true;
  }
  const aros = []; const MA = new T.MeshBasicMaterial({ color: '#ffb52e', toneMapped: false }), MO = new T.MeshBasicMaterial({ color: '#5fe08a', toneMapped: false });
  function ponAros() { const G = aros[0]?.geometry ?? new T.TorusGeometry(10, .55, 6, 28), N = 9, x0 = L.x, z0 = L.z, D = Math.hypot(meta.x - x0, meta.z - z0), ux = (meta.x - x0) / D, uz = (meta.z - z0) / D; for (let i = 0; i < N; i++) { const o = aros[i] ??= new T.Mesh(G, MA), d = 170 + i * (D - 330) / N, c = Math.sin(i * 1.7) * 46; o.position.set(x0 + ux * d - uz * c, 0, z0 + uz * d + ux * c); o.position.y = Math.max(L.y - 40 - d / 2.95, g.hgt(o.position.x, o.position.z) + 32); o.rotation.y = Math.atan2(ux, uz); o.material = MA; o.visible = true; o.userData.nxP = true; if (!o.parent) g.scene.add(o); } }
  const quitaAros = () => { for (const o of aros) o.visible = false; };
  function despega() {
    if (!puede()) return; malla(); g.setWanted?.(0); const y0 = g.hgt(SX, SZ) + SUBE; L = { x: SX, y: y0, z: SZ, x0: SX, z0: SZ, v: 24, gam: -.9, yaw, al: 0, t: 0, i: 0, aros: 0, ras: 0 }; p.ocupado = true; p.vx = p.vz = 0; g.scene.add(ala); p.g.rotation.order = 'YXZ'; ponAros(); if (S.eq && g.equip) g.equip('puno');
    H.abre({ A: abre }, { A: 'PARACAÍDAS' }, H.tac ? 'Palanca adelante: picar y coger velocidad. Atrás: planear. A los lados: girar.' : 'W picar · S planear · A y D girar · Espacio, paracaídas', 'v'); g.banner('430 METROS', 'El helicóptero de Rulo no espera: ¡salta!', 2.6);
  }
  /** Con el traje ya puesto, desde donde estés cayendo. */
  function desde(x, y, z, a, v = 24) { if (L || B) return; malla(); L = { x, y, z, x0: x, z0: z, v: Math.max(18, v), gam: -.9, yaw: a, al: 0, t: 0, i: 99, aros: 0, ras: 0 }; p.ocupado = true; p.vx = p.vz = 0; g.scene.add(ala); p.g.rotation.order = 'YXZ'; H.abre({ A: abre }, { A: 'PARACAÍDAS' }, H.tac ? 'Adelante: picar. Atrás: planear.' : 'W picar · S planear · A y D girar · Espacio, paracaídas', 'v'); }
  function suelta() { g.scene.remove(ala); p.g.rotation.set(0, L.yaw, 0); p.g.rotation.order = 'XYZ'; p.g.userData.accion = null; p.ocupado = false; quitaAros(); H.cierra(); }
  function abre() { if (!L || L.t < .8) return; const m = Math.hypot(L.x - L.x0, L.z - L.z0); suelta(); cae = { m, aros: L.aros, ras: L.ras, x: L.x0, z: L.z0 }; p.x = L.x; p.y = L.y; p.z = L.z; p.vx = Math.sin(L.yaw) * 9; p.vz = Math.cos(L.yaw) * 9; p.vy = -9; L = null; aereo.paracas(); g.uiSnd('success'); }
  function vuela(dt) {
    L.t += dt; pasoTraje(L, lim(g.inp.x || 0, -1, 1), lim(g.inp.y || 0, -1, 1), dt); const c = Math.cos(L.gam) * L.v; L.x = lim(L.x + Math.sin(L.yaw) * c * dt, -1690, 8700); L.z = lim(L.z + Math.cos(L.yaw) * c * dt, -6300, 2480); L.y += Math.sin(L.gam) * L.v * dt; p.x = L.x; p.y = L.y; p.z = L.z; p.vx = p.vz = p.vy = 0; p.yaw = L.yaw;
    const su = Math.max(g.hgt(L.x, L.z), g.roofAt?.(L.x, L.z, L.y) ?? -1e9), h = L.y - su, G = p.g; G.visible = true; G.position.set(L.x, L.y, L.z); G.rotation.set(Math.PI / 2 - L.gam * .85 - .1, L.yaw, -L.al * .9 * -1); ala.position.copy(G.position); ala.quaternion.copy(G.quaternion); if (G.userData.accion?.n !== 'NadaQuieto') G.userData.accion = { n: 'NadaQuieto', bucle: true, t: .2, v: .12 };
    if (h < 45 && L.t > 3) { L.ras += dt; if (!(L.av > L.t)) { L.av = L.t + 4; H.canta('¡RASANTE!', 1); } } const o = aros[L.i]; if (o) { V.set(L.x, L.y, L.z).sub(o.position); const pasa = V.x * Math.sin(o.rotation.y) + V.z * Math.cos(o.rotation.y); if (pasa > 0) { const d = V.length(); if (d < 11.5) { L.aros++; o.material = MO; H.canta(`ARO ${L.aros}`, .9); g.beep(700 + L.aros * 70, .12, 'triangle', .2); } else o.visible = false; L.i++; } }
    H.pinta(`${Math.round(L.v * 3.6)} km/h`, `${Math.round(Math.max(0, h))} m de altura · al pueblo ${Math.round(Math.hypot(L.x - meta.x, L.z - meta.z))} m · aros ${L.aros}`); H.ruido(lim(L.v / 62, .1, .8) * .5, 380 + L.v * 16);
    const cq = { x: L.x, z: L.z, vx: 0, vz: 0 }; if (h < 26) g.collideCircle(cq, .5, 0, L.y); if (Math.hypot(cq.x - L.x, cq.z - L.z) > .02 || h < 1) { const m = Math.hypot(L.x - L.x0, L.z - L.z0); suelta(); p.x = cq.x; p.z = cq.z; p.y = Math.max(L.y, g.hgt(cq.x, cq.z)); L = null; H.golpe(1.4); g.sacude(1); S.hp = Math.max(8, S.hp - 45); g.uiSnd('hurt'); p.g.userData.accion = { n: 'Levantarse', t: 0, v: .8 }; g.banner('TE LA HAS PEGADO', `${Math.round(m)} m. La próxima, abre antes el paracaídas`, 4); return; } if (h < 22) abre();
  }
  function toma() { const c = cae; cae = null; const m = Math.round(Math.hypot(p.x - c.x, p.z - c.z)), si = enPueblo(p.x, p.z), n = nx(), e = premioTraje(m, c.aros, c.ras, si), rec = m > (n.traje ?? 0); if (rec) n.traje = m; S.money += e; g.updMoney(); prog.da(si ? 90 : 45, 'traje de alas'); g.save(); g.uiSnd('success'); g.banner(si ? '¡DEL MONTE AL PUEBLO!' : `${m} METROS`, [`Has caído en ${cerca(p.x, p.z)}`, `${c.aros} aros`, rec ? '¡récord!' : `récord ${n.traje} m`, `+${e} €`].join(' · '), 4.6); }

  // ---------- la bola ----------
  function mallaBola() {
    if (esf) return; esf = new T.Group(); esf.userData.nxP = true; const M = new Molde(), n = op.directo ? 18 : 30; for (const [rx, ry, c] of [[0, 0, '#ffb52e'], [Math.PI / 2, 0, '#c9301f'], [0, Math.PI / 2, '#f3f1ec']]) M.pon(new T.TorusGeometry(RB, .05, 5, n * 1.6 | 0), c, 0, 0, 0, ry, rx); for (let i = 0; i < 14; i++) { const y = 1 - (i + .5) / 7, r = Math.sqrt(1 - y * y), a = i * 2.4, q = [Math.cos(a) * r, y, Math.sin(a) * r]; M.barra(q.map((v) => v * RB * .66), q.map((v) => v * RB), .018, '#ffffff', 4); }
    const PIEL = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: {}, vertexShader: 'varying vec3 n; varying vec3 v; void main(){ n=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec3 n; varying vec3 v; void main(){ float f=1.-abs(dot(normalize(n),v)); float b=pow(max(0.,dot(normalize(n),normalize(vec3(-.35,.75,.55)))),60.); gl_FragColor=vec4(vec3(.72,.86,.92)+b,.05+.5*f*f*f+b*.6); }' });
    const a = new T.Mesh(M.hecho(), g.matCar), piel = (r) => { const q = new T.Mesh(new T.SphereGeometry(r, n, n * .7 | 0), PIEL); q.renderOrder = 4; return q; }; a.castShadow = true; esf.add(a, piel(RB)); for (const o of esf.children) o.userData.nxP = true;
  }
  function rueda() {
    if (!puede()) return; mallaBola(); g.scene.add(esf); g.setWanted?.(0); const x = SX + Math.sin(yaw) * 7, z = SZ + Math.cos(yaw) * 7; B = { x, y: g.hgt(x, z) + RB + 1, z, x0: x, z0: z, vx: Math.sin(yaw) * 4, vy: 0, vz: Math.cos(yaw) * 4, yaw, t: 0, q: new T.Quaternion(), golpes: 0, arb: 0, quieta: 0, top: 0, cd: 0 }; p.ocupado = true; p.vx = p.vz = 0; if (S.eq && g.equip) g.equip('puno');
    H.abre({ A: bota, X: () => para('TE BAJAS') }, { A: 'BOTAR', X: 'SALIR' }, H.tac ? 'Palanca para empujar la bola. Cuanto más choques, más ganas.' : 'WASD para empujar · Espacio, botar · X, salir. Cuanto más choques, más ganas', 'r'); g.banner('¡A RODAR!', 'Hasta San Martín, si te dejan los pinos', 2.6);
  }
  function bota() { if (B?.toca && !(B.cd > B.t)) { B.cd = B.t + .9; B.vy += 6.2; H.golpe(.6, 300); } }
  function choque(k, nom) { B.golpes++; H.golpe(k / 9, 190); g.sacude(lim(k / 16, .15, .8)); if (nom) H.canta(nom, .9); }
  const DICE = ['¡PINAZO!', '¡OTRO PINO!', '¡PERDÓN, ÁRBOL!', '¡CATAPUM!', '¡ESE ERA MÍO!'];
  function gira(dt) {
    const f = [Math.sin(B.yaw), Math.cos(B.yaw)], y = lim(g.inp.y || 0, -1, 1), x = lim(g.inp.x || 0, -1, 1), dm = Math.hypot(meta.x - B.x, meta.z - B.z) || 1, ai = B.pue || y < -.2 ? 0 : 1.8 / dm /* viento de cola: antes del pueblo hay una vaguada de 30 m y sin él la bola se queda en ella */, ex = f[0] * y * 5 - f[1] * x * 8 + (meta.x - B.x) * ai, ez = f[1] * y * 5 + f[0] * x * 8 + (meta.z - B.z) * ai, N = Math.max(1, Math.ceil(dt / .017)), h = dt / N; B.t += dt;
    for (let i = 0; i < N; i++) {
      const ax = B.x, az = B.z; pasoBola(B, g.hgt, ex, ez, h); if (B.bote > 3) { H.golpe(B.bote / 12, 150); if (B.bote > 6) g.sacude(.3); }
      const o = { x: B.x, z: B.z, vx: 0, vz: 0 }; g.collideCircle(o, RB * .82, 0, B.y - RB * .5); const dx = o.x - B.x, dz = o.z - B.z, d = Math.hypot(dx, dz); if (d > .001) { const n = [dx / d, dz / d], vn = B.vx * n[0] + B.vz * n[1]; B.x = o.x; B.z = o.z; if (vn < 0) { B.vx -= n[0] * vn * 1.38; B.vz -= n[1] * vn * 1.38; if (vn < -3 && !(B.gc > B.t)) { B.gc = B.t + .25; B.vy += Math.min(4, -vn * .22); let ar = false; for (const c of g.circs) if (c.r < .9 && Math.abs(c.x - B.x) < 3 && Math.abs(c.z - B.z) < 3) { ar = true; break; } if (ar) B.arb++; choque(-vn, ar ? DICE[B.arb % DICE.length] : '¡TOMA!'); } } }
      const w = Math.hypot(B.x - ax, B.z - az); if (w > 1e-5) { QX.set((B.z - az) / w, 0, -(B.x - ax) / w); B.q.premultiply(Q.setFromAxisAngle(QX, w / RB)); }
    }
    for (const c of g.cars) { if (c.hidden || c.aire || c.agua || c.tren) continue; const dx = B.x - c.x, dz = B.z - c.z, d = Math.hypot(dx, dz); if (d > 3.1 || d < .01 || B.y - g.hgt(c.x, c.z) > 3.6) continue; const n = [dx / d, dz / d], vn = B.vx * n[0] + B.vz * n[1]; B.x = c.x + n[0] * 3.1; B.z = c.z + n[1] * 3.1; if (vn < -1) { B.vx -= n[0] * vn * 1.7; B.vz -= n[1] * vn * 1.7; B.vy += 2; c.vx = (c.vx || 0) + n[0] * vn * .4; c.vz = (c.vz || 0) + n[1] * vn * .4; g.damageCar(c, Math.min(20, -vn)); choque(-vn, '¡COCHAZO!'); } }
    for (const q of g.peds) if (q.st === 'walk' && Math.abs(q.x - B.x) < 13 && Math.abs(q.z - B.z) < 13) { q.st = 'flee'; q.tm = 5; }
    const v = Math.hypot(B.vx, B.vz), m = Math.hypot(B.x - B.x0, B.z - B.z0); B.top = Math.max(B.top, v); if (v > 1.6) { const a = Math.atan2(B.vx, B.vz); const lib = B.gc + .9 > B.t ? .25 : 1.5; B.yaw += Math.atan2(Math.sin(a - B.yaw), Math.cos(a - B.yaw)) * (1 - Math.exp(-dt * lib)); } if (Math.abs(x) < .2 && !B.pue) { const a = Math.atan2(meta.x - B.x, meta.z - B.z); /* sin tocar los lados, la vista se va sola hacia el pueblo */ B.yaw += Math.atan2(Math.sin(a - B.yaw), Math.cos(a - B.yaw)) * (1 - Math.exp(-dt * 1.8)); } B.quieta = v < .8 && !y && !x ? B.quieta + dt : 0; if (!B.pue && enPueblo(B.x, B.z)) { B.pue = 1; H.canta('¡SAN MARTÍN!', 2.4); g.uiSnd('success'); }
    p.x = B.x; p.y = B.y - RB; p.z = B.z; p.vx = p.vz = p.vy = 0; p.yaw = B.yaw; esf.position.set(B.x, B.y, B.z); esf.quaternion.copy(B.q); const G = p.g; G.visible = true; V.set(0, -.86, 0).applyQuaternion(B.q); G.position.set(B.x + V.x, B.y + V.y, B.z + V.z); G.quaternion.copy(B.q); if (G.userData.accion?.n !== 'SaltoAire') G.userData.accion = { n: 'SaltoAire', bucle: true, t: 0, v: 1.5 };
    H.pinta(`${Math.round(v * 3.6)} km/h`, `${Math.round(m)} m · ${B.golpes} golpes · al pueblo ${Math.round(Math.hypot(B.x - meta.x, B.z - meta.z))} m`); H.ruido(B.toca ? lim(v / 40, 0, .5) * .5 : .04, 160 + v * 12); if (B.pue) B.pue += dt; if (B.quieta > 2.5 || B.t > 300 || B.pue > 11 || (B.pue > 3 && v < 3)) para();
  }
  function para(t) {
    if (!B) return; const m = Math.round(Math.hypot(B.x - B.x0, B.z - B.z0)), si = !!B.pue || enPueblo(B.x, B.z), n = nx(), b = B; g.scene.remove(esf); p.g.quaternion.identity(); p.g.rotation.set(0, B.yaw, 0); p.y = g.hgt(B.x, B.z); p.ocupado = false; p.g.userData.accion = { n: 'Levantarse', t: 0, v: 1 }; B = null; H.cierra(); if (m < 40) return void g.hint('Ni has empezado a rodar', 2.4);
    const e = premioBola(m, b.golpes, si), rec = m > (n.bola ?? 0); if (rec) n.bola = m; S.money += e; g.updMoney(); prog.da(si ? 90 : 40, 'bola gigante'); g.save(); g.uiSnd('success'); g.banner(si ? '¡RODANDO HASTA EL PUEBLO!' : t || `${m} METROS`, [`${m} m`, `${b.arb} árboles`, `${Math.round(b.top * 3.6)} km/h`, rec ? '¡récord!' : `récord ${n.bola} m`, `+${e} €`].join(' · '), 4.6);
  }
  function corta() { if (L) { suelta(); L = null; } if (B) { g.scene.remove(esf); p.g.rotation.set(0, B.yaw, 0); p.ocupado = false; p.g.userData.accion = null; B = null; H.cierra(); } cae = null; }
  return {
    traje() { malla(); return new T.Mesh(ala.geometry, ala.material); }, bola() { mallaBola(); return esf.clone(); },
    despega, desde, rueda, abre, para, bota, get on() { return !!L || !!B; }, get L() { return L; }, get B() { return B; }, get cae() { return cae; }, dispara: () => !!L || !!B,
    camara(cam, vi) {
      if (vi?.primera) { vi.oculta(p.g); vi.oculta(ala); return L ? vi.ojos(cam, L.x + Math.sin(L.yaw) * .7, L.y + .35, L.z + Math.cos(L.yaw) * .7, L.yaw, L.gam * .8 - .12, -L.al * .7, 74 + lim((L.v - 24) * .5, 0, 16)) : vi.ojos(cam, B.x, B.y + .5, B.z, B.yaw, -.1, 0, 74); }
      if (L) { const a = L.yaw, d = 5.6, c = Math.cos(L.gam * .8); cam.position.set(L.x - Math.sin(a) * d * c, L.y + 1.9 - Math.sin(L.gam * .8) * d, L.z - Math.cos(a) * d * c); cam.lookAt(L.x + Math.sin(a) * 9 * c, L.y + Math.sin(L.gam) * 7 + .6, L.z + Math.cos(a) * 9 * c); cam.rotateZ(-L.al * .28); cam.fov = 58 + lim((L.v - 24) * .7, 0, 24); }
      else { const v = Math.hypot(B.vx, B.vz), d = 7.2 + lim(v * .08, 0, 2.6), x = B.x - Math.sin(B.yaw) * d, z = B.z - Math.cos(B.yaw) * d; B.cy = B.cy === undefined ? B.y : B.cy + (B.y - B.cy) * .16; cam.position.set(x, Math.max(B.cy + 3.6, g.hgt(x, z) + 1.6), z); cam.lookAt(B.x + Math.sin(B.yaw) * 5, B.cy + .5, B.z + Math.cos(B.yaw) * 5); cam.fov = 60 + lim(v * .6, 0, 16); } cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    },
    antes(dt) { if (!(dt > 0)) return; if ((L || B) && (S.over > 0 || S.inside || p.car)) return corta(); if (cae && !aereo.cayendo) toma(); if (L) vuela(dt); else if (B) gira(dt); },
  };
}
