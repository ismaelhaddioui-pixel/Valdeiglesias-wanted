// Valdeiglesias Next: se engancha al momento de pintar del juego. game.js no se toca ni se copia.
import { creaImagen } from './imagen.js';
import { creaLuces } from './luces.js';
import { creaCoches } from './coches.js';
import { creaCuerpos } from './cuerpos.js';
import { creaGente } from './gente.js';
import { creaPueblo } from './pueblo.js';
import { creaCielo } from './cielo.js';
import { creaHierba } from './hierba.js';
import { creaPanel, opciones } from './panel.js';

const g = window.__game;
if (!g?.renderer) console.error('Next: el juego no ha arrancado');
else {
  const op = opciones(document.body.classList.contains('touch')), luces = creaLuces(g), img = creaImagen(g, op, luces), coches = creaCoches(g, op), cuerpos = creaCuerpos(g, op), gente = creaGente(g, op), pueblo = creaPueblo(g, op), cielo = creaCielo(g, op), hierba = creaHierba(g, op);
  const aviso = document.getElementById('hint'); let quita = 0;
  const avisa = (t) => { aviso.textContent = t; aviso.style.opacity = 1; clearTimeout(quita); quita = setTimeout(() => { aviso.style.opacity = 0; }, 2600); };
  const panel = creaPanel(g, op, avisa), r = g.renderer, pos = new THREE.Vector3(), giro = new THREE.Quaternion();
  let ult = performance.now(), roto = false, lento = 0;
  const parado = () => !!document.querySelector('#ovMap.on,#ovPause.on') || document.hidden;

  r.render = (scene, cam) => {
    // solo la vista principal del jugador: ni fotos del cielo, ni el directo del móvil, ni minijuegos
    if (roto || scene !== g.scene || r.getRenderTarget() || cam.near !== .3 || r.getScissorTest()) return img.pinta(scene, cam);
    const t = performance.now(), ms = t - ult, dt = parado() ? 0 : Math.min(.05, ms / 1000); ult = t;
    const jugando = document.getElementById('start').style.display === 'none';
    if (!jugando) { if (luces.busca()) pueblo.antes(); return img.pinta(scene, cam); } // detrás de la portada no se gasta
    try {
      pos.copy(cam.position); giro.copy(cam.quaternion);
      pueblo.antes(); gente.antes(dt, cam); luces.actualiza(dt, cam); coches.antes(dt, cam); cuerpos.antes(dt, cam); cielo.antes(dt, luces.noche); hierba.antes(dt, cam);
      const e = g.player.car && coches.est.get(g.player.car);
      if (op.camara && e && !g.cine) { cam.rotateZ(e.r.x * .22); cam.rotateX(-e.p.x * .16); cam.position.y += e.h.x * .5; }
      img.dibuja(scene, cam, dt);
    } catch (e) { roto = true; r.setRenderTarget(null); r.autoClear = true; console.error('Next se ha desactivado: ' + (e?.stack || e)); img.pinta(scene, cam); }
    finally { coches.despues(); cielo.despues(); if (roto) hierba.apaga(); cam.position.copy(pos); cam.quaternion.copy(giro); }
    // si el equipo no puede, baja un escalón y lo dice
    if (ms < 250 && dt) lento = ms > 34 ? lento + ms : Math.max(0, lento - ms * 2);
    if (lento > 9000 && op.nivel !== 'bajo' && !/calidad=/.test(location.search)) { lento = 0; const n = op.nivel === 'alto' ? 'medio' : 'bajo'; panel.nivel(n); avisa('Va justo: Next pasa a calidad ' + n + ' (tecla O para cambiarla)'); }
  };
  window.__next = { op, img, luces, coches, cuerpos, gente, pueblo, cielo, hierba, panel, get roto() { return roto; } };
}
