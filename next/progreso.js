// Nivel del jugador: lo que haces da experiencia, y el nivel abre casas, terrenos y cosas que poner en ellos.
// Se guarda con la partida (S.nx), así que viaja con la cuenta como el dinero.

/** Experiencia que hace falta para llegar a un nivel: 0, 100, 300, 600, 1000… */
export const xpPara = (n) => 50 * (n - 1) * n;
export const nivelDe = (xp) => Math.max(1, Math.floor((1 + Math.sqrt(1 + Math.max(0, xp) / 12.5)) / 2 + 1e-9));
export const PREMIOS = { mision: 120, victoria: 140, podio: 70, llegada: 35, quedada: 40, compra: 100, coche: 80, taller: 30, cosecha: 25, amigos: 60 };
export const INICIO = 25000; // con lo que empieza cada jugador, una sola vez por partida
export const paga = (n) => 250 * n;

export function creaProgreso(g) {
  const E = document.createElement('div'); E.id = 'nxNi'; E.setAttribute('role', 'status'); E.innerHTML = '<b></b><i><u></u></i><span></span>'; document.body.append(E);
  const st = document.createElement('style'); st.textContent = `#nxNi{position:fixed;left:50%;top:max(14px,env(safe-area-inset-top));transform:translate(-50%,-70px);z-index:8;display:grid;grid-template-columns:auto 110px auto;align-items:center;gap:10px;color:#fff;font:700 17px/1 "Barlow Condensed","Arial Narrow",sans-serif;text-shadow:0 1px 3px #000;opacity:0;transition:transform .3s cubic-bezier(.2,.8,.3,1),opacity .3s;pointer-events:none;white-space:nowrap}#nxNi.on{opacity:1;transform:translate(-50%,0)}#nxNi i{height:6px;border-radius:3px;background:rgba(0,0,0,.5);overflow:hidden}#nxNi u{display:block;height:100%;background:#ffd23f;transform-origin:0 0;transition:transform .5s}@media (prefers-reduced-motion:reduce){#nxNi,#nxNi u{transition:none}}`; document.head.append(st);
  /** Lo que guarda Next en la partida. Siempre por aquí: la partida se puede cargar después de arrancar. */
  const nx = () => { const n = g.S.nx ??= {}; n.xp ??= 0; n.mis ??= 0; n.fincas ??= {}; n.movil ??= {}; return n; }; let quita = 0, mira = 0, km = 0, oye = null;
  function da(cuanto, por = '') {
    const n = nx(), a = nivelDe(n.xp); n.xp += Math.round(cuanto); const b = nivelDe(n.xp), de = xpPara(b);
    E.children[0].textContent = 'Nivel ' + b; E.querySelector('u').style.transform = `scaleX(${(n.xp - de) / (xpPara(b + 1) - de)})`; E.lastChild.textContent = `+${Math.round(cuanto)}${por ? ' · ' + por : ''}`; E.classList.add('on'); clearTimeout(quita); quita = setTimeout(() => E.classList.remove('on'), 3200);
    if (b > a) { let t = 0; for (let i = a + 1; i <= b; i++) t += paga(i); g.S.money += t; g.updMoney(); g.uiSnd('success'); g.banner('NIVEL ' + b, `+${t.toLocaleString('es-ES')} € · mira en el móvil qué se ha abierto`, 3.6); } g.save(); oye?.(por); return b;
  }
  return {
    set alDar(f) { oye = f; }, nx, da, get nivel() { return nivelDe(nx().xp); }, get resto() { const n = nx(), b = nivelDe(n.xp); return { xp: n.xp, falta: xpPara(b + 1) - n.xp, parte: (n.xp - xpPara(b)) / (xpPara(b + 1) - xpPara(b)) }; },
    antes(dt) {
      const c = g.player.car; if (c && dt) { km += Math.hypot(c.vx || 0, c.vz || 0) * dt; if (km > 2500) { km = 0; da(10, 'kilómetros'); } }
      if ((mira -= dt) > 0) return; mira = 2; if (!nx().inicio) { nx().inicio = 1; if (g.S.money < INICIO) { g.S.money = INICIO; g.updMoney(); g.banner('25.000 € EN LA CUENTA', 'Para un coche… o para uno barato y el mecánico', 4); } g.save(); } const n = nx(), h = Object.keys(g.S.done || {}).length; if (h > n.mis) { const k = h - n.mis; n.mis = h; da(PREMIOS.mision * k, k > 1 ? `${k} misiones` : 'misión'); }
      const m = Object.keys(g.S.cars || {}).length; if (m !== n.co) { const antes = n.co; n.co = m; if (antes !== undefined && m > antes) da(PREMIOS.coche, 'coche nuevo'); }
    },
  };
}
