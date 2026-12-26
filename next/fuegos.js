// Fuegos artificiales y rayos de tormenta.
import { creaPuntos } from './humo.js';
const R = Math.random, TAU = Math.PI * 2;
export function creaFuegos(g, op) {
  const n = op.directo ? 90 : 240, C = [[1, .35, .25], [.45, .8, 1], [1, .85, .35], [.6, 1, .55]].map((c) => creaPuntos(g, n >> (op.directo ? 1 : 0), c, 1.7, 1)), subida = creaPuntos(g, 40, [1, .9, .6], .6, 1); let q = 0, L = [], cd = 0, X = 0, Z = 0, Y = 0, rayo = 14, luz = 0;
  const f = document.createElement('div'); f.style.cssText = 'position:fixed;inset:0;background:#dfe9ff;opacity:0;pointer-events:none;z-index:1'; f.setAttribute('aria-hidden', 'true'); document.body.append(f); const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  return {
    /** Lanza una tanda de s segundos alrededor de un punto. */
    lanza(x, z, s = 14) { X = x; Z = z; Y = g.hgt(x, z); q = s; cd = 0; }, get dura() { return q; }, rayo() { rayo = 0; },
    antes(dt) {
      for (const c of C) c.antes(dt, 1); subida.antes(dt, 1); if (!(dt > 0)) return;
      if (q > 0) { q -= dt; if ((cd -= dt) < 0) { cd = .35 + R() * .7; const a = R() * TAU, r = 12 + R() * 26; L.push({ x: X + Math.sin(a) * r, z: Z + Math.cos(a) * r, y: Y + 1, t: .9 + R() * .5, c: R() * 4 | 0 }); g.beep(700 + R() * 300, .3, 'sine', .02); } }
      for (const o of L) { o.t -= dt; o.y += 34 * dt; subida.echa(o.x, o.y, o.z, 0, -2, 0, .16); if (o.t < 0) { const k = op.directo ? 26 : 64; for (let i = 0; i < k; i++) { const a = R() * TAU, b = Math.acos(2 * R() - 1), v = 11 + R() * 3; C[o.c].echa(o.x, o.y, o.z, Math.sin(b) * Math.cos(a) * v * 1.4, Math.cos(b) * v * .8 - 1.5, Math.sin(b) * Math.sin(a) * v * 1.4, .5); } const d = Math.hypot(o.x - g.player.x, o.z - g.player.z); g.beep(70, .5, 'triangle', Math.min(.2, 6 / (d + 12))); } } L = L.filter((o) => o.t >= 0);
      // tormenta: un destello suave y, según lo lejos que caiga, el trueno
      if (g.S.rain && !g.S.inside && (rayo -= dt) < 0) { rayo = 16 + R() * 30; luz = 1; const l = .4 + R() * 2.6; setTimeout(() => { g.beep(48, 1.8, 'sawtooth', .1 / l + .03); g.beep(36, 2.4, 'triangle', .14); }, l * 900); }
      if (luz > 0) { luz = Math.max(0, luz - dt * 2.4); f.style.opacity = (quieto ? .08 : .34) * luz * luz; }
    },
  };
}
