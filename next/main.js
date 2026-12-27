// Valdeiglesias Next: se engancha al momento de pintar del juego. game.js no se toca ni se copia.
import { conduce } from './fisica.js';
import { creaImagen } from './imagen.js';
import { creaLuces } from './luces.js';
import { creaCoches } from './coches.js';
import { creaFlota } from './flota.js';
import { creaRobo } from './robo.js';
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
import { creaCalle, despeja } from './calle.js';
import { creaTejados } from './tejados.js';
import { creaDetalle } from './detalle.js';
import { creaTijera } from './tijera.js';
import { creaSonido } from './sonido.js';
import { creaHud } from './hud.js';
import { creaVida } from './vida.js';
import { preparaSuelo } from './suelo.js';
import { creaPoda } from './poda.js';
import { creaBosque } from './bosque.js';
import { creaCampo } from './campo.js';
import { creaComarca } from './comarca.js';
import { creaLanchas } from './lancha.js';
import { creaArsenal } from './arsenal.js';
import { creaAereo } from './aereo.js';
import { creaObrador } from './sitio.js';
import { creaSitios } from './sitios.js';
import { creaSitios2 } from './sitios2.js';
import { creaEscalada } from './escalada.js';
import { creaNeones } from './neones.js';
import { creaSalto } from './salto.js';
import { creaCumbres } from './cumbres.js';
import { creaTren } from './tren.js';
import { creaIncendio } from './incendio.js';
import { creaGuion } from './guion.js';
import { creaAlemania } from './alemania.js';
import { creaCronica } from './cronica.js';
import { NOMBRES } from './nombres.js';
import { creaTrucos } from './trucos.js';
import { creaJinete } from './jinete.js';
import { creaLugares } from './lugares.js';
import { creaVisibles } from './visibles.js';
import { creaRitmo, ESCALAS, VISTAS } from './ritmo.js';
import { creaProgreso } from './progreso.js';
import { creaFinca } from './finca.js';
import { creaEditor } from './editor.js';
import { creaSalas, nombreSitio } from './salas.js';
import { creaMovil } from './movil.js';
import { creaValle } from './valle.js';
import { creaMuertos } from './muertos.js';
import { creaBuceo } from './buceo.js';
import { creaReactor } from './reactor.js';
import { creaFuegos } from './fuegos.js';
import { creaDeriva } from './deriva.js';
import { creaMecanico } from './mecanico.js';
import { creaAccion } from './accion.js';
import { creaRadio } from './radio.js';
import { creaCasa } from './casa.js';
import { creaRopa } from './ropa.js';
import { creaGuia } from './guia.js';
import { creaPanel, opciones } from './panel.js';
import { creaAltura } from './altura.js';
import { creaTiro } from './tiro.js';
import { creaCohete } from './cohete.js';
import { creaMandos } from './mandos.js';
import { creaLadera } from './ladera.js';
import { creaSkate } from './skate.js';
import { creaAjenos } from './ajenos.js';
import { creaRetratos } from './retratos.js';
import { creaPersonaje } from './personaje.js';
import { creaPunteria } from './punteria.js';
import { creaAirsoft } from './airsoft.js';
import { creaBatalla } from './batalla.js';
import { creaGatillo } from './gatillo.js';
import { alza, creaVista } from './vista.js';
import { creaPorte } from './porte.js';
import { creaSolidos } from './solidos.js';
import { creaGestos } from './gestos.js';
import { creaNoche } from './noche.js';
import { creaRetos } from './retos.js';
import { creaCaza } from './caza.js';
import { creaGrupo } from './grupo.js';
import { creaVoz, sesion } from './voz.js';
import { creaPromotor } from './promotor.js';
import { creaMapa } from './mapa.js';
import { creaBandas } from './bandas.js';
import { creaRatas } from './ratas.js';
import { creaTiempo, pontelo } from './tiempo.js';
import { creaDestino } from './destino.js';
import { creaEscuadron } from './escuadron.js';
import { creaClandestino } from './clandestino.js';
import { creaCosta } from './costa.js';
import { clase, compuerta, grafica } from './equipo.js';

