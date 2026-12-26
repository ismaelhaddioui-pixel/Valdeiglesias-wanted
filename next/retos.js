// Tres retos al día, los mismos para todo el pueblo, y racha por días seguidos. Se apuntan solos: escuchan la experiencia que se va ganando.
import { dado } from './dado.js';
export const PAGA = 1200, PLENO = 4000;
/** [clave, texto, motivos de experiencia que cuentan, veces] repartidos en tres cajones: jugar, mundo y vida en el pueblo. */
export const CAJONES = [
  [['bat', 'Juega 2 partidas de Último en pie', ['último en pie'], 2], ['air', 'Echa una de airsoft', ['airsoft'], 1], ['der', 'Haz un duelo de derrapes', ['duelo de derrapes'], 1], ['caz', 'Sal de cacería', ['cacería'], 1], ['mon', 'Completa un todoterreno', ['todoterreno'], 1], ['gol', 'Da un golpe', ['el golpe'], 1], ['tir', 'Pasa 2 veces por el campo de tiro', ['tiro', 'oro en el campo de tiro'], 2]],
  [['vue', 'Vuela en ala delta 2 veces', ['vuelo'], 2], ['par', 'Haz una ruta de parkour', ['parkour'], 1], ['kil', 'Conduce 10 kilómetros', ['kilómetros'], 4], ['buc', 'Date un chapuzón en la piscina de casa', ['chapuzón'], 1], ['coh', 'Haz de hombre bala', ['cohete humano'], 1], ['ala', 'Vuela con el traje de alas', ['traje de alas'], 1], ['bol', 'Rueda ladera abajo en la bola', ['bola gigante'], 1], ['ska', 'Saca puntos con el monopatín', ['monopatín'], 1], ['ban', 'Limpia una zona de bandas', ['zona limpia', 'zona ganada'], 1]],
  [['tra', 'Haz 2 trabajillos', ['trabajillo', 'reparto'], 2], ['mis', 'Termina una misión', ['misión', '2 misiones', '3 misiones'], 1], ['est', 'Cambia de estilo', ['estilo'], 1], ['ref', 'Haz una reforma o compra un solar', ['reforma', 'solar', 'terreno'], 1], ['alq', 'Hazte con un coche', ['coche', 'coche nuevo'], 1]],
];
/** Dónde se cumple cada reto: un juego del móvil (con =) o un sitio del mapa. */
export const DONDE = { bat: '=batalla', air: '=airsoft', der: '=deriva', caz: '=caza', mon: '=monte', gol: '=golpe', tir: 'tiro', vue: 'iglesia', par: 'parkour', buc: 'mansion', coh: 'lanzadera', ala: 'ladera', bol: 'ladera', ska: 'skate', est: 'mansion', ref: 'solar_ferro', alq: 'mecanico' };
/** Día natural del jugador, en número. */
export const dia = (f = new Date()) => Math.floor(Date.UTC(f.getFullYear(), f.getMonth(), f.getDate()) / 864e5);
export const deHoy = (d) => { const a = dado(d * 7919 + 13); return CAJONES.map((c) => { const [k, t, si, v] = c[a() * c.length | 0]; return { k, t, si, v }; }); };
/** Lo guardado puede venir roto o de otro día: siempre sale algo válido. */
export function sana(q, d) { const n = (v, m) => Math.max(0, Math.min(m, Math.floor(+v) || 0)), r = { d, h: [0, 0, 0], racha: n(q?.racha, 9999), ult: n(q?.ult, 1e6) }; if (q?.d === d && Array.isArray(q.h)) r.h = [0, 1, 2].map((i) => n(q.h[i], 99)); if (r.ult < d - 1) r.racha = 0; return r; }
export function creaRetos(g, { prog }) {
  const est = () => { const d = dia(), n = prog.nx(); if (n.retos?.d !== d || !Array.isArray(n.retos.h)) n.retos = sana(n.retos, d); return n.retos; }; let dentro = false;
  function oye(por) {
    if (dentro || !por) return; const e = est(), L = deHoy(e.d); L.forEach((q, i) => {
      if (e.h[i] >= q.v || !q.si.includes(por)) return; e.h[i]++; if (e.h[i] < q.v) return void g.hint(`Reto del día: ${q.t} (${e.h[i]} de ${q.v})`, 2.6); const todo = L.every((r, j) => e.h[j] >= r.v); let paga = PAGA; if (todo) { e.racha++; e.ult = e.d; paga += PLENO + Math.min(7, e.racha) * 250; }
      g.S.money += paga; g.updMoney(); setTimeout(() => { g.banner(todo ? 'LOS TRES RETOS' : 'RETO DEL DÍA', `${q.t} · +${paga.toLocaleString('es-ES')} €${todo ? ` · racha de ${e.racha} ${e.racha > 1 ? 'días' : 'día'}` : ''}`, 4); g.uiSnd('success'); }, 4200); dentro = true; prog.da(80, 'reto del día'); dentro = false;
    });
  }
  prog.alDar = oye;
  return { oye, get hoy() { const e = est(); return { racha: e.racha, L: deHoy(e.d).map((q, i) => ({ ...q, h: Math.min(q.v, e.h[i]) })) }; } };
}
