// Cuentas de las casas y los terrenos: qué se vende, qué cabe, cuánto cuesta y cómo crece lo plantado. Sin dibujar nada: se prueba solo.

/** Terrenos de verdad, libres y junto a su calle. yaw: hacia dónde mira la entrada; w y d: ancho y fondo en metros. */
export const PARCELAS = [
  { id: 'solar', n: 'Solar de la Estación', calle: 'Avenida del Ferrocarril', x: 162.2, z: -311.3, yaw: 1.587, w: 16, d: 14, precio: 4000, nivel: 1 },
  { id: 'casa', n: 'Parcela de las afueras', calle: 'Calle Falla Caputxins', x: 453.1, z: -57.6, yaw: -.195, w: 22, d: 20, precio: 14000, nivel: 3 },
  { id: 'chalet', n: 'Parcela del chalet', calle: 'Avenida de la Constitución', x: -392.4, z: 423.5, yaw: -3.124, w: 30, d: 26, precio: 32000, nivel: 5 },
  { id: 'finca', n: 'Finca de los Marañones', calle: 'Camino de Marañones', x: 71, z: 764.2, yaw: -1.944, w: 58, d: 46, precio: 68000, nivel: 8, campo: true },
];
export const CASAS = [{ n: 'Sin casa' }, { n: 'Casita', w: 6.4, d: 5.2, h: 2.7, precio: 3500, nivel: 1 }, { n: 'Casa', w: 9, d: 6.4, h: 2.8, precio: 11000, nivel: 3 }, { n: 'Chalet', w: 12, d: 8.4, h: 2.9, precio: 26000, nivel: 5 }, { n: 'Villa', w: 16, d: 10, h: 3.1, precio: 60000, nivel: 9 }];
export const SUELOS = [['Tierra', 0], ['Césped', 60], ['Adoquín', 160], ['Gravilla', 80]]; // euros por cada 10 m²
/** t: [nombre, precio, ancho, fondo, pestaña, nivel, sitio ('d' dentro, 'f' fuera, '' da igual), qué se hace] */
export const COSAS = {
  piscina: ['Piscina', 4500, 6.4, 3.6, 'Patio', 3, 'f', 'agua'], piscinon: ['Piscina grande', 9800, 10.4, 5.4, 'Patio', 6, 'f', 'agua'], jacuzzi: ['Jacuzzi', 3200, 2.4, 2.4, 'Patio', 4, 'f', 'agua'],
  hoguera: ['Hoguera con asientos', 450, 4.4, 4.4, 'Patio', 1, 'f', 'quedar'], barbacoa: ['Barbacoa', 350, 1.5, .8, 'Patio', 1, 'f', 'comer'], picnic: ['Mesa de pícnic', 260, 2.3, 3.1, 'Patio', 1, 'f', 'sentar'], terraza: ['Mesa de terraza', 220, .9, 1.8, 'Patio', 1, 'f', 'sentar'], plastico: ['Silla de plástico', 12, .7, .7, 'Patio', 1, '', 'sentar'],
  tumbona: ['Tumbona con sombrilla', 180, 1.6, 2.2, 'Patio', 2, 'f', 'tumbar'], palmera: ['Palmera', 420, 1.2, 1.2, 'Patio', 2, 'f'], olivo: ['Olivo', 260, 1.4, 1.4, 'Patio', 1, 'f'], seto: ['Seto', 60, 2, .7, 'Patio', 1, 'f'], farola: ['Farola', 190, .8, .6, 'Patio', 1, 'f'], bombillas: ['Guirnalda de bombillas', 120, 6, .3, 'Patio', 1, 'f'], fuente: ['Fuente de piedra', 900, 2.4, 2.4, 'Patio', 4, 'f'], estatua: ['Caballo de bronce', 1600, 1.3, 1.5, 'Patio', 5, ''], gnomo: ['Gnomo', 45, .5, .5, 'Patio', 1, ''], canasta: ['Canasta', 280, 1.4, 1, 'Patio', 2, 'f'],
  cama: ['Cama', 400, 1.6, 2.2, 'Casa', 1, 'd', 'dormir'], sofa: ['Sofá grande', 520, 2.8, 1, 'Casa', 1, '', 'sentar'], sofa2: ['Sofá', 300, 1.9, .9, 'Casa', 1, '', 'sentar'], sillon: ['Sillón', 210, .9, 1, 'Casa', 1, '', 'sentar'], butaca: ['Butaca de diseño', 390, 1.1, 1.2, 'Casa', 3, '', 'sentar'], tele: ['Tele de las de antes', 160, 1.1, .6, 'Casa', 1, 'd', 'tele'], pantalla: ['Pantalla de cine', 1400, 2.4, .5, 'Casa', 4, 'd', 'tele'], mesita: ['Mesa de centro', 110, .7, 1.3, 'Casa', 1, ''], mesa: ['Mesa de comedor', 280, 2.3, 1.4, 'Casa', 1, ''], silla: ['Silla', 60, .5, .6, 'Casa', 1, '', 'sentar'],
  armario: ['Cajonera', 340, 2.5, .6, 'Casa', 2, 'd'], estanteria: ['Librería', 260, 1.4, .6, 'Casa', 1, 'd'], cocina: ['Cocina', 480, 2.1, .7, 'Casa', 1, 'd', 'comer'], maceta: ['Planta', 40, .7, .7, 'Casa', 1, ''], macetero: ['Macetero', 85, 1, .5, 'Casa', 1, ''], alfombra: ['Alfombra', 130, 2.4, 1.7, 'Casa', 1, 'd'], taburete: ['Taburete', 75, .5, .5, 'Casa', 1, '', 'sentar'],
  radiocasete: ['Radiocasete', 90, .8, .4, 'Música', 1, '', 'musica'], altavoz: ['Torre de altavoces', 700, 1, .8, 'Música', 2, '', 'musica'], dj: ['Cabina de DJ', 2600, 2.4, 1, 'Música', 5, '', 'musica'],
  plaza: ['Plaza de garaje', 900, 2.9, 5.4, 'Coches', 1, 'f', 'coche'], cochera: ['Cochera con techo', 3800, 3.6, 6, 'Coches', 4, 'f', 'coche'], herramientas: ['Banco de taller', 1500, 1.8, .7, 'Coches', 2, '', 'taller'],
  bancal: ['Bancal de cultivo', 240, 3, 2.4, 'Campo', 1, 'f', 'cultivo'], riego: ['Riego por goteo', 1200, 1.2, 1.2, 'Campo', 4, 'f'], barril: ['Barril de vino', 210, .9, .9, 'Campo', 2, ''],
};
export const PESTANAS = ['Obra', 'Patio', 'Casa', 'Coches', 'Música', 'Campo'];
/** Cultivos: horas de juego hasta recoger, lo que cuesta sembrar y lo que se saca vendiendo (o lo que se guarda en la mochila). */
export const CULTIVOS = { tomate: { n: 'Tomates', h: 10, cuesta: 15, da: 90 }, vina: { n: 'Garnacha', h: 30, cuesta: 60, da: 380 }, maria: { n: 'María', h: 20, cuesta: 40, da: 0, item: 'maria', un: 8 } };

