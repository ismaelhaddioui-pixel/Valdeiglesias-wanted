// Cuentas de física sin Three.js ni juego, para poder probarlas solas (tests/next.test.ts).

/** Muelle amortiguado: x va hacia `meta`. w = rapidez (rad/s), z = amortiguación (1 = sin rebote). */
export function muelle(s, meta, w, z, dt) {
  const n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n;
  for (let i = 0; i < n; i++) { s.v += (w * w * (meta - s.x) - 2 * z * w * s.v) * h; s.x += s.v * h; }
  return s.x;
}
export const limita = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * Inercia lateral. El juego gira la velocidad con el coche (va como por raíles); aquí se conserva parte de la
 * que llevaba y las ruedas la van frenando. `antes` y `ahora` son velocidades {x, z}; devuelve la nueva, o null si no toca.
 */
export function inercia(antes, ahora, yaw, agarre, dt) {
  const va = Math.hypot(antes.x, antes.z), vb = Math.hypot(ahora.x, ahora.z);
  if (va < 4 || vb < 4 || vb < va - (25 * dt + 1.5) || vb > va + (25 * dt + 1.5)) return null; // parado, choque o teletransporte
  const f0 = Math.sin(yaw), f1 = Math.cos(yaw), r0 = -f1, r1 = f0;
  const fw = ahora.x * f0 + ahora.z * f1, juego = ahora.x * r0 + ahora.z * r1;
  let lat = (antes.x * r0 + antes.z * r1) * Math.exp(-agarre * dt);
  if (Math.abs(juego) > Math.abs(lat)) lat = juego; // con el freno de mano ya derrapa más el juego
  lat = limita(lat, -Math.abs(fw) * 0.6, Math.abs(fw) * 0.6);
  const f = fw * Math.exp(-Math.abs(lat) / (Math.abs(fw) + 1) * 0.9 * dt); // de lado se pierde velocidad
  const k = Math.min(1, Math.max(va, vb) / (Math.hypot(f, lat) || 1)); // derrapar nunca da velocidad
  return { x: (f0 * f + r0 * lat) * k, z: (f1 * f + r1 * lat) * k };
}

// ---------- conducción ----------
/** Aceleración de verdad a partir de la cifra del juego (9 a 30 m/s², que ningún coche de calle alcanza). */
export const empuje = (acc) => Math.min(acc, 1.9 + 0.225 * acc);
/** Del eje de atrás al centro del coche, en metros: un coche gira alrededor de sus ruedas traseras, no de su ombligo. */
const EJE = 1.25;
/**
 * Un paso de conducción. `c` es el coche del juego ({x, z, vx, vz, yaw, steer, slope}); `m`: gas (-1 a 1), giro (-1 a 1, positivo
 * hacia la izquierda), mano (freno de mano), acc, max, agarre (1 = calle seca) y peso (1 = turismo, menos = más torpe).
 * El volante pide una curva y las ruedas dan la que pueden: a más velocidad, más abierta, sin trompos ni hielo.
 */
