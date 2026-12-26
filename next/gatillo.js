// Dejar apretado para disparar (armas automáticas) y, en el móvil, apuntar arrastrando el mismo botón con el que disparas.
export const automatica = (W) => !!W?.gun && W.cd <= .15;
export function creaGatillo(g, { grupo }) {
  const p = g.player, b = document.getElementById('bPunch'), C = document.querySelector('canvas'); let on = false, d = null; const suelta = () => { on = false; d = null; };
  b?.addEventListener('pointerdown', (e) => { on = true; d = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { b.setPointerCapture(e.pointerId); } catch { /* el dedo ya no está */ } });
  b?.addEventListener('pointermove', (e) => { if (!d || e.pointerId !== d.id) return; const c = g.camS, q = window.__next?.vista?.sens ?? 1, dx = (e.clientX - d.x) * q, dy = (e.clientY - d.y) * q; d.x = e.clientX; d.y = e.clientY; c.yaw = Math.atan2(Math.sin(c.yaw - dx * .006), Math.cos(c.yaw - dx * .006)); c.pitch = Math.max(-.15, Math.min(1.1, c.pitch + dy * .0048)); c.lastLook = performance.now(); });
  for (const k of ['pointerup', 'pointercancel']) b?.addEventListener(k, suelta); addEventListener('blur', suelta);
  addEventListener('mousedown', (e) => { if (e.button === 0 && document.pointerLockElement && document.pointerLockElement === C) on = true; }); addEventListener('mouseup', (e) => { if (e.button === 0) suelta(); });
  addEventListener('keydown', (e) => { if (e.code === 'Space' && !p.car && !/INPUT|TEXTAREA/.test(e.target?.tagName)) on = true; }); addEventListener('keyup', (e) => { if (e.code === 'Space') suelta(); });
  return { get on() { return on; }, antes(dt) { if (on && dt > 0 && !g.uiOpen() && !g.cine && !p.car?.isTruck && p.punchCd <= 0 && (grupo.auto || !grupo.mira && automatica(g.WEAP[g.S.eq]))) g.playerPunch(); } };
}
