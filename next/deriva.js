// Derrapes con premio: cuanto más cruzado, más rápido y más seguido, más puntos. Y chispas cuando se arrastra chapa.
import { creaPuntos } from './humo.js';
/** Puntos por segundo según ángulo (rad), velocidad (m/s) y firme. */
export const puntosDe = (ang, v, que) => ang < .2 || v < 6 ? 0 : Math.min(1.1, ang) * v * 9 * ({ pista: 1.25, monte: .8 }[que] ?? 1);
export const multi = (t) => Math.min(5, 1 + Math.floor(t / 2.2));
export function creaDeriva(g, op, campo, prog) {
  const H = document.createElement('div'), S = g.S, chispa = creaPuntos(g, op.directo ? 40 : 90, [1, .72, .3], .5, 1), humo = creaPuntos(g, op.directo ? 40 : 110, [.86, .86, .85], 1.7, .4); H.id = 'nxDe'; H.setAttribute('role', 'status'); H.innerHTML = '<b></b><span></span>'; const st = document.createElement('style'); st.textContent = '#nxDe{position:fixed;left:50%;top:21%;transform:translateX(-50%) scale(.9);z-index:7;text-align:center;color:#fff;font:700 18px/1 "Barlow Condensed","Arial Narrow",sans-serif;text-shadow:0 2px 6px #000;opacity:0;transition:opacity .2s,transform .2s;pointer-events:none;white-space:nowrap}#nxDe.on{opacity:1;transform:translateX(-50%)}#nxDe b{display:block;font-size:clamp(30px,6vw,50px);font-style:italic;color:#ffd23f}@media (prefers-reduced-motion:reduce){#nxDe{transition:none}}'; document.head.append(st); document.body.append(H);
  let D = null, suelta = 0, hp = null, vA = 0;
  const api = { oye: null, get D() { return D; } }, cierra = (bien) => { const n = Math.round(D.p * multi(D.t)); D = null; if (bien && n >= 150) api.oye?.(n); if (n < 150) { H.className = ''; return; } if (!bien) { H.lastChild.textContent = 'Perdido por el golpe'; H.firstChild.textContent = '0'; } else { const e = Math.min(400, Math.round(n / 25)); S.money += e; g.updMoney(); prog.da(Math.min(40, n / 60), 'derrape'); const x = prog.nx(); const r = n > (x.deriva || 0); if (r) x.deriva = n; H.firstChild.textContent = n.toLocaleString('es-ES'); H.lastChild.textContent = (r ? '¡Récord! ' : '') + `+${e} €`; } setTimeout(() => { if (!D) H.className = ''; }, 1500); };
  api.antes = (dt) => {
      chispa.antes(dt, 1); humo.antes(dt, 1); if (!(dt > 0)) return; const c = g.player.car; if (!c || c.aire || c.agua || c.tren || c.bike || g.cine || S.inside) { if (D) cierra(true); hp = null; return; }
      const v = Math.hypot(c.vx, c.vz), fw = c.vx * Math.sin(c.yaw) + c.vz * Math.cos(c.yaw), ang = v > 3 && fw > 0 ? Math.acos(Math.min(1, fw / v)) : 0, q = campo.suelo.que, p = puntosDe(ang, v, q), golpe = vA - v > 7 || (hp !== null && c.hp < hp - 4); hp = c.hp; vA = v;
      if (golpe) for (let i = 0; i < 16; i++) chispa.echa(c.x + (Math.random() - .5) * 2, g.hgt(c.x, c.z) + .5, c.z + (Math.random() - .5) * 2, (Math.random() - .5) * 9, 2 + Math.random() * 3, (Math.random() - .5) * 9, .07);
      if (D && golpe) return cierra(false); if (p > 0) { D ??= { p: 0, t: 0 }; D.p += p * dt; D.t += dt; suelta = 0; if (q === 'asfalto' && Math.random() < dt * (op.directo ? 14 : 34)) { const s = Math.random() < .5 ? -.7 : .7, X = c.x - Math.sin(c.yaw) * 1.4 + Math.cos(c.yaw) * s, Z = c.z - Math.cos(c.yaw) * 1.4 - Math.sin(c.yaw) * s; humo.echa(X, g.hgt(X, Z) + .35, Z, c.vx * .15, .5, c.vz * .15, .45); } } else if (D && (suelta += dt) > .9) return cierra(true);
      if (D && D.p * multi(D.t) > 120) { H.className = 'on'; H.firstChild.textContent = Math.round(D.p * multi(D.t)).toLocaleString('es-ES'); H.lastChild.textContent = `Derrape ×${multi(D.t)}`; }
  };
  return api;
}