export function conduce(c, m, dt) {
  const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n, ag = m.agarre ?? 1, peso = m.peso ?? 1;
  c.vol ??= 0; c.gir ??= 0; c.ag ??= 1; c.der ??= 0; c.pie ??= 0;
  for (let k = 0; k < n; k++) {
    let f0 = Math.sin(c.yaw), f1 = Math.cos(c.yaw), fw = c.vx * f0 + c.vz * f1, lat = -c.vx * f1 + c.vz * f0;
    c.pie += (m.gas - c.pie) * (1 - Math.exp(-(Math.abs(m.gas) > Math.abs(c.pie) ? 7 : 14) * h)); // el pedal entra con peso, no como un interruptor
    if (m.gas > 0) fw += (fw < -0.5 ? 13 : empuje(m.acc) * Math.max(0, 1 - (Math.max(0, fw) / m.max) ** 1.7)) * Math.max(0, c.pie) * h;
    else if (m.gas < 0) fw = fw > 0.5 ? Math.max(0, fw + Math.min(0, c.pie) * 11.5 * Math.min(1, ag) * h) : Math.max(fw + m.gas * 5 * h, -8);
    fw -= (c.slope || 0) * 9.8 * 0.55 * h;
    fw *= Math.exp(-(0.022 + (m.gas === 0 ? 0.24 : 0) + (m.mano ? 0.5 : 0)) * h);
    if (m.gas === 0 && Math.abs(fw) < 0.25 && Math.abs(c.slope || 0) < 0.12) fw = 0; // parado se queda parado
    const v = Math.abs(fw);
    c.vol += (m.giro - c.vol) * (1 - Math.exp(-(Math.abs(m.giro) < Math.abs(c.vol) || m.giro * c.vol < 0 ? 15 : 7.5) * h));
    // derrape: entra con el freno de mano y girando; se sostiene con gas y volante, y se va al soltar cualquiera de los dos
    if (m.mano && v > 7 && Math.abs(m.giro) > 0.25) c.der = 1; else if (c.der > 0) c.der = v < 6 ? 0 : Math.max(0, c.der - h * (m.mano ? 0 : m.gas <= 0.05 ? 2.6 : Math.abs(m.giro) < 0.12 ? 1.9 : 0));
    c.ag += (((m.mano && v > 5) || c.der > 0.35 ? 0 : 1) - c.ag) * (1 - Math.exp(-(m.mano || c.der > 0.35 ? 14 : 3.2) * h)); // al soltar el freno de mano se recupera poco a poco
    const wMax = Math.min(v * 0.42, 24 * peso * Math.min(1.25, ag) / Math.max(v, 1)) * (1 + 0.4 * (1 - c.ag)); // más giro: antes a 50 km/h necesitaba 17 m para dar la vuelta
    const desliza = v > 3 ? limita(lat / v, -0.9, 0.9) : 0;
    const roza = 1.05 + 0.75 * Math.abs(m.gas), pide = c.der > 0.35 ? roza * desliza + 4.2 * (c.vol * 0.68 - Math.asin(desliza)) : c.vol * wMax * Math.sign(fw) - desliza * (1.1 + 1.6 * c.ag) * Math.sign(fw); // el morro busca hacia dónde va el coche
    c.gir += (pide - c.gir) * (1 - Math.exp(-13 * h)); c.yaw += c.gir * h; { const e = EJE * c.ag * c.gir * h * (m.peso > 1.1 ? .5 : 1); c.x += Math.cos(c.yaw) * e; c.z -= Math.sin(c.yaw) * e; } if (c.yaw > Math.PI) c.yaw -= 2 * Math.PI; else if (c.yaw < -Math.PI) c.yaw += 2 * Math.PI;
    const g0 = Math.sin(c.yaw), g1 = Math.cos(c.yaw), x = f0 * fw - f1 * lat, z = f1 * fw + f0 * lat; // la velocidad no gira con el coche: la giran las ruedas
    fw = x * g0 + z * g1; lat = -x * g1 + z * g0;
    const antes = Math.abs(lat); lat *= Math.exp(-(c.der > 0.35 ? roza : (1.5 + 12.5 * c.ag) * Math.min(1.2, ag)) * h); fw += Math.sign(fw) * (antes - Math.abs(lat)) * (c.der > 0.35 ? 0.8 * Math.min(1, antes / (v + 1)) : 0.22 * c.ag * Math.min(1, antes / (v + 1))); // lo que las ruedas quitan de lado empuja en parte hacia delante
    c.vx = g0 * fw - g1 * lat; c.vz = g1 * fw + g0 * lat; c.fw = fw; c.x += c.vx * h; c.z += c.vz * h;
    c.steer = c.vol * (0.12 + 0.42 / (1 + v * 0.09));
  }
}

// ---------- cuerpo con peso ----------
export const P = { pelvis: 0, pecho: 1, cabeza: 2, codoI: 3, manoI: 4, codoD: 5, manoD: 6, rodI: 7, pieI: 8, rodD: 9, pieD: 10, homI: 11, homD: 12, cadI: 13, cadD: 14 };
const VARAS = [[0, 1], [0, 13], [0, 14], [13, 14], [1, 11], [1, 12], [11, 12], [11, 13], [12, 14], [11, 14], [12, 13], [0, 11], [0, 12], [1, 13], [1, 14], [1, 2], [2, 11], [2, 12],
  [11, 3], [3, 4], [12, 5], [5, 6], [13, 7], [7, 8], [14, 9], [9, 10]];
