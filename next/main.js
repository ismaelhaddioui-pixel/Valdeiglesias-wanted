// Valdeiglesias Next: se engancha al momento de pintar del juego. game.js no se toca ni se copia.
import { creaImagen } from './imagen.js';
import { creaLuces } from './luces.js';
import { creaCoches } from './coches.js';
import { creaFlota } from './flota.js';
import { creaTaller } from './taller.js';
import { creaPelea } from './pelea.js';
import { creaCharla } from './charla.js';
import { creaCarreras } from './carreras.js';
import { creaEscenas } from './escenas.js';
import { creaCuerpos } from './cuerpos.js';
import { creaGente } from './gente.js';
import { creaPueblo } from './pueblo.js';
import { creaCielo } from './cielo.js';
import { creaHierba } from './hierba.js';
import { creaCalle } from './calle.js';
import { creaTejados } from './tejados.js';
import { creaDetalle } from './detalle.js';
import { creaTijera } from './tijera.js';
import { creaRitmo, ESCALAS } from './ritmo.js';
import { creaPanel, opciones } from './panel.js';

const g = window.__game;
if (!g?.renderer) console.error('Next: el juego no ha arrancado');
else {
  const tactil = document.body.classList.contains('touch'), op = opciones(tactil), luces = creaLuces(g), img = creaImagen(g, op, luces), coches = creaCoches(g, op), flota = creaFlota(g, op), taller = creaTaller(g, op, flota), pelea = creaPelea(g, op), charla = creaCharla(g, op, pelea), carreras = creaCarreras(g, op, flota), escenas = creaEscenas(g, op), cuerpos = creaCuerpos(g, op), gente = creaGente(g, op, img), pueblo = creaPueblo(g, op), cielo = creaCielo(g, op), hierba = creaHierba(g, op), calle = creaCalle(g, op), tijera = creaTijera(g, op), tejados = creaTejados(g, op, pueblo), detalle = creaDetalle(g, op, tejados);
  const aviso = document.getElementById('hint'); let quita = 0;
  const avisa = (t) => { aviso.textContent = t; aviso.style.opacity = 1; clearTimeout(quita); quita = setTimeout(() => { aviso.style.opacity = 0; }, 2600); };
  const panel = creaPanel(g, op, avisa), r = g.renderer, pos = new THREE.Vector3(), giro = new THREE.Quaternion();
  let ult = performance.now(), roto = false, lento = 0;
  const parado = () => !!document.querySelector('#ovMap.on,#ovPause.on') || document.hidden;

  // en el móvil la resolución la lleva Next (el ajuste del juego no pasa de 1 y se ve dentado)
  const ritmo = creaRitmo(2, ESCALAS.filter((e) => e <= devicePixelRatio).length - 1), ponPR = r.setPixelRatio.bind(r), escala = () => Math.min(devicePixelRatio, ESCALAS[ritmo.i]);
  if (tactil) { r.setPixelRatio = () => ponPR(escala()); ponPR(escala()); }
  // el teléfono de la portada no pinta nada: se aprovecha para compilar y subir texturas sin prisa
  let caliente = 0, cola = null;
  function calienta(cam) {
    if (!caliente && ((pueblo.listo && tejados.prepara(12) && detalle.prepara(12)) || performance.now() > 25000)) { caliente = 1; tijera.empieza(); img.calienta(g.scene, cam).catch(() => {}); const v = new Set(); g.scene.traverse((o) => { for (const m of [].concat(o.material || [])) for (const k in m) if (m[k]?.isTexture && m[k].image?.width) v.add(m[k]); }); for (const x of Object.values(pueblo.u)) if (x.value?.isTexture) v.add(x.value); cola = [...v]; }
    if (cola?.length) r.initTexture(cola.pop());
  }

  r.render = (scene, cam) => {
    // solo la vista principal del jugador: ni fotos del cielo, ni el directo del móvil, ni minijuegos
    if (roto || scene !== g.scene || r.getRenderTarget() || cam.near !== .3 || r.getScissorTest()) return img.pinta(scene, cam);
    const t = performance.now(), ms = t - ult, dt = parado() ? 0 : Math.min(.05, ms / 1000); ult = t;
    const jugando = document.getElementById('start').style.display === 'none';
    if (!jugando) { if (luces.busca()) { pueblo.antes(); calienta(cam); } return; } // la portada tapa el juego: no se pinta detrás
    const fov = cam.fov;
    try {
      pos.copy(cam.position); giro.copy(cam.quaternion);
      carreras.antes(dt); pelea.antes(dt); charla.antes(dt); escenas.antes(dt); pueblo.antes(); gente.antes(dt, cam); luces.actualiza(dt, cam); flota.antes(dt, cam, luces.noche, coches); coches.antes(dt, cam); taller.antes(dt, luces); cuerpos.antes(dt, cam); cielo.antes(dt, luces.noche); hierba.antes(dt, cam); calle.antes(dt, cam, luces.noche); if (!tijera.n.trozos) tijera.empieza(); tijera.antes(cam); tejados.antes(cam); detalle.antes(cam, luces.noche);
      const e = g.player.car && coches.est.get(g.player.car);
      if (op.camara && e && !g.cine) { cam.rotateZ(e.r.x * .22); cam.rotateX(-e.p.x * .16); cam.position.y += e.h.x * .5; }
      if (taller.on) taller.camara(cam); else if (pelea.on && !g.cine) pelea.camara(cam, dt); else if (charla.con && !g.cine) charla.camara(cam, dt); else if (taller.chorro > .02) { cam.fov = fov + taller.chorro * 11; cam.updateProjectionMatrix(); } // el nitro estira la vista
      img.dibuja(scene, cam, dt);
    } catch (e) { roto = true; r.setRenderTarget(null); r.autoClear = true; console.error('Next se ha desactivado: ' + (e?.stack || e)); img.pinta(scene, cam); }
    finally { coches.despues(); cielo.despues(); calle.despues(); tijera.despues(); tejados.despues(); detalle.despues(); if (roto) hierba.apaga(); cam.position.copy(pos); cam.quaternion.copy(giro); if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }
    // si el equipo no puede, baja un escalón y lo dice
    if (tactil && op.nivel === 'bajo') { if (dt && ritmo.mide(ms)) { op.msaa = ritmo.i ? 2 : 0; ponPR(escala()); } return; }
    if (ms < 250 && dt) lento = ms > 34 ? lento + ms : Math.max(0, lento - ms * 2);
    if (lento > 9000 && op.nivel !== 'bajo' && !/calidad=/.test(location.search)) { lento = 0; const n = op.nivel === 'alto' ? 'medio' : 'bajo'; panel.nivel(n); avisa('Va justo: Next pasa a calidad ' + n + (tactil ? '' : ' (tecla O para cambiarla)')); }
  };
  if (window.self !== window.top) document.body.classList.add('marco'); // incrustado en otra página: sin cuenta ni nube
  window.__next = { op, img, luces, coches, flota, taller, pelea, charla, carreras, escenas, cuerpos, gente, pueblo, cielo, hierba, calle, tijera, tejados, detalle, ritmo, panel, get roto() { return roto; }, modal: () => taller.on || pelea.on };
}
