import type { Input } from '../game/input';

/**
 * Mandos táctiles: joystick a la izquierda y botones a la derecha. La cámara se gira arrastrando
 * en el resto de la pantalla (lo hace la propia cámara de Babylon).
 */
export function touchControls(input: Input, root: HTMLElement = document.body): { setDriving(on: boolean): void; setCanEnter(on: boolean): void } {
  const css = document.createElement('style');
  css.textContent = `
  .tc-stick{position:fixed;left:calc(18px + env(safe-area-inset-left));bottom:calc(18px + env(safe-area-inset-bottom));width:132px;height:132px;border-radius:50%;
    background:rgba(0,0,0,.28);border:2px solid rgba(255,255,255,.35);touch-action:none;z-index:5}
  .tc-knob{position:absolute;left:41px;top:41px;width:50px;height:50px;border-radius:50%;background:rgba(255,255,255,.75);pointer-events:none}
  .tc-btns{position:fixed;right:calc(14px + env(safe-area-inset-right));bottom:calc(18px + env(safe-area-inset-bottom));display:grid;grid-template-columns:repeat(2,64px);gap:12px;z-index:5}
  .tc-btn{width:64px;height:64px;border-radius:50%;border:2px solid rgba(255,255,255,.5);background:rgba(0,0,0,.35);color:#fff;font:700 13px system-ui;touch-action:none;user-select:none;-webkit-user-select:none}
  .tc-btn.on{background:rgba(255,210,63,.85);color:#000}
  .tc-btn[hidden]{display:none}`;
  document.head.append(css);
  const stick = document.createElement('div'); stick.className = 'tc-stick';
  const knob = document.createElement('div'); knob.className = 'tc-knob'; stick.append(knob);
  const btns = document.createElement('div'); btns.className = 'tc-btns';
  const mk = (label: string, code: string, hold = true): HTMLButtonElement => {
    const b = document.createElement('button'); b.className = 'tc-btn'; b.textContent = label; b.dataset.code = code;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); input.press(code, true); b.classList.add('on'); if (!hold) setTimeout(() => { input.press(code, false); b.classList.remove('on'); }, 120); });
    const up = (): void => { if (hold) { input.press(code, false); b.classList.remove('on'); } };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    btns.append(b);
    return b;
  };
  const run = mk('Correr', 'ShiftLeft'), jump = mk('Saltar', 'Space'), enter = mk('Subir', 'KeyE', false), flip = mk('Girar', 'KeyR', false);
  enter.hidden = true; flip.hidden = true;
  root.append(stick, btns);

  let id = -1;
  const move = (e: PointerEvent): void => {
    const r = stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2);
    const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
    input.stick.x = Math.abs(dx) < 0.12 ? 0 : dx; input.stick.y = Math.abs(dy) < 0.12 ? 0 : -dy;
    knob.style.transform = `translate(${dx * 41}px, ${dy * 41}px)`;
  };
  stick.addEventListener('pointerdown', (e) => { e.preventDefault(); id = e.pointerId; stick.setPointerCapture(id); move(e); });
  stick.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
  const release = (e: PointerEvent): void => { if (e.pointerId !== id) return; id = -1; input.stick.x = input.stick.y = 0; knob.style.transform = ''; };
  stick.addEventListener('pointerup', release); stick.addEventListener('pointercancel', release);

  return {
    setDriving(on: boolean): void { run.hidden = on; jump.textContent = on ? 'Freno' : 'Saltar'; enter.textContent = on ? 'Bajar' : 'Subir'; flip.hidden = !on; },
    setCanEnter(on: boolean): void { enter.hidden = !on; },
  };
}