// dos puntos que no pueden acercarse más de esta parte de su distancia estirada (rodillas, codos y cuello no se doblan del todo)
const TOPES = [[13, 8, 7, 0.5], [14, 10, 9, 0.5], [11, 4, 3, 0.35], [12, 6, 5, 0.35]];
const RADIO = [0.13, 0.13, 0.11, 0.05, 0.05, 0.05, 0.05, 0.07, 0.06, 0.07, 0.06, 0.08, 0.08, 0.11, 0.11];

/** Crea el cuerpo desde 15 puntos [x,y,z] y la velocidad de cada uno. */
export function creaCuerpo(puntos, velocidad) {
  const p = puntos.map((q) => [...q]), v = puntos.map((_, i) => [...velocidad(i)]);
  const d = (a, b) => Math.hypot(p[a][0] - p[b][0], p[a][1] - p[b][1], p[a][2] - p[b][2]);
  return { p, v, t: 0, varas: VARAS.map(([a, b]) => [a, b, d(a, b)]), topes: TOPES.map(([a, b, m, k]) => [a, b, (d(a, m) + d(m, b)) * k]) };
}
/** Un paso de simulación. suelo(x,z) da la altura; ancla {x,z} es donde el juego dice que está la persona. */
export function mueveCuerpo(c, dt, suelo, ancla) {
  const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n;
  for (let s = 0; s < n; s++) {
    c.t += h;
    const old = c.p.map((q) => [...q]);
    // músculos: al caer se protege la cabeza con los brazos y encoge las piernas; luego se rinde
    const fuerza = Math.max(0, 1 - c.t / 1.3) * 26;
    if (fuerza > 0) for (const [m, a] of [[P.manoI, P.cabeza], [P.manoD, P.cabeza], [P.rodI, P.pecho], [P.rodD, P.pecho]]) {
      const k = a === P.cabeza ? 1 : 0.35;
      for (let e = 0; e < 3; e++) { const f = (c.p[a][e] - c.p[m][e]) * fuerza * k * h; c.v[m][e] += f; c.v[a][e] -= f * 0.3; }
    }
    for (let i = 0; i < 15; i++) { c.v[i][1] -= 9.8 * 1.35 * h; for (let e = 0; e < 3; e++) c.p[i][e] += c.v[i][e] * h; }
    if (ancla) { const k = 1 - Math.exp(-14 * h), dx = (ancla.x - c.p[0][0]) * k, dz = (ancla.z - c.p[0][2]) * k; for (const i of [0, 1, 11, 12, 13, 14]) { c.p[i][0] += dx; c.p[i][2] += dz; } }
    for (let it = 0; it < 10; it++) {
      for (const [a, b, L] of c.varas) junta(c.p, a, b, L, false);
      for (const [a, b, L] of c.topes) junta(c.p, a, b, L, true);
      for (let i = 0; i < 15; i++) { const y = suelo(c.p[i][0], c.p[i][2]) + RADIO[i]; if (c.p[i][1] < y) c.p[i][1] = y; }
    }
    for (let i = 0; i < 15; i++) {
      const toca = c.p[i][1] <= suelo(c.p[i][0], c.p[i][2]) + RADIO[i] + 0.004, roce = Math.exp(-(toca ? 9 : 0.4) * h);
      for (let e = 0; e < 3; e++) c.v[i][e] = limita((c.p[i][e] - old[i][e]) / h, -14, 14) * roce;
    }
  }
}
function junta(p, a, b, L, soloMin) {
  const A = p[a], B = p[b], x = B[0] - A[0], y = B[1] - A[1], z = B[2] - A[2], d = Math.hypot(x, y, z) || 1e-6;
  if (soloMin && d >= L) return;
  const k = (d - L) / d / 2;
  A[0] += x * k; A[1] += y * k; A[2] += z * k; B[0] -= x * k; B[1] -= y * k; B[2] -= z * k;
}