const lim = (v, a, b) => Math.max(a, Math.min(b, v));
/** Medidas de una cosa ya girada (r: cuartos de vuelta). */
export const mide = (t, r = 0) => { const c = COSAS[t]; return r % 2 ? [c[3], c[2]] : [c[2], c[3]]; };
/** ¿Cabe esa casa en la parcela? Tiene que quedar patio. */
export const cabeCasa = (p, k) => !k || (CASAS[k].w <= p.w - 3 && CASAS[k].d <= p.d * .56);
/** Rectángulo de la casa dentro de la parcela, pegada al fondo: { x, z, w, d } o null. */
export const planta = (p, k) => k ? { x: 0, z: -p.d / 2 + CASAS[k].d / 2 + 1, w: CASAS[k].w, d: CASAS[k].d } : null;
const choca = (a, b, m = 0) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 - m && Math.abs(a.z - b.z) < (a.d + b.d) / 2 - m;
export const caja = (c) => { const [w, d] = mide(c.t, c.r); return { x: c.x, z: c.z, w, d }; };
/** Por qué no se puede poner ahí, o null si se puede. */
export function pega(p, k, cosas, c) {
  if (!COSAS[c.t]) return 'No existe'; const a = caja(c), H = planta(p, k), sitio = COSAS[c.t][6];
  if (Math.abs(a.x) + a.w / 2 > p.w / 2 - .25 || Math.abs(a.z) + a.d / 2 > p.d / 2 - .25) return 'Se sale de tu terreno';
  if (H) {
    const dentro = Math.abs(a.x - H.x) + a.w / 2 <= H.w / 2 - .2 && Math.abs(a.z - H.z) + a.d / 2 <= H.d / 2 - .2; if (!dentro && choca(a, H)) return 'Choca con la pared'; if (sitio === 'f' && dentro) return 'Esto va fuera'; if (sitio === 'd' && !dentro) return 'Esto va dentro de casa';
    if (c.t !== 'alfombra' && choca(a, { x: H.x, z: H.z + H.d / 2, w: 1.5, d: 2 })) return 'Tapa la puerta';
  } else if (sitio === 'd') return 'Primero hace falta una casa';
  if (choca(a, { x: 0, z: p.d / 2, w: 3.4, d: 2.4 }) && !['plaza', 'alfombra'].includes(c.t)) return 'Tapa la entrada';
  if (c.t !== 'alfombra') for (const o of cosas) if (o !== c && o.t !== 'alfombra' && COSAS[o.t] && choca(a, caja(o), .04)) return 'Choca con ' + COSAS[o.t][0].toLowerCase();
  return null;
}
/** Deja en condiciones lo guardado: fuera lo que no existe, lo que no es un número y lo que sobra. */
export function limpia(f) {
  if (!f || typeof f !== 'object') return null; const n = (v, a, b) => Number.isFinite(+v) ? lim(+v, a, b) : null;
  return { casa: Math.round(n(f.casa, 0, CASAS.length - 1) ?? 0), suelo: Math.round(n(f.suelo, 0, SUELOS.length - 1) ?? 0), cosas: (Array.isArray(f.cosas) ? f.cosas : []).slice(0, 160).map((c) => { if (!c || !COSAS[c.t]) return null; const x = n(c.x, -40, 40), z = n(c.z, -40, 40); if (x === null || z === null) return null; const o = { t: c.t, x, z, r: Math.round(n(c.r, 0, 3) ?? 0) }; if (CULTIVOS[c.p]) { o.p = c.p; o.h = n(c.h, 0, 1e7) ?? 0; } return o; }).filter(Boolean) };
}
/** Cuánto ha crecido (0 a 1). riego: la finca tiene riego por goteo. */
export const crece = (c, hora, riego) => c.p ? lim((hora - c.h) / (CULTIVOS[c.p].h * (riego ? .6 : 1)), 0, 1) : 0;
export const precioSuelo = (p, s) => Math.round(SUELOS[s][1] * p.w * p.d / 10);
/** Lo que te dan al quitar algo. */
export const reventa = (t) => Math.round(COSAS[t][1] * .6);
/** Lo que vale todo: para la ficha del móvil. */
export const valor = (p, f) => p.precio + CASAS.slice(1, f.casa + 1).reduce((a, c) => a + c.precio, 0) + precioSuelo(p, f.suelo) + f.cosas.reduce((a, c) => a + COSAS[c.t][1], 0);
/** Lo que cuesta pasar a esa casa: la diferencia con la que hay. */
export const precioCasa = (de, a) => Math.max(0, (CASAS[a].precio ?? 0) - Math.round((CASAS[de].precio ?? 0) * .7));
