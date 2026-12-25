// Escenas al descubrir los sitios del pueblo: la primera vez que se llega a pie, un par de planos y lo que se sabe del lugar.
// Datos: Comunidad de Madrid (patrimonio cultural) y Turismo de Madrid; ver docs/next.md.
const CLAVE = 'vw_next_sitios';
const SITIOS = [
  { id: 'castillo', r: 48, R: 52, h: 24, n: 'Castillo de la Coracera', t: ['Lo mandó levantar don Álvaro de Luna en el siglo quince. El hombre más poderoso de Castilla… hasta que dejó de serlo.', 'A don Álvaro le cortaron la cabeza. El castillo sigue aquí. Quédate con la moraleja.'] },
  { id: 'iglesia', r: 40, R: 46, h: 26, n: 'Iglesia de San Martín de Tours', t: ['A un lado de la Plaza Real, el santo que partió su capa para dársela a un pobre.', 'Tú, de momento, no has partido nada con nadie.'] },
  { id: 'toros', r: 42, R: 50, h: 24, n: 'Plaza de toros', t: ['En fiestas no cabe un alfiler. El resto del año, un buen sitio para que nadie te oiga.'] },
  { id: 'pantano', r: 60, R: 60, h: 20, n: 'Pantano de San Juan', t: ['La playa de los que no tienen playa. Pinos, agua y coches mal aparcados.', 'Si alguna vez hay que desaparecer unos días, es por aquí.'] },
  { id: 'monasterio', r: 45, R: 48, h: 22, n: 'Monasterio de Santa María la Real', t: ['Monjes del Císter en mitad del valle. Llevan más de ochocientos años de ventaja en esto de guardar secretos.'] },
];
export function creaEscenas(g, op) {
  let vistos = {}, quieto = 0, paso = 0, juega = 0; try { vistos = JSON.parse(localStorage.getItem(CLAVE) || '{}') || {}; } catch { /* sin guardado */ }
  function pon(s) {
    const p = g.POI[s.id]; if (!p) return false; const y = g.hgt(p.x, p.z), a = Math.atan2(g.player.x - p.x, g.player.z - p.z), c = { x: p.x, z: p.z, y: y + 3 };
    g.playCine(s.t.map((t, i) => g.orbitShot(c, s.R * (1 - i * .25), s.h * (1 - i * .3), a - .5 + i * 1.6, a + .35 + i * 1.6, 5.2, s.n, t)), () => g.banner(s.n.toUpperCase(), 'Lugar descubierto', 3)); return true;
  }
  return {
    pon: (id) => pon(SITIOS.find((s) => s.id === id)), get vistos() { return Object.keys(vistos).length; },
    antes(dt) {
      juega += dt; if (!op.escenas || juega < 25 || (paso += dt) < .5) return; paso = 0; const p = g.player; if (p.car || p.ocupado || g.S.inside || g.S.mission || g.S.wanted > 0 || g.S.over > 0 || g.uiOpen()) { quieto = 0; return; }
      const s = SITIOS.find((q) => !vistos[q.id] && g.POI[q.id] && Math.hypot(g.POI[q.id].x - p.x, g.POI[q.id].z - p.z) < q.r); quieto = s ? quieto + .5 : 0; if (quieto < 2) return; quieto = 0; vistos[s.id] = 1; try { localStorage.setItem(CLAVE, JSON.stringify(vistos)); } catch { /* modo privado */ } pon(s);
    },
  };
}
