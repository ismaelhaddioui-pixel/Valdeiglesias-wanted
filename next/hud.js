// Interfaz discreta, como en los GTA de consola: iconos translúcidos en vez de cajas negras con texto, y los datos solo cuando
// cambian. No toca la lógica del juego: lee el texto que ya pone cada botón y elige el dibujo. El texto sigue ahí para lectores de pantalla.
const D = {
  coche: '<path d="M5 16v2m14-2v2M3 16v-4l2-5a2 2 0 0 1 2-1h10a2 2 0 0 1 2 1l2 5v4zM3 12h18M6.5 14h1m9 0h1"/>', sale: '<path d="M13 4H6v16h7M10 12h11m-4-4 4 4-4 4"/>', puerta: '<path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17M3 21h18M15 12v1"/>',
  corre: '<circle cx="14.5" cy="4" r="1.7"/><path d="m6 9 4-2 4 1 2 4 3 1M14 8l-3 6 4 3v5M11 14l-2 3H4"/>', salta: '<path d="m6 12 6-6 6 6M6 19l6-6 6 6"/>', mano: '<circle cx="12" cy="12" r="5.5"/><path d="M4.2 5.5a10 10 0 0 0 0 13M19.8 5.5a10 10 0 0 1 0 13M10.5 15V9h2a1.8 1.8 0 0 1 0 3.6h-2"/>',
  claxon: '<path d="M4 10v4h4l8 4V6l-8 4zM19.500 9a4 4 0 0 1 0 6"/>', habla: '<path d="M4 5h16v11h-9l-5 4v-4H4zM8 9.500h8M8 12.500h5"/>', usa: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.500" fill="#000"/>', nitro: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-5 1-9z"/>',
  skate: '<path d="M3 8c1 3 2 4 4 4h10c2 0 3-1 4-4"/><circle cx="8" cy="15.500" r="1.800"/><circle cx="16" cy="15.500" r="1.800"/>',
  gas: '<path d="M8 3h8l1 15a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2zM9.500 8h5M9.300 12h5.400M9 16h6"/>', freno: '<path d="M4 7h16v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM9 7v10M15 7v10M12 17v4"/>',
};
const DE = { ENTRAR: 'puerta', COCHE: 'coche', SALIR: 'sale', CORRER: 'corre', SALTAR: 'salta', 'FRENOMANO': 'mano', 'FRENO MANO': 'mano', CLAXON: 'claxon', RADIO: 'music', PEGAR: 'hand-fist', GOLPEAR: 'hand-fist', DISPARAR: 'crosshair', 'TÁSER': 'zap', HABLAR: 'habla', USAR: 'usa', NITRO: 'nitro', SKATE: 'skate' };
const PEDAL = { bGas: 'gas', bBrk: 'freno' };
/** Dibujo que corresponde a lo que dice un botón. */
export const dibujo = (texto) => DE[texto.trim().replace(/\s+/g, ' ').toUpperCase()] ?? 'usa';

export function creaHud(g) {
  const $ = (id) => document.getElementById(id), B = document.body, urls = {}, visto = {}, hasta = {}; let t = 0, cocheEn = 0, raton = 0;
  const url = (k) => urls[k] ??= 'url("data:image/svg+xml,' + encodeURIComponent((D[k] ? '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + D[k] + '</svg>' : window.ico(k).match(/<svg class="lucide[\s\S]*?<\/svg>/)[0].replaceAll('currentColor', '#000'))).replace(/'/g, '%27') + '")';
  const pinta = (e, k) => { if (e && e.dataset.nxi !== k) { e.dataset.nxi = k; e.style.setProperty('--i', url(k)); e.classList.add('nxi'); } };
  B.classList.add('nxh'); for (const k in PEDAL) pinta($(k), PEDAL[k]); const rw = $('radarw'), hp = $('hp'); if (rw && hp) { const caja = document.createElement('div'); caja.id = 'nxV'; rw.append(caja); caja.append(hp); const h = $('hun48'); if (h) caja.append(h); }
  addEventListener('mousemove', () => { if (!document.pointerLockElement) raton = performance.now(); }, { passive: true });
  /** Enseña un dato unos segundos cuando cambia de valor. */
  const cambia = (id, valor, seg, siempre) => { const n = performance.now(); if (visto[id] !== valor) { if (visto[id] !== undefined || seg > 7) hasta[id] = n + seg * 1000; visto[id] = valor; } B.classList.toggle('ve-' + id, !!siempre || n < (hasta[id] ?? 0)); };
  return {
    antes(dt) {
      if ((t -= dt || .016) > 0) return; t = .15; const S = g.S, pc = g.player.car, n = performance.now();
      const a = $('bAct'); if (a) { const x = a.textContent.trim().toUpperCase(); if (x === 'COCHE') cocheEn = n; const k = x === 'ENTRAR' && n - cocheEn < 600 ? 'coche' : dibujo(x); pinta(a, k); const fuera = a.classList.contains('dim'), rot = k === 'usa' && !fuera; if (a.classList.contains('rot') !== rot) a.classList.toggle('rot', rot); }
      for (const id of ['bPunch', 'bRun', 'bJump', 'bHand', 'bHorn', 'bRadio', 'bNitro', 'bSkate']) { const e = $(id); if (e) pinta(e, dibujo(e.textContent)); } pinta($('bCar'), 'coche'); pinta($('bWeap'), g.WEAP?.[S.eq]?.ic ?? 'hand-fist');
      cambia('dinero', S.money, 6); cambia('calle', $('street')?.textContent ?? '', 5); cambia('fama', S.gang | 0, 6); cambia('arma', S.eq + '|' + (S.ammo ?? 0), 6, S.eq !== 'puno'); cambia('mision', $('mis')?.querySelector('.t,.st')?.textContent ?? '', 9);
      B.classList.toggle('busca', S.wanted > 0); B.classList.toggle('floja', (pc ? pc.hp : S.hp) < 35); B.classList.toggle('hambre', (S.hunger ?? 100) < 25); B.classList.toggle('raton', n - raton < 3500);
      const f = $('fuel36'); if (f) B.classList.toggle('reserva', (pc?.fuel ?? 100) < 15);
    },
  };
}