await window.__esperaCom; // si el código llega antes que los datos, sin esto se quedaba con el mapa corto
const g = window.__game;
if (!g?.renderer) console.error('Next: el juego no ha arrancado');
else {
  const tactil = document.body.classList.contains('touch'), gpu = grafica(g.renderer.getContext()), equipo = clase(gpu, navigator.deviceMemory, tactil), op = opciones(tactil, equipo), luces = creaLuces(g), img = creaImagen(g, op, luces), coches = creaCoches(g, op), flota = creaFlota(g, op), robo = creaRobo(g, op, flota), taller = creaTaller(g, op, flota), pelea = creaPelea(g, op), charla = creaCharla(g, op, pelea), carreras = creaCarreras(g, op, flota), escenas = creaEscenas(g, op), cuerpos = creaCuerpos(g, op), gente = creaGente(g, op, img), pueblo = creaPueblo(g, op), comarca = creaComarca(g, op, pueblo.u), arsenal = creaArsenal(g, op), lanchas = creaLanchas(g, op, comarca, arsenal), aereo = creaAereo(g, op, comarca, arsenal), extra = {}, obrador = creaObrador(g, op, comarca), sitios = creaSitios(g, op, comarca, obrador, extra), _s2 = creaSitios2(g, op, comarca, obrador, sitios, extra), escalada = creaEscalada(g, op, aereo), tren = creaTren(g, op, comarca, obrador, sitios, extra), campo = creaCampo(g, op, pueblo), jinete = creaJinete(g), lugares = creaLugares(g, op, campo), cielo = creaCielo(g, op), hierba = creaHierba(g, op), calle = creaCalle(g, op), tijera = creaTijera(g, op), tejados = creaTejados(g, op, pueblo), detalle = creaDetalle(g, op, tejados), solidos = creaSolidos(g, op, { detalle, coches }), poda = creaPoda(g, op), visibles = creaVisibles(g, op), bosque = creaBosque(g, op), sonido = creaSonido(g, op), vida = creaVida(g, op, detalle, sonido), hud = creaHud(g), prog = creaProgreso(g), finca = creaFinca(g, op, prog, taller, lugares), editor = creaEditor(g, op, prog, finca), salas = creaSalas(g, op, prog, flota, carreras, lugares), incendio = creaIncendio(g, op, comarca, aereo, extra), _n = extra.N = NOMBRES, guion = creaGuion(g, op, { arsenal, extra }), alemania = creaAlemania(g, op, { flota, guion, extra }), cronica = creaCronica(g, op, { comarca, lanchas, aereo, arsenal, tren, extra, sitios, escalada, incendio, alemania, guion, flota, prog, obrador }), valle = creaValle(g, op, comarca, obrador, prog, guion), muertos = creaMuertos(g, op, valle, prog, arsenal), buceo = creaBuceo(g, op, comarca, obrador, prog, extra), reactor = creaReactor(g, op, obrador, sitios, extra, incendio), deriva = creaDeriva(g, op, campo, prog), mecanico = creaMecanico(g, op, obrador), fuegos = creaFuegos(g, op), _t = valle.todas = () => fuegos.lanza(g.player.x, g.player.z, 18), escuadron = creaEscuadron(g, op, aereo, arsenal), altura = creaAltura(g, op, { obrador, aereo, extra, prog }), punteria = creaPunteria(g), airsoft = creaAirsoft(g, op, { obrador, arsenal, punteria }), batalla = creaBatalla(g, op, { arsenal, punteria }), caza = creaCaza(g, op, { obrador, arsenal, prog, punteria, comarca }), grupo = creaGrupo(g, op, { salas, airsoft, batalla, caza, deriva, arsenal, guion, prog, extra }), gatillo = creaGatillo(g, { grupo }), vista = creaVista(g, op, { arsenal, prog, choca: batalla.choca, tapa: batalla.tapa, gatillo, gente }), porte = creaPorte(g, op, { arsenal, gente, vista, alza }), gestos = creaGestos(g, op, { salas }), retos = creaRetos(g, { prog }), noche = creaNoche(g, op, { salas, grupo, prog, gestos, fuegos: { lanza: (...a) => fuegos.lanza(...a) } }), voz = creaVoz(g, op, salas), promotor = creaPromotor(g, op, { obrador, incendio, prog, extra }), cohete = creaCohete(g, op, { obrador, aereo, prog, extra }), mandos = creaMandos(g), ladera = creaLadera(g, op, { comarca, obrador, aereo, prog, mandos }), salto = aereo.salto = creaSalto(g, op, { aereo, altura, ladera, prog, mandos }), cumbres = creaCumbres(g, op, { obrador, escalada, salto, prog }), neones = creaNeones(g, op, { obrador }), skate = creaSkate(g, op, { obrador, prog, mandos, cohete, ladera }), retratos = creaRetratos(g, op, { gente, extra }), personaje = creaPersonaje(g, op, { gente, prog, retratos }), tiro = creaTiro(g, op, { obrador, arsenal, prog, extra }), bandas = creaBandas(g, op, { arsenal, prog, extra }), ratas = creaRatas(g, op, { obrador, arsenal, prog, extra, guion }), tiempo = (pontelo(g), creaTiempo(g, op, { prog, incendio, extra })), clandestino = creaClandestino(g, op, { taller, coches }), costa = creaCosta(g, op, { comarca, obrador, deriva, taller, guion, extra, prog }), trucos = creaTrucos(g, { escuadron, aereo, lanchas, comarca, extra, incendio, muertos, reactor, fuegos }), movil = creaMovil(g, op, { prog, finca, editor, salas, carreras, lugares, flota, taller }), accion = creaAccion(g, op, { arsenal, sonido, prog }), radio = creaRadio(g, op), ropa = creaRopa(g, op, { prog, gente }), casa = creaCasa(g, op, { prog, flota, taller, obrador, sitios, extra, sonido, ropa }), guia = creaGuia(g, op, { guion, cronica, incendio, prog, extra }), destino = creaDestino(g, op, { guia });
  finca.usaEditor(editor); comarca.monte?.usa(bosque); hierba.tapa = (x, z) => finca.tapa(x, z) || cumbres.tapa(x, z) || (Math.abs(x + 338) < 21 && Math.abs(z + 338) < 14); const ajenos = creaAjenos(g, { salas, ladera, skate }); finca.alCambiar(hierba.limpia); carreras.llama(nombreSitio);
  const aviso = document.getElementById('hint'); let quita = 0;
  const avisa = (t) => { aviso.textContent = t; aviso.style.opacity = 1; clearTimeout(quita); quita = setTimeout(() => { aviso.style.opacity = 0; }, 2600); };
  sesion(false);
  const panel = creaPanel(g, op, avisa), r = g.renderer, pos = new THREE.Vector3(), giro = new THREE.Quaternion();
  let ult = performance.now(), roto = false, lento = 0;
  const mapa = document.getElementById('ovMap'), pausa = document.getElementById('ovPause'), portada = document.getElementById('start'), parado = () => mapa?.classList.contains('on') || pausa?.classList.contains('on') || document.hidden;

  // la resolución la lleva Next en todos los equipos (el ajuste del juego solo mira cada 3 s y no pasa de 1 en el móvil)
  const topeR = () => Math.max(0, ESCALAS.filter((e) => e <= Math.max(1, devicePixelRatio)).length - 1), CUADRO = () => op.directo ? 33.3 : 16.7, ritmo = creaRitmo(tactil ? 3 : 4, topeR(), CUADRO()), ponPR = r.setPixelRatio.bind(r), escala = () => Math.min(Math.max(1, devicePixelRatio), ESCALAS[ritmo.i]);
  r.setPixelRatio = () => ponPR(escala()); ponPR(escala());
  const puerta = compuerta(33.3); let directo = op.directo, fino = op.ultra;
  /** Tras cambiar de calidad: ritmo, sombras y materiales. */
  function aplica() {
    ritmo.reinicia(CUADRO()); op.vista = 1; ponPR(escala()); sombras(); sombraFina();
    if (directo === op.directo) { if (fino !== op.ultra) { fino = op.ultra; pueblo.rehace(); } return; } directo = op.directo; fino = op.ultra; pueblo.rehace(); flota.rehace(); g.scene.traverse((o) => { for (const m of [].concat(o.material || [])) m.needsUpdate = true; });
  }
  // el juego apaga las sombras en todos los móviles: en los potentes se encienden, y en los justos se quedan las manchas bajo cada cosa
  function sombras() { if (!tactil) return; const si = op.nivel === 'medio' || op.nivel === 'alto'; if (r.shadowMap.enabled === si) return; r.shadowMap.enabled = g.sun.castShadow = si; g.scene.traverse((o) => { for (const m of [].concat(o.material || [])) m.needsUpdate = true; }); }
  /** En Ultra, el mapa de sombras va al doble de detalle. */
  function sombraFina() { const q = tactil ? 1024 : op.ultra && r.capabilities.maxTextureSize >= 8192 ? 4096 : 2048, s = g.sun.shadow; if (s.mapSize.x === q) return; s.mapSize.set(q, q); s.map?.dispose(); s.map = null; r.shadowMap.needsUpdate = true; }
  sombraFina();
  let otraPR = false, sombra = 0, pend = false; // fotogramas desde la última vez que se repintó el mapa de sombras
  // el teléfono de la portada no pinta nada: se aprovecha para compilar y subir texturas sin prisa
  let caliente = 0, cola = null;
  function calienta(cam) {
    if (!caliente && ((pueblo.listo && campo.prepara() && tejados.prepara(12) && detalle.prepara(12)) || performance.now() > 25000)) { caliente = 1; bosque.empieza(); tijera.empieza(); img.calienta(g.scene, cam).catch(() => {}); const v = new Set(); g.scene.traverse((o) => { for (const m of [].concat(o.material || [])) for (const k in m) if (m[k]?.isTexture && m[k].image?.width) v.add(m[k]); }); for (const x of Object.values(pueblo.u)) if (x.value?.isTexture) v.add(x.value); cola = [...v]; }
    if (cola?.length) r.initTexture(cola.pop());
  }

  /** ¿Tiene su propia cámara lo que se está haciendo? */
  const otraVista = () => !!(cohete.on || ladera.on || salto.on || skate.on || promotor.on || noche.on || grupo.mira || tiro.on || taller.on || ropa.on || casa.on || editor.on || pelea.on || charla.con || buceo.D || valle.mirando || lugares.sentado || robo.fase);

  r.render = (scene, cam) => {
    if (!g.firme && !roto) preparaSuelo(g);
    // solo la vista principal del jugador: ni fotos del cielo, ni el directo del móvil, ni minijuegos
    if (roto || scene !== g.scene || r.getRenderTarget() || cam.near !== .3 || r.getScissorTest()) return img.pinta(scene, cam);
    if (otraPR && portada.style.display === 'none') { otraPR = false; ponPR(escala()); }
    const t = performance.now(), ms = t - ult, dt = parado() ? 0 : Math.min(.05, ms / 1000); ult = t;
    const jugando = portada.style.display === 'none';
    if (!jugando) { if (luces.busca()) { pueblo.antes(); calienta(cam); } return; } // la portada tapa el juego: no se pinta detrás
    sombras(); const fov = cam.fov;
    try {
      pos.copy(cam.position); giro.copy(cam.quaternion);
      carreras.antes(dt); pelea.antes(dt); charla.antes(dt); escenas.antes(dt); pueblo.antes(); vida.antes(dt, luces.noche); gente.antes(dt, cam); luces.actualiza(dt, cam); robo.antes(dt, cam); comarca.antes(dt); lanchas.antes(dt); aereo.antes(dt); obrador.antes(dt, luces.noche); sitios.antes(dt); escalada.antes(dt); tren.antes(dt); incendio.antes(dt); guion.antes(dt); alemania.antes(dt); cronica.antes(dt); valle.antes(dt); muertos.antes(dt); buceo.antes(dt); reactor.antes(dt); deriva.antes(dt); mecanico.antes(); fuegos.antes(dt); trucos.antes(dt); arsenal.antes(dt); campo.antes(dt, luces.noche); lugares.antes(dt, luces.noche); jinete.antes(dt); flota.antes(dt, cam, luces.noche, coches); coches.antes(dt, cam); solidos.antes(dt); taller.antes(dt, luces); if (taller.on) taller.camara(cam); /* antes de recortar: el plató está lejos */ cuerpos.antes(dt, cam); cielo.antes(dt, luces.noche); hierba.antes(dt, cam); calle.antes(dt, cam, luces.noche); if (!tijera.n.trozos) tijera.empieza(); if (!bosque.n) bosque.empieza(); bosque.antes(cam); tijera.antes(cam); tejados.antes(cam); detalle.antes(cam, luces.noche); poda.antes(dt, cam); sonido.antes(dt, cam, luces.noche, vida, taller); hud.antes(dt); prog.antes(dt); finca.antes(dt, luces.noche); salas.antes(dt); movil.antes(dt); accion.antes(dt); radio.antes(); ropa.antes(); casa.antes(dt, luces.noche); costa.antes(dt); altura.antes(dt); gatillo.antes(dt); vista.antes(dt, !otraVista()); grupo.antes(dt); gestos.antes(dt); noche.antes(dt); voz.antes(dt); promotor.antes(dt); cohete.antes(dt); ladera.antes(dt); salto.antes(dt); cumbres.antes(dt); neones.antes(luces.noche); skate.antes(dt); mandos.antes(dt); ajenos.antes(dt); retratos.antes(dt); personaje.antes(dt); tiro.antes(dt); bandas.antes(dt); ratas.antes(dt); tiempo.antes(dt); clandestino.antes(dt); escuadron.antes(dt); guia.antes(dt);
      const sm = r.shadowMap; sombra++; if (sm.enabled && sm.needsUpdate && sombra < (op.ultra ? 1 : op.nivel === 'alto' ? 2 : 3)) { sm.needsUpdate = false; pend = true; } else if (pend || sm.needsUpdate) { sm.needsUpdate = true; pend = false; sombra = 0; }
      const e = g.player.car && coches.est.get(g.player.car);
      if (op.camara && e && !g.cine) { cam.rotateZ(e.r.x * .22); cam.rotateX(-e.p.x * .16); cam.position.y += e.h.x * .5; }
      if (vista.modo === 'mira') vista.camara(cam, dt); else if (cohete.on) cohete.camara(cam); else if (ladera.on) ladera.camara(cam, vista); else if (salto.on) salto.camara(cam, vista); else if (skate.on) skate.camara(cam, vista); else if (promotor.on) promotor.camara(cam); else if (noche.on) noche.camara(cam); else if (grupo.mira) grupo.camara(cam); else if (tiro.on) tiro.camara(cam); else if (taller.on) taller.camara(cam); else if (ropa.on) ropa.camara(cam); else if (casa.on) casa.camara(cam); else if (editor.on) editor.camara(cam, dt); else if (pelea.on && !g.cine) pelea.camara(cam, dt); else if (charla.con && !g.cine) charla.camara(cam, dt); else if (buceo.D) buceo.camara(cam); else if (vista.on && !g.cine && !otraVista()) vista.camara(cam, dt); else if (g.S.inside && !g.cine && obrador.encuadra(cam)); else if (valle.mirando && !g.cine) valle.camara(cam); else if (lugares.sentado && !g.cine) lugares.camara(cam, dt); else if (robo.fase && !g.cine) robo.camara(cam, dt); else if (taller.chorro > .02) { cam.fov = fov + taller.chorro * 11; cam.updateProjectionMatrix(); } // el nitro estira la vista
      porte.antes(cam); visibles.antes(cam); try { img.dibuja(scene, cam, dt); } finally { visibles.despues(); }
    } catch (e) { roto = true; r.setRenderTarget(null); r.autoClear = true; console.error('Next se ha desactivado: ' + (e?.stack || e)); img.pinta(scene, cam); }
    finally { porte.despues(); vista.despues(cam); solidos.despues(); coches.despues(); cielo.despues(); calle.despues(); tijera.despues(); tejados.despues(); detalle.despues(); if (roto) hierba.apaga(); cam.position.copy(pos); cam.quaternion.copy(giro); if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }
    if (!dt || !ritmo.mide(ms)) { if (dt && ritmo.agotado && ms < 400) lento = ms > 24 ? lento + ms : Math.max(0, lento - ms * 2); else lento = 0; }
    else { op.vista = VISTAS[ritmo.vista]; if (op.nivel === 'bajo') op.msaa = ritmo.i > 1 ? 2 : 0; otraPR = true; } // cambiar de resolución borra el lienzo: se deja para antes del próximo dibujo, o se ve un destello negro
    // recortado todo lo demás y sigue sin llegar: baja un escalón de calidad y lo dice
    if (lento > 2500 && op.nivel !== (tactil ? 'minimo' : 'bajo') && !/calidad=/.test(location.search)) { lento = 0; const n = { ultra: 'alto', alto: 'medio', medio: 'bajo', bajo: 'minimo' }[op.nivel]; panel.nivel(n); avisa('Next pasa a calidad ' + { alto: 'alta', medio: 'media', bajo: 'baja', minimo: 'mínima' }[n] + ' para ir fluido' + (tactil ? '' : ' (tecla O para cambiarla)')); }
  };
  // el coche del jugador se conduce con las cuentas de Next (los demás siguen con las del juego)
  const lleva = (c, gas, giro, mano, dt) => c.agua ? lanchas.conduce(c, gas, giro, mano, dt) : c.tren ? tren.conduce(c, gas, giro, mano, dt) : c.aire ? aereo.conduce(c, gas, giro, mano, dt) : conduce(c, { gas: c.hp <= 0 ? Math.min(gas, 0) * .3 : gas, giro, mano, acc: c.acc, max: c.max * campo.bajo(c).punta, agarre: campo.bajo(c).agarre * (g.S.rain ? .72 : 1) * (taller.agarre(c) ?? 1), peso: c.isTruck ? .62 : c.bike ? 1.12 : 1 }, dt);
  if (window.self !== window.top) document.body.classList.add('marco'); // incrustado en otra página: sin cuenta ni nube
  sombras();
  const mapa2 = creaMapa(g, op, { guia, salas, desc: (id) => guia.desc(id) }); salas.juego = grupo; salas.noche = noche; despeja(g); if (op.directo) g.ARB.radio = 27; /* en Mínima, los árboles buenos solo de cerca: cada uno son 7.000 triángulos */
  luces.extra = obrador.focos; // los neones de los sitios alumbran como las farolas
  window.__next = { vista, porte, solidos, golpe: (v, x, z) => sonido.choque(v, x, z), altura, airsoft, batalla, gatillo, gestos, noche, retos, caza, grupo, voz, promotor, mapa: mapa2, cohete, ladera, salto, cumbres, neones, skate, ajenos, retratos, personaje, tiro, bandas, ratas, tiempo, destino, costa, clandestino, escuadron, op, gpu, equipo, aplica, /** ¿Se salta este fotograma? (30 fijos en los equipos justos) */ salta: (t) => op.directo && !puerta(t), get conduce() { return op.peso && !roto ? lleva : null; }, img, luces, coches, flota, robo, taller, pelea, charla, carreras, escenas, cuerpos, gente, pueblo, comarca, arsenal, lanchas, aereo, extra, obrador, sitios, escalada, tren, incendio, guion, alemania, cronica, valle, muertos, buceo, reactor, deriva, mecanico, fuegos, trucos, campo, lugares, cielo, hierba, calle, tijera, tejados, detalle, poda, visibles, bosque, sonido, vida, ritmo, panel, prog, finca, editor, salas, movil, accion, radio, ropa, casa, guia, get roto() { return roto; }, modal: () => destino.on || personaje.on || promotor.abierto || taller.on || pelea.on || editor.on || guia.abierto || casa.abierto || ropa.on };
}
