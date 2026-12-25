// Motores por cilindros: cada explosión es un golpe que resuena en el escape, y lo que distingue a un seis en línea de un V8 es
// cuántas hay por vuelta y lo desiguales que son. Se calculan aquí, sin grabaciones de ninguna marca.

/** golpes por ciclo (dos vueltas) con su sitio (0 a 1) y su fuerza; tubo: resonancias [Hz, fuerza, caída s]; aspero: ruido; sat: saturación. */
const igual = (n) => Array.from({ length: n }, (_, i) => [i / n, 1]);
export const MOTORES = {
  seis: { n: 'Seis en línea turbo', golpes: igual(6).map(([t], i) => [t, i % 3 ? .92 : 1.08]), tubo: [[165, 1.4, .012], [330, .7, .007], [640, .3, .004], [1500, .2, .002]], aspero: .3, sat: 2.2, vol: 1.15, petardea: 1 },
  v8: { n: 'V8', golpes: [[0, 1.2], [.125, .75], [.25, 1], [.36, 1.12], [.5, .7], [.625, 1.15], [.75, .8], [.885, 1]], tubo: [[68, 1.3, .036], [142, .9, .02], [330, .45, .009], [880, .14, .003]], aspero: .28, sat: 2.6, vol: 1.3, petardea: 1 },
  v12: { n: 'V12', golpes: igual(12).map(([t], i) => [t, i % 2 ? .95 : 1.05]), tubo: [[330, 1.4, .006], [660, .55, .0035], [1350, .3, .002], [2600, .2, .0012]], aspero: .16, sat: 1.7, vol: 1.1 },
  // escape de colectores desiguales: los golpes llegan de dos en dos y sale ese borboteo de coche de rally
  boxer: { n: 'Bóxer turbo', golpes: [[0, 1.25], [.215, .7], [.5, 1.15], [.735, .62]], tubo: [[82, 1.35, .03], [168, .95, .015], [390, .45, .007], [1100, .16, .003]], aspero: .3, sat: 2.5, vol: 1.25, petardea: 1 },
  turbo4: { n: 'Dos litros turbo', golpes: igual(4).map(([t], i) => [t, i % 2 ? .93 : 1.07]), tubo: [[118, 1.3, .018], [246, .85, .01], [520, .4, .005], [1700, .18, .002]], aspero: .32, sat: 2.2, vol: 1.12, petardea: 1 },
  diesel: { n: 'Diésel', golpes: igual(4).map(([t], i) => [t, i ? .9 : 1.15]), tubo: [[74, 1.2, .03], [165, .7, .016], [1400, .3, .004], [2600, .2, .003]], aspero: .5, sat: 2, vol: 1.05 },
  mono: { n: 'Monocilíndrico', golpes: [[0, 1.3], [.5, .16]], tubo: [[96, 1.2, .026], [265, .9, .012], [690, .5, .006], [1700, .25, .0025]], aspero: .42, sat: 2.8, vol: 1 },
  tetra: { n: 'Cuatro en línea de moto', golpes: igual(4), tubo: [[230, 1, .011], [560, .8, .006], [1300, .5, .003], [2900, .25, .0015]], aspero: .24, sat: 1.9, vol: .95, petardea: 1 },
};
export const DE = { bav2: 'seis', bav3: 'seis', kiri10: 'seis', horiz: 'seis', pleya: 'boxer', padel: 'turbo4', sigil: 'turbo4', asti: 'turbo4', suvx: 'v8', titan: 'v8', exter: 'v8', lifted: 'v8', bokaroo: 'v8', eugene: 'v8', gourami: 'v12', saba: 'v12', conquer: 'diesel', furgon: 'diesel', lct: 'diesel' };
/** Motor que lleva un vehículo, o null si le vale el de utilitario de siempre. */
export const motorDe = (c) => c.agua || c.aire || c.tren ? c.motor ?? null : c.isTruck ? 'diesel' : c.bike ? { cross: 'mono', moto: 'tetra' }[c.bike] ?? null : DE[c.nxF?.n] ?? null;

/** Bucle perfecto (acaba donde empieza) de `ciclos` ciclos a `rpm`. carga: 0 al ralentí, 1 a fondo. */
export function bucleMotor(tipo, rpm, carga, hz = 32000, ciclos = 14, azar = Math.random) {
  const m = MOTORES[tipo], por = Math.round(hz * 120 / rpm), n = por * ciclos, x = new Float32Array(n);
  for (let c = 0; c < ciclos; c++) for (const [t, f] of m.golpes) {
    const i0 = Math.round((c + t) * por + (azar() - .5) * por * .006), F = f * (1 + (azar() - .5) * (.12 + .1 * (1 - carga)));
    for (const [w, a, tau] of m.tubo) { const A = F * a * (w > 400 ? .25 + .75 * carga : 1), q = Math.PI * 2 * w / hz, d = Math.exp(-1 / (tau * hz)), L = Math.min(n, Math.ceil(tau * hz * 6)); let e = A; for (let i = 0; i < L; i++) { x[(i0 + i + n) % n] += Math.sin(q * i) * e; e *= d; } }
    let e = F * m.aspero * (.25 + .75 * carga), y = 0; const d = Math.exp(-1 / (.006 * hz)); for (let i = 0; i < hz * .03; i++) { y += ((azar() * 2 - 1) - y) * .35; x[(i0 + i + n) % n] += y * e; e *= d; }
  }
  let med = 0; for (const v of x) med += v; med /= n; let r = 0; for (const v of x) r += (v - med) ** 2; r = Math.sqrt(r / n) || 1; // continua fuera, saturación y mismo volumen para todos
  const s = m.sat * (.45 + .55 * carga); let r2 = 0; for (let i = 0; i < n; i++) { x[i] = Math.tanh((x[i] - med) / r * s * .5); r2 += x[i] ** 2; } r2 = Math.sqrt(r2 / n); for (let i = 0; i < n; i++) x[i] = Math.max(-1, Math.min(1, x[i] * .24 / r2));
  return x;
}
/**
 * Para altavoz de móvil, que casi no da nada por debajo de 300 Hz: se aprieta la onda para sacarle armónicos y se levantan los
 * medios. El oído reconstruye el grave a partir de ellos. Sigue siendo un bucle perfecto: los filtros dan dos vueltas.
 */
export function paraMovil(x, hz = 32000) {
  const n = x.length, y = new Float32Array(n), a = Math.exp(-2 * Math.PI * 380 / hz), b = 1 - Math.exp(-2 * Math.PI * 3800 / hz); let p = 0, q = 0, ant = 0, l = 0;
  for (let k = 0; k < n * 2; k++) { const i = k % n, s = Math.tanh(x[i] * 7) + .9 * Math.abs(Math.tanh(x[i] * 5)); p = a * (p + s - ant); ant = s; q = a * (q + p - l); l = p; y[i] = q; } // dos pasos altos a 380 Hz
  let z = 0; for (let i = 0; i < n; i++) z += (y[i] - z) * b; for (let i = 0; i < n; i++) y[i] = z += (y[i] - z) * b; // y fuera el siseo
  let r = 0; for (let i = 0; i < n; i++) r += y[i] ** 2; r = Math.sqrt(r / n) || 1; for (let i = 0; i < n; i++) y[i] = Math.tanh(x[i] * .5 + y[i] * .3 / r); return y;
}
